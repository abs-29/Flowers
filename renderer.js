/* Herbarium of Light — Vol. III Video-Authentic WebGL Botanical Engine.
   Progressive tip-to-tip drawing, dark-interior neon-lace -> radial velvet bloom,
   10 species-specific reveals, quarter-res filmic bloom & dual-depth atmosphere. */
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

  float isFloret = (aInfo.y > 1.5 && aInfo.y < 2.5) ? 1.0 : 0.0;
  float isLavender = (uEffect > 3.5 && uEffect < 4.5) ? 1.0 : 0.0;
  float isSunflower = (uEffect > 1.5 && uEffect < 2.5) ? 1.0 : 0.0;

  /* Stems, leaves, paper, ribbons keep full geometry early and draw progressively via UV wipe */
  float bloomDur = (isLavender > 0.5 && isFloret > 0.5) ? 2.65 : (aInfo.y > 0.5 && aInfo.y < 1.5) ? 1.15 : (aInfo.y > 2.5) ? 1.20 : 2.15;
  float bloom = smoothstep(0.0, bloomDur, age);
  /* Elastic-free lush botanical ease */
  float openEase = bloom * bloom * (3.0 - 2.0 * bloom);
  vec3 p = mix(aClosed, aPos, openEase);

  /* Lavender Spiral Vortex Assembly (Video 9: FLY_SPIN + swirling galaxy before lock-in) */
  if (isLavender > 0.5 && isFloret > 0.5) {
    float rem = 1.0 - openEase;
    float spinAng = rem * rem * (5.4 + fract(aInfo.x * 13.7) * 3.6) + uTime * 0.65 * rem;
    float cs = cos(spinAng), sn = sin(spinAng);
    p = vec3(cs * p.x + sn * p.z, p.y + rem * 0.28 * sin(spinAng * 1.3), -sn * p.x + cs * p.z);
  }

  /* Sunflower Seed Swarm Convergence (Video 8) */
  if (isSunflower > 0.5 && isFloret > 0.5) {
    float rem = 1.0 - openEase;
    float swirl = rem * (2.6 + fract(aInfo.x * 17.1) * 2.2);
    float cs = cos(swirl), sn = sin(swirl);
    vec3 delta = p - aPos;
    p = aPos + vec3(cs * delta.x + sn * delta.z, delta.y + rem * 0.14 * sin(swirl), -sn * delta.x + cs * delta.z);
  }

  /* Tulip Breathing Chalice Motion (Video 3: BREATH_TURN) */
  if (uEffect > 4.5 && uEffect < 5.5 && aInfo.y < 0.5) {
    float breath = sin(uTime * 1.10 + aInfo.x * 2.2) * 0.044 * openEase;
    p.xz *= (1.0 + breath * clamp(aUv.x, 0.0, 1.0));
  }

  /* Gentle multi-harmonic breeze */
  float strength = clamp((p.y + 2.55) / 4.7, 0.0, 1.0);
  float breezeAmp = (isLavender > 0.5) ? 1.50 : 1.0;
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
  vLight = openEase;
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
  vec3 c0 = vec3(0.54, 0.42, 0.98);
  vec3 c1 = vec3(0.42, 0.90, 1.00);
  vec3 c2 = vec3(1.00, 0.62, 0.84);
  vec3 c3 = vec3(1.00, 0.93, 0.74);
  float x = fract(t) * 4.0;
  if (x < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, x - 1.0));
  if (x < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, x - 2.0));
  return mix(c3, c0, smoothstep(0.0, 1.0, x - 3.0));
}

void main() {
  if (vAge < 0.0 || vLight < 0.005) discard;

  float uClamped = clamp(vUv.x, 0.0, 1.0);

  /* ---- 1. PROGRESSIVE TIP-TO-TIP DRAWING FOR STEMS, LEAVES, PAPER & RIBBONS ---- */
  float growSpark = 0.0;
  if ((vKind > 0.5 && vKind < 1.5) || vKind > 2.5) {
    float drawDur = (vKind > 3.5) ? 0.95 : (vKind > 2.5) ? 1.10 : 0.85;
    float drawFront = smoothstep(0.0, drawDur, vAge);
    if (uClamped > drawFront + 0.004) discard;
    /* Blazing comet drawing head right at the tip of the growing stem/ribbon/wrap */
    float tipDist = abs(uClamped - drawFront);
    growSpark = exp(-pow(tipDist / 0.055, 2.0)) * (1.0 - smoothstep(drawDur * 0.88, drawDur + 0.35, vAge));
  }

  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n = -n;

  vec3 keyDir = normalize(vec3(-0.64, 0.86, 1.0));
  vec3 fillDir = normalize(vec3(0.76, -0.22, 0.64));

  /* Daisy Day-to-Dusk moving sun direction (Video 6) */
  float duskMix = 0.0;
  if (uEffect > 5.5 && uEffect < 6.5) {
    duskMix = 0.5 + 0.5 * sin(uTime * 0.44 - 0.9);
    keyDir = normalize(vec3(mix(-0.78, 0.84, duskMix), mix(0.92, 0.30, duskMix), 0.84));
  }

  float diffuse = max(0.0, dot(n, keyDir));
  float bounce = max(0.0, dot(n, fillDir));
  float fresnel = pow(1.0 - abs(n.z), 2.5);
  float sheen = pow(max(0.0, dot(n, normalize(vec3(-0.28, 0.46, 1.0)))), 28.0);
  float edge = pow(abs(vUv.y - 0.5) * 2.0, 7.5);
  float tip = pow(uClamped, 9.0);

  /* Fine longitudinal & branching botanical veins */
  float vein = 0.0;
  float center = abs(vUv.y - 0.5);
  if (vKind < 1.5) {
    float line = sin(94.0 * (vUv.y - 0.5) + 8.5 * sin(uClamped * 3.14159) + uClamped * 8.0);
    float fine = pow(0.5 + 0.5 * line, 14.0);
    float branch = pow(0.5 + 0.5 * cos(64.0 * uClamped - 74.0 * center + 9.0 * center * center), 16.0);
    vein = (fine * 0.50 + branch * 0.26 + exp(-center * 88.0) * 0.85) * (0.24 + 0.76 * sin(uClamped * 3.14159));
  }

  vec3 base = vColor;
  float ao = 1.0;
  if (vKind < 0.5) {
    /* Dramatic deep fold AO matching diamondart.dev petal depth */
    ao = 0.32 + 0.68 * pow(uClamped, 0.58);
  }
  if (vKind > 2.5 && vKind < 3.5) {
    float crease = 0.78 + 0.22 * sin(vUv.y * 15.0);
    float fiber = 0.95 + 0.05 * sin(vUv.x * 85.0 + vUv.y * 42.0);
    base *= crease * fiber;
    ao = 0.64 + 0.36 * uClamped;
  }

  vec3 extraGlow = vec3(0.0);

  /* 0: Rose & 8: Peony — Subsurface Warm Core + Sunlit Rim (Videos 1, 7, 10) */
  if ((uEffect < 0.5 || (uEffect > 7.5 && uEffect < 8.5)) && vKind < 0.5) {
    float coreMask = pow(1.0 - uClamped, 2.0);
    float pulse = 0.84 + 0.16 * sin(uTime * 1.45 + vWorld.y * 1.2);
    extraGlow += uCoreColor * coreMask * 0.58 * pulse;
    extraGlow += mix(base, vec3(1.0, 0.94, 0.92), 0.76) * (edge * 0.28 + tip * 0.42) * (0.65 + 0.35 * diffuse);
  }

  /* 1: Lily — Traveling Bioluminescent Vein Pulse */
  if (uEffect > 0.5 && uEffect < 1.5 && vKind < 0.5) {
    float wavePos = fract(uTime * 0.35 - vWorld.y * 0.12);
    float veinWave = exp(-pow((uClamped - wavePos) / 0.14, 2.0));
    extraGlow += mix(uCoreColor, vec3(1.0, 0.90, 1.0), 0.52) * (vein * 0.62 + veinWave * vein * 1.35 + veinWave * 0.20);
  }

  /* 2: Sunflower — Solar Grazing Warmth & Seed Glints (Video 8) */
  if (uEffect > 1.5 && uEffect < 2.5) {
    if (vKind > 1.5 && vKind < 2.5) {
      float glint = pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.6, 1.0)))), 14.0);
      extraGlow += vec3(1.0, 0.80, 0.26) * glint * 0.62;
    } else if (vKind < 0.5) {
      extraGlow += vec3(1.0, 0.74, 0.16) * (tip * 0.28 + fresnel * 0.26);
    }
  }

  /* 3: Sakura — Moonlit Silver Rim & Translucent Blossom Glow (Video 2) */
  if (uEffect > 2.5 && uEffect < 3.5) {
    float moonRim = pow(max(0.0, dot(n, normalize(vec3(-0.45, 0.82, 0.45)))), 3.0);
    if (vKind < 0.5) {
      extraGlow += vec3(0.94, 0.90, 1.0) * (fresnel * 0.38 + moonRim * 0.28 + tip * 0.24);
    } else if (vKind > 2.5 && vKind < 3.5) {
      extraGlow += vec3(0.78, 0.74, 0.98) * fresnel * 0.42;
    }
  }

  /* 4: Lavender — Swirling Galaxy Spark -> Twilight Violet Mist (Video 9) */
  if (uEffect > 3.5 && uEffect < 4.5 && vKind > 1.5 && vKind < 2.5) {
    float inFlight = 1.0 - vLight;
    float shimmer = 0.75 + 0.25 * sin(uTime * 2.6 + vWorld.x * 4.0 + vWorld.y * 3.0);
    extraGlow += vec3(0.76, 0.66, 1.0) * (fresnel * 0.52 * shimmer + inFlight * 0.85);
  }

  /* 5: Tulip — Opalescent Iridescence & Fine Veined Rim (Video 3) */
  if (uEffect > 4.5 && uEffect < 5.5 && vKind < 0.5) {
    float phase = uClamped * 0.54 + abs(vUv.y - 0.5) * 0.98 + fresnel * 0.72 + uTime * 0.09;
    vec3 opal = opalPalette(phase);
    base = mix(base, opal, 0.66);
    float fineStripe = pow(0.5 + 0.5 * sin(vUv.y * 130.0 + uClamped * 6.0), 10.0);
    extraGlow += opal * (fresnel * 0.64 + fineStripe * 0.34 + tip * 0.26);
  }

  /* 6: Daisy — Living Day-to-Dusk Moving Light Pool (Video 6) */
  vec3 tintLight = vec3(1.0);
  if (uEffect > 5.5 && uEffect < 6.5) {
    float poolX = sin(uTime * 0.44) * 1.15;
    float poolY = 0.55 + cos(uTime * 0.31) * 0.65;
    float dPool = length((vWorld.xy - vec2(poolX, poolY)) * vec2(0.72, 0.62));
    float pool = exp(-dPool * dPool * 1.15);
    vec3 dawnCol = vec3(0.86, 0.94, 1.10);
    vec3 duskCol = vec3(1.30, 0.72, 0.30);
    tintLight = mix(dawnCol, duskCol, duskMix) * (0.72 + 0.56 * pool);
    extraGlow += duskCol * pool * duskMix * fresnel * 0.40;
  }

  /* 7: Orchid — Luminous Magenta Ribbon Pulse Reflection (Video 5) */
  if (uEffect > 6.5 && uEffect < 7.5 && vKind < 0.5) {
    float pulse = 0.5 + 0.5 * sin(uTime * 2.2 - uClamped * 6.5);
    extraGlow += vec3(1.0, 0.36, 0.90) * (fresnel * 0.48 + edge * 0.38 * pulse);
  }

  /* 9: Lotus — Video 4 Frozen Ice Bloom (0..3.6s) -> Sweeping Golden-Rose Thaw Wave (3.6..6.0s)! */
  if (uEffect > 8.5) {
    float thawSweep = smoothstep(3.4, 5.9, uTime);
    /* After initial dramatic thaw, breathe gently between frost shimmer and golden warmth */
    float postCycle = smoothstep(6.5, 8.0, uTime) * (0.28 * (0.5 - 0.5 * cos((uTime - 6.5) * 0.42)));
    float localY = clamp((vWorld.y + 1.9) / 3.2, 0.0, 1.0);
    float warmMask = smoothstep(localY - 0.22, localY + 0.14, thawSweep * 1.28 - postCycle);
    /* Bright golden-amber melting seam right along the thaw boundary! */
    float meltSeam = exp(-pow((localY - (thawSweep * 1.24 - 0.08)) / 0.09, 2.0)) * smoothstep(3.3, 3.8, uTime) * (1.0 - smoothstep(5.6, 6.2, uTime));

    vec3 frostBase = mix(vec3(0.42, 0.72, 0.92), vec3(0.86, 0.97, 1.0), clamp(dot(base, vec3(0.3, 0.6, 0.1)) * 1.3 + 0.15, 0.0, 1.0));
    float crystal = pow(0.5 + 0.5 * sin(vWorld.x * 42.0 + vWorld.y * 46.0 + uTime * 1.6), 16.0);
    base = mix(frostBase, base * vec3(1.08, 0.92, 0.80), warmMask);
    extraGlow += mix(
      vec3(0.58, 0.94, 1.0) * (fresnel * 0.62 + crystal * 0.55 + edge * 0.32),
      vec3(1.0, 0.78, 0.44) * (fresnel * 0.38 + (1.0 - uClamped) * 0.42),
      warmMask
    );
    extraGlow += vec3(1.0, 0.82, 0.35) * meltSeam * 1.45;
  }

  /* ---- 2. FULL SHADED BOTANICAL COLOR ---- */
  vec3 shaded = base * (0.22 + 1.12 * diffuse + 0.36 * bounce) * ao * tintLight;
  shaded += mix(base, vec3(1.0, 0.91, 0.84), 0.68) * fresnel * (vKind < 0.5 ? 0.40 : 0.24);
  shaded += vec3(1.0, 0.95, 0.88) * sheen * (vKind > 3.5 ? 0.72 : vKind > 2.5 ? 0.12 : 0.20);
  shaded += mix(base, vec3(1.0, 0.88, 0.84), 0.56) * vein * (vKind < 0.5 ? 0.36 : 0.32);
  if (vKind < 0.5) {
    shaded += mix(base, vec3(1.0, 0.92, 0.90), 0.52) * (edge * 0.22 + tip * 0.32);
  }
  shaded += extraGlow;

  /* ---- 3. VIDEO 7 SIGNATURE REVEAL: DARK-INTERIOR NEON LACE -> RADIAL VELVET FILL WAVE ---- */
  vec3 lightColor = mix(base, vec3(1.0, 0.84, 0.76), 0.58);
  float contour = max(max(edge * 1.15, tip * 1.15), fresnel * 0.92);
  vec3 lace = lightColor * (contour * 1.95 + vein * 0.38);

  vec3 color = shaded;
  float alpha = smoothstep(0.0, 0.14, vLight);

  if (uMode > 1.5) {
    /* CONTOUR LACE MODE */
    float scan = 0.86 + 0.14 * sin(gl_FragCoord.y * 0.55 - uTime * 3.0);
    float laceAlpha = clamp(contour * 1.4 + vein * 0.55 + 0.08, 0.0, 1.0);
    color = (lace * 1.15 + shaded * 0.14) * scan;
    alpha *= laceAlpha;
  } else if (vKind < 0.5) {
    /* Petals: Act 1 = Pure luminous neon lace outline (0..1.1s)
               Act 2 = Glowing radial paint wave floods from root (u=0) -> tip (u=1) (0.95..2.55s)! */
    float laceGrow = smoothstep(0.0, 0.82, vAge);
    if (uClamped > laceGrow + 0.01) discard;
    float laceHead = exp(-pow((uClamped - laceGrow) / 0.065, 2.0)) * (1.0 - smoothstep(0.75, 1.15, vAge));

    float fillFront = smoothstep(0.95, 2.45, vAge);
    float filled = smoothstep(uClamped - 0.14, uClamped + 0.08, fillFront * 1.14);
    float paintWave = exp(-pow((uClamped - fillFront) / 0.085, 2.0)) * smoothstep(0.85, 1.15, vAge) * (1.0 - smoothstep(2.30, 2.75, vAge));

    /* During lace phase, interior is near-black dark velvet so ONLY glowing outlines shine (like Video 7 @ 00:01!) */
    vec3 laceOnly = lace + lightColor * laceHead * 1.65;
    color = mix(laceOnly, shaded, filled) + lightColor * paintWave * 1.10;
    float laceOpacity = clamp(contour * 1.65 + vein * 0.45 + laceHead * 1.8 + 0.12, 0.0, 1.0);
    alpha *= mix(laceOpacity, 1.0, filled);
  } else {
    /* Stems, leaves, paper, ribbons, florets: blazing comet spark along growing front */
    color = shaded + lightColor * growSpark * 1.85;
  }

  color = pow(max(color, vec3(0.0)), vec3(0.80));

  /* ---- 4. RAZOR-SHARP HIGH-CONTRAST ASCII TERMINAL MODE (uMode == 1.0) ---- */
  if (uMode > 0.5 && uMode < 1.5) {
    float cellSize = 5.8 * uPixel;
    vec2 cell = gl_FragCoord.xy / cellSize;
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    float idx = floor(clamp(lum * 16.5, 0.0, 15.99));
    vec2 tile = vec2(idx, mod(floor(cell.x) + floor(cell.y), 2.0));
    float mark = texture2D(uGlyphTex, (tile + fract(cell)) / vec2(16.0, 2.0)).r;
    /* Deep black void between characters + crisp luminous character strokes (Video 1 & 7 style!) */
    float glyphMask = smoothstep(0.16, 0.62, mark);
    float glyphBoost = mix(0.035, 1.88, glyphMask);
    float strength = vKind < 2.5 ? 0.96 : 0.72;
    color *= mix(1.0, glyphBoost, strength);
    color += lightColor * glyphMask * smoothstep(0.62, 1.0, lum) * 0.28;
    alpha *= mix(1.0, mix(0.18, 1.0, glyphMask), strength * 0.75);
  }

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
  float knee = smoothstep(0.30, 0.86, lum);
  gl_FragColor = vec4(s.rgb * knee * 1.25, 1.0);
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
  float outAlpha = clamp(base.a + max(glow.r, max(glow.g, glow.b)) * 0.90, 0.0, 1.0);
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
      this.worker = new Worker('./geometry-worker.js?v=7');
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
      /* Leave outermost 48px right edge free for book page drag-to-turn! */
      const r = area.getBoundingClientRect();
      if (r.right - e.clientX < 44) return;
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
    area.addEventListener('pointerleave', () => { this.pointer = [0, 0]; });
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
        ctx.globalAlpha = 0.78;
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
        ctx.strokeStyle = '#dffaff';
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
    const size = Math.round(Math.min(w, h) * 0.46);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const m = size / 2, r = size * 0.30;

    const halo = ctx.createRadialGradient(m, m, r * 0.72, m, m, m);
    halo.addColorStop(0, 'rgba(255, 240, 232, 0.42)');
    halo.addColorStop(0.42, 'rgba(224, 188, 212, 0.16)');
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
    for (let i = 0; i < 26; i++) {
      const a = rand() * TAU, d = rand() * r * 0.78, cr = r * (0.08 + rand() * 0.20);
      ctx.fillStyle = `rgba(98, 86, 98, ${(0.05 + rand() * 0.10).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, cr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    this.moonCanvas = c;
  }

  load(ch, vertices, initialTime = null) {
    this.ch = ch;
    this.time = initialTime !== null ? initialTime : (this.reduced ? 6.8 : 0);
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
    for (let i = 0; i < 96; i++) {
      this.particles.push({
        x: r(), y: r(),
        r: 0.45 + r() * 1.45,
        phase: r() * TAU,
        speed: 0.015 + r() * 0.036,
        bright: r(),
        drift: 0.008 + r() * 0.026,
        tx: 0.28 + r() * 0.44,
        ty: 0.20 + r() * 0.46,
        depart: 0.55 + r() * 2.1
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
      this.draw(true);
    } else if (this.soft) {
      this.data = vertices;
      this.count = vertices.length / 16;
      this.samples = [];
      const stride = Math.max(3, Math.ceil(this.count / 9000 / 3) * 3);
      for (let i = 0; i < this.count; i += stride) this.samples.push(i * 16);
      this.draw(true);
    }
  }

  replay() {
    this.time = this.reduced ? 6.8 : 0;
    this.last = performance.now();
    this.draw(true);
  }

  setTime(t) {
    this.time = clamp(t, 0, 14);
    this.draw(true);
  }

  setPause(p) {
    this.paused = p;
    this.last = performance.now();
  }

  setMode(m) {
    this.mode = m;
    if (!this.turning) this.draw(true);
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
      this.draw(false);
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
        g.uniform2f(g.getUniformLocation(p, 'uStep'), 1.38 / this.blurA.w, 0);
      });

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.blurA.fbo);
      gl.viewport(0, 0, this.blurA.w, this.blurA.h);
      this.drawQuadPass(this.blurProg, (g, p) => {
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, this.blurB.tex);
        g.uniform1i(g.getUniformLocation(p, 'uTex'), 0);
        g.uniform2f(g.getUniformLocation(p, 'uStep'), 0, 1.38 / this.blurB.h);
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
        const gain = this.mode === 2 ? 0.96 : this.mode === 1 ? 0.74 : 0.62;
        g.uniform1f(g.getUniformLocation(p, 'uBloomGain'), gain);
      });
    }
  }

  draw(force = false) {
    if (!this.data || !this.ch || (this.turning && !force)) return;
    this.drawBackdrop();
    if (this.gl) this.renderWebGL();
    else if (this.soft) this.drawSoft();
    this.drawAir();
  }

  /* Helper: Draw orbiting luminous silk threads split by depth (front vs back, Video 7!) */
  drawSilkStrands(c, w, h, t, isFront) {
    const scaleW = Math.min(1.25, w / 500);
    const intro = clamp((t - 1.2) / 2.2, 0, 1);
    if (intro <= 0.01) return;
    const strands = 4;
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let k = 0; k < strands; k++) {
      const idx = isFront ? k * 2 : k * 2 + 1;
      const turn = idx * 0.92 + t * 0.62;
      const drawLen = clamp((t - 1.0 - k * 0.28) / 1.4, 0, 1);
      if (drawLen <= 0.01) continue;
      const maxSteps = Math.max(2, Math.floor(44 * drawLen));

      c.globalAlpha = (isFront ? 0.28 : 0.16) * intro * (0.7 + 0.3 * Math.sin(t * 1.1 + idx));
      c.strokeStyle = idx % 2 ? '#fff0f7' : this.ch.accent;
      c.lineWidth = isFront ? (k === 0 ? 1.8 : 1.05) : 0.85;
      c.beginPath();
      let headX = w * 0.5, headY = h * 0.84;
      for (let j = 0; j <= maxSteps; j++) {
        const u = j / 44;
        const a = turn + u * 7.8;
        const amp = (0.09 + 0.30 * Math.sin(Math.PI * u)) * w;
        const x = w * 0.5 + Math.sin(a) * amp;
        const y = h * (0.84 - u * 0.68) + Math.cos(a) * h * 0.04;
        headX = x; headY = y;
        if (j === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();

      /* Comet spark at growing tip during intro, then traveling pulse bead */
      const bu = drawLen < 0.99 ? drawLen : ((t * 0.26 + idx * 0.19) % 1);
      const ba = turn + bu * 7.8;
      const bAmp = (0.09 + 0.30 * Math.sin(Math.PI * bu)) * w;
      const bx = drawLen < 0.99 ? headX : w * 0.5 + Math.sin(ba) * bAmp;
      const by = drawLen < 0.99 ? headY : h * (0.84 - bu * 0.68) + Math.cos(ba) * h * 0.04;
      const bSz = (isFront ? 18 : 13) * scaleW;
      c.globalAlpha = (isFront ? 0.82 : 0.45) * intro;
      c.drawImage(this.sprites.orb, bx - bSz / 2, by - bSz / 2, bSz, bSz);
    }
    c.restore();
  }

  /* Helper: Video 5 Progressive Shooting Neon Silk Heart Ribbons */
  drawHeartRibbons(c, w, h, t, isFront) {
    const scaleW = Math.min(1.25, w / 500);
    c.save();
    c.globalCompositeOperation = 'screen';
    const cx = w * 0.5, cy = h * 0.48, sc = Math.min(w, h) * 0.0215;
    const count = isFront ? 3 : 5;
    for (let s = 0; s < count; s++) {
      const idx = isFront ? s + 5 : s;
      const spread = 0.85 + s * 0.068;
      /* Shoot upward progressively from t = 0.0..2.1s! */
      const drawProg = clamp((t - s * 0.14) / 1.75, 0, 1);
      if (drawProg <= 0.01) continue;
      const steps = Math.max(2, Math.floor(72 * drawProg));

      c.beginPath();
      let lastX = cx, lastY = cy;
      for (let k = 0; k <= steps; k++) {
        const u = k / 72;
        /* Start from bottom point of heart (a = PI) and sweep around symmetrically! */
        const a = Math.PI + (idx % 2 === 0 ? 1 : -1) * u * TAU;
        const hx = 16 * Math.sin(a) ** 3;
        const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        const wave = Math.sin(a * 3 + t * 1.5 + idx) * 1.15;
        const px = cx + (hx * spread + wave) * sc;
        const py = cy + (hy * spread + wave * 0.5) * sc;
        lastX = px; lastY = py;
        if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.strokeStyle = idx % 2 ? '#ff58cc' : '#c070ff';
      c.lineWidth = isFront ? 1.5 : (s === 2 ? 2.2 : 1.1);
      c.globalAlpha = (isFront ? 0.22 : 0.26) * (0.7 + 0.3 * Math.sin(t * 1.4 + idx));
      c.stroke();

      /* Blazing comet head while drawing -> continuous traveling light pulses after */
      if (drawProg < 0.99) {
        const sz = 28 * scaleW;
        c.globalAlpha = 0.95;
        c.drawImage(this.sprites.star, lastX - sz / 2, lastY - sz / 2, sz, sz);
      } else {
        const pulseU = (t * 0.36 + idx * 0.21) % 1;
        const pa = Math.PI + (idx % 2 === 0 ? 1 : -1) * pulseU * TAU;
        const px = cx + 16 * Math.sin(pa) ** 3 * spread * sc;
        const py = cy - (13 * Math.cos(pa) - 5 * Math.cos(2 * pa) - 2 * Math.cos(3 * pa) - Math.cos(4 * pa)) * spread * sc;
        const sz = (isFront ? 24 : 20) * scaleW;
        c.globalAlpha = isFront ? 0.85 : 0.62;
        c.drawImage(this.sprites.orb, px - sz / 2, py - sz / 2, sz, sz);
      }
    }
    c.restore();
  }

  /* ---- BACKDROP LAYER (Behind 3D Flower) ---- */
  drawBackdrop() {
    const c = this.backCtx;
    if (!c || !this.ch) return;
    const w = this.backdrop.width, h = this.backdrop.height, t = this.time;
    c.clearRect(0, 0, w, h);
    const kind = this.ch.atmosphere;
    const scaleW = Math.min(1.25, w / 500);

    /* Starlight bokeh across deep night */
    if (this.sprites) {
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 30; i++) {
        const p = this.particles[i];
        const tw = 0.18 + 0.82 * Math.sin(t * 0.95 + p.phase) ** 2;
        c.globalAlpha = (0.08 + 0.26 * p.bright) * tw;
        const sz = (5 + p.r * 7) * scaleW;
        c.drawImage(p.bright > 0.78 ? this.sprites.star : this.sprites.orb, p.x * w - sz / 2, p.y * h * 0.75 - sz / 2, sz, sz);
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }

    /* Sakura Full Moon rises FIRST (0.0..1.4s, Video 2!) + back-layer petals */
    if (kind === 'sakura_moon') {
      this.ensureMoon(w, h);
      const rise = Math.min(1, t / 1.4);
      const ease = rise * rise * (3 - 2 * rise);
      const mx = w * 0.28 - this.moonCanvas.width * 0.5 + this.view[0] * -10;
      const my = h * (0.25 - 0.025 * ease) - this.moonCanvas.height * 0.5 + this.view[1] * -8;
      c.globalAlpha = 0.92 * ease;
      c.drawImage(this.moonCanvas, mx, my);
      c.globalAlpha = 1;

      const storm = clamp((t - 2.0) / 1.8, 0, 1);
      if (storm > 0.01 && this.sprites) {
        for (let i = 14; i < 28; i++) {
          const p = this.particles[i];
          const v = ((p.y + t * (0.032 + p.speed * 0.45)) % 1 + 1) % 1;
          const x = ((p.x + t * 0.022 + 0.07 * Math.sin(t * 0.8 + p.phase + v * 5.0)) % 1 + 1) % 1 * w;
          const y = v * h;
          const rot = t * 0.95 + p.phase;
          const sz = (7 + p.r * 8) * scaleW;
          c.save();
          c.translate(x, y);
          c.rotate(rot);
          c.scale(0.35 + 0.65 * Math.abs(Math.sin(rot * 0.8)), 1);
          c.globalAlpha = (0.18 + 0.28 * p.bright) * storm;
          c.drawImage(this.sprites.petal, -sz / 2, -sz / 2, sz, sz);
          c.restore();
        }
      }
    }

    /* Rose / Peony / Lily Back-Layer Orbiting Silk Threads */
    if (kind === 'rose_threads' || kind === 'peony_silk' || kind === 'lily_veins') {
      this.drawSilkStrands(c, w, h, t, false);
    }

    /* Orchid Progressive Shooting Silk Heart Ribbons (Back Layer) */
    if (kind === 'orchid_ribbons') {
      this.drawHeartRibbons(c, w, h, t, false);
    }

    /* Lotus Concentric Moonlit Water Ripples (Frozen cyan -> Warm rose-gold) */
    if (kind === 'lotus_frost') {
      const warm = smoothstepJS(3.4, 5.9, t);
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.15 + i / 4) % 1;
        const rad = 24 + p * w * 0.50;
        c.globalAlpha = (1 - p) * 0.28;
        c.strokeStyle = warm > 0.5 ? '#ffd4a0' : '#8ef4ff';
        c.lineWidth = 1.25;
        c.beginPath();
        c.ellipse(w * 0.5, h * 0.84, rad, rad * 0.16, 0, 0, TAU);
        c.stroke();
      }
      c.restore();
    }
  }

  /* ---- FOREGROUND LAYER (In Front of 3D Flower) ---- */
  drawAir() {
    const c = this.overlay, w = this.atmosphere.width, h = this.atmosphere.height, t = this.time;
    if (!c || !this.ch || !this.sprites) return;
    c.clearRect(0, 0, w, h);

    const kind = this.ch.atmosphere;
    const bloom = Math.min(1, t / 2.5);
    const formation = Math.max(0, 1 - t / 4.8);
    const scaleW = Math.min(1.25, w / 500);

    c.globalCompositeOperation = 'screen';

    /* Front-Layer Orbiting Silk Threads for Rose, Peony, Lily */
    if (kind === 'rose_threads' || kind === 'peony_silk' || kind === 'lily_veins') {
      this.drawSilkStrands(c, w, h, t, true);
    }

    /* Orchid Front-Layer Silk Heart Pulses */
    if (kind === 'orchid_ribbons') {
      this.drawHeartRibbons(c, w, h, t, true);
    }

    /* Sunflower Converging Golden Pollen / Firefly Swarm (Video 8!) */
    if (kind === 'sunflower_swarm') {
      for (let i = 0; i < 74; i++) {
        const p = this.particles[i];
        const age = Math.max(0, t - p.depart);
        const e = Math.min(1, age / 2.6);
        const ease = e * e * (3 - 2 * e);
        const swirl = (1 - ease) * Math.sin(t * 2.5 + p.phase) * 0.20;
        const fx = lerp(p.x, p.tx, ease) + swirl + Math.sin(t * 0.85 + p.phase) * 0.03 * ease;
        const fy = lerp(p.y, p.ty, ease) + Math.cos(t * 0.95 + p.phase) * 0.025 * ease;
        const tw = 0.35 + 0.65 * Math.sin(t * 4.8 + p.phase) ** 2;
        const sz = (7 + p.r * 9.5) * scaleW * (0.72 + 0.52 * (1 - ease));
        c.globalAlpha = (0.30 + 0.58 * p.bright) * tw * Math.min(1, age * 1.5);
        c.drawImage(p.bright > 0.80 ? this.sprites.star : this.sprites.orb, fx * w - sz / 2, fy * h - sz / 2, sz, sz);
      }
    } else {
      const speedMult = kind === 'lavender_vortex' ? 1.05 : 0.48;
      for (let i = 0; i < 50; i++) {
        const p = this.particles[i];
        const travel = ((p.y - t * p.speed * speedMult) % 1 + 1) % 1;
        const swirl = Math.sin(t * 0.55 + p.phase + travel * 5.2);
        const x = ((p.x + swirl * p.drift * (1 + formation * 3.0) + 1) % 1) * w;
        const y = travel * h;
        const tw = 0.25 + 0.75 * Math.sin(t * 1.15 + p.phase) ** 2;
        const sz = (6 + p.r * 10) * scaleW;
        c.globalAlpha = (0.14 + 0.48 * p.bright) * tw * Math.min(1, 0.25 + t * 0.65);
        c.drawImage(p.bright > 0.84 ? this.sprites.star : this.sprites.orb, x - sz / 2, y - sz / 2, sz, sz);
      }
    }

    /* Sakura Front-Layer 3D Tumbling Cherry Blossom Petal Storm (Video 2!) */
    if (kind === 'sakura_moon') {
      const storm = clamp((t - 2.0) / 1.8, 0, 1);
      if (storm > 0.01) {
        c.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 20; i++) {
          const p = this.particles[i];
          const v = ((p.y + t * (0.044 + p.speed * 0.58)) % 1 + 1) % 1;
          const x = ((p.x + t * 0.028 + 0.095 * Math.sin(t * 0.95 + p.phase + v * 5.0)) % 1 + 1) % 1 * w;
          const y = v * h;
          const rot = t * 1.15 + p.phase;
          const sz = (9 + p.r * 12) * scaleW;
          c.save();
          c.translate(x, y);
          c.rotate(rot);
          c.scale(0.32 + 0.68 * Math.abs(Math.sin(rot * 0.85)), 1);
          c.globalAlpha = (0.30 + 0.50 * p.bright) * storm;
          c.drawImage(this.sprites.petal, -sz / 2, -sz / 2, sz, sz);
          c.restore();
        }
      }
    }

    /* Lotus Rotating 6-Arm Crystal Snowflakes (Dense during Frozen Act 0..4s, gentler after thaw!) */
    if (kind === 'lotus_frost') {
      const warm = smoothstepJS(3.4, 5.9, t);
      const frostAmt = 1.0 - warm * 0.72;
      for (let i = 0; i < 18; i++) {
        const p = this.particles[i + 20];
        const v = ((p.y + t * (0.024 + p.speed * 0.36)) % 1 + 1) % 1;
        const x = (p.x + 0.055 * Math.sin(t * 0.72 + p.phase)) * w;
        const y = v * h;
        const sz = (12 + p.r * 15) * scaleW;
        c.save();
        c.translate(x, y);
        c.rotate(t * (0.52 + p.bright * 0.62) + p.phase);
        c.globalAlpha = (0.20 + 0.52 * frostAmt) * Math.min(1, t * 0.9);
        c.drawImage(this.sprites.flake, -sz / 2, -sz / 2, sz, sz);
        c.restore();
      }
    }

    /* Daisy Moving Golden-Hour Sunbeam Pool (Video 6!) */
    if (kind === 'daisy_dusk') {
      const dusk = 0.5 + 0.5 * Math.sin(t * 0.44 - 0.9);
      const gx = w * (0.5 + 0.26 * Math.sin(t * 0.44));
      const gy = h * (0.36 + 0.14 * Math.cos(t * 0.31));
      const rad = Math.min(w, h) * 0.56;
      const g = c.createRadialGradient(gx, gy, 0, gx, gy, rad);
      g.addColorStop(0, dusk > 0.5 ? 'rgba(255, 178, 72, 0.20)' : 'rgba(210, 228, 255, 0.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = bloom;
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }

    /* Interactive Pointer Stardust Trail */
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

  /* Composites the ENTIRE Right Plate (dark aura, frame, labels, backdrop, WebGL flower, atmosphere)
     onto an offscreen canvas so the 3D curved page flip matches the live right page 1:1! */
  captureFullPlate(targetCanvas, plateIndex) {
    if (!targetCanvas || !this.ch) return false;
    const rightEl = this.canvas.closest('.page-right');
    const stageEl = this.canvas.parentElement;
    const rr = rightEl ? rightEl.getBoundingClientRect() : stageEl.getBoundingClientRect();
    const sr = stageEl.getBoundingClientRect();

    const w = Math.max(256, Math.min(768, Math.round(rr.width * 1.35)));
    const h = Math.max(256, Math.min(1024, Math.round(rr.height * 1.35)));
    targetCanvas.width = w;
    targetCanvas.height = h;
    const sx = w / Math.max(1, rr.width);
    const sy = h / Math.max(1, rr.height);

    try {
      if (this.gl) this.renderWebGL();
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      /* 1. Plate dark velvet background + species aura */
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.98, 0, w * 0.5, h * 0.98, h * 0.95);
      bg.addColorStop(0, this.ch.night);
      bg.addColorStop(0.75, '#06070b');
      bg.addColorStop(1, '#06070b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const aura = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, w * 0.72);
      aura.addColorStop(0, this.ch.aura);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      /* 2. Composite live 3-canvas art stage into exact bounding rectangle */
      const ox = (sr.left - rr.left) * sx;
      const oy = (sr.top - rr.top) * sy;
      const sw = sr.width * sx;
      const sh = sr.height * sy;
      if (this.backdrop) ctx.drawImage(this.backdrop, ox, oy, sw, sh);
      ctx.drawImage(this.canvas, ox, oy, sw, sh);
      ctx.drawImage(this.atmosphere, ox, oy, sw, sh);

      /* 3. Gilded plate frame + corner accents */
      const pad = 16 * sx;
      ctx.strokeStyle = 'rgba(214, 192, 156, 0.22)';
      ctx.lineWidth = Math.max(1, sx);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      const cLen = 16 * sx;
      ctx.strokeStyle = 'rgba(223, 192, 140, 0.72)';
      ctx.lineWidth = Math.max(1.3, 1.5 * sx);
      ctx.beginPath();
      ctx.moveTo(pad, pad + cLen); ctx.lineTo(pad, pad); ctx.lineTo(pad + cLen, pad);
      ctx.moveTo(w - pad - cLen, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - cLen);
      ctx.stroke();

      /* 4. Plate header & footer labels */
      const num = String((plateIndex ?? 0) + 1).padStart(2, '0');
      ctx.fillStyle = 'rgba(216, 206, 192, 0.80)';
      ctx.font = `600 ${Math.round(9 * sx)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`PLATE ${num}`, 32 * sx, 28 * sy);

      ctx.fillStyle = 'rgba(232, 214, 202, 0.88)';
      ctx.font = `italic ${Math.round(14.5 * sx)}px Georgia, serif`;
      ctx.textBaseline = 'bottom';
      ctx.fillText(this.ch.latin, 32 * sx, h - 24 * sy);

      ctx.fillStyle = 'rgba(216, 206, 192, 0.75)';
      ctx.font = `600 ${Math.round(8.5 * sx)}px ui-monospace, monospace`;
      ctx.textAlign = 'right';
      ctx.fillText('LIVE STUDY', w - 32 * sx, h - 26 * sy);

      return true;
    } catch {
      return false;
    }
  }
}

function smoothstepJS(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

window.BotanicalRenderer = BotanicalRenderer;
})();
