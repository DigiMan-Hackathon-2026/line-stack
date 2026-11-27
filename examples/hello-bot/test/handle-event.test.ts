import type { messagingApi } from "@line/bot-sdk";
import { describe, expect, it } from "vitest";
import { createDeduper } from "../src/dedupe.js";
import { handleEvent, type HandlerDeps } from "../src/handle-event.js";
import type { LogEntry } from "../src/webhook-log.js";
import { MENU_MESSAGE, messageEvent, postbackEvent } from "./fixtures.js";

const NOW = new Date("2026-11-27T01:02:03.456Z");

function makeDeps(reply: HandlerDeps["reply"] = async () => {}) {
  const entries: LogEntry[] = [];
  const replies: Array<{ token: string; message: messagingApi.TextMessage }> = [];
  const deps: HandlerDeps = {
    deduper: createDeduper(100),
    now: () => NOW,
    log: async (entry) => {
      entries.push(entry);
    },
    reply: async (token, message) => {
      replies.push({ token, message });
      await reply(token, message);
    },
  };
  return { deps, entries, replies };
}

describe("handleEvent", () => {
  it("replies to hello and logs the event with the sent reply", async () => {
    const { deps, entries, replies } = makeDeps();
    await handleEvent(messageEvent("hello", "E1"), deps);

    expect(replies).toEqual([
      {
        token: "test-reply-token",
        message: { type: "text", text: "Hello from bot! 2026-11-27T01:02:03.456Z" },
      },
    ]);
    expect(entries).toEqual([
      {
        receivedAt: "2026-11-27T01:02:03.456Z",
        webhookEventId: "E1",
        type: "message",
        isRedelivery: false,
        userId: "U00000000000000000000000000000000",
        text: "hello",
        reply: "Hello from bot! 2026-11-27T01:02:03.456Z",
      },
    ]);
  });

  it("replies to menu with the quick reply message and logs its text", async () => {
    const { deps, entries, replies } = makeDeps();
    await handleEvent(messageEvent("menu", "E6"), deps);

    expect(replies).toEqual([{ token: "test-reply-token", message: MENU_MESSAGE }]);
    expect(entries).toEqual([
      {
        receivedAt: "2026-11-27T01:02:03.456Z",
        webhookEventId: "E6",
        type: "message",
        isRedelivery: false,
        userId: "U00000000000000000000000000000000",
        text: "menu",
        reply: "Pick a command:",
      },
    ]);
  });

  it("logs postback data", async () => {
    const { deps, entries } = makeDeps();
    await handleEvent(postbackEvent("action=ping", "E2"), deps);
    expect(entries[0]).toMatchObject({ type: "postback", postbackData: "action=ping" });
    expect(entries[0]?.reply).toBe("pong 2026-11-27T01:02:03.456Z");
  });

  it("skips a duplicate webhookEventId without replying again", async () => {
    const { deps, entries, replies } = makeDeps();
    await handleEvent(messageEvent("hello", "E3"), deps);
    await handleEvent(messageEvent("hello", "E3"), deps);

    expect(replies).toHaveLength(1);
    expect(entries[1]).toMatchObject({ webhookEventId: "E3", skipped: "duplicate" });
    expect(entries[1]?.reply).toBeUndefined();
  });

  it("logs a reply failure instead of throwing", async () => {
    const { deps, entries } = makeDeps(async () => {
      throw new Error("Invalid reply token");
    });
    await expect(handleEvent(messageEvent("hello", "E4"), deps)).resolves.toBeUndefined();
    expect(entries[0]).toMatchObject({
      reply: "Hello from bot! 2026-11-27T01:02:03.456Z",
      error: "Invalid reply token",
    });
  });

  it("logs events that need no reply", async () => {
    const { deps, entries, replies } = makeDeps();
    await handleEvent(messageEvent("something else", "E5"), deps);
    expect(replies).toHaveLength(0);
    expect(entries[0]).toMatchObject({ text: "something else" });
    expect(entries[0]?.reply).toBeUndefined();
  });
});
