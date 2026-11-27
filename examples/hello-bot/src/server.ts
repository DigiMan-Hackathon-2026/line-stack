import { LineBotClient } from "@line/bot-sdk";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDeduper } from "./dedupe.js";
import { handleEvent, type HandlerDeps } from "./handle-event.js";
import { createJsonlLogger } from "./webhook-log.js";

const DEDUPE_CAPACITY = 10_000;

function main(): void {
  const config = loadConfig();
  const client = LineBotClient.fromChannelAccessToken({
    channelAccessToken: config.channelAccessToken,
  });

  const deps: HandlerDeps = {
    deduper: createDeduper(DEDUPE_CAPACITY),
    now: () => new Date(),
    log: createJsonlLogger(config.logPath),
    reply: async (replyToken, text) => {
      await client.replyMessage({ replyToken, messages: [{ type: "text", text }] });
    },
  };

  const app = createApp({
    channelSecret: config.channelSecret,
    onEvents: (events) => {
      void Promise.allSettled(events.map((event) => handleEvent(event, deps)));
    },
  });

  app.listen(config.port, () => {
    console.info(`hello-bot listening on http://localhost:${config.port} (log: ${config.logPath})`);
  });
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
