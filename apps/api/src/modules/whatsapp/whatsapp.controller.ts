import { Request, Response, NextFunction } from "express";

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
              const buttonId = message.interactive?.button_reply?.id;
              // TODO: Process order acceptance/rejection
              console.log(`WhatsApp button reply: ${buttonId} from ${message.from}`);
            }
          }
        }
      }
    }
  }

  // Always respond 200 to Meta webhooks
  res.status(200).send("OK");
}
