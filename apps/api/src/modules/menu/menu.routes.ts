import { Router } from "express";
import multer from "multer";
import { createMenuCategorySchema, createMenuItemSchema, updateMenuItemSchema } from "@potafo/shared";
import { validate, authenticate } from "../../shared/middleware.js";
import * as menuController from "./menu.controller.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/") || file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only image files and PDFs are allowed"));
    }
  },
});

// Menu for a restaurant
router.get("/restaurants/:restaurantId/menu", authenticate, menuController.getMenu);

// AI-assisted menu upload (accepts image file via multipart form)
router.post(
  "/restaurants/:restaurantId/menu/upload",
  authenticate,
  upload.single("menu"),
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
