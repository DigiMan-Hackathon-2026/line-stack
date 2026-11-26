/**
 * Shared I/O for verify-bot scripts. Generated for: Windows 10 + Git Bash (see ../profile.md).
 * Process handling uses Windows tools (netstat, wmic, taskkill) on purpose: this skill is environment-specific.
 */
import { execFileSync } from "node:child_process";
import { Resolver } from "node:dns/promises";
import { get } from "node:https";
import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseListeningPid } from "./lib.js";

export const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const BOT_ROOT = resolve(SKILL_DIR, "../../..");
export const STATE_DIR = join(BOT_ROOT, ".verify-bot");
export const STATE_FILE = join(STATE_DIR, "run.json");
export const TSX_CLI = join(BOT_ROOT, "node_modules/tsx/dist/cli.mjs");
export const PORT = 3000;

// The bot's config loader and log path are relative to the bot root.
process.chdir(BOT_ROOT);

export interface RunState {
  serverPid: number;
  tunnelPid: number;
  tunnelUrl: string;
  startedAt: string;
}

export function readState(): RunState | undefined {
  return existsSync(STATE_FILE) ? (JSON.parse(readFileSync(STATE_FILE, "utf8")) as RunState) : undefined;
}

export function writeState(state: RunState): void {
  mkdirSync(STATE_DIR, { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

export function clearState(): void {
  rmSync(STATE_FILE, { force: true });
}

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function listeningPid(port: number): number | undefined {
  return parseListeningPid(execFileSync("netstat", ["-ano"], { encoding: "utf8" }), port);
}

export function parentPid(pid: number): number | undefined {
  const out = execFileSync("wmic", ["process", "where", `ProcessId=${pid}`, "get", "ParentProcessId", "/value"], {
    encoding: "utf8",
  });
  const value = out.match(/ParentProcessId=(\d+)/)?.[1];
  return value ? Number(value) : undefined;
}

/** Kills a process and its children. Only ever called with PIDs this skill started. */
export function killTree(pid: number): void {
  if (!isAlive(pid)) return;
  execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
}

export function adb(...args: string[]): string {
  return execFileSync("adb", args, { encoding: "utf8" }).replace(/\r/g, "");
}

/** Generation-time profile: the fenced json block in ../profile.md. */
export function readProfile(): Record<string, string> {
  const md = readFileSync(join(SKILL_DIR, "profile.md"), "utf8");
  const json = md.match(/```json\n([\s\S]*?)\n```/)?.[1];
  if (!json) throw new Error("profile.md has no ```json block");
  return JSON.parse(json) as Record<string, string>;
}

/**
 * GET status of an https URL, resolving the host via 1.1.1.1 instead of the OS resolver.
 * Windows caches the NXDOMAIN of a just-created trycloudflare host, so dns.lookup/fetch keep failing.
 */
export async function httpsStatusViaPublicDns(url: string, timeoutMs = 5000): Promise<number> {
  const resolver = new Resolver({ timeout: timeoutMs, tries: 1 });
  resolver.setServers(["1.1.1.1", "1.0.0.1"]);
  const { hostname } = new URL(url);
  const [address] = await resolver.resolve4(hostname);
  if (!address) throw new Error(`no A record for ${hostname}`);

  return new Promise((done, fail) => {
    const req = get(url, {
      timeout: timeoutMs,
      lookup: (_host, options, callback) => {
        if (typeof options === "object" && options.all) callback(null, [{ address, family: 4 }]);
        else callback(null, address, 4);
      },
    }, (res) => {
      res.resume();
      done(res.statusCode ?? 0);
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", fail);
  });
}

export function maskUserId(text: string): string {
  return text.replace(/U[0-9a-f]{28}([0-9a-f]{4})/g, "U…$1");
}

export function sleep(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

export function errorText(error: unknown): string {
  const body = error && typeof error === "object" && "body" in error ? ` ${String(error.body)}` : "";
  return `${error instanceof Error ? error.message : String(error)}${body}`;
}
