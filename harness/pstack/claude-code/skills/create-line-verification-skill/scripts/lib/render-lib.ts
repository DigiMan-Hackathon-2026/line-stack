/**
 * Pure rendering for create-line-verification-skill: spec JSON + templates -> verify-bot files.
 * No I/O here; render.ts reads and writes. The rich menu math is shared with the generated skill.
 */
import { richMenuTapPoint, type Profile } from "../../templates/scripts/lib.js";
import { OS_TEXT, type Platform } from "./os-text.js";

type Point = [number, number];
type Rect = [number, number, number, number];

interface FeatureBase {
  id: string; title: string; summary: string; behavior: string; subFeatures: string[]; expect: string;
  /** A real reply the bot sends (from its code or log); `expect` must match it. */
  sampleReply: string;
  gotchas: string[];
}
export interface TextFeature extends FeatureBase { kind: "text"; send: string }
export interface RichMenuFeature extends FeatureBase { kind: "richmenu-postback"; data: string; displayText: string | null }
export type Feature = TextFeature | RichMenuFeature;

export interface Spec {
  generatedAt: string;
  env: { platform: Platform; os: string; shell: string; node: string; adb: string; cloudflared: string; timezone: string };
  device: { id: string; model: string; label: string; android: string; screen: string; lineVersion: string };
  bot: {
    label: string; dir: string; botName: string; serverEntry: string; port: number; healthPath: string;
    webhookPath: string; logPath: string; tokenEnv: string; checks: string[]; validate: string;
    simulate: { text: string; postback: string; note: string } | null;
  };
  tapPoints: { keyboardToggle: Point; messageBox: Point; send: Point } | null;
  richMenu: { name: string; size: Point; view: Rect; areas: { data: string; bounds: Rect }[] } | null;
  notes: { item: string; value: string }[];
  features: Feature[];
}

export interface Templates {
  skill: string;
  profile: string;
  featuresReadme: string;
  text: string;
  "richmenu-postback": string;
}

// ---------- validation ----------

type FieldType = "string" | "number" | "string[]" | "point" | "rect" | "array";

const isNums = (v: unknown, n: number) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === "number");
const CHECK: Record<FieldType, (v: unknown) => boolean> = {
  string: (v) => typeof v === "string" && v.length > 0,
  number: (v) => typeof v === "number" && Number.isFinite(v),
  "string[]": (v) => Array.isArray(v) && v.every((x) => typeof x === "string"),
  point: (v) => isNums(v, 2),
  rect: (v) => isNums(v, 4),
  array: (v) => Array.isArray(v),
};

const TOP_FIELDS: [string, FieldType][] = [
  ["generatedAt", "string"],
  ...["platform", "os", "shell", "node", "adb", "cloudflared", "timezone"].map((k): [string, FieldType] => [`env.${k}`, "string"]),
  ...["id", "model", "label", "android", "screen", "lineVersion"].map((k): [string, FieldType] => [`device.${k}`, "string"]),
  ...["label", "dir", "botName", "serverEntry", "healthPath", "webhookPath", "logPath", "tokenEnv", "validate"]
    .map((k): [string, FieldType] => [`bot.${k}`, "string"]),
  ["bot.port", "number"],
  ["bot.checks", "string[]"],
  ["notes", "array"],
  ["features", "array"],
];

function get(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

function checkFields(obj: unknown, fields: [string, FieldType][], prefix = ""): string[] {
  return fields.filter(([path, type]) => !CHECK[type](get(obj, path))).map(([path, type]) => `${prefix}${path} (${type})`);
}

function checkFeature(f: unknown, i: number, menuData: Set<string>): string[] {
  const p = `features[${i}].`;
  const common: [string, FieldType][] = [["id", "string"], ["title", "string"], ["summary", "string"], ["behavior", "string"],
    ["subFeatures", "string[]"], ["expect", "string"], ["sampleReply", "string"], ["gotchas", "string[]"]];
  const kind = get(f, "kind");
  const extra: [string, FieldType][] = kind === "text" ? [["send", "string"]] : kind === "richmenu-postback" ? [["data", "string"]] : [];
  const errors = checkFields(f, [...common, ...extra], p);
  if (extra.length === 0) errors.push(`${p}kind (text | richmenu-postback)`);
  const id = get(f, "id");
  if (typeof id === "string" && !/^[a-z0-9][a-z0-9-]*$/.test(id)) errors.push(`${p}id must be lowercase letters, digits, dashes`);
  const expect = get(f, "expect");
  const sample = get(f, "sampleReply");
  if (typeof expect === "string" && (expect.includes("'") || !isRegExp(expect))) errors.push(`${p}expect must be a valid regex without '`);
  else if (typeof expect === "string" && typeof sample === "string" && !new RegExp(expect).test(sample)) {
    errors.push(`${p}expect ${expect} does not match its sampleReply "${sample}" (backslashes lost in a shell?)`);
  }
  const data = get(f, "data");
  if (kind === "richmenu-postback" && typeof data === "string" && !menuData.has(data)) {
    errors.push(`${p}data ${data} is not an area of richMenu`);
  }
  if (kind === "richmenu-postback" && !get(f, "displayText")) errors.push(...checkTimedReply(p, expect, sample));
  return errors;
}

const ISO_TIME = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z?/;

/** Without a user bubble on screen, only the event time in the reply tells this run's reply from older ones. */
function checkTimedReply(p: string, expect: unknown, sample: unknown): string[] {
  if (typeof sample !== "string" || typeof expect !== "string" || !isRegExp(expect)) return [];
  if (!ISO_TIME.test(sample)) {
    return [`${p}sampleReply has no ISO time: a postback without displayText shows no user bubble, so its reply must carry the event time (bot contract)`];
  }
  return new RegExp(expect).test(sample.replace(ISO_TIME, "<no time>"))
    ? [`${p}expect must match the ISO time in the reply (no user bubble to find it under)`]
    : [];
}

function isRegExp(source: string): boolean {
  try {
    new RegExp(source);
    return true;
  } catch {
    return false;
  }
}

function checkOptionalSections(spec: Record<string, unknown>, features: unknown[]): string[] {
  const errors: string[] = [];
  const needsTaps = features.some((f) => get(f, "kind") === "text");
  const needsMenu = features.some((f) => get(f, "kind") === "richmenu-postback");
  if (needsTaps || spec.tapPoints) {
    errors.push(...checkFields(spec, [["tapPoints.keyboardToggle", "point"], ["tapPoints.messageBox", "point"], ["tapPoints.send", "point"]]));
  }
  if (needsMenu && !spec.richMenu) errors.push("richMenu (required by a richmenu-postback feature)");
  if (spec.richMenu) {
    errors.push(...checkFields(spec, [["richMenu.name", "string"], ["richMenu.size", "point"], ["richMenu.view", "rect"], ["richMenu.areas", "array"]]));
    const areas = (get(spec, "richMenu.areas") ?? []) as unknown[];
    areas.forEach((a, i) => errors.push(...checkFields(a, [["data", "string"], ["bounds", "rect"]], `richMenu.areas[${i}].`)));
  }
  const sim = spec.bot && (spec.bot as Record<string, unknown>).simulate;
  if (sim !== null) {
    errors.push(...checkFields(spec, [["bot.simulate.text", "string"], ["bot.simulate.postback", "string"], ["bot.simulate.note", "string"]]));
    const text = get(spec, "bot.simulate.text");
    const postback = get(spec, "bot.simulate.postback");
    if (typeof text === "string" && !text.includes("{text}")) errors.push("bot.simulate.text must contain {text}");
    if (typeof postback === "string" && !postback.includes("{data}")) errors.push("bot.simulate.postback must contain {data}");
  }
  return errors;
}

function checkBotValues(spec: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const key of ["healthPath", "webhookPath"]) {
    const value = get(spec, `bot.${key}`);
    if (typeof value === "string" && !value.startsWith("/")) errors.push(`bot.${key} must start with /`);
  }
  const port = get(spec, "bot.port");
  if (typeof port === "number" && !(Number.isInteger(port) && port >= 1 && port <= 65535)) errors.push("bot.port must be an integer 1-65535");
  return errors;
}

/** Checks the spec the agent wrote and returns it typed. Throws with every problem listed. */
export function validateSpec(input: unknown): Spec {
  const spec = (input ?? {}) as Record<string, unknown>;
  const errors = [...checkFields(spec, TOP_FIELDS), ...checkBotValues(spec)];
  const platform = get(spec, "env.platform");
  if (typeof platform === "string" && !Object.hasOwn(OS_TEXT, platform)) errors.push(`env.platform ${platform} is not supported (win32 | darwin)`);
  const features = Array.isArray(spec.features) ? spec.features : [];
  if (features.length === 0) errors.push("features (at least one)");
  errors.push(...checkOptionalSections(spec, features));
  const areas = (get(spec, "richMenu.areas") ?? []) as { data?: string }[];
  const menuData = new Set(areas.map((a) => a.data ?? ""));
  features.forEach((f, i) => errors.push(...checkFeature(f, i, menuData)));
  ((spec.notes ?? []) as unknown[]).forEach((n, i) => errors.push(...checkFields(n, [["item", "string"], ["value", "string"]], `notes[${i}].`)));
  const ids = features.map((f) => get(f, "id"));
  if (new Set(ids).size !== ids.length) errors.push("features: ids must be unique");
  if (errors.length) throw new Error(`spec is invalid:\n- ${errors.join("\n- ")}`);
  return spec as unknown as Spec;
}

// ---------- rendering ----------

/** Replaces `{{key}}`. A placeholder without a value is an error, never left in the output. */
export function fillTemplate(template: string, values: Readonly<Record<string, string>>): string {
  const missing = new Set<string>();
  const out = template.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => {
    if (!(key in values)) missing.add(key);
    return values[key] ?? "";
  });
  if (missing.size) throw new Error(`template placeholders without a value: ${[...missing].join(", ")}`);
  return out;
}

export function buildProfile(spec: Spec): Profile {
  const { env, device, bot } = spec;
  return {
    match: { platform: env.platform, deviceId: device.id, deviceModel: device.model, lineVersion: device.lineVersion, botName: bot.botName },
    bot: {
      serverEntry: bot.serverEntry, port: bot.port, healthPath: bot.healthPath, webhookPath: bot.webhookPath,
      logPath: bot.logPath, tokenEnv: bot.tokenEnv,
      richMenuPostbacks: spec.features.filter((f): f is RichMenuFeature => f.kind === "richmenu-postback").map((f) => f.data),
    },
  };
}

/** Quotes a shell argument unless it is plainly safe. */
function shellArg(value: string): string {
  return /^[A-Za-z0-9=._/:-]+$/.test(value) ? value : `'${value.replaceAll("'", "'\\''")}'`;
}

const bullets = (items: readonly string[]) => items.map((s) => `- ${s}`).join("\n");
const xy = ([x, y]: readonly number[]) => `${x},${y}`;

function tapFor(spec: Spec, data: string): { x: number; y: number } {
  const menu = spec.richMenu!;
  const area = menu.areas.find((a) => a.data === data)!;
  const [ax, ay, aw, ah] = area.bounds;
  const [vx, vy, vw, vh] = menu.view;
  return richMenuTapPoint({ x: ax, y: ay, width: aw, height: ah }, { width: menu.size[0], height: menu.size[1] }, { x: vx, y: vy, width: vw, height: vh });
}

function simulateText(spec: Spec): string {
  const sim = spec.bot.simulate;
  if (!sim) return "this bot has no signed fake-webhook script; skip this step and say so in the report.";
  const commands = spec.features.map((f) =>
    f.kind === "text" ? sim.text.replace("{text}", () => shellArg(f.send)) : sim.postback.replace("{data}", () => shellArg(f.data)));
  return `${[...new Set(commands)].map((c) => `\`${c}\``).join(" and ")}. ${sim.note}`;
}

function skillValues(spec: Spec): Record<string, string> {
  const { env, device, bot } = spec;
  const os = OS_TEXT[env.platform];
  const postbacks = buildProfile(spec).bot.richMenuPostbacks;
  return {
    botLabel: bot.label, deviceLabel: device.label, osShort: os.osShort, botDir: bot.dir, shellShort: os.shellShort,
    serverEntry: bot.serverEntry, port: String(bot.port), healthPath: bot.healthPath, webhookPath: bot.webhookPath,
    botName: bot.botName, deviceId: device.id, killMethod: os.killMethod, neverKill: os.neverKill,
    doctorRichMenu: postbacks.length ? `default rich menu has ${postbacks.map((p) => `\`${p}\``).join(", ")}, ` : "",
    checks: bot.checks.length ? `\`${bot.checks.join(" && ")}\`` : "this repo has no type check or test command; skip and say so.",
    simulate: simulateText(spec),
    validate: bot.validate,
    localTimeNote: `local time here is ${env.timezone}`,
  };
}

function envRows(spec: Spec): string {
  const { env, device, bot, richMenu } = spec;
  const os = OS_TEXT[env.platform];
  const rows: [string, string][] = [
    ["OS", env.os],
    ["Shell", `${env.shell}. ${os.shellNote}`],
    ["Node", env.node],
    ["adb", env.adb],
    ["cloudflared", `${env.cloudflared} (quick tunnel, URL changes every launch)`],
    ["DNS", os.dns],
    ["UI dump", "`adb shell uiautomator dump` is killed while mobile-mcp is connected. Read the screen only through `mobile_list_elements_on_screen`"],
    ["Process control", os.processControl],
    ["Device", `${device.label} (${device.model}), Android ${device.android}, real device over USB, screen ${device.screen.replace("x", "×")}`],
    ["LINE app", `\`jp.naver.line.android\` ${device.lineVersion}`],
    ["Bot", `\`${bot.dir}\`, \`${bot.serverEntry}\` via tsx, port ${bot.port}, webhook path \`${bot.webhookPath}\`, log \`${bot.logPath}\``],
  ];
  if (richMenu) {
    const areas = richMenu.areas.map((a) => `\`${a.data}\``).join(", ");
    const [vx, vy, vw, vh] = richMenu.view;
    rows.push(["Rich menu", `default \`${richMenu.name}\`, ${richMenu.size.join("×")}, postback areas ${areas}. On screen: ImageView at \`${vx},${vy}\` size \`${vw}x${vh}\` (menu expanded)`]);
  }
  rows.push(...spec.notes.map((n): [string, string] => [n.item, n.value]));
  return rows.map(([k, v]) => `| ${k} | ${v} |`).join("\n");
}

function tapRows(spec: Spec): string {
  const rows: [string, string][] = [];
  if (spec.tapPoints) {
    rows.push(
      ["Keyboard toggle in the Menu bar (`chat_ui_oa_bottombar_keyboard_button` / `chat_ui_oa_show_bottombar_icon`)", xy(spec.tapPoints.keyboardToggle)],
      ["Message box while the keyboard is open", xy(spec.tapPoints.messageBox)],
      ["Send (`전송`) while the keyboard is open", xy(spec.tapPoints.send)],
    );
  }
  for (const f of spec.features) {
    if (f.kind === "richmenu-postback") {
      const { x, y } = tapFor(spec, f.data);
      rows.push([`Rich menu \`${f.data}\` (expanded)`, `${x},${y}`]);
    }
  }
  return rows.map(([k, v]) => `| ${k} | \`${v}\` |`).join("\n");
}

function featureValues(spec: Spec, f: Feature): Record<string, string> {
  const base = {
    id: f.id, title: f.title, behavior: f.behavior, subFeatures: bullets(f.subFeatures), expect: f.expect,
    botName: spec.bot.botName, gotchas: bullets(f.gotchas),
  };
  if (f.kind === "text") {
    const t = spec.tapPoints!;
    return {
      ...base, send: f.send, sendArg: shellArg(f.send),
      fastPathTaps: `tap \`${xy(t.keyboardToggle)}\` → tap \`${xy(t.messageBox)}\` → \`mobile_type_keys\` \`${f.send}\` → tap \`${xy(t.send)}\``,
    };
  }
  const [vx, vy, vw, vh] = spec.richMenu!.view;
  const { x, y } = tapFor(spec, f.data);
  return {
    ...base, data: shellArg(f.data), viewAt: `${vx},${vy}`, viewSize: `${vw}x${vh}`, viewArg: `${vx},${vy},${vw},${vh}`,
    tapX: String(x), tapY: String(y),
    displayTextNote: f.displayText ? `A user bubble \`${f.displayText}\` appears.` : "No user bubble appears (the action has no displayText).",
    replyRule: f.displayText
      ? `read the bot bubble directly below the newest user bubble \`${f.displayText}\`, whatever it says`
      : "read the newest bot bubble, whatever it says, with its ISO time later than `since`",
    fastPathBubbleCheck: f.displayText ? `the newest user bubble is \`${f.displayText}\`, ` : "",
  };
}

const finish = (text: string) => `${text.trimEnd()}\n`;

/** All verify-bot text files, keyed by path relative to the skill dir. Scripts are copied by render.ts. */
export function renderSkill(spec: Spec, templates: Templates): Record<string, string> {
  const values = skillValues(spec);
  const files: Record<string, string> = {
    "SKILL.md": finish(fillTemplate(templates.skill, values)),
    "profile.md": finish(fillTemplate(templates.profile, {
      generatedAt: spec.generatedAt, profileJson: JSON.stringify(buildProfile(spec), null, 2),
      envRows: envRows(spec), tapRows: tapRows(spec),
    })),
    "features/README.md": finish(fillTemplate(templates.featuresReadme, {
      botLabel: spec.bot.label, deviceId: spec.device.id, botName: spec.bot.botName,
      richMenuPrecondition: spec.richMenu ? `- The default rich menu is \`${spec.richMenu.name}\` (Doctor checks it).\n` : "",
      featureIndex: spec.features.map((f) => `- [${f.title}](./${f.id}.md): ${f.summary}`).join("\n"),
    })),
  };
  for (const f of spec.features) files[`features/${f.id}.md`] = finish(fillTemplate(templates[f.kind], featureValues(spec, f)));
  return files;
}
