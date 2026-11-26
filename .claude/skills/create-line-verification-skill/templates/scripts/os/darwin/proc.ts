/**
 * Process control for macOS (generated for darwin; see ../profile.md). UNVERIFIED: written in Phase 5.2
 * without a macOS run. Detached children lead their own process group, so killing `-pid` ends the tree.
 */
import { execFileSync } from "node:child_process";
import { basename } from "node:path";

/** First PID from `lsof -t` output. */
export function parseListeningPid(lsof: string): number | undefined {
  const first = lsof.split("\n").map((l) => l.trim()).find(Boolean);
  return first ? Number(first) : undefined;
}

/** PPID from `ps -o ppid= -p <pid>`. */
export function parseParentPid(ps: string): number | undefined {
  const value = ps.trim();
  return value ? Number(value) : undefined;
}

/** Command basename from `ps -o comm= -p <pid>`. */
export function parseImageName(ps: string): string | undefined {
  const value = ps.trim();
  return value ? basename(value) : undefined;
}

function run(command: string, args: string[]): string {
  try {
    return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return ""; // lsof and ps exit 1 when nothing matches
  }
}

export function listeningPid(port: number): number | undefined {
  return parseListeningPid(run("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"]));
}

export function parentPid(pid: number): number | undefined {
  return parseParentPid(run("ps", ["-o", "ppid=", "-p", String(pid)]));
}

export function imageName(pid: number): string | undefined {
  return parseImageName(run("ps", ["-o", "comm=", "-p", String(pid)]));
}

function groupAlive(pid: number): boolean {
  try {
    process.kill(-pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ends the process group this skill started: SIGTERM, wait up to 5 s, then SIGKILL. Sent to the group even
 * if the leader already exited, so an orphaned child still holding the port is reached. Missing group = done.
 */
export function killTree(pid: number): void {
  if (!groupAlive(pid)) return;
  process.kill(-pid, "SIGTERM");
  const deadline = Date.now() + 5000;
  while (groupAlive(pid) && Date.now() < deadline) execFileSync("sleep", ["0.2"]);
  if (groupAlive(pid)) process.kill(-pid, "SIGKILL");
}
