import { createHmac } from "node:crypto";

/** Computes the x-line-signature value: base64(HMAC-SHA256(channelSecret, rawBody)). */
export function signBody(rawBody: string, channelSecret: string): string {
  return createHmac("sha256", channelSecret).update(rawBody, "utf8").digest("base64");
}
