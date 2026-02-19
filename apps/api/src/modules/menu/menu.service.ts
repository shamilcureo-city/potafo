import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";

export async function getMenuByRestaurant(restaurantId: string) {
  return prisma.menuCategory.findMany({
    where: { restaurantId, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      items: {
        include: { variants: true },
        orderBy: { name: "asc" },
      },
    },
  });
}

export async function extractMenuFromUpload(
  restaurantId: string,
  body: { imageUrl?: string; text?: string }
) {
  // TODO: Integrate with Google Vision API / Claude Vision
  // For now, return a placeholder that indicates AI extraction is pending
  return {
    status: "pending",
    message:
      "Menu uploaded. AI extraction will process and return structured menu for review.",
    restaurantId,
    extractedItems: [],
  };
}

interface CreateCategoryInput {
  name: string;
  nameMl?: string;
  sortOrder?: number;
}

export async function createCategory(
  restaurantId: string,
  input: CreateCategoryInput
) {
  return prisma.menuCategory.create({
    data: { ...input, restaurantId },
  });
}

export async function updateCategory(
  id: string,
  data: Partial<CreateCategoryInput>
) {
  const category = await prisma.menuCategory.findUnique({ where: { id } });
  if (!category) throw new NotFoundError("MenuCategory");
  return prisma.menuCategory.update({ where: { id }, data });
}

export async function deleteCategory(id: string) {
  const category = await prisma.menuCategory.findUnique({ where: { id } });
  if (!category) throw new NotFoundError("MenuCategory");
  return prisma.menuCategory.delete({ where: { id } });
}

interface CreateItemInput {
  categoryId: string;
  name: string;
  nameMl?: string;
  description?: string;
  price: number;
  isVeg?: boolean;
  variants?: { name: string; nameMl?: string; priceAdj?: number }[];
}

export async function createItem(input: CreateItemInput) {
  const { variants, ...itemData } = input;
  return prisma.menuItem.create({
    data: {
      ...itemData,
      variants: variants
        ? { create: variants.map((v) => ({ ...v, priceAdj: v.priceAdj ?? 0 })) }
        : undefined,
    },
    include: { variants: true },
  });
}

export async function updateItem(
  id: string,
  data: Partial<Omit<CreateItemInput, "categoryId">>
) {
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) throw new NotFoundError("MenuItem");

  const { variants, ...itemData } = data;
  return prisma.menuItem.update({
    where: { id },
    data: {
      ...itemData,
      variants: variants
        ? {
            deleteMany: {},
            create: variants.map((v) => ({
              ...v,
              priceAdj: v.priceAdj ?? 0,
            })),
          }
        : undefined,
    },
    include: { variants: true },
  });
}

export async function toggleItemAvailability(id: string) {
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) throw new NotFoundError("MenuItem");
  return prisma.menuItem.update({
    where: { id },
    data: { isAvailable: !item.isAvailable },
  });
}

export async function deleteItem(id: string) {
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) throw new NotFoundError("MenuItem");
  return prisma.menuItem.delete({ where: { id } });
}
