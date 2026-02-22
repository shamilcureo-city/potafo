/**
 * Redis-backed conversation session manager.
 *
 * Each phone call gets a session that tracks:
 * - Conversation state (greeting, ordering, confirming, done)
 * - Conversation history (all turns)
 * - Current order state (items, total)
 * - Retry counters for fallback logic
 *
 * Sessions expire after 15 minutes of inactivity.
 */

import { redis } from "../../shared/redis.js";
import type { ConversationTurn, VoiceOrderState } from "@potafo/shared";

export type ConversationPhase =
  | "GREETING"
  | "ORDERING"
  | "CONFIRMING"
  | "COMPLETED"
  | "FALLBACK";

export interface CallSession {
  callId: string;
  restaurantId: string;
  restaurantName: string;
  callerNumber: string;
  menu: any;
  conversationHistory: ConversationTurn[];
  orderState: VoiceOrderState;
  phase: ConversationPhase;
  unclearAttempts: number; // Track consecutive unclear inputs for fallback
  createdAt: number;
  lastActivityAt: number;
}

const SESSION_PREFIX = "potafo:call:";
const SESSION_TTL = 900; // 15 minutes

function sessionKey(callId: string): string {
  return `${SESSION_PREFIX}${callId}`;
}

export async function createSession(
  data: Omit<CallSession, "phase" | "unclearAttempts" | "createdAt" | "lastActivityAt">
): Promise<CallSession> {
  const session: CallSession = {
    ...data,
    phase: "GREETING",
    unclearAttempts: 0,
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
  };

  await redis.setex(sessionKey(data.callId), SESSION_TTL, JSON.stringify(session));
  return session;
}

export async function getSession(callId: string): Promise<CallSession | null> {
  const data = await redis.get(sessionKey(callId));
  if (!data) return null;
  return JSON.parse(data) as CallSession;
}

export async function updateSession(
  callId: string,
  updates: Partial<Pick<CallSession, "conversationHistory" | "orderState" | "phase" | "unclearAttempts">>
): Promise<CallSession | null> {
  const session = await getSession(callId);
  if (!session) return null;

  const updated: CallSession = {
    ...session,
    ...updates,
    lastActivityAt: Date.now(),
  };

  await redis.setex(sessionKey(callId), SESSION_TTL, JSON.stringify(updated));
  return updated;
}

export async function deleteSession(callId: string): Promise<void> {
  await redis.del(sessionKey(callId));
}

export async function addConversationTurn(
  callId: string,
  turn: ConversationTurn
): Promise<CallSession | null> {
  const session = await getSession(callId);
  if (!session) return null;

  session.conversationHistory.push(turn);
  session.lastActivityAt = Date.now();

  await redis.setex(sessionKey(callId), SESSION_TTL, JSON.stringify(session));
  return session;
}
