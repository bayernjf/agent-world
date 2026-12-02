import { describe, expect, it } from "vitest";
import { boardViewBox, VIEW_H, VIEW_W } from "./board";

describe("boardViewBox", () => {
  it("keeps the logical board at its native aspect ratio", () => {
    expect(boardViewBox({ width: 1440, height: 640 })).toEqual({
      x: 0,
      y: 0,
      width: VIEW_W,
      height: VIEW_H,
    });
  });

  it("expands vertically in a narrow stage instead of letterboxing", () => {
    const vb = boardViewBox({ width: 1024, height: 768 });
    expect(vb.width).toBe(1440);
    expect(vb.height).toBeCloseTo(1080);
    expect(vb.x).toBe(0);
    expect(vb.y).toBeCloseTo(-220);
  });

  it("expands horizontally in an ultra-wide stage", () => {
    const vb = boardViewBox({ width: 1920, height: 600 });
    expect(vb.width).toBeCloseTo(2048);
    expect(vb.height).toBe(640);
    expect(vb.x).toBeCloseTo(-304);
    expect(vb.y).toBe(0);
  });

  it("falls back to the native board before the stage is measured", () => {
    expect(boardViewBox({ width: 0, height: 0 })).toEqual({
      x: 0,
      y: 0,
      width: VIEW_W,
      height: VIEW_H,
    });
  });
});
