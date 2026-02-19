import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../config/env.js";
import { AppError, NotFoundError } from "../../shared/errors.js";
import type { AuthPayload } from "@potafo/shared";

interface LoginInput {
  email: string;
  password: string;
}

interface RegisterInput {
  email: string;
  password: string;
  name: string;
  role?: "RESTAURANT_OWNER" | "RESTAURANT_STAFF";
  restaurantId?: string;
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    throw new AppError(401, "Invalid email or password");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "Invalid email or password");
  }

  const payload: AuthPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    restaurantId: user.restaurantId,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

  const { passwordHash: _, ...safeUser } = user;
  return { token, user: safeUser };
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new AppError(409, "Email already in use");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      name: input.name,
      role: input.role ?? "RESTAURANT_OWNER",
      restaurantId: input.restaurantId,
    },
  });

  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}

interface SignupInput {
  email: string;
  password: string;
  name: string;
  restaurantName: string;
  phone: string;
  whatsappNumber: string;
  city?: string;
}

export async function signup(input: SignupInput) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new AppError(409, "Email already in use");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  // Create restaurant + user atomically
  const { restaurant, user } = await prisma.$transaction(async (tx) => {
    const restaurant = await tx.restaurant.create({
      data: {
        name: input.restaurantName,
        phone: input.phone,
        whatsappNumber: input.whatsappNumber,
        city: input.city,
      },
    });

    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        role: "RESTAURANT_OWNER",
        restaurantId: restaurant.id,
      },
    });

    return { restaurant, user };
  });

  const payload: AuthPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    restaurantId: user.restaurantId,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

  const { passwordHash: _, ...safeUser } = user;
  return { token, user: safeUser };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new NotFoundError("User");

  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}
