import { clamp, range, type EffectSettings } from "./types";
import type { EffectMotionState, RenderScratch } from "./renderer";

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

export function renderDitherFrame(
  ctx: CanvasRenderingContext2D,
  scratch: RenderScratch,
  sampleData: Uint8ClampedArray,
  sw: number,
  sh: number,
  boxW: number,
  boxH: number,
  settings: EffectSettings,
  isDark: boolean,
  computeScanPosition: (time: number) => number,
  drawMask: (
    ctx: CanvasRenderingContext2D,
    scratch: RenderScratch,
    boxW: number,
    boxH: number,
    maskValue: number,
    isDark: boolean,
    motion?: EffectMotionState,
  ) => void,
  motion?: EffectMotionState,
): void {
  const s = settings.strength / 100;
  const maxBlock = boxW < 720 ? 7 : 9;
  const pixelSize = Math.max(2, Math.round(range(settings.size, 2, maxBlock)));
  const patternScale = Math.max(1, Math.round(range(settings.spacing, 1, 4)));
  const levels = Math.max(2, Math.round(range(settings.strength, 8, 2)));
  const baseBlend = range(settings.strength, 0.32, 1);
  const satBoost = 1 + 0.06 + 0.18 * s;

  const cols = Math.max(1, Math.ceil(boxW / pixelSize));
  const rows = Math.max(1, Math.ceil(boxH / pixelSize));

  if (scratch.ditherCanvas.width !== cols || scratch.ditherCanvas.height !== rows) {
    scratch.ditherCanvas.width = cols;
    scratch.ditherCanvas.height = rows;
  }

  const outImg = scratch.ditherCtx.createImageData(cols, rows);
  const out = outImg.data;
  const denom = levels - 1;

  const animated = Boolean(motion?.active);
  const scanPos = animated && motion ? computeScanPosition(motion.time) : -2;
  const entryFrontY = animated && motion ? (motion.entrance * 1.24 - 0.12) * boxH : boxH * 2;
  const pxHover = motion ? motion.pointerX * boxW : -999;
  const pyHover = motion ? motion.pointerY * boxH : -999;
  const hoverAmt = animated && motion ? motion.hover : 0;
  const invHoverRadSq = 1 / Math.max(1, Math.pow(Math.min(boxW, boxH) * 0.34, 2));

  for (let by = 0; by < rows; by++) {
    const cy = Math.min(boxH - 0.5, (by + 0.5) * pixelSize);
    const py = clamp(Math.floor((cy / boxH) * sh), 0, sh - 1);
    const sampleRow = py * sw;
    const my = Math.floor(by / patternScale) & 3;
    const matrixRow = BAYER_4X4[my];
    const outRow = by * cols;
    const ny = cy / boxH;
    const entryMix = animated ? clamp((entryFrontY - cy) / 54 + 0.5, 0, 1) : 1;

    for (let bx = 0; bx < cols; bx++) {
      const cx = Math.min(boxW - 0.5, (bx + 0.5) * pixelSize);
      const px = clamp(Math.floor((cx / boxW) * sw), 0, sw - 1);
      const so = (sampleRow + px) * 4;

      const sr = sampleData[so];
      const sg = sampleData[so + 1];
      const sb = sampleData[so + 2];

      let scanWave = 0;
      let lensBoost = 0;
      if (animated) {
        const diag = 0.72 * (cx / boxW) + 0.28 * ny;
        const dScan = (diag - scanPos) / 0.095;
        if (Math.abs(dScan) < 2.6) {
          scanWave = Math.exp(-dScan * dScan);
        }
        if (hoverAmt > 0.01) {
          const dx = cx - pxHover;
          const dy = cy - pyHover;
          const distSq = (dx * dx + dy * dy) * invHoverRadSq;
          if (distSq < 3.2) {
            lensBoost = hoverAmt * Math.exp(-distSq * 1.45);
          }
        }
      }

      const luma = 0.299 * sr + 0.587 * sg + 0.114 * sb;
      const localSat = satBoost + scanWave * 0.14;
      const r = clamp(luma + (sr - luma) * localSat + scanWave * 14, 0, 255);
      const g = clamp(luma + (sg - luma) * localSat + scanWave * 14, 0, 255);
      const b = clamp(luma + (sb - luma) * localSat + scanWave * 14, 0, 255);

      const baseThreshold = (matrixRow[Math.floor(bx / patternScale) & 3] + 0.5) / 16;
      const threshold = clamp(baseThreshold - scanWave * 0.15, 0.01, 0.99);
      const blend = clamp(baseBlend * entryMix * (1 - lensBoost * 0.48), 0, 1);

      const rScaled = (r / 255) * denom;
      const rFl = Math.floor(rScaled);
      const rq = Math.min(denom, rFl + (rScaled - rFl > threshold ? 1 : 0));

      const gScaled = (g / 255) * denom;
      const gFl = Math.floor(gScaled);
      const gq = Math.min(denom, gFl + (gScaled - gFl > threshold ? 1 : 0));

      const bScaled = (b / 255) * denom;
      const bFl = Math.floor(bScaled);
      const bq = Math.min(denom, bFl + (bScaled - bFl > threshold ? 1 : 0));

      const oo = (outRow + bx) * 4;
      out[oo] = Math.round(r + ((rq / denom) * 255 - r) * blend);
      out[oo + 1] = Math.round(g + ((gq / denom) * 255 - g) * blend);
      out[oo + 2] = Math.round(b + ((bq / denom) * 255 - b) * blend);
      out[oo + 3] = 255;
    }
  }

  scratch.ditherCtx.putImageData(outImg, 0, 0);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scratch.ditherCanvas, 0, 0, cols, rows, 0, 0, boxW, boxH);
  drawMask(ctx, scratch, boxW, boxH, settings.mask, isDark, motion);
}
