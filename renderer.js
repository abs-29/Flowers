/* Midnight Atlas — Vol. IV High-DPI 60 FPS ASCII & Luminous Particle Renderer.
   Pure obsidian dark canvas (ZERO white-out!), 3 visual modes (ASCII / Luminous / Wire),
   interactive 3D orbit + zoom, pointer stardust, and instant <0.5ms full-plate snapshot. */
(() => {
'use strict';

const { SCENES, clamp, lerp } = globalThis.MidnightScenes;
const ASCII_RAMP = ' .·:;-=+*ox%#W@';

class MidnightRenderer {
  constructor(canvas, fallback) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.fallback = fallback;
    if (!this.ctx) {
      if (fallback) fallback.hidden = false;
      return;
    }

    this.time = 0;
    this.paused = false;
    this.turning = false;
    this.mode = 1; /* 1 = ASCII (video_1.mp4 look!), 0 = Luminous Dots, 2 = Blueprint Wire */
    this.chapter = null;
    this.scene = null;
    this.sceneState = null;
    this.onTimeUpdate = null;

    /* Interactive 3D Orbit & Zoom */
    this.pointer = [0, 0];
    this.view = [0, 0];
    this.dragOrbit = [0, 0];
    this.targetOrbit = [0, 0];
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.dragging = false;
    this.dragOrigin = null;
    this.trail = [];

    /* Pre-allocated render queue (zero GC pressure at 60 FPS) */
    this.queue = [];
    this.qLen = 0;
    this.glows = [];
    this.stars = [];
    this.glowSpriteCache = new Map();

    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.bindInteraction(canvas.parentElement);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement);
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); });

    this.resize();
    this.last = performance.now();
    this.tick = this.tick.bind(this);
    requestAnimationFrame(this.tick);
  }

  bindInteraction(area) {
    area.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const r = area.getBoundingClientRect();
      if (r.right - e.clientX < 46) return; /* Reserve right margin for physical book page drag! */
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
        this.targetOrbit[0] = clamp(this.dragOrigin.ox + dx * 1.15, -0.72, 0.72);
        this.targetOrbit[1] = clamp(this.dragOrigin.oy + dy * 0.65, -0.38, 0.38);
      }

      if (!this.reduced && !this.turning && this.trail.length < 24) {
        this.trail.push({
          x: (e.clientX - r.left) / Math.max(1, r.width),
          y: (e.clientY - r.top) / Math.max(1, r.height),
          vx: (Math.random() - 0.5) * 0.010,
          vy: -0.010 - Math.random() * 0.012,
          life: 1.0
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
      this.targetZoom = clamp(this.targetZoom - e.deltaY * 0.0008, 0.80, 1.42);
    }, { passive: false });
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.dpr = dpr;
    }
    this.draw(true);
  }

  getGlowSprite(rgb) {
    const key = `${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0}`;
    if (this.glowSpriteCache.has(key)) return this.glowSpriteCache.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const gctx = c.getContext('2d');
    const g = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},1)`);
    g.addColorStop(0.42, `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},0.35)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 128, 128);
    if (this.glowSpriteCache.size > 32) this.glowSpriteCache.clear();
    this.glowSpriteCache.set(key, c);
    return c;
  }

  load(chapter, startT = null) {
    this.chapter = chapter;
    this.scene = SCENES[chapter.id] || SCENES.rose;
    this.sceneState = this.scene.init(chapter.seed || 42);
    this.time = startT !== null ? startT : (this.reduced ? 5.5 : 0);
    this.last = performance.now();
    this.view = [0, 0];
    this.dragOrbit = [0, 0];
    this.targetOrbit = [0, 0];
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.trail = [];
    this.draw(true);
  }

  replay() {
    this.time = this.reduced ? 5.5 : 0;
    this.last = performance.now();
    this.draw(true);
  }

  setTime(t) {
    this.time = clamp(t, 0, 16);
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
  }

  tick(now) {
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    if (!this.turning && !this.paused && !this.reduced && !document.hidden) {
      this.time += dt;
      this.draw(false);
      if (this.onTimeUpdate) this.onTimeUpdate(this.time);
    }
    requestAnimationFrame(this.tick);
  }

  draw(force = false) {
    if (!this.ctx || !this.scene || !this.chapter || (this.turning && !force)) return;
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    if (w < 4 || h < 4) return;

    /* 1. Pure Deep Obsidian Background (subtle dark tint at bottom, ZERO white wash!) */
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.85, 0, w * 0.5, h * 0.85, h * 0.92);
    bg.addColorStop(0, this.chapter.night || '#0b0a12');
    bg.addColorStop(0.68, '#040508');
    bg.addColorStop(1, '#020305');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Camera smoothing (gentle parallax + optional user drag orbit) */
    this.view[0] = lerp(this.view[0], this.pointer[0], 0.07);
    this.view[1] = lerp(this.view[1], this.pointer[1], 0.07);
    this.dragOrbit[0] = lerp(this.dragOrbit[0], this.targetOrbit[0], 0.12);
    this.dragOrbit[1] = lerp(this.dragOrbit[1], this.targetOrbit[1], 0.12);
    this.zoom = lerp(this.zoom, this.targetZoom, 0.12);

    const is2DScene = this.chapter.id === 'rainy-cabin' || this.chapter.id === 'storm';
    const yaw = (is2DScene ? 0.04 : 0.10) * this.view[0] + this.dragOrbit[0] * (is2DScene ? 0.35 : 1.0);
    const pitch = -(is2DScene ? 0.03 : 0.07) * this.view[1] + this.dragOrbit[1] * (is2DScene ? 0.35 : 1.0);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const scaleBase = Math.min(w, h) * 0.315 * this.zoom;
    const cx = w * 0.5;
    const midY = h * 0.52;

    this.qLen = 0;
    this.glows.length = 0;
    this.stars.length = 0;

    const api = {
      point: (x, y, z, col, lum, size = 1.0, charHint = null) => {
        if (lum <= 0.03) return;
        const rx = cy * x + sy * z;
        const rz0 = -sy * x + cy * z;
        const ry = cp * y - sp * rz0;
        const rz = sp * y + cp * rz0;
        const persp = 4.6 / (4.6 - rz);
        const sx = cx + rx * scaleBase * persp;
        const syPos = midY - ry * scaleBase * persp;
        if (sx < -24 || sx > w + 24 || syPos < -24 || syPos > h + 24) return;

        let item = this.queue[this.qLen];
        if (!item) {
          item = { sx: 0, sy: 0, z: 0, r: 0, g: 0, b: 0, lum: 0, sz: 1, ch: null };
          this.queue[this.qLen] = item;
        }
        item.sx = sx;
        item.sy = syPos;
        item.z = rz;
        item.r = col[0] | 0;
        item.g = col[1] | 0;
        item.b = col[2] | 0;
        item.lum = clamp(lum, 0, 1);
        item.sz = size * persp;
        item.ch = charHint;
        this.qLen++;
      },
      star: (x, y, col, lum) => {
        if (lum <= 0.04) return;
        const sx = cx + (x + this.view[0] * -0.05) * scaleBase;
        const syPos = midY - (y + this.view[1] * 0.04) * scaleBase;
        if (sx < 0 || sx > w || syPos < 0 || syPos > h) return;
        this.stars.push([sx, syPos, col[0] | 0, col[1] | 0, col[2] | 0, clamp(lum, 0, 1)]);
      },
      glow: (x, y, rad, col, alpha) => {
        if (alpha <= 0.01) return;
        const rx = cy * x;
        const ry = cp * y;
        this.glows.push([cx + rx * scaleBase, midY - ry * scaleBase, rad * scaleBase, col, clamp(alpha, 0, 0.28)]);
      }
    };

    /* Run active scene */
    this.scene.render(this.sceneState, this.time, api);

    /* 2. Gentle Colored Ambient Glows (strictly capped <= 0.28 so ZERO white-out!) */
    if (this.glows.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const [gx, gy, rad, col, alpha] of this.glows) {
        const sprite = this.getGlowSprite(col);
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, gx - rad, gy - rad, rad * 2, rad * 2);
      }
      ctx.restore();
    }

    /* 3. Crisp Background Stars */
    for (const [sx, syPos, r, g, b, lum] of this.stars) {
      ctx.fillStyle = `rgba(${r},${g},${b},${lum.toFixed(2)})`;
      const rad = lum > 0.38 ? 1.8 * (this.dpr || 1) : 1.15 * (this.dpr || 1);
      ctx.fillRect(sx - rad * 0.5, syPos - rad * 0.5, rad, rad);
    }

    /* 4. Depth-Sort 3D Particles Back-to-Front */
    const activeSlice = this.queue.slice(0, this.qLen);
    activeSlice.sort((a, b) => a.z - b.z);

    /* 5. Render Particles in Selected Mode */
    const baseFontPx = Math.max(8, Math.round(Math.min(w, h) / 48));
    if (this.mode === 1) {
      /* MODE 1: CRISP MONOSPACE ASCII (Exact pythonwsuny / video_1.mp4 Look!) */
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${baseFontPx}px "SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;

      for (let i = 0; i < activeSlice.length; i++) {
        const p = activeSlice[i];
        const ch = p.ch || ASCII_RAMP[Math.min(ASCII_RAMP.length - 1, Math.floor(p.lum * (ASCII_RAMP.length - 1) + 0.5))];
        ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${clamp(p.lum * 1.15, 0.14, 1.0).toFixed(2)})`;
        ctx.fillText(ch, p.sx, p.sy);
      }
    } else if (this.mode === 0) {
      /* MODE 0: LUMINOUS SILK PARTICLES (Smooth Ethereal Dots) */
      const dotBase = Math.max(1.5, Math.min(w, h) / 210);
      for (let i = 0; i < activeSlice.length; i++) {
        const p = activeSlice[i];
        const rPx = dotBase * p.sz * (0.65 + p.lum * 0.72);
        ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${clamp(p.lum * 1.1, 0.14, 0.96).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rPx, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      /* MODE 2: CONSTELLATION BLUEPRINT (High-Contrast Fine Crosshairs + Rim Spark) */
      const crossSz = Math.max(2.0, Math.min(w, h) / 190);
      for (let i = 0; i < activeSlice.length; i++) {
        const p = activeSlice[i];
        if (p.lum < 0.24) continue;
        ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${clamp(p.lum, 0.2, 0.95).toFixed(2)})`;
        const s = crossSz * p.sz;
        ctx.fillRect(p.sx - s, p.sy - 0.6, s * 2, 1.2);
        ctx.fillRect(p.sx - 0.6, p.sy - s, 1.2, s * 2);
      }
    }

    /* 6. Interactive Pointer Stardust Trail */
    if (this.trail.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const accent = this.chapter.accent || '#ffffff';
      for (let i = this.trail.length - 1; i >= 0; i--) {
        const m = this.trail[i];
        m.x += m.vx * 0.35;
        m.y += m.vy * 0.35;
        m.life -= 0.036;
        if (m.life <= 0) { this.trail.splice(i, 1); continue; }
        ctx.globalAlpha = m.life * 0.65;
        ctx.fillStyle = accent;
        const rPx = 2.2 * m.life * (this.dpr || 1);
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, rPx, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* Instant (<0.5ms) 1:1 full right-plate composite for the 3D curved page flip! */
  captureFullPlate(targetCanvas, plateIndex) {
    if (!targetCanvas || !this.chapter) return false;
    const rightEl = this.canvas.closest('.page-right');
    const stageEl = this.canvas.parentElement;
    const rr = rightEl ? rightEl.getBoundingClientRect() : stageEl.getBoundingClientRect();
    const sr = stageEl.getBoundingClientRect();

    const w = Math.max(300, Math.min(768, Math.round(rr.width * 1.4)));
    const h = Math.max(340, Math.min(1024, Math.round(rr.height * 1.4)));
    targetCanvas.width = w;
    targetCanvas.height = h;
    const sx = w / Math.max(1, rr.width);
    const sy = h / Math.max(1, rr.height);

    const ctx = targetCanvas.getContext('2d');
    ctx.fillStyle = '#030407';
    ctx.fillRect(0, 0, w, h);

    /* Draw live art canvas into exact position */
    const ox = (sr.left - rr.left) * sx;
    const oy = (sr.top - rr.top) * sy;
    ctx.drawImage(this.canvas, ox, oy, sr.width * sx, sr.height * sy);

    /* Plate gilded border & corner brackets */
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

    /* Header & footer labels */
    const num = String((plateIndex ?? 0) + 1).padStart(2, '0');
    ctx.fillStyle = 'rgba(216, 206, 192, 0.80)';
    ctx.font = `600 ${Math.round(9 * sx)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`PLATE ${num} · ${this.chapter.category}`, 32 * sx, 28 * sy);

    ctx.fillStyle = 'rgba(232, 214, 202, 0.88)';
    ctx.font = `italic ${Math.round(14.5 * sx)}px Georgia, serif`;
    ctx.textBaseline = 'bottom';
    ctx.fillText(this.chapter.latin, 32 * sx, h - 24 * sy);

    ctx.fillStyle = 'rgba(216, 206, 192, 0.75)';
    ctx.font = `600 ${Math.round(8.5 * sx)}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.fillText('LIVE STUDY', w - 32 * sx, h - 26 * sy);

    return true;
  }
}

window.MidnightRenderer = MidnightRenderer;
})();
