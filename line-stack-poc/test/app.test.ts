import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { signBody } from "../src/signature.js";
import type { webhook } from "@line/bot-sdk";

const SECRET = "0123456789abcdef0123456789abcdef";
let server: Server | undefined;

afterEach(() => {
  server?.close();
  server = undefined;
});

async function start(onEvents: (events: webhook.Event[]) => void) {
  const app = createApp({ channelSecret: SECRET, onEvents });
  server = app.listen(0);
  await new Promise((resolve) => server!.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}

describe("createApp", () => {
  it("answers /healthz", async () => {
    const base = await start(() => {});
    const res = await fetch(`${base}/healthz`);
    expect(res.status).toBe(200);
  });

  it("accepts a correctly signed webhook and hands events over", async () => {
    const received: webhook.Event[][] = [];
    const base = await start((events) => received.push(events));
    const body = JSON.stringify({ destination: "Ubot", events: [{ type: "unknown" }] });

    const res = await fetch(`${base}/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-line-signature": signBody(body, SECRET) },
      body,
    });

    expect(res.status).toBe(200);
    expect(received).toEqual([[{ type: "unknown" }]]);
  });

  it("rejects a webhook with a wrong signature", async () => {
    const received: webhook.Event[][] = [];
    const base = await start((events) => received.push(events));
    const body = JSON.stringify({ destination: "Ubot", events: [] });

    const res = await fetch(`${base}/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-line-signature": "wrong" },
      body,
    });

    expect(res.status).toBe(401);
    expect(received).toHaveLength(0);
  });
});
