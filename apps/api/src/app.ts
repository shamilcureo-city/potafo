import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { createServer } from "http";
import { env } from "./config/env.js";
import { errorHandler } from "./shared/middleware.js";
import { connectRedis } from "./shared/redis.js";
import { attachWebSocketServer } from "./modules/voice/exotel-stream.js";

// Route imports
import authRoutes from "./modules/auth/auth.routes.js";
import restaurantRoutes from "./modules/restaurant/restaurant.routes.js";
import menuRoutes from "./modules/menu/menu.routes.js";
import orderRoutes from "./modules/order/order.routes.js";
import callRoutes from "./modules/call/call.routes.js";
import whatsappRoutes from "./modules/whatsapp/whatsapp.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";

const app = express();
const server = createServer(app);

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
app.use("/api", analyticsRoutes);

// Error handler (must be last)
app.use(errorHandler);

// Start server with WebSocket support
async function start() {
  // Connect Redis for session management and pub/sub
  try {
    await connectRedis();
  } catch (err) {
    console.warn("Redis connection failed — sessions will not persist:", err);
  }

  // Attach Exotel WebSocket streaming bridge to the HTTP server
  attachWebSocketServer(server);

  server.listen(env.PORT, () => {
    console.log(`Potafo API running on port ${env.PORT}`);
    console.log(`Environment: ${env.NODE_ENV}`);
    console.log(`WebSocket: ws://localhost:${env.PORT}/ws/exotel-stream`);
  });
}

start();

export default app;
