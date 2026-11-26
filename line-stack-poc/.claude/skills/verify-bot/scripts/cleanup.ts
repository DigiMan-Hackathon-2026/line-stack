/**
 * Cleanup: kill only the server and tunnel recorded in .verify-bot/run.json. Never kills by name.
 * Evidence in artifacts/ is kept.
 *
 *   npx tsx .claude/skills/verify-bot/scripts/cleanup.ts
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BOT_ROOT, PORT, clearState, errorText, isAlive, killTree, listeningPid, readState, sleep } from "./common.js";

async function main(): Promise<void> {
  const state = readState();
  if (!state) {
    console.info("nothing to clean (no .verify-bot/run.json)");
    return;
  }

  for (const [name, pid] of [["server", state.serverPid], ["tunnel", state.tunnelPid]] as const) {
    killTree(pid);
    console.info(`${name} PID ${pid}: ${isAlive(pid) ? "STILL ALIVE" : "stopped"}`);
  }
  await sleep(1000);

  const owner = listeningPid(PORT);
  if (owner !== undefined) throw new Error(`port ${PORT} still used by PID ${owner}; inspect it before killing`);
  clearState();

  const artifacts = join(BOT_ROOT, "artifacts");
  const kept = existsSync(artifacts) ? readdirSync(artifacts).length : 0;
  console.info(`port ${PORT} free; evidence kept in artifacts/ (${kept} entries)`);
}

main().catch((error: unknown) => {
  console.error(`cleanup failed: ${errorText(error)}`);
  process.exit(1);
});
