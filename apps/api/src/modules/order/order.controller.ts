import { Request, Response, NextFunction } from "express";
import * as orderService from "./order.service.js";

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const orders = await orderService.listByRestaurant(
      req.params.restaurantId,
      req.query as any
    );
    res.json(orders);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getById(req.params.id);
    res.json(order);
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.create(req.body);
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.updateStatus(
      req.params.id,
      req.body.status
    );
    res.json(order);
  } catch (err) {
    next(err);
  }
}

// Server-Sent Events for real-time order feed
export async function liveOrders(req: Request, res: Response, _next: NextFunction) {
  const restaurantId = req.params.restaurantId;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  // Send initial active orders
  const activeOrders = await orderService.getActiveOrders(restaurantId);
  res.write(`data: ${JSON.stringify({ type: "init", orders: activeOrders })}\n\n`);

  // Poll for new orders every 3 seconds (replace with pub/sub in production)
  const interval = setInterval(async () => {
    try {
      const orders = await orderService.getActiveOrders(restaurantId);
      res.write(`data: ${JSON.stringify({ type: "update", orders })}\n\n`);
    } catch {
      // Client disconnected
    }
  }, 3000);

  req.on("close", () => {
    clearInterval(interval);
  });
}
