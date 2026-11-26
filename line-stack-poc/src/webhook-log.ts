import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { webhook } from "@line/bot-sdk";

export interface LogEntry {
  receivedAt: string;
  webhookEventId: string;
  type: string;
  isRedelivery: boolean;
  userId?: string;
  text?: string;
  postbackData?: string;
  reply?: string;
  skipped?: "duplicate";
  error?: string;
}

/** Builds the base log entry for an event (without reply/error). */
export function describeEvent(event: webhook.Event, receivedAt: Date): LogEntry {
  const source = event.source;
  const userId = source && "userId" in source ? source.userId : undefined;
  const text =
    event.type === "message" && event.message.type === "text" ? event.message.text : undefined;
  const postbackData = event.type === "postback" ? event.postback.data : undefined;

  return {
    receivedAt: receivedAt.toISOString(),
    webhookEventId: event.webhookEventId,
    type: event.type,
    isRedelivery: event.deliveryContext?.isRedelivery ?? false,
    ...(userId !== undefined && { userId }),
    ...(text !== undefined && { text }),
    ...(postbackData !== undefined && { postbackData }),
  };
}

/** Returns a logger that appends one JSON line per entry to `path`. */
export function createJsonlLogger(path: string) {
  return async (entry: LogEntry): Promise<void> => {
    await mkdir(dirname(path), { recursive: true });
    await appendFile(path, `${JSON.stringify(entry)}\n`, "utf8");
  };
}
