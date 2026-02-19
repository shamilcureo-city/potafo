import { Router } from "express";
import { createOrderSchema, updateOrderStatusSchema, orderFiltersSchema } from "@potafo/shared";
import { validate, authenticate } from "../../shared/middleware.js";
import * as orderController from "./order.controller.js";

const router = Router();

// Orders for a restaurant
router.get(
  "/restaurants/:restaurantId/orders",
  authenticate,
  validate(orderFiltersSchema, "query"),
  orderController.list
);

// Live orders (SSE)
router.get(
  "/restaurants/:restaurantId/orders/live",
  authenticate,
  orderController.liveOrders
);

// Single order
router.get("/orders/:id", authenticate, orderController.getById);

// Create order (from voice pipeline or manual)
router.post("/orders", authenticate, validate(createOrderSchema), orderController.create);

// Update order status
router.patch(
  "/orders/:id/status",
  authenticate,
  validate(updateOrderStatusSchema),
  orderController.updateStatus
);

export default router;
