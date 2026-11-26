import { existsSync } from "node:fs";

export interface Config {
  channelSecret: string;
  channelAccessToken: string;
  port: number;
  logPath: string;
}

type Env = Record<string, string | undefined>;

const REQUIRED = ["LINE_CHANNEL_SECRET", "LINE_CHANNEL_ACCESS_TOKEN"] as const;

/** Validates environment variables. Error messages name variables but never print values. */
export function readConfig(env: Env): Config {
  const missing = REQUIRED.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")} (set them in .env)`);
  }

  const port = Number(env.PORT ?? "3000");
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return {
    channelSecret: env.LINE_CHANNEL_SECRET!.trim(),
    channelAccessToken: env.LINE_CHANNEL_ACCESS_TOKEN!.trim(),
    port,
    logPath: env.WEBHOOK_LOG_PATH ?? "logs/webhook.jsonl",
  };
}

/** Loads ./.env (if present) into process.env, then validates it. */
export function loadConfig(envFile = ".env"): Config {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  return readConfig(process.env);
}
