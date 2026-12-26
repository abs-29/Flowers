/* Herbarium of Light — High-Craft Procedural 3D Botanical Geometry Engine.
   Zero external models, textures, or dependencies. Optimized for locked 60/120 FPS WebGL. */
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
const blade = [[0.032, 0.115, 0.088], [0.135, 0.34, 0.21], [0.48, 0.70, 0.36]];

/* 16 floats per vertex:
   aPos(3), aClosed(3), aNormal(3), aColor(3), aUv(2), delay(1), kind(1)
   kind: 0=petal, 1=stem/leaf, 2=seed/floret/stamen, 3=wrap paper, 4=satin ribbon */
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
  /* Ultra-efficient 8-triangle octahedron floret/seed (saves ~75% triangles vs 4x4 spheres) */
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

function stem(mesh, base, tip, bend, delay = 0, r = 0.032, resU = 14, resV = 7) {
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
  mesh.patch(resU, resV, form, (u, v) => mix(blade[0], blade[1], 0.30 + 0.55 * Math.sin(v * TAU + 0.8) ** 2), () => base, delay, 1, [2.4, 0.5]);
  return center;
}

function leaf(mesh, start, angle, length, width, bend, delay, depth = 0.05) {
  const heading = [Math.cos(angle), Math.sin(angle), depth];
  const side = norm([-heading[1], heading[0], 0.1]);
  const form = (u, v) => {
    const s = (v - 0.5) * 2;
    const env = Math.pow(Math.sin(PI * u), 0.86);
    const serrate = 1 - 0.04 * Math.cos(u * PI * 24);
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
  const tint = (u, v) => {
    const vein = Math.exp(-Math.abs(v - 0.5) * 22) + 0.14 * Math.cos(34 * u + Math.abs(v - 0.5) * 12);
    return mix(blade[0], blade[2], clamp(0.28 + 0.44 * Math.sin(PI * u) + vein * 0.26));
  };
  mesh.patch(15, 8, form, tint, () => start, delay, 1, [1, 1]);
}

function petal(mesh, base, s, rx, ry, opt, pal, delay, seed) {
  const rand = rng(seed), phase = rand() * TAU;
  const offset = opt.angle, radial = opt.radial ?? 0.03, len = opt.len, width = opt.width;
  const cup = opt.cup ?? 0.16, height = opt.height ?? 0, ruffle = opt.ruffle ?? 0.025;
  const shape = opt.shape ?? 'round', twist = opt.twist ?? 0;
  const bias = (randBias(seed) - 0.5) * 0.16;

  const local = (u, v, op) => {
    const k = (v - 0.5) * 2;
    const env = Math.pow(Math.sin(PI * u * (shape === 'round' ? 0.88 : 1)), shape === 'narrow' ? 0.78 : 0.56);
    const taper = shape === 'point' ? 1 - 0.34 * u : shape === 'narrow' ? 1 - 0.22 * u : 1;
    let r = radial + len * (u * (0.22 + 0.78 * op));
    let y = width * env * k * taper * (0.28 + 0.72 * op);
    if (shape === 'round') r -= len * 0.16 * k * k * Math.pow(u, 3) * op;
    if (shape === 'sakura') r -= len * 0.145 * Math.exp(-k * k * 30) * Math.pow(u, 8.5) * op;
    if (shape === 'lily') r -= len * 0.095 * k * k * Math.pow(u, 3);
    if (shape === 'orchid') r += len * 0.075 * Math.cos(k * PI) * Math.sin(PI * u);
    r += len * ruffle * Math.sin(6.3 * k + phase + u * 7) * Math.pow(u, 2.7) * op;
    const z = height + len * ((1 - op) * (0.50 + 0.56 * u) * u + op * (cup * u * u + (shape === 'lily' ? 0.28 : 0.13) * Math.sin(u * PI) + 0.14 * k * k * env)) + 0.024 * k * Math.sin(PI * u + phase);
    const ang = offset + twist * u + 0.014 * Math.sin(u * PI + phase);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    return [r * ca - y * sa, r * sa + y * ca, z];
  };
  const place = (u, v, op) => add(base, mul(rotate(local(u, v, op), rx, ry), s));
  const tone = (u, v) => {
    const edge = Math.pow(Math.abs(v - 0.5) * 2, 4.5);
    const stripes = 0.055 * Math.sin((v - 0.5) * 42 + u * 4 + phase) * Math.sin(PI * u);
    let t = clamp(0.18 + u * 0.64 + edge * 0.12 + stripes + bias);
    if (shape === 'lily') t = clamp(t + 0.22 * Math.exp(-(((v - 0.5) * 7.5) ** 2)) - 0.12 * Math.cos(u * 20 + v * 24) ** 8);
    if (shape === 'orchid') t = clamp(0.32 + u * 0.46 + edge * 0.18 + 0.06 * Math.cos(v * 40 + u * 7));
    if (shape === 'sakura') t = clamp(0.12 + u * 0.72 + edge * 0.10 + bias * 0.7);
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
    const rClosed = root + outer * 0.14 * u;
    const closed = [rClosed * ca, rClosed * sa, height + depth * 0.62 + outer * 0.64 * u];
    return add(base, mul(rotate(mix(closed, open, op), rx, ry), s));
  };
  const tone = (u, v) => {
    const k = v * 2 - 1, edge = Math.pow(Math.abs(k), 6.5);
    const striation = Math.sin(v * 95 + u * 3 + phase) * 0.028;
    const t = clamp(0.07 + 0.74 * Math.pow(u, 0.76) + 0.11 * edge + 0.085 * Math.sin(PI * u) + striation + bias);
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

function flower(mesh, ch, head, index) {
  const [x, y, z, s, rx0, ry] = head;
  const p = [x, y, z];
  const rx = rx0 + (ch.type === 'tulip' ? -1.04 : ch.type === 'lotus' ? -0.39 : 0);
  const pal = head[6] || ch.palette;
  const delay = 0.55 + index * 0.12;
  const rr = rng(ch.seed + index * 125), phase = rr() * TAU;

  const addPet = (opts, i, lag = 0) =>
    petal(mesh, p, s, rx, ry, opts, pal, delay + lag, ch.seed + index * 231 + i * 911);

  const ring = (n, params, lag = 0, turn = 0) => {
    for (let i = 0; i < n; i++) {
      addPet(
        {
          ...params,
          angle: phase + i * TAU / n + turn + (rr() - 0.5) * 0.085,
          len: params.len * (0.94 + rr() * 0.12),
          width: params.width * (0.92 + rr() * 0.15)
        },
        i + Math.round(params.len * 399) + n * 7,
        lag + (i / n) * 0.12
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
      const size = (0.017 + 0.010 * rr()) * s * (ch.type === 'sunflower' ? 1.22 : 0.94);
      const col = [mix(colors[0], colors[1], frac * 0.35), mix(colors[0], colors[1], 0.55 + frac * 0.45)];
      mesh.gem(center, [size, size, size * 0.9], col, delay + 0.25 + frac * 0.45, p, 2);
    }
  };

  const stamens = (n, r, h, shade) => {
    for (let i = 0; i < n; i++) {
      const angle = i * TAU / n + phase;
      const from = local([0.03 * Math.cos(angle), 0.03 * Math.sin(angle), 0.075]);
      const to = local([r * Math.cos(angle), r * Math.sin(angle), h * (0.86 + rr() * 0.24)]);
      stem(mesh, from, to, 0.012, delay + 0.30, 0.0085 * s, 7, 5);
      mesh.gem(to, [0.034 * s, 0.048 * s, 0.028 * s], shade, delay + 0.70, from, 2);
    }
  };

  switch (ch.type) {
    case 'rose':
    case 'peony': {
      const peony = ch.type === 'peony', layers = peony ? 7 : 6;
      for (let l = 0; l < layers; l++) {
        const t = l / (layers - 1);
        const n = Math.round(lerp(peony ? 10 : 8, peony ? 5 : 3, t));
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
            peony ? 0.052 : 0.026,
            pal, delay + l * 0.27 + (j / n) * 0.18,
            ch.seed + index * 1371 + l * 811 + j * 91, res
          );
        }
      }
      if (s > 0.55) {
        for (let j = 0; j < 5; j++) {
          petal(mesh, local([0, 0, -0.13]), s, rx, ry, {
            angle: phase + j * TAU / 5, len: 0.45, width: 0.10, cup: -0.37, shape: 'point', res: [8, 4]
          }, blade, Math.max(0.12, delay - 0.2), ch.seed + index * 53 + j);
        }
      }
      break;
    }
    case 'lily':
      ring(3, { len: 1.08, width: 0.24, cup: -0.14, height: 0, ruffle: 0.06, shape: 'lily', twist: 0.06, res: [20, 11] }, 0.04);
      ring(3, { len: 1.19, width: 0.35, cup: -0.02, height: 0.018, ruffle: 0.055, shape: 'lily', twist: -0.08, res: [20, 11] }, 0.12, PI / 3);
      stamens(6, 0.28, 0.50, [[0.38, 0.08, 0.02], [1.0, 0.78, 0.24]]);
      sphere(mesh, local([0, 0, 0.44]), [0.034 * s, 0.034 * s, 0.052 * s], [[0.35, 0.48, 0.07], [0.90, 0.98, 0.64]], delay + 0.55, p, 2, [6, 5]);
      break;
    case 'sunflower':
      ring(26, { len: 0.70, radial: 0.31, width: 0.108, cup: -0.07, height: -0.09, shape: 'narrow', ruffle: 0.016, res: [10, 4] }, 0.04);
      ring(22, { len: 0.56, radial: 0.29, width: 0.118, cup: 0.06, height: -0.06, shape: 'point', res: [9, 4] }, 0.16, 0.086);
      sphere(mesh, local([0, 0, -0.005]), [0.35 * s, 0.35 * s, 0.15 * s], [[0.075, 0.030, 0.010], [0.36, 0.20, 0.035]], delay + 0.06, p, 2, [10, 10]);
      disk(0.34, 175, [[0.11, 0.048, 0.012], [0.80, 0.50, 0.085]], 0.108);
      break;
    case 'daisy':
      ring(24, { len: 0.78, radial: 0.20, width: 0.086, cup: -0.08, height: -0.015, shape: 'narrow', ruffle: 0.014, res: [10, 5] }, 0);
      ring(18, { len: 0.58, radial: 0.18, width: 0.084, cup: 0.10, height: -0.005, shape: 'narrow', res: [9, 4] }, 0.12, 0.074);
      sphere(mesh, local([0, 0, 0.025]), [0.24 * s, 0.24 * s, 0.11 * s], [[0.34, 0.09, 0.018], [0.96, 0.64, 0.055]], delay, p, 2, [9, 9]);
      disk(0.24, 96, [[0.62, 0.19, 0.018], [1.0, 0.84, 0.22]], 0.105);
      break;
    case 'sakura':
      ring(5, { len: 1.0, width: 0.45, cup: 0.08, height: 0, ruffle: 0.036, shape: 'sakura', res: [15, 9] }, 0.10);
      disk(0.16, 22, [[0.67, 0.12, 0.30], [1.0, 0.99, 0.66]], 0.14);
      stamens(6, 0.22, 0.15, [[0.52, 0.08, 0.18], [1.0, 0.92, 0.58]]);
      break;
    case 'tulip':
      ring(3, { len: 0.72, width: 0.44, radial: 0.045, cup: 1.24, height: -0.02, ruffle: 0.026, shape: 'round', res: [18, 11] }, 0.04);
      ring(3, { len: 0.58, width: 0.41, radial: 0.025, cup: 1.60, height: 0.088, ruffle: 0.036, shape: 'round', res: [18, 11] }, 0.18, PI / 3);
      stamens(5, 0.095, 0.48, [[0.34, 0.14, 0.08], [1.0, 0.84, 0.35]]);
      break;
    case 'orchid':
      [PI * 0.5, PI * 1.18, PI * 1.82].forEach((a, i) => addPet({ angle: a, len: 1.02, width: 0.23, cup: 0.10, height: -0.08, ruffle: 0.03, shape: 'point', res: [16, 9] }, i, 0));
      [PI * 0.07, PI * 0.93].forEach((a, i) => addPet({ angle: a, len: 0.92, width: 0.52, cup: 0.16, height: 0.03, ruffle: 0.088, shape: 'orchid', res: [18, 11] }, i + 5, 0.14));
      addPet({ angle: PI * 1.5, len: 0.53, width: 0.32, cup: 0.42, height: 0.16, ruffle: 0.16, shape: 'orchid', res: [14, 9] }, 11, 0.36);
      sphere(mesh, local([0, -0.02, 0.25]), [0.145 * s, 0.12 * s, 0.13 * s], [[0.76, 0.18, 0.40], [1.0, 0.94, 0.54]], delay + 0.48, p, 2, [8, 8]);
      break;
    case 'lotus':
      ring(10, { len: 1.02, radial: 0.06, width: 0.24, cup: 0.06, height: -0.12, shape: 'point', ruffle: 0.025, res: [16, 9] }, 0);
      ring(9, { len: 0.78, radial: 0.05, width: 0.26, cup: 0.40, height: 0.0, shape: 'point', res: [15, 9] }, 0.16, 0.38);
      ring(7, { len: 0.55, radial: 0.035, width: 0.21, cup: 0.70, height: 0.09, shape: 'point', res: [14, 8] }, 0.32, 0.63);
      sphere(mesh, local([0, 0, 0.24]), [0.19 * s, 0.19 * s, 0.115 * s], [[0.30, 0.44, 0.08], [0.94, 0.86, 0.30]], delay + 0.42, p, 2, [9, 9]);
      disk(0.14, 28, [[0.39, 0.24, 0.07], [1.0, 0.96, 0.40]], 0.34);
      break;
  }
}

/* Lavender with 3D Spiral Vortex Assembly cloud positions in aClosed */
function lavender(mesh, ch) {
  const random = rng(ch.seed);
  for (let k = 0; k < 31; k++) {
    const rank = k % 10, layer = Math.floor(k / 10);
    const x = (rank - 4.5) * 0.29 + (0.5 - random()) * 0.22;
    const y = 1.04 + 0.92 * Math.sin(((rank + 1) / 11) * PI) + random() * 0.24 - layer * 0.34;
    const z = (layer - 1) * 0.34 + (random() - 0.5) * 0.24;
    const base = [(rank - 4.5) * 0.055, -2.48, (layer - 1) * 0.11];
    const tip = [x, y, z];
    const line = stem(mesh, base, tip, -0.16 + 0.32 * random(), k * 0.020, 0.016, 12, 6);
    if (k % 2 === 0) {
      leaf(mesh, line(0.30), k % 4 ? 2.55 : 0.61, 0.50, 0.065, 0.08, 0.18 + k * 0.03);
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
        const reach = 1.05 + random() * 1.45;
        const cloudPos = [
          clamp(Math.cos(angCloud) * reach, -2.85, 2.85),
          clamp(p[1] + (random() - 0.35) * 1.25, -1.8, 2.75),
          clamp(Math.sin(angCloud) * reach * 0.85, -2.4, 2.4)
        ];
        const flDelay = 0.42 + (k / 31) * 0.95 + (i / 12) * 0.55;
        mesh.gem(p, [0.044, 0.088, 0.044], colors, flDelay, cloudPos, 2);
        if ((i + j) % 2 === 0) {
          const lobe = [p[0] + Math.cos(a) * 0.026, p[1] + 0.026, p[2] + Math.sin(a) * 0.026];
          mesh.gem(lobe, [0.031, 0.048, 0.031], colors, flDelay + 0.14, cloudPos, 2);
        }
      }
    }
  }
}

/* Tailored wrapping paper & satin silk bow styles matching each bouquet aesthetic */
function wrap(mesh, ch) {
  const style = ch.wrapStyle || 'kraft';
  if (style === 'none') return;
  const base = [0, -1.78, 0.06];
  const paperMap = {
    crimson: [[0.20, 0.13, 0.12], [0.64, 0.46, 0.36]],
    kraft: [[0.26, 0.18, 0.10], [0.76, 0.58, 0.36]],
    moonlit: [[0.22, 0.21, 0.30], [0.66, 0.62, 0.78]],
    lavender: [[0.16, 0.15, 0.28], [0.54, 0.48, 0.76]],
    blush: [[0.34, 0.24, 0.24], [0.88, 0.74, 0.72]],
    champagne: [[0.18, 0.19, 0.15], [0.46, 0.48, 0.36]],
    slate: [[0.14, 0.16, 0.22], [0.44, 0.46, 0.58]]
  };
  const ribbonMap = {
    crimson: [[0.34, 0.02, 0.05], [0.94, 0.18, 0.34]],
    kraft: [[0.38, 0.22, 0.06], [0.92, 0.66, 0.24]],
    moonlit: [[0.22, 0.12, 0.46], [0.68, 0.48, 0.96]],
    lavender: [[0.18, 0.10, 0.42], [0.64, 0.46, 0.94]],
    blush: [[0.48, 0.14, 0.24], [0.98, 0.62, 0.72]],
    champagne: [[0.46, 0.30, 0.12], [0.96, 0.76, 0.42]],
    slate: [[0.20, 0.16, 0.34], [0.66, 0.54, 0.86]]
  };
  const paper = paperMap[style] || paperMap.kraft;
  const ribbon = ribbonMap[style] || ribbonMap.kraft;

  if (style !== 'champagne') {
    for (let j = 0; j < 4; j++) {
      const side = j % 2 ? 1 : -1, back = j < 2, variant = ((ch.seed % 7) - 3) * 0.065;
      const f = (u, v) => {
        const k = v * 2 - 1;
        const flare = 0.18 + u * (back ? 1.18 + variant : 0.66 - variant);
        const pleat = (Math.sin(v * PI * 4 + j * 0.45) * 0.072 + Math.sin(v * PI * 14 + j) * 0.016) * u;
        const y = base[1] + (back ? 1.34 + variant : 0.84 - variant) * u - 0.38 * Math.pow(Math.abs(k), 2) * u + 0.14 * k * u * side;
        return [side * (0.10 + u * (back ? 0.54 : 0.30)) + k * flare * 0.68, y + pleat, (back ? -0.36 : 0.32) + 0.16 * u * Math.cos(k * PI) + pleat];
      };
      mesh.patch(15, 20, f, (u, v) => mix(paper[0], paper[1], 0.28 + 0.54 * u + 0.15 * Math.sin(v * PI * 4 + j)), () => base, 0.20 + j * 0.08, 3, [1, 1]);
    }
  }

  const knot = [0, -1.74, style === 'champagne' ? 0.26 : 0.54];
  const band = (f, width, lag) => {
    mesh.patch(22, 7, (u, v) => {
      const q = f(u), a = f(Math.max(0, u - 0.01)), b = f(Math.min(1, u + 0.01));
      const d = norm(sub(b, a));
      const side = norm([-d[1], d[0], 0.38 * Math.sin(u * PI * 2)]);
      return add(q, add(mul(side, (v - 0.5) * width), [0, 0, 0.036 * Math.sin(v * PI)]));
    }, (u, v) => mix(ribbon[0], ribbon[1], 0.38 + 0.58 * Math.sin(v * PI) ** 2), () => knot, lag, 4, [1, 1]);
  };
  const bowScale = style === 'champagne' || style === 'moonlit' ? 1.24 : 1.04;
  for (const side of [-1, 1]) {
    band(u => [
      side * (0.45 + (ch.seed % 5) * 0.03) * bowScale * Math.sin(PI * u),
      knot[1] + 0.34 * bowScale * Math.sin(PI * u) + 0.12 * Math.sin(TAU * u + side * 0.2),
      knot[2] + 0.12 * Math.sin(PI * u)
    ], 0.21 * bowScale, 0.78);
    band(u => [
      side * (0.16 * u + 0.38 * u * u + 0.10 * Math.sin(u * TAU)) * bowScale,
      knot[1] - 0.72 * bowScale * u,
      knot[2] + 0.05 + 0.11 * Math.sin(u * PI * 2)
    ], 0.145 * bowScale, 0.90);
  }
  sphere(mesh, knot, [0.14 * bowScale, 0.11 * bowScale, 0.085 * bowScale], ribbon, 0.84, knot, 4, [9, 8]);
}

function build(ch) {
  const mesh = new Mesh(), r = rng(ch.seed);
  if (ch.type === 'lavender') {
    lavender(mesh, ch);
    wrap(mesh, ch);
    return mesh.array();
  }
  ch.heads.forEach((head, i) => {
    const [x, y, z] = head;
    const base = [(i - (ch.heads.length - 1) / 2) * 0.13, -2.54, (i % 2) * 0.12 - 0.06];
    const tip = [x, y - 0.05, z - 0.032];
    const path = stem(mesh, base, tip, (i % 2 ? -1 : 1) * (0.18 + 0.28 * r()), i * 0.035, ch.type === 'sakura' ? 0.028 : 0.031);
    const count = ch.type === 'sakura' ? 1 : ch.type === 'tulip' ? 2 : ch.type === 'daisy' ? 2 : 3;
    for (let j = 0; j < count; j++) {
      const t = 0.24 + 0.16 * j + (r() - 0.5) * 0.055;
      const start = path(t), left = (i + j) % 2 === 0;
      leaf(
        mesh, start,
        left ? 2.58 - r() * 0.48 : 0.52 + r() * 0.36,
        0.58 + r() * 0.44,
        (ch.type === 'tulip' ? 0.19 : 0.13) + r() * 0.055,
        0.06 + 0.06 * r(),
        0.24 + 0.05 * i + j * 0.06,
        0.10 * (left ? -1 : 1)
      );
    }
    flower(mesh, ch, head, i);
  });

  if (ch.wrapStyle && ch.wrapStyle !== 'none') wrap(mesh, ch);

  if (ch.type === 'lotus') {
    leaf(mesh, [-0.18, -1.78, 0.06], 2.94, 1.76, 0.50, 0.19, 0.28, 0.06);
    leaf(mesh, [0.18, -1.74, -0.06], 0.18, 1.54, 0.46, 0.15, 0.42, 0.06);
    leaf(mesh, [0.02, -1.86, 0.28], 1.57, 0.72, 0.34, 0.08, 0.52, 0.12);
  }
  return mesh.array();
}

globalThis.BotanicalGeometry = { build, clamp, lerp, rng, TAU };
})();
