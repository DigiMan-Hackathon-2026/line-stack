import { describe, expect, it } from "vitest";
import { decideReply } from "../src/reply-rules.js";
import { MENU_MESSAGE, messageEvent, postbackEvent } from "./fixtures.js";

const NOW = new Date("2026-11-27T01:02:03.456Z");

describe("decideReply", () => {
  it("replies to hello with a timestamped greeting", () => {
    expect(decideReply(messageEvent("hello"), NOW)).toEqual({
      type: "text",
      text: "Hello from bot! 2026-11-27T01:02:03.456Z",
    });
  });

  it("ignores case and surrounding whitespace for hello", () => {
    expect(decideReply(messageEvent("  Hello "), NOW)).toEqual({
      type: "text",
      text: "Hello from bot! 2026-11-27T01:02:03.456Z",
    });
  });

  it("replies to help with the command list", () => {
    expect(decideReply(messageEvent("help"), NOW)).toEqual({
      type: "text",
      text: "Commands: hello (greeting with the time), help (this list), time (current time, KST). Tap the rich menu to get pong.",
    });
  });

  it("ignores case and surrounding whitespace for help", () => {
    expect(decideReply(messageEvent(" HELP  "), NOW)).toEqual({
      type: "text",
      text: "Commands: hello (greeting with the time), help (this list), time (current time, KST). Tap the rich menu to get pong.",
    });
  });

  it("does not reply to text that only contains help", () => {
    expect(decideReply(messageEvent("help me"), NOW)).toBeNull();
  });

  it("does not reply to other text", () => {
    expect(decideReply(messageEvent("hello there"), NOW)).toBeNull();
  });

  it("replies to time with the current Korea time", () => {
    expect(decideReply(messageEvent("time"), NOW)).toEqual({
      type: "text",
      text: "Time (KST): 2026-11-27 10:02:03",
    });
  });

  it("ignores case and surrounding whitespace for time", () => {
    expect(decideReply(messageEvent(" TIME "), NOW)).toEqual({
      type: "text",
      text: "Time (KST): 2026-11-27 10:02:03",
    });
  });

  it("does not reply to text that only contains time", () => {
    expect(decideReply(messageEvent("time please"), NOW)).toBeNull();
  });

  it("replies to menu with hello, help, ping and time quick reply buttons", () => {
    expect(decideReply(messageEvent("menu"), NOW)).toEqual(MENU_MESSAGE);
  });

  it("ignores case and surrounding whitespace for menu", () => {
    expect(decideReply(messageEvent(" MENU "), NOW)).toEqual(MENU_MESSAGE);
  });

  it("does not reply to text that only contains menu", () => {
    expect(decideReply(messageEvent("menu please"), NOW)).toBeNull();
  });

  it("replies to postback action=ping with pong", () => {
    expect(decideReply(postbackEvent("action=ping"), NOW)).toEqual({
      type: "text",
      text: "pong 2026-11-27T01:02:03.456Z",
    });
  });

  it("accepts action=ping among other postback params", () => {
    expect(decideReply(postbackEvent("foo=1&action=ping"), NOW)).toEqual({
      type: "text",
      text: "pong 2026-11-27T01:02:03.456Z",
    });
  });

  it("does not reply to other postbacks", () => {
    expect(decideReply(postbackEvent("action=buy"), NOW)).toBeNull();
  });

  it("does not reply to unknown event types", () => {
    const follow = { ...messageEvent("hello"), type: "follow" } as never;
    expect(decideReply(follow, NOW)).toBeNull();
  });
});
