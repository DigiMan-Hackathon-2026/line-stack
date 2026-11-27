import type { messagingApi, webhook } from "@line/bot-sdk";

export const MENU_MESSAGE: messagingApi.TextMessage = {
  type: "text",
  text: "Pick a command:",
  quickReply: {
    items: [
      { type: "action", action: { type: "message", label: "hello", text: "hello" } },
      { type: "action", action: { type: "message", label: "help", text: "help" } },
      {
        type: "action",
        action: { type: "postback", label: "ping", data: "action=ping", displayText: "ping" },
      },
      { type: "action", action: { type: "message", label: "time", text: "time" } },
    ],
  },
};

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
