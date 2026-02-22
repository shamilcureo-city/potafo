import { Request, Response, NextFunction } from "express";
import * as orderService from "../order/order.service.js";
import { redisPub, CHANNELS } from "../../shared/redis.js";

// Meta WhatsApp webhook verification
export async function verifyWebhook(req: Request, res: Response, _next: NextFunction) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.status(403).send("Forbidden");
  }
}

// Handle incoming WhatsApp messages (restaurant replies, order accept/reject)
export async function handleWebhook(req: Request, res: Response, _next: NextFunction) {
  const body = req.body;

  if (body.object === "whatsapp_business_account") {
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field === "messages") {
          for (const message of change.value?.messages ?? []) {
            // Handle interactive button responses (Accept/Reject order)
            if (message.type === "interactive") {
              const buttonId: string =
                message.interactive?.button_reply?.id ?? "";

              if (buttonId.startsWith("accept_")) {
                const orderId = buttonId.replace("accept_", "");
                try {
                  const order = await orderService.updateStatus(
                    orderId,
                    "ACCEPTED"
                  );
                  // Notify SSE clients
                  await redisPub
                    .publish(
                      CHANNELS.ORDER_UPDATE,
                      JSON.stringify({
                        restaurantId: order.restaurantId,
                        order,
                      })
                    )
                    .catch(() => {});
                  console.log(
                    `Order ${orderId} accepted via WhatsApp by ${message.from}`
                  );
                } catch (err) {
                  console.error(
                    `Failed to accept order ${orderId}:`,
                    err
                  );
                }
              } else if (buttonId.startsWith("reject_")) {
                const orderId = buttonId.replace("reject_", "");
                try {
                  const order = await orderService.updateStatus(
                    orderId,
                    "CANCELLED"
                  );
                  await redisPub
                    .publish(
                      CHANNELS.ORDER_UPDATE,
                      JSON.stringify({
                        restaurantId: order.restaurantId,
                        order,
                      })
                    )
                    .catch(() => {});
                  console.log(
                    `Order ${orderId} rejected via WhatsApp by ${message.from}`
                  );
                } catch (err) {
                  console.error(
                    `Failed to reject order ${orderId}:`,
                    err
                  );
                }
              }
            }
          }
        }
      }
    }
  }

  // Always respond 200 to Meta webhooks
  res.status(200).send("OK");
}
