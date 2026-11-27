import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseImageName, parseListeningPid, parseParentPid } from "./proc.js";

describe("parseListeningPid (lsof -t)", () => {
  it("returns the first pid", () => {
    assert.equal(parseListeningPid("8300\n8301\n"), 8300);
  });

  it("returns undefined when nothing listens", () => {
    assert.equal(parseListeningPid(""), undefined);
  });
});

describe("parseParentPid (ps -o ppid=)", () => {
  it("reads the padded ppid", () => {
    assert.equal(parseParentPid("  4120\n"), 4120);
  });

  it("returns undefined for empty output", () => {
    assert.equal(parseParentPid(""), undefined);
  });
});

describe("parseImageName (ps -o comm=)", () => {
  it("returns the basename of the command", () => {
    assert.equal(parseImageName("/opt/homebrew/bin/node\n"), "node");
  });

  it("returns undefined for empty output", () => {
    assert.equal(parseImageName(""), undefined);
  });
});
