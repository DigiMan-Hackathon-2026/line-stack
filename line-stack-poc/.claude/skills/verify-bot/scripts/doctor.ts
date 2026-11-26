/**
 * Doctor: read-only "is this instance worth driving?" check. Changes nothing.
 *
 *   npx tsx .claude/skills/verify-bot/scripts/doctor.ts
 *
 * Exit codes: 0 ready, 1 fix something (see FAIL rows), 10 a human must act (unlock/connect phone),
 * 20 environment differs from profile.md -> rerun create-line-verification-skill (do not patch this skill).
 */
import { LineBotClient } from "@line/bot-sdk";
import { loadConfig } from "../../../../src/config.js";
import {
  PORT, adb, errorText, httpsStatusViaPublicDns, isAlive, listeningPid, parentPid, readProfile, readState,
} from "./common.js";
import { compareProfile } from "./lib.js";

type Status = "PASS" | "WARN" | "FAIL" | "HUMAN" | "REGEN";
interface Row { check: string; status: Status; detail: string }

const rows: Row[] = [];
const add = (check: string, status: Status, detail: string) => rows.push({ check, status, detail });

function deviceStates(): Map<string, string> {
  const lines = adb("devices").split("\n").slice(1).filter((l) => l.trim());
  return new Map(lines.map((l) => l.trim().split(/\s+/) as [string, string]));
}

function checkDevice(profile: Record<string, string>): boolean {
  const devices = deviceStates();
  const state = devices.get(profile.deviceId!);
  if (state === "device") {
    add("device", "PASS", `${profile.deviceId} connected`);
  } else if (state) {
    add("device", "HUMAN", `${profile.deviceId} is "${state}" (accept USB debugging on the phone)`);
    return false;
  } else if ([...devices.values()].includes("device")) {
    add("device", "REGEN", `profile device ${profile.deviceId} absent, another device connected`);
    return false;
  } else {
    add("device", "HUMAN", `no device connected (connect ${profile.deviceModel} by USB)`);
    return false;
  }

  const lineVersion = adb("-s", profile.deviceId!, "shell", "dumpsys", "package", "jp.naver.line.android")
    .match(/versionName=(\S+)/)?.[1] ?? "(not installed)";
  const mismatches = compareProfile(
    { platform: profile.platform!, deviceId: profile.deviceId!, lineVersion: profile.lineVersion! },
    { platform: process.platform, deviceId: profile.deviceId!, lineVersion },
  );
  add("profile", mismatches.length ? "REGEN" : "PASS", mismatches.join("; ") || "matches profile.md");

  const window = adb("-s", profile.deviceId!, "shell", "dumpsys", "window");
  const power = adb("-s", profile.deviceId!, "shell", "dumpsys", "power");
  const locked = /isKeyguardShowing=true/.test(window);
  const asleep = /mWakefulness=Asleep/.test(power);
  add("screen", locked || asleep ? "HUMAN" : "PASS", locked ? "phone is locked: unlock it" : asleep ? "screen is off: turn it on" : "awake and unlocked");

  const scales = ["window_animation_scale", "transition_animation_scale", "animator_duration_scale"]
    .map((key) => adb("-s", profile.deviceId!, "shell", "settings", "get", "global", key).trim());
  add("animations", scales.every((s) => s === "0" || s === "0.0") ? "PASS" : "WARN", scales.join(","));
  return true;
}

async function checkInstance(): Promise<string | undefined> {
  const state = readState();
  if (!state) {
    add("instance", "FAIL", "not launched (run launch.ts)");
    return undefined;
  }
  const owner = listeningPid(PORT);
  const ownedByUs = owner !== undefined && (owner === state.serverPid || parentPid(owner) === state.serverPid);
  const ownerNote = owner === undefined ? "nobody listens" : owner === state.serverPid ? "same PID" : `child node PID ${owner}`;
  add("server", isAlive(state.serverPid) && ownedByUs ? "PASS" : "FAIL",
    `tsx PID ${state.serverPid}, port ${PORT} listener: ${ownedByUs ? ownerNote : `PID ${owner ?? "none"} is NOT ours`}`);

  const local = await fetch(`http://localhost:${PORT}/healthz`).then((r) => r.status).catch(() => 0);
  add("healthz", local === 200 ? "PASS" : "FAIL", `local ${local}`);
  const remote = await httpsStatusViaPublicDns(`${state.tunnelUrl}/healthz`).catch(() => 0);
  add("tunnel", isAlive(state.tunnelPid) && remote === 200 ? "PASS" : "FAIL", `PID ${state.tunnelPid}, ${state.tunnelUrl} -> ${remote}`);
  return `${state.tunnelUrl}/webhook`;
}

async function checkChannel(profile: Record<string, string>, expectedEndpoint: string | undefined): Promise<void> {
  const config = loadConfig();
  const client = LineBotClient.fromChannelAccessToken({ channelAccessToken: config.channelAccessToken });

  const { displayName } = await client.getBotInfo();
  add("botName", displayName === profile.botName ? "PASS" : "REGEN", `channel bot "${displayName}", profile "${profile.botName}"`);

  const info = await client.getWebhookEndpoint();
  const endpointOk = expectedEndpoint === undefined || info.endpoint === expectedEndpoint;
  add("webhook", info.active && endpointOk ? "PASS" : info.active ? "FAIL" : "HUMAN",
    `${info.endpoint} active=${info.active}${info.active ? "" : ' (turn on "Use webhook" in the console)'}`);

  const { richMenuId } = await client.getDefaultRichMenuId();
  const menu = await client.getRichMenu(richMenuId);
  const hasPing = menu.areas.some((a) => a.action?.type === "postback" && "data" in a.action && a.action.data === "action=ping");
  add("richmenu", hasPing ? "PASS" : "FAIL", `default ${menu.name} (${richMenuId}) ping=${hasPing}`);

  const quota = await client.getMessageQuota();
  const used = await client.getMessageQuotaConsumption();
  add("quota", "PASS", `push used ${used.totalUsage}/${quota.value ?? quota.type} (reply is used for tests)`);
}

async function main(): Promise<void> {
  const profile = readProfile();
  try {
    checkDevice(profile);
  } catch (error) {
    add("device", "FAIL", `adb error: ${errorText(error)}`);
  }
  const endpoint = await checkInstance();
  await checkChannel(profile, endpoint).catch((error: unknown) => add("channel", "FAIL", errorText(error)));

  for (const row of rows) console.info(`${row.status.padEnd(5)} ${row.check.padEnd(10)} ${row.detail}`);
  const has = (s: Status) => rows.some((r) => r.status === s);
  process.exit(has("REGEN") ? 20 : has("FAIL") ? 1 : has("HUMAN") ? 10 : 0);
}

void main();
