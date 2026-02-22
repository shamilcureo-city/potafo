import { Request, Response, NextFunction } from "express";
import * as orderService from "./order.service.js";
import { redisSub, redisPub, CHANNELS } from "../../shared/redis.js";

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

    // Publish new order event for SSE clients
    await redisPub.publish(
      CHANNELS.NEW_ORDER,
      JSON.stringify({
        restaurantId: order.restaurantId,
        order,
      })
    ).catch(() => {});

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

    // Publish order update event for SSE clients
    await redisPub.publish(
      CHANNELS.ORDER_UPDATE,
      JSON.stringify({
        restaurantId: order.restaurantId,
        order,
      })
    ).catch(() => {});

    res.json(order);
  } catch (err) {
    next(err);
  }
}

/**
 * Server-Sent Events for real-time order feed.
 * Uses Redis pub/sub for instant push notifications when new orders arrive
 * or order statuses change. Falls back to polling if Redis is unavailable.
 */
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

  // Subscribe to Redis channels for real-time updates
  const handleNewOrder = (channel: string, message: string) => {
    try {
      const data = JSON.parse(message);
      if (data.restaurantId === restaurantId) {
        res.write(`data: ${JSON.stringify({ type: "new_order", order: data.order })}\n\n`);
      }
    } catch {}
  };

  const handleOrderUpdate = (channel: string, message: string) => {
    try {
      const data = JSON.parse(message);
      if (data.restaurantId === restaurantId) {
        res.write(`data: ${JSON.stringify({ type: "order_update", order: data.order })}\n\n`);
      }
    } catch {}
  };

  redisSub.on("message", (channel, message) => {
    if (channel === CHANNELS.NEW_ORDER) handleNewOrder(channel, message);
    if (channel === CHANNELS.ORDER_UPDATE) handleOrderUpdate(channel, message);
  });

  // Subscribe (idempotent — Redis ignores duplicate subscriptions)
  await redisSub.subscribe(CHANNELS.NEW_ORDER, CHANNELS.ORDER_UPDATE).catch(() => {});

  // Heartbeat to keep connection alive
  const heartbeat = setInterval(() => {
    res.write(`: heartbeat\n\n`);
  }, 30000);

  // Fallback polling every 10 seconds in case Redis events are missed
  const pollInterval = setInterval(async () => {
    try {
      const orders = await orderService.getActiveOrders(restaurantId);
      res.write(`data: ${JSON.stringify({ type: "sync", orders })}\n\n`);
    } catch {}
  }, 10000);

  req.on("close", () => {
    clearInterval(heartbeat);
    clearInterval(pollInterval);
    // Note: We don't unsubscribe from Redis here because the subscriber
    // connection is shared. The message handler filters by restaurantId.
  });
}
