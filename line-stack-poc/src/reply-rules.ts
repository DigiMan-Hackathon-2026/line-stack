import type { webhook } from "@line/bot-sdk";

/** Decides the reply text for an event, or null when the bot stays silent. */
export function decideReply(event: webhook.Event, now: Date): string | null {
  const stamp = now.toISOString();

  if (event.type === "message" && event.message.type === "text") {
    return event.message.text.trim().toLowerCase() === "hello"
      ? `Hello from bot! ${stamp}`
      : null;
  }

  if (event.type === "postback") {
    const action = new URLSearchParams(event.postback.data).get("action");
    return action === "ping" ? `pong ${stamp}` : null;
  }

  return null;
}
