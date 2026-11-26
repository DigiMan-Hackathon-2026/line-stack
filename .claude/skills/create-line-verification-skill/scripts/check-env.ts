/**
 * Step 1: read-only environment check for LINE bot device verification. Changes nothing.
 * Shared with setup-line-stack (Phase 7). Run from the bot root:
 *
 *   npx tsx <generator>/scripts/check-env.ts [--bot .] [--device SERIAL] [--secret-env K] [--token-env K] [--json]
 *
 * Exit: 0 ready, 1 FAIL rows (fix, then rerun), 10 HUMAN rows (phone/console action), 30 UNSUPPORTED
 * (only an emulator connected; iOS is not visible to adb, check mobile_list_available_devices).
 */
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "../templates/scripts/lib.js";
import { exitCodeFor, installHint, isEmulator, nodeVersionOk, parseAdbDevices, parseVersionName, type Status, type Tool } from "./lib/env-lib.js";
import type { Platform } from "./lib/os-text.js";
import { adbShell, lineGet, readEnvKeys, readEnvValue, readPackageJson, run } from "./lib/probe.js";

interface Row { check: string; status: Status; detail: string; fix?: string }

const rows: Row[] = [];
const add = (check: string, status: Status, detail: string, fix?: string) => rows.push({ check, status, detail, fix });
const LINE_PACKAGE = "jp.naver.line.android";

function checkPlatform(): Platform | undefined {
  if (process.platform === "win32" || process.platform === "darwin") {
    add("os", "PASS", process.platform === "darwin" ? "darwin (macOS branch is UNVERIFIED)" : "win32");
    return process.platform;
  }
  add("os", "UNSUPPORTED", `${process.platform} is not supported yet (win32, darwin)`);
  return undefined;
}

function checkTools(platform: Platform): boolean {
  const ok = nodeVersionOk(process.version, [20, 12]);
  add("node", ok ? "PASS" : "FAIL", process.version, ok ? undefined : `${installHint("node", platform)} (need >= 20.12), reopen the terminal`);
  const tools: [Tool, string[], string][] = [["adb", ["version"], "adb"], ["cloudflared", ["--version"], "cloudflared"]];
  let adbOk = false;
  for (const [tool, args, label] of tools) {
    const out = run(tool, args);
    add(label, out ? "PASS" : "FAIL", out?.split("\n")[0] ?? "not found on PATH", out ? undefined : `${installHint(tool, platform)}, then reopen the terminal`);
    if (tool === "adb") adbOk = Boolean(out);
  }
  return adbOk;
}

function checkBotProject(botRoot: string): void {
  const pkg = readPackageJson(botRoot);
  if (!pkg) {
    add("bot", "FAIL", `no package.json in ${botRoot}`, "run from the bot root or pass --bot <dir>");
    return;
  }
  const deps = { ...(pkg.dependencies as object), ...(pkg.devDependencies as object) } as Record<string, string>;
  const missing = ["@line/bot-sdk", "tsx"].filter((d) => !deps[d]);
  const installed = existsSync(join(botRoot, "node_modules/tsx/dist/cli.mjs"));
  add("bot", missing.length || !installed ? "FAIL" : "PASS",
    missing.length ? `package.json lacks ${missing.join(", ")}` : installed ? `${String(pkg.name)} (@line/bot-sdk ${deps["@line/bot-sdk"]}, tsx)` : "node_modules missing",
    missing.length ? `npm install ${missing.join(" ")}` : installed ? undefined : "npm install");
}

/** Picks the real device to use. Returns its serial when it is usable. */
function checkDevices(wanted: string | undefined): string | undefined {
  const devices = parseAdbDevices(run("adb", ["devices"]) ?? "");
  if (devices.length === 0) {
    add("device", "HUMAN", "no device in `adb devices`", "connect the Android phone by USB with USB debugging on");
    return undefined;
  }
  const ready = devices.filter((d) => d.state === "device");
  const real = ready.filter((d) => !isEmulator(d.serial, run("adb", ["-s", d.serial, "shell", "getprop", "ro.kernel.qemu"]) ?? ""));
  const pending = devices.filter((d) => d.state !== "device");
  if (real.length === 0) {
    if (pending.length) add("device", "HUMAN", pending.map((d) => `${d.serial} is "${d.state}"`).join(", "), "accept the USB debugging prompt on the phone");
    else add("device", "UNSUPPORTED", `only emulators: ${ready.map((d) => d.serial).join(", ")}`, "v1 supports a real Android phone only (see references/devices-future.md)");
    return undefined;
  }
  const pick = wanted ? real.find((d) => d.serial === wanted) : real[0];
  if (!pick) {
    add("device", "FAIL", `--device ${wanted} is not a connected real device (${real.map((d) => d.serial).join(", ")})`);
    return undefined;
  }
  const others = real.length > 1 && !wanted ? ` (also connected: ${real.slice(1).map((d) => d.serial).join(", ")}; pass --device to choose)` : "";
  add("device", real.length > 1 && !wanted ? "WARN" : "PASS", `${pick.serial} real device${others}`);
  return pick.serial;
}

function checkPhone(serial: string): void {
  const version = parseVersionName(adbShell(serial, "dumpsys", "package", LINE_PACKAGE));
  add("line-app", version ? "PASS" : "FAIL", version ? `${LINE_PACKAGE} ${version}` : "LINE is not installed",
    version ? undefined : "install LINE and log in with the dedicated test account");

  const scales = ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"]
    .map((k) => adbShell(serial, "settings", "get", "global", k).trim());
  const animOff = scales.every((s) => s === "0" || s === "0.0");
  add("animations", animOff ? "PASS" : "WARN", scales.join(","), animOff ? undefined : "Developer options: set the three animation scales to off");

  const stay = adbShell(serial, "settings", "get", "global", "stay_on_while_plugged_in").trim();
  add("stay-awake", stay !== "" && stay !== "0" ? "PASS" : "WARN", `stay_on_while_plugged_in=${stay || "?"}`,
    stay !== "" && stay !== "0" ? undefined : "Developer options: turn on 'Stay awake' while charging");

  const locked = /isKeyguardShowing=true/.test(adbShell(serial, "dumpsys", "window"));
  const asleep = /mWakefulness=Asleep/.test(adbShell(serial, "dumpsys", "power"));
  add("screen", locked || asleep ? "HUMAN" : "PASS", locked ? "locked" : asleep ? "screen off" : "awake and unlocked",
    locked || asleep ? "unlock the phone before device exploration (keep the lock on otherwise)" : undefined);
}

async function checkChannel(botRoot: string, secretEnv: string, tokenEnv: string): Promise<void> {
  const keys = readEnvKeys(botRoot);
  if (!keys) {
    add(".env", "FAIL", "no .env in the bot root", `create .env with ${secretEnv}= and ${tokenEnv}= (LINE Developers Console → channel → Basic settings / Messaging API). Never paste values into chat`);
    return;
  }
  const missing = [secretEnv, tokenEnv].filter((k) => !keys.has(k));
  add(".env", missing.length ? "FAIL" : "PASS", missing.length ? `missing or empty: ${missing.join(", ")}` : `${secretEnv}, ${tokenEnv} set`,
    missing.length ? "fill them from LINE Developers Console; never paste values into chat" : undefined);
  const token = readEnvValue(botRoot, tokenEnv);
  if (!token) return;

  const info = await lineGet(token, "/v2/bot/info");
  if (info.status !== 200) {
    add("token", "FAIL", info.status === 0 ? "network error calling api.line.me" : `GET /v2/bot/info -> ${info.status}`,
      info.status === 401 ? "the channel access token is invalid or expired: reissue it in the console (Messaging API tab)" : undefined);
    return;
  }
  add("token", "PASS", `valid; bot display name "${String(info.body.displayName)}"`);

  const hook = await lineGet(token, "/v2/bot/channel/webhook/endpoint");
  const active = hook.body.active === true;
  add("webhook", active ? "PASS" : "HUMAN", hook.status === 200 ? `active=${String(hook.body.active)}` : `GET endpoint -> ${hook.status}`,
    active ? undefined : 'turn on "Use webhook" (Messaging API tab) and turn off auto-reply/greeting in Official Account Manager');
}

function print(json: boolean): void {
  if (json) {
    console.info(JSON.stringify(rows, null, 2));
    return;
  }
  for (const r of rows) {
    console.info(`${r.status.padEnd(11)} ${r.check.padEnd(11)} ${r.detail}`);
    if (r.fix) console.info(`${"".padEnd(11)} ${"".padEnd(11)} fix: ${r.fix}`);
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const str = (k: string, d: string) => (typeof args[k] === "string" ? (args[k] as string) : d);
  const botRoot = resolve(str("bot", "."));
  const platform = checkPlatform();
  if (platform) {
    const adbOk = checkTools(platform);
    checkBotProject(botRoot);
    const serial = adbOk ? checkDevices(typeof args.device === "string" ? args.device : undefined) : undefined;
    if (serial) checkPhone(serial);
    await checkChannel(botRoot, str("secret-env", "LINE_CHANNEL_SECRET"), str("token-env", "LINE_CHANNEL_ACCESS_TOKEN"));
  }
  print(args.json === true);
  process.exit(exitCodeFor(rows.map((r) => r.status)));
}

void main();
