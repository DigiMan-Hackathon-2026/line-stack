import type { webhook } from "@line/bot-sdk";
import type { Deduper } from "./dedupe.js";
import { decideReply } from "./reply-rules.js";
import { describeEvent, type LogEntry } from "./webhook-log.js";

export interface HandlerDeps {
  deduper: Deduper;
  now: () => Date;
  log: (entry: LogEntry) => Promise<void>;
  reply: (replyToken: string, text: string) => Promise<void>;
}

/** Handles one webhook event. Never throws: failures are written to the log. */
export async function handleEvent(event: webhook.Event, deps: HandlerDeps): Promise<void> {
  const now = deps.now();
  const base = describeEvent(event, now);

  if (deps.deduper.isDuplicate(event.webhookEventId)) {
    await safeLog(deps, { ...base, skipped: "duplicate" });
    return;
  }

  const replyText = decideReply(event, now);
  const replyToken = "replyToken" in event ? event.replyToken : undefined;
  if (replyText === null || replyToken === undefined) {
    await safeLog(deps, base);
    return;
  }

  try {
    await deps.reply(replyToken, replyText);
    await safeLog(deps, { ...base, reply: replyText });
  } catch (error) {
    await safeLog(deps, { ...base, reply: replyText, error: errorMessage(error) });
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    const body = "body" in error && typeof error.body === "string" ? ` ${error.body}` : "";
    return `${error.message}${body}`;
  }
  return String(error);
}

async function safeLog(deps: HandlerDeps, entry: LogEntry): Promise<void> {
  try {
    await deps.log(entry);
  } catch (error) {
    console.error("Failed to write webhook log:", errorMessage(error));
  }
}
