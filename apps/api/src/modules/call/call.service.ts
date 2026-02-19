import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";
import type { CallStatus } from "@potafo/shared";

export async function listByRestaurant(restaurantId: string) {
  return prisma.call.findMany({
    where: { restaurantId },
    include: { order: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getById(id: string) {
  const call = await prisma.call.findUnique({
    where: { id },
    include: { order: true, restaurant: true },
  });
  if (!call) throw new NotFoundError("Call");
  return call;
}

interface CreateCallInput {
  exotelCallSid: string;
  callerNumber: string;
  virtualNumber: string;
}

export async function createFromExotel(input: CreateCallInput) {
  // Find restaurant by virtual number
  const restaurant = await prisma.restaurant.findUnique({
    where: { virtualNumber: input.virtualNumber },
  });

  if (!restaurant) {
    throw new NotFoundError("Restaurant for virtual number");
  }

  return prisma.call.create({
    data: {
      restaurantId: restaurant.id,
      exotelCallSid: input.exotelCallSid,
      callerNumber: input.callerNumber,
      virtualNumber: input.virtualNumber,
      status: "IN_PROGRESS",
    },
  });
}

interface UpdateCallInput {
  status: CallStatus;
  duration?: number;
}

export async function updateFromExotel(
  exotelCallSid: string,
  data: UpdateCallInput
) {
  return prisma.call.update({
    where: { exotelCallSid },
    data: {
      ...data,
      endedAt: new Date(),
    },
  });
}

export async function updateRecording(
  exotelCallSid: string,
  recordingUrl: string
) {
  return prisma.call.update({
    where: { exotelCallSid },
    data: { recordingUrl },
  });
}

export async function updateTranscription(
  callId: string,
  transcription: any[],
  aiConfidence: number
) {
  return prisma.call.update({
    where: { id: callId },
    data: { transcription, aiConfidence },
  });
}

export async function markFallback(callId: string, reason: string) {
  return prisma.call.update({
    where: { id: callId },
    data: { status: "FALLBACK", fallbackReason: reason, endedAt: new Date() },
  });
}
