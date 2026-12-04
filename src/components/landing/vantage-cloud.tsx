"use client";

import { useEffect, useRef } from "react";

import { generateDesktopGpuScene, type DesktopGpuScene } from "@/modules/landing/cloud-geometry";

interface PaletteColors {
  lo: [number, number, number];
  mid: [number, number, number];
  hi: [number, number, number];
  found: [number, number, number];
  rule: string;
  ink: string;
  muted: string;
  accent: string;
  paper: string;
  fontFamily: string;
}

function parseRgb(colorStr: string, fallback: [number, number, number]): [number, number, number] {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = colorStr;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function readPalette(el: HTMLElement): PaletteColors {
  const styles = getComputedStyle(el);
  const paper = styles.getPropertyValue("--color-paper").trim();
  const loStr = styles.getPropertyValue("--point-lo").trim();
  const midStr = styles.getPropertyValue("--point-mid").trim();
  const hiStr = styles.getPropertyValue("--point-hi").trim();
  const foundStr = styles.getPropertyValue("--point-found").trim();
  const rule = styles.getPropertyValue("--color-rule-2").trim();
  const ink = styles.getPropertyValue("--color-ink").trim();
  const muted = styles.getPropertyValue("--color-muted").trim();
  const accent = styles.getPropertyValue("--color-accent").trim();
  const fontFamily = styles.fontFamily || "sans-serif";

  return {
    lo: loStr ? parseRgb(loStr, [155, 155, 158]) : [155, 155, 158],
    mid: midStr ? parseRgb(midStr, [76, 78, 82]) : [76, 78, 82],
    hi: hiStr ? parseRgb(hiStr, [22, 24, 26]) : [22, 24, 26],
    found: foundStr ? parseRgb(foundStr, [80, 83, 168]) : [80, 83, 168],
    rule,
    ink,
    muted,
    accent,
    paper,
    fontFamily,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function VantageCloud() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });
  const visibleRef = useRef(true);
  const hoverRef = useRef(false);
  const paletteRef = useRef<PaletteColors | null>(null);
  const sceneRef = useRef<DesktopGpuScene | null>(null);

  useEffect(() => {
    if (!sceneRef.current) {
      sceneRef.current = generateDesktopGpuScene();
    }

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const refreshPalette = () => {
      paletteRef.current = readPalette(stage);
    };
    refreshPalette();

    const classObserver = new MutationObserver(refreshPalette);
    classObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    io.observe(stage);

    const mediaReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mediaReduced.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mediaReduced.addEventListener("change", onMotionChange);

    let width = 0;
    let height = 0;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let orbitElapsed = 0.6;
    let sweepElapsed = 3.2;
    let lastTime = performance.now();
    let rafId = 0;

    const drawLeaderCallout = (
      ax: number,
      ay: number,
      anchorSide: "left" | "right",
      boxY: number,
      label: string,
      val: string,
      isAccent: boolean,
      pal: PaletteColors,
    ) => {
      ctx.save();
      const labelFont = `400 12px ${pal.fontFamily}`;
      const valFont = `400 17px ${pal.fontFamily}`;

      ctx.font = valFont;
      const valW = ctx.measureText(val).width;
      ctx.font = labelFont;
      const labelW = ctx.measureText(label).width;
      const blockW = Math.max(labelW, valW);

      const textX = anchorSide === "left" ? 24 : width - 24 - blockW;
      const elbowX = anchorSide === "left" ? textX + blockW + 10 : textX - 10;
      const lineY = boxY + 26;

      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax, lineY);
      ctx.lineTo(elbowX, lineY);
      ctx.strokeStyle = isAccent ? pal.accent : pal.rule;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ax, ay, 3, 0, Math.PI * 2);
      ctx.fillStyle = isAccent ? pal.accent : pal.ink;
      ctx.fill();

      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = pal.paper || "transparent";
      ctx.fillRect(textX - 6, boxY + 2, blockW + 12, 40);
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(anchorSide === "left" ? textX - 8 : textX + blockW + 8, boxY + 4);
      ctx.lineTo(anchorSide === "left" ? textX - 8 : textX + blockW + 8, boxY + 40);
      ctx.strokeStyle = isAccent ? pal.accent : pal.rule;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.font = labelFont;
      ctx.fillStyle = pal.muted;
      ctx.fillText(label, textX, boxY + 15);

      ctx.font = valFont;
      ctx.fillStyle = pal.ink;
      ctx.fillText(val, textX, boxY + 36);
      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const activeMotion = !reducedMotion && !hoverRef.current && visibleRef.current;
      if (activeMotion) {
        orbitElapsed += dt * 0.42;
        sweepElapsed = (sweepElapsed + dt) % 6.8;
      }

      const ptr = pointerRef.current;
      ptr.cx += (ptr.tx - ptr.cx) * 0.08;
      ptr.cy += (ptr.ty - ptr.cy) * 0.08;

      const pal = paletteRef.current;
      const scene = sceneRef.current;
      if (!pal || !scene) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const rawPhase = reducedMotion ? 0.54 : sweepElapsed / 6.8;
      const eased =
        rawPhase < 0.5
          ? 2 * rawPhase * rawPhase
          : 1 - Math.pow(-2 * rawPhase + 2, 2) / 2;
      const sweepY = -1.2 + eased * 2.4;

      // Keep 3/4 glass-side view facing forward so the NVIDIA GPU stays unmistakably readable
      const rotY = 0.48 + (reducedMotion ? 0 : Math.sin(orbitElapsed) * 0.26) + ptr.cx * 0.14;
      const rotX = 0.18 + ptr.cy * 0.08;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const scale = Math.min(width, height) * 0.39;
      const centerX = width * 0.46;
      const centerY = height * 0.52;
      const camDist = 4.5;
      const pts = scene.points;

      const project = (px: number, py: number, pz: number) => {
        const rx = px * cosY - pz * sinY;
        const rz1 = px * sinY + pz * cosY;
        const ry = py * cosX - rz1 * sinX;
        const rz = py * sinX + rz1 * cosX;
        const persp = camDist / (camDist - rz);
        return {
          ry,
          rz,
          persp,
          sx: centerX + rx * scale * persp,
          sy: centerY - ry * scale * persp,
        };
      };

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const { ry, rz, persp, sx, sy } = project(p.x, p.y, p.z);
        if (sx < 8 || sx > width - 8 || sy < 8 || sy > height - 8) continue;

        const edgeFade = Math.max(
          0,
          Math.min(sx / 40, (width - sx) / 40, sy / 40, (height - sy) / 40, 1),
        );
        const depthFade = Math.min(1, Math.max(0.28, (rz + 1.55) / 2.9));
        const sweepDist = Math.abs(ry - sweepY);
        const sweepLift = sweepDist < 0.22 ? Math.pow(1 - sweepDist / 0.22, 2) : 0;

        let r: number;
        let g: number;
        let b: number;
        let alpha: number;

        if (p.found) {
          r = lerp(pal.found[0], pal.hi[0], sweepLift * 0.25);
          g = lerp(pal.found[1], pal.hi[1], sweepLift * 0.25);
          b = lerp(pal.found[2], pal.hi[2], sweepLift * 0.25);
          alpha = (0.68 + depthFade * 0.3 + sweepLift * 0.22) * edgeFade;
        } else if (p.ground) {
          r = lerp(pal.lo[0], pal.hi[0], sweepLift * 0.75);
          g = lerp(pal.lo[1], pal.hi[1], sweepLift * 0.75);
          b = lerp(pal.lo[2], pal.hi[2], sweepLift * 0.75);
          alpha = (0.22 + depthFade * 0.2 + sweepLift * 0.55) * edgeFade;
        } else {
          const hNorm = p.heightNorm;
          const baseR =
            hNorm < 0.5
              ? lerp(pal.lo[0], pal.mid[0], hNorm * 2)
              : lerp(pal.mid[0], pal.hi[0], (hNorm - 0.5) * 2);
          const baseG =
            hNorm < 0.5
              ? lerp(pal.lo[1], pal.mid[1], hNorm * 2)
              : lerp(pal.mid[1], pal.hi[1], (hNorm - 0.5) * 2);
          const baseB =
            hNorm < 0.5
              ? lerp(pal.lo[2], pal.mid[2], hNorm * 2)
              : lerp(pal.mid[2], pal.hi[2], (hNorm - 0.5) * 2);
          r = lerp(baseR, pal.found[0], sweepLift * 0.48);
          g = lerp(baseG, pal.found[1], sweepLift * 0.48);
          b = lerp(baseB, pal.found[2], sweepLift * 0.48);
          alpha = (0.4 + depthFade * 0.48 + sweepLift * 0.3) * edgeFade;
        }

        const radius = p.size * persp * (0.76 + sweepLift * 0.46);
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${Math.min(0.98, alpha).toFixed(3)})`;
        ctx.fillRect(sx - radius * 0.5, sy - radius * 0.5, radius, radius);
      }

      if (width >= 420) {
        const p1 = project(scene.primaryAnchor.x, scene.primaryAnchor.y, scene.primaryAnchor.z);
        const p2 = project(scene.foundAnchor.x, scene.foundAnchor.y, scene.foundAnchor.z);
        drawLeaderCallout(p1.sx, p1.sy, "left", 36, "开源本地栈", "数据留在本地", false, pal);
        drawLeaderCallout(
          p2.sx,
          p2.sy,
          "right",
          Math.round(height * 0.52),
          "桌面算力",
          "NVIDIA GPU",
          true,
          pal,
        );
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      classObserver.disconnect();
      io.disconnect();
      ro.disconnect();
      mediaReduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className="v-cloud-stage"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }}
      onPointerEnter={() => {
        hoverRef.current = true;
      }}
      onPointerLeave={() => {
        hoverRef.current = false;
        pointerRef.current.tx = 0;
        pointerRef.current.ty = 0;
      }}
    >
      <div className="v-cloud-viewport v-ticks">
        <canvas
          ref={canvasRef}
          className="v-cloud-canvas"
          role="img"
          aria-label="装有 NVIDIA 独立显卡的桌面台式机实时三维点云扫描视图"
        />
      </div>

      <div className="v-cloud-foot">
        <span>Local AI Club</span>
        <span>开源模型 · 本地运行</span>
      </div>
    </div>
  );
}
