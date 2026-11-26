/** Normalizes a tunnel URL into the webhook endpoint: https only, "/webhook" appended when there is no path. */
export function toWebhookUrl(input: string): string {
  const url = new URL(input);
  if (url.protocol !== "https:") throw new Error("Webhook URL must use https");
  if (url.pathname === "/") url.pathname = "/webhook";
  return url.toString();
}
