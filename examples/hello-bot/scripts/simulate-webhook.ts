/**
 * Sends a signed fake webhook event to the local bot server.
 *
 *   npm run simulate -- --text hello
 *   npm run simulate -- --postback action=ping
 *   npm run simulate -- --text hello --event-id SAME   (send twice to test dedupe)
 *   npm run simulate -- --text hello --bad-signature   (expects 401)
 *
 * The reply token is fake, so the reply API call fails; the server should log that error and keep running.
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { loadConfig } from "../src/config.js";
import { signBody } from "../src/signature.js";
import { fail, parseArgs } from "./lib/args.js";

const FAKE_USER_ID = "U00000000000000000000000000000000";

function buildEvent(args: Record<string, string | true>) {
  const base = {
    mode: "active",
    timestamp: Date.now(),
    source: { type: "user", userId: FAKE_USER_ID },
    webhookEventId: typeof args["event-id"] === "string" ? args["event-id"] : `SIM${randomUUID()}`,
    deliveryContext: { isRedelivery: false },
    replyToken: `fake-${randomUUID()}`,
  };
  if (typeof args.text === "string") {
    return { ...base, type: "message", message: { type: "text", id: "0", text: args.text, quoteToken: "sim" } };
  }
  if (typeof args.postback === "string") {
    return { ...base, type: "postback", postback: { data: args.postback } };
  }
  return fail("Pass --text <message> or --postback <data>");
}

async function lastLogLine(path: string): Promise<string | undefined> {
  const content = await readFile(path, "utf8").catch(() => "");
  return content.trim().split("\n").at(-1);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig();
  const url = typeof args.url === "string" ? args.url : `http://localhost:${config.port}/webhook`;

  const event = buildEvent(args);
  const body = JSON.stringify({ destination: "Usimulated", events: [event] });
  const signature = args["bad-signature"] ? "invalid-signature" : signBody(body, config.channelSecret);

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-line-signature": signature },
    body,
  }).catch((error: unknown) => fail(`Could not reach ${url}: ${String(error)}. Is the server running?`));

  console.info(`POST ${url} -> ${res.status}`);
  const expected = args["bad-signature"] ? 401 : 200;
  if (res.status !== expected) fail(`Expected ${expected}, got ${res.status}`);
  if (expected !== 200) return;

  await new Promise((resolve) => setTimeout(resolve, 1500));
  const line = await lastLogLine(config.logPath);
  const entry = line ? (JSON.parse(line) as { webhookEventId?: string }) : undefined;
  if (entry?.webhookEventId !== event.webhookEventId) {
    fail(`No log line for ${event.webhookEventId} in ${config.logPath}`);
  }
  console.info(`log: ${line}`);
}

main().catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
