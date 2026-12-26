/* Herbarium of Light — Vol. III Realistic 3D Curved Book Page-Flip Engine.
   Inextensible 26x16 WebGL flexible paper curl with diagonal corner lead,
   per-pixel gallery lighting, specular curl sheen, dynamic cast shadows,
   interactive hover corner peel, and physical drag-to-turn. */
(() => {
'use strict';

const PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/* ==================== 1. WEBGL SHADERS FOR CURVED PAGE & DYNAMIC CAST SHADOW ==================== */
const leafVS = `
precision mediump float;
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUv;
varying vec3 vNormal;
varying vec2 vUv;
varying float vHeight;
void main() {
  float D = 3.45;
  float proj = D / (D - aPos.z);
  gl_Position = vec4(aPos.x * proj, aPos.y * proj, -aPos.z * 0.25, 1.0);
  vNormal = aNormal;
  vUv = aUv;
  vHeight = aPos.z;
}
`;

const leafFS = `
precision mediump float;
uniform sampler2D uFront;
uniform sampler2D uBack;
uniform float uDir;
uniform float uProgress;
varying vec3 vNormal;
varying vec2 vUv;
varying float vHeight;

void main() {
  bool frontFace = gl_FrontFacing;
  /* Compute UV so text ALWAYS reads left-to-right on both sides of the turning sheet */
  vec2 uv;
  if (uDir > 0.0) {
    uv = frontFace ? vec2(vUv.x, vUv.y) : vec2(1.0 - vUv.x, vUv.y);
  } else {
    uv = frontFace ? vec2(1.0 - vUv.x, vUv.y) : vec2(vUv.x, vUv.y);
  }

  vec4 tex = frontFace ? texture2D(uFront, uv) : texture2D(uBack, uv);
  vec3 N = normalize(vNormal);
  if (!frontFace) N = -N;

  /* Overhead museum gallery key light + warm bounce */
  vec3 L = normalize(vec3(-0.24, 0.34, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);

  float ndotl = max(dot(N, L), 0.0);
  float wrapDiff = 0.56 + 0.44 * ndotl;

  /* Subtle warm paper sheen gliding across the curved belly of the leaf */
  float curlActive = sin(clamp(uProgress, 0.0, 1.0) * 3.14159);
  float spec = pow(max(dot(N, H), 0.0), 16.0) * 0.16 * curlActive;

  /* Natural spine gutter occlusion (matches book center spine crease) */
  float gutter = 0.76 + 0.24 * smoothstep(0.0, 0.14, vUv.x);

  /* Crisp warm gilded edge thickness highlight as the outer edge swings through light */
  float edgeRim = smoothstep(0.988, 1.0, vUv.x) * 0.24 * curlActive;

  vec3 col = tex.rgb * wrapDiff * gutter + vec3(1.0, 0.96, 0.89) * (spec + edgeRim);
  gl_FragColor = vec4(col, 1.0);
}
`;

const shadowVS = `
precision mediump float;
attribute vec2 aPos;
varying vec2 vPos;
void main() {
  vPos = aPos;
  gl_Position = vec4(aPos, 0.9, 1.0);
}
`;

const shadowFS = `
precision mediump float;
uniform float uProgress;
uniform float uDir;
varying vec2 vPos;

void main() {
  float p = clamp(uProgress, 0.0, 1.0);
  float arc = sin(p * 3.14159);
  if (arc < 0.002) discard;

  /* Signed horizontal coordinate in turning direction: +1 = start side, -1 = landing side */
  float sx = vPos.x * uDir;

  /* Edge X position of the turning page projected onto the flat spread */
  float edgeX = cos(p * 3.14159);

  /* 1. Soft shadow cast onto the START side underneath the lifting page */
  float underLift = 0.0;
  if (sx > 0.0) {
    float span = max(0.08, edgeX);
    float distFromSpine = clamp(sx / span, 0.0, 1.0);
    float liftFade = smoothstep(0.0, 0.55, 1.0 - p);
    underLift = (1.0 - distFromSpine * 0.65) * smoothstep(edgeX + 0.22, edgeX - 0.04, sx) * liftFade * 0.44 * arc;
  }

  /* 2. Soft approaching shadow gliding across the LANDING side ahead of the falling leaf */
  float landing = 0.0;
  if (sx < 0.0) {
    float landX = -sx; /* 0 at spine -> 1 at outer landing edge */
    float reach = max(0.12, -edgeX + 0.32 * arc);
    float band = smoothstep(reach + 0.24, max(0.0, reach - 0.28), landX);
    float settle = smoothstep(0.18, 0.58, p) * smoothstep(1.0, 0.84, p);
    landing = band * settle * 0.52;
  }

  /* 3. Deepened spine crease shadow while page stands upright near 90 deg */
  float spineShadow = exp(-abs(sx) * 14.0) * arc * 0.42;

  float alpha = clamp(underLift + landing + spineShadow, 0.0, 0.68);
  gl_FragColor = vec4(0.02, 0.015, 0.025, alpha);
}
`;

const compile = (gl, type, src) => {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || 'Flip shader error');
  return s;
};
const makeProg = (gl, vs, fs) => {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'Flip link error');
  return p;
};

/* ==================== 2. PIXEL-MATCHED OFFSCREEN PAPER PAGE RENDERER ==================== */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function wrapTextLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function renderArchivalPaperCanvas(chapter, index, total, width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  const s = width / 560; /* Reference coordinate scale */

  /* Warm cream archival parchment horizontal gradient matching .paper */
  const bg = ctx.createLinearGradient(0, 0, width, 0);
  bg.addColorStop(0.0, '#d8ccb4');
  bg.addColorStop(0.035, '#f8f2e4');
  bg.addColorStop(0.44, '#f1e9d8');
  bg.addColorStop(0.87, '#e9e0cc');
  bg.addColorStop(1.0, '#bcab91');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  /* Soft corner warmth & subtle horizontal paper fiber lines */
  const hi = ctx.createRadialGradient(width * 0.12, 0, 0, width * 0.12, 0, width * 0.65);
  hi.addColorStop(0, 'rgba(255, 250, 234, 0.45)');
  hi.addColorStop(1, 'rgba(255, 250, 234, 0)');
  ctx.fillStyle = hi;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(105, 89, 60, 0.028)';
  ctx.lineWidth = Math.max(1, s);
  for (let y = 0; y < height; y += Math.max(4, Math.round(5 * s))) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y + 18 * s);
    ctx.stroke();
  }

  const padL = 56 * s;
  const padR = 52 * s;
  const padT = 40 * s;
  const contentW = width - padL - padR;
  const num = String(index + 1).padStart(2, '0');
  const tot = String(total).padStart(2, '0');

  /* Header row: CHAPTER X + NO. 01 / 10 */
  ctx.strokeStyle = '#777e71';
  ctx.lineWidth = Math.max(1, s);
  ctx.beginPath();
  ctx.moveTo(padL, padT + 5 * s);
  ctx.lineTo(padL + 28 * s, padT + 5 * s);
  ctx.stroke();

  ctx.fillStyle = '#546153';
  ctx.font = `600 ${Math.round(10 * s)}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(`CHAPTER ${ROMAN[index] || (index + 1)}`, padL + 38 * s, padT);

  ctx.fillStyle = '#7c7465';
  ctx.font = `500 ${Math.round(9.5 * s)}px ui-monospace, monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(`NO. ${num} / ${tot}`, width - padR, padT);

  /* Latin subtitle */
  let y = padT + 38 * s;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#73685a';
  ctx.font = `italic ${Math.round(17 * s)}px Georgia, serif`;
  ctx.fillText(chapter.latin, padL, y);
  y += 24 * s;

  /* Large Serif Display Title */
  ctx.fillStyle = '#161915';
  const titleSize = Math.round(clamp(width * 0.125, 36 * s, 72 * s));
  ctx.font = `400 ${titleSize}px Georgia, "Times New Roman", serif`;
  ctx.fillText(chapter.name, padL, y);
  y += titleSize * 1.16;

  /* Epigraph */
  ctx.fillStyle = '#464d44';
  ctx.font = `italic ${Math.round(20 * s)}px Georgia, serif`;
  ctx.fillText(chapter.line, padL, y);
  y += 34 * s;

  /* Description */
  ctx.fillStyle = '#515349';
  ctx.font = `400 ${Math.round(13.5 * s)}px -apple-system, BlinkMacSystemFont, sans-serif`;
  const descLines = wrapTextLines(ctx, chapter.description, Math.min(contentW, 390 * s));
  for (const ln of descLines) {
    ctx.fillText(ln, padL, y);
    y += 22 * s;
  }

  /* Botanical Blueprint Study (exact same sketchStudy!) */
  const studySpace = height - y - 138 * s;
  if (studySpace > 95 * s && typeof sketchStudy === 'function') {
    const studyCanvas = document.createElement('canvas');
    sketchStudy(studyCanvas, chapter);
    const drawH = Math.min(124 * s, studySpace - 24 * s);
    const drawW = Math.min(contentW, drawH * (640 / 236));
    const syPos = y + 10 * s;

    ctx.strokeStyle = 'rgba(154, 144, 124, 0.28)';
    ctx.lineWidth = Math.max(1, s);
    ctx.beginPath();
    ctx.moveTo(padL, syPos); ctx.lineTo(width - padR, syPos);
    ctx.stroke();

    ctx.drawImage(studyCanvas, padL + (contentW - drawW) * 0.5, syPos + 5 * s, drawW, drawH);

    ctx.fillStyle = '#6c6656';
    ctx.font = `500 ${Math.round(10 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(chapter.formula || '', padL + contentW * 0.5, syPos + drawH + 8 * s);
    ctx.textAlign = 'left';

    ctx.beginPath();
    ctx.moveTo(padL, syPos + drawH + 25 * s);
    ctx.lineTo(width - padR, syPos + drawH + 25 * s);
    ctx.stroke();
  }

  /* Bottom Metadata Grid */
  const metaY = height - 102 * s;
  ctx.strokeStyle = 'rgba(154, 144, 124, 0.45)';
  ctx.lineWidth = Math.max(1, s);
  ctx.beginPath();
  ctx.moveTo(padL, metaY); ctx.lineTo(width - padR, metaY);
  ctx.stroke();

  const col2 = padL + contentW * 0.52;
  ctx.fillStyle = '#797567';
  ctx.font = `600 ${Math.round(9 * s)}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillText('GEOMETRY', padL, metaY + 12 * s);
  ctx.fillText('CHOREOGRAPHY', col2, metaY + 12 * s);

  ctx.fillStyle = '#2b3129';
  ctx.font = `400 ${Math.round(13.5 * s)}px Georgia, serif`;
  ctx.fillText(chapter.geometry, padL, metaY + 28 * s);
  ctx.fillText(chapter.motion, col2, metaY + 28 * s);

  /* Footer */
  const footY = height - 30 * s;
  ctx.fillStyle = '#776f5f';
  ctx.font = `600 ${Math.round(8.5 * s)}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'bottom';
  ctx.fillText('THE LIVING ATLAS', padL, footY);

  ctx.fillStyle = '#4b473e';
  ctx.font = `italic ${Math.round(16 * s)}px Georgia, serif`;
  ctx.textAlign = 'right';
  ctx.fillText(num, width - padR, footY + 2 * s);

  return c;
}

/* ==================== 3. REALISTIC 3D CURVED PAGE-FLIP ENGINE ==================== */
class BookPageFlip {
  constructor(canvas, bookEl) {
    this.canvas = canvas;
    this.bookEl = bookEl;
    this.cols = 26;
    this.rows = 16;
    this.active = false;
    this.paperCache = new Map();
    this.plateCache = new Map();

    this.gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance'
    });

    if (this.gl) {
      try {
        this.initWebGL();
      } catch (err) {
        console.warn('PageFlip WebGL fallback:', err.message);
        this.gl = null;
      }
    }

    if (!this.gl) {
      const clone = canvas.cloneNode(false);
      canvas.replaceWith(clone);
      this.canvas = clone;
      this.ctx2d = clone.getContext('2d');
    }

    /* Pre-allocate vertex & index buffers for 26x16 curved sheet (ZERO GC during flip!) */
    const vertCount = (this.cols + 1) * (this.rows + 1);
    this.verts = new Float32Array(vertCount * 8); /* pos(3) + norm(3) + uv(2) */
    this.pxGrid = new Float32Array(vertCount);
    this.pyGrid = new Float32Array(vertCount);
    this.pzGrid = new Float32Array(vertCount);

    const triCount = this.cols * this.rows * 2;
    this.idxFwd = new Uint16Array(triCount * 3);
    this.idxBwd = new Uint16Array(triCount * 3);
    let ptr = 0;
    const stride = this.cols + 1;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const a = r * stride + c;
        const b = a + 1;
        const d = a + stride;
        const e = d + 1;
        /* Forward winding (x increases with c, y decreases with r) -> front face faces +Z */
        this.idxFwd[ptr] = a; this.idxFwd[ptr + 1] = d; this.idxFwd[ptr + 2] = b;
        this.idxFwd[ptr + 3] = b; this.idxFwd[ptr + 4] = d; this.idxFwd[ptr + 5] = e;
        /* Backward winding (mirrored x) -> flips winding so gl_FrontFacing stays consistent */
        this.idxBwd[ptr] = a; this.idxBwd[ptr + 1] = b; this.idxBwd[ptr + 2] = d;
        this.idxBwd[ptr + 3] = b; this.idxBwd[ptr + 4] = e; this.idxBwd[ptr + 5] = d;
        ptr += 6;
      }
    }

    if (this.gl) {
      const gl = this.gl;
      this.vbo = gl.createBuffer();
      this.iboFwd = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iboFwd);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.idxFwd, gl.STATIC_DRAW);

      this.iboBwd = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iboBwd);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.idxBwd, gl.STATIC_DRAW);
    }

    this.resize();
  }

  initWebGL() {
    const gl = this.gl;
    this.leafProg = makeProg(gl, leafVS, leafFS);
    this.shadowProg = makeProg(gl, shadowVS, shadowFS);

    this.leafAttr = {
      aPos: gl.getAttribLocation(this.leafProg, 'aPos'),
      aNormal: gl.getAttribLocation(this.leafProg, 'aNormal'),
      aUv: gl.getAttribLocation(this.leafProg, 'aUv')
    };
    this.leafUnif = {
      uFront: gl.getUniformLocation(this.leafProg, 'uFront'),
      uBack: gl.getUniformLocation(this.leafProg, 'uBack'),
      uDir: gl.getUniformLocation(this.leafProg, 'uDir'),
      uProgress: gl.getUniformLocation(this.leafProg, 'uProgress')
    };

    this.shadowAttr = gl.getAttribLocation(this.shadowProg, 'aPos');
    this.shadowUnif = {
      uProgress: gl.getUniformLocation(this.shadowProg, 'uProgress'),
      uDir: gl.getUniformLocation(this.shadowProg, 'uDir')
    };

    this.shadowBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const mkTex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    this.frontTex = mkTex();
    this.backTex = mkTex();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  resize() {
    const r = this.bookEl.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.round(r.width * dpr);
    const h = Math.round(r.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.paperCache.clear();
    }
    if (this.gl) this.gl.viewport(0, 0, w, h);
  }

  getPaperCanvas(chapter, index, total) {
    const key = `${chapter.name}_${this.canvas.width}_${this.canvas.height}`;
    if (this.paperCache.has(key)) return this.paperCache.get(key);
    const w = Math.max(320, Math.min(820, Math.round(this.canvas.width * 0.5)));
    const h = Math.max(360, Math.min(1024, this.canvas.height));
    const c = renderArchivalPaperCanvas(chapter, index, total, w, h);
    this.paperCache.set(key, c);
    return c;
  }

  makeFallbackArtCanvas(chapter, index) {
    const c = document.createElement('canvas');
    const w = Math.max(320, Math.min(720, Math.round(this.canvas.width * 0.5)));
    const h = Math.max(360, Math.min(960, this.canvas.height));
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, h * 0.85);
    g.addColorStop(0, chapter.night);
    g.addColorStop(1, '#06070b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const aura = ctx.createRadialGradient(w * 0.5, h * 0.44, 0, w * 0.5, h * 0.44, w * 0.55);
    aura.addColorStop(0, chapter.aura);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(214, 192, 156, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    ctx.fillStyle = 'rgba(232, 214, 202, 0.85)';
    ctx.font = `italic ${Math.round(w * 0.04)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chapter.latin, w * 0.5, h * 0.5);
    ctx.font = `600 ${Math.round(w * 0.022)}px ui-monospace, monospace`;
    ctx.fillStyle = 'rgba(216, 206, 192, 0.65)';
    ctx.fillText(`PLATE ${String(index + 1).padStart(2, '0')}`, w * 0.5, h * 0.5 - w * 0.06);
    return c;
  }

  cachePlateSnapshot(name, sourceCanvas) {
    if (!sourceCanvas) return;
    const copy = document.createElement('canvas');
    copy.width = sourceCanvas.width;
    copy.height = sourceCanvas.height;
    copy.getContext('2d').drawImage(sourceCanvas, 0, 0);
    this.plateCache.set(name, copy);
  }

  getCachedPlate(chapter, index) {
    return this.plateCache.get(chapter.name) || this.makeFallbackArtCanvas(chapter, index);
  }

  setTextures(frontCanvas, backCanvas) {
    this.frontCanvas = frontCanvas;
    this.backCanvas = backCanvas;
    if (!this.gl) return;
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, this.frontTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frontCanvas);
    gl.bindTexture(gl.TEXTURE_2D, this.backTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, backCanvas);
  }

  show() {
    this.active = true;
    this.resize();
    this.canvas.classList.add('active');
  }

  hide() {
    this.active = false;
    this.canvas.classList.remove('active');
    if (this.gl) {
      this.gl.clearColor(0, 0, 0, 0);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    } else if (this.ctx2d) {
      this.ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  /* ==================== 4. INEXTENSIBLE CURVED PAPER PHYSICS GEOMETRY ==================== */
  buildCurvedSheet(progress, dir, peelOriginY = 0.85) {
    const cols = this.cols, rows = this.rows, stride = cols + 1;
    const ds = 1 / cols;

    /* For each horizontal row v (top=0 -> bottom=1), integrate constant-arc-length paper spine->edge */
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const yBase = 1.0 - 2.0 * v;

      /* Diagonal corner lead: corner closest to peelOriginY (thumb at bottom corner!) lifts FIRST */
      const cornerBias = (v - (1.0 - peelOriginY)) * 0.22;
      const archEnv = Math.sin(PI * clamp(progress, 0, 1));

      let rx = 0.0;
      let rz = 0.0;

      const idx0 = r * stride;
      this.pxGrid[idx0] = 0.0;
      this.pyGrid[idx0] = yBase;
      this.pzGrid[idx0] = 0.0;

      for (let c = 1; c <= cols; c++) {
        const s = c * ds;
        /* Local turn progress leads smoothly at the outer bottom corner, vanishes at p=0 & p=1 */
        const pLocal = clamp(progress + cornerBias * archEnv * (0.18 + 0.82 * s), 0.0, 1.0);
        const thetaBase = PI * pLocal;

        /* Authentic flexible paper curl:
           - Early lift (p < 0.5): outer edge curves UPWARD ahead of spine (classic corner peel!)
           - Late settle (p > 0.5): outer edge billows gently above the landing page then settles flat! */
        const sinP = Math.sin(PI * pLocal);
        const cosP = Math.cos(PI * pLocal);
        const bendCoeff = sinP * (0.82 * cosP + 0.26 * sinP);
        /* Clamped inside [0, PI] guarantees z >= 0 (never clips into the book table!) */
        const alpha = clamp(thetaBase + bendCoeff * (s - 0.36), 0.0, PI);

        rx += Math.cos(alpha) * ds;
        rz += Math.sin(alpha) * ds * 0.72; /* Controlled natural arch height */

        /* Subtle vertical curl tuck at lifting bottom corner for unmistakable paper realism */
        const cornerLiftY = 0.032 * sinP * s * s * (v - 0.35);

        const idx = r * stride + c;
        this.pxGrid[idx] = dir * rx;
        this.pyGrid[idx] = yBase + cornerLiftY;
        this.pzGrid[idx] = rz;
      }
    }

    /* Analytical finite-difference 3D normals for silky per-pixel gallery shading */
    let out = 0;
    for (let r = 0; r <= rows; r++) {
      const rPrev = Math.max(0, r - 1), rNext = Math.min(rows, r + 1);
      const v = r / rows;
      for (let c = 0; c <= cols; c++) {
        const cPrev = Math.max(0, c - 1), cNext = Math.min(cols, c + 1);
        const u = c / cols;
        const idx = r * stride + c;

        const iL = r * stride + cPrev, iR = r * stride + cNext;
        const iU = rPrev * stride + c, iD = rNext * stride + c;

        const tx = this.pxGrid[iR] - this.pxGrid[iL];
        const ty = this.pyGrid[iR] - this.pyGrid[iL];
        const tz = this.pzGrid[iR] - this.pzGrid[iL];

        const bx = this.pxGrid[iD] - this.pxGrid[iU];
        const by = this.pyGrid[iD] - this.pyGrid[iU];
        const bz = this.pzGrid[iD] - this.pzGrid[iU];

        /* Normal = cross(B, T) * dir -> points toward +Z when lying flat */
        let nx = (by * tz - bz * ty) * dir;
        let ny = (bz * tx - bx * tz) * dir;
        let nz = (bx * ty - by * tx) * dir;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len; ny /= len; nz /= len;

        this.verts[out++] = this.pxGrid[idx];
        this.verts[out++] = this.pyGrid[idx];
        this.verts[out++] = this.pzGrid[idx];
        this.verts[out++] = nx;
        this.verts[out++] = ny;
        this.verts[out++] = nz;
        this.verts[out++] = u;
        this.verts[out++] = v;
      }
    }
  }

  render(progress, dir = 1, peelOriginY = 0.85) {
    if (!this.active) return;
    if (!this.gl) {
      this.render2DFallback(progress, dir);
      return;
    }

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    /* Pass 1: Dynamic soft cast shadow across underlying book pages */
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.shadowProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
    gl.enableVertexAttribArray(this.shadowAttr);
    gl.vertexAttribPointer(this.shadowAttr, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.shadowUnif.uProgress, progress);
    gl.uniform1f(this.shadowUnif.uDir, dir);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    /* Pass 2: Flexible 3D Curved Page Mesh */
    this.buildCurvedSheet(progress, dir, peelOriginY);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.leafProg);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts, gl.DYNAMIC_DRAW);

    gl.enableVertexAttribArray(this.leafAttr.aPos);
    gl.vertexAttribPointer(this.leafAttr.aPos, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(this.leafAttr.aNormal);
    gl.vertexAttribPointer(this.leafAttr.aNormal, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(this.leafAttr.aUv);
    gl.vertexAttribPointer(this.leafAttr.aUv, 2, gl.FLOAT, false, 32, 24);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.frontTex);
    gl.uniform1i(this.leafUnif.uFront, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.backTex);
    gl.uniform1i(this.leafUnif.uBack, 1);

    gl.uniform1f(this.leafUnif.uDir, dir);
    gl.uniform1f(this.leafUnif.uProgress, progress);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, dir > 0 ? this.iboFwd : this.iboBwd);
    gl.drawElements(gl.TRIANGLES, this.cols * this.rows * 6, gl.UNSIGNED_SHORT, 0);
  }

  /* Clean Canvas 2D curved strip fallback for devices without WebGL */
  render2DFallback(progress, dir) {
    const c = this.ctx2d;
    if (!c || !this.frontCanvas || !this.backCanvas) return;
    const w = this.canvas.width, h = this.canvas.height;
    c.clearRect(0, 0, w, h);

    const p = clamp(progress, 0, 1);
    const arc = Math.sin(PI * p);
    const cx = w * 0.5, halfW = w * 0.5;
    const strips = 24, ds = 1 / strips;

    /* Shadow */
    const shGrad = c.createLinearGradient(cx - halfW * 0.7, 0, cx + halfW * 0.7, 0);
    shGrad.addColorStop(0, 'rgba(0,0,0,0)');
    shGrad.addColorStop(0.5, `rgba(0,0,0,${(0.45 * arc).toFixed(3)})`);
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = shGrad;
    c.fillRect(0, 0, w, h);

    let rx = 0, rz = 0;
    const thetaBase = PI * p;
    const bend = arc * (0.75 * Math.cos(PI * p) + 0.22 * arc);
    const pts = [{ x: 0, z: 0 }];
    for (let i = 1; i <= strips; i++) {
      const s = i * ds;
      const a = clamp(thetaBase + bend * (s - 0.35), 0, PI);
      rx += Math.cos(a) * ds;
      rz += Math.sin(a) * ds * 0.68;
      pts.push({ x: dir * rx, z: rz });
    }

    for (let i = 0; i < strips; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const D = 3.4;
      const x0 = cx + p0.x * (D / (D - p0.z)) * halfW;
      const x1 = cx + p1.x * (D / (D - p1.z)) * halfW;
      const h0 = h * (D / (D - p0.z));
      const h1 = h * (D / (D - p1.z));
      const showingFront = dir > 0 ? (x1 >= x0) : (x1 <= x0);
      const img = showingFront ? this.frontCanvas : this.backCanvas;
      const left = Math.min(x0, x1);
      const sw = Math.max(1, Math.abs(x1 - x0) + 0.8);
      const drawH = (h0 + h1) * 0.5;
      const top = (h - drawH) * 0.5;

      const u0 = i / strips;
      const srcU = (dir > 0 ? (showingFront ? u0 : 1 - (i + 1) / strips) : (showingFront ? 1 - (i + 1) / strips : u0));
      c.drawImage(img, srcU * img.width, 0, img.width / strips, img.height, left, top, sw, drawH);

      const shade = 0.08 + 0.25 * (1 - Math.abs(p1.x - p0.x) / ds);
      c.fillStyle = `rgba(0,0,0,${shade.toFixed(3)})`;
      c.fillRect(left, top, sw, drawH);
    }
  }

  /* Physically weighted book page-turn easing:
     gentle thumb lift -> silky momentum across 90° apex -> gravity-cushioned soft settle! */
  static pageEase(t) {
    t = clamp(t, 0, 1);
    const s = t * t * (3 - 2 * t);
    /* Subtle mid-flight hang & cushioned tail settle */
    return clamp(s + 0.045 * Math.sin(t * PI * 2) * (1 - t), 0, 1);
  }

  animate(fromP, toP, dir, durationMs, peelOriginY = 0.85, onDone) {
    this.cancelAnim();
    const start = performance.now();
    const span = Math.max(120, durationMs);

    const step = now => {
      const raw = clamp((now - start) / span, 0, 1);
      const eased = BookPageFlip.pageEase(raw);
      const p = fromP + (toP - fromP) * eased;
      this.render(p, dir, peelOriginY);
      if (raw < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
        if (onDone) onDone();
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  cancelAnim() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

window.BookPageFlip = BookPageFlip;
})();
