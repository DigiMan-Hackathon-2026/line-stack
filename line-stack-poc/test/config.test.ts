import { describe, expect, it } from "vitest";
import { readConfig } from "../src/config.js";

const VALID = {
  LINE_CHANNEL_SECRET: "0123456789abcdef0123456789abcdef",
  LINE_CHANNEL_ACCESS_TOKEN: "token",
};

describe("readConfig", () => {
  it("reads secrets and applies defaults", () => {
    expect(readConfig(VALID)).toEqual({
      channelSecret: VALID.LINE_CHANNEL_SECRET,
      channelAccessToken: "token",
      port: 3000,
      logPath: "logs/webhook.jsonl",
    });
  });

  it("reads PORT when set", () => {
    expect(readConfig({ ...VALID, PORT: "4000" }).port).toBe(4000);
  });

  it("names every missing variable without echoing values", () => {
    expect(() => readConfig({})).toThrow(/LINE_CHANNEL_SECRET.*LINE_CHANNEL_ACCESS_TOKEN/);
  });

  it("rejects an invalid PORT", () => {
    expect(() => readConfig({ ...VALID, PORT: "abc" })).toThrow(/PORT/);
  });
});
