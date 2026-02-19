import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler } from "./shared/middleware.js";

// Route imports
import authRoutes from "./modules/auth/auth.routes.js";
import restaurantRoutes from "./modules/restaurant/restaurant.routes.js";
import menuRoutes from "./modules/menu/menu.routes.js";
import orderRoutes from "./modules/order/order.routes.js";
import callRoutes from "./modules/call/call.routes.js";
import whatsappRoutes from "./modules/whatsapp/whatsapp.routes.js";

const app = express();

// Global middleware
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "potafo-api", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api", restaurantRoutes);
app.use("/api", menuRoutes);
app.use("/api", orderRoutes);
app.use("/api", callRoutes);
app.use("/api", whatsappRoutes);

// Error handler (must be last)
app.use(errorHandler);

// Start server
app.listen(env.PORT, () => {
  console.log(`Potafo API running on port ${env.PORT}`);
  console.log(`Environment: ${env.NODE_ENV}`);
});

export default app;
