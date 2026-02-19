import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(100),
  name: z.string().min(1).max(100),
  role: z
    .enum(["RESTAURANT_OWNER", "RESTAURANT_STAFF"])
    .default("RESTAURANT_OWNER"),
  restaurantId: z.string().cuid().optional(),
});
