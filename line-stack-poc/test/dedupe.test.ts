import { describe, expect, it } from "vitest";
import { createDeduper } from "../src/dedupe.js";

describe("createDeduper", () => {
  it("reports an id as new the first time and duplicate afterwards", () => {
    const deduper = createDeduper(10);
    expect(deduper.isDuplicate("a")).toBe(false);
    expect(deduper.isDuplicate("a")).toBe(true);
    expect(deduper.isDuplicate("b")).toBe(false);
  });

  it("forgets the oldest ids beyond capacity", () => {
    const deduper = createDeduper(2);
    deduper.isDuplicate("a");
    deduper.isDuplicate("b");
    deduper.isDuplicate("c");
    expect(deduper.isDuplicate("a")).toBe(false);
    expect(deduper.isDuplicate("c")).toBe(true);
  });
});
