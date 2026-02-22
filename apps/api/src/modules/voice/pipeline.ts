/**
 * Voice Pipeline Orchestrator
 *
 * Coordinates the full voice conversation loop:
 * Exotel audio → STT → LLM → TTS → Exotel audio
 *
 * This is the heart of the Potafo AI ordering system.
 * Sessions are backed by Redis for crash recovery and scalability.
 */

import * as voiceService from "./voice.service.js";
import * as sttService from "./stt.service.js";
import * as ttsService from "./tts.service.js";
import * as callService from "../call/call.service.js";
import * as orderService from "../order/order.service.js";
import * as whatsappService from "../whatsapp/whatsapp.service.js";
import * as restaurantService from "../restaurant/restaurant.service.js";
import * as session from "./session.js";
import { redisPub, CHANNELS } from "../../shared/redis.js";
import type { CallSession } from "./session.js";

/**
 * Start a new voice conversation session when a call comes in.
 * Loads the restaurant's menu and generates a Malayalam greeting.
 */
export async function startSession(
  callId: string,
  virtualNumber: string,
  callerNumber: string
): Promise<{ greeting: string; greetingAudio: Buffer; callSession: CallSession }> {
  const restaurant = await restaurantService.getByVirtualNumber(virtualNumber);

  const menu = {
    categories: restaurant.categories.map((cat: any) => ({
      name: cat.name,
      nameMl: cat.nameMl,
      items: cat.items.map((item: any) => ({
        id: item.id,
        name: item.name,
        nameMl: item.nameMl,
        price: Number(item.price),
        isVeg: item.isVeg,
        variants: item.variants.map((v: any) => ({
          name: v.name,
          nameMl: v.nameMl,
          priceAdj: Number(v.priceAdj),
        })),
      })),
    })),
  };

  const callSession = await session.createSession({
    callId,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    callerNumber,
    menu,
    conversationHistory: [],
    orderState: { items: [], total: 0 },
  });

  const greeting = voiceService.buildGreeting(restaurant.name);

  // Add greeting to conversation history
  await session.addConversationTurn(callId, {
    role: "ai",
    text: greeting,
    timestamp: Date.now(),
    confidence: 1.0,
  });

  // Generate greeting audio
  const greetingAudio = await ttsService.synthesizeSpeech(greeting);

  // Transition to ordering phase
  await session.updateSession(callId, { phase: "ORDERING" });

  return { greeting, greetingAudio, callSession };
}

/**
 * Process a chunk of customer speech through the full pipeline:
 * Audio → STT → LLM → TTS → Audio response
 */
export async function processCustomerSpeech(
  callId: string,
  audioBuffer: Buffer
): Promise<{ responseAudio: Buffer; responseText: string; action: string }> {
  const callSession = await session.getSession(callId);
  if (!callSession) {
    throw new Error("No active session for this call");
  }

  // 1. STT: Convert audio to text
  const { text: customerText, confidence: sttConfidence } =
    await sttService.transcribeAudio(audioBuffer);

  // Handle empty/unrecognized speech
  if (!customerText || sttConfidence < 0.3) {
    const newAttempts = callSession.unclearAttempts + 1;

    if (newAttempts >= 3) {
      // Too many failed attempts — fallback to human
      return await handleFallback(
        callSession,
        "Could not understand customer after 3 attempts"
      );
    }

    await session.updateSession(callId, { unclearAttempts: newAttempts });

    const retryText =
      "ക്ഷമിക്കണം, എനിക്ക് മനസ്സിലായില്ല. ദയവായി വീണ്ടും പറയാമോ?";
    const retryAudio = await ttsService.synthesizeSpeech(retryText);
    return { responseAudio: retryAudio, responseText: retryText, action: "CONTINUE" };
  }

  // Reset unclear attempts on successful recognition
  await session.updateSession(callId, { unclearAttempts: 0 });

  // Add customer turn to history
  await session.addConversationTurn(callId, {
    role: "customer",
    text: customerText,
    timestamp: Date.now(),
    confidence: sttConfidence,
  });

  // Reload session to get updated history
  const updatedSession = (await session.getSession(callId))!;

  // 2. LLM: Process conversation with Claude
  const llmResponse = await voiceService.processConversationTurn(
    updatedSession.restaurantName,
    updatedSession.menu,
    updatedSession.conversationHistory,
    updatedSession.orderState
  );

  // Update order state
  await session.updateSession(callId, {
    orderState: llmResponse.orderState,
  });

  // Add AI response to history
  await session.addConversationTurn(callId, {
    role: "ai",
    text: llmResponse.responseText,
    timestamp: Date.now(),
    confidence: llmResponse.confidence,
  });

  // 3. Handle actions
  if (llmResponse.action === "CONFIRM") {
    await handleOrderConfirmation(updatedSession, llmResponse.orderState);
    await session.updateSession(callId, { phase: "COMPLETED" });
  } else if (llmResponse.action === "FALLBACK") {
    return await handleFallback(
      updatedSession,
      "AI triggered fallback — customer may need human help"
    );
  } else if (llmResponse.action === "END") {
    await endSession(callId);
  }

  // 4. TTS: Convert response to audio
  const responseAudio = await ttsService.synthesizeSpeech(
    llmResponse.responseText
  );

  // Update call transcription in database
  const finalSession = await session.getSession(callId);
  if (finalSession) {
    await callService.updateTranscription(
      callId,
      finalSession.conversationHistory,
      llmResponse.confidence
    );
  }

  return {
    responseAudio,
    responseText: llmResponse.responseText,
    action: llmResponse.action,
  };
}

/**
 * Handle confirmed order: create in DB, notify restaurant
 */
async function handleOrderConfirmation(
  callSession: CallSession,
  orderState: CallSession["orderState"]
) {
  const order = await orderService.create({
    restaurantId: callSession.restaurantId,
    customerPhone: callSession.callerNumber,
    customerName: orderState.customerName,
    type: orderState.type ?? "DELIVERY",
    callId: callSession.callId,
    items: orderState.items.map((item) => ({
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      variantName: item.variantName,
      unitPrice: item.unitPrice,
    })),
  });

  // Publish new order event for SSE clients
  await redisPub.publish(
    CHANNELS.NEW_ORDER,
    JSON.stringify({
      restaurantId: callSession.restaurantId,
      order,
    })
  );

  // Send WhatsApp alert to restaurant
  await whatsappService.sendOrderAlert(callSession.restaurantId, order);

  // Update call transcription
  const finalSession = await session.getSession(callSession.callId);
  if (finalSession) {
    await callService.updateTranscription(
      callSession.callId,
      finalSession.conversationHistory,
      0.9
    );
  }
}

/**
 * Handle fallback: notify restaurant to call customer back
 */
async function handleFallback(
  callSession: CallSession,
  reason: string
): Promise<{ responseAudio: Buffer; responseText: string; action: string }> {
  await callService.markFallback(callSession.callId, reason);

  await whatsappService.sendCallbackRequest(
    callSession.restaurantId,
    callSession.callerNumber,
    callSession.orderState
  );

  await session.updateSession(callSession.callId, { phase: "FALLBACK" });

  const fallbackText =
    "ക്ഷമിക്കണം, ഞാൻ നിങ്ങളെ ശരിയായി മനസ്സിലാക്കാൻ കഴിയുന്നില്ല. റെസ്റ്റോറന്റ് ഉടൻ നിങ്ങളെ തിരിച്ചുവിളിക്കും. നന്ദി.";
  const fallbackAudio = await ttsService.synthesizeSpeech(fallbackText);

  return {
    responseAudio: fallbackAudio,
    responseText: fallbackText,
    action: "FALLBACK",
  };
}

export async function endSession(callId: string) {
  await session.deleteSession(callId);
}

export async function getSessionState(callId: string) {
  return session.getSession(callId);
}
