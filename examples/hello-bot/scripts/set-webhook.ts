/**
 * Registers the tunnel URL as the channel's webhook URL and checks it with the webhook test API.
 *
 *   npm run set-webhook -- https://xxxx.trycloudflare.com
 *
 * "/webhook" is appended when the URL has no path.
 */
import { LineBotClient } from "@line/bot-sdk";
import { loadConfig } from "../src/config.js";
import { fail } from "./lib/args.js";
import { toWebhookUrl } from "./lib/webhook-url.js";

async function main(): Promise<void> {
  const input = process.argv[2];
  if (!input) fail("Usage: npm run set-webhook -- https://xxxx.trycloudflare.com");
  const endpoint = toWebhookUrl(input);

  const config = loadConfig();
  const client = LineBotClient.fromChannelAccessToken({ channelAccessToken: config.channelAccessToken });

  await client.setWebhookEndpoint({ endpoint });
  console.info(`webhook URL set: ${endpoint}`);

  const test = await client.testWebhookEndpoint({ endpoint });
  console.info(`webhook test: success=${test.success} status=${test.statusCode} ${test.reason} ${test.detail}`.trim());

  const info = await client.getWebhookEndpoint();
  if (!info.active) {
    console.warn(
      'Webhook URL is registered but "Use webhook" is OFF. Turn it on in LINE Developers Console > Messaging API tab.',
    );
  }
  if (!test.success) fail("Webhook test failed. Is the server running and the tunnel up?");
}

main().catch((error: unknown) => {
  const body = error && typeof error === "object" && "body" in error ? ` ${String(error.body)}` : "";
  fail(`set-webhook failed: ${error instanceof Error ? error.message : String(error)}${body}`);
});
