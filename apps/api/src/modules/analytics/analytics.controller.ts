import { Request, Response, NextFunction } from "express";
import * as analyticsService from "./analytics.service.js";

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurantId = req.params.restaurantId as string;

    const [stats, ordersByHour, topItems, callPerformance] = await Promise.all([
      analyticsService.getDashboardStats(restaurantId),
      analyticsService.getOrdersByHour(restaurantId),
      analyticsService.getTopItems(restaurantId, 7),
      analyticsService.getCallPerformance(restaurantId, 7),
    ]);

    res.json({
      stats,
      ordersByHour,
      topItems,
      callPerformance,
    });
  } catch (err) {
    next(err);
  }
}

export async function getStats(req: Request, res: Response, next: NextFunction) {
  try {
    const stats = await analyticsService.getDashboardStats(req.params.restaurantId as string);
    res.json(stats);
  } catch (err) {
    next(err);
  }
}

export async function getOrdersByHour(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyticsService.getOrdersByHour(req.params.restaurantId as string);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getTopItems(req: Request, res: Response, next: NextFunction) {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const data = await analyticsService.getTopItems(req.params.restaurantId as string, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getCallPerformance(req: Request, res: Response, next: NextFunction) {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const data = await analyticsService.getCallPerformance(req.params.restaurantId as string, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
}
