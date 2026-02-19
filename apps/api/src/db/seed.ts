import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function seed() {
  console.log("Seeding database...");

  // Create super admin
  const adminPassword = await bcrypt.hash("admin123456", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@potafo.com" },
    update: {},
    create: {
      email: "admin@potafo.com",
      passwordHash: adminPassword,
      name: "Potafo Admin",
      role: "SUPER_ADMIN",
    },
  });
  console.log(`Admin user: ${admin.email}`);

  // Create a demo restaurant
  const restaurant = await prisma.restaurant.create({
    data: {
      name: "Rahmath Biryani House",
      nameMl: "റഹ്മത്ത് ബിരിയാണി ഹൗസ്",
      phone: "+919876543210",
      whatsappNumber: "+919876543210",
      address: "MG Road, Kochi",
      city: "Kochi",
      operatingHours: {
        mon: { open: "11:00", close: "23:00" },
        tue: { open: "11:00", close: "23:00" },
        wed: { open: "11:00", close: "23:00" },
        thu: { open: "11:00", close: "23:00" },
        fri: { open: "11:00", close: "23:00" },
        sat: { open: "11:00", close: "23:30" },
        sun: { open: "11:00", close: "23:30" },
      },
    },
  });

  // Create restaurant owner
  const ownerPassword = await bcrypt.hash("owner123456", 12);
  await prisma.user.create({
    data: {
      email: "owner@rahmath.com",
      passwordHash: ownerPassword,
      name: "Mohammed Rahmath",
      role: "RESTAURANT_OWNER",
      restaurantId: restaurant.id,
    },
  });

  // Create menu categories and items
  const biryaniCategory = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Biryani",
      nameMl: "ബിരിയാണി",
      sortOrder: 1,
    },
  });

  const sidesCategory = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Sides & Starters",
      nameMl: "സൈഡ് ഡിഷുകൾ",
      sortOrder: 2,
    },
  });

  const beveragesCategory = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Beverages",
      nameMl: "പാനീയങ്ങൾ",
      sortOrder: 3,
    },
  });

  // Biryani items
  await prisma.menuItem.create({
    data: {
      categoryId: biryaniCategory.id,
      name: "Chicken Biryani",
      nameMl: "ചിക്കൻ ബിരിയാണി",
      description: "Authentic Kerala-style chicken biryani with fragrant spices",
      price: 180,
      isVeg: false,
      variants: {
        create: [
          { name: "Full", nameMl: "ഫുൾ", priceAdj: 0 },
          { name: "Half", nameMl: "ഹാഫ്", priceAdj: -60 },
        ],
      },
    },
  });

  await prisma.menuItem.create({
    data: {
      categoryId: biryaniCategory.id,
      name: "Mutton Biryani",
      nameMl: "മട്ടൺ ബിരിയാണി",
      description: "Slow-cooked mutton biryani with bone-in pieces",
      price: 250,
      isVeg: false,
      variants: {
        create: [
          { name: "Full", nameMl: "ഫുൾ", priceAdj: 0 },
          { name: "Half", nameMl: "ഹാഫ്", priceAdj: -80 },
        ],
      },
    },
  });

  await prisma.menuItem.create({
    data: {
      categoryId: biryaniCategory.id,
      name: "Egg Biryani",
      nameMl: "എഗ്ഗ് ബിരിയാണി",
      price: 120,
      isVeg: false,
    },
  });

  await prisma.menuItem.create({
    data: {
      categoryId: biryaniCategory.id,
      name: "Veg Biryani",
      nameMl: "വെജ് ബിരിയാണി",
      price: 130,
      isVeg: true,
    },
  });

  // Sides
  await prisma.menuItem.create({
    data: {
      categoryId: sidesCategory.id,
      name: "Chicken Fry",
      nameMl: "ചിക്കൻ ഫ്രൈ",
      price: 150,
      isVeg: false,
    },
  });

  await prisma.menuItem.create({
    data: {
      categoryId: sidesCategory.id,
      name: "Raita",
      nameMl: "റൈത്ത",
      price: 40,
      isVeg: true,
    },
  });

  await prisma.menuItem.create({
    data: {
      categoryId: sidesCategory.id,
      name: "Papad",
      nameMl: "പപ്പടം",
      price: 20,
      isVeg: true,
    },
  });

  // Beverages
  await prisma.menuItem.create({
    data: {
      categoryId: beveragesCategory.id,
      name: "Lime Soda",
      nameMl: "ലൈം സോഡ",
      price: 40,
      isVeg: true,
    },
  });

  await prisma.menuItem.create({
    data: {
      categoryId: beveragesCategory.id,
      name: "Fresh Juice",
      nameMl: "ഫ്രഷ് ജ്യൂസ്",
      price: 60,
      isVeg: true,
    },
  });

  console.log(`Restaurant: ${restaurant.name} (${restaurant.id})`);
  console.log("Seed completed.");
}

seed()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
