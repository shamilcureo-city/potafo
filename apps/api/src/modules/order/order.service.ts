import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";
import type { OrderStatus, CreateOrderInput } from "@potafo/shared";

interface OrderFilters {
  status?: OrderStatus;
  from?: Date;
  to?: Date;
  phone?: string;
  page: number;
  limit: number;
}

export async function listByRestaurant(
  restaurantId: string,
  filters: OrderFilters
) {
  const where: any = { restaurantId };

  if (filters.status) where.status = filters.status;
  if (filters.phone) where.customerPhone = { contains: filters.phone };
  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = filters.from;
    if (filters.to) where.createdAt.lte = filters.to;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { items: { include: { menuItem: true } } },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total, page: filters.page, limit: filters.limit };
}

export async function getById(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { menuItem: true } },
      call: true,
      restaurant: true,
    },
  });
  if (!order) throw new NotFoundError("Order");
  return order;
}

export async function getActiveOrders(restaurantId: string) {
  return prisma.order.findMany({
    where: {
      restaurantId,
      status: { in: ["PENDING", "ACCEPTED", "PREPARING", "READY"] },
    },
    include: { items: { include: { menuItem: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function create(input: CreateOrderInput) {
  // Calculate total from items
  const totalAmount = input.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  // Generate order number (sequential per restaurant per day)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayOrderCount = await prisma.order.count({
    where: {
      restaurantId: input.restaurantId,
      createdAt: { gte: today },
    },
  });

  return prisma.order.create({
    data: {
      restaurantId: input.restaurantId,
      orderNumber: todayOrderCount + 1,
      customerPhone: input.customerPhone,
      customerName: input.customerName,
      type: input.type ?? "DELIVERY",
      notes: input.notes,
      callId: input.callId,
      totalAmount,
      items: {
        create: input.items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          variantName: item.variantName,
          unitPrice: item.unitPrice,
          notes: item.notes,
        })),
      },
    },
    include: { items: { include: { menuItem: true } } },
  });
}

export async function updateStatus(id: string, status: OrderStatus) {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new NotFoundError("Order");
  return prisma.order.update({
    where: { id },
    data: { status },
    include: { items: { include: { menuItem: true } } },
  });
}
