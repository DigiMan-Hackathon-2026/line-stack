import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { encodePng } from "../scripts/lib/png.js";

describe("encodePng", () => {
  it("writes a valid RGB PNG header with the given size", () => {
    const pixels = new Uint8Array(3 * 2 * 3).fill(200);
    const png = encodePng(3, 2, pixels);

    expect(png.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    expect(png.toString("ascii", 12, 16)).toBe("IHDR");
    expect(png.readUInt32BE(16)).toBe(3);
    expect(png.readUInt32BE(20)).toBe(2);
  });

  it("stores each row with a filter byte followed by the pixel data", () => {
    const pixels = Uint8Array.from([1, 2, 3, 4, 5, 6]);
    const png = encodePng(2, 1, pixels);
    const idatStart = png.indexOf("IDAT") + 4;
    const idatLength = png.readUInt32BE(idatStart - 8);
    const raw = inflateSync(png.subarray(idatStart, idatStart + idatLength));
    expect([...raw]).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("rejects a pixel buffer of the wrong length", () => {
    expect(() => encodePng(2, 2, new Uint8Array(3))).toThrow();
  });
});
