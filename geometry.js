/* Herbarium of Light — Vol. V High-Density 3D Sculpted Procedural Geometry Engine.
   Generates 15k-38k triangle 3D parametric meshes for 10 unique living chapters:
   Eternal Rose, Spider Lily, Golden & Silver Koi, Moonflower, Abyssal Jellyfish,
   Rising Phoenix, Moonlit Sakura, Lavender Vortex, Crystal Morpho Butterfly,
   and Sacred Lotus & 5-Koi Sanctuary. */
(() => {
'use strict';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
const norm = a => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const rng = seed => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
const bez = (a, b, c, d, t) => {
  const s = 1 - t, s2 = s * s, t2 = t * t;
  const w0 = s2 * s, w1 = 3 * s2 * t, w2 = 3 * s * t2, w3 = t2 * t;
  return [
    w0 * a[0] + w1 * b[0] + w2 * c[0] + w3 * d[0],
    w0 * a[1] + w1 * b[1] + w2 * c[1] + w3 * d[1],
    w0 * a[2] + w1 * b[2] + w2 * c[2] + w3 * d[2]
  ];
};
const rotate = (p, rx, ry) => {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x = p[0];
  const y = p[1] * cx - p[2] * sx;
  const z = p[1] * sx + p[2] * cx;
  return [x * cy + z * sy, y, -x * sy + z * cy];
};

const golden = PI * (3 - Math.sqrt(5));
const blade = [[0.032, 0.115, 0.088], [0.14, 0.36, 0.21], [0.46, 0.72, 0.36]];
const nightBlade = [[0.025, 0.09, 0.11], [0.09, 0.26, 0.24], [0.32, 0.56, 0.44]];

/* 16 floats per vertex:
   aPos(3), aClosed(3), aNormal(3), aColor(3), aUv(2), delay(1), kind(1)
   kind:
     0 = petal (lace-to-velvet bloom)
     1 = stem / leaf / twig (progressive tip draw)
     2 = seed / stamen / floret (gem/sphere; lavender FLY_SPIN)
     3 = pleated wrapping paper
     4 = satin ribbon & bow
     5 = 3D sculpted Koi fish (local coords in aPos, [orbitR, angOffset, yBase] in aClosed)
     6 = 3D Jellyfish translucent ribbed bell dome
     7 = 3D Jellyfish flowing ribbon tentacles & oral arms
     8 = 3D Jellyfish glowing inner horseshoe gonads
     9 = 3D Flapping sculpted wings & curved phoenix feather blades */
class Mesh {
  constructor() {
    this.vertices = [];
  }
  pushVert(p, q, n, c, u, v, delay, kind) {
    this.vertices.push(
      p[0], p[1], p[2],
      q[0], q[1], q[2],
      n[0], n[1], n[2],
      c[0], c[1], c[2],
      u, v, delay, kind
    );
  }
  patch(nu, nv, form, color, closed, delay, kind, tex = [1, 1]) {
    const cols = nv + 1;
    const pts = new Array((nu + 1) * cols);
    const cls = new Array((nu + 1) * cols);
    const col = new Array((nu + 1) * cols);
    const uvs = new Array((nu + 1) * cols);
    const nrm = new Array((nu + 1) * cols);

    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      for (let j = 0; j <= nv; j++) {
        const v = j / nv;
        const idx = i * cols + j;
        pts[idx] = form(u, v);
        cls[idx] = closed(u, v);
        col[idx] = color(u, v);
        uvs[idx] = [u * tex[0], v * tex[1]];
      }
    }
    for (let i = 0; i <= nu; i++) {
      const iNext = Math.min(i + 1, nu), iPrev = Math.max(i - 1, 0);
      for (let j = 0; j <= nv; j++) {
        const jNext = Math.min(j + 1, nv), jPrev = Math.max(j - 1, 0);
        const a = pts[iNext * cols + j], b = pts[iPrev * cols + j];
        const c = pts[i * cols + jNext], d = pts[i * cols + jPrev];
        nrm[i * cols + j] = norm(cross(sub(a, b), sub(c, d)));
      }
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const ia = i * cols + j;
        const ib = (i + 1) * cols + j;
        const ic = i * cols + (j + 1);
        const id = (i + 1) * cols + (j + 1);
        this.pushVert(pts[ia], cls[ia], nrm[ia], col[ia], uvs[ia][0], uvs[ia][1], delay, kind);
        this.pushVert(pts[ib], cls[ib], nrm[ib], col[ib], uvs[ib][0], uvs[ib][1], delay, kind);
        this.pushVert(pts[ic], cls[ic], nrm[ic], col[ic], uvs[ic][0], uvs[ic][1], delay, kind);
        this.pushVert(pts[ib], cls[ib], nrm[ib], col[ib], uvs[ib][0], uvs[ib][1], delay, kind);
        this.pushVert(pts[id], cls[id], nrm[id], col[id], uvs[id][0], uvs[id][1], delay, kind);
        this.pushVert(pts[ic], cls[ic], nrm[ic], col[ic], uvs[ic][0], uvs[ic][1], delay, kind);
      }
    }
  }
  gem(pos, scale, pal, delay, closed = pos, kind = 2) {
    const sx = scale[0], sy = scale[1], sz = scale[2];
    const px = pos[0], py = pos[1], pz = pos[2];
    const top = [px, py + sy, pz], bot = [px, py - sy, pz];
    const ring = [
      [px + sx, py, pz],
      [px, py, pz + sz],
      [px - sx, py, pz],
      [px, py, pz - sz]
    ];
    const cTop = pal[1], cMid = mix(pal[0], pal[1], 0.58), cBot = pal[0];
    const nTop = [0, 1, 0], nBot = [0, -1, 0];
    const nRing = [[1, 0.25, 0], [0, 0.25, 1], [-1, 0.25, 0], [0, 0.25, -1]].map(norm);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) & 3;
      this.pushVert(top, closed, nTop, cTop, 0.5, 0.5, delay, kind);
      this.pushVert(ring[i], closed, nRing[i], cMid, 0.8, 0.3, delay, kind);
      this.pushVert(ring[j], closed, nRing[j], cMid, 0.8, 0.7, delay, kind);
      this.pushVert(bot, closed, nBot, cBot, 0.1, 0.5, delay, kind);
      this.pushVert(ring[j], closed, nRing[j], cMid, 0.4, 0.7, delay, kind);
      this.pushVert(ring[i], closed, nRing[i], cMid, 0.4, 0.3, delay, kind);
    }
  }
  array() {
    return new Float32Array(this.vertices);
  }
}

function randomBias(seed) { return rng(seed + 799)(); }
function randBias(seed) { return rng(seed + 93)(); }

/* ==================== 1. SHARED BOTANICAL PRIMITIVES ==================== */
function stem(mesh, base, tip, bend, delay = 0, r = 0.032, resU = 16, resV = 7, leafPal = blade) {
  const c1 = [base[0] + bend, base[1] + (tip[1] - base[1]) * 0.35, base[2] + 0.10];
  const c2 = [tip[0] - bend * 0.50, tip[1] - 0.42, tip[2] - 0.18];
  const center = t => bez(base, c1, c2, tip, t);
  const form = (t, v) => {
    const p = center(t);
    const dir = norm(sub(center(clamp(t + 0.015)), center(clamp(t - 0.015))));
    const side = norm(cross(dir, [0, 0, 1]));
    const up = norm(cross(dir, side));
    const radius = r * (1 - 0.44 * t);
    const ang = v * TAU;
    return add(p, add(mul(side, Math.cos(ang) * radius), mul(up, Math.sin(ang) * radius)));
  };
  const closed = (t) => {
    const p = center(t * 0.92);
    return [p[0], p[1] - 0.06 * (1 - t), p[2]];
  };
  mesh.patch(resU, resV, form, (u, v) => mix(leafPal[0], leafPal[1], 0.30 + 0.56 * Math.sin(v * TAU + 0.8) ** 2), closed, delay, 1, [1.0, 0.6]);
  return center;
}

function leaf(mesh, start, angle, length, width, bend, delay, depth = 0.05, leafPal = blade) {
  const heading = [Math.cos(angle), Math.sin(angle), depth];
  const side = norm([-heading[1], heading[0], 0.1]);
  const form = (u, v) => {
    const s = (v - 0.5) * 2;
    const env = Math.pow(Math.sin(PI * u), 0.86);
    const serrate = 1 - 0.045 * Math.cos(u * PI * 24);
    return add(
      start,
      add(
        mul(heading, length * u),
        add(
          mul(side, width * env * s * serrate),
          [0, bend * Math.sin(u * PI), 0.12 * Math.sin(PI * u) * (1 - Math.abs(s)) - 0.045 * s * s]
        )
      )
    );
  };
  const closed = (u, v) => {
    const s = (v - 0.5) * 2;
    return add(start, add(mul(heading, length * u * 0.48), mul(side, width * 0.28 * s * Math.sin(PI * u))));
  };
  const tint = (u, v) => {
    const vein = Math.exp(-Math.abs(v - 0.5) * 22) + 0.14 * Math.cos(34 * u + Math.abs(v - 0.5) * 12);
    return mix(leafPal[0], leafPal[2], clamp(0.26 + 0.46 * Math.sin(PI * u) + vein * 0.26));
  };
  mesh.patch(16, 8, form, tint, closed, delay, 1, [1.0, 1.0]);
}

function petal(mesh, base, s, rx, ry, opt, pal, delay, seed) {
  const rand = rng(seed), phase = rand() * TAU;
  const offset = opt.angle, radial = opt.radial ?? 0.03, len = opt.len, width = opt.width;
  const cup = opt.cup ?? 0.16, height = opt.height ?? 0, ruffle = opt.ruffle ?? 0.025;
  const shape = opt.shape ?? 'round', twist = opt.twist ?? 0;
  const closedCurl = opt.closedCurl ?? 0.72;
  const bias = (randBias(seed) - 0.5) * 0.15;

  const local = (u, v, op) => {
    const k = (v - 0.5) * 2;
    const env = Math.pow(Math.sin(PI * u * (shape === 'round' ? 0.88 : 1)), shape === 'narrow' ? 0.76 : 0.56);
    const taper = shape === 'point' ? 1 - 0.34 * u : shape === 'narrow' ? 1 - 0.26 * u : 1;
    let r = radial + len * (u * (0.16 + 0.84 * op));
    let y = width * env * k * taper * (0.24 + 0.76 * op);
    if (shape === 'round') r -= len * 0.16 * k * k * Math.pow(u, 3) * op;
    if (shape === 'sakura') r -= len * 0.15 * Math.exp(-k * k * 30) * Math.pow(u, 8.5) * op;
    if (shape === 'spider') {
      /* Sweeping recurved Spider Lily petal: rises outward then curls dramatically back! */
      r = radial + len * (u * (0.14 + 0.86 * op)) * (1 - 0.18 * u * u * op);
      y = width * Math.sin(u * PI * 0.92) * k * (1 + 0.22 * Math.sin(u * 14 + phase)) * (0.28 + 0.72 * op);
    }
    if (shape === 'moon') r -= len * 0.11 * k * k * Math.pow(u, 2.6) * op;
    r += len * ruffle * Math.sin(6.3 * k + phase + u * 7) * Math.pow(u, 2.7) * op;
    const zClosed = height + len * (closedCurl + 0.48 * u) * u;
    let zOpen = height + len * (cup * u * u + 0.14 * Math.sin(u * PI) + 0.14 * k * k * env);
    if (shape === 'spider') zOpen = height + len * (0.38 * Math.sin(u * PI * 0.85) - 0.62 * u * u + 0.06 * Math.sin(u * 12 + phase));
    if (shape === 'moon') zOpen = height + len * (0.24 * Math.sin(u * PI * 0.82) + 0.18 * u * u + 0.09 * k * k * env);
    const z = lerp(zClosed, zOpen, op) + 0.024 * k * Math.sin(PI * u + phase);
    const ang = offset + twist * u + 0.014 * Math.sin(u * PI + phase);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    return [r * ca - y * sa, r * sa + y * ca, z];
  };
  const place = (u, v, op) => add(base, mul(rotate(local(u, v, op), rx, ry), s));
  const tone = (u, v) => {
    const edge = Math.pow(Math.abs(v - 0.5) * 2, 4.5);
    const stripes = 0.055 * Math.sin((v - 0.5) * 42 + u * 4 + phase) * Math.sin(PI * u);
    let t = clamp(0.16 + u * 0.66 + edge * 0.12 + stripes + bias);
    if (shape === 'moon') t = clamp(0.18 + u * 0.68 + 0.14 * Math.exp(-(((v - 0.5) * 6.5) ** 2)) + edge * 0.10);
    if (shape === 'spider') t = clamp(0.14 + u * 0.68 + edge * 0.16 + bias * 0.5);
    return t < 0.52 ? mix(pal[0], pal[1], t / 0.52) : mix(pal[1], pal[2], (t - 0.52) / 0.48);
  };
  const res = opt.res ?? [18, 10];
  mesh.patch(res[0], res[1], (u, v) => place(u, v, 1), tone, (u, v) => place(u, v, 0), delay, 0, opt.tex ?? [1, 1]);
}

function shell(mesh, base, s, rx, ry, angle, outer, root, height, spread, depth, ruffle, pal, delay, seed, res) {
  const random = rng(seed), phase = random() * TAU;
  const tilt = (random() - 0.5) * 0.17, twist = (random() - 0.5) * 0.19;
  const bias = (randomBias(seed) - 0.5) * 0.13;
  const f = (u, v, op) => {
    const k = v * 2 - 1, edge = Math.pow(Math.abs(k), 3);
    const wide = Math.pow(Math.sin(u * PI * 0.49), 0.83);
    const a = angle + spread * k * (0.12 + 0.88 * wide) + twist * u;
    const reflex = Math.pow(u, 4.5);
    const scallop = ruffle * (Math.cos(k * 9.5 + phase) + 0.45 * Math.cos(k * 18.5 - phase)) * Math.pow(u, 2.9);
    const rimShape = 1 - 0.24 * Math.pow(Math.abs(k), 2.1) * reflex + 0.048 * Math.sin(k * 2.8 + phase) * reflex;
    const r = root + (outer - root) * Math.sin(u * PI * 0.56) * rimShape + scallop;
    const z = height + depth * Math.sin(u * PI * 0.76) + 0.056 * edge * Math.sin(u * PI * 0.8) - depth * 0.34 * reflex + tilt * k * u + (scallop * 0.72) + 0.075 * Math.sin(k * 2.7 + phase) * reflex + 0.046 * Math.cos(k * PI) * Math.sin(u * PI);
    const ca = Math.cos(a), sa = Math.sin(a);
    const open = [r * ca, r * sa, z];
    const rClosed = root + outer * 0.12 * u;
    const closed = [rClosed * ca, rClosed * sa, height + depth * 0.65 + outer * 0.68 * u];
    return add(base, mul(rotate(mix(closed, open, op), rx, ry), s));
  };
  const tone = (u, v) => {
    const k = v * 2 - 1, edge = Math.pow(Math.abs(k), 6.5);
    const striation = Math.sin(v * 95 + u * 3 + phase) * 0.028;
    const t = clamp(0.06 + 0.75 * Math.pow(u, 0.76) + 0.11 * edge + 0.085 * Math.sin(PI * u) + striation + bias);
    return t < 0.5 ? mix(pal[0], pal[1], t * 2) : mix(pal[1], pal[2], (t - 0.5) * 2);
  };
  mesh.patch(res[0], res[1], (u, v) => f(u, v, 1), tone, (u, v) => f(u, v, 0), delay, 0, [1, 1]);
}

function sphere(mesh, pos, scale, pal, delay, closed = pos, kind = 2, res = [7, 6]) {
  const f = (u, v) => {
    const a = u * PI, b = v * TAU;
    const sa = Math.sin(a);
    return [pos[0] + scale[0] * sa * Math.cos(b), pos[1] + scale[1] * Math.cos(a), pos[2] + scale[2] * sa * Math.sin(b)];
  };
  mesh.patch(res[0], res[1], f, (u) => mix(pal[0], pal[1], 0.30 + 0.62 * Math.sin(u * PI) ** 2), () => closed, delay, kind, [0.3, 0.3]);
}

function wrap(mesh, ch) {
  const style = ch.wrapStyle || 'none';
  if (style === 'none') return;
  const base = [0, -1.78, 0.06];
  const paperMap = {
    crimson: [[0.20, 0.13, 0.12], [0.64, 0.46, 0.36]],
    moonlit: [[0.22, 0.21, 0.32], [0.68, 0.64, 0.82]],
    lavender: [[0.16, 0.15, 0.28], [0.54, 0.48, 0.78]]
  };
  const ribbonMap = {
    crimson: [[0.34, 0.02, 0.05], [0.94, 0.18, 0.34]],
    moonlit: [[0.24, 0.12, 0.48], [0.72, 0.50, 0.98]],
    lavender: [[0.18, 0.10, 0.44], [0.66, 0.48, 0.96]]
  };
  const paper = paperMap[style] || paperMap.crimson;
  const ribbon = ribbonMap[style] || ribbonMap.crimson;
  const paperStart = ch.type === 'lavender' ? 1.40 : 0.65;
  const ribbonStart = paperStart + 0.80;

  for (let j = 0; j < 4; j++) {
    const side = j % 2 ? 1 : -1, back = j < 2, variant = ((ch.seed % 7) - 3) * 0.065;
    const f = (u, v) => {
      const k = v * 2 - 1;
      const flare = 0.18 + u * (back ? 1.18 + variant : 0.66 - variant);
      const pleat = (Math.sin(v * PI * 4 + j * 0.45) * 0.072 + Math.sin(v * PI * 14 + j) * 0.016) * u;
      const y = base[1] + (back ? 1.34 + variant : 0.84 - variant) * u - 0.38 * Math.pow(Math.abs(k), 2) * u + 0.14 * k * u * side;
      return [side * (0.10 + u * (back ? 0.54 : 0.30)) + k * flare * 0.68, y + pleat, (back ? -0.36 : 0.32) + 0.16 * u * Math.cos(k * PI) + pleat];
    };
    const fClosed = (u, v) => {
      const p = f(u, v);
      return [p[0] * 0.45, base[1] + (p[1] - base[1]) * 0.65, p[2] * 0.65];
    };
    mesh.patch(15, 20, f, (u, v) => mix(paper[0], paper[1], 0.28 + 0.54 * u + 0.15 * Math.sin(v * PI * 4 + j)), fClosed, paperStart + j * 0.12, 3, [1, 1]);
  }

  const knot = [0, -1.74, 0.54];
  const band = (f, width, lag) => {
    mesh.patch(22, 7, (u, v) => {
      const q = f(u), a = f(Math.max(0, u - 0.01)), b = f(Math.min(1, u + 0.01));
      const d = norm(sub(b, a));
      const side = norm([-d[1], d[0], 0.38 * Math.sin(u * PI * 2)]);
      return add(q, add(mul(side, (v - 0.5) * width), [0, 0, 0.036 * Math.sin(v * PI)]));
    }, (u, v) => mix(ribbon[0], ribbon[1], 0.38 + 0.58 * Math.sin(v * PI) ** 2), (u) => mix(knot, f(u * 0.5), 0.5), lag, 4, [1, 1]);
  };
  const bowScale = style === 'moonlit' ? 1.22 : 1.04;
  for (const side of [-1, 1]) {
    band(u => [
      side * (0.45 + (ch.seed % 5) * 0.03) * bowScale * Math.sin(PI * u),
      knot[1] + 0.34 * bowScale * Math.sin(PI * u) + 0.12 * Math.sin(TAU * u + side * 0.2),
      knot[2] + 0.12 * Math.sin(PI * u)
    ], 0.21 * bowScale, ribbonStart);
    band(u => [
      side * (0.16 * u + 0.38 * u * u + 0.10 * Math.sin(u * TAU)) * bowScale,
      knot[1] - 0.72 * bowScale * u,
      knot[2] + 0.05 + 0.11 * Math.sin(u * PI * 2)
    ], 0.145 * bowScale, ribbonStart + 0.22);
  }
  sphere(mesh, knot, [0.14 * bowScale, 0.11 * bowScale, 0.085 * bowScale], ribbon, ribbonStart + 0.10, knot, 4, [9, 8]);
}

/* ==================== 2. SCULPTED 3D KOI FISH BUILDER (kind = 5) ==================== */
/* Builds a high-density 3D lofted Koi fish in local coordinates:
   +x = nose -> -x = tail tip, y = dorsal-ventral, z = left-right thickness.
   aClosed carries [orbitRadius, angleOffset, orbitY] for GPU real-time wave swimming! */
function buildKoi3D(mesh, len, width, height, orbitR, angleOffset, orbitY, variant, delay) {
  const meta = () => [orbitR, angleOffset, orbitY];
  const isGold = variant === 'gold';

  /* Scale-mottled metallic Koi color function */
  const koiColor = (u, v, isFin = false) => {
    const scalePat = 0.06 * Math.sin(u * 62.0) * Math.cos(v * 24.0);
    if (isGold) {
      if (isFin) return mix([0.96, 0.56, 0.14], [1.0, 0.92, 0.66], clamp(0.25 + u * 0.70, 0, 1));
      const dorsal = Math.sin(v * PI);
      const t = clamp(0.25 + dorsal * 0.58 + (1 - u) * 0.18 + scalePat, 0, 1);
      return t < 0.5 ? mix([0.42, 0.12, 0.01], [0.98, 0.52, 0.08], t * 2) : mix([0.98, 0.52, 0.08], [1.0, 0.92, 0.56], (t - 0.5) * 2);
    } else {
      /* Calico Pearl-Silver Shiro Utsuri Koi with authentic ink markings */
      if (isFin) return mix([0.46, 0.54, 0.68], [0.92, 0.96, 1.0], clamp(0.25 + u * 0.68, 0, 1));
      const blotch = Math.sin(u * 16.5 + Math.cos(v * TAU) * 1.4) * Math.cos(u * 8.2 - Math.sin(v * TAU) * 1.1);
      const isInk = blotch > 0.44 && u > 0.14 && u < 0.72;
      const t = clamp(0.32 + Math.sin(v * PI) * 0.48 + (1 - u) * 0.16 + scalePat, 0, 1);
      const silver = t < 0.5 ? mix([0.22, 0.26, 0.34], [0.76, 0.82, 0.90], t * 2) : mix([0.76, 0.82, 0.90], [0.98, 0.99, 1.0], (t - 0.5) * 2);
      return isInk ? mix(silver, [0.10, 0.12, 0.18], 0.72) : silver;
    }
  };

  /* 1. Sculpted 3D Fusiform Body Hull (u: 0=nose -> 1=peduncle, v: 0..1 around girth) */
  mesh.patch(24, 14, (u, v) => {
    const x = (0.44 - u * 0.86) * len;
    const girth = Math.pow(Math.sin(Math.pow(clamp(u, 0.002, 0.998), 0.56) * PI), 0.74);
    const ang = v * TAU;
    const z = Math.cos(ang) * width * girth;
    const y = Math.sin(ang) * height * girth * (Math.sin(ang) > 0 ? 1.12 : 0.86);
    return [x, y, z];
  }, (u, v) => koiColor(u, v, false), meta, delay, 5, [1, 1]);

  /* 2. Sweeping Forked Veil Caudal Tail Fin (u: 0.78 -> 1.08) */
  mesh.patch(12, 12, (u, v) => {
    const k = (v - 0.5) * 2;
    const fork = 1.0 - 0.38 * Math.exp(-k * k * 8.5) * Math.pow(u, 1.5);
    const x = (-0.40 - u * 0.46 * fork) * len;
    const flare = height * (0.34 + 1.55 * Math.pow(u, 0.85));
    const y = k * flare;
    const ripple = Math.sin(k * PI * 2.5 + u * 4.0) * width * 0.18 * u;
    return [x, y, ripple];
  }, (u, v) => koiColor(0.75 + u * 0.25, v, true), meta, delay + 0.12, 5, [1, 1]);

  /* 3. Pair of Flowing Gossamer Pectoral Fins (Left & Right) */
  for (const side of [-1, 1]) {
    mesh.patch(11, 8, (u, v) => {
      const k = v - 0.5;
      const env = Math.sin(u * PI * 0.88);
      const x = (0.18 - u * 0.34 - k * 0.16 * env) * len;
      const z = side * (width * 0.65 + u * width * 2.35 * (0.72 + 0.28 * Math.cos(k * PI)));
      const y = -height * 0.30 - u * height * 0.22 + Math.sin(u * PI) * height * 0.16 + k * height * 0.52 * env;
      return [x, y, z];
    }, (u, v) => koiColor(0.22 + u * 0.72, v, true), meta, delay + 0.16, 5, [1, 1]);
  }

  /* 4. Sculpted Flowing Dorsal Fin Ridge */
  mesh.patch(14, 6, (u, v) => {
    const x = (0.16 - u * 0.44) * len;
    const finH = height * (0.48 + 0.62 * Math.sin(Math.pow(u, 0.72) * PI));
    const y = height * 0.76 * Math.sin((0.26 + u * 0.50) * PI) + v * finH;
    const z = Math.sin(u * PI * 2.2) * width * 0.14 * v;
    return [x, y, z];
  }, (u, v) => koiColor(0.25 + u * 0.55, v, true), meta, delay + 0.10, 5, [1, 1]);
}

/* ==================== 3. SCULPTED 3D ABYSSAL JELLYFISH (kinds 6, 7, 8) ==================== */
function buildJellyfish(mesh, ch) {
  const rand = rng(ch.seed);
  const bellY = 0.72;

  /* 1. Outer Translucent Ribbed Umbrella Bell Dome (kind = 6) */
  mesh.patch(26, 40, (u, v) => {
    const phi = u * PI * 0.56;
    const az = v * TAU;
    const rib = 1.0 + 0.045 * Math.cos(az * 16.0) * Math.pow(Math.sin(phi), 1.4);
    const scallop = 0.05 * Math.cos(az * 16.0) * Math.pow(u, 4.0);
    const rad = 1.18 * Math.sin(phi) * rib;
    const y = bellY + 0.78 * Math.cos(phi) - scallop;
    return [rad * Math.cos(az), y, rad * Math.sin(az)];
  }, (u, v) => {
    const ribBright = 0.14 * Math.pow(0.5 + 0.5 * Math.cos(v * TAU * 16.0), 4.0);
    const rim = Math.pow(u, 3.2) * 0.36;
    const t = clamp(0.18 + u * 0.52 + ribBright + rim, 0, 1);
    return t < 0.5 ? mix([0.05, 0.18, 0.52], [0.16, 0.78, 0.98], t * 2) : mix([0.16, 0.78, 0.98], [0.84, 0.98, 1.0], (t - 0.5) * 2);
  }, (u, v) => {
    const az = v * TAU;
    return [0.16 * Math.cos(az), bellY + 0.45, 0.16 * Math.sin(az)];
  }, 0.10, 6, [1, 1]);

  /* 2. Four Glowing Magenta-Violet Horseshoe Inner Gonads inside the Bell (kind = 8 — exact video match!) */
  for (let g = 0; g < 4; g++) {
    const baseAz = g * (PI * 0.5) + PI * 0.25;
    const cx = Math.cos(baseAz) * 0.34;
    const cz = Math.sin(baseAz) * 0.34;
    mesh.patch(18, 8, (u, v) => {
      const arc = (u - 0.5) * PI * 1.45;
      const ringR = 0.19;
      const tubeR = 0.048 * (0.55 + 0.45 * Math.sin(u * PI));
      const a = baseAz + arc;
      const ca = Math.cos(a), sa = Math.sin(a);
      const tv = v * TAU;
      const rx = cx + ca * ringR + ca * Math.cos(tv) * tubeR;
      const rz = cz + sa * ringR + sa * Math.cos(tv) * tubeR;
      const ry = bellY + 0.28 + Math.sin(tv) * tubeR * 1.3;
      return [rx, ry, rz];
    }, (u, v) => mix([0.55, 0.10, 0.62], [1.0, 0.52, 0.88], 0.35 + 0.65 * Math.sin(v * PI)), () => [cx, bellY + 0.28, cz], 0.45 + g * 0.10, 8, [1, 1]);
  }

  /* 3. Four Lush Ruffled Central Oral Ribbon Arms (kind = 7) */
  for (let a = 0; a < 4; a++) {
    const az = a * (PI * 0.5);
    const bx = Math.cos(az) * 0.14, bz = Math.sin(az) * 0.14;
    mesh.patch(24, 7, (u, v) => {
      const k = (v - 0.5) * 2;
      const ruff = Math.sin(u * 24.0 + a * 1.7) * 0.08 * (0.3 + 0.7 * u);
      const wid = (0.16 * (1 - u * 0.62) + 0.04 * Math.sin(u * 18.0));
      const px = bx + Math.cos(az + 0.5 * u) * (u * 0.20) - Math.sin(az) * (k * wid) + ruff;
      const pz = bz + Math.sin(az + 0.5 * u) * (u * 0.20) + Math.cos(az) * (k * wid);
      const py = bellY + 0.10 - u * 2.18;
      return [px, py, pz];
    }, (u, v) => mix([0.46, 0.12, 0.66], [0.98, 0.64, 0.94], clamp(0.25 + Math.abs(v - 0.5) * 1.3 + (1 - u) * 0.25, 0, 1)), () => [bx, bellY, bz], 0.75 + a * 0.12, 7, [1, 1]);
  }

  /* 4. Twenty-Four Gossamer Flowing Rim Tentacles (kind = 7) */
  for (let k = 0; k < 24; k++) {
    const az = (k / 24) * TAU + (rand() - 0.5) * 0.08;
    const rad = 0.72 + (k % 3) * 0.18;
    const len = 1.65 + rand() * 0.95;
    const phase = rand() * TAU;
    const bx = Math.cos(az) * rad, bz = Math.sin(az) * rad;
    const isViolet = k % 3 === 0;
    mesh.patch(20, 3, (u, v) => {
      const s = (v - 0.5) * 0.024 * (1 - u * 0.55);
      const sway = Math.sin(u * 5.2 + phase) * 0.10 * u;
      const x = bx * (1 - u * 0.18) + sway - Math.sin(az) * s;
      const z = bz * (1 - u * 0.18) + Math.cos(u * 4.4 + phase) * 0.08 * u + Math.cos(az) * s;
      const y = bellY - 0.06 - u * len;
      return [x, y, z];
    }, (u) => isViolet
      ? mix([0.36, 0.16, 0.78], [0.92, 0.62, 1.0], 1 - u * 0.72)
      : mix([0.08, 0.34, 0.72], [0.58, 0.94, 1.0], 1 - u * 0.72),
      () => [bx, bellY - 0.06, bz], 0.85 + (k / 24) * 0.55, 7, [1, 1]);
  }
}

/* ==================== 4. SCULPTED 3D RISING PHOENIX (kinds 1, 9) ==================== */
function buildPhoenix(mesh, ch) {
  /* 1. Sculpted Sleek Firebird Torso, Neck & Crowned Head (kind = 1) */
  mesh.patch(24, 12, (u, v) => {
    const y = lerp(-0.62, 1.02, u);
    const ang = v * TAU;
    /* Plump golden chest at u=0.45, graceful S-neck at u=0.75, crested head at u=0.92 */
    const rx = (u < 0.68 ? 0.24 * Math.sin(clamp(u / 0.68, 0.02, 0.99) * PI) : 0.085 * Math.sin(clamp((u - 0.62) / 0.38, 0.02, 0.99) * PI)) + 0.025;
    const rz = rx * 1.18;
    const neckS = u > 0.62 ? Math.sin((u - 0.62) * PI * 1.6) * 0.12 : 0;
    return [Math.cos(ang) * rx, y, Math.sin(ang) * rz + neckS];
  }, (u, v) => {
    const t = clamp(0.32 + Math.sin(v * PI) * 0.48 + u * 0.22, 0, 1);
    return t < 0.5 ? mix([0.62, 0.10, 0.01], [1.0, 0.48, 0.06], t * 2) : mix([1.0, 0.48, 0.06], [1.0, 0.94, 0.58], (t - 0.5) * 2);
  }, (u) => [0, -1.8 + u * 0.6, 0], 0.08, 1, [1, 1]);

  /* Crown Crest Plumes */
  for (let c = 0; c < 3; c++) {
    const spread = (c - 1) * 0.16;
    mesh.patch(12, 4, (u, v) => {
      const k = (v - 0.5) * 0.055 * Math.sin(u * PI);
      return [spread * u + k, 0.98 + u * 0.44 - u * u * 0.08, 0.06 - u * 0.18];
    }, (u) => mix([1.0, 0.52, 0.08], [1.0, 0.96, 0.68], u), () => [0, 0.96, 0], 0.38 + c * 0.08, 1, [1, 1]);
  }

  /* 2. Five Long Flowing Ribbon Tail Plumes Descending & Swirling (kind = 1) */
  for (let tIdx = 0; tIdx < 5; tIdx++) {
    const spread = (tIdx - 2) * 0.22;
    const len = 1.65 - Math.abs(tIdx - 2) * 0.20;
    mesh.patch(22, 6, (u, v) => {
      const k = (v - 0.5) * 2;
      const wid = (0.11 * Math.sin(u * PI * 0.9) + 0.025) * (1 - u * 0.35);
      const waveX = spread * Math.pow(u, 0.85) + Math.sin(u * 5.2 + tIdx) * 0.14 * u;
      const y = -0.56 - u * len;
      const z = -0.08 - Math.cos(u * 4.0 + tIdx) * 0.14 * u;
      return [waveX + k * wid, y, z + Math.abs(k) * 0.02];
    }, (u, v) => {
      const edge = Math.abs(v - 0.5) * 2;
      const heat = clamp(0.88 - u * 0.62 + edge * 0.18, 0.12, 1.0);
      return heat < 0.5 ? mix([0.48, 0.05, 0.01], [0.98, 0.42, 0.05], heat * 2) : mix([0.98, 0.42, 0.05], [1.0, 0.92, 0.52], (heat - 0.5) * 2);
    }, () => [0, -0.56, 0], 0.28 + tIdx * 0.09, 1, [1, 1]);
  }

  /* 3. Twenty-Eight Individually Sculpted 3D Curved Layered Wing Feather Blades (kind = 9) */
  const feathersPerWing = 14;
  for (const side of [-1, 1]) {
    for (let f = 0; f < feathersPerWing; f++) {
      const ff = f / (feathersPerWing - 1); /* 0 = soaring upper primary -> 1 = lower secondary */
      const span = 2.05 - ff * 0.88;
      const riseY = 1.38 - ff * 1.68;
      const rootY = 0.38 - ff * 0.52;
      const bladeW = 0.18 - ff * 0.04;
      const zLayer = -ff * 0.18;
      const delay = 0.36 + ff * 0.62;

      mesh.patch(18, 6, (u, v) => {
        const k = (v - 0.5) * 2;
        const env = Math.pow(Math.sin(u * PI * 0.92), 0.72) * (1 - 0.28 * u);
        const x = side * (0.14 + u * span);
        /* Dramatic soaring crescent arc matching phoenix.py @ 02:42! */
        const y = rootY + Math.pow(u, 0.72) * riseY + Math.sin(u * PI) * (0.34 - ff * 0.16) + k * bladeW * env;
        const z = zLayer - 0.24 * u * u + 0.06 * Math.sin(u * PI) + 0.025 * (1 - Math.abs(k));
        return [x, y, z];
      }, (u, v) => {
        const edge = Math.pow(Math.abs(v - 0.5) * 2, 2.5);
        /* Hot gold shoulder core -> blazing molten orange -> glowing crimson-amber tips */
        const heat = clamp(0.95 - u * 0.56 - ff * 0.22 + edge * 0.24, 0.14, 1.0);
        return heat < 0.5
          ? mix([0.52, 0.06, 0.01], [1.0, 0.44, 0.05], heat * 2)
          : mix([1.0, 0.44, 0.05], [1.0, 0.95, 0.60], (heat - 0.5) * 2);
      }, (u) => [side * 0.14, rootY - 0.25 * (1 - u), zLayer], delay, 9, [1, 1]);
    }
  }
}

/* ==================== 5. SCULPTED 3D CRYSTAL MORPHO BUTTERFLY (kinds 1, 9) ==================== */
function buildButterfly(mesh) {
  /* 1. Sculpted Thorax, Abdomen & Delicate Curved Antennae (kind = 1) */
  mesh.patch(18, 10, (u, v) => {
    const y = lerp(-0.82, 0.52, u);
    const r = (u > 0.55 ? 0.095 : 0.075) * Math.sin(clamp(u, 0.02, 0.98) * PI) + 0.015;
    const a = v * TAU;
    return [Math.cos(a) * r, y, Math.sin(a) * r * 1.15 + 0.06];
  }, (u, v) => mix([0.10, 0.24, 0.52], [0.76, 0.94, 1.0], 0.25 + 0.65 * Math.sin(v * PI)), () => [0, -0.2, 0], 0.05, 1, [1, 1]);

  for (const side of [-1, 1]) {
    const base = [side * 0.04, 0.48, 0.08];
    const tip = [side * 0.44, 1.12, 0.26];
    stem(mesh, base, tip, side * 0.14, 0.25, 0.014, 10, 5, [[0.14, 0.36, 0.68], [0.58, 0.88, 1.0], [0.95, 1.0, 1.0]]);
    sphere(mesh, tip, [0.032, 0.032, 0.032], [[0.45, 0.88, 1.0], [1.0, 1.0, 1.0]], 0.55, base, 2, [5, 5]);
  }

  /* 2. High-Density Sculpted Forewings & Hindwings with Raised Crystalline Venation (kind = 9) */
  for (const side of [-1, 1]) {
    /* Forewing */
    mesh.patch(24, 20, (u, v) => {
      const ang = lerp(-0.18, 1.04, v);
      const env = Math.pow(Math.sin(clamp(v * 1.06, 0.02, 0.98) * PI), 0.70);
      const scallop = 1.0 + 0.045 * Math.sin(v * PI * 9.0) * Math.pow(u, 2.0);
      const reach = (0.58 + 1.34 * env) * scallop;
      const r = 0.08 + u * reach;
      const x = side * Math.cos(ang) * r;
      const y = 0.12 + Math.sin(ang) * r * 0.92;
      /* Subtle 3D camber + raised radial crystal veins */
      const veinRidge = 0.022 * Math.pow(0.5 + 0.5 * Math.cos(v * PI * 14.0), 6.0) * u;
      const z = 0.06 + 0.12 * Math.sin(u * PI) * env + veinRidge;
      return [x, y, z];
    }, (u, v) => {
      const vein = Math.pow(0.5 + 0.5 * Math.cos(v * PI * 14.0), 10.0);
      const outerRim = Math.pow(u, 6.0);
      const darkMargin = smoothStep(0.84, 0.96, u) * (1.0 - outerRim * 0.7);
      const t = clamp(0.18 + (1 - u) * 0.42 + vein * 0.44 + outerRim * 0.36 - darkMargin * 0.32, 0.06, 1.0);
      return t < 0.5
        ? mix([0.04, 0.12, 0.42], [0.16, 0.72, 0.98], t * 2)
        : mix([0.16, 0.72, 0.98], [0.90, 0.98, 1.0], (t - 0.5) * 2);
    }, () => [side * 0.08, 0.12, 0.06], 0.32, 9, [1, 1]);

    /* Hindwing */
    mesh.patch(20, 16, (u, v) => {
      const ang = lerp(-1.32, -0.18, v);
      const env = Math.pow(Math.sin(clamp(v, 0.02, 0.98) * PI), 0.72);
      const scallop = 1.0 + 0.055 * Math.sin(v * PI * 7.0) * Math.pow(u, 2.0);
      const reach = (0.42 + 0.98 * env) * scallop;
      const r = 0.06 + u * reach;
      const x = side * Math.cos(ang) * r;
      const y = -0.02 + Math.sin(ang) * r * 1.04;
      const veinRidge = 0.018 * Math.pow(0.5 + 0.5 * Math.cos(v * PI * 10.0), 6.0) * u;
      const z = 0.02 + 0.09 * Math.sin(u * PI) * env + veinRidge;
      return [x, y, z];
    }, (u, v) => {
      const vein = Math.pow(0.5 + 0.5 * Math.cos(v * PI * 10.0), 10.0);
      const outerRim = Math.pow(u, 6.0);
      const t = clamp(0.16 + (1 - u) * 0.38 + vein * 0.42 + outerRim * 0.34, 0.06, 1.0);
      return t < 0.5
        ? mix([0.05, 0.10, 0.40], [0.22, 0.64, 0.96], t * 2)
        : mix([0.22, 0.64, 0.96], [0.88, 0.96, 1.0], (t - 0.5) * 2);
    }, () => [side * 0.06, -0.02, 0.02], 0.52, 9, [1, 1]);
  }
}

function smoothStep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/* ==================== 6. SPECIES-SPECIFIC BOTANICAL FLOWERS ==================== */
function getHeadDelay(ch, index) {
  switch (ch.type) {
    case 'rose': return index === 0 ? 0.58 : 1.22 + (index - 1) * 0.26;
    case 'spider_lily': return 0.72 + index * 0.32;
    case 'moonflower': return 0.68 + index * 0.42;
    case 'sakura': return 0.92 + index * 0.14;
    case 'lotus_koi': return 0.62 + index * 0.42;
    default: return 0.65 + index * 0.25;
  }
}

function flower(mesh, ch, head, index) {
  const [x, y, z, s, rx0, ry] = head;
  const p = [x, y, z];
  const rx = rx0 + (ch.type === 'lotus_koi' ? -0.38 : 0);
  const pal = head[6] || ch.palette;
  const delay = getHeadDelay(ch, index);
  const rr = rng(ch.seed + index * 125), phase = rr() * TAU;

  const addPet = (opts, i, lag = 0) =>
    petal(mesh, p, s, rx, ry, opts, pal, delay + lag, ch.seed + index * 231 + i * 911);

  const ring = (n, params, lag = 0, turn = 0, stepSpread = 0.22) => {
    for (let i = 0; i < n; i++) {
      addPet(
        {
          ...params,
          angle: phase + i * TAU / n + turn + (rr() - 0.5) * 0.085,
          len: params.len * (0.94 + rr() * 0.12),
          width: params.width * (0.92 + rr() * 0.15)
        },
        i + Math.round(params.len * 399) + n * 7,
        lag + (i / n) * stepSpread
      );
    }
  };
  const local = q => add(p, mul(rotate(q, rx, ry), s));

  const disk = (radius, count, colors, depth = 0.10) => {
    for (let i = 0; i < count; i++) {
      const a = i * golden;
      const frac = (i + 0.5) / count;
      const r = radius * Math.sqrt(frac);
      const center = local([r * Math.cos(a), r * Math.sin(a), depth + 0.072 * (1 - r / radius)]);
      const size = (0.018 + 0.010 * rr()) * s;
      const col = [mix(colors[0], colors[1], frac * 0.35), mix(colors[0], colors[1], 0.55 + frac * 0.45)];
      mesh.gem(center, [size, size, size * 0.9], col, delay + frac * 0.38, p, 2);
    }
  };

  const stamens = (n, r, h, shade, filColor = blade, thick = 0.0085) => {
    for (let i = 0; i < n; i++) {
      const angle = i * TAU / n + phase;
      const from = local([0.03 * Math.cos(angle), 0.03 * Math.sin(angle), 0.075]);
      const to = local([r * Math.cos(angle), r * Math.sin(angle), h * (0.86 + rr() * 0.24)]);
      stem(mesh, from, to, (i % 2 ? 1 : -1) * 0.055 * s, delay + 0.32 + (i / n) * 0.18, thick * s, 9, 5, filColor);
      mesh.gem(to, [0.036 * s, 0.048 * s, 0.030 * s], shade, delay + 0.85, from, 2);
    }
  };

  switch (ch.type) {
    case 'rose': {
      const layers = 6;
      for (let l = 0; l < layers; l++) {
        const t = l / (layers - 1);
        const n = Math.round(lerp(8, 3, t));
        const outer = lerp(1.04, 0.18, Math.pow(t, 0.90));
        const root = lerp(0.15, 0.022, t);
        const height = lerp(-0.22, 0.40, t);
        const depth = lerp(0.50, 0.24, t);
        const res = s > 0.75 ? [17, 10] : [13, 8];
        for (let j = 0; j < n; j++) {
          const a = phase + j * TAU / n + l * 1.16 + (rr() - 0.5) * 0.13;
          shell(
            mesh, p, s, rx, ry, a,
            outer * (0.88 + rr() * 0.20), root,
            height + (rr() - 0.5) * 0.12,
            PI / n * (1.24 + rr() * 0.22),
            depth * (0.90 + rr() * 0.18),
            0.026, pal, delay + l * 0.22 + (j / n) * 0.16,
            ch.seed + index * 1371 + l * 811 + j * 91, res
          );
        }
      }
      if (s > 0.55) {
        for (let j = 0; j < 5; j++) {
          petal(mesh, local([0, 0, -0.13]), s, rx, ry, {
            angle: phase + j * TAU / 5, len: 0.45, width: 0.10, cup: -0.37, shape: 'point', res: [8, 4]
          }, blade, Math.max(0.15, delay - 0.20), ch.seed + index * 53 + j);
        }
      }
      break;
    }

    case 'spider_lily': {
      /* 12 long recurved undulating scarlet spider-lily petals + 14 dramatic arching scarlet filaments with white anthers! */
      const crimsonFil = [[0.52, 0.02, 0.06], [0.98, 0.14, 0.24], [1.0, 0.65, 0.72]];
      ring(6, { len: 0.96, radial: 0.04, width: 0.13, shape: 'spider', ruffle: 0.05, closedCurl: 1.25, res: [16, 6] }, 0.05, 0, 0.25);
      ring(6, { len: 0.82, radial: 0.03, width: 0.11, shape: 'spider', ruffle: 0.055, height: 0.06, closedCurl: 1.30, res: [14, 6] }, 0.22, PI / 6, 0.25);
      stamens(12, 0.88, 0.68, [[0.92, 0.86, 0.74], [1.0, 0.98, 0.92]], crimsonFil, 0.0075);
      sphere(mesh, local([0, 0, 0.04]), [0.09 * s, 0.09 * s, 0.07 * s], [[0.45, 0.04, 0.06], [0.98, 0.24, 0.30]], delay, p, 2, [7, 6]);
      break;
    }

    case 'moonflower': {
      /* Lush fivefold pearlescent Moonflower chalice with fine luminous ridges */
      ring(5, { len: 1.08, radial: 0.04, width: 0.56, shape: 'moon', ruffle: 0.035, closedCurl: 1.15, res: [20, 12] }, 0.05, 0, 0.24);
      ring(5, { len: 0.76, radial: 0.03, width: 0.42, shape: 'moon', height: 0.10, ruffle: 0.03, closedCurl: 1.25, res: [16, 10] }, 0.26, PI / 5, 0.24);
      stamens(6, 0.22, 0.42, [[0.65, 0.78, 0.92], [1.0, 0.98, 0.88]], nightBlade, 0.0085);
      sphere(mesh, local([0, 0, 0.16]), [0.11 * s, 0.11 * s, 0.08 * s], [[0.46, 0.64, 0.76], [0.98, 0.99, 0.94]], delay + 0.32, p, 2, [8, 7]);
      break;
    }

    case 'sakura':
      ring(5, { len: 1.0, width: 0.45, cup: 0.08, height: 0, ruffle: 0.036, shape: 'sakura', closedCurl: 0.92, res: [15, 9] }, 0.08, 0, 0.22);
      disk(0.16, 22, [[0.67, 0.12, 0.30], [1.0, 0.99, 0.66]], 0.14);
      stamens(6, 0.22, 0.15, [[0.52, 0.08, 0.18], [1.0, 0.92, 0.58]]);
      break;

    case 'lotus_koi':
      ring(10, { len: 1.02, radial: 0.06, width: 0.24, cup: 0.06, height: -0.12, shape: 'point', ruffle: 0.025, closedCurl: 1.05, res: [16, 9] }, 0, 0, 0.32);
      ring(9, { len: 0.78, radial: 0.05, width: 0.26, cup: 0.40, height: 0.0, shape: 'point', closedCurl: 1.15, res: [15, 9] }, 0.28, 0.38, 0.32);
      ring(7, { len: 0.55, radial: 0.035, width: 0.21, cup: 0.70, height: 0.09, shape: 'point', closedCurl: 1.25, res: [14, 8] }, 0.54, 0.63, 0.28);
      sphere(mesh, local([0, 0, 0.24]), [0.19 * s, 0.19 * s, 0.115 * s], [[0.30, 0.44, 0.08], [0.94, 0.86, 0.30]], delay + 0.65, p, 2, [9, 9]);
      disk(0.14, 28, [[0.39, 0.24, 0.07], [1.0, 0.96, 0.40]], 0.34);
      break;
  }
}

function lavender(mesh, ch) {
  const random = rng(ch.seed);
  for (let k = 0; k < 31; k++) {
    const rank = k % 10, layer = Math.floor(k / 10);
    const x = (rank - 4.5) * 0.29 + (0.5 - random()) * 0.22;
    const y = 1.04 + 0.92 * Math.sin(((rank + 1) / 11) * PI) + random() * 0.24 - layer * 0.34;
    const z = (layer - 1) * 0.34 + (random() - 0.5) * 0.24;
    const base = [(rank - 4.5) * 0.055, -2.48, (layer - 1) * 0.11];
    const tip = [x, y, z];
    const line = stem(mesh, base, tip, -0.16 + 0.32 * random(), 0.05 + k * 0.022, 0.016, 12, 6);
    if (k % 2 === 0) {
      leaf(mesh, line(0.30), k % 4 ? 2.55 : 0.61, 0.50, 0.065, 0.08, 0.45 + k * 0.025);
    }
    for (let i = 0; i < 12; i++) {
      const u = 0.58 + i * 0.036;
      const center = line(u);
      const radius = (0.092 - 0.044 * (i / 12)) * (0.84 + random() * 0.30);
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4 + i * 1.14 + k * 0.82;
        const p = [center[0] + Math.cos(a) * radius, center[1] + 0.052 * Math.sin(a * 0.7), center[2] + Math.sin(a) * radius];
        const colors = [mix(ch.palette[0], ch.palette[1], random() * 0.42), mix(ch.palette[1], ch.palette[2], 0.44 + random() * 0.56)];
        const angCloud = random() * TAU;
        const reach = 1.35 + random() * 1.55;
        const cloudPos = [
          clamp(Math.cos(angCloud) * reach, -2.95, 2.95),
          clamp(p[1] + (random() - 0.35) * 1.45, -1.6, 2.85),
          clamp(Math.sin(angCloud) * reach * 0.85, -2.4, 2.4)
        ];
        const flDelay = 0.15 + (i / 12) * 1.15 + (k / 31) * 0.75;
        mesh.gem(p, [0.045, 0.090, 0.045], colors, flDelay, cloudPos, 2);
        if ((i + j) % 2 === 0) {
          const lobe = [p[0] + Math.cos(a) * 0.026, p[1] + 0.026, p[2] + Math.sin(a) * 0.026];
          mesh.gem(lobe, [0.032, 0.049, 0.032], colors, flDelay + 0.16, cloudPos, 2);
        }
      }
    }
  }
}

/* ==================== 7. MASTER BUILD DISPATCHER ==================== */
function build(ch) {
  const mesh = new Mesh(), r = rng(ch.seed);

  if (ch.type === 'koi') {
    /* Two high-density sculpted 3D Koi (Gold & Calico Silver) orbiting in Yin-Yang! */
    buildKoi3D(mesh, 2.05, 0.30, 0.36, 0.96, 0.25, 0.0, 'gold', 0.05);
    buildKoi3D(mesh, 2.05, 0.30, 0.36, 0.96, 0.25 + PI, 0.0, 'silver', 0.25);
    return mesh.array();
  }

  if (ch.type === 'jellyfish') {
    buildJellyfish(mesh, ch);
    return mesh.array();
  }

  if (ch.type === 'phoenix') {
    buildPhoenix(mesh, ch);
    return mesh.array();
  }

  if (ch.type === 'butterfly') {
    buildButterfly(mesh);
    return mesh.array();
  }

  if (ch.type === 'lavender') {
    lavender(mesh, ch);
    wrap(mesh, ch);
    return mesh.array();
  }

  /* Botanical Chapters (Rose, Spider Lily, Moonflower, Sakura, Lotus & 5-Koi Sanctuary) */
  const leafPal = ch.type === 'moonflower' ? nightBlade : blade;
  const stemBaseDelay = 0.06;

  ch.heads.forEach((head, i) => {
    const [x, y, z] = head;
    const base = [(i - (ch.heads.length - 1) / 2) * 0.14, ch.type === 'spider_lily' ? -1.92 : -2.50, (i % 2) * 0.12 - 0.06];
    const tip = [x, y - 0.05, z - 0.032];
    const sDelay = stemBaseDelay + i * (ch.type === 'sakura' ? 0.055 : 0.12);
    const path = stem(mesh, base, tip, (i % 2 ? -1 : 1) * (0.20 + 0.30 * r()), sDelay, ch.type === 'sakura' ? 0.028 : 0.032, 16, 7, leafPal);

    const leafCount = ch.type === 'spider_lily' ? 1 : ch.type === 'sakura' ? 1 : ch.type === 'moonflower' ? 4 : 3;
    for (let j = 0; j < leafCount; j++) {
      const t = 0.22 + 0.18 * j + (r() - 0.5) * 0.05;
      const start = path(t), left = (i + j) % 2 === 0;
      leaf(
        mesh, start,
        left ? 2.58 - r() * 0.48 : 0.52 + r() * 0.36,
        (ch.type === 'moonflower' ? 0.78 : 0.60) + r() * 0.42,
        (ch.type === 'moonflower' ? 0.24 : 0.135) + r() * 0.06,
        0.07 + 0.06 * r(),
        sDelay + 0.40 + j * 0.14,
        0.10 * (left ? -1 : 1),
        leafPal
      );
    }
    flower(mesh, ch, head, i);
  });

  if (ch.wrapStyle && ch.wrapStyle !== 'none') wrap(mesh, ch);

  if (ch.type === 'lotus_koi') {
    /* Broad sculpted floating lily pads + 5 sculpted 3D miniature golden koi orbiting around! */
    leaf(mesh, [-0.18, -1.68, 0.06], 2.94, 1.72, 0.52, 0.18, 0.18, 0.06);
    leaf(mesh, [0.18, -1.64, -0.06], 0.18, 1.52, 0.48, 0.15, 0.34, 0.06);
    leaf(mesh, [0.02, -1.78, 0.28], 1.57, 0.72, 0.36, 0.08, 0.46, 0.12);
    for (let k = 0; k < 5; k++) {
      buildKoi3D(mesh, 0.88, 0.13, 0.15, 1.48, (k / 5) * TAU, -1.32, 'gold', 0.95 + k * 0.18);
    }
  }

  return mesh.array();
}

globalThis.BotanicalGeometry = { build, clamp, lerp, rng, TAU };
})();
