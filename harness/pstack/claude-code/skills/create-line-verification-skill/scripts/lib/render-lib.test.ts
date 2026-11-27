import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { buildProfile, fillTemplate, renderSkill, validateSpec, type Templates } from "./render-lib.js";

const GEN = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (path: string) => readFileSync(join(GEN, path), "utf8");
const example = () => JSON.parse(read("references/spec-example.json")) as Record<string, unknown>;
const templates: Templates = {
  skill: read("templates/SKILL.md.tmpl"),
  profile: read("templates/profile.md.tmpl"),
  featuresReadme: read("templates/features/README.md.tmpl"),
  text: read("templates/features/text.md.tmpl"),
  "richmenu-postback": read("templates/features/richmenu-postback.md.tmpl"),
};

describe("fillTemplate", () => {
  it("replaces every placeholder", () => {
    assert.equal(fillTemplate("a {{x}} b {{y}}", { x: "1", y: "2" }), "a 1 b 2");
  });

  it("fails on a placeholder without a value", () => {
    assert.throws(() => fillTemplate("a {{x}} {{z}}", { x: "1" }), /z/);
  });
});

describe("validateSpec", () => {
  it("accepts the example spec", () => {
    assert.doesNotThrow(() => validateSpec(example()));
  });

  it("names every missing or wrong field", () => {
    const spec = example();
    delete (spec.device as Record<string, unknown>).id;
    (spec.bot as Record<string, unknown>).port = "3000";
    assert.throws(() => validateSpec(spec), /device\.id.*bot\.port/s);
  });

  it("rejects an unsupported platform", () => {
    const spec = example();
    (spec.env as Record<string, unknown>).platform = "linux";
    assert.throws(() => validateSpec(spec), /platform/);
  });

  it("requires a rich menu when a feature taps one", () => {
    const spec = { ...example(), richMenu: null };
    assert.throws(() => validateSpec(spec), /richMenu/);
  });

  it("requires every rich menu feature's data to be a menu area", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[1] = { ...features[1], data: "action=help" };
    assert.throws(() => validateSpec(spec), /action=help/);
  });

  it("rejects inherited object keys as a platform", () => {
    const spec = example();
    (spec.env as Record<string, unknown>).platform = "toString";
    assert.throws(() => validateSpec(spec), /platform/);
  });

  it("requires paths with a leading slash and a real port", () => {
    const spec = example();
    const bot = spec.bot as Record<string, unknown>;
    bot.healthPath = "healthz";
    bot.webhookPath = "webhook";
    bot.port = 0.5;
    assert.throws(() => validateSpec(spec), /bot\.healthPath.*bot\.webhookPath.*bot\.port/s);
  });

  it("requires the simulate placeholders", () => {
    const spec = example();
    const sim = (spec.bot as Record<string, Record<string, unknown>>).simulate!;
    sim.text = "npm run -s simulate -- --text hello";
    assert.throws(() => validateSpec(spec), /\{text\}/);
  });

  it("rejects an expect that does not match its sample reply (e.g. lost backslashes)", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[0] = { ...features[0], expect: "^Hello from bot! d{4}-d{2}-d{2}T" };
    assert.throws(() => validateSpec(spec), /features\[0\]\.expect.*sampleReply/);
  });

  it("accepts a text feature whose reply carries no time", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[0] = { ...features[0], expect: "^Commands: hello", sampleReply: "Commands: hello, help" };
    assert.doesNotThrow(() => validateSpec(spec));
  });

  it("requires the event time in a postback reply that shows no user bubble", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[1] = { ...features[1], displayText: null, expect: "^pong", sampleReply: "pong" };
    assert.throws(() => validateSpec(spec), /features\[1\]\.sampleReply.*time/);
  });

  it("requires the expect of a postback without a user bubble to match the time", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[1] = { ...features[1], displayText: null, expect: "^pong" };
    assert.throws(() => validateSpec(spec), /features\[1\]\.expect.*time/);
  });

  it("rejects feature ids that are not file-safe", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[0] = { ...features[0], id: "../hello" };
    assert.throws(() => validateSpec(spec), /id/);
  });
});

describe("buildProfile", () => {
  it("collects what the scripts read", () => {
    assert.deepEqual(buildProfile(validateSpec(example())), {
      match: { platform: "win32", deviceId: "R3KYB00KQJP", deviceModel: "SM-S931N", lineVersion: "26.19.0", botName: "devtest" },
      bot: {
        serverEntry: "src/server.ts", port: 3000, healthPath: "/healthz", webhookPath: "/webhook",
        logPath: "logs/webhook.jsonl", tokenEnv: "LINE_CHANNEL_ACCESS_TOKEN", richMenuPostbacks: ["action=ping"],
      },
    });
  });
});

describe("renderSkill", () => {
  const files = renderSkill(validateSpec(example()), templates);

  it("writes the skill, profile, map index and one file per feature", () => {
    assert.deepEqual(Object.keys(files).sort(), [
      "SKILL.md", "features/README.md", "features/hello.md", "features/richmenu-ping.md", "profile.md",
    ]);
  });

  it("leaves no placeholder behind", () => {
    for (const [name, text] of Object.entries(files)) assert.doesNotMatch(text, /\{\{/, name);
  });

  it("puts this environment's values in the skill", () => {
    assert.match(files["SKILL.md"]!, /^name: verify-bot$/m);
    assert.match(files["SKILL.md"]!, /device `R3KYB00KQJP`/);
    assert.match(files["SKILL.md"]!, /`taskkill \/T \/F`/);
    assert.match(files["SKILL.md"]!, /npm run -s simulate -- --text hello/);
  });

  it("points at test files the bot's own test runner does not collect", () => {
    assert.match(files["SKILL.md"]!, /npx tsx --test \.claude\/skills\/verify-bot\/scripts\/\*\.unit\.ts/);
    assert.doesNotMatch(files["SKILL.md"]!, /\.test\.ts/);
  });

  it("writes a profile whose json block the scripts can parse", () => {
    const json = files["profile.md"]!.match(/```json\n([\s\S]*?)\n```/)?.[1];
    assert.deepEqual(JSON.parse(json!), buildProfile(validateSpec(example())));
  });

  it("computes the rich menu tap point from the measured view", () => {
    assert.match(files["features/richmenu-ping.md"]!, /\{"x":540,"y":1861\}/);
    assert.match(files["profile.md"]!, /PING|action=ping.*540,1861/);
  });

  it("uses the fixed coordinates in the text fast path", () => {
    assert.match(files["features/hello.md"]!, /tap `76,2119` → tap `529,1237` → `mobile_type_keys` `hello` → tap `1002,1237`/);
  });

  it("names the delay step's argument in fast paths", () => {
    for (const name of ["features/hello.md", "features/richmenu-ping.md"]) {
      assert.match(files[name]!, /`delay` \(`milliseconds: 3000`\)/, name);
    }
  });

  it("keeps $ patterns in sent text literal in the simulate command", () => {
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[0] = { ...features[0], send: "it's $'x $&" };
    const skill = renderSkill(validateSpec(spec), templates)["SKILL.md"]!;
    assert.ok(skill.includes(`--text 'it'\\''s $'\\''x $&'`), skill.match(/--text [^`]*/)?.[0]);
  });

  it("finds a text reply by its place under this run's user bubble, not by its time", () => {
    const hello = files["features/hello.md"]!;
    assert.match(hello, /bot bubble directly below the newest user bubble `hello`/);
    assert.doesNotMatch(hello, /later than `since`/);
  });

  it("finds a postback reply under its displayText bubble, or by its time without one", () => {
    assert.match(files["features/richmenu-ping.md"]!, /bot bubble directly below the newest user bubble `ping`/);
    const spec = example();
    const features = spec.features as Record<string, unknown>[];
    features[1] = { ...features[1], displayText: null };
    const ping = renderSkill(validateSpec(spec), templates)["features/richmenu-ping.md"]!;
    assert.match(ping, /ISO time later than `since`/);
  });

  it("tells agents to read maintain-verification-skill instead of running it as a command", () => {
    assert.doesNotMatch(files["SKILL.md"]!, /\/pstack:maintain-verification-skill/);
    assert.match(files["SKILL.md"]!, /read .*maintain-verification-skill.*SKILL\.md/i);
  });

  it("keeps the expectation regex literal", () => {
    assert.match(files["features/hello.md"]!, /--expect '\^Hello from bot! \\d\{4\}-\\d\{2\}-\\d\{2\}T'/);
  });
});
