import type { webhook } from "@line/bot-sdk";

const HELP_TEXT =
  "Commands: hello (greeting with the time), help (this list). Tap the rich menu to get pong.";

/** Decides the reply text for an event, or null when the bot stays silent. */
export function decideReply(event: webhook.Event, now: Date): string | null {
  const stamp = now.toISOString();

  if (event.type === "message" && event.message.type === "text") {
    const text = event.message.text.trim().toLowerCase();
    if (text === "hello") return `Hello from bot! ${stamp}`;
    if (text === "help") return HELP_TEXT;
    return null;
  }

  if (event.type === "postback") {
    const action = new URLSearchParams(event.postback.data).get("action");
    return action === "ping" ? `pong ${stamp}` : null;
  }

  return null;
}
