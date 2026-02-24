import { Router } from "express";
import { authenticate } from "../../shared/middleware.js";
import * as analyticsController from "./analytics.controller.js";

const router = Router();

// Full dashboard data (stats + charts in one call)
router.get(
  "/restaurants/:restaurantId/analytics",
  authenticate,
  analyticsController.getDashboard
);

// Individual endpoints for granular fetching
router.get(
  "/restaurants/:restaurantId/analytics/stats",
  authenticate,
  analyticsController.getStats
);

router.get(
  "/restaurants/:restaurantId/analytics/orders-by-hour",
  authenticate,
  analyticsController.getOrdersByHour
);

router.get(
  "/restaurants/:restaurantId/analytics/top-items",
  authenticate,
  analyticsController.getTopItems
);

router.get(
  "/restaurants/:restaurantId/analytics/call-performance",
  authenticate,
  analyticsController.getCallPerformance
);

export default router;
