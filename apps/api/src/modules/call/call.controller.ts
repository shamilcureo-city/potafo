import { Request, Response, NextFunction } from "express";
import * as callService from "./call.service.js";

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

// Exotel webhook: new incoming call
export async function handleIncoming(req: Request, res: Response, next: NextFunction) {
  try {
    const { CallSid, From, To } = req.body;
    const call = await callService.createFromExotel({
      exotelCallSid: CallSid,
      callerNumber: From,
      virtualNumber: To,
    });

    // Return TwiML-like response to Exotel to connect to our voice engine
    // In production, this would return applet XML or connect to a WebSocket
    res.type("application/xml").send(`
      <Response>
        <Say language="ml-IN">പൊട്ടാഫോയിലേക്ക് സ്വാഗതം. ദയവായി കാത്തിരിക്കൂ.</Say>
      </Response>
    `);
  } catch (err) {
    next(err);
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
