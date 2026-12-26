/* Midnight Atlas — 10 Crisp, High-Contrast Procedural ASCII & Luminous Scenes.
   Inspired by pythonwsuny / Midnight Garden aesthetic on pure obsidian dark canvas. */
(() => {
'use strict';

const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const rng = seed => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
const mixRGB = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
];
const ramp3 = (c0, c1, c2, t) => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? mixRGB(c0, c1, t * 2) : mixRGB(c1, c2, (t - 0.5) * 2);
};
const GOLDEN = PI * (3 - Math.sqrt(5));

/* Reusable Koi Fish Emitter (used in Chapter III Yin-Yang & Chapter X Mandala!) */
function emitKoi(ctx3d, cx, cy, heading, fishLen, fishWid, swimPhase, reveal, style, isMirror = false) {
  const segs = 26;
  const cols = 7;
  const dirC = Math.cos(heading), dirS = Math.sin(heading);
  const perpX = -dirS, perpY = dirC;

  for (let i = 0; i <= segs; i++) {
    const s = i / segs; /* 0 = nose, 1 = tail tip */
    if (s > reveal * 1.15) continue;
    const appear = clamp((reveal * 1.15 - s) * 4.0, 0, 1);

    /* Authentic koi silhouette: rounded head, plump shoulder at s=0.22, sleek taper, flaring forked tail */
    let halfW;
    if (s < 0.78) {
      const u = s / 0.78;
      halfW = fishWid * Math.pow(Math.sin(Math.pow(u, 0.58) * PI), 0.78);
    } else {
      const tu = (s - 0.78) / 0.22;
      halfW = fishWid * (0.14 + 0.92 * Math.pow(tu, 0.85));
    }

    const wave = Math.sin(s * 6.8 - swimPhase) * (0.04 + 0.42 * s * s) * fishWid * 1.45;
    const along = (0.42 - s) * fishLen;
    const bx = cx + dirC * along + perpX * wave;
    const by = cy + dirS * along + perpY * wave;

    const cSteps = s > 0.78 ? 6 : cols;
    for (let j = 0; j < cSteps; j++) {
      const v = cSteps === 1 ? 0 : (j / (cSteps - 1)) * 2 - 1;
      /* Tail fork cutout */
      if (s > 0.85 && Math.abs(v) < (s - 0.85) * 4.2) continue;

      const x = bx + perpX * (v * halfW);
      const y = by + perpY * (v * halfW);
      const z = (1 - Math.abs(v)) * 0.14 * (1 - s * 0.6);

      /* Dorsal spine highlight + translucent edge fins */
      const ridge = 1 - Math.abs(v);
      let lum = clamp(0.28 + ridge * 0.58 + (1 - s) * 0.22 - (s > 0.78 ? 0.20 : 0), 0.12, 1.0);
      let col;
      if (style === 'gold') {
        col = ramp3([95, 34, 6], [238, 128, 28], [255, 224, 132], lum);
      } else {
        /* Silver-pearl Shiro Utsuri koi with subtle ink mottling */
        const patch = Math.sin(s * 17.0 + v * 4.2) * Math.cos(s * 9.5 - v * 2.8);
        const ink = patch > 0.46 && s > 0.12 && s < 0.70 ? 0.36 : 1.0;
        col = ramp3([42, 48, 62], [170, 186, 208], [244, 248, 255], lum * ink);
      }
      if (s > 0.78) {
        /* Translucent veil tail */
        col = mixRGB(col, style === 'gold' ? [255, 184, 88] : [200, 220, 245], 0.35);
      }
      const ch = s > 0.78 ? '~' : (ridge > 0.78 ? '#' : ridge > 0.45 ? '*' : ':');
      ctx3d.point(x, y, z, col, lum * appear, s > 0.78 ? 0.78 : 1.0, ch);
    }

    /* Sweeping translucent pectoral fins at shoulder (s ~ 0.24) */
    if (i === 6 || i === 7) {
      const fIdx = i - 6;
      for (const side of [-1, 1]) {
        for (let f = 1; f <= 5; f++) {
          const fu = f / 5;
          const finAng = heading + side * (1.25 + fu * 0.52 + 0.16 * Math.sin(swimPhase - 0.8));
          const fx = bx + Math.cos(finAng) * (fishWid * (0.75 + fu * 1.55)) - dirC * (fIdx * 0.045 * fishLen);
          const fy = by + Math.sin(finAng) * (fishWid * (0.75 + fu * 1.55)) - dirS * (fIdx * 0.045 * fishLen);
          const flum = (0.72 - fu * 0.42) * appear;
          const fcol = style === 'gold' ? [255, 198, 108] : [208, 224, 248];
          ctx3d.point(fx, fy, -0.02, fcol, flum, 0.78, fu > 0.65 ? '.' : '-');
        }
      }
    }
  }
}

/* ==================== THE 10 SCENES ==================== */
const SCENES = {
  /* -------------------------------------------------------------------------
     1. ETERNAL ROSE — Single crisp luminous ASCII rose (video_1.mp4 @ 01:23)
     ------------------------------------------------------------------------- */
  rose: {
    init(seed) {
      const r = rng(seed);
      const stars = Array.from({ length: 55 }, () => ({
        x: (r() - 0.5) * 3.4, y: (r() - 0.5) * 3.2, p: r() * TAU, b: 0.25 + r() * 0.75
      }));
      const embers = Array.from({ length: 34 }, () => ({
        x: (r() - 0.5) * 2.2, y: r() * 2.8 - 1.4, sp: 0.12 + r() * 0.22, p: r() * TAU, b: 0.3 + r() * 0.7
      }));
      return { stars, embers };
    },
    render(state, t, api) {
      /* Subtle starry backdrop */
      for (const s of state.stars) {
        const tw = 0.25 + 0.75 * Math.sin(t * 1.2 + s.p) ** 2;
        api.star(s.x, s.y, [190, 155, 185], s.b * tw * 0.45);
      }

      /* Soft rose core halo (gentle, never washes out!) */
      const headAppear = smooth(0.85, 2.4, t);
      if (headAppear > 0.02) {
        api.glow(0, 0.44, 0.95, [235, 36, 98], 0.18 * headAppear);
      }

      /* Act 1: Slender stem drawing upward (0.0 -> 1.35s) */
      const stemProg = smooth(0.0, 1.35, t);
      const stemSteps = 36;
      for (let i = 0; i <= stemSteps; i++) {
        const u = i / stemSteps;
        if (u > stemProg) break;
        const y = lerp(-1.38, 0.16, u);
        const sway = Math.sin(t * 0.85 + u * 2.2) * 0.04 * u;
        const x = Math.sin(u * PI * 1.15) * 0.08 + sway;
        const lum = 0.42 + 0.36 * u;
        const col = ramp3([22, 62, 42], [68, 148, 86], [208, 122, 144], u * 0.85);
        api.point(x - 0.014, y, 0, col, lum * 0.8, 0.9, '|');
        api.point(x + 0.014, y, 0.01, col, lum, 0.95, '|');
      }

      /* Two delicate rose leaves unfolding from stem (0.65 -> 1.95s) */
      const leafProg = smooth(0.65, 1.95, t);
      if (leafProg > 0.01) {
        for (const [side, stemU, ang] of [[-1, 0.42, 2.55], [1, 0.56, 0.55]]) {
          const sy = lerp(-1.38, 0.16, stemU);
          const sx = Math.sin(stemU * PI * 1.15) * 0.08 + Math.sin(t * 0.85 + stemU * 2.2) * 0.04 * stemU;
          for (let i = 1; i <= 14; i++) {
            const u = i / 14;
            if (u > leafProg) break;
            const env = Math.sin(u * PI) * 0.145;
            for (let j = -2; j <= 2; j++) {
              const v = j / 2;
              const len = u * 0.54;
              const lx = sx + Math.cos(ang) * len - Math.sin(ang) * (v * env);
              const ly = sy + Math.sin(ang) * len + Math.cos(ang) * (v * env) - u * u * 0.08;
              const isEdge = Math.abs(j) === 2 || j === 0;
              const col = ramp3([26, 72, 48], [88, 168, 96], [225, 128, 152], (isEdge ? 0.65 : 0.25) + u * 0.3);
              api.point(lx, ly, 0.03 * (1 - Math.abs(v)), col, (isEdge ? 0.72 : 0.36) * leafProg, 0.82, j === 0 ? '-' : ':');
            }
          }
        }
      }

      /* Act 2: Single Iconic 3D Sculptural Rose (5 spiral whorls, crisp dark folds & bright rims!) */
      const tiltX = -0.58 + Math.sin(t * 0.55) * 0.06;
      const swayX = Math.sin(t * 0.85 + 2.2) * 0.04;
      const cx0 = 0.02 + swayX, cy0 = 0.44;
      const whorls = [
        { count: 5, rMin: 0.04, rMax: 0.22, hBase: 0.26, cup: 0.24, delay: 0.90, uS: 8, vS: 6 },
        { count: 6, rMin: 0.10, rMax: 0.38, hBase: 0.16, cup: 0.32, delay: 1.30, uS: 9, vS: 7 },
        { count: 7, rMin: 0.16, rMax: 0.56, hBase: 0.05, cup: 0.36, delay: 1.75, uS: 10, vS: 7 },
        { count: 8, rMin: 0.22, rMax: 0.74, hBase: -0.06, cup: 0.32, delay: 2.20, uS: 10, vS: 8 },
        { count: 7, rMin: 0.26, rMax: 0.88, hBase: -0.16, cup: 0.20, delay: 2.65, uS: 10, vS: 7 }
      ];

      for (let w = 0; w < whorls.length; w++) {
        const wh = whorls[w];
        for (let p = 0; p < wh.count; p++) {
          const pOpen = smooth(wh.delay + (p / wh.count) * 0.35, wh.delay + 1.45 + (p / wh.count) * 0.35, t);
          if (pOpen <= 0.01) continue;

          const baseAng = p * (TAU / wh.count) + w * 1.18 + t * 0.12;
          const angularHalf = (PI / wh.count) * 1.18;

          for (let iu = 1; iu <= wh.uS; iu++) {
            const u = iu / wh.uS;
            for (let iv = 0; iv < wh.vS; iv++) {
              const v = (iv / (wh.vS - 1)) * 2 - 1;
              const edge = Math.abs(v);

              /* Open radial expansion + reflexed outer petal lip (exact rose geometry!) */
              const rClosed = wh.rMin + (wh.rMax - wh.rMin) * 0.24 * u;
              const rOpen = wh.rMin + (wh.rMax - wh.rMin) * Math.sin(u * PI * 0.56) * (1 - 0.16 * edge * edge * u * u);
              const r = lerp(rClosed, rOpen, pOpen);

              const a = baseAng + v * angularHalf * (0.28 + 0.72 * Math.sin(u * PI * 0.55));
              const reflex = Math.pow(u, 3.8) * (0.12 + w * 0.04) * pOpen;
              const zClosed = wh.hBase + 0.38 * u;
              const zOpen = wh.hBase + wh.cup * Math.sin(u * PI * 0.75) - reflex + 0.03 * Math.cos(v * PI) * u;
              const lz = lerp(zClosed, zOpen, pOpen);

              /* Rotate local rose cup to face viewer at elegant 3/4 angle */
              const lx = Math.cos(a) * r;
              const ly = Math.sin(a) * r;
              const ry = ly * Math.cos(tiltX) - lz * Math.sin(tiltX);
              const rz = ly * Math.sin(tiltX) + lz * Math.cos(tiltX);

              /* High-contrast velvet shading: dark wine base -> vivid crimson -> luminous rose-white rim! */
              const rimHighlight = Math.pow(u, 3.2) * 0.55 + Math.pow(edge, 3.5) * 0.28;
              const lightDir = clamp(0.45 + 0.35 * Math.cos(a + 0.8) + 0.25 * (rz + 0.4), 0.1, 1.0);
              const lum = clamp(0.14 + u * 0.42 * lightDir + rimHighlight, 0.08, 0.96);

              const col = ramp3([56, 4, 22], [228, 22, 74], [255, 198, 218], lum);
              const size = u > 0.88 ? 1.08 : 0.92;
              api.point(cx0 + lx, cy0 + ry, rz, col, lum * smooth(0, 0.25, pOpen), size);
            }
          }
        }
      }

      /* Floating warm rose embers */
      for (const e of state.embers) {
        const y = ((e.y + t * e.sp + 1.4) % 2.8) - 1.4;
        const x = e.x + Math.sin(t * 0.9 + e.p) * 0.14;
        const tw = 0.25 + 0.75 * Math.sin(t * 2.4 + e.p) ** 2;
        api.point(x, y, 0.2, [255, 148, 184], e.b * tw * 0.65, 0.72, e.b > 0.7 ? '*' : '.');
      }
    }
  },

  /* -------------------------------------------------------------------------
     2. RED SPIDER LILY — Over Midnight Water Reflection (video_1.mp4 @ 00:33)
     ------------------------------------------------------------------------- */
  'spider-lily': {
    init(seed) {
      const r = rng(seed);
      const stars = Array.from({ length: 60 }, () => ({
        x: (r() - 0.5) * 3.4, y: 0.05 + r() * 1.55, p: r() * TAU, b: 0.25 + r() * 0.75
      }));
      const spores = Array.from({ length: 42 }, () => ({
        x: (r() - 0.5) * 2.4, y: r() * 2.0 - 0.5, sp: 0.09 + r() * 0.18, p: r() * TAU, b: 0.35 + r() * 0.65
      }));
      const bgLilies = [-1.18, -0.78, 0.86, 1.24].map((x, i) => ({
        x, y: -0.58 + (i % 2) * 0.10, sc: 0.36 + (i % 2) * 0.08, seed: seed + i * 31
      }));
      return { stars, spores, bgLilies };
    },
    render(state, t, api) {
      const waterY = -0.74;

      /* Starry night sky above water */
      for (const s of state.stars) {
        const tw = 0.25 + 0.75 * Math.sin(t * 1.1 + s.p) ** 2;
        api.star(s.x, s.y, [215, 185, 195], s.b * tw * 0.45);
      }

      /* Subtle crimson glow behind main umbel */
      const bloom = smooth(1.25, 3.6, t);
      if (bloom > 0.02) {
        api.glow(0, 0.48, 0.92, [240, 20, 42], 0.20 * bloom);
      }

      /* Distant shoreline spider lily silhouettes */
      const bgFade = smooth(0.4, 2.0, t);
      for (const bl of state.bgLilies) {
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * TAU + bl.seed;
          for (let u = 0.2; u <= 1.0; u += 0.25) {
            const px = bl.x + Math.cos(a) * u * bl.sc * 0.65;
            const py = bl.y + Math.sin(a) * u * bl.sc * 0.45 + 0.08 * Math.sin(u * PI);
            api.point(px, py, -0.45, [158, 16, 30], (0.28 + 0.22 * u) * bgFade, 0.72, ':');
          }
        }
      }

      /* Act 1: Graceful stalk rising from midnight water (0.0 -> 1.45s) */
      const stemP = smooth(0.0, 1.45, t);
      const sway = Math.sin(t * 0.75) * 0.045;
      for (let i = 0; i <= 34; i++) {
        const u = i / 34;
        if (u > stemP) break;
        const y = lerp(waterY, 0.34, u);
        const x = Math.sin(u * PI * 1.2) * 0.06 + sway * u;
        const col = ramp3([56, 78, 52], [116, 134, 88], [185, 76, 82], u);
        api.point(x, y, 0, col, 0.55 + 0.25 * u, 0.9, '|');
        /* Shimmering water reflection below waterY */
        const refY = waterY - (y - waterY) * 0.42;
        if (refY > -1.45 && i % 2 === 0) {
          const rip = Math.sin(t * 3.2 + u * 18) * 0.035;
          api.point(x + rip, refY, -0.3, [120, 22, 34], 0.24 * (1 - u * 0.4), 0.72, '~');
        }
      }

      /* Act 2: Sweeping Recurved Scarlet Petals & Long White-Tipped Stamens (1.2 -> 4.2s) */
      const headX = sway;
      const headY = 0.34;
      const petalCount = 12;
      for (let p = 0; p < petalCount; p++) {
        const pOpen = smooth(1.15 + (p / petalCount) * 0.45, 2.85 + (p / petalCount) * 0.45, t);
        if (pOpen <= 0.01) continue;

        const az = (p / petalCount) * TAU + t * 0.14;
        const tier = p % 2;
        const len = (tier === 0 ? 0.74 : 0.58) * pOpen;
        const arch = tier === 0 ? 0.34 : 0.46;

        for (let i = 1; i <= 16; i++) {
          const u = i / 16;
          /* Iconic spider-lily recurved arc: rises out, then curls gracefully downward! */
          const r = u * len;
          const dy = arch * Math.sin(u * PI * 0.92) - 0.52 * u * u * pOpen + 0.04 * Math.sin(u * 14 + p);
          const lx = Math.cos(az) * r;
          const lz = Math.sin(az) * r;
          const py = headY + dy + lz * 0.14;
          const px = headX + lx;

          const lum = clamp(0.32 + 0.52 * Math.sin(u * PI * 0.85) + 0.20 * (lz + 0.5), 0.15, 0.96);
          const col = ramp3([110, 6, 18], [238, 18, 42], [255, 134, 146], lum);
          api.point(px, py, lz * 0.8, col, lum * pOpen, u < 0.7 ? 1.0 : 0.86);

          /* Crimson mirrored reflection dancing on the dark lake! */
          if (i % 3 === 0) {
            const ry = waterY - (py - waterY) * 0.46;
            if (ry > -1.46) {
              const rx = px + Math.sin(t * 3.5 + ry * 18 + p) * 0.045;
              api.point(rx, ry, -0.4, [185, 16, 36], lum * 0.28 * pOpen, 0.78, '~');
            }
          }
        }
      }

      /* Long arching filament stamens with luminous ivory tips (1.6 -> 4.0s) */
      const stamOpen = smooth(1.65, 3.85, t);
      if (stamOpen > 0.01) {
        const sCount = 18;
        for (let k = 0; k < sCount; k++) {
          const az = (k / sCount) * TAU + 0.18 + t * 0.14;
          const reach = (0.76 + (k % 3) * 0.14) * stamOpen;
          const lift = (0.58 + (k % 2) * 0.16) * stamOpen;
          for (let i = 1; i <= 11; i++) {
            const u = i / 11;
            const r = u * reach;
            const lx = Math.cos(az) * r;
            const lz = Math.sin(az) * r;
            const dy = lift * Math.pow(u, 0.75) + 0.12 * Math.sin(u * PI);
            const px = headX + lx;
            const py = headY + dy + lz * 0.12;
            const isTip = i === 11;
            const col = isTip ? [255, 244, 224] : ramp3([160, 14, 34], [255, 68, 92], [255, 198, 206], u);
            api.point(px, py, lz * 0.7, col, (isTip ? 0.98 : 0.56 + 0.25 * u) * stamOpen, isTip ? 1.15 : 0.72, isTip ? '*' : '.');
          }
        }
      }

      /* Water surface horizon rings */
      for (let ring = 0; ring < 3; ring++) {
        const rp = (t * 0.22 + ring / 3) % 1;
        const rad = 0.18 + rp * 1.15;
        const alpha = (1 - rp) * 0.34;
        for (let k = 0; k < 28; k++) {
          const a = (k / 28) * TAU;
          api.point(Math.cos(a) * rad, waterY + Math.sin(a) * rad * 0.14, -0.25, [195, 42, 62], alpha, 0.7, '~');
        }
      }

      /* Drifting crimson spores */
      for (const sp of state.spores) {
        const y = ((sp.y + t * sp.sp + 0.5) % 2.0) - 0.5;
        const x = sp.x + Math.sin(t * 0.8 + sp.p) * 0.16;
        api.point(x, y, 0.3, [255, 92, 114], sp.b * 0.65 * bloom, 0.7, '.');
      }
    }
  },

  /* -------------------------------------------------------------------------
     3. GOLDEN & SILVER KOI — Yin-Yang Pond Dance (video_1.mp4 @ 00:00)
     ------------------------------------------------------------------------- */
  koi: {
    init(seed) {
      const r = rng(seed);
      const specks = Array.from({ length: 70 }, () => ({
        x: (r() - 0.5) * 3.2, y: (r() - 0.5) * 3.0, p: r() * TAU, b: 0.2 + r() * 0.8, gold: r() > 0.5
      }));
      return { specks };
    },
    render(state, t, api) {
      /* Water currents & twinkling specks */
      for (const sp of state.specks) {
        const x = sp.x + Math.sin(t * 0.35 + sp.p) * 0.12;
        const y = sp.y + Math.cos(t * 0.30 + sp.p) * 0.10;
        const tw = 0.22 + 0.78 * Math.sin(t * 1.5 + sp.p) ** 2;
        const col = sp.gold ? [232, 168, 92] : [156, 188, 224];
        api.star(x, y, col, sp.b * tw * 0.42);
      }

      /* Soft circular pond ripples */
      for (let r = 0; r < 3; r++) {
        const rp = (t * 0.16 + r / 3) % 1;
        const rad = 0.25 + rp * 1.28;
        const aVal = (1 - rp) * 0.22;
        for (let k = 0; k < 34; k++) {
          const a = (k / 34) * TAU;
          api.point(Math.cos(a) * rad, Math.sin(a) * rad, -0.4, [96, 132, 164], aVal, 0.72, '.');
        }
      }

      /* Act 1: Two koi swim inward from outer pond and lock into yin-yang orbit (0 -> 2.4s) */
      const entry = smooth(0.0, 2.3, t);
      const orbitR = lerp(1.18, 0.56, entry);
      const baseAngle = t * 0.58 - 0.6;
      const fishReveal = smooth(0.0, 1.5, t);

      /* Subtle warm & cool under-glows following each fish */
      const gx = Math.cos(baseAngle) * orbitR, gy = Math.sin(baseAngle) * orbitR;
      const sx = Math.cos(baseAngle + PI) * orbitR, sy = Math.sin(baseAngle + PI) * orbitR;
      api.glow(gx, gy, 0.68, [238, 138, 36], 0.15 * fishReveal);
      api.glow(sx, sy, 0.68, [146, 184, 228], 0.13 * fishReveal);

      /* Golden Koi (heading tangent to orbit) */
      emitKoi(api, gx, gy, baseAngle + PI * 0.5, 1.18, 0.20, t * 4.2, fishReveal, 'gold');

      /* Silver Koi (opposite side of Yin-Yang circle) */
      emitKoi(api, sx, sy, baseAngle + PI * 1.5, 1.18, 0.20, t * 4.2 + PI, fishReveal, 'silver');
    }
  },

  /* -------------------------------------------------------------------------
     4. CRYSTAL BUTTERFLY — Sapphire Wing Flight (video_1.mp4 @ 01:56)
     ------------------------------------------------------------------------- */
  butterfly: {
    init(seed) {
      const r = rng(seed);
      const stars = Array.from({ length: 72 }, () => ({
        x: (r() - 0.5) * 3.4, y: -0.5 + r() * 2.1, p: r() * TAU, b: 0.25 + r() * 0.75
      }));
      const dust = Array.from({ length: 48 }, () => ({
        x: (r() - 0.5) * 2.2, y: (r() - 0.5) * 2.0, sp: 0.16 + r() * 0.24, p: r() * TAU, b: 0.4 + r() * 0.6
      }));
      return { stars, dust };
    },
    render(state, t, api) {
      /* Starry sky */
      for (const s of state.stars) {
        const tw = 0.20 + 0.80 * Math.sin(t * 1.3 + s.p) ** 2;
        api.star(s.x, s.y, [146, 208, 255], s.b * tw * 0.48);
      }

      /* Distant nocturnal mountain ridge silhouette at bottom */
      const mFade = smooth(0.2, 1.5, t);
      for (let i = -30; i <= 30; i++) {
        const x = i * 0.056;
        const h1 = -1.04 + 0.16 * Math.sin(x * 2.4 + 0.5) + 0.09 * Math.cos(x * 5.2);
        api.point(x, h1, -0.5, [52, 84, 128], 0.42 * mFade, 0.82, '^');
      }

      /* Act 1: Wing Unfold + Graceful 3D Flapping Flight */
      const unfold = smooth(0.35, 2.25, t);
      const bobY = 0.10 + Math.sin(t * 2.35 - 0.6) * 0.09 * unfold;
      const flapAngle = lerp(1.38, 0.16 + 0.62 * (0.5 + 0.5 * Math.sin(t * 2.35)), unfold);
      const cosF = Math.cos(flapAngle), sinF = Math.sin(flapAngle);

      api.glow(0, bobY, 0.92, [46, 188, 255], 0.18 * unfold);

      /* Slender crystal thorax & delicate curving antennae */
      const bodyP = smooth(0.0, 0.9, t);
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        if (u > bodyP) break;
        const y = bobY + lerp(-0.34, 0.24, u);
        const col = ramp3([78, 168, 232], [186, 236, 255], [255, 255, 255], 1 - Math.abs(u - 0.65));
        api.point(0, y, 0.05, col, 0.88, 0.95, '|');
      }
      for (const side of [-1, 1]) {
        for (let i = 1; i <= 7; i++) {
          const u = i / 7;
          if (u > bodyP) break;
          const ax = side * (0.04 + u * 0.22 + u * u * 0.08);
          const ay = bobY + 0.24 + u * 0.30;
          api.point(ax, ay, 0.08, [168, 232, 255], 0.72 * bodyP, 0.76, i === 7 ? '*' : '.');
        }
      }

      /* Left & Right Symmetrical Crystal Wings (Forewing + Hindwing with glowing veins!) */
      if (unfold > 0.02) {
        for (const side of [-1, 1]) {
          /* Forewing: lush scalloped teardrop arc */
          for (let rIdx = 2; rIdx <= 14; rIdx++) {
            const rf = rIdx / 14;
            if (rf > unfold * 1.05) continue;
            for (let aIdx = 0; aIdx <= 14; aIdx++) {
              const af = aIdx / 14;
              const ang = lerp(-0.18, 1.05, af);
              const env = 0.98 * Math.sin(clamp(af * 1.08, 0, 1) * PI) * (0.85 + 0.22 * Math.sin(af * PI * 3));
              const wx = Math.cos(ang) * rf * (0.48 + env * 0.72);
              const wy = Math.sin(ang) * rf * (0.44 + env * 0.56) + 0.04;

              /* Wing venation & bright crystal rim */
              const isVein = (aIdx % 3 === 0) || (rIdx === 14);
              const isRim = rIdx >= 13;
              const lum = clamp(0.18 + (1 - rf) * 0.48 + (isVein ? 0.34 : 0) + (isRim ? 0.22 : 0), 0.10, 0.98);
              const col = ramp3([16, 72, 148], [58, 198, 255], [228, 248, 255], lum);

              /* Apply 3D wing dihedral rotation around Y axis */
              const px = side * wx * cosF;
              const pz = wx * sinF + 0.04;
              const py = bobY + wy + pz * 0.10;
              api.point(px, py, pz, col, lum * unfold, isRim ? 1.0 : 0.88);
            }
          }

          /* Hindwing: graceful lower crystal lobe */
          for (let rIdx = 2; rIdx <= 10; rIdx++) {
            const rf = rIdx / 10;
            if (rf > unfold * 1.05) continue;
            for (let aIdx = 0; aIdx <= 10; aIdx++) {
              const af = aIdx / 10;
              const ang = lerp(-1.28, -0.22, af);
              const env = Math.sin(af * PI);
              const wx = Math.cos(ang) * rf * (0.28 + env * 0.56);
              const wy = Math.sin(ang) * rf * (0.42 + env * 0.44) - 0.02;

              const isVein = (aIdx % 3 === 0) || (rIdx === 10);
              const lum = clamp(0.16 + (1 - rf) * 0.44 + (isVein ? 0.34 : 0), 0.10, 0.94);
              const col = ramp3([20, 62, 138], [62, 186, 250], [216, 244, 255], lum);

              const px = side * wx * cosF;
              const pz = wx * sinF;
              const py = bobY + wy + pz * 0.10;
              api.point(px, py, pz, col, lum * unfold, 0.86);
            }
          }
        }
      }

      /* Trailing crystal wing dust */
      for (const d of state.dust) {
        const y = ((d.y - t * d.sp + 1.0) % 2.0) - 1.0;
        const x = d.x + Math.sin(t * 1.1 + d.p) * 0.18;
        const tw = 0.25 + 0.75 * Math.sin(t * 2.8 + d.p) ** 2;
        api.point(x, y, 0.25, [132, 224, 255], d.b * tw * 0.68 * unfold, 0.74, d.b > 0.75 ? '*' : '.');
      }
    }
  },

  /* -------------------------------------------------------------------------
     5. RAINY LAKE CABIN — Atmospheric Nightscape (video_1.mp4 @ 01:06)
     ------------------------------------------------------------------------- */
  'rainy-cabin': {
    init(seed) {
      const r = rng(seed);
      const rain = Array.from({ length: 95 }, () => ({
        x: (r() - 0.5) * 3.4, y: (r() - 0.5) * 3.0, sp: 1.55 + r() * 0.85, b: 0.28 + r() * 0.52
      }));
      const ripples = Array.from({ length: 14 }, (_, i) => ({
        x: (r() - 0.5) * 2.4,
        y: -0.22 - r() * 1.05,
        phase: (i / 14) + r() * 0.3,
        maxR: 0.18 + r() * 0.26
      }));
      const trees = [];
      for (let i = 0; i < 24; i++) {
        const x = -1.55 + (i / 23) * 3.1 + (r() - 0.5) * 0.08;
        if (Math.abs(x) < 0.26) continue; /* Clear shore opening for the cozy cabin! */
        trees.push({ x, h: 0.42 + r() * 0.48, w: 0.14 + r() * 0.10 });
      }
      return { rain, ripples, trees };
    },
    render(state, t, api) {
      const shoreY = 0.14;
      const envFade = smooth(0.0, 1.4, t);
      const lampOn = smooth(0.85, 2.1, t);
      const rainOn = smooth(0.45, 1.9, t);

      /* Cozy amber lantern glow around the cabin & on lake water */
      if (lampOn > 0.02) {
        api.glow(0, shoreY + 0.12, 0.52, [255, 174, 66], 0.22 * lampOn);
        api.glow(0, shoreY - 0.35, 0.58, [238, 146, 48], 0.12 * lampOn);
      }

      /* 1. Pine Forest Lining the Far Shore */
      for (const tr of state.trees) {
        const layers = 9;
        for (let l = 0; l < layers; l++) {
          const u = l / (layers - 1);
          const y = shoreY + u * tr.h;
          const span = tr.w * (1 - u * 0.88);
          const count = Math.max(1, Math.round(1 + span * 16));
          for (let j = 0; j < count; j++) {
            const v = count === 1 ? 0 : (j / (count - 1)) * 2 - 1;
            const col = ramp3([14, 34, 28], [34, 72, 54], [76, 118, 92], (1 - u) * 0.35 + (1 - Math.abs(v)) * 0.45);
            api.point(tr.x + v * span, y, -0.3, col, 0.62 * envFade, 0.86, u > 0.82 ? '^' : (v < 0 ? '/' : '\\'));
          }
        }
      }

      /* 2. Warm Timber Cabin on the Shore */
      const cabW = 0.22, cabH = 0.17;
      for (let ix = -5; ix <= 5; ix++) {
        const x = (ix / 5) * cabW;
        /* Walls */
        for (let iy = 0; iy <= 4; iy++) {
          const y = shoreY + (iy / 4) * cabH;
          const isWin = Math.abs(ix) <= 3 && iy >= 1 && iy <= 2 && Math.abs(ix) !== 0;
          if (isWin && lampOn > 0.05) {
            const flicker = 0.90 + 0.10 * Math.sin(t * 7.5 + ix);
            api.point(x, y, 0.05, [255, 224, 138], 0.98 * lampOn * flicker, 1.05, '#');
          } else {
            api.point(x, y, 0.0, [74, 58, 46], 0.68 * envFade, 0.88, '=');
          }
        }
        /* Pitched roof */
        const roofH = (1 - Math.abs(ix) / 5.4) * 0.14;
        api.point(x, shoreY + cabH + roofH, 0.02, [96, 108, 102], 0.66 * envFade, 0.86, ix < 0 ? '/' : ix > 0 ? '\\' : '^');
      }

      /* 3. Shimmering Amber Window Reflection in the Dark Lake */
      if (lampOn > 0.05) {
        for (let i = 1; i <= 15; i++) {
          const u = i / 15;
          const ry = shoreY - 0.05 - u * 0.72;
          const spread = 0.06 + u * 0.09;
          for (let j = -2; j <= 2; j++) {
            const rx = (j / 2) * spread + Math.sin(t * 3.2 + u * 16 + j) * 0.032;
            const lum = (1 - u * 0.78) * (0.45 + 0.35 * Math.sin(t * 4.5 + i + j) ** 2) * lampOn;
            api.point(rx, ry, -0.1, [255, 192, 86], lum, 0.84, '~');
          }
        }
      }

      /* 4. Lake Surface & Expanding Concentric Rain Ripples */
      for (let x = -1.45; x <= 1.45; x += 0.14) {
        api.point(x, shoreY - 0.02, -0.2, [68, 102, 92], 0.38 * envFade, 0.8, '-');
      }
      for (const rp of state.ripples) {
        const age = (t * 0.42 + rp.phase) % 1;
        const rad = 0.03 + age * rp.maxR;
        const alpha = Math.pow(1 - age, 1.4) * 0.62 * rainOn;
        if (alpha < 0.04) continue;
        const pts = 18;
        for (let k = 0; k < pts; k++) {
          const a = (k / pts) * TAU;
          api.point(rp.x + Math.cos(a) * rad, rp.y + Math.sin(a) * rad * 0.30, 0.0, [138, 196, 182], alpha, 0.74, k % 2 ? '-' : '.');
        }
      }

      /* 5. Diagonal Falling Silver ASCII Rain Streaks */
      if (rainOn > 0.02) {
        for (const drop of state.rain) {
          const fall = ((drop.y - t * drop.sp + 1.5) % 3.0 + 3.0) % 3.0 - 1.5;
          const rx = ((drop.x - t * drop.sp * 0.16 + 1.7) % 3.4 + 3.4) % 3.4 - 1.7;
          api.point(rx, fall, 0.25, [158, 212, 206], drop.b * 0.56 * rainOn, 0.78, '/');
        }
      }

      /* 6. Foreground Swaying Lakeside Ferns (Bottom Left & Right) */
      for (const side of [-1, 1]) {
        for (let f = 0; f < 3; f++) {
          const baseX = side * (1.28 - f * 0.18);
          const ang = (side > 0 ? PI - 0.55 : 0.55) + (f - 1) * 0.28 + Math.sin(t * 1.1 + f + side) * 0.05;
          for (let i = 1; i <= 10; i++) {
            const u = i / 10;
            const fx = baseX + Math.cos(ang) * u * 0.52;
            const fy = -1.35 + Math.sin(ang) * u * 0.46;
            const col = ramp3([22, 58, 42], [58, 126, 82], [116, 178, 128], u * 0.8);
            api.point(fx, fy, 0.35, col, 0.65 * envFade, 0.9, side > 0 ? '\\' : '/');
          }
        }
      }
    }
  },

  /* -------------------------------------------------------------------------
     6. ABYSSAL JELLYFISH — Bioluminescent Deep Sea (video_1.mp4 @ 04:35)
     ------------------------------------------------------------------------- */
  jellyfish: {
    init(seed) {
      const r = rng(seed);
      const plankton = Array.from({ length: 65 }, () => ({
        x: (r() - 0.5) * 3.4, y: (r() - 0.5) * 3.2, sp: 0.08 + r() * 0.14, p: r() * TAU, b: 0.25 + r() * 0.75
      }));
      const strands = Array.from({ length: 24 }, (_, i) => ({
        a: (i / 24) * TAU,
        rad: 0.18 + (i % 3) * 0.19,
        len: 0.95 + r() * 0.65,
        phase: r() * TAU,
        violet: i % 3 === 0
      }));
      return { plankton, strands };
    },
    render(state, t, api) {
      /* Drifting abyssal plankton */
      for (const pl of state.plankton) {
        const y = ((pl.y + t * pl.sp + 1.6) % 3.2) - 1.6;
        const x = pl.x + Math.sin(t * 0.5 + pl.p) * 0.12;
        const tw = 0.2 + 0.8 * Math.sin(t * 1.8 + pl.p) ** 2;
        api.star(x, y, [78, 214, 245], pl.b * tw * 0.42);
      }

      const bellReveal = smooth(0.0, 2.0, t);
      const tentReveal = smooth(0.85, 3.2, t);
      const pulse = Math.sin(t * 2.15);
      const cy0 = 0.44 + Math.sin(t * 2.15 - 1.0) * 0.08;

      api.glow(0, cy0 + 0.08, 0.95, [48, 212, 255], 0.16 * bellReveal);
      api.glow(0, cy0 - 0.06, 0.55, [186, 82, 255], 0.14 * bellReveal);

      /* Ribbed 3D Bioluminescent Umbrella Dome */
      const ribs = 24;
      const rings = 11;
      for (let ir = 0; ir <= rings; ir++) {
        const phi = (ir / rings) * (PI * 0.54);
        if (ir / rings > bellReveal * 1.08) continue;
        const wave = 1 + 0.11 * Math.sin(t * 2.15 - phi * 2.4);
        const rad = Math.sin(phi) * 0.72 * wave;
        const y = cy0 + Math.cos(phi) * 0.48 * (1 - 0.07 * pulse) - 0.04;
        const isRim = ir === rings;

        for (let k = 0; k < ribs; k++) {
          const az = (k / ribs) * TAU + t * 0.16;
          const x = Math.cos(az) * rad;
          const z = Math.sin(az) * rad;
          const scallop = isRim ? 0.03 * Math.sin(az * 12) : 0;
          const py = y + scallop + z * 0.14;

          const edgeGlow = Math.abs(x) / Math.max(0.08, rad);
          const lum = clamp(0.24 + (isRim ? 0.55 : 0) + edgeGlow * 0.42 + (z > 0 ? 0.22 : -0.10), 0.12, 0.98);
          const col = ramp3([22, 112, 215], [64, 232, 255], [220, 252, 255], lum);
          api.point(x, py, z, col, lum * bellReveal, isRim ? 1.02 : 0.86, isRim ? '=' : ':');
        }
      }

      /* Glowing Violet-Magenta Inner Oral Core */
      for (let i = 0; i < 42; i++) {
        const a = i * GOLDEN + t * 0.25;
        const r = 0.28 * Math.sqrt(i / 42);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = cy0 + 0.10 - r * 0.45 + z * 0.12;
        api.point(x, y, z * 0.6, [216, 112, 255], 0.72 * bellReveal, 0.85, '*');
      }

      /* 24 Flowing Bioluminescent Tentacles */
      if (tentReveal > 0.01) {
        for (const st of state.strands) {
          const az = st.a + t * 0.16;
          const ax = Math.cos(az) * st.rad;
          const azDepth = Math.sin(az) * st.rad;
          const segs = 16;
          for (let j = 1; j <= segs; j++) {
            const u = j / segs;
            if (u > tentReveal) break;
            const driftX = Math.sin(t * 2.15 - u * 4.5 + st.phase) * (0.04 + 0.14 * u);
            const px = ax * (1 - u * 0.22) + driftX;
            const py = cy0 - 0.05 - u * st.len + azDepth * 0.12;
            const lum = (1 - u * 0.72) * (0.55 + 0.35 * Math.sin(t * 3.0 - u * 6.0 + st.phase) ** 2);
            const col = st.violet
              ? ramp3([84, 34, 168], [186, 98, 255], [242, 198, 255], lum)
              : ramp3([18, 92, 168], [58, 214, 255], [204, 248, 255], lum);
            api.point(px, py, azDepth * 0.6, col, lum * tentReveal, 0.82, j % 2 ? '|' : ':');
          }
        }
      }
    }
  },

  /* -------------------------------------------------------------------------
     7. RISING PHOENIX — Blazing ASCII Ember Wings (video_1.mp4 @ 02:38)
     ------------------------------------------------------------------------- */
  phoenix: {
    init(seed) {
      const r = rng(seed);
      const ash = Array.from({ length: 75 }, () => ({
        x: (r() - 0.5) * 3.0, y: (r() - 0.5) * 3.0, sp: 0.22 + r() * 0.42, p: r() * TAU, b: 0.3 + r() * 0.7
      }));
      return { ash };
    },
    render(state, t, api) {
      const rise = smooth(0.0, 1.5, t);
      const wingSpread = smooth(0.55, 3.0, t);
      const beat = Math.sin(t * 2.1) * 0.14 * wingSpread;

      /* Subtle warm amber hearth glow behind chest (strictly capped!) */
      api.glow(0, 0.12, 0.95, [255, 118, 24], 0.18 * rise);

      /* Rising ember & ash sparks */
      for (const a of state.ash) {
        const y = ((a.y + t * a.sp + 1.5) % 3.0) - 1.5;
        const x = a.x + Math.sin(t * 1.4 + a.p + y * 2.0) * 0.12;
        const col = a.b > 0.65 ? [255, 206, 98] : [235, 92, 24];
        api.point(x, y, -0.2, col, a.b * 0.65, 0.72, a.b > 0.75 ? '*' : '.');
      }

      /* Central blazing Phoenix body, crested head & long flowing tail plume */
      for (let i = 0; i <= 32; i++) {
        const u = i / 32; /* 0 = tail tip -> 1 = crown crest */
        if (u > rise * 1.1) continue;
        const y = lerp(-1.28, 0.62, u);
        const tailWave = u < 0.45 ? Math.sin(t * 3.2 - u * 10) * 0.08 * (1 - u / 0.45) : 0;
        const halfW = u > 0.42 && u < 0.82 ? 0.11 * Math.sin(((u - 0.42) / 0.40) * PI) : 0.032;

        for (let j = -2; j <= 2; j++) {
          const v = j / 2;
          const x = tailWave + v * halfW;
          const lum = clamp(0.45 + (1 - Math.abs(v)) * 0.50 + (u > 0.55 && u < 0.82 ? 0.2 : 0), 0.2, 0.98);
          const col = ramp3([188, 36, 12], [255, 138, 28], [255, 242, 184], lum);
          api.point(x, y, 0.08, col, lum * rise, 0.95);
        }
      }

      /* Sweeping Symmetrical Layered Feathered Wings */
      if (wingSpread > 0.02) {
        const feathers = 13;
        for (const side of [-1, 1]) {
          for (let f = 0; f < feathers; f++) {
            const ff = f / (feathers - 1); /* 0 = upper primary feather, 1 = lower secondary */
            const fOpen = smooth(0.55 + ff * 0.55, 2.35 + ff * 0.55, t);
            if (fOpen <= 0.01) continue;

            const span = (1.36 - ff * 0.48) * fOpen;
            const archY = (0.84 - ff * 0.78) + beat * (1 - ff * 0.4);
            const segs = 15;
            for (let s = 1; s <= segs; s++) {
              const u = s / segs;
              const x = side * (0.06 + u * span);
              const y = 0.14 + Math.pow(u, 0.72) * archY + Math.sin(u * PI) * (0.18 - ff * 0.08) + Math.sin(t * 4.2 - u * 6.0 + f) * 0.02;
              const z = -0.14 * u * u + beat * 0.4 * u;

              /* Hot gold core near shoulders -> blazing orange -> fiery crimson feather tips! */
              const heat = clamp(1.0 - u * 0.65 - ff * 0.25 + 0.18 * Math.sin(t * 5.0 - u * 7.0 + f), 0.14, 0.98);
              const col = ramp3([176, 26, 10], [255, 132, 26], [255, 244, 178], heat);
              api.point(x, y, z, col, heat * fOpen, u < 0.7 ? 1.02 : 0.85);
            }
          }
        }
      }
    }
  },

  /* -------------------------------------------------------------------------
     8. MOONLIT COSMOS — 3 Crisp Glowing Meadow Blossoms (video_1.mp4 @ 03:36)
     ------------------------------------------------------------------------- */
  cosmos: {
    init(seed) {
      const r = rng(seed);
      const stars = Array.from({ length: 65 }, () => ({
        x: (r() - 0.5) * 3.4, y: -0.2 + r() * 1.8, p: r() * TAU, b: 0.2 + r() * 0.8
      }));
      const blades = Array.from({ length: 48 }, (_, i) => ({
        x: -1.45 + (i / 47) * 2.9 + (r() - 0.5) * 0.05,
        h: 0.26 + r() * 0.36,
        lean: (r() - 0.5) * 0.18
      }));
      const flowers = [
        { x: 0.02, y: 0.58, sc: 0.54, delay: 0.15, tilt: -0.18 },
        { x: -0.78, y: 0.12, sc: 0.46, delay: 1.05, tilt: 0.16 },
        { x: 0.76, y: 0.06, sc: 0.44, delay: 1.85, tilt: -0.14 }
      ];
      return { stars, blades, flowers };
    },
    render(state, t, api) {
      /* Starry dark emerald-midnight sky */
      for (const s of state.stars) {
        const tw = 0.25 + 0.75 * Math.sin(t * 1.1 + s.p) ** 2;
        api.star(s.x, s.y, [186, 232, 224], s.b * tw * 0.42);
      }

      /* Dark silhouette swaying meadow grass along bottom */
      const grassFade = smooth(0.0, 1.0, t);
      for (const b of state.blades) {
        const sway = Math.sin(t * 1.25 + b.x * 2.4) * 0.04;
        for (let k = 0; k <= 5; k++) {
          const u = k / 5;
          const x = b.x + (b.lean + sway) * u * u;
          const y = -1.36 + u * b.h;
          const col = ramp3([16, 48, 36], [42, 108, 72], [84, 152, 106], u * 0.8);
          api.point(x, y, -0.2, col, (0.38 + 0.30 * u) * grassFade, 0.82, '|');
        }
      }

      /* Three Iconic Cosmos Flowers growing sequentially (Stem -> 8 Crisp Petals -> Golden Disc) */
      for (let idx = 0; idx < state.flowers.length; idx++) {
        const fl = state.flowers[idx];
        const stemP = smooth(fl.delay, fl.delay + 1.15, t);
        const bloomP = smooth(fl.delay + 0.85, fl.delay + 2.25, t);
        const sway = Math.sin(t * 1.05 + idx * 1.6) * 0.04;

        /* Stem */
        for (let i = 0; i <= 26; i++) {
          const u = i / 26;
          if (u > stemP) break;
          const y = lerp(-1.36, fl.y, u);
          const x = lerp(fl.x * 0.55, fl.x, u) + Math.sin(u * PI) * (idx === 1 ? -0.10 : idx === 2 ? 0.10 : 0.04) + sway * u;
          const col = ramp3([26, 72, 48], [68, 152, 92], [116, 192, 126], u);
          api.point(x, y, 0, col, 0.65, 0.88, '|');
        }

        if (bloomP <= 0.01) continue;
        const hx = fl.x + sway, hy = fl.y;
        api.glow(hx, hy, fl.sc * 1.25, [255, 118, 184], 0.16 * bloomP);

        /* 8 Crisp Wide Petals */
        const pCount = 8;
        for (let p = 0; p < pCount; p++) {
          const a = (p / pCount) * TAU + idx * 0.4 + Math.sin(t * 0.5) * 0.04;
          const spread = (PI / pCount) * 0.84;
          for (let iu = 1; iu <= 9; iu++) {
            const u = iu / 9;
            const r = (0.14 + 0.86 * u) * fl.sc * bloomP;
            const widthSteps = iu < 3 ? 3 : 5;
            for (let iv = 0; iv < widthSteps; iv++) {
              const v = (iv / (widthSteps - 1)) * 2 - 1;
              /* Subtle cosmos tip serration */
              const notch = iu === 9 ? -0.05 * Math.abs(Math.sin(v * PI * 1.5)) * fl.sc : 0;
              const ang = a + v * spread * Math.sin(u * PI * 0.72);
              const px = hx + Math.cos(ang) * (r + notch);
              const py = hy + Math.sin(ang) * (r + notch) * (0.72 + 0.12 * Math.cos(fl.tilt));
              const pz = Math.sin(ang) * r * 0.25 + 0.05 * u;
              const lum = clamp(0.30 + u * 0.58 + Math.abs(v) * 0.12, 0.18, 0.96);
              const col = ramp3([142, 34, 88], [252, 124, 186], [255, 232, 244], lum);
              api.point(px, py, pz, col, lum * bloomP, 0.94);
            }
          }
        }

        /* Bright Warm Golden Pollen Disc */
        for (let j = 0; j < 26; j++) {
          const a = j * GOLDEN;
          const r = 0.18 * fl.sc * Math.sqrt(j / 26) * bloomP;
          const px = hx + Math.cos(a) * r;
          const py = hy + Math.sin(a) * r * 0.74;
          const col = j < 10 ? [255, 246, 178] : [248, 176, 48];
          api.point(px, py, 0.12, col, 0.95 * bloomP, 0.96, '*');
        }
      }
    }
  },

  /* -------------------------------------------------------------------------
     9. ELECTRIC STORM — Fractal Lightning & Dark Sea (video_1.mp4 @ 01:40)
     ------------------------------------------------------------------------- */
  storm: {
    init(seed) {
      const r = rng(seed);
      const clouds = Array.from({ length: 90 }, () => ({
        x: (r() - 0.5) * 3.1,
        y: 0.76 + r() * 0.52,
        w: 0.18 + r() * 0.35,
        b: 0.18 + r() * 0.38,
        p: r() * TAU
      }));
      return { clouds, seed };
    },
    render(state, t, api) {
      const horizonY = -0.36;

      /* Periodic dramatic lightning strike cycle (first strike right at t = 0.55s!) */
      const cycle = 2.6;
      const strikeIdx = Math.floor((t + 2.05) / cycle);
      const localT = (t + 2.05) % cycle;
      /* Sharp flash + crisp double-flicker decay */
      let flash = 0;
      if (localT < 0.72) {
        const f1 = Math.exp(-localT * 6.5);
        const f2 = Math.exp(-Math.pow((localT - 0.18) / 0.075, 2)) * 0.85;
        flash = clamp(f1 + f2, 0, 1);
      }

      /* Deterministic fractal lightning bolt for the current strikeIdx */
      const lr = rng(state.seed + strikeIdx * 7919);
      const startX = (lr() - 0.5) * 1.15;
      const endX = startX + (lr() - 0.5) * 0.65;
      const boltSegs = [];
      const subdivide = (x0, y0, x1, y1, disp, depth, isMain) => {
        if (depth <= 0) {
          boltSegs.push([x0, y0, x1, y1, isMain]);
          return;
        }
        const mx = (x0 + x1) * 0.5 + (lr() - 0.5) * disp;
        const my = (y0 + y1) * 0.5 + (lr() - 0.5) * disp * 0.18;
        subdivide(x0, y0, mx, my, disp * 0.56, depth - 1, isMain);
        subdivide(mx, my, x1, y1, disp * 0.56, depth - 1, isMain);
        if (isMain && depth >= 2 && lr() > 0.32) {
          const bx = mx + (lr() > 0.5 ? 1 : -1) * (0.22 + lr() * 0.34);
          const by = my - (0.28 + lr() * 0.36);
          subdivide(mx, my, bx, by, disp * 0.42, depth - 2, false);
        }
      };
      subdivide(startX, 0.92, endX, horizonY + 0.02, 0.42, 4, true);

      /* Ambient cloud glow during strike */
      if (flash > 0.05) {
        api.glow(startX, 0.78, 1.15, [152, 128, 255], 0.24 * flash);
        api.glow(endX, horizonY - 0.18, 0.95, [138, 134, 255], 0.18 * flash);
      }

      /* 1. Rolling Brooding Storm Clouds */
      for (const cl of state.clouds) {
        const x = ((cl.x + t * 0.045 + 1.6) % 3.2) - 1.6;
        const distBolt = Math.hypot(x - startX, cl.y - 0.85);
        const lit = Math.exp(-distBolt * distBolt * 1.4) * flash;
        const lum = clamp(cl.b + lit * 0.65, 0.12, 0.92);
        const col = ramp3([36, 34, 58], [94, 88, 138], [218, 208, 255], lum);
        api.point(x, cl.y, -0.3, col, lum * 0.72, 1.05, lit > 0.3 ? '%' : ':');
      }

      /* 2. Perspective Ocean Waves Reflecting Lightning */
      const rows = 16, cols = 28;
      for (let r = 0; r < rows; r++) {
        const u = r / (rows - 1);
        const y = lerp(horizonY, -1.36, Math.pow(u, 1.35));
        const z = lerp(-0.8, 0.4, u);
        for (let c = 0; c < cols; c++) {
          const v = (c / (cols - 1)) * 2 - 1;
          const x = v * (1.25 + u * 0.45);
          const wave = Math.sin(x * 4.5 + t * 2.4 + r * 0.8) * 0.025 * (0.4 + u);
          const distRef = Math.abs(x - endX);
          const refl = Math.exp(-distRef * distRef * (3.2 - u * 1.6)) * flash;
          const crest = 0.5 + 0.5 * Math.sin(x * 6.0 - t * 2.8 + r);
          const lum = clamp(0.14 + crest * 0.22 + refl * 0.72, 0.08, 0.96);
          const col = ramp3([28, 34, 68], [88, 96, 164], [222, 214, 255], lum);
          api.point(x, y + wave, z, col, lum * (0.45 + 0.55 * u), 0.74 + 0.24 * u, refl > 0.35 ? '=' : '~');
        }
      }

      /* 3. Crackling Fractal ASCII Lightning Bolt */
      if (flash > 0.04) {
        const growFront = smooth(0.0, 0.10, localT);
        for (const [x0, y0, x1, y1, isMain] of boltSegs) {
          const steps = isMain ? 5 : 3;
          for (let k = 0; k <= steps; k++) {
            const f = k / steps;
            const px = lerp(x0, x1, f);
            const py = lerp(y0, y1, f);
            const normY = (0.92 - py) / (0.92 - horizonY);
            if (normY > growFront) continue;
            const col = isMain ? [246, 238, 255] : [178, 152, 255];
            api.point(px, py, 0.22, col, flash * (isMain ? 1.0 : 0.74), isMain ? 1.12 : 0.82, isMain ? '#' : '*');
          }
        }
      }
    }
  },

  /* -------------------------------------------------------------------------
     10. KOI & LOTUS MANDALA — Grand Finale (video_1.mp4 @ 02:21)
     ------------------------------------------------------------------------- */
  mandala: {
    init(seed) {
      const r = rng(seed);
      const motes = Array.from({ length: 48 }, () => ({
        a: r() * TAU, rad: 0.25 + r() * 1.25, sp: 0.18 + r() * 0.25, p: r() * TAU, b: 0.3 + r() * 0.7
      }));
      return { motes };
    },
    render(state, t, api) {
      const lotusOpen = smooth(0.25, 2.5, t);
      const ringOpen = smooth(0.95, 3.3, t);

      /* Subtle rose-gold sanctuary aura */
      api.glow(0, 0, 0.85, [245, 118, 156], 0.16 * lotusOpen);

      /* Expanding sacred water ripples */
      for (let i = 0; i < 3; i++) {
        const rp = (t * 0.15 + i / 3) % 1;
        const rad = 0.28 + rp * 1.15;
        const alpha = (1 - rp) * 0.24;
        for (let k = 0; k < 32; k++) {
          const a = (k / 32) * TAU;
          api.point(Math.cos(a) * rad, Math.sin(a) * rad, -0.4, [154, 128, 162], alpha, 0.72, '.');
        }
      }

      /* Center Top-Down Luminous Sacred Lotus (3 concentric tiers of 8 pointed petals) */
      const tiers = [
        { n: 8, len: 0.56, wid: 0.20, rot: 0, delay: 0.25 },
        { n: 8, len: 0.42, wid: 0.17, rot: PI / 8, delay: 0.65 },
        { n: 8, len: 0.28, wid: 0.13, rot: 0, delay: 1.05 }
      ];
      for (let tr = 0; tr < tiers.length; tr++) {
        const cfg = tiers[tr];
        const open = smooth(cfg.delay, cfg.delay + 1.35, t);
        if (open <= 0.01) continue;
        for (let p = 0; p < cfg.n; p++) {
          const a = (p / cfg.n) * TAU + cfg.rot + t * 0.06;
          for (let iu = 1; iu <= 8; iu++) {
            const u = iu / 8;
            const r = (0.06 + u * cfg.len) * open;
            const env = Math.sin(u * PI) * (1 - 0.28 * u) * cfg.wid * open;
            for (let iv = -2; iv <= 2; iv++) {
              const v = iv / 2;
              const px = Math.cos(a) * r - Math.sin(a) * (v * env);
              const py = Math.sin(a) * r + Math.cos(a) * (v * env);
              const edge = Math.abs(v) > 0.7 || iu === 8;
              const lum = clamp(0.28 + u * 0.46 + (edge ? 0.24 : 0), 0.16, 0.96);
              const col = ramp3([128, 28, 68], [244, 112, 152], [255, 236, 240], lum);
              api.point(px, py, 0.06 + tr * 0.04, col, lum * open, edge ? 0.95 : 0.84);
            }
          }
        }
      }

      /* Golden lotus heart */
      for (let j = 0; j < 20; j++) {
        const a = j * GOLDEN;
        const r = 0.11 * Math.sqrt(j / 20) * lotusOpen;
        api.point(Math.cos(a) * r, Math.sin(a) * r, 0.22, [255, 224, 112], 0.95 * lotusOpen, 0.92, '*');
      }

      /* Outer Ring of 8 Miniature Golden Koi Circling the Lotus! */
      if (ringOpen > 0.02) {
        const orbitR = lerp(1.36, 0.92, ringOpen);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU + t * 0.42;
          const kx = Math.cos(a) * orbitR;
          const ky = Math.sin(a) * orbitR;
          emitKoi(api, kx, ky, a + PI * 0.5, 0.46, 0.088, t * 4.8 + k * 0.8, ringOpen, 'gold');
        }
      }

      /* Orbiting golden stardust motes */
      for (const m of state.motes) {
        const a = m.a + t * m.sp * 0.45;
        const tw = 0.2 + 0.8 * Math.sin(t * 2.0 + m.p) ** 2;
        api.star(Math.cos(a) * m.rad, Math.sin(a) * m.rad, [255, 214, 148], m.b * tw * 0.48);
      }
    }
  }
};

globalThis.MidnightScenes = { SCENES, clamp, lerp, smooth, rng, TAU };
})();
