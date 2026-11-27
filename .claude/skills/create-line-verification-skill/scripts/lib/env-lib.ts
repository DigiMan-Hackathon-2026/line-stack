/** Pure parsing for the environment check and detection. Shared with Phase 7 setup-line-stack. */
import type { Platform } from "./os-text.js";

export type Status = "PASS" | "WARN" | "FAIL" | "HUMAN" | "UNSUPPORTED";

export interface AdbDevice {
  serial: string;
  state: string;
}

export function parseAdbDevices(output: string): AdbDevice[] {
  const lines = output.replace(/\r/g, "").split("\n");
  const start = lines.findIndex((l) => l.startsWith("List of devices attached"));
  return lines
    .slice(start + 1)
    .map((l) => l.trim().split(/\s+/))
    .filter((parts): parts is [string, string] => parts.length >= 2 && parts[0] !== "")
    .map(([serial, state]) => ({ serial, state }));
}

/** `qemu` is the value of `getprop ro.kernel.qemu` (or ro.boot.qemu); "1" on emulators. */
export function isEmulator(serial: string, qemu: string): boolean {
  return serial.startsWith("emulator-") || qemu.trim() === "1";
}

/** Screen size in pixels from `wm size`. The override size is what taps and screenshots use. */
export function parseWmSize(output: string): string | undefined {
  return output.match(/Override size:\s*(\d+x\d+)/)?.[1] ?? output.match(/Physical size:\s*(\d+x\d+)/)?.[1];
}

export function parseVersionName(dumpsys: string): string | undefined {
  return dumpsys.match(/versionName=(\S+)/)?.[1];
}

export function nodeVersionOk(version: string, [minMajor, minMinor]: readonly [number, number]): boolean {
  const [major = 0, minor = 0] = version.replace(/^v/, "").split(".").map(Number);
  return major > minMajor || (major === minMajor && minor >= minMinor);
}

function envValue(raw: string): string {
  const quoted = raw.match(/^(["'])(.*)\1/);
  if (quoted) return quoted[2]!;
  return raw.replace(/\s+#.*$/, "").trim(); // inline comment needs a space before #
}

/** .env as key -> value. Handles `KEY = v`, `export`, quotes, inline comments. Keep values out of output. */
export function parseEnv(text: string): Map<string, string> {
  const entries = text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim().replace(/^export\s+/, ""))
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m): [string, string] => [m[1]!, envValue(m[2]!)]);
  return new Map(entries);
}

/** Names of .env keys that have a non-empty value. Values are never returned. */
export function parseEnvKeys(text: string): Set<string> {
  return new Set([...parseEnv(text)].filter(([, v]) => v !== "").map(([k]) => k));
}

/** Replaces the user's home dir with `~` so recorded tool paths do not carry the user name. */
export function tildeHome(path: string, home: string): string {
  const windows = /^[A-Za-z]:\\/.test(home);
  const starts = windows ? path.toLowerCase().startsWith(home.toLowerCase()) : path.startsWith(home);
  return starts && home.length > 1 ? `~${path.slice(home.length)}` : path;
}

/** render --force may only replace a `.claude/skills/verify-bot` dir, never a bot root or anything else. */
export function isSafeRenderTarget(path: string): boolean {
  return /[\\/]\.claude[\\/]skills[\\/]verify-bot[\\/]?$/.test(path);
}

/** 30 unsupported device only, 1 something to fix, 10 a human must act on the phone or console, 0 ready. */
export function exitCodeFor(statuses: readonly Status[]): number {
  if (statuses.includes("UNSUPPORTED")) return 30;
  if (statuses.includes("FAIL")) return 1;
  if (statuses.includes("HUMAN")) return 10;
  return 0;
}

export type Tool = "node" | "adb" | "cloudflared" | "gh";

const HINTS: Record<Tool, Record<Platform, string>> = {
  node: { win32: "winget install OpenJS.NodeJS.LTS", darwin: "brew install node" },
  adb: { win32: "winget install Google.PlatformTools", darwin: "brew install --cask android-platform-tools" },
  cloudflared: { win32: "winget install Cloudflare.cloudflared", darwin: "brew install cloudflared" },
  gh: { win32: "winget install GitHub.cli", darwin: "brew install gh" },
};

export function installHint(tool: Tool, platform: Platform): string {
  return HINTS[tool][platform];
}
