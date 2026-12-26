/* Herbarium of Light — Vol. VI Archival Ink Blueprint Sketches for All 10 Chapters. */
function sketchStudy(canvas, ch) {
  if (!canvas || !ch) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width = 640;
  const h = canvas.height = 232;
  const cx = 160, cy = 114;
  const sx = 452, sy = 152;

  ctx.clearRect(0, 0, w, h);

  const line = (fn, n = 58) => {
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const p = fn(k / n);
      if (k === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  };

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

  ctx.strokeStyle = 'rgba(110, 104, 88, 0.42)';
  ctx.setLineDash([3, 5]);
  line(u => [cx + 98 * Math.cos(u * Math.PI * 2), cy + 98 * Math.sin(u * Math.PI * 2)], 72);
  ctx.setLineDash([]);

  ctx.strokeStyle = '#5e5b4e';
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.94;

  let leftLabel = 'Fig. A — Radial Plan';
  let rightLabel = 'Fig. B — Surface Section';

  switch (ch.id) {
    case 'rose': {
      for (let k = 0; k < 5; k++) {
        const r = 84 - k * 14, n = Math.round(9 - k * 1.1);
        for (let i = 0; i < n; i++) {
          const a = (i * Math.PI * 2) / n + k * 0.85, sp = (Math.PI / n) * 1.15;
          line(u => {
            const t = u * Math.PI * 2, ang = a + Math.sin(t) * sp, rad = 8 + r * (0.5 - 0.5 * Math.cos(t));
            return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
          }, 40);
        }
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + (u - 0.5) * (195 - k * 28), sy - 58 * Math.sin(Math.PI * u) * (0.88 - k * 0.14) - k * 10 + 11 * Math.sin(u * 2 * Math.PI)]);
      }
      break;
    }

    case 'spider-lily': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        line(u => [cx + Math.cos(a + 0.2 * Math.sin(u * Math.PI)) * (10 + 76 * u), cy + Math.sin(a + 0.2 * Math.sin(u * Math.PI)) * (10 + 76 * u)], 24);
        line(u => [cx + Math.cos(a + 0.52) * (14 + 86 * u), cy + Math.sin(a + 0.52) * (14 + 86 * u) - 8 * u * u], 18);
      }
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
          const r = 56 + 10 * Math.sin(u * Math.PI * 2);
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
        }, 42);
        for (const side of [-1, 1]) {
          line(u => {
            const a = u * Math.PI * 0.72 + (s > 0 ? 0.25 : Math.PI + 0.25);
            const r = 56 + side * 14 * Math.sin(Math.pow(u, 0.7) * Math.PI);
            return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
          }, 34);
        }
      }
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = 0.85 - k * 0.22;
        line(u => [sx - 96 + u * 192, sy - 46 + (28 * u * u) * Math.sin(u * 9 - k * 1.1)], 58);
      }
      break;
    }

    case 'moonflower': {
      leftLabel = 'Fig. A — Fivefold Corolla';
      rightLabel = 'Fig. B — Chalice Profile';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2, sp = (Math.PI / 5) * 1.12;
        line(u => {
          const t = u * Math.PI * 2, ang = a + Math.sin(t) * sp, rad = 10 + 78 * (0.5 - 0.5 * Math.cos(t));
          return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
        }, 40);
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + (u - 0.5) * (206 - k * 30), sy - 64 * Math.sin(Math.PI * u) * (0.86 - k * 0.14) - k * 9], 46);
      }
      break;
    }

    case 'jellyfish': {
      leftLabel = 'Fig. A — Radial Bell';
      rightLabel = 'Fig. B — Tentacle Harmonics';
      for (let r = 1; r <= 4; r++) {
        line(u => [cx + Math.cos(u * Math.PI * 2) * (r * 20), cy + Math.sin(u * Math.PI * 2) * (r * 20)], 46);
      }
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        line(u => [cx + Math.cos(a) * (12 + 68 * u), cy + Math.sin(a) * (12 + 68 * u)], 10);
      }
      line(u => [sx + (u - 0.5) * 146, sy - 58 - 44 * Math.sin(u * Math.PI)], 40);
      for (let k = -3; k <= 3; k++) {
        line(u => [sx + k * 18 + Math.sin(u * 8 + k) * 9, sy - 56 + u * 96], 34);
      }
      break;
    }

    case 'phoenix': {
      leftLabel = 'Fig. A — Wing Lattice';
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

    case 'sakura': {
      leftLabel = 'Fig. A — Notched Blossom';
      rightLabel = 'Fig. B — Petal Camber';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2, sp = (Math.PI / 5) * 1.1;
        line(u => {
          const t = u * Math.PI * 2, ang = a + Math.sin(t) * sp;
          const tipF = Math.pow(0.5 - 0.5 * Math.cos(t), 4);
          const rad = 8 + 80 * (0.5 - 0.5 * Math.cos(t)) - 12 * Math.exp(-Math.pow(Math.sin(t) * 3.8, 2)) * tipF;
          return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
        }, 48);
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + (u - 0.5) * (196 - k * 30), sy - 42 * Math.sin(Math.PI * u) * (0.86 - k * 0.14) - k * 9], 46);
      }
      break;
    }

    case 'lavender': {
      leftLabel = 'Fig. A — Helical Stalks';
      rightLabel = 'Fig. B — Vortex Profile';
      for (let k = 0; k < 5; k++) {
        const x = cx - 56 + k * 28, y = 30 + Math.abs(k - 2) * 14;
        line(u => [cx + (x - cx) * u, 204 + (y - 204) * u + 5 * Math.sin(u * Math.PI)]);
        for (let j = 0; j < 10; j++) {
          const yy = y + j * 8.4;
          for (const side of [-1, 1]) {
            line(u => [x + side * (3 + 6.5 * Math.sin(u * Math.PI)) * (1 + j * 0.035), yy - 4 + 8 * u], 14);
          }
        }
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + Math.cos(u * Math.PI * 4 + k * 1.5) * (95 * (1 - u * 0.72)), sy + 20 - u * 126], 54);
      }
      break;
    }

    case 'butterfly': {
      leftLabel = 'Fig. A — Wing Venation';
      rightLabel = 'Fig. B — Dihedral Arc';
      for (const s of [-1, 1]) {
        line(u => {
          const t = u * Math.PI;
          return [cx + s * Math.sin(t) * (76 + 14 * Math.sin(t * 2)), cy - Math.cos(t) * 44 - 28 * Math.sin(t)];
        }, 46);
        line(u => {
          const t = u * Math.PI;
          return [cx + s * Math.sin(t) * 52, cy + 18 + Math.sin(t) * 48 - Math.cos(t) * 16];
        }, 38);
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

    case 'lotus-koi': {
      leftLabel = 'Fig. A — Lotus & 5-Koi';
      rightLabel = 'Fig. B — Bowl Elevation';
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        line(u => [cx + Math.cos(a + (u - 0.5) * 0.55) * 78, cy + Math.sin(a + (u - 0.5) * 0.55) * 78], 16);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        line(u => {
          const t = u * Math.PI * 2, ang = a + Math.sin(t) * 0.34, rad = 6 + 46 * (0.5 - 0.5 * Math.cos(t));
          return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
        }, 30);
      }
      for (let k = 0; k < 4; k++) {
        line(u => [sx + (u - 0.5) * (198 - k * 34), sy - 54 * Math.sin(Math.PI * u) * (0.88 - k * 0.14) - k * 9], 46);
      }
      break;
    }
  }

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#9a7a42';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
  ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#68665a';
  ctx.font = 'italic 13.5px Georgia, "Times New Roman", serif';
  ctx.globalAlpha = 0.88;
  ctx.textAlign = 'center';
  ctx.fillText(leftLabel, cx, 224);
  ctx.fillText(rightLabel, sx, 224);
  ctx.globalAlpha = 1;
}
