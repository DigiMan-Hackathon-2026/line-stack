/** Read-only probes of this machine, the phone and the LINE channel. Nothing here changes state. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv, parseEnvKeys } from "./env-lib.js";

/** stdout of a command, or undefined if it is missing or fails. Called with argument arrays, never a shell. */
export function run(command: string, args: readonly string[], timeout = 15_000): string | undefined {
  try {
    return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout }).replace(/\r/g, "");
  } catch {
    return undefined;
  }
}

export function adbShell(serial: string, ...args: string[]): string {
  return run("adb", ["-s", serial, "shell", ...args]) ?? "";
}

/** Full path of a tool on PATH. */
export function whichTool(tool: string): string | undefined {
  return run(process.platform === "win32" ? "where" : "which", [tool])?.split("\n")[0]?.trim() || undefined;
}

export function readEnvKeys(botRoot: string): Set<string> | undefined {
  const file = join(botRoot, ".env");
  return existsSync(file) ? parseEnvKeys(readFileSync(file, "utf8")) : undefined;
}

/** Value of one .env key, for use in an Authorization header only. Never print it. */
export function readEnvValue(botRoot: string, key: string): string | undefined {
  const file = join(botRoot, ".env");
  if (!existsSync(file)) return undefined;
  return parseEnv(readFileSync(file, "utf8")).get(key) || undefined;
}

export interface LineGet {
  status: number;
  body: Record<string, unknown>;
}

/** GET a Messaging API path with the channel token. Status 0 = network error. */
export async function lineGet(token: string, path: string): Promise<LineGet> {
  try {
    const res = await fetch(`https://api.line.me${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: res.status, body };
  } catch {
    return { status: 0, body: {} };
  }
}

export function readPackageJson(botRoot: string): Record<string, unknown> | undefined {
  const file = join(botRoot, "package.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>) : undefined;
}
