export type ConversationAction = "CONTINUE" | "CONFIRM" | "FALLBACK" | "END";

export interface VoiceOrderState {
  items: VoiceOrderItem[];
  type?: "DELIVERY" | "PICKUP" | "DINEIN";
  customerName?: string;
  total: number;
}

export interface VoiceOrderItem {
  menuItemId: string;
  name: string;
  nameMl?: string;
  quantity: number;
  variantName?: string;
  unitPrice: number;
}

export interface LLMResponse {
  responseText: string;
  orderState: VoiceOrderState;
  action: ConversationAction;
  confidence: number;
}
