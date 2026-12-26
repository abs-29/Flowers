/* Midnight Atlas — Archival Ink Blueprint Sketches for All 10 Scenarios.
   Each chapter gets its own tailored Plan & Section/Elevation diagram on the cream page. */
function sketchStudy(canvas, ch) {
  if (!canvas || !ch) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width = 640;
  const h = canvas.height = 232;
  const cx = 160, cy = 114;
  const sx = 452, sy = 152;

  ctx.clearRect(0, 0, w, h);

  const line = (fn, n = 60) => {
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const p = fn(k / n);
      if (k === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  };

  /* Drafting registration crosshairs */
  ctx.strokeStyle = 'rgba(122, 114, 96, 0.28)';
  ctx.lineWidth = 0.85;
  ctx.setLineDash([2, 5]);
  ctx.beginPath();
  ctx.moveTo(cx - 114, cy); ctx.lineTo(cx + 114, cy);
  ctx.moveTo(cx, cy - 98); ctx.lineTo(cx, cy + 98);
  ctx.moveTo(sx - 112, sy); ctx.lineTo(sx + 112, sy);
  ctx.moveTo(sx, 36); ctx.lineTo(sx, 182);
  ctx.stroke();
  ctx.setLineDash([]);

  /* Outer compass ring on left diagram */
  ctx.strokeStyle = 'rgba(110, 104, 88, 0.42)';
  ctx.setLineDash([3, 5]);
  line(u => [cx + 98 * Math.cos(u * Math.PI * 2), cy + 98 * Math.sin(u * Math.PI * 2)], 72);
  ctx.setLineDash([]);

  ctx.strokeStyle = '#5e5b4e';
  ctx.lineWidth = 1.0;
  ctx.globalAlpha = 0.82;

  let leftLabel = 'Fig. A — Radial Plan';
  let rightLabel = 'Fig. B — Elevation';

  switch (ch.id) {
    case 'rose': {
      for (let k = 0; k < 5; k++) {
        const r = 84 - k * 14, n = Math.round(9 - k * 1.1);
        for (let i = 0; i < n; i++) {
          const a = (i * Math.PI * 2) / n + k * 0.85, sp = (Math.PI / n) * 1.15;
          line(u => {
            const t = u * Math.PI * 2, ang = a + Math.sin(t) * sp, rad = 8 + r * (0.5 - 0.5 * Math.cos(t));
            return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
          }, 42);
        }
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + (u - 0.5) * (195 - k * 28), sy - 58 * Math.sin(Math.PI * u) * (0.88 - k * 0.14) - k * 10 + 11 * Math.sin(u * 2 * Math.PI)]);
      }
      rightLabel = 'Fig. B — Petal Section';
      break;
    }

    case 'spider-lily': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        line(u => [cx + Math.cos(a + 0.2 * Math.sin(u * Math.PI)) * (10 + 76 * u), cy + Math.sin(a + 0.2 * Math.sin(u * Math.PI)) * (10 + 76 * u)], 24);
        line(u => [cx + Math.cos(a + 0.52) * (14 + 86 * u), cy + Math.sin(a + 0.52) * (14 + 86 * u) - 8 * u * u], 18);
      }
      /* Recurved elevation + water reflection line */
      line(u => [sx, sy + 24 - u * 96], 10);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          line(u => [sx + s * (u * (68 + k * 16)), sy - 70 - Math.sin(u * Math.PI) * (24 + k * 8) + u * u * 36], 30);
          line(u => [sx + s * (u * (78 + k * 12)), sy - 72 - u * (38 - k * 6) - Math.sin(u * Math.PI) * 16], 24);
        }
      }
      rightLabel = 'Fig. B — Umbel Arc';
      break;
    }

    case 'koi': {
      leftLabel = 'Fig. A — Yin-Yang Orbit';
      rightLabel = 'Fig. B — Spine Wave';
      for (const s of [-1, 1]) {
        line(u => {
          const a = u * Math.PI * 0.88 + (s > 0 ? 0.2 : Math.PI + 0.2);
          const r = 56 + 12 * Math.sin(u * Math.PI * 2);
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        }, 44);
        /* Koi teardrop outline */
        line(u => {
          const a = u * Math.PI * 0.72 + (s > 0 ? 0.25 : Math.PI + 0.25);
          const wK = 14 * Math.sin(Math.pow(u, 0.7) * Math.PI);
          const r = 56 + wK;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        }, 36);
        line(u => {
          const a = u * Math.PI * 0.72 + (s > 0 ? 0.25 : Math.PI + 0.25);
          const wK = 14 * Math.sin(Math.pow(u, 0.7) * Math.PI);
          const r = 56 - wK;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        }, 36);
      }
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = 0.85 - k * 0.22;
        line(u => [sx - 96 + u * 192, sy - 46 + (28 * u * u) * Math.sin(u * 9 - k * 1.1)], 60);
      }
      break;
    }

    case 'butterfly': {
      leftLabel = 'Fig. A — Wing Venation';
      rightLabel = 'Fig. B — Dihedral Arc';
      for (const s of [-1, 1]) {
        /* Upper wing */
        line(u => {
          const t = u * Math.PI;
          const x = Math.sin(t) * (76 + 14 * Math.sin(t * 2));
          const y = -Math.cos(t) * 44 - 28 * Math.sin(t);
          return [cx + s * x, cy + y];
        }, 48);
        /* Lower wing */
        line(u => {
          const t = u * Math.PI;
          const x = Math.sin(t) * 52;
          const y = 18 + Math.sin(t) * 48 - Math.cos(t) * 16;
          return [cx + s * x, cy + y];
        }, 40);
        for (let v = 0; v < 4; v++) {
          line(u => [cx + s * u * (68 - v * 7), cy - 8 - u * (46 - v * 19)], 16);
        }
      }
      for (let k = 0; k < 4; k++) {
        const ang = 0.25 + k * 0.26;
        line(u => [sx + (u - 0.5) * 184, sy - Math.abs(u - 0.5) * 155 * Math.sin(ang) - 10], 40);
      }
      break;
    }

    case 'rainy-cabin': {
      leftLabel = 'Fig. A — Ripple Field';
      rightLabel = 'Fig. B — Shore Profile';
      for (const [ox, oy, rad] of [[-28, 12, 46], [34, -18, 36], [10, 34, 28]]) {
        for (let r = 1; r <= 3; r++) {
          line(u => [cx + ox + Math.cos(u * Math.PI * 2) * rad * (r / 3), cy + oy + Math.sin(u * Math.PI * 2) * rad * (r / 3) * 0.38], 40);
        }
      }
      /* Cabin + pine silhouette elevation */
      line(u => [sx - 104 + u * 208, sy - 20], 4);
      ctx.strokeRect(sx - 24, sy - 54, 48, 34);
      ctx.beginPath();
      ctx.moveTo(sx - 32, sy - 52); ctx.lineTo(sx, sy - 78); ctx.lineTo(sx + 32, sy - 52);
      ctx.stroke();
      for (const px of [-78, -56, 54, 78]) {
        ctx.beginPath();
        ctx.moveTo(sx + px, sy - 20); ctx.lineTo(sx + px, sy - 82);
        ctx.moveTo(sx + px - 14, sy - 34); ctx.lineTo(sx + px, sy - 82); ctx.lineTo(sx + px + 14, sy - 34);
        ctx.stroke();
      }
      break;
    }

    case 'jellyfish': {
      leftLabel = 'Fig. A — Radial Bell';
      rightLabel = 'Fig. B — Tentacle Harmonics';
      for (let r = 1; r <= 4; r++) {
        line(u => [cx + Math.cos(u * Math.PI * 2) * (r * 20), cy + Math.sin(u * Math.PI * 2) * (r * 20)], 48);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        line(u => [cx + Math.cos(a) * (12 + 68 * u), cy + Math.sin(a) * (12 + 68 * u)], 10);
      }
      /* Bell arch + trailing sine tentacles */
      line(u => [sx + (u - 0.5) * 144, sy - 58 - 44 * Math.sin(u * Math.PI)], 40);
      for (let k = -3; k <= 3; k++) {
        line(u => [sx + k * 18 + Math.sin(u * 8 + k) * 9, sy - 56 + u * 96], 34);
      }
      break;
    }

    case 'phoenix': {
      leftLabel = 'Fig. A — Wing Span';
      rightLabel = 'Fig. B — Thermal Plume';
      for (const s of [-1, 1]) {
        for (let k = 0; k < 5; k++) {
          line(u => [
            cx + s * (8 + u * (84 - k * 9)),
            cy + 22 - Math.pow(u, 0.72) * (66 - k * 14) - Math.sin(u * Math.PI) * 18
          ], 30);
        }
      }
      line(u => [cx, cy - 56 + u * 116], 10);
      for (let k = -2; k <= 2; k++) {
        line(u => [sx + k * 12 * (1 + u * 2.2) + Math.sin(u * 7 + k) * 10, sy + 20 - u * 124], 40);
      }
      break;
    }

    case 'cosmos': {
      leftLabel = 'Fig. A — Eightfold Corolla';
      rightLabel = 'Fig. B — Stem Triad';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8, sp = (Math.PI / 8) * 0.92;
        line(u => {
          const t = u * Math.PI * 2, ang = a + Math.sin(t) * sp, rad = 16 + 68 * (0.5 - 0.5 * Math.cos(t));
          return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
        }, 36);
      }
      line(u => [cx + 16 * Math.cos(u * Math.PI * 2), cy + 16 * Math.sin(u * Math.PI * 2)], 32);
      for (const [dx, ht] of [[-52, 76], [0, 104], [54, 68]]) {
        line(u => [sx + dx * (0.4 + 0.6 * u) + Math.sin(u * Math.PI) * (dx * 0.14), sy + 22 - u * ht], 24);
        line(u => [sx + dx + Math.cos(u * Math.PI * 2) * 18, sy + 22 - ht + Math.sin(u * Math.PI * 2) * 10], 28);
      }
      break;
    }

    case 'storm': {
      leftLabel = 'Fig. A — Fractal Branching';
      rightLabel = 'Fig. B — Wave Perspective';
      const drawBolt = (x0, y0, x1, y1, depth) => {
        if (depth <= 0) {
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          return;
        }
        const mx = (x0 + x1) * 0.5 + (depth % 2 ? 1 : -1) * depth * 7;
        const my = (y0 + y1) * 0.5;
        drawBolt(x0, y0, mx, my, depth - 1);
        drawBolt(mx, my, x1, y1, depth - 1);
        if (depth >= 2) drawBolt(mx, my, mx + (depth % 2 ? -24 : 26), my + 32, depth - 2);
      };
      drawBolt(cx - 10, cy - 82, cx + 12, cy + 78, 3);
      for (let r = 0; r < 6; r++) {
        const y = sy - 58 + r * 18;
        line(u => [sx - 96 + u * 192, y + Math.sin(u * 18 + r) * (2 + r * 0.8)], 48);
      }
      break;
    }

    case 'mandala': {
      leftLabel = 'Fig. A — 8-Koi Ring';
      rightLabel = 'Fig. B — Sacred Lotus';
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI * 2) / 8;
        line(u => [cx + Math.cos(a + (u - 0.5) * 0.42) * 76, cy + Math.sin(a + (u - 0.5) * 0.42) * 76], 16);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        line(u => {
          const t = u * Math.PI * 2, ang = a + Math.sin(t) * 0.34, rad = 6 + 44 * (0.5 - 0.5 * Math.cos(t));
          return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
        }, 30);
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + (u - 0.5) * (196 - k * 34), sy - 52 * Math.sin(Math.PI * u) * (0.88 - k * 0.14) - k * 8], 46);
      }
      break;
    }
  }

  /* Gold anchor dots */
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#9a7a42';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
  ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
  ctx.fill();

  /* Architectural captions */
  ctx.fillStyle = '#68665a';
  ctx.font = 'italic 13.5px Georgia, "Times New Roman", serif';
  ctx.globalAlpha = 0.88;
  ctx.textAlign = 'center';
  ctx.fillText(leftLabel, cx, 224);
  ctx.fillText(rightLabel, sx, 224);
  ctx.globalAlpha = 1;
}
