import { describe, expect, it } from "vitest";

import {
  buildPaletteLut,
  createInitialFilterMap,
  hexToRgb,
  hsvToRgb,
  luminance,
  maskStopOpacity,
  PALETTES,
  range,
  RECOMMENDED_SETTINGS,
  rgbToHsv,
} from "@/modules/ascii-dither/types";

describe("ascii-dither helpers and palettes", () => {
  it("provides exact recommended defaults per filter", () => {
    expect(RECOMMENDED_SETTINGS.ascii).toEqual({
      filter: "ascii",
      mask: 90,
      palette: "original",
      inkTone: "shadows",
      strength: 100,
      size: 37,
      spacing: 0,
    });
    expect(RECOMMENDED_SETTINGS.dither).toEqual({
      filter: "dither",
      mask: 88,
      palette: "original",
      inkTone: "shadows",
      strength: 100,
      size: 15,
      spacing: 0,
    });

    const map = createInitialFilterMap();
    map.ascii.size = 64;
    expect(map.dither.size).toBe(15);
  });

  it("maps range and luminance accurately", () => {
    expect(range(0, 8, 24)).toBe(8);
    expect(range(50, 8, 24)).toBe(16);
    expect(range(100, 8, 2)).toBe(2);
    expect(luminance(0, 0, 0)).toBe(0);
    expect(luminance(255, 255, 255)).toBeCloseTo(1, 5);
  });

  it("builds 256-entry palette LUT matching exact four stops", () => {
    for (const p of PALETTES) {
      const lut = buildPaletteLut(p.id);
      expect(lut).toHaveLength(256 * 3);
      const [r0, g0, b0] = hexToRgb(p.stops[0]);
      const [r3, g3, b3] = hexToRgb(p.stops[3]);
      expect([lut[0], lut[1], lut[2]]).toEqual([r0, g0, b0]);
      expect([lut[255 * 3], lut[255 * 3 + 1], lut[255 * 3 + 2]]).toEqual([r3, g3, b3]);
    }
  });

  it("computes piecewise 1.08 power curve for mask stops", () => {
    expect(maskStopOpacity(0, 54)).toBe(0);
    expect(maskStopOpacity(50, 54)).toBeCloseTo(0.54, 4);
    expect(maskStopOpacity(100, 54)).toBeCloseTo(1, 4);
    expect(maskStopOpacity(90, 54)).toBeGreaterThan(0.54);
    expect(maskStopOpacity(90, 54)).toBeLessThan(1);
  });

  it("round-trips RGB to HSV and back cleanly", () => {
    const sample: [number, number, number] = [50, 106, 197];
    const [h, s, v] = rgbToHsv(...sample);
    const [r, g, b] = hsvToRgb(h, s, v);
    expect(Math.abs(r - sample[0])).toBeLessThanOrEqual(1);
    expect(Math.abs(g - sample[1])).toBeLessThanOrEqual(1);
    expect(Math.abs(b - sample[2])).toBeLessThanOrEqual(1);
  });
});
