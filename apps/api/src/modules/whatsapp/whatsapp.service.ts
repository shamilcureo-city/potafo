import { env } from "../../config/env.js";
import { prisma } from "../../shared/prisma.js";
import type { VoiceOrderState } from "@potafo/shared";

interface OrderForAlert {
  id: string;
  orderNumber: number;
  customerPhone: string;
  customerName?: string | null;
  totalAmount: any;
  type: string;
  items: {
    quantity: number;
    unitPrice: any;
    variantName?: string | null;
    menuItem: { name: string; nameMl?: string | null };
  }[];
}

export async function sendOrderAlert(
  restaurantId: string,
  order: OrderForAlert
) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
  });
  if (!restaurant) return;

  // Build order summary message
  const itemsList = order.items
    .map(
      (item) =>
        `${item.quantity}x ${item.menuItem.name}${item.variantName ? ` (${item.variantName})` : ""} - ₹${Number(item.unitPrice) * item.quantity}`
    )
    .join("\n");

  const message = `🆕 *New Order #${order.orderNumber}*

📞 Customer: ${order.customerPhone}
${order.customerName ? `👤 Name: ${order.customerName}` : ""}
🏷️ Type: ${order.type}

*Items:*
${itemsList}

💰 *Total: ₹${Number(order.totalAmount)}*

Order ID: ${order.id}`;

  await sendWhatsAppMessage(restaurant.whatsappNumber, message, [
    { id: `accept_${order.id}`, title: "Accept" },
    { id: `reject_${order.id}`, title: "Reject" },
  ]);

  // Mark alert as sent
  await prisma.order.update({
    where: { id: order.id },
    data: { whatsappAlertSent: true },
  });
}

export async function sendCallbackRequest(
  restaurantId: string,
  callerNumber: string,
  partialOrder: VoiceOrderState
) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
  });
  if (!restaurant) return;

  const partialItems = partialOrder.items.length
    ? partialOrder.items
        .map((item) => `${item.quantity}x ${item.name}`)
        .join(", ")
    : "No items captured";

  const message = `📞 *Callback Needed*

A customer needs help with their order.

📞 Customer: ${callerNumber}
📝 Partial order: ${partialItems}

Please call them back as soon as possible.`;

  await sendWhatsAppMessage(restaurant.whatsappNumber, message);
}

async function sendWhatsAppMessage(
  to: string,
  body: string,
  buttons?: { id: string; title: string }[]
) {
  if (!env.WHATSAPP_API_URL || !env.WHATSAPP_API_KEY) {
    console.log(`[WhatsApp] Would send to ${to}:\n${body}`);
    return;
  }

  const payload: any = {
    messaging_product: "whatsapp",
    to,
    type: buttons ? "interactive" : "text",
  };

  if (buttons) {
    payload.interactive = {
      type: "button",
      body: { text: body },
      action: {
        buttons: buttons.map((btn) => ({
          type: "reply",
          reply: { id: btn.id, title: btn.title },
        })),
      },
    };
  } else {
    payload.text = { body };
  }

  try {
    const response = await fetch(env.WHATSAPP_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(`WhatsApp API error: ${response.status}`);
    }
  } catch (err) {
    console.error("WhatsApp send failed:", err);
  }
}
