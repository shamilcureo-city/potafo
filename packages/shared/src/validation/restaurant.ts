import { z } from "zod";

export const createRestaurantSchema = z.object({
  name: z.string().min(1).max(200),
  nameMl: z.string().max(200).optional(),
  phone: z.string().min(10).max(15),
  whatsappNumber: z.string().min(10).max(15),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  operatingHours: z.record(
    z.object({ open: z.string(), close: z.string() }).nullable()
  ).optional(),
});

export const updateRestaurantSchema = createRestaurantSchema.partial();

export const createMenuCategorySchema = z.object({
  name: z.string().min(1).max(200),
  nameMl: z.string().max(200).optional(),
  sortOrder: z.number().int().min(0).default(0),
});

export const createMenuItemSchema = z.object({
  categoryId: z.string().cuid(),
  name: z.string().min(1).max(200),
  nameMl: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  price: z.number().positive(),
  isVeg: z.boolean().default(false),
  variants: z.array(
    z.object({
      name: z.string().min(1).max(100),
      nameMl: z.string().max(100).optional(),
      priceAdj: z.number().default(0),
    })
  ).optional(),
});

export const updateMenuItemSchema = createMenuItemSchema.partial().omit({ categoryId: true });
