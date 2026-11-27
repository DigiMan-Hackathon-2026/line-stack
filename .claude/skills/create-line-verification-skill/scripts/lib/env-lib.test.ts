import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  exitCodeFor, installHint, isEmulator, isSafeRenderTarget, nodeVersionOk, parseAdbDevices, parseEnv, parseEnvKeys,
  parseVersionName, parseWmSize, tildeHome,
} from "./env-lib.js";

describe("tildeHome", () => {
  it("hides the user's home directory in recorded paths", () => {
    assert.equal(tildeHome("C:\\Users\\alice\\AppData\\adb.exe", "C:\\Users\\alice"), "~\\AppData\\adb.exe");
    assert.equal(tildeHome("/Users/alice/bin/adb", "/Users/alice"), "~/bin/adb");
    assert.equal(tildeHome("C:\\Program Files\\x.exe", "C:\\Users\\alice"), "C:\\Program Files\\x.exe");
  });

  it("matches the home dir case-insensitively on Windows paths", () => {
    assert.equal(tildeHome("c:\\users\\Alice\\adb.exe", "C:\\Users\\alice"), "~\\adb.exe");
  });
});

describe("isSafeRenderTarget", () => {
  it("allows only <root>/.claude/skills/verify-bot", () => {
    assert.equal(isSafeRenderTarget("C:/bot/.claude/skills/verify-bot"), true);
    assert.equal(isSafeRenderTarget("C:\\bot\\.claude\\skills\\verify-bot"), true);
    assert.equal(isSafeRenderTarget("C:/bot"), false);
    assert.equal(isSafeRenderTarget("C:/bot/.claude/skills"), false);
    assert.equal(isSafeRenderTarget("C:/bot/src/verify-bot"), false);
  });
});

describe("parseAdbDevices", () => {
  it("lists serials with their state", () => {
    const out = "List of devices attached\r\nR3KYB00KQJP\tdevice\r\nemulator-5554\toffline\r\n\r\n";
    assert.deepEqual(parseAdbDevices(out), [
      { serial: "R3KYB00KQJP", state: "device" },
      { serial: "emulator-5554", state: "offline" },
    ]);
  });

  it("returns nothing when no device is attached", () => {
    assert.deepEqual(parseAdbDevices("List of devices attached\n\n"), []);
  });

  it("skips daemon start-up lines", () => {
    const out = "* daemon not running; starting now at tcp:5037\n* daemon started successfully\nList of devices attached\nABC\tunauthorized\n";
    assert.deepEqual(parseAdbDevices(out), [{ serial: "ABC", state: "unauthorized" }]);
  });
});

describe("isEmulator", () => {
  it("detects emulator serials and qemu devices", () => {
    assert.equal(isEmulator("emulator-5554", ""), true);
    assert.equal(isEmulator("192.168.0.5:5555", "1"), true);
    assert.equal(isEmulator("R3KYB00KQJP", ""), false);
  });
});

describe("parseWmSize", () => {
  it("prefers the override size", () => {
    assert.equal(parseWmSize("Physical size: 1440x3120\nOverride size: 1080x2340\n"), "1080x2340");
  });

  it("falls back to the physical size", () => {
    assert.equal(parseWmSize("Physical size: 1080x2340\n"), "1080x2340");
  });
});

describe("parseVersionName", () => {
  it("reads versionName from dumpsys package", () => {
    assert.equal(parseVersionName("    versionCode=26190 minSdk=28\n    versionName=26.19.0\n"), "26.19.0");
  });

  it("returns undefined when the app is not installed", () => {
    assert.equal(parseVersionName("Unable to find package"), undefined);
  });
});

describe("nodeVersionOk", () => {
  it("compares major and minor", () => {
    assert.equal(nodeVersionOk("v22.12.0", [20, 12]), true);
    assert.equal(nodeVersionOk("v20.12.0", [20, 12]), true);
    assert.equal(nodeVersionOk("v20.11.1", [20, 12]), false);
    assert.equal(nodeVersionOk("v18.20.0", [20, 12]), false);
  });
});

describe("parseEnv", () => {
  it("reads values with spaces around = , quotes, export and inline comments", () => {
    const env = parseEnv('A = 1\nexport B="two words"\nC=x # note\nD=\'y\'\nE=a#b\n');
    assert.deepEqual(Object.fromEntries(env), { A: "1", B: "two words", C: "x", D: "y", E: "a#b" });
  });
});

describe("parseEnvKeys", () => {
  it("returns names with non-empty values only, never values", () => {
    const keys = parseEnvKeys("# c\nLINE_CHANNEL_SECRET=abc\nLINE_CHANNEL_ACCESS_TOKEN=\nexport PORT=3000\r\n");
    assert.deepEqual([...keys].sort(), ["LINE_CHANNEL_SECRET", "PORT"]);
  });
});

describe("exitCodeFor", () => {
  it("ranks UNSUPPORTED > FAIL > HUMAN > ready", () => {
    assert.equal(exitCodeFor(["PASS", "WARN"]), 0);
    assert.equal(exitCodeFor(["PASS", "HUMAN"]), 10);
    assert.equal(exitCodeFor(["HUMAN", "FAIL"]), 1);
    assert.equal(exitCodeFor(["FAIL", "UNSUPPORTED"]), 30);
  });
});

describe("installHint", () => {
  it("gives the command for this OS", () => {
    assert.equal(installHint("cloudflared", "win32"), "winget install Cloudflare.cloudflared");
    assert.equal(installHint("adb", "darwin"), "brew install --cask android-platform-tools");
  });
});
