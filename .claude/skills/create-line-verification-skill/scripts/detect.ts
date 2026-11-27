/**
 * Step 2: detect this environment and print the measurable half of the spec as JSON. Read-only.
 * Run from the bot root after check-env exits 0:
 *
 *   npx tsx <generator>/scripts/detect.ts --device SERIAL [--bot .] [--token-env K] > .verify-bot/detected.json
 *
 * `guesses` lists fields read from package.json/.env that the agent must confirm by reading the bot's code.
 */
import { basename, resolve } from "node:path";
import { homedir, release, version } from "node:os";
import { parseArgs } from "../templates/scripts/lib.js";
import { parseVersionName, parseWmSize, tildeHome } from "./lib/env-lib.js";
import { adbShell, lineGet, readEnvValue, readPackageJson, run, whichTool } from "./lib/probe.js";

function osLabel(): string {
  if (process.platform === "darwin") return `macOS ${run("sw_vers", ["-productVersion"])?.trim() ?? "?"} (Darwin ${release()})`;
  return `${version()} (${release()})`;
}

function shellLabel(): string {
  const msystem = process.env.MSYSTEM;
  if (msystem) {
    const bash = run("bash", ["--version"])?.match(/version (\S+?)\(/)?.[1] ?? "?";
    return `Git Bash ${bash} (${msystem})`;
  }
  const shell = process.env.SHELL ? basename(process.env.SHELL) : "unknown";
  return `${shell} ${run(shell, ["--version"])?.split("\n")[0]?.trim() ?? ""}`.trim();
}

function toolLabel(tool: string, args: string[], pattern: RegExp): string {
  const ver = run(tool, args)?.match(pattern)?.[1] ?? "?";
  const path = whichTool(tool);
  return `${ver} (${path ? tildeHome(path, homedir()) : "not on PATH"})`;
}

function timezoneLabel(): string {
  const offset = -new Date().getTimezoneOffset() / 60;
  return `${Intl.DateTimeFormat().resolvedOptions().timeZone}, UTC${offset >= 0 ? "+" : ""}${offset}`;
}

function device(serial: string) {
  const prop = (key: string) => adbShell(serial, "getprop", key).trim();
  const model = prop("ro.product.model");
  return {
    id: serial,
    model,
    label: prop("ro.product.marketname") || prop("ro.product.vendor.marketname") || model,
    android: prop("ro.build.version.release"),
    screen: parseWmSize(adbShell(serial, "wm", "size")) ?? "?",
    lineVersion: parseVersionName(adbShell(serial, "dumpsys", "package", "jp.naver.line.android")) ?? "(not installed)",
  };
}

async function botName(botRoot: string, tokenEnv: string): Promise<string> {
  const token = readEnvValue(botRoot, tokenEnv);
  if (!token) throw new Error(`${tokenEnv} is not set in .env (run check-env first)`);
  const info = await lineGet(token, "/v2/bot/info");
  if (info.status !== 200 || typeof info.body.displayName !== "string") throw new Error(`GET /v2/bot/info -> ${info.status}`);
  return info.body.displayName;
}

function botGuesses(botRoot: string) {
  const pkg = readPackageJson(botRoot) ?? {};
  const scripts = (pkg.scripts ?? {}) as Record<string, string>;
  const start = scripts.start ?? scripts.dev ?? "";
  const portValue = Number(readEnvValue(botRoot, "PORT") ?? "3000");
  return {
    label: typeof pkg.name === "string" ? pkg.name : basename(botRoot),
    dir: basename(botRoot),
    serverEntry: start.match(/tsx\s+(?:watch\s+)?(\S+\.[cm]?[jt]s)/)?.[1] ?? "?",
    port: Number.isInteger(portValue) ? portValue : 3000,
    scripts,
  };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (typeof args.device !== "string") throw new Error("usage: detect.ts --device SERIAL [--bot DIR] [--token-env KEY]");
  const botRoot = resolve(typeof args.bot === "string" ? args.bot : ".");
  const tokenEnv = typeof args["token-env"] === "string" ? args["token-env"] : "LINE_CHANNEL_ACCESS_TOKEN";

  const detected = {
    env: {
      platform: process.platform,
      os: osLabel(),
      shell: shellLabel(),
      node: process.version,
      adb: toolLabel("adb", ["version"], /version (\S+)/),
      cloudflared: toolLabel("cloudflared", ["--version"], /version (\S+)/),
      timezone: timezoneLabel(),
    },
    device: device(args.device),
    bot: { ...botGuesses(botRoot), botName: await botName(botRoot, tokenEnv), tokenEnv },
    guesses: ["bot.serverEntry", "bot.port", "bot.label", "device.label (marketing name, e.g. Galaxy S25)"],
  };
  console.info(JSON.stringify(detected, null, 2));
}

main().catch((error: unknown) => {
  console.error(`detect failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
