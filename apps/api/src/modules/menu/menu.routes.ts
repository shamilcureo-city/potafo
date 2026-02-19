import { Router } from "express";
import { createMenuCategorySchema, createMenuItemSchema, updateMenuItemSchema } from "@potafo/shared";
import { validate, authenticate } from "../../shared/middleware.js";
import * as menuController from "./menu.controller.js";

const router = Router();

// Menu for a restaurant
router.get("/restaurants/:restaurantId/menu", authenticate, menuController.getMenu);

// AI-assisted menu upload
router.post(
  "/restaurants/:restaurantId/menu/upload",
  authenticate,
  menuController.uploadMenu
);

// Categories
router.post(
  "/restaurants/:restaurantId/menu/categories",
  authenticate,
  validate(createMenuCategorySchema),
  menuController.createCategory
);
router.put("/menu/categories/:id", authenticate, menuController.updateCategory);
router.delete("/menu/categories/:id", authenticate, menuController.deleteCategory);

// Items
router.post(
  "/menu/items",
  authenticate,
  validate(createMenuItemSchema),
  menuController.createItem
);
router.put(
  "/menu/items/:id",
  authenticate,
  validate(updateMenuItemSchema),
  menuController.updateItem
);
router.patch("/menu/items/:id/availability", authenticate, menuController.toggleAvailability);
router.delete("/menu/items/:id", authenticate, menuController.deleteItem);

export default router;
