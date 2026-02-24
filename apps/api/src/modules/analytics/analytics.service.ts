/**
 * Analytics service — aggregated queries for the restaurant dashboard.
 *
 * Provides: today's stats, orders by hour, top items, call performance,
 * and comparison with yesterday for trend indicators.
 */

import { prisma } from "../../shared/prisma.js";

interface DashboardStats {
  ordersToday: number;
  ordersYesterday: number;
  revenueToday: number;
  revenueYesterday: number;
  callsToday: number;
  callsYesterday: number;
  aiSuccessRate: number; // percentage of calls that completed without fallback
}

interface OrdersByHour {
  hour: number;
  count: number;
  revenue: number;
}

interface TopItem {
  menuItemId: string;
  name: string;
  totalQuantity: number;
  totalRevenue: number;
}

interface CallPerformance {
  total: number;
  completed: number;
  fallback: number;
  missed: number;
  failed: number;
  avgConfidence: number;
  avgDuration: number;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export async function getDashboardStats(
  restaurantId: string
): Promise<DashboardStats> {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStart = startOfDay(yesterday);
  const yesterdayEnd = endOfDay(yesterday);

  const [
    ordersToday,
    ordersYesterday,
    revenueTodayResult,
    revenueYesterdayResult,
    callsToday,
    callsYesterday,
    completedCalls,
    totalCallsForRate,
  ] = await Promise.all([
    // Orders count
    prisma.order.count({
      where: {
        restaurantId,
        createdAt: { gte: todayStart, lte: todayEnd },
        status: { not: "CANCELLED" },
      },
    }),
    prisma.order.count({
      where: {
        restaurantId,
        createdAt: { gte: yesterdayStart, lte: yesterdayEnd },
        status: { not: "CANCELLED" },
      },
    }),

    // Revenue
    prisma.order.aggregate({
      where: {
        restaurantId,
        createdAt: { gte: todayStart, lte: todayEnd },
        status: { not: "CANCELLED" },
      },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: {
        restaurantId,
        createdAt: { gte: yesterdayStart, lte: yesterdayEnd },
        status: { not: "CANCELLED" },
      },
      _sum: { totalAmount: true },
    }),

    // Calls count
    prisma.call.count({
      where: {
        restaurantId,
        createdAt: { gte: todayStart, lte: todayEnd },
      },
    }),
    prisma.call.count({
      where: {
        restaurantId,
        createdAt: { gte: yesterdayStart, lte: yesterdayEnd },
      },
    }),

    // AI success rate (completed calls out of total, excluding missed)
    prisma.call.count({
      where: {
        restaurantId,
        createdAt: { gte: todayStart, lte: todayEnd },
        status: "COMPLETED",
      },
    }),
    prisma.call.count({
      where: {
        restaurantId,
        createdAt: { gte: todayStart, lte: todayEnd },
        status: { in: ["COMPLETED", "FALLBACK", "FAILED"] },
      },
    }),
  ]);

  const aiSuccessRate =
    totalCallsForRate > 0
      ? Math.round((completedCalls / totalCallsForRate) * 100)
      : 0;

  return {
    ordersToday,
    ordersYesterday,
    revenueToday: Number(revenueTodayResult._sum.totalAmount ?? 0),
    revenueYesterday: Number(revenueYesterdayResult._sum.totalAmount ?? 0),
    callsToday,
    callsYesterday,
    aiSuccessRate,
  };
}

export async function getOrdersByHour(
  restaurantId: string,
  date?: Date
): Promise<OrdersByHour[]> {
  const targetDate = date ?? new Date();
  const dayStart = startOfDay(targetDate);
  const dayEnd = endOfDay(targetDate);

  const orders = await prisma.order.findMany({
    where: {
      restaurantId,
      createdAt: { gte: dayStart, lte: dayEnd },
      status: { not: "CANCELLED" },
    },
    select: {
      createdAt: true,
      totalAmount: true,
    },
  });

  // Aggregate by hour
  const hourMap = new Map<number, { count: number; revenue: number }>();
  for (let h = 0; h < 24; h++) {
    hourMap.set(h, { count: 0, revenue: 0 });
  }

  for (const order of orders) {
    const hour = order.createdAt.getHours();
    const current = hourMap.get(hour)!;
    current.count += 1;
    current.revenue += Number(order.totalAmount);
  }

  return Array.from(hourMap.entries()).map(([hour, data]) => ({
    hour,
    count: data.count,
    revenue: data.revenue,
  }));
}

export async function getTopItems(
  restaurantId: string,
  days: number = 7
): Promise<TopItem[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const items = await prisma.orderItem.groupBy({
    by: ["menuItemId"],
    where: {
      order: {
        restaurantId,
        createdAt: { gte: since },
        status: { not: "CANCELLED" },
      },
    },
    _sum: {
      quantity: true,
    },
    orderBy: {
      _sum: { quantity: "desc" },
    },
    take: 10,
  });

  // Fetch item names and calculate revenue
  const result: TopItem[] = [];
  for (const item of items) {
    const menuItem = await prisma.menuItem.findUnique({
      where: { id: item.menuItemId },
      select: { name: true },
    });

    const revenueResult = await prisma.orderItem.aggregate({
      where: {
        menuItemId: item.menuItemId,
        order: {
          restaurantId,
          createdAt: { gte: since },
          status: { not: "CANCELLED" },
        },
      },
      _sum: { quantity: true },
    });

    // Calculate revenue from unit prices * quantities
    const orderItems = await prisma.orderItem.findMany({
      where: {
        menuItemId: item.menuItemId,
        order: {
          restaurantId,
          createdAt: { gte: since },
          status: { not: "CANCELLED" },
        },
      },
      select: { unitPrice: true, quantity: true },
    });

    const totalRevenue = orderItems.reduce(
      (sum, oi) => sum + Number(oi.unitPrice) * oi.quantity,
      0
    );

    result.push({
      menuItemId: item.menuItemId,
      name: menuItem?.name ?? "Unknown",
      totalQuantity: item._sum.quantity ?? 0,
      totalRevenue,
    });
  }

  return result;
}

export async function getCallPerformance(
  restaurantId: string,
  days: number = 7
): Promise<CallPerformance> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [total, completed, fallback, missed, failed, avgResult] =
    await Promise.all([
      prisma.call.count({
        where: { restaurantId, createdAt: { gte: since } },
      }),
      prisma.call.count({
        where: {
          restaurantId,
          createdAt: { gte: since },
          status: "COMPLETED",
        },
      }),
      prisma.call.count({
        where: {
          restaurantId,
          createdAt: { gte: since },
          status: "FALLBACK",
        },
      }),
      prisma.call.count({
        where: {
          restaurantId,
          createdAt: { gte: since },
          status: "MISSED",
        },
      }),
      prisma.call.count({
        where: {
          restaurantId,
          createdAt: { gte: since },
          status: "FAILED",
        },
      }),
      prisma.call.aggregate({
        where: {
          restaurantId,
          createdAt: { gte: since },
          aiConfidence: { not: null },
        },
        _avg: { aiConfidence: true, duration: true },
      }),
    ]);

  return {
    total,
    completed,
    fallback,
    missed,
    failed,
    avgConfidence: Number(avgResult._avg.aiConfidence ?? 0),
    avgDuration: Number(avgResult._avg.duration ?? 0),
  };
}
