import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";

export async function listAll() {
  return prisma.restaurant.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function getById(id: string) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id },
    include: {
      categories: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          items: {
            include: { variants: true },
          },
        },
      },
    },
  });
  if (!restaurant) throw new NotFoundError("Restaurant");
  return restaurant;
}

export async function getByVirtualNumber(virtualNumber: string) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { virtualNumber },
    include: {
      categories: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          items: {
            where: { isAvailable: true },
            include: { variants: true },
          },
        },
      },
    },
  });
  if (!restaurant) throw new NotFoundError("Restaurant");
  return restaurant;
}

interface CreateRestaurantInput {
  name: string;
  nameMl?: string;
  phone: string;
  whatsappNumber: string;
  address?: string;
  city?: string;
  operatingHours?: Record<string, { open: string; close: string } | null>;
}

export async function create(input: CreateRestaurantInput) {
  return prisma.restaurant.create({ data: input });
}

export async function update(id: string, data: Partial<CreateRestaurantInput>) {
  const restaurant = await prisma.restaurant.findUnique({ where: { id } });
  if (!restaurant) throw new NotFoundError("Restaurant");
  return prisma.restaurant.update({ where: { id }, data });
}
