export interface CloudPoint {
  x: number;
  y: number;
  z: number;
  heightNorm: number;
  found: boolean;
  size: number;
  ground?: boolean;
}

export interface Anchor3D {
  x: number;
  y: number;
  z: number;
}

export interface DesktopGpuScene {
  points: CloudPoint[];
  primaryAnchor: Anchor3D;
  foundAnchor: Anchor3D;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addSegment(
  pts: CloudPoint[],
  rand: () => number,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  count: number,
  heightNorm: number,
  size: number,
  found = false,
) {
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    pts.push({
      x: x0 + (x1 - x0) * t + (rand() - 0.5) * 0.008,
      y: y0 + (y1 - y0) * t + (rand() - 0.5) * 0.008,
      z: z0 + (z1 - z0) * t + (rand() - 0.5) * 0.008,
      heightNorm,
      found,
      size,
    });
  }
}

function addBoxEdges(
  pts: CloudPoint[],
  rand: () => number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  perEdge: number,
  heightNorm: number,
  size: number,
  found = false,
) {
  const c = perEdge;
  // 4 bottom + 4 top + 4 vertical edges
  addSegment(pts, rand, x0, y0, z0, x1, y0, z0, c, heightNorm, size, found);
  addSegment(pts, rand, x0, y0, z1, x1, y0, z1, c, heightNorm, size, found);
  addSegment(pts, rand, x0, y0, z0, x0, y0, z1, c, heightNorm, size, found);
  addSegment(pts, rand, x1, y0, z0, x1, y0, z1, c, heightNorm, size, found);

  addSegment(pts, rand, x0, y1, z0, x1, y1, z0, c, heightNorm, size, found);
  addSegment(pts, rand, x0, y1, z1, x1, y1, z1, c, heightNorm, size, found);
  addSegment(pts, rand, x0, y1, z0, x0, y1, z1, c, heightNorm, size, found);
  addSegment(pts, rand, x1, y1, z0, x1, y1, z1, c, heightNorm, size, found);

  addSegment(pts, rand, x0, y0, z0, x0, y1, z0, c, heightNorm, size, found);
  addSegment(pts, rand, x1, y0, z0, x1, y1, z0, c, heightNorm, size, found);
  addSegment(pts, rand, x0, y0, z1, x0, y1, z1, c, heightNorm, size, found);
  addSegment(pts, rand, x1, y0, z1, x1, y1, z1, c, heightNorm, size, found);
}

function addPlane(
  pts: CloudPoint[],
  rand: () => number,
  axis: "x" | "y" | "z",
  fixed: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  count: number,
  heightNorm: number,
  size: number,
  found = false,
) {
  for (let i = 0; i < count; i++) {
    const u = u0 + rand() * (u1 - u0);
    const v = v0 + rand() * (v1 - v0);
    const j = (rand() - 0.5) * 0.01;
    if (axis === "x") {
      pts.push({ x: fixed + j, y: u, z: v, heightNorm, found, size });
    } else if (axis === "y") {
      pts.push({ x: u, y: fixed + j, z: v, heightNorm, found, size });
    } else {
      pts.push({ x: u, y: v, z: fixed + j, heightNorm, found, size });
    }
  }
}

function addFan(
  pts: CloudPoint[],
  rand: () => number,
  plane: "yz" | "xz",
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  ringCount: number,
  bladeCount: number,
  heightNorm: number,
  size: number,
  found = false,
) {
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2;
    const ca = Math.cos(a) * radius;
    const sa = Math.sin(a) * radius;
    pts.push({
      x: plane === "xz" ? cx + ca : cx,
      y: plane === "yz" ? cy + sa : cy,
      z: plane === "yz" ? cz + ca : cz + sa,
      heightNorm: Math.min(0.98, heightNorm + 0.1),
      found,
      size: size * 1.08,
    });
  }

  for (let i = 0; i < bladeCount; i++) {
    const blade = i % 7;
    const t = rand();
    const r = radius * (0.2 + t * 0.76);
    const a = (blade / 7) * Math.PI * 2 + t * 0.68 + (rand() - 0.5) * 0.2;
    const ca = Math.cos(a) * r;
    const sa = Math.sin(a) * r;
    const pitch = Math.sin(t * Math.PI) * 0.025;
    pts.push({
      x: plane === "xz" ? cx + ca : cx + pitch,
      y: plane === "yz" ? cy + sa : cy + pitch,
      z: plane === "yz" ? cz + ca : cz + sa,
      heightNorm: heightNorm * (0.72 + t * 0.28),
      found,
      size,
    });
  }
}

export function generateDesktopGpuScene(): DesktopGpuScene {
  const rand = createRng(50904090);
  const pts: CloudPoint[] = [];

  // 1. Subtle circular desk plane under the tower
  for (let i = 0; i < 2000; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 2.15;
    pts.push({
      x: Math.cos(a) * r,
      y: -1.04 + Math.sin(r * 4.5) * 0.008,
      z: Math.sin(a) * r,
      heightNorm: Math.max(0.05, 0.26 - (r / 2.15) * 0.22),
      found: false,
      size: 1.0,
      ground: true,
    });
  }

  // 2. ATX Mid-Tower outer chassis skeleton (x: rear -0.88 .. front +0.88, y: -0.94 .. +0.94, z: -0.43 .. +0.43)
  addBoxEdges(pts, rand, -0.88, 0.88, -0.94, 0.94, -0.43, 0.43, 125, 0.88, 1.42);
  addBoxEdges(pts, rand, -0.86, 0.86, -0.92, 0.92, -0.41, 0.41, 45, 0.55, 1.15);

  // 4 machined tower feet
  for (const fx of [-0.7, 0.7]) {
    for (const fz of [-0.3, 0.3]) {
      addBoxEdges(pts, rand, fx - 0.09, fx + 0.09, -1.03, -0.94, fz - 0.07, fz + 0.07, 12, 0.72, 1.25);
    }
  }

  // Front mesh panel + 3 stacked 120mm intake fans (x = +0.87)
  addPlane(pts, rand, "x", 0.88, -0.88, 0.88, -0.39, 0.39, 1050, 0.46, 1.12);
  for (const fy of [0.52, 0.07, -0.38]) {
    addFan(pts, rand, "yz", 0.84, fy, 0.0, 0.2, 110, 320, 0.82, 1.32);
  }

  // Top exhaust radiator grille & front I/O strip (y = +0.94)
  addPlane(pts, rand, "y", 0.94, -0.82, 0.82, -0.38, 0.38, 1100, 0.58, 1.18);
  addSegment(pts, rand, 0.68, 0.95, -0.22, 0.68, 0.95, 0.22, 48, 0.95, 1.48);

  // Rear I/O panel, rear 120mm exhaust fan, and PCIe slot brackets (x = -0.88)
  addPlane(pts, rand, "x", -0.88, -0.88, 0.88, -0.38, 0.38, 720, 0.42, 1.1);
  addFan(pts, rand, "yz", -0.84, 0.46, -0.02, 0.19, 100, 260, 0.76, 1.26);
  for (let slot = 0; slot < 6; slot++) {
    const sy = -0.02 - slot * 0.075;
    addSegment(pts, rand, -0.88, sy, -0.28, -0.88, sy, 0.22, 26, 0.7, 1.22);
  }

  // 3. Lower PSU shroud & power chamber (y = -0.94 .. -0.54)
  addBoxEdges(pts, rand, -0.86, 0.86, -0.94, -0.54, -0.41, 0.39, 58, 0.76, 1.3);
  addPlane(pts, rand, "y", -0.54, -0.84, 0.84, -0.39, 0.37, 820, 0.54, 1.16);
  addPlane(pts, rand, "z", 0.39, -0.84, 0.84, -0.92, -0.56, 760, 0.5, 1.14);

  // 4. ATX Motherboard tray, VRM heatsinks, and 4 vertical DDR5 DIMMs (z = -0.35)
  addPlane(pts, rand, "z", -0.36, -0.8, 0.52, -0.48, 0.82, 1200, 0.38, 1.1);
  addBoxEdges(pts, rand, -0.76, -0.54, 0.24, 0.76, -0.35, -0.21, 20, 0.74, 1.24);
  addBoxEdges(pts, rand, -0.52, 0.04, 0.68, 0.8, -0.35, -0.22, 18, 0.74, 1.24);
  for (let d = 0; d < 4; d++) {
    const dx = 0.08 + d * 0.07;
    addBoxEdges(pts, rand, dx, dx + 0.032, 0.18, 0.64, -0.34, -0.17, 18, 0.86, 1.32);
  }

  // 5. Dual-tower CPU air cooler sitting above the GPU
  addBoxEdges(pts, rand, -0.48, -0.06, 0.22, 0.64, -0.3, 0.16, 36, 0.84, 1.34);
  for (let fin = 0; fin < 10; fin++) {
    const fy = 0.25 + (fin / 9) * 0.36;
    addPlane(pts, rand, "y", fy, -0.47, -0.07, -0.29, 0.15, 72, 0.62, 1.14);
  }
  addFan(pts, rand, "yz", -0.05, 0.43, -0.07, 0.17, 84, 210, 0.82, 1.26);

  // 6. Hero focal point: Flagship 3-slot NVIDIA GPU mounted horizontally (accent highlight)
  const gx0 = -0.8;
  const gx1 = 0.52;
  const gy0 = -0.24;
  const gy1 = 0.05;
  const gz0 = -0.26;
  const gz1 = 0.29;

  // Chamfered GPU shroud frame & dense metallic backplate
  addBoxEdges(pts, rand, gx0, gx1, gy0, gy1, gz0, gz1, 95, 0.98, 1.58, true);
  addPlane(pts, rand, "y", gy1, gx0 + 0.03, gx1 - 0.03, gz0 + 0.03, gz1 - 0.03, 1150, 0.86, 1.38, true);

  // Signature Founders diagonal X-frame brace on GPU backplate
  for (let i = 0; i < 640; i++) {
    const t = rand() * 2 - 1;
    const arm = i % 2 === 0 ? 1 : -1;
    pts.push({
      x: -0.14 + t * 0.6,
      y: gy1 + 0.012,
      z: 0.015 + arm * (0.03 + Math.abs(t) * 0.21) + (rand() - 0.5) * 0.025,
      heightNorm: 0.99,
      found: true,
      size: 1.56,
    });
  }

  // Open side heatsink fins + illuminated NVIDIA GeForce edge bar facing the glass side
  for (let f = 0; f < 26; f++) {
    const fx = gx0 + 0.06 + (f / 25) * (gx1 - gx0 - 0.12);
    addSegment(pts, rand, fx, gy0 + 0.03, gz1, fx, gy1 - 0.03, gz1, 14, 0.84, 1.36, true);
  }
  addSegment(pts, rand, -0.36, -0.02, gz1 + 0.015, 0.26, -0.02, gz1 + 0.015, 96, 1.0, 1.78, true);
  addSegment(pts, rand, -0.36, -0.05, gz1 + 0.015, 0.26, -0.05, gz1 + 0.015, 72, 0.96, 1.62, true);

  // Internal GPU silicon die & high-bandwidth VRAM stack glowing inside the shroud
  for (let i = 0; i < 1200; i++) {
    pts.push({
      x: -0.18 + (rand() - 0.5) * 0.44,
      y: -0.09 + (rand() - 0.5) * 0.12,
      z: 0.02 + (rand() - 0.5) * 0.34,
      heightNorm: 0.98,
      found: true,
      size: 1.52,
    });
  }

  // Dual axial GPU cooling fans underneath the shroud
  addFan(pts, rand, "xz", -0.44, gy0, 0.02, 0.21, 120, 420, 0.92, 1.44, true);
  addFan(pts, rand, "xz", 0.18, gy0, 0.02, 0.21, 120, 420, 0.92, 1.44, true);

  // Curved 16-pin 12VHPWR GPU power cable routing cleanly down into the PSU shroud
  for (let i = 0; i < 320; i++) {
    const t = i / 319;
    const mt = 1 - t;
    const x =
      mt * mt * mt * 0.14 +
      3 * mt * mt * t * 0.36 +
      3 * mt * t * t * 0.44 +
      t * t * t * 0.34;
    const y =
      mt * mt * mt * -0.06 +
      3 * mt * mt * t * -0.14 +
      3 * mt * t * t * -0.38 +
      t * t * t * -0.54;
    const z =
      mt * mt * mt * 0.3 +
      3 * mt * mt * t * 0.38 +
      3 * mt * t * t * 0.22 +
      t * t * t * 0.04;
    pts.push({
      x: x + (rand() - 0.5) * 0.024,
      y: y + (rand() - 0.5) * 0.02,
      z: z + (rand() - 0.5) * 0.024,
      heightNorm: 0.92,
      found: true,
      size: 1.42,
    });
  }

  return {
    points: pts,
    primaryAnchor: { x: -0.32, y: 0.46, z: 0.14 },
    foundAnchor: { x: 0.48, y: -0.09, z: 0.28 },
  };
}
