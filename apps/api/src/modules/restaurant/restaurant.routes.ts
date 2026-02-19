import { Router } from "express";
import { createRestaurantSchema, updateRestaurantSchema } from "@potafo/shared";
import { validate, authenticate, authorize } from "../../shared/middleware.js";
import * as restaurantController from "./restaurant.controller.js";

const router = Router();

// Admin: list & create
router.get(
  "/",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  restaurantController.list
);
router.post(
  "/",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  validate(createRestaurantSchema),
  restaurantController.create
);

// Restaurant-level: get & update
router.get("/:id", authenticate, restaurantController.getById);
router.put(
  "/:id",
  authenticate,
  validate(updateRestaurantSchema),
  restaurantController.update
);
router.patch(
  "/:id/settings",
  authenticate,
  restaurantController.updateSettings
);

export default router;
