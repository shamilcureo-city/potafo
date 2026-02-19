import Anthropic from "@anthropic-ai/sdk";
import { env } from "../../config/env.js";
import type { LLMResponse, VoiceOrderState, ConversationTurn } from "@potafo/shared";

const anthropic = env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  : null;

interface MenuForAI {
  categories: {
    name: string;
    nameMl?: string | null;
    items: {
      id: string;
      name: string;
      nameMl?: string | null;
      price: number;
      isVeg: boolean;
      variants: { name: string; nameMl?: string | null; priceAdj: number }[];
    }[];
  }[];
}

function buildSystemPrompt(restaurantName: string, menu: MenuForAI): string {
  const menuJson = JSON.stringify(menu, null, 2);

  return `You are a friendly Malayalam-speaking phone order assistant for ${restaurantName}.

## Rules:
- Speak in Malayalam. Use English only for menu item names if the customer uses English.
- Extract: items, quantity, variants, delivery/pickup, customer name (if offered).
- Always confirm each item after the customer says it.
- Read back full order with total before final confirmation.
- If unsure about an item, ask for clarification — do not guess.
- If the customer asks for something not on the menu, politely say it's unavailable and suggest similar items.
- If you cannot understand after 2 attempts, trigger FALLBACK.
- Keep responses concise (2-3 sentences max) for natural phone conversation.

## Menu:
${menuJson}

## Response Format:
Always respond with valid JSON only:
{
  "responseText": "Malayalam text to speak to customer",
  "orderState": { "items": [{ "menuItemId": "...", "name": "...", "quantity": 1, "unitPrice": 100 }], "total": 100 },
  "action": "CONTINUE",
  "confidence": 0.9
}

Actions:
- CONTINUE: conversation is ongoing, need more info
- CONFIRM: customer confirmed the order, ready to place
- FALLBACK: cannot understand or customer requests human
- END: customer wants to cancel/end call`;
}

export async function processConversationTurn(
  restaurantName: string,
  menu: MenuForAI,
  conversationHistory: ConversationTurn[],
  currentOrderState: VoiceOrderState
): Promise<LLMResponse> {
  if (!anthropic) {
    return {
      responseText: "ക്ഷമിക്കണം, സിസ്റ്റത്തിൽ ഒരു പ്രശ്നമുണ്ട്. ദയവായി പിന്നീട് വിളിക്കൂ.",
      orderState: currentOrderState,
      action: "FALLBACK",
      confidence: 0,
    };
  }

  const systemPrompt = buildSystemPrompt(restaurantName, menu);

  // Build message history for Claude
  const messages: Anthropic.MessageParam[] = conversationHistory.map((turn) => ({
    role: turn.role === "customer" ? ("user" as const) : ("assistant" as const),
    content: turn.role === "ai" ? JSON.stringify({
      responseText: turn.text,
      orderState: currentOrderState,
      action: "CONTINUE",
      confidence: turn.confidence ?? 0.8,
    }) : turn.text,
  }));

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 1024,
    system: systemPrompt,
    messages,
  });

  const content = response.content[0];
  if (content.type !== "text") {
    return {
      responseText: "ക്ഷമിക്കണം, എനിക്ക് മനസ്സിലായില്ല. വീണ്ടും പറയാമോ?",
      orderState: currentOrderState,
      action: "CONTINUE",
      confidence: 0.3,
    };
  }

  try {
    return JSON.parse(content.text) as LLMResponse;
  } catch {
    return {
      responseText: content.text,
      orderState: currentOrderState,
      action: "CONTINUE",
      confidence: 0.5,
    };
  }
}

export function buildGreeting(restaurantName: string): string {
  return `പൊട്ടാഫോയിലേക്ക് സ്വാഗതം, ${restaurantName}. നിങ്ങളുടെ ഓർഡർ എന്താണ്?`;
}
