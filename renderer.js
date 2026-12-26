/* Herbarium of Light — High-FPS WebGL Renderer, Quarter-Res Filmic Bloom,
   10 Species-Specific Shaders & Offscreen-Sprite Dual-Layer Atmosphere. */
(() => {
'use strict';
const { clamp, lerp, rng, TAU } = globalThis.BotanicalGeometry;

/* ==================== 1. MAIN 3D BOTANICAL SHADERS ==================== */
const vertexSource = `
precision mediump float;
attribute vec3 aPos;
attribute vec3 aClosed;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec2 aUv;
attribute vec2 aInfo;

uniform float uTime;
uniform float uAspect;
uniform float uYaw;
uniform float uPitch;
uniform float uZoom;
uniform float uFit;
uniform float uEffect;

varying vec3 vColor;
varying vec3 vNormal;
varying vec2 vUv;
varying float vKind;
varying float vLight;
varying float vDepth;
varying float vAge;
varying vec3 vWorld;

vec3 spinYX(vec3 p, float y, float x) {
  float cy = cos(y), sy = sin(y);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  float cx = cos(x), sx = sin(x);
  return vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
}

void main() {
  float age = uTime - aInfo.x;
  if (age <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAge = -1.0; vLight = 0.0; vKind = aInfo.y;
    vColor = aColor; vNormal = aNormal; vUv = aUv; vDepth = 0.0; vWorld = aClosed;
    return;
  }

  float bloomDur = (uEffect > 3.5 && uEffect < 4.5 && aInfo.y > 1.5 && aInfo.y < 2.5) ? 2.45 : 2.05;
  float bloom = smoothstep(0.0, bloomDur, age);
  vec3 p = mix(aClosed, aPos, bloom);

  /* Lavender Spiral Vortex Assembly (FLY_SPIN) */
  if (uEffect > 3.5 && uEffect < 4.5 && aInfo.y > 1.5 && aInfo.y < 2.5) {
    float rem = 1.0 - bloom;
    float spinAng = rem * rem * (4.2 + fract(aInfo.x * 11.3) * 3.1);
    float cs = cos(spinAng), sn = sin(spinAng);
    p = vec3(cs * p.x + sn * p.z, p.y + rem * 0.24 * sin(spinAng * 1.4), -sn * p.x + cs * p.z);
  }

  /* Tulip Breathing Cup Motion (BREATH_TURN) */
  if (uEffect > 4.5 && uEffect < 5.5 && aInfo.y < 0.5) {
    float breath = sin(uTime * 1.05 + aInfo.x * 2.1) * 0.038 * bloom;
    p.xz *= (1.0 + breath * clamp(aUv.x, 0.0, 1.0));
  }

  /* Organic multi-harmonic breeze sway */
  float strength = clamp((p.y + 2.55) / 4.7, 0.0, 1.0);
  float breezeAmp = (uEffect > 3.5 && uEffect < 4.5) ? 1.45 : 1.0;
  p.x += (0.052 * sin(uTime * 0.85 + p.y * 0.58) + 0.018 * sin(uTime * 1.42 + p.y * 1.25)) * strength * breezeAmp;
  p.z += 0.038 * cos(uTime * 0.71 + p.y * 0.58) * strength * breezeAmp;

  vec3 view = spinYX(p, uYaw, uPitch);
  vec3 normal = normalize(spinYX(aNormal, uYaw, uPitch));
  float projection = 6.9 / (6.9 - view.z);
  float scale = uFit * uZoom * projection;

  gl_Position = vec4(view.x * scale / uAspect, (view.y + 0.14) * scale, (-view.z + 0.1) / 6.2, 1.0);
  vNormal = normal;
  vColor = aColor;
  vUv = aUv;
  vKind = aInfo.y;
  vLight = bloom;
  vDepth = view.z;
  vAge = age;
  vWorld = p;
}
`;

const fragmentSource = `
precision mediump float;
uniform sampler2D uGlyphTex;
uniform float uMode;
uniform float uTime;
uniform float uPixel;
uniform float uEffect;
uniform vec3 uCoreColor;

varying vec3 vColor;
varying vec3 vNormal;
varying vec2 vUv;
varying float vKind;
varying float vLight;
varying float vDepth;
varying float vAge;
varying vec3 vWorld;

vec3 opalPalette(float t) {
  vec3 c0 = vec3(0.56, 0.44, 0.96);
  vec3 c1 = vec3(0.46, 0.88, 0.98);
  vec3 c2 = vec3(0.98, 0.66, 0.84);
  vec3 c3 = vec3(1.00, 0.92, 0.76);
  float x = fract(t) * 4.0;
  if (x < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, x - 1.0));
  if (x < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, x - 2.0));
  return mix(c3, c0, smoothstep(0.0, 1.0, x - 3.0));
}

void main() {
  if (vAge < 0.0 || vLight < 0.008) discard;

  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n = -n;

  vec3 keyDir = normalize(vec3(-0.66, 0.86, 1.0));
  vec3 fillDir = normalize(vec3(0.76, -0.22, 0.64));

  float duskMix = 0.0;
  if (uEffect > 5.5 && uEffect < 6.5) {
    duskMix = 0.5 + 0.5 * sin(uTime * 0.44 - 0.7);
    keyDir = normalize(vec3(mix(-0.75, 0.82, duskMix), mix(0.90, 0.32, duskMix), 0.85));
  }

  float diffuse = max(0.0, dot(n, keyDir));
  float bounce = max(0.0, dot(n, fillDir));
  float fresnel = pow(1.0 - abs(n.z), 2.8);
  float sheen = pow(max(0.0, dot(n, normalize(vec3(-0.28, 0.46, 1.0)))), 28.0);
  float edge = pow(abs(vUv.y - 0.5) * 2.0, 8.5);
  float tip = pow(clamp(vUv.x, 0.0, 1.0), 10.0);

  float vein = 0.0;
  float center = abs(vUv.y - 0.5);
  if (vKind < 1.5) {
    float line = sin(94.0 * (vUv.y - 0.5) + 8.5 * sin(vUv.x * 3.14159) + vUv.x * 8.0);
    float fine = pow(0.5 + 0.5 * line, 14.0);
    float branch = pow(0.5 + 0.5 * cos(64.0 * vUv.x - 74.0 * center + 9.0 * center * center), 16.0);
    vein = (fine * 0.48 + branch * 0.24 + exp(-center * 88.0) * 0.82) * (0.25 + 0.75 * sin(clamp(vUv.x, 0.0, 1.0) * 3.14159));
  }

  vec3 base = vColor;
  float ao = 1.0;
  if (vKind < 0.5) {
    ao = 0.40 + 0.60 * pow(clamp(vUv.x, 0.0, 1.0), 0.52);
  }
  if (vKind > 2.5 && vKind < 3.5) {
    float crease = 0.80 + 0.20 * sin(vUv.y * 15.0);
    float fiber = 0.96 + 0.04 * sin(vUv.x * 85.0 + vUv.y * 42.0);
    base *= crease * fiber;
    ao = 0.68 + 0.32 * vUv.x;
  }

  vec3 extraGlow = vec3(0.0);

  /* 0: Rose & 8: Peony — Subsurface Warm Core + Sunlit Rim */
  if ((uEffect < 0.5 || (uEffect > 7.5 && uEffect < 8.5)) && vKind < 0.5) {
    float coreMask = pow(1.0 - clamp(vUv.x, 0.0, 1.0), 2.1);
    float pulse = 0.84 + 0.16 * sin(uTime * 1.45 + vWorld.y * 1.2);
    extraGlow += uCoreColor * coreMask * 0.48 * pulse;
    extraGlow += mix(base, vec3(1.0, 0.92, 0.90), 0.72) * (edge * 0.22 + tip * 0.36) * (0.65 + 0.35 * diffuse);
  }

  /* 1: Lily — Traveling Bioluminescent Vein Pulse */
  if (uEffect > 0.5 && uEffect < 1.5 && vKind < 0.5) {
    float wavePos = fract(uTime * 0.32 - vWorld.y * 0.12);
    float veinWave = exp(-pow((vUv.x - wavePos) / 0.14, 2.0));
    extraGlow += mix(uCoreColor, vec3(1.0, 0.88, 1.0), 0.5) * (vein * 0.55 + veinWave * vein * 1.15 + veinWave * 0.16);
  }

  /* 2: Sunflower — Solar Grazing Warmth & Seed Specular Glints */
  if (uEffect > 1.5 && uEffect < 2.5) {
    if (vKind > 1.5 && vKind < 2.5) {
      float glint = pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.6, 1.0)))), 14.0);
      extraGlow += vec3(1.0, 0.78, 0.25) * glint * 0.55;
    } else if (vKind < 0.5) {
      extraGlow += vec3(1.0, 0.72, 0.14) * (tip * 0.24 + fresnel * 0.22);
    }
  }

  /* 3: Sakura — Moonlit Silver Rim & Translucent Blossom Glow */
  if (uEffect > 2.5 && uEffect < 3.5) {
    float moonRim = pow(max(0.0, dot(n, normalize(vec3(-0.45, 0.82, 0.45)))), 3.0);
    if (vKind < 0.5) {
      extraGlow += vec3(0.92, 0.88, 1.0) * (fresnel * 0.32 + moonRim * 0.24 + tip * 0.20);
    } else if (vKind > 2.5 && vKind < 3.5) {
      extraGlow += vec3(0.75, 0.72, 0.96) * fresnel * 0.36;
    }
  }

  /* 4: Lavender — Twilight Violet Mist Aura */
  if (uEffect > 3.5 && uEffect < 4.5 && vKind > 1.5 && vKind < 2.5) {
    float shimmer = 0.75 + 0.25 * sin(uTime * 2.2 + vWorld.x * 4.0 + vWorld.y * 3.0);
    extraGlow += vec3(0.68, 0.58, 1.0) * fresnel * 0.46 * shimmer;
  }

  /* 5: Tulip — Opalescent Iridescence */
  if (uEffect > 4.5 && uEffect < 5.5 && vKind < 0.5) {
    float phase = vUv.x * 0.52 + abs(vUv.y - 0.5) * 0.95 + fresnel * 0.68 + uTime * 0.085;
    vec3 opal = opalPalette(phase);
    base = mix(base, opal, 0.62);
    float fineStripe = pow(0.5 + 0.5 * sin(vUv.y * 125.0 + vUv.x * 6.0), 10.0);
    extraGlow += opal * (fresnel * 0.58 + fineStripe * 0.28 + tip * 0.22);
  }

  /* 6: Daisy — Living Day-to-Dusk Moving Light Pool */
  vec3 tintLight = vec3(1.0);
  if (uEffect > 5.5 && uEffect < 6.5) {
    float poolX = sin(uTime * 0.44) * 1.15;
    float poolY = 0.55 + cos(uTime * 0.31) * 0.65;
    float dPool = length((vWorld.xy - vec2(poolX, poolY)) * vec2(0.72, 0.62));
    float pool = exp(-dPool * dPool * 1.15);
    vec3 dawnCol = vec3(0.88, 0.95, 1.08);
    vec3 duskCol = vec3(1.26, 0.72, 0.32);
    tintLight = mix(dawnCol, duskCol, duskMix) * (0.74 + 0.52 * pool);
    extraGlow += duskCol * pool * duskMix * fresnel * 0.36;
  }

  /* 7: Orchid — Luminous Magenta Ribbon Pulse Reflection */
  if (uEffect > 6.5 && uEffect < 7.5 && vKind < 0.5) {
    float pulse = 0.5 + 0.5 * sin(uTime * 2.1 - vUv.x * 6.5);
    extraGlow += vec3(1.0, 0.36, 0.88) * (fresnel * 0.44 + edge * 0.32 * pulse);
  }

  /* 9: Lotus — Crystalline Frost-to-Warm-Gold Alchemy */
  if (uEffect > 8.5) {
    float frostPhase = smoothstep(0.18, 0.82, 0.5 + 0.5 * sin(uTime * 0.38));
    vec3 frostTint = vec3(0.68, 0.92, 1.08);
    vec3 warmTint = vec3(1.08, 0.90, 0.78);
    if (vKind < 0.5) {
      base = mix(mix(base, frostTint, 0.46), base * warmTint, frostPhase);
      float crystal = pow(0.5 + 0.5 * sin(vWorld.x * 38.0 + vWorld.y * 42.0 + uTime * 1.5), 18.0);
      extraGlow += mix(vec3(0.62, 0.95, 1.0) * (fresnel * 0.52 + crystal * 0.45), vec3(1.0, 0.78, 0.44) * (fresnel * 0.36 + (1.0 - vUv.x) * 0.35), frostPhase);
    } else {
      tintLight = mix(vec3(0.76, 0.95, 1.08), vec3(1.08, 0.96, 0.84), frostPhase);
    }
  }

  vec3 color = base * (0.24 + 1.08 * diffuse + 0.36 * bounce) * ao * tintLight;
  color += mix(base, vec3(1.0, 0.90, 0.82), 0.66) * fresnel * (vKind < 0.5 ? 0.36 : 0.22);
  color += vec3(1.0, 0.94, 0.86) * sheen * (vKind > 3.5 ? 0.68 : vKind > 2.5 ? 0.10 : 0.18);
  color += mix(base, vec3(1.0, 0.86, 0.82), 0.54) * vein * (vKind < 0.5 ? 0.34 : 0.32);
  if (vKind < 0.5) {
    color += mix(base, vec3(1.0, 0.90, 0.88), 0.48) * (edge * 0.16 + tip * 0.28);
  }
  color += extraGlow;

  float painted = smoothstep(0.42, 1.92, vAge);
  float trace = exp(-pow((vUv.x - clamp(vAge * 0.74, 0.0, 1.0)) / 0.11, 2.0));
  float contour = max(max(edge, tip), fresnel);
  vec3 lightColor = mix(base, vec3(1.0, 0.84, 0.68), 0.56);
  vec3 wire = lightColor * (0.06 + contour * 1.72 + trace * 1.55 + vein * 0.78);

  if (uMode > 1.5) {
    float scan = 0.85 + 0.15 * sin(gl_FragCoord.y * 0.55 - uTime * 3.0);
    color = mix(wire * 1.15, color * 0.22 + wire * 0.92, 0.35) * scan;
  } else {
    color = mix(wire, color, painted);
    color += lightColor * trace * (1.0 - painted) * 0.30;
  }

  color = pow(max(color, vec3(0.0)), vec3(0.78));

  if (uMode > 0.5 && uMode < 1.5) {
    float cellSize = 6.4 * uPixel;
    vec2 cell = gl_FragCoord.xy / cellSize;
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    float idx = floor(clamp(lum * 16.5, 0.0, 15.99));
    vec2 tile = vec2(idx, mod(floor(cell.x) + floor(cell.y), 2.0));
    float mark = texture2D(uGlyphTex, (tile + fract(cell)) / vec2(16.0, 2.0)).r;
    float glyphBoost = mix(0.14, 1.62, smoothstep(0.14, 0.66, mark));
    float strength = vKind < 2.5 ? 0.92 : 0.62;
    color *= mix(1.0, glyphBoost, strength);
    color += lightColor * mark * smoothstep(0.68, 1.0, lum) * 0.22;
  }

  float alpha = smoothstep(0.0, 0.16, vLight);
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

/* ==================== 2. QUARTER-RES BLOOM POST-PROCESSING SHADERS ==================== */
const postVertSource = `
precision mediump float;
attribute vec2 aQuad;
varying vec2 vUv;
void main() {
  vUv = aQuad * 0.5 + 0.5;
  gl_Position = vec4(aQuad, 0.0, 1.0);
}
`;

const brightFragSource = `
precision mediump float;
uniform sampler2D uTex;
varying vec2 vUv;
void main() {
  vec4 s = texture2D(uTex, vUv);
  float lum = dot(s.rgb, vec3(0.299, 0.587, 0.114));
  float knee = smoothstep(0.34, 0.88, lum);
  gl_FragColor = vec4(s.rgb * knee * 1.15, 1.0);
}
`;

const blurFragSource = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 acc = texture2D(uTex, vUv).rgb * 0.227027;
  acc += texture2D(uTex, vUv + uStep * 1.384615).rgb * 0.316216;
  acc += texture2D(uTex, vUv - uStep * 1.384615).rgb * 0.316216;
  acc += texture2D(uTex, vUv + uStep * 3.230769).rgb * 0.070270;
  acc += texture2D(uTex, vUv - uStep * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(acc, 1.0);
}
`;

const compositeFragSource = `
precision mediump float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomGain;
varying vec2 vUv;
void main() {
  vec4 base = texture2D(uScene, vUv);
  vec3 glow = texture2D(uBloom, vUv).rgb * uBloomGain;
  vec3 col = base.rgb + glow;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  float outAlpha = clamp(base.a + max(glow.r, max(glow.g, glow.b)) * 0.88, 0.0, 1.0);
  gl_FragColor = vec4(col, outAlpha);
}
`;

const compileShader = (gl, type, src) => {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw Error(gl.getShaderInfoLog(sh) || 'Shader compile error');
  }
  return sh;
};

const linkProgram = (gl, vs, fs) => {
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw Error(gl.getProgramInfoLog(prog) || 'Program link error');
  }
  return prog;
};

/* ==================== 3. BOTANICAL RENDERER CLASS ==================== */
class BotanicalRenderer {
  constructor(canvas, atmosphere, backdrop, fallback) {
    this.canvas = canvas;
    this.atmosphere = atmosphere;
    this.backdrop = backdrop;
    this.overlay = atmosphere.getContext('2d');
    this.backCtx = backdrop ? backdrop.getContext('2d') : null;
    this.fallback = fallback;

    this.time = 0;
    this.paused = false;
    this.turning = false;
    this.mode = 1;
    this.cache = new Map();
    this.vboPool = new Map();
    this.jobs = new Map();
    this.jobId = 0;
    this.onTimeUpdate = null;

    this.pointer = [0, 0];
    this.view = [0, 0];
    this.dragOrbit = [0, 0];
    this.targetOrbit = [0, 0];
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.dragging = false;
    this.dragOrigin = null;
    this.trail = [];
    this.data = null;
    this.ch = null;
    this.count = 0;
    this.bloomReady = false;
    this.dprScale = 1.0;
    this.slowFrames = 0;

    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
      this.worker = new Worker('./geometry-worker.js?v=6');
      this.worker.onmessage = ({ data }) => {
        const job = this.jobs.get(data.id);
        if (!job) return;
        this.jobs.delete(data.id);
        if (data.error) job.reject(Error(data.error));
        else job.resolve(data.vertices);
      };
      this.worker.onerror = () => {
        this.worker.terminate();
        this.worker = null;
        for (const [, job] of this.jobs) job.reject(Error('Worker unavailable'));
        this.jobs.clear();
      };
    } catch {
      this.worker = null;
    }

    this.gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance'
    });

    if (this.gl) {
      try {
        this.setupWebGL();
      } catch (error) {
        console.warn('WebGL setup fallback:', error.message);
        this.gl = null;
      }
    }

    if (!this.gl) {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      this.canvas = replacement;
      this.soft = replacement.getContext('2d');
      if (!this.soft) {
        fallback.hidden = false;
        return;
      }
    }

    this.bindInteraction(this.canvas.parentElement);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.canvas.parentElement);
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); });

    this.resize();
    this.last = performance.now();
    this.tick = this.tick.bind(this);
    requestAnimationFrame(this.tick);
  }

  bindInteraction(area) {
    area.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      this.dragging = true;
      this.dragOrigin = { x: e.clientX, y: e.clientY, ox: this.targetOrbit[0], oy: this.targetOrbit[1] };
      area.classList.add('orbiting');
    });
    window.addEventListener('pointerup', () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.dragOrigin = null;
      area.classList.remove('orbiting');
    });
    area.addEventListener('pointermove', e => {
      const r = area.getBoundingClientRect();
      const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      const ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      this.pointer = [nx, ny];

      if (this.dragging && this.dragOrigin) {
        const dx = (e.clientX - this.dragOrigin.x) / Math.max(120, r.width);
        const dy = (e.clientY - this.dragOrigin.y) / Math.max(120, r.height);
        this.targetOrbit[0] = clamp(this.dragOrigin.ox + dx * 1.45, -0.88, 0.88);
        this.targetOrbit[1] = clamp(this.dragOrigin.oy + dy * 0.78, -0.45, 0.45);
      }

      if (!this.reduced && !this.turning && this.trail.length < 28) {
        this.trail.push({
          x: (e.clientX - r.left) / Math.max(1, r.width),
          y: (e.clientY - r.top) / Math.max(1, r.height),
          vx: (Math.random() - 0.5) * 0.012,
          vy: -0.012 - Math.random() * 0.016,
          life: 1.0,
          size: 0.7 + Math.random() * 1.1
        });
      }
    });
    area.addEventListener('pointerleave', () => {
      this.pointer = [0, 0];
    });
    area.addEventListener('dblclick', () => {
      this.targetOrbit = [0, 0];
      this.targetZoom = 1.0;
    });
    area.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      this.targetZoom = clamp(this.targetZoom - e.deltaY * 0.0008, 0.82, 1.38);
    }, { passive: false });
  }

  setupWebGL() {
    const gl = this.gl;
    this.program = linkProgram(gl, vertexSource, fragmentSource);
    this.attrs = {
      aPos: gl.getAttribLocation(this.program, 'aPos'),
      aClosed: gl.getAttribLocation(this.program, 'aClosed'),
      aNormal: gl.getAttribLocation(this.program, 'aNormal'),
      aColor: gl.getAttribLocation(this.program, 'aColor'),
      aUv: gl.getAttribLocation(this.program, 'aUv'),
      aInfo: gl.getAttribLocation(this.program, 'aInfo')
    };
    this.uniform = {};
    for (const n of ['uTime', 'uAspect', 'uYaw', 'uPitch', 'uZoom', 'uFit', 'uMode', 'uGlyphTex', 'uPixel', 'uEffect', 'uCoreColor']) {
      this.uniform[n] = gl.getUniformLocation(this.program, n);
    }

    const atlas = document.createElement('canvas');
    atlas.width = 512;
    atlas.height = 128;
    const c = atlas.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#fff';
    c.font = '700 44px "SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const rows = [
      ' .·:;-=+*ox%#8W@',
      ' ,`~^!irsvX$M&Q@'
    ];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 16; col++) {
        c.fillText(rows[row][col], col * 32 + 16, row * 64 + 34);
      }
    }
    this.glyphTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    try {
      this.brightProg = linkProgram(gl, postVertSource, brightFragSource);
      this.blurProg = linkProgram(gl, postVertSource, blurFragSource);
      this.compProg = linkProgram(gl, postVertSource, compositeFragSource);
      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      this.bloomReady = true;
    } catch (err) {
      console.warn('Bloom pipeline disabled, using direct pass:', err.message);
      this.bloomReady = false;
    }

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 0);
  }

  createFBO(w, h, withDepth) {
    const gl = this.gl;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    let rbo = null;
    if (withDepth) {
      rbo = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rbo);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbo);
    }
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, rbo, w, h, ok };
  }

  destroyFBO(target) {
    if (!target || !this.gl) return;
    const gl = this.gl;
    if (target.tex) gl.deleteTexture(target.tex);
    if (target.rbo) gl.deleteRenderbuffer(target.rbo);
    if (target.fbo) gl.deleteFramebuffer(target.fbo);
  }

  setupFBOs(w, h) {
    if (!this.gl || !this.bloomReady) return;
    this.destroyFBO(this.sceneFBO);
    this.destroyFBO(this.blurA);
    this.destroyFBO(this.blurB);
    const bw = Math.max(64, w >> 2), bh = Math.max(64, h >> 2);
    this.sceneFBO = this.createFBO(w, h, true);
    this.blurA = this.createFBO(bw, bh, false);
    this.blurB = this.createFBO(bw, bh, false);
    if (!this.sceneFBO.ok || !this.blurA.ok || !this.blurB.ok) {
      this.bloomReady = false;
      this.destroyFBO(this.sceneFBO);
      this.destroyFBO(this.blurA);
      this.destroyFBO(this.blurB);
      this.sceneFBO = this.blurA = this.blurB = null;
    }
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.65) * this.dprScale;
    if (rect.width < 2 || rect.height < 2) return;
    const w = Math.max(2, Math.round(rect.width * dpr));
    const h = Math.max(2, Math.round(rect.height * dpr));
    if (this.canvas.width === w && this.canvas.height === h) return;

    this.canvas.width = w;
    this.canvas.height = h;
    this.atmosphere.width = w;
    this.atmosphere.height = h;
    if (this.backdrop) {
      this.backdrop.width = w;
      this.backdrop.height = h;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, w, h);
      this.setupFBOs(w, h);
    }
    this.moonCanvas = null;
    this.draw();
  }

  prepare(ch) {
    if (this.cache.has(ch.name)) return this.cache.get(ch.name);
    const compute = () => new Promise(resolve => setTimeout(() => resolve(BotanicalGeometry.build(ch)), 0));
    const work = this.worker
      ? new Promise((resolve, reject) => {
          const id = ++this.jobId;
          this.jobs.set(id, { resolve, reject });
          this.worker.postMessage({ id, chapter: ch });
        }).catch(compute)
      : compute();
    this.cache.set(ch.name, work);
    work.then(verts => {
      if (this.gl && !this.vboPool.has(ch.name)) {
        const upload = () => {
          if (!this.gl || this.vboPool.has(ch.name)) return;
          const vbo = this.gl.createBuffer();
          this.gl.bindBuffer(this.gl.ARRAY_BUFFER, vbo);
          this.gl.bufferData(this.gl.ARRAY_BUFFER, verts, this.gl.STATIC_DRAW);
          this.vboPool.set(ch.name, { vbo, count: verts.length / 16 });
        };
        if (window.requestIdleCallback) requestIdleCallback(upload, { timeout: 600 });
        else setTimeout(upload, 30);
      }
    }).catch(() => this.cache.delete(ch.name));
    return work;
  }

  keep(chapters) {
    for (const ch of chapters.filter(Boolean)) {
      this.prepare(ch).catch(console.warn);
    }
  }

  buildSprites(hex) {
    const mk = (size, drawFn) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      drawFn(c.getContext('2d'), size);
      return c;
    };
    this.sprites = {
      orb: mk(32, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.28, hex);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      }),
      star: mk(48, (ctx, s) => {
        const m = s / 2;
        const g = ctx.createRadialGradient(m, m, 0, m, m, m * 0.48);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, hex);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(m, 3); ctx.lineTo(m, s - 3);
        ctx.moveTo(3, m); ctx.lineTo(s - 3, m);
        ctx.stroke();
      }),
      petal: mk(36, (ctx, s) => {
        const m = s / 2;
        const g = ctx.createLinearGradient(m, 3, m, s - 3);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, hex);
        g.addColorStop(1, 'rgba(255,180,210,0.45)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(m, 4);
        ctx.bezierCurveTo(s - 4, 8, s - 5, s - 8, m, s - 4);
        ctx.bezierCurveTo(5, s - 8, 4, 8, m, 4);
        ctx.fill();
      }),
      flake: mk(44, (ctx, s) => {
        const m = s / 2;
        ctx.strokeStyle = '#d9f8ff';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const x2 = m + Math.cos(a) * (m - 5);
          const y2 = m + Math.sin(a) * (m - 5);
          ctx.beginPath();
          ctx.moveTo(m, m);
          ctx.lineTo(x2, y2);
          const mx = m + Math.cos(a) * (m * 0.56);
          const my = m + Math.sin(a) * (m * 0.56);
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.cos(a + 0.6) * 5.5, my + Math.sin(a + 0.6) * 5.5);
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + Math.cos(a - 0.6) * 5.5, my + Math.sin(a - 0.6) * 5.5);
          ctx.stroke();
        }
      })
    };
  }

  ensureMoon(w, h) {
    if (this.moonCanvas) return;
    const size = Math.round(Math.min(w, h) * 0.44);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const m = size / 2, r = size * 0.30;

    const halo = ctx.createRadialGradient(m, m, r * 0.72, m, m, m);
    halo.addColorStop(0, 'rgba(255, 240, 232, 0.38)');
    halo.addColorStop(0.42, 'rgba(224, 188, 212, 0.14)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(m, m, r, 0, TAU);
    ctx.clip();
    const disc = ctx.createRadialGradient(m - r * 0.25, m - r * 0.25, r * 0.1, m, m, r);
    disc.addColorStop(0, '#fff7ed');
    disc.addColorStop(0.62, '#e2d2c6');
    disc.addColorStop(1, '#9c8b8f');
    ctx.fillStyle = disc;
    ctx.fillRect(0, 0, size, size);

    const rand = rng(9041);
    for (let i = 0; i < 24; i++) {
      const a = rand() * TAU, d = rand() * r * 0.78, cr = r * (0.08 + rand() * 0.20);
      ctx.fillStyle = `rgba(98, 86, 98, ${(0.05 + rand() * 0.10).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, cr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    this.moonCanvas = c;
  }

  load(ch, vertices) {
    this.ch = ch;
    this.time = this.reduced ? 6.5 : 0;
    this.last = performance.now();
    this.view = [0, 0];
    this.dragOrbit = [0, 0];
    this.targetOrbit = [0, 0];
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.trail = [];
    this.moonCanvas = null;

    this.buildSprites(ch.accent);

    const r = rng(ch.seed + 61);
    this.particles = [];
    for (let i = 0; i < 88; i++) {
      this.particles.push({
        x: r(), y: r(),
        r: 0.45 + r() * 1.45,
        phase: r() * TAU,
        speed: 0.015 + r() * 0.036,
        bright: r(),
        drift: 0.008 + r() * 0.026,
        tx: 0.30 + r() * 0.40,
        ty: 0.22 + r() * 0.46,
        depart: r() * 2.4
      });
    }

    if (this.gl) {
      this.data = vertices;
      let entry = this.vboPool.get(ch.name);
      if (!entry) {
        const vbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, vbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, vertices, this.gl.STATIC_DRAW);
        entry = { vbo, count: vertices.length / 16 };
        this.vboPool.set(ch.name, entry);
      }
      this.activeVBO = entry.vbo;
      this.count = entry.count;
      this.draw();
    } else if (this.soft) {
      this.data = vertices;
      this.count = vertices.length / 16;
      this.samples = [];
      const stride = Math.max(3, Math.ceil(this.count / 9000 / 3) * 3);
      for (let i = 0; i < this.count; i += stride) this.samples.push(i * 16);
      this.draw();
    }
  }

  replay() {
    this.time = this.reduced ? 6.5 : 0;
    this.last = performance.now();
    this.draw();
  }

  setTime(t) {
    this.time = clamp(t, 0, 14);
    this.draw();
  }

  setPause(p) {
    this.paused = p;
    this.last = performance.now();
  }

  setMode(m) {
    this.mode = m;
    if (!this.turning) this.draw();
  }

  setTurning(p) {
    this.turning = p;
    this.last = performance.now();
    this.canvas.dataset.rendering = p ? 'frozen' : 'live';
  }

  tick(now) {
    const rawDt = (now - this.last) / 1000;
    const dt = clamp(rawDt, 0, 0.05);
    this.last = now;

    if (!this.turning && !this.paused && !this.reduced && !document.hidden) {
      this.time += dt;
      if (this.gl && rawDt > 0.026) {
        this.slowFrames++;
        if (this.slowFrames > 28 && this.dprScale > 0.72) {
          this.dprScale = 0.72;
          this.slowFrames = 0;
          this.resize();
        }
      } else {
        this.slowFrames = Math.max(0, this.slowFrames - 1);
      }
      this.draw();
      if (this.onTimeUpdate) this.onTimeUpdate(this.time);
    }
    requestAnimationFrame(this.tick);
  }

  bindMeshAttributes(vbo) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const list = [
      [this.attrs.aPos, 3, 0],
      [this.attrs.aClosed, 3, 12],
      [this.attrs.aNormal, 3, 24],
      [this.attrs.aColor, 3, 36],
      [this.attrs.aUv, 2, 48],
      [this.attrs.aInfo, 2, 56]
    ];
    for (const [loc, size, off] of list) {
      if (loc >= 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 64, off);
      }
    }
  }

  drawQuadPass(prog, bindFn) {
    const gl = this.gl;
    gl.useProgram(prog);
    const loc = gl.getAttribLocation(prog, 'aQuad');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    bindFn(gl, prog);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  renderWebGL() {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
    if (w < 2 || h < 2 || !this.activeVBO) return;
    const aspect = w / h;

    this.view[0] = lerp(this.view[0], this.pointer[0], 0.065);
    this.view[1] = lerp(this.view[1], this.pointer[1], 0.065);
    this.dragOrbit[0] = lerp(this.dragOrbit[0], this.targetOrbit[0], 0.11);
    this.dragOrbit[1] = lerp(this.dragOrbit[1], this.targetOrbit[1], 0.11);
    this.zoom = lerp(this.zoom, this.targetZoom, 0.11);

    const idleYaw = this.reduced ? 0 : 0.12 * Math.sin(this.time * 0.44);
    const idlePitch = this.reduced ? 0 : 0.028 * Math.sin(this.time * 0.35);
    const yaw = idleYaw + this.view[0] * 0.17 + this.dragOrbit[0];
    const pitch = idlePitch - this.view[1] * 0.10 + this.dragOrbit[1];
    const cc = this.ch.coreColor || [1.0, 0.85, 0.75];

    const useBloom = this.bloomReady && this.sceneFBO && this.blurA && this.blurB;
    if (useBloom) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFBO.fbo);
      gl.viewport(0, 0, this.sceneFBO.w, this.sceneFBO.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
    }

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.program);
    this.bindMeshAttributes(this.activeVBO);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTex);
    gl.uniform1i(this.uniform.uGlyphTex, 0);
    gl.uniform1f(this.uniform.uTime, this.time);
    gl.uniform1f(this.uniform.uAspect, aspect);
    gl.uniform1f(this.uniform.uFit, Math.min(0.352, aspect * 0.465));
    gl.uniform1f(this.uniform.uYaw, yaw);
    gl.uniform1f(this.uniform.uPitch, pitch);
    gl.uniform1f(this.uniform.uZoom, this.zoom);
    gl.uniform1f(this.uniform.uMode, this.mode);
    gl.uniform1f(this.uniform.uPixel, w / Math.max(1, this.canvas.clientWidth));
    gl.uniform1f(this.uniform.uEffect, this.ch.effectId || 0);
    gl.uniform3f(this.uniform.uCoreColor, cc[0], cc[1], cc[2]);

    gl.drawArrays(gl.TRIANGLES, 0, this.count);

    if (useBloom) {
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.blurA.fbo);
      gl.viewport(0, 0, this.blurA.w, this.blurA.h);
      this.drawQuadPass(this.brightProg, (g, p) => {
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, this.sceneFBO.tex);
        g.uniform1i(g.getUniformLocation(p, 'uTex'), 0);
      });

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.blurB.fbo);
      gl.viewport(0, 0, this.blurB.w, this.blurB.h);
      this.drawQuadPass(this.blurProg, (g, p) => {
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, this.blurA.tex);
        g.uniform1i(g.getUniformLocation(p, 'uTex'), 0);
        g.uniform2f(g.getUniformLocation(p, 'uStep'), 1.35 / this.blurA.w, 0);
      });

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.blurA.fbo);
      gl.viewport(0, 0, this.blurA.w, this.blurA.h);
      this.drawQuadPass(this.blurProg, (g, p) => {
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, this.blurB.tex);
        g.uniform1i(g.getUniformLocation(p, 'uTex'), 0);
        g.uniform2f(g.getUniformLocation(p, 'uStep'), 0, 1.35 / this.blurB.h);
      });

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      this.drawQuadPass(this.compProg, (g, p) => {
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, this.sceneFBO.tex);
        g.uniform1i(g.getUniformLocation(p, 'uScene'), 0);
        g.activeTexture(g.TEXTURE1);
        g.bindTexture(g.TEXTURE_2D, this.blurA.tex);
        g.uniform1i(g.getUniformLocation(p, 'uBloom'), 1);
        const gain = this.mode === 2 ? 0.88 : this.mode === 1 ? 0.66 : 0.56;
        g.uniform1f(g.getUniformLocation(p, 'uBloomGain'), gain);
      });
    }
  }

  draw() {
    if (!this.data || !this.ch || this.turning) return;
    this.drawBackdrop();
    if (this.gl) this.renderWebGL();
    else if (this.soft) this.drawSoft();
    this.drawAir();
  }

  drawBackdrop() {
    const c = this.backCtx;
    if (!c || !this.ch) return;
    const w = this.backdrop.width, h = this.backdrop.height, t = this.time;
    c.clearRect(0, 0, w, h);
    const kind = this.ch.atmosphere;

    if (this.sprites) {
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 28; i++) {
        const p = this.particles[i];
        const tw = 0.20 + 0.80 * Math.sin(t * 0.9 + p.phase) ** 2;
        c.globalAlpha = (0.08 + 0.24 * p.bright) * tw;
        const sz = (5 + p.r * 7) * Math.min(1.2, w / 520);
        c.drawImage(p.bright > 0.78 ? this.sprites.star : this.sprites.orb, p.x * w - sz / 2, p.y * h * 0.72 - sz / 2, sz, sz);
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }

    if (kind === 'sakura_moon') {
      this.ensureMoon(w, h);
      const rise = Math.min(1, t / 2.2);
      const ease = rise * rise * (3 - 2 * rise);
      const mx = w * 0.28 - this.moonCanvas.width * 0.5 + this.view[0] * -10;
      const my = h * (0.26 - 0.03 * ease) - this.moonCanvas.height * 0.5 + this.view[1] * -8;
      c.globalAlpha = 0.88 * ease;
      c.drawImage(this.moonCanvas, mx, my);
      c.globalAlpha = 1;
    }

    if (kind === 'orchid_ribbons') {
      c.save();
      c.globalCompositeOperation = 'screen';
      const open = Math.min(1, t / 2.6);
      const cx = w * 0.5, cy = h * 0.48, sc = Math.min(w, h) * 0.021 * open;
      for (let s = 0; s < 5; s++) {
        const spread = 0.88 + s * 0.065;
        const pulsePos = ((t * 0.34 + s * 0.19) % 1);
        c.beginPath();
        for (let k = 0; k <= 64; k++) {
          const u = k / 64;
          const a = u * TAU;
          const hx = 16 * Math.sin(a) ** 3;
          const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
          const wave = Math.sin(a * 3 + t * 1.4 + s) * 1.2;
          const px = cx + (hx * spread + wave) * sc;
          const py = cy + (hy * spread + wave * 0.5) * sc;
          if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.strokeStyle = s % 2 ? '#ff62d2' : '#b76cff';
        c.lineWidth = s === 2 ? 2.2 : 1.1;
        c.globalAlpha = (0.14 + 0.10 * Math.sin(t * 1.2 + s)) * open;
        c.stroke();

        const pa = pulsePos * TAU;
        const px = cx + 16 * Math.sin(pa) ** 3 * spread * sc;
        const py = cy - (13 * Math.cos(pa) - 5 * Math.cos(2 * pa) - 2 * Math.cos(3 * pa) - Math.cos(4 * pa)) * spread * sc;
        const pSz = 26 * Math.min(1.1, w / 500);
        c.globalAlpha = 0.72 * open;
        c.drawImage(this.sprites.orb, px - pSz / 2, py - pSz / 2, pSz, pSz);
      }
      c.restore();
    }

    if (kind === 'lotus_frost') {
      const frost = 0.5 + 0.5 * Math.sin(t * 0.38);
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.14 + i / 4) % 1;
        const rad = 24 + p * w * 0.50;
        c.globalAlpha = (1 - p) * 0.24;
        c.strokeStyle = frost > 0.5 ? '#ffd6a6' : '#8ef4ff';
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(w * 0.5, h * 0.84, rad, rad * 0.16, 0, 0, TAU);
        c.stroke();
      }
      c.restore();
    }
  }

  drawAir() {
    const c = this.overlay, w = this.atmosphere.width, h = this.atmosphere.height, t = this.time;
    if (!c || !this.ch || !this.sprites) return;
    c.clearRect(0, 0, w, h);

    const kind = this.ch.atmosphere;
    const bloom = Math.min(1, t / 2.5);
    const formation = Math.max(0, 1 - t / 4.8);
    const scaleW = Math.min(1.25, w / 500);

    c.globalCompositeOperation = 'screen';

    if (kind === 'rose_threads' || kind === 'peony_silk' || kind === 'lily_veins') {
      const strands = kind === 'lily_veins' ? 4 : 6;
      for (let k = 0; k < strands; k++) {
        const alpha = (0.28 * formation + 0.16 * bloom) * (0.65 + 0.35 * Math.sin(t * 1.1 + k));
        const turn = k * 1.05 + t * 0.62;
        c.globalAlpha = alpha;
        c.strokeStyle = k % 2 ? '#fff0f5' : this.ch.accent;
        c.lineWidth = k % 3 === 0 ? 1.7 : 0.95;
        c.beginPath();
        for (let j = 0; j <= 42; j++) {
          const u = j / 42;
          const a = turn + u * 7.6;
          const amp = (0.09 + 0.30 * Math.sin(Math.PI * u)) * w;
          const x = w * 0.5 + Math.sin(a) * amp;
          const y = h * (0.84 - u * 0.68) + Math.cos(a) * h * 0.04;
          if (j === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();

        const bu = (t * 0.24 + k * 0.17) % 1;
        const ba = turn + bu * 7.6;
        const bAmp = (0.09 + 0.30 * Math.sin(Math.PI * bu)) * w;
        const bx = w * 0.5 + Math.sin(ba) * bAmp;
        const by = h * (0.84 - bu * 0.68) + Math.cos(ba) * h * 0.04;
        const bSz = 16 * scaleW;
        c.globalAlpha = 0.72 * bloom;
        c.drawImage(this.sprites.orb, bx - bSz / 2, by - bSz / 2, bSz, bSz);
      }
    }

    if (kind === 'sunflower_swarm') {
      for (let i = 0; i < 64; i++) {
        const p = this.particles[i];
        const age = Math.max(0, t - p.depart);
        const e = Math.min(1, age / 2.9);
        const ease = e * e * (3 - 2 * e);
        const swirl = (1 - ease) * Math.sin(t * 2.2 + p.phase) * 0.18;
        const fx = lerp(p.x, p.tx, ease) + swirl + Math.sin(t * 0.8 + p.phase) * 0.03 * ease;
        const fy = lerp(p.y, p.ty, ease) + Math.cos(t * 0.9 + p.phase) * 0.025 * ease;
        const tw = 0.35 + 0.65 * Math.sin(t * 4.5 + p.phase) ** 2;
        const sz = (7 + p.r * 9) * scaleW * (0.7 + 0.5 * (1 - ease));
        c.globalAlpha = (0.28 + 0.55 * p.bright) * tw * Math.min(1, age * 1.4);
        c.drawImage(this.sprites.orb, fx * w - sz / 2, fy * h - sz / 2, sz, sz);
      }
    } else {
      const speedMult = kind === 'lavender_vortex' ? 0.95 : 0.48;
      for (let i = 0; i < 52; i++) {
        const p = this.particles[i];
        const travel = ((p.y - t * p.speed * speedMult) % 1 + 1) % 1;
        const swirl = Math.sin(t * 0.52 + p.phase + travel * 5.2);
        const x = ((p.x + swirl * p.drift * (1 + formation * 2.8) + 1) % 1) * w;
        const y = travel * h;
        const tw = 0.25 + 0.75 * Math.sin(t * 1.1 + p.phase) ** 2;
        const sz = (6 + p.r * 10) * scaleW;
        c.globalAlpha = (0.14 + 0.48 * p.bright) * tw * Math.min(1, 0.25 + t * 0.65);
        c.drawImage(p.bright > 0.84 ? this.sprites.star : this.sprites.orb, x - sz / 2, y - sz / 2, sz, sz);
      }
    }

    if (kind === 'sakura_moon') {
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 24; i++) {
        const p = this.particles[i];
        const v = ((p.y + t * (0.042 + p.speed * 0.55)) % 1 + 1) % 1;
        const x = ((p.x + t * 0.025 + 0.09 * Math.sin(t * 0.9 + p.phase + v * 5.0)) % 1 + 1) % 1 * w;
        const y = v * h;
        const rot = t * 1.1 + p.phase;
        const sz = (9 + p.r * 11) * scaleW;
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.scale(0.32 + 0.68 * Math.abs(Math.sin(rot * 0.85)), 1);
        c.globalAlpha = (0.28 + 0.48 * p.bright) * bloom;
        c.drawImage(this.sprites.petal, -sz / 2, -sz / 2, sz, sz);
        c.restore();
      }
    }

    if (kind === 'lotus_frost') {
      const frost = 1.0 - (0.5 + 0.5 * Math.sin(t * 0.38));
      for (let i = 0; i < 16; i++) {
        const p = this.particles[i + 20];
        const v = ((p.y + t * (0.022 + p.speed * 0.35)) % 1 + 1) % 1;
        const x = (p.x + 0.05 * Math.sin(t * 0.7 + p.phase)) * w;
        const y = v * h;
        const sz = (12 + p.r * 14) * scaleW;
        c.save();
        c.translate(x, y);
        c.rotate(t * (0.5 + p.bright * 0.6) + p.phase);
        c.globalAlpha = (0.14 + 0.42 * frost) * bloom;
        c.drawImage(this.sprites.flake, -sz / 2, -sz / 2, sz, sz);
        c.restore();
      }
    }

    if (kind === 'daisy_dusk') {
      const dusk = 0.5 + 0.5 * Math.sin(t * 0.44 - 0.7);
      const gx = w * (0.5 + 0.26 * Math.sin(t * 0.44));
      const gy = h * (0.36 + 0.14 * Math.cos(t * 0.31));
      const rad = Math.min(w, h) * 0.55;
      const g = c.createRadialGradient(gx, gy, 0, gx, gy, rad);
      g.addColorStop(0, dusk > 0.5 ? 'rgba(255, 178, 72, 0.18)' : 'rgba(210, 228, 255, 0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = bloom;
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }

    if (this.trail.length) {
      c.globalCompositeOperation = 'screen';
      for (let i = this.trail.length - 1; i >= 0; i--) {
        const m = this.trail[i];
        m.x += m.vx * 0.35;
        m.y += m.vy * 0.35;
        m.life -= 0.032;
        if (m.life <= 0) {
          this.trail.splice(i, 1);
          continue;
        }
        const sz = (12 * m.size * m.life) * scaleW;
        c.globalAlpha = m.life * 0.75;
        c.drawImage(this.sprites.orb, m.x * w - sz / 2, m.y * h - sz / 2, sz, sz);
      }
    }

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  drawSoft() {
    const c = this.soft, w = this.canvas.width, h = this.canvas.height, t = this.time, d = this.data;
    if (w < 2 || h < 2) return;
    const aspect = w / h, fit = Math.min(0.352, aspect * 0.465) * this.zoom;
    this.view[0] = lerp(this.view[0], this.pointer[0], 0.08);
    this.view[1] = lerp(this.view[1], this.pointer[1], 0.08);
    const yaw = (this.reduced ? 0 : 0.12 * Math.sin(t * 0.44)) + this.view[0] * 0.18 + this.dragOrbit[0];
    const pitch = (this.reduced ? 0 : 0.025 * Math.sin(t * 0.34)) - this.view[1] * 0.10 + this.dragOrbit[1];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    const items = [];
    for (const i of this.samples) {
      let g = clamp((t - d[i + 14]) / 1.45);
      if (g <= 0.005) continue;
      g = g * g * (3 - 2 * g);
      let x = lerp(d[i + 3], d[i], g), y = lerp(d[i + 4], d[i + 1], g), z = lerp(d[i + 5], d[i + 2], g);
      const sway = clamp((y + 2.55) / 4.7);
      x += 0.052 * Math.sin(t * 0.85 + y * 0.58) * sway;
      z += 0.038 * Math.cos(t * 0.71 + y * 0.58) * sway;
      const X = cy * x + sy * z, Z0 = -sy * x + cy * z;
      const Y = cp * y - sp * Z0, Z = sp * y + cp * Z0;
      const proj = 6.9 / (6.9 - Z);
      const sx = w * 0.5 + (X * fit * proj / aspect) * w * 0.5;
      const yy = h * 0.5 - (Y + 0.14) * fit * proj * h * 0.5;
      if (sx < 0 || sx > w || yy < 0 || yy > h) continue;
      const light = 0.62 + 0.66 * Math.abs(d[i + 6] * -0.36 + d[i + 7] * 0.59 + d[i + 8] * 0.71);
      items.push([sx, yy, Z, light, i]);
    }
    items.sort((a, b) => a[2] - b[2]);
    c.clearRect(0, 0, w, h);
    const size = Math.max(1.4, h / 280), chars = '·:+*ox%#W@';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${Math.max(4, h / 135)}px monospace`;
    for (const [x, y, z, l, i] of items) {
      c.fillStyle = `rgb(${Math.round(clamp(Math.pow(d[i + 9] * l, 0.74)) * 255)},${Math.round(clamp(Math.pow(d[i + 10] * l, 0.74)) * 255)},${Math.round(clamp(Math.pow(d[i + 11] * l, 0.74)) * 255)})`;
      if (this.mode === 1 && d[i + 15] < 1.5) c.fillText(chars[(i / 16 | 0) % chars.length], x, y);
      else c.fillRect(x - size * 0.5, y - size * 0.5, size * (1 + 0.16 * z), size * (1 + 0.16 * z));
    }
  }

  captureInto(targetCanvas) {
    if (!targetCanvas || !this.ch) return false;
    const w = Math.max(2, Math.round(this.canvas.width * 0.75));
    const h = Math.max(2, Math.round(this.canvas.height * 0.75));
    if (targetCanvas.width !== w || targetCanvas.height !== h) {
      targetCanvas.width = w;
      targetCanvas.height = h;
    }
    try {
      if (this.gl) this.renderWebGL();
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      if (this.backdrop) ctx.drawImage(this.backdrop, 0, 0, w, h);
      ctx.drawImage(this.canvas, 0, 0, w, h);
      ctx.drawImage(this.atmosphere, 0, 0, w, h);
      return true;
    } catch {
      return false;
    }
  }
}

window.BotanicalRenderer = BotanicalRenderer;
})();
