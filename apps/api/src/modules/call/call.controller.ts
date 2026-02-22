import { Request, Response, NextFunction } from "express";
import * as callService from "./call.service.js";
import * as pipeline from "../voice/pipeline.js";

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const calls = await callService.listByRestaurant(req.params.restaurantId);
    res.json(calls);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const call = await callService.getById(req.params.id);
    res.json(call);
  } catch (err) {
    next(err);
  }
}

/**
 * Exotel webhook: new incoming call.
 *
 * Two modes:
 * 1. Streaming mode (preferred): Return XML that connects to our WebSocket.
 *    Exotel streams audio in real-time, we process with STT/LLM/TTS.
 * 2. Passthru mode: Return XML with greeting, then Exotel will POST
 *    subsequent audio to our voice exchange endpoint.
 */
export async function handleIncoming(req: Request, res: Response, next: NextFunction) {
  try {
    const { CallSid, From, To } = req.body;
    const call = await callService.createFromExotel({
      exotelCallSid: CallSid,
      callerNumber: From,
      virtualNumber: To,
    });

    // Start the voice pipeline session
    const { greeting } = await pipeline.startSession(call.id, To, From);

    // Determine the WebSocket URL for streaming
    const host = req.get("host") ?? "localhost:3001";
    const protocol = req.protocol === "https" ? "wss" : "ws";
    const streamUrl = `${protocol}://${host}/ws/exotel-stream`;

    // Return Exotel-compatible XML response
    // This tells Exotel to stream audio to our WebSocket endpoint
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="ml-IN">${greeting}</Say>
  <Connect>
    <Stream url="${streamUrl}">
      <Parameter name="callSid" value="${CallSid}" />
      <Parameter name="callId" value="${call.id}" />
    </Stream>
  </Connect>
</Response>`);
  } catch (err) {
    // On error, return a fallback message
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="ml-IN">ക്ഷമിക്കണം, സിസ്റ്റത്തിൽ ഒരു പ്രശ്നമുണ്ട്. ദയവായി പിന്നീട് വിളിക്കൂ.</Say>
</Response>`);
    console.error("Incoming call handler error:", err);
  }
}

// Exotel webhook: call status update
export async function handleStatusUpdate(req: Request, res: Response, next: NextFunction) {
  try {
    const { CallSid, Status, Duration } = req.body;
    await callService.updateFromExotel(CallSid, {
      status: Status === "completed" ? "COMPLETED" : Status === "no-answer" ? "MISSED" : "FAILED",
      duration: Duration ? parseInt(Duration, 10) : undefined,
    });
    res.status(200).send("OK");
  } catch (err) {
    next(err);
  }
}

// Exotel webhook: recording ready
export async function handleRecording(req: Request, res: Response, next: NextFunction) {
  try {
    const { CallSid, RecordingUrl } = req.body;
    await callService.updateRecording(CallSid, RecordingUrl);
    res.status(200).send("OK");
  } catch (err) {
    next(err);
  }
}

/**
 * HTTP-based voice endpoint for non-streaming fallback.
 * Accepts raw audio POST, processes through pipeline, returns audio response.
 */
export async function handleVoiceExchange(req: Request, res: Response, next: NextFunction) {
  try {
    const { callId } = req.params;
    const audioBuffer = req.body as Buffer;

    const { responseAudio, action } = await pipeline.processCustomerSpeech(
      callId,
      audioBuffer
    );

    res.set({
      "Content-Type": "audio/mulaw",
      "X-Action": action,
    });
    res.send(responseAudio);
  } catch (err) {
    next(err);
  }
}
