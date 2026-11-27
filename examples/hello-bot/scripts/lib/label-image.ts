/** Renders a big block-letter label on a solid background, as raw RGB pixels. No native deps. */

type Rgb = readonly [number, number, number];

const GLYPHS: Record<string, readonly string[]> = {
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
};
const GLYPH_W = 5;
const GLYPH_H = 7;

export interface LabelImageOptions {
  width: number;
  height: number;
  text: string;
  cell: number;
  background: Rgb;
  foreground: Rgb;
}

export function renderLabelImage(opts: LabelImageOptions): Uint8Array {
  const { width, height, text, cell, background, foreground } = opts;
  const pixels = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) pixels.set(background, i * 3);

  const textW = (text.length * (GLYPH_W + 1) - 1) * cell;
  const originX = Math.floor((width - textW) / 2);
  const originY = Math.floor((height - GLYPH_H * cell) / 2);

  [...text].forEach((char, index) => {
    const glyph = GLYPHS[char];
    if (!glyph) throw new Error(`No glyph for "${char}"`);
    const glyphX = originX + index * (GLYPH_W + 1) * cell;
    glyph.forEach((row, gy) => {
      [...row].forEach((bit, gx) => {
        if (bit === "1") fillRect(pixels, width, glyphX + gx * cell, originY + gy * cell, cell, foreground);
      });
    });
  });
  return pixels;
}

function fillRect(pixels: Uint8Array, width: number, x0: number, y0: number, size: number, color: Rgb) {
  for (let y = y0; y < y0 + size; y++) {
    for (let x = x0; x < x0 + size; x++) pixels.set(color, (y * width + x) * 3);
  }
}
