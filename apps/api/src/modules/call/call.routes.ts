import { Router } from "express";
import { authenticate } from "../../shared/middleware.js";
import * as callController from "./call.controller.js";

const router = Router();

// Call history for a restaurant
router.get("/restaurants/:restaurantId/calls", authenticate, callController.list);

// Single call details
router.get("/calls/:id", authenticate, callController.getById);

// Exotel webhooks (no auth — validated by Exotel signature)
router.post("/webhooks/exotel/incoming", callController.handleIncoming);
router.post("/webhooks/exotel/status", callController.handleStatusUpdate);
router.post("/webhooks/exotel/recording", callController.handleRecording);

export default router;
