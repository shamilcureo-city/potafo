export type CallStatus =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FALLBACK"
  | "MISSED"
  | "FAILED";

export interface Call {
  id: string;
  restaurantId: string;
  exotelCallSid: string;
  callerNumber: string;
  virtualNumber: string;
  status: CallStatus;
  duration?: number | null;
  recordingUrl?: string | null;
  transcription?: ConversationTurn[] | null;
  aiConfidence?: number | null;
  fallbackReason?: string | null;
  createdAt: Date;
  endedAt?: Date | null;
}

export interface ConversationTurn {
  role: "customer" | "ai";
  text: string;
  timestamp: number;
  confidence?: number;
}
