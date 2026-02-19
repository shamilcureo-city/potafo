import { Router } from "express";
import * as whatsappController from "./whatsapp.controller.js";

const router = Router();

// Meta WhatsApp Business API webhook
router.post("/webhooks/whatsapp", whatsappController.handleWebhook);

// Webhook verification (required by Meta)
router.get("/webhooks/whatsapp", whatsappController.verifyWebhook);

export default router;
