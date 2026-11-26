import { describe, expect, it } from "vitest";
import { renderLabelImage } from "../scripts/lib/label-image.js";

const BG = [10, 20, 30] as const;
const FG = [250, 250, 250] as const;

function pixelAt(pixels: Uint8Array, width: number, x: number, y: number) {
  const i = (y * width + x) * 3;
  return [pixels[i], pixels[i + 1], pixels[i + 2]];
}

describe("renderLabelImage", () => {
  const opts = { width: 100, height: 40, text: "I", cell: 4, background: BG, foreground: FG };

  it("returns width*height RGB pixels", () => {
    expect(renderLabelImage(opts)).toHaveLength(100 * 40 * 3);
  });

  it("keeps the corners as background and draws the glyph in the center", () => {
    const pixels = renderLabelImage(opts);
    expect(pixelAt(pixels, 100, 0, 0)).toEqual([...BG]);
    expect(pixelAt(pixels, 100, 50, 20)).toEqual([...FG]);
  });

  it("rejects characters without a glyph", () => {
    expect(() => renderLabelImage({ ...opts, text: "Z" })).toThrow(/Z/);
  });
});
