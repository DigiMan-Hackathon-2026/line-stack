import { describe, expect, it } from "vitest";
import {
  checkReply,
  compareProfile,
  findLogEntry,
  parseListeningPid,
  parseTunnelUrl,
  richMenuTapPoint,
} from "./lib.js";

describe("parseTunnelUrl", () => {
  it("extracts the quick tunnel URL from cloudflared output", () => {
    const log = "INF |  https://matthew-ethical-parker-unable.trycloudflare.com  |\nINF Registered";
    expect(parseTunnelUrl(log)).toBe("https://matthew-ethical-parker-unable.trycloudflare.com");
  });

  it("returns undefined before the URL is printed", () => {
    expect(parseTunnelUrl("INF Starting tunnel")).toBeUndefined();
  });
});

describe("richMenuTapPoint", () => {
  const view = { x: 0, y: 1679, width: 1080, height: 364 };
  const size = { width: 2500, height: 843 };

  it("maps a full-size area to the center of the image view", () => {
    const area = { x: 0, y: 0, width: 2500, height: 843 };
    expect(richMenuTapPoint(area, size, view)).toEqual({ x: 540, y: 1861 });
  });

  it("maps a right-half area proportionally", () => {
    const area = { x: 1250, y: 0, width: 1250, height: 843 };
    expect(richMenuTapPoint(area, size, view)).toEqual({ x: 810, y: 1861 });
  });
});

describe("findLogEntry", () => {
  const lines = [
    JSON.stringify({ receivedAt: "2026-11-26T22:04:57.737Z", type: "message", text: "hello", reply: "old" }),
    JSON.stringify({ receivedAt: "2026-11-26T22:10:00.000Z", type: "postback", postbackData: "action=ping", reply: "pong" }),
    JSON.stringify({ receivedAt: "2026-11-26T22:10:05.000Z", type: "message", text: "hello", reply: "new" }),
    "not json",
  ];

  it("finds the first matching entry at or after `since`", () => {
    const entry = findLogEntry(lines, { since: "2026-11-26T22:05:00Z", type: "message", text: "hello" });
    expect(entry?.reply).toBe("new");
  });

  it("matches postback data", () => {
    const entry = findLogEntry(lines, { since: "2026-11-26T22:05:00Z", type: "postback", postbackData: "action=ping" });
    expect(entry?.reply).toBe("pong");
  });

  it("ignores entries before `since`", () => {
    expect(findLogEntry(lines, { since: "2026-11-26T23:00:00Z", type: "message", text: "hello" })).toBeUndefined();
  });
});

describe("checkReply", () => {
  const pattern = /^Hello from bot! \d{4}-\d{2}-\d{2}T/;

  it("passes when a reply matching the pattern was sent without error", () => {
    expect(checkReply({ reply: "Hello from bot! 2026-11-26T22:04:57.737Z" }, pattern)).toEqual({ ok: true });
  });

  it("fails on a reply error", () => {
    const result = checkReply({ reply: "Hello from bot! 2026-11-26T22:04:57.737Z", error: "400" }, pattern);
    expect(result.ok).toBe(false);
  });

  it("fails on a duplicate skip or missing reply", () => {
    expect(checkReply({ skipped: "duplicate" }, pattern).ok).toBe(false);
    expect(checkReply({}, pattern).ok).toBe(false);
  });

  it("fails when the reply does not match", () => {
    expect(checkReply({ reply: "Hi from bot! 2026-11-26T22:04:57.737Z" }, pattern).ok).toBe(false);
  });
});

describe("compareProfile", () => {
  const profile = { platform: "win32", deviceId: "R3KYB00KQJP", lineVersion: "26.19.0" };

  it("reports no mismatches for the same environment", () => {
    expect(compareProfile(profile, { ...profile })).toEqual([]);
  });

  it("lists every field that differs", () => {
    const current = { platform: "darwin", deviceId: "R3KYB00KQJP", lineVersion: "26.20.0" };
    expect(compareProfile(profile, current)).toEqual([
      "platform: profile=win32 current=darwin",
      "lineVersion: profile=26.19.0 current=26.20.0",
    ]);
  });
});

describe("parseListeningPid", () => {
  const netstat = [
    "  TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       8300",
    "  TCP    [::]:3000              [::]:0                 LISTENING       8300",
    "  TCP    0.0.0.0:30001          0.0.0.0:0              LISTENING       999",
  ].join("\r\n");

  it("returns the pid listening on the exact port", () => {
    expect(parseListeningPid(netstat, 3000)).toBe(8300);
  });

  it("returns undefined when nothing listens", () => {
    expect(parseListeningPid(netstat, 4000)).toBeUndefined();
  });
});
