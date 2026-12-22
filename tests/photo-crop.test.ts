import { describe, it, expect } from "vitest";
import { computeSquareCropRect, DEFAULT_PHOTO_CROP } from "@/lib/parse-input";

const FRAME = 100;

describe("computeSquareCropRect", () => {
  it("centres a portrait photo and fills the frame", () => {
    expect(computeSquareCropRect(600, 800, FRAME, DEFAULT_PHOTO_CROP)).toEqual({
      drawW: 100,
      drawH: expect.closeTo(133.33, 1),
      x: 0,
      y: expect.closeTo(-16.67, 1),
    });
  });

  it.each([
    [600, 800],
    [800, 600],
    [500, 500],
  ])("never leaves a gap for a %ix%i photo", (w, h) => {
    for (const zoom of [0.2, 1, 1.7, 3, 9]) {
      for (const offsetX of [-5, -1, 0, 1, 5]) {
        for (const offsetY of [-5, -1, 0, 1, 5]) {
          const r = computeSquareCropRect(w, h, FRAME, { zoom, offsetX, offsetY });
          expect(r.x).toBeLessThanOrEqual(1e-6);
          expect(r.y).toBeLessThanOrEqual(1e-6);
          expect(r.x + r.drawW).toBeGreaterThanOrEqual(FRAME - 1e-6);
          expect(r.y + r.drawH).toBeGreaterThanOrEqual(FRAME - 1e-6);
        }
      }
    }
  });
});
