/* Herbarium of Light — Vol. VI art-directed WebGL renderer.
   Controlled exposure and filmic tone mapping,
   16-level High-DPI screen-aligned ASCII / Velvet 3D / Crystal Lace modes,
   real-time 3D GPU animations (Koi swim, Jellyfish pulse, Phoenix beat, Butterfly flap,
   Lavender vortex, Lotus frost-to-gold thaw), and crisp dual-layer sprite atmosphere. */
(() => {
'use strict';
const { clamp, lerp, rng, TAU } = globalThis.BotanicalGeometry;

/* ==================== 1. SINGLE-PASS 3D VERTEX SHADER ==================== */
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
    vColor = aColor; vNormal = aNormal; vUv = aUv; vWorld = aPos;
    return;
  }

  float kind = aInfo.y;
  float isLavender = (uEffect > 6.5 && uEffect < 7.5) ? 1.0 : 0.0;
  float bloomDur = (isLavender > 0.5 && kind > 1.5 && kind < 2.5) ? 2.65
                 : (kind > 0.5 && kind < 1.5) ? 1.15
                 : (kind > 2.5 && kind < 4.5) ? 1.15
                 : 2.05;
  float bloom = smoothstep(0.0, bloomDur, age);
  float openEase = bloom * bloom * (3.0 - 2.0 * bloom);

  vec3 p = aPos;
  vec3 nLocal = aNormal;

  if (kind > 4.5 && kind < 5.5) {
    /* ---- 3D SCULPTED KOI FISH: Sinuous S-Wave Body + Orbital Swim! ---- */
    float orbitR = aClosed.x;
    float angOff = aClosed.y;
    float yBase = aClosed.z;
    float s = clamp(aUv.x, 0.0, 1.48);

    float waveAmp = (orbitR > 1.2) ? 0.075 : 0.17;
    float swimWave = sin(s * 6.2 - uTime * 3.7 + angOff * 2.0) * (0.012 + waveAmp * s * s);
    p.z += swimWave;
    nLocal.z += 0.19 * cos(s * 6.2 - uTime * 3.7 + angOff * 2.0) * s;

    float entry = smoothstep(0.0, 2.2, age);
    float entryEase = entry * entry * (3.0 - 2.0 * entry);

    if (uEffect > 1.5 && uEffect < 2.5) {
      /* Chapter III: Top-Down Yin-Yang Pond Orbit in XY plane! */
      float curR = mix(orbitR * 1.30, orbitR, entryEase);
      float ang = angOff + uTime * 0.58;
      float headAng = ang + 1.570796;
      float ch = cos(headAng), sh = sin(headAng);
      /* Local +x aligns with tangent heading, local +z faces outward radial, local +y faces viewer (+Z) */
      vec3 worldP = vec3(
        curR * cos(ang) + p.x * ch - p.z * sh,
        curR * sin(ang) + p.x * sh + p.z * ch,
        p.y + 0.13 * sin(angOff + uTime * .51)
      );
      vec3 worldN = vec3(
        nLocal.x * ch - nLocal.z * sh,
        nLocal.x * sh + nLocal.z * ch,
        nLocal.y
      );
      p = worldP;
      nLocal = normalize(worldN);
    } else {
      /* Chapter X: 5 Miniature Golden Koi Orbiting Horizontally Around the Floating Lotus! */
      float curR = mix(orbitR * 1.45, orbitR, entryEase);
      float ang = angOff + uTime * 0.44;
      float headAng = ang + 1.570796;
      float ch = cos(headAng), sh = sin(headAng);
      vec3 worldP = vec3(
        curR * cos(ang) + p.x * ch - p.z * sh,
        yBase + p.y + 0.04 * sin(uTime * 2.2 + angOff),
        curR * sin(ang) + p.x * sh + p.z * ch
      );
      vec3 worldN = vec3(
        nLocal.x * ch - nLocal.z * sh,
        nLocal.y,
        nLocal.x * sh + nLocal.z * ch
      );
      p = worldP;
      nLocal = normalize(worldN);
    }
    openEase = entryEase;
  } else if (kind > 5.5 && kind < 8.5) {
    /* ---- 3D ABYSSAL JELLYFISH: Harmonic Bell Pulse + Flowing Ocean Tentacles ---- */
    float pulse = sin(uTime * 2.25 - aUv.x * 2.6);
    float bobY = sin(uTime * 2.25 - 1.15) * 0.14;
    p = mix(aClosed, aPos, openEase);
    if (kind < 6.5) {
      /* Bell radial pulsation */
      float radScale = 1.0 + 0.075 * sin(uTime * 2.25 - 2.6) * aUv.x;
      p.xz *= radScale;
      p.y += bobY - 0.06 * sin(uTime * 2.25) * (1.0 - aUv.x);
    } else if (kind < 7.5) {
      /* Flowing 3D tentacles & oral arms trailing behind the pulsing bell */
      float u = clamp(aUv.x, 0.0, 1.0);
      p.x *= 1.0 + 0.075*sin(uTime*2.25-2.6)*(1.0-u);
      p.z *= 1.0 + 0.075*sin(uTime*2.25-2.6)*(1.0-u);
      p.x += sin(uTime * 2.25 - u * 6.8 + aPos.z * 3.0) * (0.23 * u);
      p.z += cos(uTime * 1.90 - u * 4.2 + aPos.x * 3.0) * (0.18 * u);
      p.y += bobY * (1.0 - 0.25 * u);
    } else {
      /* Inner glowing horseshoe gonads riding softly inside the dome */
      p.xz *= (1.0 + 0.07 * sin(uTime * 2.25));
      p.y += bobY;
    }
  } else if (kind > 8.5) {
    /* ---- 3D SCULPTED FLAPPING WINGS & CURVED PHOENIX FEATHERS ---- */
    p = mix(aClosed, aPos, openEase);
    float sgn = (aPos.x >= 0.0) ? 1.0 : -1.0;
    float absX = abs(p.x);
    if (uEffect > 4.5 && uEffect < 5.5) {
      /* Rising Phoenix majestic slow wing beat with feather-tip lag */
      float beat = sin(uTime * 2.15 - absX * 0.72) * 0.24 * openEase;
      float cb = cos(beat), sb = sin(beat);
      float lx = max(0.0,absX-0.16);
      p.x = sgn * (min(absX,0.16)+lx*cb);
      p.z += lx*sb*0.93;
      p.y += lx*sb*.28;
      nLocal.z = nLocal.z * cb - nLocal.x * sgn * sb;
    } else {
      /* Crystal Morpho Butterfly graceful 3D dihedral wing flap */
      float flap = mix(1.16, 0.12 + 0.76 * (0.5 + 0.5 * sin(uTime * 2.55 - absX*.14)), openEase);
      float cf = cos(flap), sf = sin(flap);
      float lx = max(0.0,absX-.025);
      p.x = sgn * (min(absX,.025)+lx*cf);
      p.z += lx*sf;
      p.y += .065*lx*sin(uTime * 2.55 - 0.75)*openEase;
      nLocal = normalize(vec3(nLocal.x * cf + sgn * nLocal.z * sf, nLocal.y, nLocal.z * cf - sgn * nLocal.x * sf));
    }
  } else {
    /* ---- BOTANICAL FLOWERS, STEMS, LEAVES, WRAPS, RIBBONS, LAVENDER VORTEX ---- */
    p = mix(aClosed, aPos, openEase);

    /* Lavender Spiral Vortex Assembly (FLY_SPIN) */
    if (isLavender > 0.5 && kind > 1.5 && kind < 2.5) {
      float rem = 1.0 - openEase;
      float spinAng = rem * rem * (5.2 + fract(aInfo.x * 13.7) * 3.4) + uTime * 0.6 * rem;
      float cs = cos(spinAng), sn = sin(spinAng);
      p = vec3(cs * p.x + sn * p.z, p.y + rem * 0.26 * sin(spinAng * 1.3), -sn * p.x + cs * p.z);
    }

    /* Multi-harmonic breeze sway */
    float strength = clamp((p.y + 2.50) / 4.6, 0.0, 1.0);
    float breezeAmp = (isLavender > 0.5) ? 1.45 : 1.0;
    p.x += (0.048 * sin(uTime * 0.84 + p.y * 0.58) + 0.016 * sin(uTime * 1.40 + p.y * 1.22)) * strength * breezeAmp;
    p.z += 0.036 * cos(uTime * 0.70 + p.y * 0.58) * strength * breezeAmp;
  }

  if (uEffect > 7.5 && uEffect < 8.5) {
    float lift=.11*sin(uTime*.73);
    p.y += lift; p.x += .12*sin(uTime*.35);
  }
  if (uEffect > 4.5 && uEffect < 5.5) {
    p.y += .045*sin(uTime*2.15-.6);
  }
  if (uEffect > 3.5 && uEffect < 4.5) p.x += .075*sin(uTime*.57);
  vec3 view = spinYX(p, uYaw, uPitch);
  vec3 normal = normalize(spinYX(nLocal, uYaw, uPitch));
  float projection = 6.9 / (6.9 - view.z);
  float scale = uFit * uZoom * projection;

  gl_Position = vec4(view.x * scale / uAspect, (view.y + 0.10) * scale, (-view.z + 0.1) / 6.4, 1.0);
  vNormal = normal;
  vColor = aColor;
  vUv = aUv;
  vKind = kind;
  vLight = openEase;
  vAge = age;
  vWorld = p;
}
`;

/* ==================== 2. SINGLE-PASS ZERO-WHITE-OUT FRAGMENT SHADER ==================== */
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
varying float vAge;
varying vec3 vWorld;

vec3 opalPalette(float t) {
  vec3 c0 = vec3(0.42, 0.58, 1.00);
  vec3 c1 = vec3(0.32, 0.90, 1.00);
  vec3 c2 = vec3(0.74, 0.54, 1.00);
  vec3 c3 = vec3(0.88, 0.96, 1.00);
  float x = fract(t) * 4.0;
  if (x < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, x - 1.0));
  if (x < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, x - 2.0));
  return mix(c3, c0, smoothstep(0.0, 1.0, x - 3.0));
}

void main() {
  if (vAge < 0.0 || vLight < 0.005) discard;

  float uClamped = clamp(vUv.x, 0.0, 1.0);

  /* ---- 1. PROGRESSIVE TIP-TO-TIP DRAWING FOR STEMS, WRAPS, RIBBONS, TENTACLES & FEATHERS ---- */
  float growSpark = 0.0;
  bool progDraw = (vKind > 0.5 && vKind < 1.5) || (vKind > 2.5 && vKind < 4.5) || (vKind > 6.5 && vKind < 7.5) || (vKind > 8.5);
  if (progDraw) {
    float drawDur = (vKind > 8.5) ? 1.15 : (vKind > 6.5) ? 1.35 : (vKind > 3.5) ? 0.92 : (vKind > 2.5) ? 1.05 : 0.85;
    float drawFront = smoothstep(0.0, drawDur, vAge);
    if (uClamped > drawFront + 0.005) discard;
    float tipDist = abs(uClamped - drawFront);
    growSpark = exp(-pow(tipDist / 0.06, 2.0)) * (1.0 - smoothstep(drawDur * 0.86, drawDur + 0.35, vAge));
  }

  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n = -n;

  vec3 keyDir = normalize(vec3(-0.72, 0.94, 0.70));
  vec3 fillDir = normalize(vec3(0.80, -0.24, 0.50));
  float diffuse = max(0.0, dot(n, keyDir));
  float bounce = max(0.0, dot(n, fillDir));
  float fresnel = pow(1.0 - abs(n.z), 2.5);
  float sheen = pow(max(0.0, dot(n, normalize(vec3(-0.28, 0.46, 1.0)))), 26.0);
  float edge = pow(abs(vUv.y - 0.5) * 2.0, 7.5);
  float tip = pow(uClamped, 9.0);
  float opacity = 1.0;

  /* Fine longitudinal & branching botanical/wing veins */
  float vein = 0.0;
  float center = abs(vUv.y - 0.5);
  if (vKind < 1.5 || vKind > 8.5) {
    float line = sin(90.0 * (vUv.y - 0.5) + 8.0 * sin(uClamped * 3.14159) + uClamped * 8.0);
    float fine = pow(0.5 + 0.5 * line, 14.0);
    float branch = pow(0.5 + 0.5 * cos(64.0 * uClamped - 72.0 * center + 9.0 * center * center), 16.0);
    vein = (fine * 0.45 + branch * 0.24 + exp(-center * 84.0) * 0.78) * (0.24 + 0.76 * sin(uClamped * 3.14159));
  }

  vec3 base = vColor;
  float ao = 1.0;
  if (vKind < 0.5) ao = 0.24 + 0.76 * pow(uClamped, 0.73);
  if (vKind > 2.5 && vKind < 3.5) {
    base *= (0.78 + 0.22 * sin(vUv.y * 15.0));
    ao = 0.66 + 0.34 * uClamped;
  }

  /* ---- 2. SPECIES-SPECIFIC SHADING & BIOLUMINESCENCE ---- */
  vec3 extraGlow = vec3(0.0);

  /* 0: Eternal Rose — Warm crimson subsurface core + sunlit velvet rim */
  if (uEffect < 0.5 && vKind < 0.5) {
    float coreMask = pow(1.0 - uClamped, 2.1);
    extraGlow += uCoreColor * coreMask * 0.34 * (0.86 + 0.14 * sin(uTime * 1.4 + vWorld.y));
    extraGlow += mix(base, vec3(1.0, 0.90, 0.92), 0.68) * (edge * 0.22 + tip * 0.32) * (0.6 + 0.4 * diffuse);
  }

  /* 1: Spider Lily — Luminous scarlet edge & glowing anther highlight */
  if (uEffect > 0.5 && uEffect < 1.5 && vKind < 0.5) {
    extraGlow += vec3(1.0, 0.28, 0.34) * (fresnel * 0.34 + tip * 0.28);
  }

  /* 2: Koi Fish — Shimmering metallic underwater scale glints */
  if ((vKind > 4.5 && vKind < 5.5)) {
    float row = floor(vUv.x*24.0);
    vec2 sc = vec2(fract(vUv.x*24.0),fract(vUv.y*16.0 + mod(row,2.0)*0.5));
    float arc = abs(length(vec2((sc.x-.17)*1.12,(sc.y-.5)*1.65))-.68);
    float rim=1.0-smoothstep(.035,.09,arc);
    float scaleMask = smoothstep(.13,.24,uClamped)*(1.0-smoothstep(.84,1.0,uClamped));
    float bodyLum=dot(base,vec3(.30,.59,.11));
    base *= 1.0 - .23*rim*scaleMask*smoothstep(.06,.21,bodyLum);
    extraGlow += mix(base,vec3(.86,.78,.54),.23)*(rim*.14*scaleMask+fresnel*.18)*smoothstep(.04,.23,bodyLum);
    extraGlow += base * pow(.5+.5*sin(vWorld.x*18.0+vWorld.z*14.0+uTime*1.5),8.0)*.13;
  }

  /* 3: Moonflower — Traveling pearlescent bioluminescent vein wave */
  if (uEffect > 2.5 && uEffect < 3.5 && vKind < 0.5) {
    float wavePos = fract(uTime * 0.30 - vWorld.y * 0.14);
    float veinWave = exp(-pow((uClamped - wavePos) / 0.15, 2.0));
    float rib=pow(.5+.5*cos(vUv.y*62.83185),8.0)*sin(uClamped*3.14159);
    float fine=pow(.5+.5*cos(vUv.y*251.327+uClamped*6.0),10.0)*.18;
    vein=rib*.56+fine;
    base *= .83+.17*rib;
    extraGlow += vec3(.63,.78,.88)*(vein*.17+veinWave*vein*.24+fresnel*.11);
  }

  /* 4: Abyssal Jellyfish — Translucent Glass Bell (discards dark center so glowing pink gonads show THROUGH!) */
  if (uEffect > 3.5 && uEffect < 4.5) {
    if (vKind > 5.5 && vKind < 6.5) {
      float rib = pow(0.5 + 0.5 * cos(vUv.y * 6.28318 * 16.0), 6.0);
      float rimBand = pow(uClamped, 3.2);
      opacity = clamp(.16 + fresnel*.40 + rib*.09 + rimBand*.16,.14,.72);
      base *= .66;
      extraGlow += vec3(.14,.66,.88)*(fresnel*.28+rib*.09+rimBand*.13);
    } else if (vKind > 7.5 && vKind < 8.5) {
      /* Inner neon pink-violet gonads */
      extraGlow += vec3(1.0, 0.38, 0.86) * (0.45 + 0.25 * sin(uTime * 2.25));
    } else if (vKind > 6.5 && vKind < 7.5) {
      float pulseWave = 0.5 + 0.5 * sin(uTime * 3.0 - uClamped * 7.0);
      extraGlow += mix(base, vec3(0.78, 0.96, 1.0), 0.4) * (0.28 * pulseWave + fresnel * 0.25);
    }
  }

  /* 5: Rising Phoenix — Flickering Molten Gold & Scarlet Fire Plumes */
  if (uEffect > 4.5 && uEffect < 5.5) {
    float flame = 0.78 + 0.22 * sin(uTime * 6.5 - uClamped * 9.0 + vWorld.x * 4.0);
    extraGlow += mix(vec3(.91,.13,.025),vec3(.97,.58,.11),1.0-uClamped*.65)*(.13*flame+fresnel*.14)*smoothstep(.03,.13,dot(base,vec3(.33)));
  }

  /* 6: Sakura — Moonlit silver rim */
  if (uEffect > 5.5 && uEffect < 6.5 && vKind < 0.5) {
    extraGlow += vec3(0.95, 0.88, 1.0) * (fresnel * 0.26 + tip * 0.18);
  }

  /* 7: Lavender — Twilight violet mist shimmer */
  if (uEffect > 6.5 && uEffect < 7.5 && vKind > 1.5 && vKind < 2.5) {
    float inFlight = 1.0 - vLight;
    extraGlow += vec3(0.68, 0.58, 1.0) * (fresnel * 0.38 + inFlight * 0.55);
  }

  /* 8: Crystal Morpho Butterfly — Iridescent Sapphire/Aqua Crystalline Sheen */
  if (uEffect > 7.5 && uEffect < 8.5 && vKind > 8.5) {
    vec3 opal = mix(vec3(.035,.19,.72),vec3(.065,.71,.69),smoothstep(.08,.76,fresnel));
    float darkRim=smoothstep(.85,.985,uClamped);
    float scalePattern=pow(.5+.5*cos(vUv.x*212.0+sin(vUv.y*180.0)*1.4),9.0);
    base=mix(base,opal,.40*(1.0-darkRim))*(.86+.14*scalePattern);
    extraGlow += opal*(fresnel*.24+vein*.10+scalePattern*.08)*(1.0-darkRim);
  }

  /* 9: Lotus & Koi — Video 4 Frozen Ice Crystal Bloom (0..3.4s) -> Sweeping Golden-Rose Thaw Wave (3.4..5.8s)! */
  if (uEffect > 8.5 && (vKind < 4.5)) {
    float thawSweep = smoothstep(3.3, 5.7, uTime);
    float postCycle = 0.0;
    float localY = clamp((vWorld.y + 1.8) / 3.0, 0.0, 1.0);
    float warmMask = smoothstep(localY - 0.22, localY + 0.14, thawSweep * 1.26 - postCycle);
    float meltSeam = exp(-pow((localY - (thawSweep * 1.22 - 0.08)) / 0.09, 2.0)) * smoothstep(3.2, 3.7, uTime) * (1.0 - smoothstep(5.5, 6.1, uTime));

    vec3 frostBase = mix(vec3(0.32, 0.64, 0.86), vec3(0.84, 0.96, 1.0), clamp(dot(base, vec3(0.3, 0.6, 0.1)) * 1.2 + 0.15, 0.0, 1.0));
    float crystal = pow(0.5 + 0.5 * sin(vWorld.x * 40.0 + vWorld.y * 44.0 + uTime * 1.5), 16.0);
    base = mix(frostBase, base * vec3(1.06, 0.92, 0.82), warmMask);
    extraGlow += mix(
      vec3(0.48, 0.90, 1.0) * (fresnel * 0.46 + crystal * 0.38),
      vec3(1.0, 0.74, 0.38) * (fresnel * 0.28 + (1.0 - uClamped) * 0.26),
      warmMask
    );
    extraGlow += vec3(1.0, 0.78, 0.28) * meltSeam * 0.85;
  }

  /* ---- 3. PBR-INSPIRED 3D LIGHTING ---- */
  float cavity = 0.74 + 0.26*smoothstep(.15,.77,uClamped);
  float grain = .96+.04*sin(vUv.x*237.0+sin(vUv.y*140.0)*2.0);
  vec3 shaded = base * (.18+.78*diffuse+.17*bounce)*ao*cavity*grain;
  shaded += mix(base,base*vec3(1.1,1.02,.92),.62)*fresnel*(vKind<.5?.28:.19);
  shaded += mix(base,vec3(.92,.83,.69),.22)*sheen*(vKind>3.5&&vKind<4.5?.31:.13);
  shaded += mix(base,vec3(.70,.73,.69),.19)*vein*(vKind<.5?.075:.13);
  shaded += extraGlow*.43;

  /* ---- 4. SEE-THROUGH NEON LACE -> RADIAL VELVET BLOOM REVEAL ---- */
  vec3 lightColor = mix(base, vec3(1.0, 0.86, 0.78), 0.52);
  float contour = max(max(edge * 1.05, tip * 1.05), fresnel * 0.90);
  vec3 lace = lightColor * (contour * 1.35 + vein * 0.55);

  vec3 color = shaded;
  if (uMode > 1.5 && uMode < 2.5) {
    /* CRYSTAL LACE MODE: See-through glowing wireframe sculpture! */
    float laceVis = contour * 1.1 + vein * 0.72;
    if (laceVis < 0.22) discard;
    color = lace * .67 + shaded * .24; opacity = 1.0;
  } else if (vKind < 0.5 && uMode > 2.5) {
    /* Petals: Act 1 = See-through luminous neon lace (0..0.95s), Act 2 = Radial velvet fill wave (0.85..2.2s) */
    float laceGrow = smoothstep(0.0, 0.75, vAge);
    if (uClamped > laceGrow + 0.01) discard;
    float laceHead = exp(-pow((uClamped - laceGrow) / 0.065, 2.0)) * (1.0 - smoothstep(0.68, 1.05, vAge));

    float fillFront = smoothstep(0.85, 2.15, vAge);
    float filled = smoothstep(uClamped - 0.14, uClamped + 0.08, fillFront * 1.14);
    float paintWave = exp(-pow((uClamped - fillFront) / 0.085, 2.0)) * smoothstep(0.78, 1.05, vAge) * (1.0 - smoothstep(2.05, 2.45, vAge));

    /* True translucent see-through neon lace during early unfurl! */
    if (filled < 0.08 && (contour + vein * 0.65 + laceHead) < 0.20) discard;

    color = mix(lace + lightColor * laceHead * 0.85, shaded, filled) + lightColor * paintWave * 0.42;
  } else {
    float intro = (uMode>2.5) ? (1.0-smoothstep(.18,1.40,vAge)) : 0.0;
    color = mix(shaded,shaded*.47 + lace*.47,intro) + lightColor*growSpark*.18;
    if (uMode>2.5 && vAge > 2.4 && vAge < 3.4 && (uEffect>1.5 && uEffect<2.5 || uEffect>4.5 && uEffect<5.5)) {
      float trace = exp(-pow((uClamped-fract(vAge*.91))/.10,2.0));
      color += base*trace*vein*.12;
    }
  }

  /* ---- 5. BUILT-IN ACES FILMIC TONE MAPPING (GUARANTEES ZERO WHITE-OUT!) ---- */
  float exposure = (uEffect>2.5 && uEffect<3.5) ? 1.02 : (uEffect>4.5&&uEffect<5.5) ? .94 : .96;
  color = max(color*exposure, vec3(0.0));
  color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
  color = pow(clamp(color, 0.0, 1.0), vec3(1.02));

  /* ---- 6. CRISP 16-LEVEL HIGH-DPI SCREEN-ALIGNED ASCII MODE (uMode == 1.0) ---- */
  if (uMode > 0.5 && uMode < 1.5) {
    float cellSize = 5.0 * uPixel;
    vec2 cell = gl_FragCoord.xy / cellSize;
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    float idx = floor(clamp(pow(lum,1.12) * 16.0, 0.0, 15.99));
    vec2 tile = vec2(idx, mod(floor(cell.x) + floor(cell.y), 2.0));
    float mark = texture2D(uGlyphTex, (tile + fract(cell)) / vec2(16.0, 2.0)).r;
    float glyphMask = smoothstep(0.16, 0.62, mark);
    /* Crisp high-contrast dark gap between characters + bright true-hue character strokes! */
    float glyphBoost = mix(0.27, 1.19, glyphMask);
    float strength = (vKind < 2.5 || vKind > 4.5) ? 0.88 : 0.72;
    color = min(vec3(1.0), color * mix(1.0, glyphBoost, strength));
  }

  gl_FragColor = vec4(color, opacity);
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

/* ==================== 3. BOTANICAL & LIVING ATLAS RENDERER ==================== */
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
    this.mode = 4; /* 4 Reference cinematic; 0 Velvet, 1 ASCII, 2 Lace, 3 3D reveal */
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
    this.dprScale = 1.0;
    this.frameTimes=[]; this.cameraDirty=true; this.lastFrameMs=0; this.onMatureFrame=null;
    this.slowFrames = 0;

    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
      this.worker = new Worker('./geometry-worker.js?v=12');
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
      premultipliedAlpha: false,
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
      if (e.button !== 0 || this.turning) return;
      const r = area.getBoundingClientRect();
      if (r.right - e.clientX < 46) return;
      this.dragging = true;
      this.dragOrigin = { x: e.clientX, y: e.clientY, ox: this.targetOrbit[0], oy: this.targetOrbit[1] };
      area.classList.add('orbiting'); this.cameraDirty=true;
      try {area.setPointerCapture(e.pointerId);} catch {}
    });
    window.addEventListener('pointerup', () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.dragOrigin = null;
      area.classList.remove('orbiting');
    });
    area.addEventListener('pointercancel',()=>{this.dragging=false;this.dragOrigin=null;area.classList.remove('orbiting');});
    area.addEventListener('pointermove', e => {
      if(this.turning) return;
      const r = area.getBoundingClientRect();
      const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      const ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      this.pointer = [nx, ny]; this.cameraDirty=true;

      if (this.dragging && this.dragOrigin) {
        const dx = (e.clientX - this.dragOrigin.x) / Math.max(120, r.width);
        const dy = (e.clientY - this.dragOrigin.y) / Math.max(120, r.height);
        this.targetOrbit[0] = clamp(this.dragOrigin.ox + dx * 1.45, -0.88, 0.88);
        this.targetOrbit[1] = clamp(this.dragOrigin.oy + dy * 0.78, -0.45, 0.45);
      }

      if (!this.reduced && !this.turning && this.trail.length < 24) {
        this.trail.push({
          x: (e.clientX - r.left) / Math.max(1, r.width),
          y: (e.clientY - r.top) / Math.max(1, r.height),
          vx: (Math.random() - 0.5) * 0.011,
          vy: -0.011 - Math.random() * 0.014,
          life: 1.0,
          size: 0.7 + Math.random() * 0.9
        });
      }
    });
    area.addEventListener('pointerleave', () => { this.pointer = [0, 0]; this.cameraDirty=true; });
    area.addEventListener('dblclick', () => {
      this.resetCamera();
    });
    area.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) < 2 || this.turning || (!e.ctrlKey && !e.shiftKey)) return;
      e.preventDefault();
      this.targetZoom = clamp(this.targetZoom - e.deltaY * 0.0008, 0.80, 1.38); this.cameraDirty=true;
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
      this.cinematic = new CinematicRenderer(gl,Object.values(this.attrs),linkProgram);
    } catch (error) { console.warn('Cinematic shader fallback:',error.message); }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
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
    if (this.gl) this.gl.viewport(0, 0, w, h);
    this.moonCanvas = null;
    this.draw(true);
  }

  prepare(ch) {
    const photo=CinematicPlates.prepare(ch.id).catch(()=>null);
    const withPhoto=work=>Promise.all([work,photo]).then(([vertices])=>vertices);
    if (this.cache.has(ch.id)) { const hit=this.cache.get(ch.id);this.cache.delete(ch.id);this.cache.set(ch.id,hit);return withPhoto(hit); }
    const compute = () => new Promise((resolve,reject) => setTimeout(() => {try{resolve(BotanicalGeometry.build(ch))}catch(e){reject(e)}}, 0));
    const work = this.worker
      ? new Promise((resolve, reject) => {
          const id = ++this.jobId;
          this.jobs.set(id, { resolve, reject });
          this.worker.postMessage({ id, chapter: ch });
        }).catch(compute)
      : compute();
    this.cache.set(ch.id, work);
    work.then(verts => {
      if (this.gl && !this.vboPool.has(ch.id)) {
        const upload = () => {
          if (!this.gl || this.vboPool.has(ch.id)) return;
          const vbo = this.gl.createBuffer();
          this.gl.bindBuffer(this.gl.ARRAY_BUFFER, vbo);
          this.gl.bufferData(this.gl.ARRAY_BUFFER, verts, this.gl.STATIC_DRAW);
          this.vboPool.set(ch.id, { vbo, count: verts.length / 16, bellCount:this.bellVertices(ch,verts) });
          this.trimPools(ch.id);
        };
        if (window.requestIdleCallback) requestIdleCallback(upload, { timeout: 500 });
        else setTimeout(upload, 25);
      }
    }).catch(() => this.cache.delete(ch.id));
    return withPhoto(work);
  }

  bellVertices(ch, data) {
    if(ch.type!=='jellyfish')return 0;
    let i=0;for(;i<data.length && data[i+15]===6;i+=16){} return i/16;
  }
  trimPools(protect) {
    while(this.vboPool.size>5) {
      const key=[...this.vboPool.keys()].find(id=>id!==protect && id!==this.ch?.id);
      if(!key)break;this.gl.deleteBuffer(this.vboPool.get(key).vbo);this.vboPool.delete(key);
    }
    while(this.cache.size>8) {
      const key=[...this.cache.keys()].find(id=>id!==protect && id!==this.ch?.id);
      if(!key)break; this.cache.delete(key);
    }
  }
  resetCamera() {
    this.pointer=[0,0];this.targetOrbit=[0,0];this.targetZoom=1;this.cameraDirty=true;
  }
  keep(chapters) {
    for (const ch of chapters.filter(Boolean)) this.prepare(ch).catch(console.warn);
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
        const g = ctx.createRadialGradient(m, m, 0, m, m, m * 0.45);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.32, hex);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(m, 4); ctx.lineTo(m, s - 4);
        ctx.moveTo(4, m); ctx.lineTo(s - 4, m);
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

  ensureMoon(w, h, largeCenter = false) {
    const key = `${w}_${h}_${largeCenter ? 1 : 0}`;
    if (this.moonCanvas && this.moonKey === key) return;
    this.moonKey = key;
    const size = Math.round(Math.min(w, h) * (largeCenter ? 0.64 : 0.44));
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const m = size / 2, r = size * 0.34;

    const halo = ctx.createRadialGradient(m, m, r * 0.72, m, m, m);
    halo.addColorStop(0, largeCenter ? 'rgba(176, 206, 255, 0.30)' : 'rgba(255, 240, 232, 0.34)');
    halo.addColorStop(0.45, largeCenter ? 'rgba(122, 154, 218, 0.12)' : 'rgba(224, 188, 212, 0.12)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(m, m, r, 0, TAU);
    ctx.clip();
    const disc = ctx.createRadialGradient(m - r * 0.25, m - r * 0.25, r * 0.1, m, m, r);
    disc.addColorStop(0, largeCenter ? '#e6f0ff' : '#fff7ed');
    disc.addColorStop(0.62, largeCenter ? '#9cb2d6' : '#dcd0c8');
    disc.addColorStop(1, largeCenter ? '#4d6082' : '#8c7e86');
    ctx.fillStyle = disc;
    ctx.fillRect(0, 0, size, size);

    const rand = rng(9041);
    for (let i = 0; i < 28; i++) {
      const a = rand() * TAU, d = rand() * r * 0.78, cr = r * (0.08 + rand() * 0.20);
      ctx.fillStyle = `rgba(48, 56, 78, ${(0.07 + rand() * 0.12).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, cr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    this.moonCanvas = c;
  }

  load(ch, vertices, initialTime = null) {
    this.ch = ch;
    this.time = initialTime !== null ? initialTime : (this.reduced ? 8.4 : .08);
    this.last = performance.now();
    this.view = [0, 0];
    this.dragOrbit = [0, 0];
    this.targetOrbit = [0, 0];
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.trail = [];
    this.moonCanvas = null;this.staticBackdrop=null;this.matureNotified=false;this.cameraDirty=true;

    this.buildSprites(ch.accent);

    const r = rng(ch.seed + 61);
    this.particles = [];
    for (let i = 0; i < 92; i++) {
      this.particles.push({
        x: r(), y: r(),
        r: 0.45 + r() * 1.4,
        phase: r() * TAU,
        speed: 0.015 + r() * 0.036,
        bright: r(),
        drift: 0.008 + r() * 0.025
      });
    }

    if (this.gl) {
      this.data = vertices;
      let entry = this.vboPool.get(ch.id);
      if (!entry) {
        const vbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, vbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, vertices, this.gl.STATIC_DRAW);
        entry = { vbo, count: vertices.length / 16, bellCount:this.bellVertices(ch,vertices) };
        this.vboPool.set(ch.id, entry);
      }
      this.activeVBO = entry.vbo;
      this.count = entry.count; this.bellCount=entry.bellCount||0;
      this.vboPool.delete(ch.id);this.vboPool.set(ch.id,entry);this.trimPools(ch.id);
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
    this.time = this.reduced ? 8.4 : .035;
    this.matureNotified=false;this.cameraDirty=true;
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
    const rawDt=(now-this.last)/1000;
    const dt=clamp(rawDt,0,.05);this.last=now;
    const living=!this.paused&&!this.reduced;
    if(!this.turning&&!document.hidden&&this.data){
      if(living){
        this.time+=dt;
        if(rawDt>0&&rawDt<.25){
          this.frameTimes.push(rawDt*1000);
          if(this.frameTimes.length>180)this.frameTimes.shift();
          if(this.frameTimes.length>=90 && this.frameTimes.length%45===0){
            const times=[...this.frameTimes].sort((a,b)=>a-b), p95=times[Math.floor(times.length*.95)];
            this.lastFrameMs=p95;
            if(p95>28 && this.dprScale>.70){this.dprScale=Math.max(.7,this.dprScale*.88);this.resize();this.frameTimes=[];}
          }
        }
      }
      const cameraMoving=this.cameraDirty||Math.abs(this.dragOrbit[0]-this.targetOrbit[0])>.002||Math.abs(this.dragOrbit[1]-this.targetOrbit[1])>.002||Math.abs(this.zoom-this.targetZoom)>.002||Math.abs(this.view[0]-this.pointer[0])>.005||Math.abs(this.view[1]-this.pointer[1])>.005;
      if(living||cameraMoving){this.cameraDirty=false;this.draw(false);if(this.onTimeUpdate)this.onTimeUpdate(this.time);}
      if(this.time>=8.4&&!this.matureNotified){this.matureNotified=true;this.onMatureFrame?.();}
    }
    requestAnimationFrame(this.tick);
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

    const baseYaw=this.ch.type==='phoenix'?-.24:this.ch.type==='sakura'?-.08:this.ch.type==='butterfly'?.11:0;
    const idleYaw = baseYaw+(this.reduced ? 0 : (this.ch.type === 'koi' ? 0.05 : 0.12) * Math.sin(this.time * 0.42));
    const basePitch=this.ch.type==='lotus_koi'?.50:this.ch.type==='phoenix'?-.06:0;
    const idlePitch = basePitch+(this.reduced ? 0 : (this.ch.type === 'koi' ? 0.04 : 0.028) * Math.sin(this.time * 0.34));
    const yaw = idleYaw + this.view[0] * 0.18 + this.dragOrbit[0];
    const pitch = idlePitch - this.view[1] * 0.11 + this.dragOrbit[1];
    const cc = this.ch.coreColor || [1.0, 0.85, 0.75];

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.activeVBO);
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

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.glyphTex);
    gl.uniform1i(this.uniform.uGlyphTex, 0);
    gl.uniform1f(this.uniform.uTime, this.time);
    gl.uniform1f(this.uniform.uAspect, aspect);
    const fit=this.ch.type==='butterfly'?.46:this.ch.type==='jellyfish'?.44:this.ch.type==='koi'?.34:this.ch.type==='phoenix'?.395:this.ch.type==='lotus_koi'?.40:.39;
    gl.uniform1f(this.uniform.uFit, Math.min(fit, aspect*(this.ch.type==='phoenix'||this.ch.type==='koi'?.43:.49)));
    gl.uniform1f(this.uniform.uYaw, yaw);
    gl.uniform1f(this.uniform.uPitch, pitch);
    gl.uniform1f(this.uniform.uZoom, this.zoom);
    gl.uniform1f(this.uniform.uMode, this.mode);
    gl.uniform1f(this.uniform.uPixel, w / Math.max(1, this.canvas.clientWidth));
    gl.uniform1f(this.uniform.uEffect, this.ch.effectId || 0);
    gl.uniform3f(this.uniform.uCoreColor, cc[0], cc[1], cc[2]);

    if(this.bellCount && this.ch.type==='jellyfish'){
      // Opaque interior/tentacles first; then a real alpha-blended bell, no cutaway holes.
      gl.drawArrays(gl.TRIANGLES,this.bellCount,this.count-this.bellCount);
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,this.bellCount);gl.depthMask(true);gl.disable(gl.BLEND);
    }else gl.drawArrays(gl.TRIANGLES,0,this.count);
  }

  renderCinematic(){
    const img=CinematicPlates.get(this.ch.id,this.mode),w=this.canvas.width,h=this.canvas.height;
    if(!img||w<2||h<2)return false;
    this.view[0]=lerp(this.view[0],this.pointer[0],.075);
    this.view[1]=lerp(this.view[1],this.pointer[1],.075);
    this.dragOrbit[0]=lerp(this.dragOrbit[0],this.targetOrbit[0],.13);
    this.dragOrbit[1]=lerp(this.dragOrbit[1],this.targetOrbit[1],.13);
    this.zoom=lerp(this.zoom,this.targetZoom,.13);
    const pan=[this.dragOrbit[0]*.15+this.view[0]*.009,this.dragOrbit[1]*.16+this.view[1]*.009];
    const ready=()=>{this.cameraDirty=true;if(!this.turning)this.draw(true);};
    let ok=false,usingBackdrop=false;
    if(this.gl&&this.cinematic)ok=this.cinematic.draw(this.ch,w,h,this.time,this.zoom,pan,!this.reduced,this.mode,this.glyphTex,w/Math.max(1,this.canvas.clientWidth),ready);
    else{
      const key=CinematicPlates.variantKey(this.ch.id,this.mode),id=img===CinematicPlates.get(this.ch.id,4)?this.ch.id:key;
      const formation=FormationCache.get(id);
      const context=this.soft||this.backCtx;usingBackdrop=!this.soft;
      if(this.gl&&usingBackdrop){this.gl.clearColor(0,0,0,0);this.gl.clear(this.gl.COLOR_BUFFER_BIT|this.gl.DEPTH_BUFFER_BIT);}
      if(context&&formation)ok=FormationCache.paint2D(context,formation,img,0,0,w,h,this.time,pan,this.zoom,!this.reduced);
      else if(context){context.clearRect(0,0,w,h);context.fillStyle='#06090c';context.fillRect(0,0,w,h);FormationCache.prepare(id,img).then(ready).catch(console.warn);ok=true;}
    }
    if(!ok)return false;
    if(!usingBackdrop)this.backCtx?.clearRect(0,0,w,h);
    this.drawCinematicAir(w,h);
    return true;
  }

  drawCinematicAir(w,h){
    const c=this.overlay,t=this.time;
    c.clearRect(0,0,w,h);
    if(this.reduced||t<6.85||!this.particles||this.mode===1||this.mode===2)return;
    const kind=this.ch.type, scale=Math.min(w,h)/520;
    if(!['phoenix','sakura','jellyfish','spider_lily','lotus_koi','koi','lavender'].includes(kind))return;
    c.save();
    // Sparse species-specific foreground particles, moving independently
    // of the full detail photograph. Kept deliberately secondary to the art.
    const n=kind==='phoenix'?24:kind==='jellyfish'?18:kind==='sakura'?12:kind==='spider_lily'?13:8;
    for(let i=0;i<n;i++){
      const p=this.particles[i];
      const up=kind==='phoenix'||kind==='jellyfish';
      const u=((p.y+(up?-1:1)*t*(.024+p.speed*.65))%1+1)%1;
      const x=(p.x+.04*Math.sin(t*.8+p.phase+u*4))*w,y=u*h;
      const a=Math.sin(Math.PI*u)*(.14+.46*p.bright);
      if(kind==='sakura'){
        const z=(3.8+p.r*4.3)*scale;
        c.translate(x,y);c.rotate(t*(.42+p.speed)+p.phase);c.scale(.42+.58*Math.abs(Math.sin(t*.8+p.phase)),1);
        c.globalAlpha=a*.61;c.fillStyle=i%2?'#dca3ad':'#f0c6c9';
        c.beginPath();c.moveTo(0,-z);c.bezierCurveTo(z*.86,-z*.55,z*.55,z*.65,0,z);c.bezierCurveTo(-z*.86,z*.12,-z*.64,-z*.58,0,-z);c.fill();
        c.setTransform(1,0,0,1,0,0);
      }else if(kind==='phoenix'){
        const sz=(.55+p.r*.9)*scale;
        c.globalAlpha=a*.80;c.fillStyle=i%3?'#ff8131':'#ffd18b';c.beginPath();c.ellipse(x,y,sz,sz*1.7,.6,0,TAU);c.fill();
        if(i%3===0){c.globalAlpha=a*.38;c.strokeStyle='#ff9428';c.lineWidth=sz*.55;c.beginPath();c.moveTo(x,y);c.lineTo(x+sz*1.2,y+sz*5.5);c.stroke();}
      }else{
        c.globalAlpha=a*(kind==='jellyfish'?.56:.25);
        c.fillStyle=kind==='jellyfish'?'#a5effa':kind==='lavender'?'#b6a4f6':'#d9e4cb';
        c.beginPath();c.arc(x,y,Math.max(.4,p.r*scale),0,TAU);c.fill();
      }
    }
    c.restore();
  }

  draw(force = false) {
    if (!this.data || !this.ch || (this.turning && !force)) return;
    if(this.mode!==3&&this.renderCinematic())return;
    this.drawBackdrop();
    if (this.gl) this.renderWebGL();
    else if (this.soft) this.drawSoft();
    this.drawAir();
  }

  /* Helper: Dual-depth silk strands for Rose */
  drawSilkStrands(c, w, h, t, isFront) {
    const scaleW = Math.min(1.2, w / 500);
    const intro = clamp((t - 1.1) / 2.0, 0, 1);
    if (intro <= 0.01) return;
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 3; k++) {
      const idx = isFront ? k * 2 : k * 2 + 1;
      const turn = idx * 1.05 + t * 0.58;
      const drawLen = clamp((t - 1.0 - k * 0.30) / 1.4, 0, 1);
      if (drawLen <= 0.01) continue;
      const maxSteps = Math.max(2, Math.floor(40 * drawLen));

      c.globalAlpha = (isFront ? 0.24 : 0.14) * intro;
      c.strokeStyle = idx % 2 ? '#ffeaf2' : this.ch.accent;
      c.lineWidth = isFront ? 1.4 : 0.9;
      c.beginPath();
      for (let j = 0; j <= maxSteps; j++) {
        const u = j / 40;
        const a = turn + u * 7.4;
        const amp = (0.09 + 0.29 * Math.sin(Math.PI * u)) * w;
        const x = w * 0.5 + Math.sin(a) * amp;
        const y = h * (0.84 - u * 0.68) + Math.cos(a) * h * 0.04;
        if (j === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();

      const bu = (t * 0.24 + idx * 0.22) % 1;
      const ba = turn + bu * 7.4;
      const bAmp = (0.09 + 0.29 * Math.sin(Math.PI * bu)) * w;
      const bx = w * 0.5 + Math.sin(ba) * bAmp;
      const by = h * (0.84 - bu * 0.68) + Math.cos(ba) * h * 0.04;
      const bSz = 14 * scaleW;
      c.globalAlpha = 0.65 * intro;
      c.drawImage(this.sprites.orb, bx - bSz / 2, by - bSz / 2, bSz, bSz);
    }
    c.restore();
  }

  /* ---- BACKDROP LAYER (Behind 3D Sculpted WebGL Mesh) ---- */
  drawEnvironment(c,w,h,t,kind) {
    if (!this.staticBackdrop || this.staticBackdrop.width!==w || this.staticBackdrop.height!==h){
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const b=cv.getContext('2d'), seed=rng(this.ch.seed+259);
      const aquatic=kind==='koi_pond'||kind==='lotus_frost'||kind==='spider_water';
      const deep=kind==='abyss_plankton';
      const colors = aquatic ? ['#0b272a','#041217','#03080a'] : deep ? ['#11304b','#071523','#03060d'] : kind==='phoenix_embers'?['#342012','#150906','#050506']:kind==='rose_threads'?['#26101c','#0c0710','#040509']:kind==='lavender_vortex'?['#24203c','#0d1020','#05060e']:['#17243a','#0b101d','#05070b'];
      const g=b.createRadialGradient(w*(kind==='moonflower_halo'?.70:.52),h*.35,0,w*.52,h*.47,h*.77);
      g.addColorStop(0,colors[0]);g.addColorStop(.48,colors[1]);g.addColorStop(1,colors[2]);b.fillStyle=g;b.fillRect(0,0,w,h);
      // Layered soft bokeh, stage silhouettes, water caustics.
      for(let i=0;i<(deep?35:18);i++){
        const x=seed()*w,y=seed()*h,r=(.017+seed()*.08)*Math.min(w,h);
        const a=b.createRadialGradient(x,y,0,x,y,r);
        a.addColorStop(0,deep?'rgba(72,151,189,.10)':aquatic?'rgba(77,149,136,.075)':'rgba(191,151,180,.047)');
        a.addColorStop(1,'rgba(0,0,0,0)');b.fillStyle=a;b.fillRect(x-r,y-r,r*2,r*2);
      }
      if(aquatic||deep){
        b.strokeStyle=deep?'rgba(65,156,207,.065)':'rgba(93,182,160,.11)';
        b.lineWidth=Math.max(.65,w/620);
        for(let k=0;k<23;k++){
          const y=h*(k/22),ph=seed()*TAU;
          b.beginPath();
          for(let i=0;i<28;i++){
            const x=i*w/27,yy=y+Math.sin(i*.53+ph)*h*.014+Math.sin(i*.24+k*.64)*h*.024;
            i?b.lineTo(x,yy):b.moveTo(x,yy);
          }
          b.stroke();
        }
      }
      if(kind==='sakura_moon'||kind==='moonflower_halo'||kind==='butterfly_dust'){
        b.strokeStyle='rgba(4,9,12,.52)';b.lineCap='round';
        for(let i=0;i<6;i++){const x=(i%2?w:0),y=h*(.42+seed()*.46);b.lineWidth=w*(.008+seed()*.014);b.beginPath();b.moveTo(x,y);b.bezierCurveTo(x+(w*.13)*(i%2?-1:1),y-h*.20,x+(w*.19)*(i%2?-1:1),y-h*.13,x+(w*.30)*(i%2?-1:1),y-h*.38);b.stroke();}
      }
      this.staticBackdrop=cv;
    }
    c.drawImage(this.staticBackdrop,0,0);
    if(kind==='abyss_plankton'||kind==='koi_pond'||kind==='lotus_frost'){
      c.save();c.globalCompositeOperation='screen';c.strokeStyle='rgba(89,177,166,.105)';c.lineWidth=Math.max(.6,w/650);
      for(let k=0;k<7;k++){
        c.beginPath();
        const y=h*(.12+k*.12);
        for(let j=0;j<=24;j++){const x=j*w/24,yy=y+Math.sin(j*.6+k+t*.7)*h*.023+Math.cos(j*.31-k*.63-t*.25)*h*.017;j?c.lineTo(x,yy):c.moveTo(x,yy);}
        c.stroke();
      }
      c.restore();
    }
    if(kind==='phoenix_embers'){
      const a=c.createRadialGradient(w*.5,h*.81,0,w*.5,h*.81,h*.55);
      a.addColorStop(0,'rgba(239,95,14,.14)');a.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=a;c.fillRect(0,0,w,h);
    }
  }

  drawBackdrop() {
    const c = this.backCtx;
    if (!c || !this.ch) return;
    const w = this.backdrop.width, h = this.backdrop.height, t = this.time;
    c.clearRect(0, 0, w, h);
    const kind = this.ch.atmosphere;
    const scaleW = Math.min(1.2, w / 500);

    // Low-frequency background layers; caching keeps per-frame work on movement only.
    this.drawEnvironment(c,w,h,t,kind);
    /* Subtle starlight */
    if (this.sprites) {
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < (kind==="abyss_plankton"?44:kind==="rose_threads"?12:18); i++) {
        const p = this.particles[i];
        const tw = 0.18 + 0.82 * Math.sin(t * 0.95 + p.phase) ** 2;
        c.globalAlpha = (0.06 + 0.22 * p.bright) * tw;
        const sz = (4.5 + p.r * 6) * scaleW;
        c.drawImage(p.bright > 0.80 ? this.sprites.star : this.sprites.orb, p.x * w - sz / 2, p.y * h * 0.74 - sz / 2, sz, sz);
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }

    /* Moonflower: Centered Cratered Full Moon right behind the Pearlescent Blossom (video @ 02:05!) */
    if (kind === 'moonflower_halo') {
      this.ensureMoon(w, h, true);
      const rise = Math.min(1, t / 1.5);
      const ease = rise * rise * (3 - 2 * rise);
      const mx = w * 0.76 - this.moonCanvas.width * 0.5 + this.view[0] * -10;
      const my = h * 0.24 - this.moonCanvas.height * 0.5 + this.view[1] * -8;
      c.globalAlpha = 0.84 * Math.max(.30,ease);
      c.drawImage(this.moonCanvas, mx, my);
      c.globalAlpha = 1;
    }

    /* Sakura: Upper-Left Rising Full Moon + Back Petal Storm */
    if (kind === 'sakura_moon') {
      this.ensureMoon(w, h, false);
      const rise = Math.min(1, t / 1.4);
      const ease = rise * rise * (3 - 2 * rise);
      const mx = w * 0.27 - this.moonCanvas.width * 0.5 + this.view[0] * -10;
      const my = h * (0.24 - 0.02 * ease) - this.moonCanvas.height * 0.5 + this.view[1] * -8;
      c.globalAlpha = 0.88 * ease;
      c.drawImage(this.moonCanvas, mx, my);
      c.globalAlpha = 1;
    }

    /* Spider Lily: Shimmering Crimson Midnight Water Mirror & Horizon Ripples (video @ 00:37!) */
    if (kind === 'spider_water') {
      const waterY = h * 0.78;
      const bloom = Math.min(1, t / 2.2);
      c.save();
      c.globalCompositeOperation = 'screen';
      /* Crimson shimmering reflections dancing across water surface */
      for (let i = 0; i < 18; i++) {
        const u = i / 18;
        const ry = waterY + u * (h - waterY) * 0.92;
        const wid = w * (0.56 - u * 0.26) * (0.65 + 0.35 * Math.sin(t * 2.8 + i * 1.4));
        const rx = w * 0.5 + Math.sin(t * 2.4 + i * 1.9) * w * 0.04;
        c.globalAlpha = (1 - u * 0.72) * 0.22 * bloom;
        c.fillStyle = '#ff2842';
        c.fillRect(rx - wid * 0.5, ry, wid, Math.max(1.5, 2.2 * scaleW));
      }
      for (let r = 0; r < 3; r++) {
        const rp = (t * 0.16 + r / 3) % 1;
        const rad = 22 + rp * w * 0.48;
        c.globalAlpha = (1 - rp) * 0.24;
        c.strokeStyle = '#ff4b62';
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(w * 0.5, waterY, rad, rad * 0.13, 0, 0, TAU);
        c.stroke();
      }
      c.restore();
    }

    /* Koi Pond: Circular Yin-Yang Ripples & Golden/Silver Comet Wakes (video @ 00:00 & 02:17!) */
    if (kind === 'koi_pond') {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const rp = (t * 0.14 + i / 4) % 1;
        const rad = 28 + rp * Math.min(w, h) * 0.44;
        c.globalAlpha = (1 - rp) * 0.20;
        c.strokeStyle = i % 2 ? '#ffbc62' : '#96bce2';
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(w * 0.5, h * 0.48, rad, 0, TAU);
        c.stroke();
      }
      /* Streaming stardust wake following both orbiting 3D koi */
      const orbR = Math.min(w, h) * 0.24;
      for (let fish = 0; fish < 2; fish++) {
        const baseA = 0.25 + fish * Math.PI + t * 0.58;
        for (let k = 1; k <= 20; k++) {
          const lag = k * 0.095;
          const a = baseA - lag;
          const jitter = Math.sin(k * 3.7 + t * 4.0) * 10 * scaleW;
          const px = w * 0.5 + Math.cos(a) * (orbR + jitter);
          const py = h * 0.48 - Math.sin(a) * (orbR + jitter);
          const sz = (12 - k * 0.42) * scaleW;
          c.globalAlpha = (1 - k / 21) * 0.48;
          c.drawImage(this.sprites.orb, px - sz / 2, py - sz / 2, sz, sz);
        }
      }
      c.restore();
    }

    /* Crystal Butterfly: distant soft nocturnal ridge */
    if (kind === 'butterfly_dust') {
      c.save();
      c.beginPath();
      c.moveTo(0, h);
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const y = h * 0.86 - Math.sin(u * Math.PI * 2.5 + 0.6) * h * 0.045 - Math.cos(u * Math.PI * 5.2) * h * 0.025;
        c.lineTo(u * w, y);
      }
      c.lineTo(w, h);
      c.closePath();
      c.fillStyle = 'rgba(12, 34, 39, 0.24)';
      c.fill();
      c.strokeStyle = 'rgba(52, 112, 125, 0.07)';
      c.lineWidth = 1.2;
      c.stroke();
      c.restore();
    }

    /* Rose Back Silk Strands */
    if (kind === 'rose_threads') this.drawSilkStrands(c, w, h, t, false);

    /* Lotus Concentric Moonlit Water Ripples */
    if (kind === 'lotus_frost') {
      const warm = smoothstepJS(3.3, 5.7, t);
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.14 + i / 4) % 1;
        const rad = 24 + p * w * 0.48;
        c.globalAlpha = (1 - p) * 0.24;
        c.strokeStyle = warm > 0.5 ? '#ffd4a0' : '#8ef4ff';
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(w * 0.5, h * 0.82, rad, rad * 0.16, 0, 0, TAU);
        c.stroke();
      }
      c.restore();
    }
  }

  /* ---- FOREGROUND LAYER (In Front of 3D Sculpted WebGL Mesh) ---- */
  drawAir() {
    const c = this.overlay, w = this.atmosphere.width, h = this.atmosphere.height, t = this.time;
    if (!c || !this.ch || !this.sprites) return;
    c.clearRect(0, 0, w, h);

    const kind = this.ch.atmosphere;
    const bloom = Math.min(1, t / 2.4);
    const scaleW = Math.min(1.2, w / 500);

    c.globalCompositeOperation = 'screen';

    if (kind === 'rose_threads') this.drawSilkStrands(c, w, h, t, true);

    /* Rising Embers (Phoenix / Rose) or Ambient Plankton / Dust / Lavender Mist */
    const count = kind==='phoenix_embers'?58:kind==='abyss_plankton'?46:kind==='lavender_vortex'?28:kind==='rose_threads'?17:kind==='sakura_moon'?12:kind==='koi_pond'?20:24;
    const speedMult = kind === 'phoenix_embers' ? 1.55 : kind === 'lavender_vortex' ? 0.95 : 0.48;
    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      const travel = ((p.y - t * p.speed * speedMult) % 1 + 1) % 1;
      const swirl = Math.sin(t * 0.55 + p.phase + travel * 5.0);
      const x = ((p.x + swirl * p.drift * 1.4 + 1) % 1) * w;
      const y = travel * h;
      const tw = 0.22 + 0.78 * Math.sin(t * 1.3 + p.phase) ** 2;
      const sz = (5 + p.r * 9) * scaleW;
      c.globalAlpha = (0.045 + 0.24 * p.bright) * tw * Math.min(1, 0.25 + t * 0.65);
      c.drawImage(p.bright > 0.84 ? this.sprites.star : this.sprites.orb, x - sz / 2, y - sz / 2, sz, sz);
    }

    /* Sakura 3D Tumbling Cherry Blossom Petal Storm */
    if (kind === 'sakura_moon') {
      const storm = clamp((t - 1.8) / 1.8, 0, 1);
      if (storm > 0.01) {
        c.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 20; i++) {
          const p = this.particles[i];
          const v = ((p.y + t * (0.042 + p.speed * 0.55)) % 1 + 1) % 1;
          const x = ((p.x + t * 0.026 + 0.09 * Math.sin(t * 0.9 + p.phase + v * 5.0)) % 1 + 1) % 1 * w;
          const y = v * h;
          const rot = t * 1.1 + p.phase;
          const sz = (9 + p.r * 11) * scaleW;
          c.save();
          c.translate(x, y);
          c.rotate(rot);
          c.scale(0.32 + 0.68 * Math.abs(Math.sin(rot * 0.85)), 1);
          c.globalAlpha = (0.28 + 0.48 * p.bright) * storm;
          c.drawImage(this.sprites.petal, -sz / 2, -sz / 2, sz, sz);
          c.restore();
        }
      }
    }

    /* Lotus Rotating 6-Arm Crystal Snowflakes */
    if (kind === 'lotus_frost') {
      const warm = smoothstepJS(3.3, 5.7, t);
      if(t>3.2&&t<6.25){
        c.save();c.strokeStyle='rgba(191,240,235,.62)';c.lineWidth=.85*scaleW;
        for(let i=0;i<10;i++){const p=this.particles[i];const u=((t*.9+p.phase)%1);const x=w*(.19+p.x*.62),y=h*(.23+u*.55);c.globalAlpha=warm*(1-u)*.5;c.beginPath();c.moveTo(x,y-5*scaleW);c.lineTo(x,y);c.stroke();}
        c.restore();
      }
      const frostAmt = 1.0 - warm;
      for (let i = 0; i < 16; i++) {
        const p = this.particles[i + 20];
        const v = ((p.y + t * (0.022 + p.speed * 0.35)) % 1 + 1) % 1;
        const x = (p.x + 0.05 * Math.sin(t * 0.7 + p.phase)) * w;
        const y = v * h;
        const sz = (12 + p.r * 14) * scaleW;
        c.save();
        c.translate(x, y);
        c.rotate(t * (0.5 + p.bright * 0.6) + p.phase);
        c.globalAlpha = .58 * frostAmt * bloom;
        c.drawImage(this.sprites.flake, -sz / 2, -sz / 2, sz, sz);
        c.restore();
      }
    }

    /* Interactive Pointer Stardust Trail */
    if (this.trail.length) {
      c.globalCompositeOperation = 'screen';
      for (let i = this.trail.length - 1; i >= 0; i--) {
        const m = this.trail[i];
        m.x += m.vx * 0.35;
        m.y += m.vy * 0.35;
        m.life -= 0.034;
        if (m.life <= 0) { this.trail.splice(i, 1); continue; }
        const sz = (11 * m.size * m.life) * scaleW;
        c.globalAlpha = m.life * 0.68;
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
    const yaw = 0.12 * Math.sin(t * 0.42) + this.dragOrbit[0];
    const pitch = 0.025 * Math.sin(t * 0.34) + this.dragOrbit[1];
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const items = [];
    for (const i of this.samples) {
      let g = clamp((t - d[i + 14]) / 1.45);
      if (g <= 0.005) continue;
      g = g * g * (3 - 2 * g);
      const x = d[i], y = d[i + 1], z = d[i + 2];
      const X = cy * x + sy * z, Z0 = -sy * x + cy * z;
      const Y = cp * y - sp * Z0, Z = sp * y + cp * Z0;
      const proj = 6.9 / (6.9 - Z);
      const sx = w * 0.5 + (X * fit * proj / aspect) * w * 0.5;
      const yy = h * 0.5 - (Y + 0.10) * fit * proj * h * 0.5;
      if (sx < 0 || sx > w || yy < 0 || yy > h) continue;
      const light = 0.60 + 0.65 * Math.abs(d[i + 6] * -0.36 + d[i + 7] * 0.59 + d[i + 8] * 0.71);
      items.push([sx, yy, Z, light, i]);
    }
    items.sort((a, b) => a[2] - b[2]);
    c.clearRect(0, 0, w, h);
    const chars = '·:+*ox%#W@';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${Math.max(4, h / 135)}px monospace`;
    for (const [x, y, , l, i] of items) {
      c.fillStyle = `rgb(${Math.round(clamp(Math.pow(d[i + 9] * l, 0.76)) * 255)},${Math.round(clamp(Math.pow(d[i + 10] * l, 0.76)) * 255)},${Math.round(clamp(Math.pow(d[i + 11] * l, 0.76)) * 255)})`;
      c.fillText(chars[(i / 16 | 0) % chars.length], x, y);
    }
  }

  captureFullPlate(targetCanvas, plateIndex) {
    if (!targetCanvas || !this.ch) return false;
    const rightEl = this.canvas.closest('.page-right');
    const stageEl = this.canvas.parentElement;
    const rr = rightEl ? rightEl.getBoundingClientRect() : stageEl.getBoundingClientRect();
    const sr = stageEl.getBoundingClientRect();

    const w = Math.max(220, Math.min(640, Math.round(rr.width * 1.15)));
    const h = Math.max(300, Math.min(840, Math.round(rr.height * 1.15)));
    targetCanvas.width = w;
    targetCanvas.height = h;
    const sx = w / Math.max(1, rr.width);
    const sy = h / Math.max(1, rr.height);

    try {
      if(this.mode!==3){if(!this.renderCinematic()&&this.gl)this.renderWebGL();}
      else if (this.gl) this.renderWebGL();
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.96, 0, w * 0.5, h * 0.96, h * 0.95);
      bg.addColorStop(0, this.ch.night);
      bg.addColorStop(0.74, '#05060a');
      bg.addColorStop(1, '#040508');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const aura = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, w * 0.70);
      aura.addColorStop(0, this.ch.aura);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      const ox = (sr.left - rr.left) * sx;
      const oy = (sr.top - rr.top) * sy;
      const sw = sr.width * sx;
      const sh = sr.height * sy;
      if (this.backdrop) ctx.drawImage(this.backdrop, ox, oy, sw, sh);
      ctx.drawImage(this.canvas, ox, oy, sw, sh);
      ctx.drawImage(this.atmosphere, ox, oy, sw, sh);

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

      const num = String((plateIndex ?? 0) + 1).padStart(2, '0');
      ctx.fillStyle = 'rgba(216, 206, 192, 0.80)';
      ctx.font = `600 ${Math.round(9 * sx)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`PLATE ${num} · ${this.ch.category}`, 32 * sx, 28 * sy);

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
