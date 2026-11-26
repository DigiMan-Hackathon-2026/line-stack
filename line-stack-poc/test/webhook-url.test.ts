import { describe, expect, it } from "vitest";
import { toWebhookUrl } from "../scripts/lib/webhook-url.js";

describe("toWebhookUrl", () => {
  it("appends /webhook to a bare tunnel URL", () => {
    expect(toWebhookUrl("https://abc.trycloudflare.com")).toBe("https://abc.trycloudflare.com/webhook");
    expect(toWebhookUrl("https://abc.trycloudflare.com/")).toBe("https://abc.trycloudflare.com/webhook");
  });

  it("keeps an explicit path", () => {
    expect(toWebhookUrl("https://abc.trycloudflare.com/webhook")).toBe("https://abc.trycloudflare.com/webhook");
  });

  it("rejects http and malformed URLs", () => {
    expect(() => toWebhookUrl("http://abc.trycloudflare.com")).toThrow(/https/);
    expect(() => toWebhookUrl("not a url")).toThrow();
  });
});
