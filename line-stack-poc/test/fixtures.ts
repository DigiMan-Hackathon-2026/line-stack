import type { webhook } from "@line/bot-sdk";

const BASE = {
  mode: "active" as const,
  timestamp: 1_764_205_323_456,
  source: { type: "user" as const, userId: "U00000000000000000000000000000000" },
  deliveryContext: { isRedelivery: false },
  replyToken: "test-reply-token",
};

export function messageEvent(text: string, webhookEventId = "01TESTMESSAGE"): webhook.Event {
  return {
    ...BASE,
    type: "message",
    webhookEventId,
    message: { type: "text", id: "1", text, quoteToken: "q" },
  };
}

export function postbackEvent(data: string, webhookEventId = "01TESTPOSTBACK"): webhook.Event {
  return {
    ...BASE,
    type: "postback",
    webhookEventId,
    postback: { data },
  };
}
