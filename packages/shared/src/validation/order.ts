import { z } from "zod";

export const createOrderSchema = z.object({
  restaurantId: z.string().cuid(),
  customerPhone: z.string().min(10).max(15),
  customerName: z.string().max(100).optional(),
  type: z.enum(["DELIVERY", "PICKUP", "DINEIN"]).default("DELIVERY"),
  notes: z.string().max(500).optional(),
  callId: z.string().cuid().optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().cuid(),
        quantity: z.number().int().positive(),
        variantName: z.string().max(100).optional(),
        unitPrice: z.number().positive(),
        notes: z.string().max(200).optional(),
      })
    )
    .min(1),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "DELIVERED",
    "CANCELLED",
    "CALLBACK_NEEDED",
  ]),
});

export const orderFiltersSchema = z.object({
  status: z
    .enum([
      "PENDING",
      "ACCEPTED",
      "PREPARING",
      "READY",
      "DELIVERED",
      "CANCELLED",
      "CALLBACK_NEEDED",
    ])
    .optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  phone: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
