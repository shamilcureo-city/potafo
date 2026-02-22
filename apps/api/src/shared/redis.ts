import Redis from "ioredis";
import { env } from "../config/env.js";

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// Separate connection for pub/sub (Redis requires dedicated connections for subscribers)
export const redisSub = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

export const redisPub = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

export async function connectRedis() {
  await Promise.all([redis.connect(), redisSub.connect(), redisPub.connect()]);
  console.log("Redis connected");
}

// Pub/sub channels
export const CHANNELS = {
  NEW_ORDER: "potafo:orders:new",
  ORDER_UPDATE: "potafo:orders:update",
} as const;
