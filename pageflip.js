/* Midnight Atlas — Vol. IV Realistic 3D Curved Hardcover Page-Flip Engine.
   Inextensible 28x18 flexible WebGL paper mesh with diagonal thumb-curl lead,
   curvature-aware gallery lighting, gilded edge highlight, dual-layer cast shadows,
   clean WebGL attrib state hygiene, hover corner peel, and drag-to-turn. */
(() => {
'use strict';

const PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/* ==================== 1. WEBGL SHADERS ==================== */
const leafVS = `
precision mediump float;
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUv;
varying vec3 vNormal;
varying vec2 vUv;
varying float vLift;
void main() {
  float D = 3.35;
  float proj = D / (D - aPos.z);
  gl_Position = vec4(aPos.x * proj, aPos.y * proj, -aPos.z * 0.25, 1.0);
  vNormal = aNormal;
  vUv = aUv;
  vLift = aPos.z;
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
varying float vLift;

void main() {
  bool frontFace = gl_FrontFacing;
  vec2 uv;
  if (uDir > 0.0) {
    uv = frontFace ? vec2(vUv.x, vUv.y) : vec2(1.0 - vUv.x, vUv.y);
  } else {
    uv = frontFace ? vec2(1.0 - vUv.x, vUv.y) : vec2(vUv.x, vUv.y);
  }

  vec4 tex = frontFace ? texture2D(uFront, uv) : texture2D(uBack, uv);
  vec3 N = normalize(vNormal);
  if (!frontFace) N = -N;

  /* Warm overhead gallery lamp + subtle side fill */
  vec3 L1 = normalize(vec3(-0.22, 0.36, 1.0));
  vec3 L2 = normalize(vec3(0.45, -0.15, 0.85));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L1 + V);

  float ndotl1 = max(dot(N, L1), 0.0);
  float ndotl2 = max(dot(N, L2), 0.0);
  float diffuse = 0.50 + 0.44 * ndotl1 + 0.10 * ndotl2;

  /* Subtle warm paper curl sheen gliding over the curved belly */
  float curlActive = sin(clamp(uProgress, 0.0, 1.0) * 3.14159);
  float spec = pow(max(dot(N, H), 0.0), 18.0) * 0.18 * curlActive;

  /* Natural spine gutter fold shadow */
  float gutter = 0.72 + 0.28 * smoothstep(0.0, 0.15, vUv.x);

  /* Subtle paper fold AO near the underside of a steep curl */
  float underside = frontFace ? 1.0 : (0.90 + 0.10 * smoothstep(0.0, 0.35, vLift));

  /* Thin warm gilded edge catch-light on the outer page edge */
  float edgeRim = smoothstep(0.986, 1.0, vUv.x) * 0.26 * curlActive;

  vec3 col = tex.rgb * diffuse * gutter * underside + vec3(1.0, 0.96, 0.88) * (spec + edgeRim);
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
uniform float uPeelY;
varying vec2 vPos;

void main() {
  float p = clamp(uProgress, 0.0, 1.0);
  float arc = sin(p * 3.14159);
  if (arc < 0.002) discard;

  float sx = vPos.x * uDir;
  float vCoord = 0.5 - vPos.y * 0.5;
  /* Diagonal shadow skew matches bottom-corner peel lead */
  float diagShift = (vCoord - (1.0 - uPeelY)) * 0.18 * arc;
  float edgeX = cos(clamp(p + diagShift * 0.45, 0.0, 1.0) * 3.14159);

  /* 1. Soft shadow beneath the lifting sheet on the start side */
  float underLift = 0.0;
  if (sx > 0.0) {
    float span = max(0.06, edgeX + 0.12);
    float dist = clamp(sx / span, 0.0, 1.0);
    float liftFade = smoothstep(0.0, 0.58, 1.0 - p);
    underLift = (1.0 - dist * 0.58) * smoothstep(edgeX + 0.26, edgeX - 0.05, sx) * liftFade * 0.48 * arc;
  }

  /* 2. Wide soft landing shadow sweeping across the destination side */
  float landing = 0.0;
  if (sx < 0.0) {
    float landX = -sx;
    float reach = max(0.10, -edgeX + 0.36 * arc);
    float band = smoothstep(reach + 0.28, max(0.0, reach - 0.30), landX);
    float settle = smoothstep(0.14, 0.56, p) * smoothstep(1.0, 0.85, p);
    landing = band * settle * 0.56;
  }

  /* 3. Spine gutter ambient occlusion deepening as leaf rises upright */
  float spineShadow = exp(-abs(sx) * 13.0) * arc * 0.46;

  float alpha = clamp(underLift + landing + spineShadow, 0.0, 0.72);
  gl_FragColor = vec4(0.015, 0.012, 0.020, alpha);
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
  const s = width / 560;

  const bg = ctx.createLinearGradient(0, 0, width, 0);
  bg.addColorStop(0.0, '#d8ccb4');
  bg.addColorStop(0.035, '#f8f2e4');
  bg.addColorStop(0.44, '#f1e9d8');
  bg.addColorStop(0.87, '#e9e0cc');
  bg.addColorStop(1.0, '#bcab91');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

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
  ctx.fillText(`CHAPTER ${ROMAN[index] || (index + 1)} · ${chapter.category}`, padL + 38 * s, padT);

  ctx.fillStyle = '#7c7465';
  ctx.font = `500 ${Math.round(9.5 * s)}px ui-monospace, monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(`NO. ${num} / ${tot}`, width - padR, padT);

  let y = padT + 36 * s;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#73685a';
  ctx.font = `italic ${Math.round(16.5 * s)}px Georgia, serif`;
  ctx.fillText(chapter.latin, padL, y);
  y += 24 * s;

  ctx.fillStyle = '#161915';
  const titleSize = Math.round(clamp(width * (chapter.name.length > 14 ? 0.088 : 0.112), 30 * s, 64 * s));
  ctx.font = `400 ${titleSize}px Georgia, "Times New Roman", serif`;
  ctx.fillText(chapter.name, padL, y);
  y += titleSize * 1.18;

  ctx.fillStyle = '#464d44';
  ctx.font = `italic ${Math.round(19.5 * s)}px Georgia, serif`;
  ctx.fillText(chapter.line, padL, y);
  y += 32 * s;

  ctx.fillStyle = '#515349';
  ctx.font = `400 ${Math.round(13.5 * s)}px -apple-system, BlinkMacSystemFont, sans-serif`;
  const descLines = wrapTextLines(ctx, chapter.description, Math.min(contentW, 395 * s));
  for (const ln of descLines) {
    ctx.fillText(ln, padL, y);
    y += 22 * s;
  }

  const studySpace = height - y - 138 * s;
  if (studySpace > 95 * s && typeof sketchStudy === 'function') {
    const studyCanvas = document.createElement('canvas');
    sketchStudy(studyCanvas, chapter);
    const drawH = Math.min(122 * s, studySpace - 24 * s);
    const drawW = Math.min(contentW, drawH * (640 / 232));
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

  const footY = height - 30 * s;
  ctx.fillStyle = '#776f5f';
  ctx.font = `600 ${Math.round(8.5 * s)}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'bottom';
  ctx.fillText('MIDNIGHT ATLAS', padL, footY);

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
    this.cols = 28;
    this.rows = 18;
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

    const vertCount = (this.cols + 1) * (this.rows + 1);
    this.verts = new Float32Array(vertCount * 8);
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
        this.idxFwd[ptr] = a; this.idxFwd[ptr + 1] = d; this.idxFwd[ptr + 2] = b;
        this.idxFwd[ptr + 3] = b; this.idxFwd[ptr + 4] = d; this.idxFwd[ptr + 5] = e;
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
      uDir: gl.getUniformLocation(this.shadowProg, 'uDir'),
      uPeelY: gl.getUniformLocation(this.shadowProg, 'uPeelY')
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
    const key = `${chapter.id}_${this.canvas.width}_${this.canvas.height}`;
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
    ctx.fillStyle = '#030407';
    ctx.fillRect(0, 0, w, h);

    const g = ctx.createRadialGradient(w * 0.5, h * 0.72, 0, w * 0.5, h * 0.72, h * 0.75);
    g.addColorStop(0, chapter.night);
    g.addColorStop(1, '#030407');
    ctx.fillStyle = g;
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
    ctx.fillText(`PLATE ${String(index + 1).padStart(2, '0')} · ${chapter.category}`, w * 0.5, h * 0.5 - w * 0.06);
    return c;
  }

  cachePlateSnapshot(id, sourceCanvas) {
    if (!sourceCanvas) return;
    const copy = document.createElement('canvas');
    copy.width = sourceCanvas.width;
    copy.height = sourceCanvas.height;
    copy.getContext('2d').drawImage(sourceCanvas, 0, 0);
    this.plateCache.set(id, copy);
  }

  getCachedPlate(chapter, index) {
    return this.plateCache.get(chapter.id) || this.makeFallbackArtCanvas(chapter, index);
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

  /* ==================== 4. FLEXIBLE ASYMMETRIC PAPER CURL PHYSICS ==================== */
  buildCurvedSheet(progress, dir, peelOriginY = 0.86) {
    const cols = this.cols, rows = this.rows, stride = cols + 1;
    const ds = 1 / cols;
    const pClamped = clamp(progress, 0, 1);
    const archEnv = Math.sin(PI * pClamped);

    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const yBase = 1.0 - 2.0 * v;

      /* Pronounced diagonal thumb-corner lead: bottom corner peels ahead of top corner! */
      const cornerBias = (v - (1.0 - peelOriginY)) * 0.30;

      let rx = 0.0;
      let rz = 0.0;

      const idx0 = r * stride;
      this.pxGrid[idx0] = 0.0;
      this.pyGrid[idx0] = yBase;
      this.pzGrid[idx0] = 0.0;

      for (let c = 1; c <= cols; c++) {
        const s = c * ds;
        const pLocal = clamp(pClamped + cornerBias * archEnv * (0.14 + 0.86 * s), 0.0, 1.0);
        const thetaBase = PI * pLocal;

        /* Authentic paper bending curve:
           - Early lift: crisp thumb peel at outer edge (curls upward ahead of spine)
           - Mid flight: flexible S-arch over spine
           - Landing: soft aerodynamic cushion billow settling down */
        const sinP = Math.sin(PI * pLocal);
        const cosP = Math.cos(PI * pLocal);
        const bendCoeff = sinP * (0.96 * cosP + 0.30 * sinP);
        const alpha = clamp(thetaBase + bendCoeff * (s - 0.34), 0.0, PI);

        rx += Math.cos(alpha) * ds;
        rz += Math.sin(alpha) * ds * 0.74;

        /* Subtle vertical tuck at the curled corner */
        const cornerLiftY = 0.044 * sinP * s * s * (v - 0.30);

        const idx = r * stride + c;
        this.pxGrid[idx] = dir * rx;
        this.pyGrid[idx] = yBase + cornerLiftY;
        this.pzGrid[idx] = rz;
      }
    }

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

  render(progress, dir = 1, peelOriginY = 0.86) {
    if (!this.active) return;
    if (!this.gl) {
      this.render2DFallback(progress, dir);
      return;
    }

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    /* Pass 1: Dynamic soft cast shadow (STRICT WebGL attrib hygiene: disable unused attribs!) */
    gl.disable(gl.DEPTH_TEST);
    if (this.leafAttr.aNormal >= 0) gl.disableVertexAttribArray(this.leafAttr.aNormal);
    if (this.leafAttr.aUv >= 0) gl.disableVertexAttribArray(this.leafAttr.aUv);
    if (this.leafAttr.aPos >= 0 && this.leafAttr.aPos !== this.shadowAttr) gl.disableVertexAttribArray(this.leafAttr.aPos);

    gl.useProgram(this.shadowProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
    gl.enableVertexAttribArray(this.shadowAttr);
    gl.vertexAttribPointer(this.shadowAttr, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.shadowUnif.uProgress, progress);
    gl.uniform1f(this.shadowUnif.uDir, dir);
    gl.uniform1f(this.shadowUnif.uPeelY, peelOriginY);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    /* Pass 2: Curved 3D Paper Sheet */
    if (this.shadowAttr !== this.leafAttr.aPos && this.shadowAttr >= 0) {
      gl.disableVertexAttribArray(this.shadowAttr);
    }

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

  render2DFallback(progress, dir) {
    const c = this.ctx2d;
    if (!c || !this.frontCanvas || !this.backCanvas) return;
    const w = this.canvas.width, h = this.canvas.height;
    c.clearRect(0, 0, w, h);

    const p = clamp(progress, 0, 1);
    const arc = Math.sin(PI * p);
    const cx = w * 0.5, halfW = w * 0.5;
    const strips = 24, ds = 1 / strips;

    const shGrad = c.createLinearGradient(cx - halfW * 0.7, 0, cx + halfW * 0.7, 0);
    shGrad.addColorStop(0, 'rgba(0,0,0,0)');
    shGrad.addColorStop(0.5, `rgba(0,0,0,${(0.45 * arc).toFixed(3)})`);
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = shGrad;
    c.fillRect(0, 0, w, h);

    let rx = 0, rz = 0;
    const thetaBase = PI * p;
    const bend = arc * (0.85 * Math.cos(PI * p) + 0.25 * arc);
    const pts = [{ x: 0, z: 0 }];
    for (let i = 1; i <= strips; i++) {
      const s = i * ds;
      const a = clamp(thetaBase + bend * (s - 0.34), 0, PI);
      rx += Math.cos(a) * ds;
      rz += Math.sin(a) * ds * 0.70;
      pts.push({ x: dir * rx, z: rz });
    }

    for (let i = 0; i < strips; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const D = 3.35;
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

      const shade = 0.08 + 0.26 * (1 - Math.abs(p1.x - p0.x) / ds);
      c.fillStyle = `rgba(0,0,0,${shade.toFixed(3)})`;
      c.fillRect(left, top, sw, drawH);
    }
  }

  /* Weighted physical book turn easing: crisp thumb lift -> smooth arc -> soft gravity settle */
  static pageEase(t) {
    t = clamp(t, 0, 1);
    const s = t * t * (3 - 2 * t);
    return clamp(s + 0.05 * Math.sin(t * PI * 2) * (1 - t), 0, 1);
  }

  animate(fromP, toP, dir, durationMs, peelOriginY = 0.86, onDone) {
    this.cancelAnim();
    const start = performance.now();
    const span = Math.max(120, durationMs);
    const step = now => {
      const raw = clamp((now - start) / span, 0, 1);
      const eased = BookPageFlip.pageEase(raw);
      this.render(fromP + (toP - fromP) * eased, dir, peelOriginY);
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
