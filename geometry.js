/* Herbarium of Light — Vol. VI High-Density 3D Sculpted Procedural Geometry Engine.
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
        uvs[idx] = typeof tex === "function" ? tex(u, v, pts[idx]) : [u * tex[0], v * tex[1]];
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

function leaf(mesh, start, angle, length, width, bend, delay, depth = 0.05, leafPal = blade, detailed=false) {
  const heading = [Math.cos(angle), Math.sin(angle), depth];
  const side = norm([-heading[1], heading[0], 0.1]);
  const form = (u, v) => {
    const s = (v - 0.5) * 2;
    const env = Math.pow(Math.sin(PI * u), 0.74);
    const serrate = 1 - 0.032 * Math.cos(u * PI * 30) + 0.022 * Math.sin(u * 11 + s);
    return add(
      start,
      add(
        mul(heading, length * u),
        add(
          mul(side, width * env * s * serrate),
          [0, bend * Math.sin(u * PI), 0.18 * Math.sin(PI * u) * (1 - Math.abs(s)) - 0.075 * s * s + 0.022 * Math.sin(PI*u*5 + s*3)*s]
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
  mesh.patch(detailed?34:16,detailed?20:8,form,tint,closed,delay,1,[1,1]);
  if(detailed){
    const veinShade=(u,v)=>[.25+.10*u,.48+.16*u,.27+.08*u];
    const raised=(u,v)=>add(form(clamp(u),clamp(v)),[0,0,.004]);
    mesh.patch(32,3,(u,v)=>raised(u,.5+(v-.5)*.022),veinShade,(u,v)=>closed(u,.5),delay+.12,1);
    for(let i=0;i<7;i++)for(const side of [-1,1]){
      const root=.13+i*.104;
      mesh.patch(12,2,(u,v)=>raised(root+.10*u+.036*Math.sin(u*PI),.5+side*(.46*u)+(v-.5)*.012),
        veinShade,()=>closed(root,.5),delay+.18+i*.035,1);
    }
  }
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

/* Individually curled rose petals. Each is its own 3D surface, with a
   narrower attachment, cupped shoulders, asymmetrical reflex and scalloped rim.
   The rings overlap in a staggered phyllotactic arrangement, not concentric discs. */
function shell(mesh, base, s, rx, ry, angle, outer, root, height, spread, depth, ruffle, pal, delay, seed, res) {
  const random=rng(seed),phase=random()*TAU;
  const tilt=(random()-.5)*.23, twist=(random()-.5)*.34;
  const reflex=.12+random()*.11, irregular=.022+random()*.021;
  const f=(u,v,op)=>{
    const k=v*2-1,side=Math.abs(k), tip=Math.pow(u,6);
    const broad=Math.pow(Math.sin(PI*u*.49),.69);
    // One lobed, rounded petal, with the outer edge flaring toward the viewer.
    const az=angle+spread*k*(.15+.85*broad)+twist*u*u;
    const scallop=(Math.sin(k*6.7+phase)*.64+Math.cos(k*12.8-phase)*.36)*ruffle*tip;
    const radial=outer*(Math.sin(u*PI*.49)**1.18)*(1-.12*side**3*tip)+root*(1-u)+scallop;
    const edgeCup=.15*side**2*Math.sin(PI*u*.90);
    const ridge=.019*Math.sin(7.2*k+u*4.8+phase)*Math.sin(PI*u);
    const crown=height+depth*(1-Math.cos(u*PI*.56))-.10*depth*tip+edgeCup+ridge
                  +tilt*k*u+irregular*Math.sin(k*4.3+phase)*tip-reflex*tip*(.6+.4*Math.cos(k*PI));
    const open=[radial*Math.cos(az),radial*Math.sin(az),crown];
    const compact=root+.12*outer*u;
    const closed=[compact*Math.cos(angle+spread*k*.28),compact*Math.sin(angle+spread*k*.28),height+.25+outer*.71*u];
    return add(base,mul(rotate(mix(closed,open,op),rx,ry),s));
  };
  const tone=(u,v)=>{
    const k=v*2-1, edge=Math.pow(Math.abs(k),7);
    const rib=.032*Math.cos(v*103+u*8+phase)*Math.sin(PI*u);
    const t=clamp(.08+.68*u+.20*edge+.085*Math.sin(PI*u)+rib+(randomBias(seed)-.5)*.10);
    return t<.5?mix(pal[0],pal[1],t*2):mix(pal[1],pal[2],(t-.5)*2);
  };
  mesh.patch(res[0],res[1],(u,v)=>f(u,v,1),tone,(u,v)=>f(u,v,0),delay,0,[1,1]);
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
  if (style === 'linen') {
    const col = [[0.23,0.18,0.12],[0.63,0.52,0.34],[0.83,0.74,0.55]];
    const knot=[0,-1.75,0.16];
    mesh.patch(11,28,(u,v)=>[0.34*Math.cos(v*TAU),knot[1]+(u-.5)*.19,0.19*Math.sin(v*TAU)],
      (u,v)=>mix(col[0],col[2],.4+.22*Math.sin(v*TAU*3)+.14*Math.cos(u*TAU*4)),()=>knot,1.2,4);
    for (const side of [-1,1]) mesh.patch(19,7,(u,v)=>{
      const w=(v-.5)*.12*(1-.25*u); return [side*(.13+.29*u)+w,knot[1]-.58*u+.06*Math.sin(u*PI),.2+.08*Math.sin(u*TAU)+side*w*.22];
    },(u,v)=>mix(col[0],col[2],.43+.22*Math.sin(v*PI)),()=>knot,1.4,4);
    return;
  }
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
      const side = norm([-d[1], d[0], 0.72 * Math.sin(u * PI * 2)]);
      return add(q, add(mul(side, (v - 0.5) * width), [0, 0, 0.018 * Math.sin(v * PI) + 0.026*Math.sin(u*TAU*2)*Math.cos(v*PI)]));
    }, (u, v) => mix(ribbon[0], ribbon[1], 0.38 + 0.58 * Math.sin(v * PI) ** 2), (u) => mix(knot, f(u * 0.5), 0.5), lag, 4, [1, 1]);
  };
  const bowScale = style === 'moonlit' ? 1.22 : 1.04;
  for (const side of [-1, 1]) {
    band(u => [
      side * (0.45 + (ch.seed % 5) * 0.03) * bowScale * Math.sin(PI * u),
      knot[1] + 0.34 * bowScale * Math.sin(PI * u) + 0.12 * Math.sin(TAU * u + side * 0.2),
      knot[2] + 0.12 * Math.sin(PI * u)
    ], 0.27 * bowScale, ribbonStart);
    band(u => [
      side * (0.16 * u + 0.38 * u * u + 0.10 * Math.sin(u * TAU)) * bowScale,
      knot[1] - 0.72 * bowScale * u,
      knot[2] + 0.05 + 0.11 * Math.sin(u * PI * 2)
    ], 0.19 * bowScale, ribbonStart + 0.22);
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
  // One fish-space coordinate for every connected part. UV.x is derived from the
  // actual local X, not the patch's independent parametric u. All share one onset.
  const waveUV = (u,v,p) => [(0.47-p[0]/len)/0.94, v];
  const patch = (nu,nv,form,color) => mesh.patch(nu,nv,form,color,meta,delay,5,waveUV);
  const dark = isGold ? [0.17,.045,.009] : [.10,.15,.20];
  const mid = isGold ? [.79,.31,.045] : [.48,.58,.67];
  const light = isGold ? [.96,.72,.27] : [.78,.87,.94];
  const koiColor=(u,v,fin=false)=>{
    const dorsal = Math.max(0,Math.sin(v*TAU));
    let t=clamp(.35+.38*dorsal+.14*Math.sin(PI*u)+.07*Math.sin(u*31+v*17));
    if(fin) return mix(mid,light,.37+.32*Math.sin(PI*v)+.16*u);
    let c=mix(dark,mid,clamp(t*1.7));
    c=mix(c,light,clamp((t-.39)*1.4));
    if (!isGold) {
      const b=Math.sin(u*19+Math.cos(v*TAU)*2.4)*Math.cos(u*11-Math.sin(v*TAU)*1.2);
      c=mix(c,[.06,.095,.13],smoothStep(.31,.63,b)*.85*smoothStep(.12,.24,u)*(1-smoothStep(.73,.9,u)));
    }
    return c;
  };
  const girth=u=> {
    const body=Math.pow(Math.sin(PI*Math.pow(clamp(u,.002, .998),.78)),.63);
    return body*.89 + .11*smoothStep(.68,.95,u);
  };
  const surface=(u,v,offset=0)=>{
    const a=v*TAU,g=girth(u)+offset;
    return [(0.47-u*.94)*len, Math.sin(a)*height*g*(Math.sin(a)>0?1.09:.90), Math.cos(a)*width*g];
  };
  patch(42,24,(u,v)=>surface(u,v),(u,v)=>koiColor(u,v));
  // A closed caudal peduncle bridges the rounded hull and the twisted fan.
  // Its overlap stays visible even when the fan is nearly edge-on.
  patch(14,16,(u,v)=>{
    const a=v*TAU,g=.24*(1-u)+.10*u;
    return [(-.382-u*.171)*len,Math.sin(a)*height*g,Math.cos(a)*width*(g+.035)];
  },(u,v)=>koiColor(.89+.08*u,v));
  patch(24,22,(u,v)=>{
    const k=(v-.5)*2,fork=1-.37*Math.exp(-k*k*7)*Math.pow(u,1.65);
    const y=k*height*(.14+1.32*Math.pow(u,.83)) + .045*height*Math.sin(k*TAU+u*5)*u;
    const z=.035*width*Math.sin(k*PI*9)*u + .12*width*Math.sin(u*PI)*k;
    // A gentle progressive twist opens the caudal fan in the overhead view
    // without separating its root from the body or changing fish-space X.
    const twist=(angleOffset>PI?-1:1)*.96*smoothStep(.04,.82,u);
    return [(-.421-u*.46*fork)*len,y*Math.cos(twist)-z*Math.sin(twist),y*Math.sin(twist)+z*Math.cos(twist)];
  },(u,v)=>koiColor(u,v,true));
  for(const side of [-1,1]){
    patch(17,13,(u,v)=>{
      const k=(v-.5)*2,env=Math.sin(u*PI*.83);
      return [( .22-u*.35+k*.105*env)*len,
        -.17*height + height*(-.31*u+k*.42*env),
        side*width*(.50+1.78*u+.12*Math.sin(k*PI*6)*u)];
    },(u,v)=>koiColor(u,v,true));
    patch(12,10,(u,v)=>{
      const k=(v-.5)*2;
      return [(-.08-.19*u+.075*k*Math.sin(PI*u))*len,-height*(.4+.7*u),side*width*(.17+.72*u)];
    },(u,v)=>koiColor(u,v,true));
  }
  patch(22,9,(u,v)=>{
    const x=(.12-.49*u)*len;
    const ub=(.47-x/len)/.94;
    return [x,height*girth(ub)*.92+v*height*(.15+.56*Math.sin(PI*u)),.05*width*Math.sin(u*PI*8)*v];
  },(u,v)=>koiColor(u,v,true));
  const orb=(pos,sz,col)=>patch(10,12,(u,v)=>{
    const a=u*PI,b=v*TAU;return [pos[0]+sz[0]*Math.sin(a)*Math.cos(b),pos[1]+sz[1]*Math.cos(a),pos[2]+sz[2]*Math.sin(a)*Math.sin(b)];
  },()=>col);
  // Rounded, readable eye sockets and dark pupils on both shoulders of the head.
  for (const side of [-1,1]) {
    const a=side>0?.13:.37;
    const root=surface(.16,a,.025);
    orb(root,[.067*len,.16*height,.16*width],isGold?[.54,.22,.04]:[.39,.46,.53]);
    const pupil=add(root,[.012*len,.10*height,side*.06*width]);
    orb(pupil,[.042*len,.12*height,.11*width],[.012,.015,.018]);
    orb(add(pupil,[.013*len,.07*height,side*.045*width]),[.013*len,.045*height,.04*width],[.92,.95,.98]);
    // Gill arc and short barbels are actual connected shapes, not glowing marks.
    patch(16,3,(u,v)=>{const a=side>0?.05+.28*u:.45-.28*u;return surface(.28+.045*Math.sin(u*PI)+(v-.5)*.012,a,.012);},()=>dark);
    patch(12,5,(u,v)=>{
      const a=v*TAU;return [.445*len+.06*len*Math.sin(u*PI*.75),-.08*height-.17*height*u,side*(.09*width+.38*width*u)+.012*Math.cos(a)];
    },()=>mix(mid,light,.43));
  }
  // Muzzle/mouth with a smooth dark seam on the front.
  patch(14,4,(u,v)=>surface(.018+(v-.5)*.010,.07+.37*u,.007),()=>dark);
}

/* ==================== 3. SCULPTED 3D ABYSSAL JELLYFISH (kinds 6, 7, 8) ==================== */
function buildJellyfish(mesh, ch) {
  const rand = rng(ch.seed);
  const bellY = 0.72;

  /* 1. Outer Translucent Ribbed Umbrella Bell Dome (kind = 6) */
  mesh.patch(26, 40, (u, v) => {
    const phi = u * PI * 0.56;
    const az = v * TAU;
    const rib = 1.0 + 0.021 * Math.cos(az * 16.0) * Math.pow(Math.sin(phi), 1.4);
    const scallop = 0.028 * Math.cos(az * 16.0) * Math.pow(u, 4.0);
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
      const wid = (0.11 * (1 - u * 0.72) + 0.022 * Math.sin(u * 18.0+a));
      const px = bx + Math.cos(az + 0.5 * u) * (u * 0.20) - Math.sin(az) * (k * wid) + ruff;
      const pz = bz + Math.sin(az + 0.5 * u) * (u * 0.20) + Math.cos(az) * (k * wid);
      const py = bellY + 0.10 - u * 2.18;
      return [px, py, pz];
    }, (u, v) => mix([0.46, 0.12, 0.66], [0.98, 0.64, 0.94], clamp(0.25 + Math.abs(v - 0.5) * 1.3 + (1 - u) * 0.25, 0, 1)), () => [bx, bellY, bz], 0.75 + a * 0.12, 7, [1, 1]);
  }

  /* 4. Twenty-Four Gossamer Flowing Rim Tentacles (kind = 7) */
  for (let k = 0; k < 24; k++) {
    const az = (k / 24) * TAU + (rand() - 0.5) * 0.08;
    const rad = 1.15 + (rand() - .5)*.045;
    const len = 1.65 + rand() * 0.95;
    const phase = rand() * TAU;
    const bx = Math.cos(az) * rad, bz = Math.sin(az) * rad;
    const isViolet = k % 3 === 0;
    mesh.patch(20, 3, (u, v) => {
      const s = (v - 0.5) * (0.035 + 0.009*Math.sin(k*3)) * (1 - u * 0.85);
      const sway = Math.sin(u * 5.2 + phase) * 0.10 * u;
      const x = bx * (1 - u * 0.18) + sway - Math.sin(az) * s;
      const z = bz * (1 - u * 0.18) + Math.cos(u * 4.4 + phase) * 0.08 * u + Math.cos(az) * s;
      const y = bellY - 0.14 - u * len;
      return [x, y, z];
    }, (u) => isViolet
      ? mix([0.36, 0.16, 0.78], [0.92, 0.62, 1.0], 1 - u * 0.72)
      : mix([0.08, 0.34, 0.72], [0.58, 0.94, 1.0], 1 - u * 0.72),
      () => [bx, bellY - 0.14, bz], 0.85 + (k / 24) * 0.55, 7, [1, 1]);
  }
}

/* ==================== 4. SCULPTED 3D RISING PHOENIX (kinds 1, 9) ==================== */
function buildPhoenix(mesh, ch) {
  const pal=[[.19,.018,.008],[.82,.18,.023],[.96,.57,.13]];
  const shade=(u,v)=>mix(mix(pal[0],pal[1],.5+.35*Math.sin(PI*v)),pal[2],.22+.36*(1-u));
  const core=[.05,.12,.10];
  // A layered, three-quarter anatomical body: full chest, S-neck, head and beak.
  sphere(mesh, core,[.30,.58,.29], [pal[0],pal[1]], .08,[0,-.45,0],2,[19,18]);
  sphere(mesh,[.09,.42,.13],[.20,.35,.20],[pal[0],pal[2]],.14,core,2,[14,14]);
  const neck=stem(mesh,[.07,.36,.10],[.22,.98,.15],-.15,.18,.13,22,12,pal);
  sphere(mesh,[.23,.96,.15],[.19,.19,.15],[pal[0],pal[2]],.20,[.1,.50,.1],2,[14,14]);
  mesh.patch(13,12,(u,v)=>{
    const a=v*TAU,r=.08*Math.pow(1-u,.75);
    return [.31+.29*u,.94-.09*u*u+r*Math.cos(a),.17+r*Math.sin(a)];
  },(u)=>mix([.53,.16,.02],[1,.65,.19],u),()=>[.31,.94,.17],.22,1);
  for(const side of [-1,1]){
    const e=[.28,.99,.15+side*.125];
    sphere(mesh,e,[.048,.048,.024],[[.015,.01,.009],[.055,.025,.012]],.23,e,2,[9,8]);
    sphere(mesh,add(e,[.013,.018,side*.021]),[.013,.013,.01],[[.8,.42,.08],[1,.86,.38]],.26,e,2,[6,6]);
  }
  for(let i=0;i<5;i++){
    const angle=i*.20-.2;
    petal(mesh,[.17,.99,.08-i*.02],.54,.3,-.3,{angle:1.55+angle,len:.70-i*.042,width:.10,shape:'point',cup:-.48,twist:.35,res:[14,6]},pal,.30+i*.09,ch.seed+i);
  }
  // Feather rachis and cupped surface, each connected to a common anatomical root.
  const feather=(root,tip,width,lag,kind,seed)=>{
    const r=rng(seed),phase=r()*TAU;
    const delta=sub(tip,root), side=norm([-delta[1],delta[0],0]);
    const path=(u)=>add(mix(root,tip,u),[.045*Math.sin(u*PI)*Math.sin(phase),.12*Math.sin(u*PI),-.11*Math.sin(u*PI)]);
    mesh.patch(20,9,(u,v)=>{
      const k=v*2-1,env=Math.pow(Math.sin(PI*u),.66)*(1-.24*u);
      const serr=1+.055*Math.sin(PI*u*21+phase);
      return add(path(u),add(mul(side,k*width*env*serr),[0,0,.08*env*(1-k*k)+.028*Math.sin(u*PI*22)*Math.abs(k)*env]));
    },(u,v)=>{
      const k=Math.abs(v*2-1);
      const t=clamp(.21+.49*(1-u)+.13*(1-k)+.08*Math.sin(u*PI*23+phase));
      return mix(mix(pal[0],pal[1],t),pal[2],.18+.27*(1-k)*Math.sin(PI*u));
    },()=>root,lag,kind,[1,1]);
  };
  for(let i=0;i<9;i++){
    const k=(i-4)/4;
    feather([k*.085,-.35,-.10],[k*.65+.11*Math.sin(i*2),-2.06+.42*Math.abs(k),-.22+.18*Math.cos(i)],.12+.028*Math.sin(i),.37+i*.075,1,ch.seed+100+i);
  }
  for(const side of [-1,1]){
    const bias=side===1?.15:-.04;
    // Elbow/humerus covert mass gives believable joint, feather layers and thickness.
    sphere(mesh,[side*.26,.36,-.015],[.29,.22,.19],[pal[0],pal[1]],.29,[side*.10,.30,0],2,[13,12]);
    for(let f=0;f<15;f++){
      const q=f/14;
      const root=[side*(.17+.79*Math.sin(q*PI*.65)), .38+.50*Math.sin(q*PI*.80),-.08-.06*q];
      const tip=[side*(.91+1.38*Math.sin(q*PI*.85)), .11+1.57*Math.cos(q*PI*.76)+bias, -.22-.20*q+side*.08*q];
      feather(root,tip,.17-.04*q,.55+q*.44,9,ch.seed+f*31+side*100);
    }
    for(let f=0;f<11;f++){
      const q=f/10;
      const root=[side*(.14+.37*q),.31+.50*q,-.015+.03*q];
      const tip=[side*(.55+1.20*q),.02+.83*q+bias,.09-.09*q];
      feather(root,tip,.115,.38+q*.28,9,ch.seed+500+f*29+side*100);
    }
    for(let f=0;f<8;f++){
      const q=f/7;
      feather([side*.09,.26+.26*q,.25],[side*(.26+.63*q),.17+.48*q,.31-.08*q],.075,.35+q*.25,9,ch.seed+800+f+side*50);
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

  sphere(mesh,[0,.25,.12],[.115,.28,.115],[[.025,.04,.06],[.18,.31,.36]],.17,[0,.10,.08],2,[14,12]);
  sphere(mesh,[0,.51,.12],[.095,.12,.095],[[.025,.04,.06],[.13,.24,.32]],.19,[0,.25,.08],2,[12,10]);
  for(let i=0;i<7;i++) {
    const r=.075*(1-i*.072);
    sphere(mesh,[0,-.10-i*.10,.10],[r,.077,r],[[.025,.04,.075],[.16,.24,.33]],.22+i*.024,[0,.1,.08],2,[8,8]);
  }
  for(const side of [-1,1]) sphere(mesh,[side*.071,.545,.15],[.035,.042,.039],[[.008,.012,.022],[.03,.08,.12]],.24,[0,.5,.12],2,[8,8]);
  /* 2. High-Density Sculpted Forewings & Hindwings with Raised Crystalline Venation (kind = 9) */
  for (const side of [-1, 1]) {
    /* Forewing */
    mesh.patch(24, 20, (u, v) => {
      const ang = lerp(-0.40, 1.18, v);
      const env = Math.pow(Math.sin(clamp(v * 1.02, 0.03, 0.97) * PI), 0.48);
      const scallop = 1.0 + 0.045 * Math.sin(v * PI * 9.0) * Math.pow(u, 2.0);
      const reach = (0.58 + 1.34 * env) * scallop;
      const r = 0.025 + u * reach;
      const x = side * Math.cos(ang) * r;
      const y = 0.12 + Math.sin(ang) * r * 1.06;
      /* Subtle 3D camber + raised radial crystal veins */
      const veinRidge = 0.022 * Math.pow(0.5 + 0.5 * Math.cos(v * PI * 14.0), 6.0) * u;
      const z = 0.06 + 0.12 * Math.sin(u * PI) * env + veinRidge;
      return [x, y, z];
    }, (u, v) => {
      const vein = Math.pow(0.5 + 0.5 * Math.cos(v * PI * 14.0), 10.0);
      const outerRim = Math.pow(u, 6.0);
      const darkMargin = smoothStep(0.86, 0.98, u);
      const t = clamp(0.18 + (1 - u) * 0.42 + vein * 0.44 + outerRim * 0.36 - darkMargin * 0.32, 0.06, 1.0);
      return mix(mix([.018,.05,.22],[.08,.48,.76],t),[.014,.022,.048],darkMargin*.95);
    }, () => [side * 0.025, 0.12, 0.06], 0.32, 9, [1, 1]);

    /* Hindwing */
    mesh.patch(20, 16, (u, v) => {
      const ang = lerp(-1.45, -0.23, v);
      const env = Math.pow(Math.sin(clamp(v, 0.02, 0.98) * PI), 0.72);
      const scallop = 1.0 + 0.055 * Math.sin(v * PI * 7.0) * Math.pow(u, 2.0);
      const reach = (0.42 + 0.98 * env) * scallop;
      const r = 0.025 + u * reach;
      const x = side * Math.cos(ang) * r;
      const y = 0.07 + Math.sin(ang) * r * 1.04;
      const veinRidge = 0.018 * Math.pow(0.5 + 0.5 * Math.cos(v * PI * 10.0), 6.0) * u;
      const z = 0.02 + 0.09 * Math.sin(u * PI) * env + veinRidge;
      return [x, y, z];
    }, (u, v) => {
      const vein = Math.pow(0.5 + 0.5 * Math.cos(v * PI * 10.0), 10.0);
      const outerRim = Math.pow(u, 6.0);
      const t = clamp(0.16 + (1 - u) * 0.38 + vein * 0.42 + outerRim * 0.34, 0.06, 1.0);
      return mix(mix([.025,.07,.22],[.08,.51,.81],t),[.015,.024,.05],smoothStep(.84,.98,u)*.94);
    }, () => [side * 0.025, 0.07, 0.02], 0.52, 9, [1, 1]);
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
      sphere(mesh, to, [0.017 * s, 0.029 * s, 0.016 * s], shade, delay + 0.85, from, 2, [7,6]);
    }
  };

  switch (ch.type) {
    case 'rose': {
      // Seven staggered layers: guards curl outward, middle petals overlap,
      // smaller upright petals wrap a compact spiral heart.
      const rings=[
        [6,1.13,-.30,.42,1.69],
        [6,.98,-.255,.54,1.83],
        [5,.83,-.185,.64,1.80],
        [5,.66,-.115,.70,1.81],
        [4,.49,-.025,.73,1.89],
        [3,.335,.065,.73,1.92],
        [3,.205,.145,.60,2.02]
      ];
      for(let l=0;l<rings.length;l++){
        const [n,outer,height,depth,span]=rings[l];
        for(let j=0;j<n;j++){
          const a=phase+j*TAU/n+l*golden*.56+(rr()-.5)*.095;
          shell(mesh,p,s,rx,ry,a,outer*(.94+rr()*.10),.027*(1-l/8),
            height+(rr()-.5)*.052,PI/n*span*(.95+rr()*.10),
            depth*(.95+rr()*.105),.033, pal,
            delay+(rings.length-1-l)*.21+(j/n)*.16,
            ch.seed+index*1371+l*811+j*91,l<3?[32,24]:[26,19]);
        }
      }
      sphere(mesh,local([0,0,.24]),[s*.062,s*.062,s*.16],[pal[0],pal[1]],delay+.18,p,2,[10,9]);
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
      ring(6, { len: 0.96, radial: 0.04, width: 0.079, shape: 'spider', ruffle: 0.05, closedCurl: 1.25, res: [16, 6] }, 0.05, 0, 0.25);
      ring(6, { len: 0.82, radial: 0.03, width: 0.065, shape: 'spider', ruffle: 0.055, height: 0.06, closedCurl: 1.30, res: [14, 6] }, 0.22, PI / 6, 0.25);
      stamens(16, 1.13, 0.78, [[0.92, 0.86, 0.74], [1.0, 0.98, 0.92]], crimsonFil, 0.0075);
      sphere(mesh, local([0, 0, 0.04]), [0.09 * s, 0.09 * s, 0.07 * s], [[0.45, 0.04, 0.06], [0.98, 0.24, 0.30]], delay, p, 2, [7, 6]);
      break;
    }

    case 'moonflower': {
      // Continuous five-lobed trumpet, not overlapping flat rosette petals.
      const form=(u,v,open)=>{
        const a=v*TAU+phase;
        const lobe=.94+.052*Math.cos(a*5-phase*5)+.012*Math.sin(a*11+phase);
        const flare=.055+1.16*Math.pow(u,1.4)*lobe;
        const r=lerp(.045+.14*u,flare,open);
        const zOpen=-.14+.63*Math.pow(u,.73)-.08*Math.pow(u,6)+.085*Math.cos(a*5-phase*5)*Math.pow(u,2);
        const zClose=-.14+.92*u;
        return local([Math.cos(a)*r,Math.sin(a)*r,lerp(zClose,zOpen,open)]);
      };
      const tone=(u,v)=>{
        const rib=.07*Math.pow(.5+.5*Math.cos(v*TAU*10),4);
        return mix(mix([.11,.23,.25],[.54,.66,.73],smoothStep(.05,.55,u)),[.78,.86,.87],smoothStep(.30,.94,u)*(.90+rib));
      };
      mesh.patch(35,80,(u,v)=>form(u,v,1),tone,(u,v)=>form(u,v,0),delay,0);
      sphere(mesh,local([0,0,-.025]),[.068*s,.068*s,.14*s],[[.10,.24,.18],[.62,.68,.30]],delay+.52,p,2,[10,9]);
      stamens(5,.12,.34,[[.36,.48,.30],[.78,.75,.46]],nightBlade,.0065);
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
    const line = stem(mesh, base, tip, -0.42 + 0.84 * random(), 0.05 + k * 0.022, 0.016, 12, 6);
    if (k % 2 === 0) {
      leaf(mesh, line(0.30), k % 4 ? 2.55 : 0.61, 0.50, 0.065, 0.08, 0.45 + k * 0.025);
    }
    for (let i = 0; i < 12; i++) {
      const u = 0.56 + i * 0.036 + (random()-.5)*.012;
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
        sphere(mesh,p,[.033+random()*.010,.057+random()*.020,.037+random()*.010],colors,flDelay,cloudPos,2,[4,5]);
        if ((i + j) % 2 === 0) {
          const lobe = [p[0] + Math.cos(a) * 0.026, p[1] + 0.026, p[2] + Math.sin(a) * 0.026];
          mesh.gem(lobe, [0.022, 0.034, 0.026], colors, flDelay + 0.16, cloudPos, 2);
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
    buildKoi3D(mesh, 2.05, 0.30, 0.36, 0.96, 0.25 + PI, 0.0, 'silver', 0.35);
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

  if(ch.type==='sakura'){
    const wood=[[.085,.035,.025],[.27,.13,.075],[.47,.25,.16]];
    const base=[-1.25,-2.12,-.12], end=[.34,1.58,-.12];
    const trunk=stem(mesh,base,end,-.55,.05,.082,30,11,wood);
    ch.heads.forEach((head,i)=>{
      const [x,y,z]=head;
      const t=clamp((y+1.85)/3.6-.12+(i%3)*.04,.22,.95);
      const start=trunk(t),tip=[x,y-.058,z-.048];
      const path=stem(mesh,start,tip,(i%2?-.28:.22),.15+i*.06,.025+head[3]*.009,17,7,wood);
      const bud=path(.77);
      if(i%3===0) sphere(mesh,add(bud,[.035,.06,.025]),[.065,.095,.06],[[.34,.065,.16],[.87,.36,.53]],.61+i*.08,bud,2,[10,8]);
      if(i%4===1) leaf(mesh,path(.48),i%2?2.5:.35,.33,.085,.045,.7+i*.06,.1,blade);
      flower(mesh,ch,head,i);
    });
    return mesh.array();
  }

  /* Botanical Chapters (Rose, Spider Lily, Moonflower, Sakura, Lotus & 5-Koi Sanctuary) */
  const leafPal = ch.type === 'moonflower' ? nightBlade : blade;
  const stemBaseDelay = 0.06;

  ch.heads.forEach((head, i) => {
    const [x, y, z] = head;
    const base = ch.type==='moonflower' ? [i===0?-.20:(i===1?-1.12:1.02),-2.20,-.10+i*.035] : ch.type==='lotus_koi' ? [x*.82,-.92,z-.28] : [(i - (ch.heads.length - 1) / 2) * 0.17, ch.type === 'spider_lily' ? -1.72 : -2.44, (i % 2) * 0.15 - 0.06];
    const tip = [x, y - 0.05, z - 0.032];
    const sDelay = stemBaseDelay + i * (ch.type === 'sakura' ? 0.055 : 0.12);
    const path = stem(mesh, base, tip, (i % 2 ? -1 : 1) * (0.20 + 0.30 * r()), sDelay, ch.type === 'sakura' ? 0.028 : ch.type==='rose'?.046:.032, 16, 7, leafPal);

    if(ch.type==='rose'){
      for(let k=0;k<4;k++){
        const base=path(.18+k*.125),side=k%2?1:-1;
        mesh.patch(13,7,(u,v)=>{
          const a=v*TAU,rad=.034*Math.pow(1-u,.85);
          return [base[0]+side*.115*u+rad*Math.cos(a),base[1]+.04*u-.105*u*u,
            base[2]+rad*Math.sin(a)];
        },(u)=>mix(blade[1],blade[2],.32+.30*u),()=>base,sDelay+.22+k*.15,1);
      }
    }
    const leafCount = ch.type === 'rose' ? 2 : ch.type === 'spider_lily' ? 1 : ch.type === 'sakura' ? 1 : ch.type === 'moonflower' ? (i===0?2:1) : ch.type==='lotus_koi'?0:3;
    for (let j = 0; j < leafCount; j++) {
      const t = (ch.type==='rose'?.24+.24*j:ch.type==='moonflower'?.19+.20*j:.30+.26*j) + (r() - 0.5) * 0.04;
      const start = path(t), left = (i + j) % 2 === 0;
      leaf(
        mesh, start,
        ch.type==='rose'?(left?2.85-r()*.14:.24+r()*.16):(left ? 2.58 - r() * 0.48 : 0.52 + r() * 0.36),
        (ch.type === 'moonflower' ? 0.78 : ch.type === 'rose' ? 1.03 : 0.60) + r() * 0.42,
        (ch.type === 'moonflower' ? 0.24 : ch.type === 'rose' ? 0.25 : 0.135) + r() * 0.06,
        0.07 + 0.06 * r(),
        sDelay + 0.40 + j * 0.14,
        0.10 * (left ? -1 : 1),
        leafPal, ch.type==='rose'
      );
    }
    flower(mesh, ch, head, i);
  });

  if(ch.type==='moonflower'){
    // A fine 3D orbital lattice framing the trumpet, independent of the petals.
    for(let ring=0;ring<2;ring++)mesh.patch(180,4,(u,v)=>{
      const a=u*TAU,b=v*TAU,r=1.42+ring*.075+.009*Math.cos(b);
      return [r*Math.cos(a),.54+r*Math.sin(a),-.29+.009*Math.sin(b)];
    },(u,v)=>[.24+ring*.08,.37+ring*.08,.61+ring*.06],()=>[0,.54,-.29],.40+ring*.22,1);
    const vPal=nightBlade;
    for(const side of [-1,1]){
      const phase=side>0?.22:0;
      const curve=t=>[side*(1.01+.65*Math.sin(t*PI)+.043*Math.sin(t*TAU*2+phase)), -1.70+3.45*t,-.26+.12*Math.cos(t*PI*2)];
      mesh.patch(44,7,(u,v)=>{let c=curve(u),a=v*TAU;return [c[0]+.024*Math.cos(a),c[1],c[2]+.024*Math.sin(a)];},(u,v)=>mix(vPal[0],vPal[2],.3+.26*Math.sin(v*TAU)**2),u=>curve(u*.08),.08+phase,1);
      for(let i=0;i<6;i++){const t=.12+i*.151,st=curve(t),a=(i%2?-.25:2.8)+(side===1?PI:0);leaf(mesh,st,a,.35+.08*Math.sin(i*2),.13,.07,.32+i*.18,.13,vPal);}
    }
  }
  if (ch.wrapStyle && ch.wrapStyle !== 'none') wrap(mesh, ch);

  if (ch.type === 'lotus_koi') {
    // Circular lily pads, slit at the stem and scalloped at the rim, on a distinct water plane.
    const pads=[[-1.0,-.99,.00,.58],[.96,-1.00,-.28,.63],[-.15,-1.07,-.74,.52],[.30,-1.07,.60,.43]];
    for (let i=0;i<pads.length;i++) {
      const [x,y,z,r]=pads[i];
      const f=(u,v)=>{const a=.12+v*(TAU-.24)+i*.6, radius=r*u*(1+.035*Math.sin(a*10)+.023*Math.cos(a*7));return [x+Math.cos(a)*radius,y+.035*Math.sin(a*6)*u*u,z+Math.sin(a)*radius];};
      mesh.patch(15,42,f,(u,v)=>mix([.055,.15,.055],[.25,.49,.15],.50+.26*Math.sin(v*TAU*12)**2+.15*u),()=>[x,y,z],.45+i*.16,1);
    }
    for (let k=0;k<5;k++) buildKoi3D(mesh,.74,.095,.115,1.64+(k%2)*.12,(k/5)*TAU,-1.24-.055*(k%2),'gold',1.0+k*.16);

  }

  return mesh.array();
}

globalThis.BotanicalGeometry = { build, clamp, lerp, rng, TAU };
})();
