/**
 * Voice Pipeline Orchestrator
 *
 * Coordinates the full voice conversation loop:
 * Exotel audio → STT → LLM → TTS → Exotel audio
 *
 * This is the heart of the Potafo AI ordering system.
 */

import * as voiceService from "./voice.service.js";
import * as sttService from "./stt.service.js";
import * as ttsService from "./tts.service.js";
import * as callService from "../call/call.service.js";
import * as orderService from "../order/order.service.js";
import * as whatsappService from "../whatsapp/whatsapp.service.js";
import * as restaurantService from "../restaurant/restaurant.service.js";
import type { ConversationTurn, VoiceOrderState } from "@potafo/shared";

interface PipelineSession {
  callId: string;
  restaurantId: string;
  restaurantName: string;
  callerNumber: string;
  menu: any;
  conversationHistory: ConversationTurn[];
  orderState: VoiceOrderState;
}

const activeSessions = new Map<string, PipelineSession>();

export async function startSession(
  callId: string,
  virtualNumber: string,
  callerNumber: string
): Promise<{ greeting: string; session: PipelineSession }> {
  // Load restaurant and menu
  const restaurant = await restaurantService.getByVirtualNumber(virtualNumber);

  const menu = {
    categories: restaurant.categories.map((cat) => ({
      name: cat.name,
      nameMl: cat.nameMl,
      items: cat.items.map((item) => ({
        id: item.id,
        name: item.name,
        nameMl: item.nameMl,
        price: Number(item.price),
        isVeg: item.isVeg,
        variants: item.variants.map((v) => ({
          name: v.name,
          nameMl: v.nameMl,
          priceAdj: Number(v.priceAdj),
        })),
      })),
    })),
  };

  const session: PipelineSession = {
    callId,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    callerNumber,
    menu,
    conversationHistory: [],
    orderState: { items: [], total: 0 },
  };

  activeSessions.set(callId, session);

  const greeting = voiceService.buildGreeting(restaurant.name);

  // Add greeting to history
  session.conversationHistory.push({
    role: "ai",
    text: greeting,
    timestamp: Date.now(),
    confidence: 1.0,
  });

  return { greeting, session };
}

export async function processCustomerSpeech(
  callId: string,
  audioBuffer: Buffer
): Promise<{ responseAudio: Buffer; action: string }> {
  const session = activeSessions.get(callId);
  if (!session) {
    throw new Error("No active session for this call");
  }

  // 1. STT: Convert audio to text
  const { text: customerText, confidence: sttConfidence } =
    await sttService.transcribeAudio(audioBuffer);

  // Add customer turn to history
  session.conversationHistory.push({
    role: "customer",
    text: customerText,
    timestamp: Date.now(),
    confidence: sttConfidence,
  });

  // 2. LLM: Process conversation
  const llmResponse = await voiceService.processConversationTurn(
    session.restaurantName,
    session.menu,
    session.conversationHistory,
    session.orderState
  );

  // Update order state
  session.orderState = llmResponse.orderState;

  // Add AI response to history
  session.conversationHistory.push({
    role: "ai",
    text: llmResponse.responseText,
    timestamp: Date.now(),
    confidence: llmResponse.confidence,
  });

  // 3. Handle actions
  if (llmResponse.action === "CONFIRM") {
    await handleOrderConfirmation(session);
  } else if (llmResponse.action === "FALLBACK") {
    await handleFallback(session, "AI confidence too low or customer requested human");
  } else if (llmResponse.action === "END") {
    await endSession(callId);
  }

  // 4. TTS: Convert response to audio
  const responseAudio = await ttsService.synthesizeSpeech(
    llmResponse.responseText
  );

  // Update call transcription
  await callService.updateTranscription(
    callId,
    session.conversationHistory,
    llmResponse.confidence
  );

  return { responseAudio, action: llmResponse.action };
}

async function handleOrderConfirmation(session: PipelineSession) {
  // Create order in database
  const order = await orderService.create({
    restaurantId: session.restaurantId,
    customerPhone: session.callerNumber,
    type: session.orderState.type ?? "DELIVERY",
    callId: session.callId,
    items: session.orderState.items.map((item) => ({
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      variantName: item.variantName,
      unitPrice: item.unitPrice,
    })),
  });

  // Send WhatsApp alert to restaurant
  await whatsappService.sendOrderAlert(session.restaurantId, order);

  // Update call status
  await callService.updateTranscription(
    session.callId,
    session.conversationHistory,
    0.9
  );
}

async function handleFallback(session: PipelineSession, reason: string) {
  // Mark call as fallback
  await callService.markFallback(session.callId, reason);

  // Send WhatsApp callback request to restaurant
  await whatsappService.sendCallbackRequest(
    session.restaurantId,
    session.callerNumber,
    session.orderState
  );
}

export function endSession(callId: string) {
  activeSessions.delete(callId);
}

export function getSession(callId: string) {
  return activeSessions.get(callId);
}
