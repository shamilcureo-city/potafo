import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "../../config/env.js";

const anthropic = env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  : null;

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

interface ExtractedItem {
  name: string;
  nameMl?: string;
  price: number;
  isVeg: boolean;
  category: string;
  categoryMl?: string;
  variants?: { name: string; nameMl?: string; priceAdj: number }[];
}

/**
 * Extract menu items from an uploaded image using Claude Vision.
 * Accepts base64-encoded image, sends to Claude, parses structured
 * menu data, and creates categories/items in the database.
 */
export async function extractMenuFromUpload(
  restaurantId: string,
  body: { imageBase64?: string; mimeType?: string; text?: string }
) {
  if (!anthropic) {
    return {
      status: "error",
      message: "Anthropic API key not configured. Cannot extract menu.",
      restaurantId,
      extractedItems: [],
    };
  }

  // Build the message content based on input type
  const content: Anthropic.MessageCreateParams["messages"][0]["content"] = [];

  if (body.imageBase64 && body.mimeType) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: body.mimeType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
        data: body.imageBase64,
      },
    });
  }

  content.push({
    type: "text",
    text: body.text
      ? `Extract menu items from this text:\n\n${body.text}`
      : "Extract all menu items from this menu image.",
  });

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 4096,
    system: `You are a menu extraction assistant for Kerala restaurants. Extract menu items from the image or text provided.

Return ONLY valid JSON in this exact format:
{
  "items": [
    {
      "name": "Chicken Biryani",
      "nameMl": "ചിക്കൻ ബിരിയാണി",
      "price": 200,
      "isVeg": false,
      "category": "Biryani",
      "categoryMl": "ബിരിയാണി",
      "variants": [
        { "name": "Full", "nameMl": "ഫുൾ", "priceAdj": 0 },
        { "name": "Half", "nameMl": "ഹാഫ്", "priceAdj": -60 }
      ]
    }
  ]
}

Rules:
- Extract ALL items visible in the menu
- Include Malayalam names if visible (nameMl fields)
- Set isVeg: true for vegetarian items, false for non-veg
- Group items into logical categories (Biryani, Starters, Rice, Drinks, etc.)
- If variants exist (Full/Half, Small/Medium/Large), include them with price adjustments
- Price adjustments (priceAdj) should be relative to the base price (0 for default, negative for smaller)
- If a price is unclear, make your best estimate based on context
- Return valid JSON only, no markdown or explanation`,
    messages: [{ role: "user", content }],
  });

  const textContent = response.content.find((c) => c.type === "text");
  if (!textContent || textContent.type !== "text") {
    return {
      status: "error",
      message: "AI did not return text response",
      restaurantId,
      extractedItems: [],
    };
  }

  // Parse the AI response
  let extracted: { items: ExtractedItem[] };
  try {
    let jsonStr = textContent.text.trim();
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }
    extracted = JSON.parse(jsonStr);
  } catch {
    return {
      status: "error",
      message: "Failed to parse AI response as JSON",
      restaurantId,
      extractedItems: [],
    };
  }

  if (!extracted.items || extracted.items.length === 0) {
    return {
      status: "empty",
      message: "No menu items detected in the uploaded content",
      restaurantId,
      extractedItems: [],
    };
  }

  // Group items by category and create in database
  const categoryMap = new Map<string, ExtractedItem[]>();
  for (const item of extracted.items) {
    const cat = item.category || "Uncategorized";
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, []);
    }
    categoryMap.get(cat)!.push(item);
  }

  let categoriesCreated = 0;
  let itemsCreated = 0;
  let sortOrder = 0;

  for (const [categoryName, items] of categoryMap) {
    sortOrder++;
    const categoryMl = items[0]?.categoryMl;

    // Create or find existing category
    let category = await prisma.menuCategory.findFirst({
      where: {
        restaurantId,
        name: { equals: categoryName, mode: "insensitive" },
      },
    });

    if (!category) {
      category = await prisma.menuCategory.create({
        data: {
          restaurantId,
          name: categoryName,
          nameMl: categoryMl,
          sortOrder,
        },
      });
      categoriesCreated++;
    }

    for (const item of items) {
      await prisma.menuItem.create({
        data: {
          categoryId: category.id,
          name: item.name,
          nameMl: item.nameMl,
          price: item.price,
          isVeg: item.isVeg ?? false,
          variants: item.variants
            ? {
                create: item.variants.map((v) => ({
                  name: v.name,
                  nameMl: v.nameMl,
                  priceAdj: v.priceAdj ?? 0,
                })),
              }
            : undefined,
        },
      });
      itemsCreated++;
    }
  }

  return {
    status: "success",
    message: `Extracted ${itemsCreated} items in ${categoriesCreated} new categories from menu`,
    restaurantId,
    extractedItems: extracted.items,
    categoriesCreated,
    itemsCreated,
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
