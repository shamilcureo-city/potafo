/**
 * Exotel WebSocket Audio Streaming Bridge
 *
 * Handles real-time bidirectional audio streaming between Exotel and our
 * voice pipeline. When a call connects, Exotel opens a WebSocket and
 * streams MULAW audio. We process it through STT → LLM → TTS and
 * stream audio back.
 *
 * Protocol:
 * - Exotel sends: { event: "media", media: { payload: base64_audio } }
 * - Exotel sends: { event: "start", start: { callSid, from, to } }
 * - Exotel sends: { event: "stop" }
 * - We send back: { event: "media", media: { payload: base64_audio } }
 */

import { WebSocketServer, WebSocket } from "ws";
import type { Server as HTTPServer } from "http";
import * as pipeline from "./pipeline.js";
import * as sttService from "./stt.service.js";
import * as ttsService from "./tts.service.js";
import * as voiceService from "./voice.service.js";
import * as callService from "../call/call.service.js";
import * as session from "./session.js";
import type { StreamingSTTSession } from "./stt.service.js";

interface ExotelStartEvent {
  event: "start";
  start: {
    callSid: string;
    from: string;
    to: string;
    customParameters?: Record<string, string>;
  };
}

interface ExotelMediaEvent {
  event: "media";
  media: {
    payload: string; // base64-encoded MULAW audio
    timestamp: number;
  };
}

interface ExotelStopEvent {
  event: "stop";
}

type ExotelEvent = ExotelStartEvent | ExotelMediaEvent | ExotelStopEvent;

interface ActiveStream {
  callId: string;
  callerNumber: string;
  virtualNumber: string;
  sttSession: StreamingSTTSession;
  audioBuffer: Buffer[];
  isProcessing: boolean;
  silenceTimer: NodeJS.Timeout | null;
}

const SILENCE_TIMEOUT = 2000; // 2 seconds of silence = end of utterance

/**
 * Attach WebSocket server to the HTTP server for Exotel streaming.
 * Exotel connects to ws://your-server/ws/exotel-stream
 */
export function attachWebSocketServer(server: HTTPServer) {
  const wss = new WebSocketServer({
    server,
    path: "/ws/exotel-stream",
  });

  console.log("Exotel WebSocket streaming bridge ready at /ws/exotel-stream");

  wss.on("connection", (ws: WebSocket) => {
    let activeStream: ActiveStream | null = null;

    ws.on("message", async (data: Buffer | string) => {
      try {
        const message: ExotelEvent = JSON.parse(
          typeof data === "string" ? data : data.toString()
        );

        switch (message.event) {
          case "start":
            activeStream = await handleStreamStart(ws, message);
            break;

          case "media":
            if (activeStream) {
              handleMediaChunk(ws, activeStream, message);
            }
            break;

          case "stop":
            if (activeStream) {
              await handleStreamStop(activeStream);
              activeStream = null;
            }
            break;
        }
      } catch (err) {
        console.error("Exotel stream error:", err);
      }
    });

    ws.on("close", async () => {
      if (activeStream) {
        await handleStreamStop(activeStream);
        activeStream = null;
      }
    });

    ws.on("error", (err) => {
      console.error("Exotel WebSocket error:", err);
    });
  });

  return wss;
}

/**
 * Handle call start: initialize pipeline session and send greeting
 */
async function handleStreamStart(
  ws: WebSocket,
  event: ExotelStartEvent
): Promise<ActiveStream> {
  const { callSid, from, to } = event.start;
  console.log(`Call started: ${callSid} from ${from} to ${to}`);

  // Create call record in DB
  const call = await callService.createFromExotel({
    exotelCallSid: callSid,
    callerNumber: from,
    virtualNumber: to,
  });

  // Start voice pipeline session
  const { greetingAudio } = await pipeline.startSession(
    call.id,
    to,
    from
  );

  // Send greeting audio back to caller
  if (greetingAudio.length > 0) {
    sendAudio(ws, greetingAudio);
  }

  // Set up streaming STT for this call
  const sttSession = sttService.createStreamingSession();

  const stream: ActiveStream = {
    callId: call.id,
    callerNumber: from,
    virtualNumber: to,
    sttSession,
    audioBuffer: [],
    isProcessing: false,
    silenceTimer: null,
  };

  // When STT gets a final result, process it through the LLM pipeline
  sttSession.onResult(async (text, confidence, isFinal) => {
    if (isFinal && text) {
      await processUtterance(ws, stream, text, confidence);
    }
  });

  sttSession.onError((err) => {
    console.error(`STT error for call ${call.id}:`, err);
  });

  return stream;
}

/**
 * Handle incoming audio chunk from Exotel
 */
function handleMediaChunk(
  ws: WebSocket,
  stream: ActiveStream,
  event: ExotelMediaEvent
) {
  const audioChunk = Buffer.from(event.media.payload, "base64");

  // Feed audio to streaming STT
  stream.sttSession.write(audioChunk);

  // Collect audio chunks for batch fallback
  stream.audioBuffer.push(audioChunk);

  // Reset silence timer — if no audio for SILENCE_TIMEOUT, treat as end of utterance
  if (stream.silenceTimer) {
    clearTimeout(stream.silenceTimer);
  }
  stream.silenceTimer = setTimeout(async () => {
    if (!stream.isProcessing && stream.audioBuffer.length > 0) {
      // Silence detected — end current STT stream and process collected audio
      stream.sttSession.end();

      // Create a new STT session for the next utterance
      stream.sttSession = sttService.createStreamingSession();
      stream.sttSession.onResult(async (text, confidence, isFinal) => {
        if (isFinal && text) {
          await processUtterance(ws, stream, text, confidence);
        }
      });
      stream.sttSession.onError((err) => {
        console.error(`STT error for call ${stream.callId}:`, err);
      });
    }
  }, SILENCE_TIMEOUT);
}

/**
 * Process a complete customer utterance through LLM and respond with TTS
 */
async function processUtterance(
  ws: WebSocket,
  stream: ActiveStream,
  text: string,
  confidence: number
) {
  if (stream.isProcessing) return;
  stream.isProcessing = true;

  try {
    // Clear collected audio buffer
    stream.audioBuffer = [];

    // Add customer text to session and process through LLM
    const callSession = await session.getSession(stream.callId);
    if (!callSession) return;

    await session.addConversationTurn(stream.callId, {
      role: "customer",
      text,
      timestamp: Date.now(),
      confidence,
    });

    const updatedSession = (await session.getSession(stream.callId))!;

    // Process through Claude LLM
    const llmResponse = await voiceService.processConversationTurn(
      updatedSession.restaurantName,
      updatedSession.menu,
      updatedSession.conversationHistory,
      updatedSession.orderState
    );

    // Update session state
    await session.updateSession(stream.callId, {
      orderState: llmResponse.orderState,
    });

    await session.addConversationTurn(stream.callId, {
      role: "ai",
      text: llmResponse.responseText,
      timestamp: Date.now(),
      confidence: llmResponse.confidence,
    });

    // Generate TTS response
    const responseAudio = await ttsService.synthesizeSpeech(
      llmResponse.responseText
    );

    // Send audio back to caller
    if (responseAudio.length > 0) {
      sendAudio(ws, responseAudio);
    }

    // Update transcription in DB
    const finalSession = await session.getSession(stream.callId);
    if (finalSession) {
      await callService.updateTranscription(
        stream.callId,
        finalSession.conversationHistory,
        llmResponse.confidence
      );
    }

    // Handle terminal actions
    if (llmResponse.action === "CONFIRM" || llmResponse.action === "END" || llmResponse.action === "FALLBACK") {
      // Give time for audio to play before closing
      setTimeout(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      }, 5000);
    }
  } catch (err) {
    console.error(`Error processing utterance for call ${stream.callId}:`, err);
  } finally {
    stream.isProcessing = false;
  }
}

/**
 * Handle call end: clean up session and STT stream
 */
async function handleStreamStop(stream: ActiveStream) {
  console.log(`Call ended: ${stream.callId}`);

  if (stream.silenceTimer) {
    clearTimeout(stream.silenceTimer);
  }

  stream.sttSession.end();
  await pipeline.endSession(stream.callId);
}

/**
 * Send audio buffer back to Exotel as base64-encoded media event
 */
function sendAudio(ws: WebSocket, audioBuffer: Buffer) {
  if (ws.readyState !== WebSocket.OPEN) return;

  // Exotel expects audio in chunks (~20ms each, 160 bytes for 8kHz MULAW)
  const CHUNK_SIZE = 160;
  for (let i = 0; i < audioBuffer.length; i += CHUNK_SIZE) {
    const chunk = audioBuffer.subarray(i, i + CHUNK_SIZE);
    ws.send(
      JSON.stringify({
        event: "media",
        media: {
          payload: chunk.toString("base64"),
        },
      })
    );
  }
}
