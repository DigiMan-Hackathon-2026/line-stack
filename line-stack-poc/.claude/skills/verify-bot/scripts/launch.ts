/**
 * Launch: bot server -> cloudflared quick tunnel -> register webhook URL.
 * Ready = webhook test API succeeds and "Use webhook" is on. Writes .verify-bot/run.json.
 *
 *   npx tsx .claude/skills/verify-bot/scripts/launch.ts
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  BOT_ROOT, PORT, STATE_DIR, TSX_CLI, errorText, httpsStatusViaPublicDns, isAlive, killTree, listeningPid, readState,
  sleep, writeState,
} from "./common.js";
import { parseTunnelUrl } from "./lib.js";

const SERVER_LOG = join(STATE_DIR, "server.log");
const TUNNEL_LOG = join(STATE_DIR, "tunnel.log");

function startDetached(command: string, args: string[], logPath: string): number {
  const out = openSync(logPath, "w");
  const child = spawn(command, args, { cwd: BOT_ROOT, detached: true, stdio: ["ignore", out, out], windowsHide: true });
  child.unref();
  if (child.pid === undefined) throw new Error(`failed to start ${command}`);
  return child.pid;
}

async function waitFor<T>(what: string, timeoutMs: number, probe: () => Promise<T | undefined>): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await probe().catch(() => undefined);
    if (value !== undefined) return value;
    await sleep(1000);
  }
  throw new Error(`timed out waiting for ${what}`);
}

async function healthy(baseUrl: string): Promise<true | undefined> {
  const res = await fetch(`${baseUrl}/healthz`, { signal: AbortSignal.timeout(3000) });
  return res.ok ? true : undefined;
}

function registerWebhook(tunnelUrl: string): void {
  const out = execFileSync(process.execPath, [TSX_CLI, "scripts/set-webhook.ts", tunnelUrl], {
    cwd: BOT_ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  process.stdout.write(out);
  if (!out.includes("success=true")) throw new Error("webhook test did not succeed");
  if (out.includes("OFF")) throw new Error('"Use webhook" is OFF in LINE Developers Console (human must turn it on)');
}

async function main(): Promise<void> {
  const existing = readState();
  if (existing && (isAlive(existing.serverPid) || isAlive(existing.tunnelPid))) {
    throw new Error("an instance from a previous run is still up; run cleanup.ts first");
  }
  const owner = listeningPid(PORT);
  if (owner !== undefined) throw new Error(`port ${PORT} is already used by PID ${owner} (not started by verify-bot)`);

  mkdirSync(STATE_DIR, { recursive: true });
  const started: number[] = [];
  try {
    const serverPid = startDetached(process.execPath, [TSX_CLI, "src/server.ts"], SERVER_LOG);
    started.push(serverPid);
    await waitFor("server /healthz", 20_000, () => healthy(`http://localhost:${PORT}`));
    console.info(`server up (PID ${serverPid})`);

    const tunnelPid = startDetached("cloudflared", ["tunnel", "--no-autoupdate", "--url", `http://localhost:${PORT}`], TUNNEL_LOG);
    started.push(tunnelPid);
    const tunnelUrl = await waitFor("tunnel URL", 40_000, async () => {
      const log = readFileSync(TUNNEL_LOG, "utf8");
      return log.includes("Registered tunnel connection") ? parseTunnelUrl(log) : undefined;
    });
    await waitFor("tunnel /healthz", 60_000, async () =>
      (await httpsStatusViaPublicDns(`${tunnelUrl}/healthz`)) === 200 ? true : undefined);
    console.info(`tunnel up (PID ${tunnelPid}) ${tunnelUrl}`);

    registerWebhook(tunnelUrl);
    writeState({ serverPid, tunnelPid, tunnelUrl, startedAt: new Date().toISOString() });
    console.info("READY");
  } catch (error) {
    started.forEach(killTree);
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error(`launch failed: ${errorText(error)}`);
  process.exit(1);
});
