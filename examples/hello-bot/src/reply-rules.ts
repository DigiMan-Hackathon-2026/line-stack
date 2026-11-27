import type { messagingApi, webhook } from "@line/bot-sdk";

const HELP_TEXT =
  "Commands: hello (greeting with the time), help (this list), time (current time, KST). Tap the rich menu to get pong.";

/** Quick reply buttons for `menu`. Each one triggers a reply below. */
const MENU_BUTTONS: readonly messagingApi.Action[] = [
  { type: "message", label: "hello", text: "hello" },
  { type: "message", label: "help", text: "help" },
  { type: "postback", label: "ping", data: "action=ping", displayText: "ping" },
  { type: "message", label: "time", text: "time" },
];

const MENU_MESSAGE: messagingApi.TextMessage = {
  type: "text",
  text: "Pick a command:",
  quickReply: { items: MENU_BUTTONS.map((action) => ({ type: "action", action })) },
};

/** `2026-11-27 10:02:03`: the sv-SE locale formats as ISO date and 24-hour time. */
function koreaTime(now: Date): string {
  return now.toLocaleString("sv-SE", { timeZone: "Asia/Seoul" });
}

function textMessage(text: string): messagingApi.TextMessage {
  return { type: "text", text };
}

/** Decides the reply message for an event, or null when the bot stays silent. */
export function decideReply(event: webhook.Event, now: Date): messagingApi.TextMessage | null {
  const stamp = now.toISOString();

  if (event.type === "message" && event.message.type === "text") {
    const text = event.message.text.trim().toLowerCase();
    if (text === "hello") return textMessage(`Hello from bot! ${stamp}`);
    if (text === "help") return textMessage(HELP_TEXT);
    if (text === "time") return textMessage(`Time (KST): ${koreaTime(now)}`);
    if (text === "menu") return MENU_MESSAGE;
    return null;
  }

  if (event.type === "postback") {
    const action = new URLSearchParams(event.postback.data).get("action");
    return action === "ping" ? textMessage(`pong ${stamp}`) : null;
  }

  return null;
}
