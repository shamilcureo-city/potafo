import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),

  JWT_SECRET: z.string().min(10),
  JWT_EXPIRES_IN: z.string().default("7d"),

  EXOTEL_API_KEY: z.string().default(""),
  EXOTEL_API_TOKEN: z.string().default(""),
  EXOTEL_SID: z.string().default(""),
  EXOTEL_SUBDOMAIN: z.string().default(""),

  GOOGLE_APPLICATION_CREDENTIALS: z.string().default(""),

  ANTHROPIC_API_KEY: z.string().default(""),

  WHATSAPP_API_URL: z.string().default(""),
  WHATSAPP_API_KEY: z.string().default(""),
  WHATSAPP_BUSINESS_NUMBER: z.string().default(""),

  PORT: z.coerce.number().default(3001),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
});

export const env = envSchema.parse(process.env);
