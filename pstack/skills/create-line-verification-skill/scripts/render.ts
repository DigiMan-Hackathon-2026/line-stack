/**
 * Step 4: write verify-bot from a spec. Copies the template scripts (this OS's proc.ts only) and renders
 * SKILL.md, profile.md and the feature map. Run from the bot root:
 *
 *   npx tsx <generator>/scripts/render.ts --spec .verify-bot/spec.json [--out .claude/skills/verify-bot] [--force]
 *
 * Refuses to touch an existing output dir unless --force, which only replaces a `.claude/skills/verify-bot`
 * dir, and only after the new one was fully written next to it.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "../templates/scripts/lib.js";
import { isSafeRenderTarget } from "./lib/env-lib.js";
import { renderSkill, validateSpec, type Spec, type Templates } from "./lib/render-lib.js";

const GEN = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATES = join(GEN, "templates");
const SHARED_SCRIPTS = ["common.ts", "launch.ts", "doctor.ts", "evidence.ts", "cleanup.ts", "richmenu-tap.ts", "lib.ts", "lib.unit.ts"];
// `*.unit.ts`, not `*.test.ts`: node:test files must not be collected by the bot's own vitest/jest.
const OS_SCRIPTS = ["proc.ts", "proc.unit.ts"];

function readTemplates(): Templates {
  const read = (path: string) => readFileSync(join(TEMPLATES, path), "utf8");
  return {
    skill: read("SKILL.md.tmpl"),
    profile: read("profile.md.tmpl"),
    featuresReadme: read("features/README.md.tmpl"),
    text: read("features/text.md.tmpl"),
    "richmenu-postback": read("features/richmenu-postback.md.tmpl"),
  };
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (typeof args.spec !== "string") throw new Error("usage: render.ts --spec FILE [--out DIR] [--force]");
  const spec = validateSpec(JSON.parse(readFileSync(args.spec, "utf8")));
  const out = resolve(typeof args.out === "string" ? args.out : ".claude/skills/verify-bot");

  const replace = existsSync(out);
  if (replace && args.force !== true) throw new Error(`${out} exists; move it aside or pass --force to replace it`);
  if (replace && !isSafeRenderTarget(out)) throw new Error(`--force only replaces a .claude/skills/verify-bot dir, not ${out}`);

  // Build everything in a sibling temp dir first, so a failure never leaves the old skill deleted.
  const stamp = Date.now();
  const tmp = `${out}.tmp-${stamp}`;
  try {
    writeSkill(tmp, spec);
  } catch (error) {
    rmSync(tmp, { recursive: true, force: true });
    throw error;
  }
  if (replace) {
    const old = `${out}.old-${stamp}`;
    renameSync(out, old);
    renameSync(tmp, out);
    rmSync(old, { recursive: true });
  } else {
    renameSync(tmp, out);
  }

  const written = [...Object.keys(renderSkill(spec, readTemplates())), ...[...SHARED_SCRIPTS, ...OS_SCRIPTS].map((n) => `scripts/${n}`)];
  console.info(JSON.stringify({ out: out.replaceAll("\\", "/"), platform: spec.env.platform, files: written }, null, 2));
}

function writeSkill(dir: string, spec: Spec): void {
  const files = renderSkill(spec, readTemplates());
  mkdirSync(join(dir, "features"), { recursive: true });
  mkdirSync(join(dir, "scripts"), { recursive: true });
  for (const [path, text] of Object.entries(files)) writeFileSync(join(dir, path), text);
  for (const name of SHARED_SCRIPTS) copyFileSync(join(TEMPLATES, "scripts", name), join(dir, "scripts", name));
  for (const name of OS_SCRIPTS) copyFileSync(join(TEMPLATES, "scripts/os", spec.env.platform, name), join(dir, "scripts", name));
}

try {
  main();
} catch (error) {
  console.error(`render failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
