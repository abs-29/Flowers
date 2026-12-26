/* Herbarium of Light — Archival Botanical Blueprint Study (Plan & Cross-Section). */
function sketchStudy(canvas, ch) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width = 640;
  const h = canvas.height = 236;
  const cx = 160, cy = 116;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(122, 114, 96, 0.28)';
  ctx.lineWidth = 0.85;
  ctx.setLineDash([2, 5]);
  ctx.beginPath();
  ctx.moveTo(cx - 118, cy); ctx.lineTo(cx + 118, cy);
  ctx.moveTo(cx, cy - 104); ctx.lineTo(cx, cy + 104);
  ctx.stroke();
  ctx.setLineDash([]);

  const line = (fn, n = 64) => {
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      const p = fn(k / n);
      if (k === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  };

  const rosette = ['rose', 'peony', 'lotus'].includes(ch.type);
  const disk = ['sunflower', 'daisy'].includes(ch.type);
  const count = ch.type === 'lily' ? 6 : ch.type === 'sakura' ? 5 : ch.type === 'orchid' ? 5 : ch.type === 'tulip' ? 6 : disk ? 24 : 8;

  ctx.strokeStyle = '#6c6858';
  ctx.lineWidth = 0.95;
  ctx.globalAlpha = 0.78;

  if (ch.type === 'lavender') {
    for (let k = 0; k < 5; k++) {
      const x = cx - 58 + k * 29, y = 30 + Math.abs(k - 2) * 14;
      line(u => [cx + (x - cx) * u, 206 + (y - 206) * u + 5 * Math.sin(u * Math.PI)]);
      for (let j = 0; j < 10; j++) {
        const yy = y + j * 8.5;
        for (const side of [-1, 1]) {
          line(u => [x + side * (3 + 6.5 * Math.sin(u * Math.PI)) * (1 + j * 0.035), yy - 4 + 8 * u], 14);
        }
      }
    }
  } else {
    const rings = rosette ? 5 : 1;
    for (let k = 0; k < rings; k++) {
      const r = 90 - k * 14;
      const n = rosette ? Math.round(9 - k * 1.1) : count;
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n + k * 0.82;
        const spread = (Math.PI / n) * 1.14;
        line(u => {
          const t = u * Math.PI * 2;
          const angle = a + Math.sin(t) * spread;
          let rad = (disk ? 27 : 8) + r * (0.5 - 0.5 * Math.cos(t));
          if (ch.type === 'sakura') {
            const tipFactor = Math.pow(0.5 - 0.5 * Math.cos(t), 4);
            rad -= 11 * Math.exp(-Math.pow(Math.sin(t) * 3.8, 2)) * tipFactor;
          }
          return [cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad];
        }, 54);
        if (!rosette && !disk) {
          ctx.globalAlpha = 0.36;
          for (const v of [-0.55, 0, 0.55]) {
            line(u => {
              const rad = 12 + 76 * u;
              const angle = a + Math.sin(u * Math.PI) * v * spread;
              return [cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad];
            }, 22);
          }
          ctx.globalAlpha = 0.78;
        }
      }
    }
    if (disk) {
      ctx.strokeStyle = '#8b6f3d';
      for (let j = 0; j < 130; j++) {
        const a = j * 2.399963, r = 25.5 * Math.sqrt(j / 130);
        ctx.beginPath();
        ctx.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 1.15, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#6c6858';
    }
  }

  ctx.globalAlpha = 0.42;
  ctx.setLineDash([3, 5]);
  line(u => [cx + 104 * Math.cos(u * Math.PI * 2), cy + 104 * Math.sin(u * Math.PI * 2)], 72);
  ctx.setLineDash([]);
  for (let d = 0; d < 12; d++) {
    const ang = (d * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(cx + 100 * Math.cos(ang), cy + 100 * Math.sin(ang));
    ctx.lineTo(cx + 107 * Math.cos(ang), cy + 107 * Math.sin(ang));
    ctx.stroke();
  }

  const sx = 450, baseY = 160;
  ctx.globalAlpha = 0.80;
  ctx.lineWidth = 1.05;
  ctx.strokeStyle = '#5d5c4e';
  const height = rosette ? 58 : ch.type === 'tulip' ? 84 : disk ? 22 : ch.type === 'lavender' ? 48 : 40;
  for (let k = 0; k < 4; k++) {
    ctx.globalAlpha = 0.82 - k * 0.14;
    line(u => [
      sx + (u - 0.5) * (216 - k * 30),
      baseY - height * Math.sin(Math.PI * u) * (0.86 - k * 0.14) - k * 11 + 13 * Math.sin(u * 2 * Math.PI)
    ], 58);
  }

  ctx.globalAlpha = 0.44;
  ctx.setLineDash([4, 4]);
  line(u => [sx - 116 + u * 232, baseY], 4);
  line(u => [sx, 40 + u * 142], 4);
  ctx.setLineDash([]);

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#9a7a42';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
  ctx.arc(sx, baseY, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#68665a';
  ctx.font = 'italic 14px Georgia, "Times New Roman", serif';
  ctx.globalAlpha = 0.85;
  ctx.textAlign = 'center';
  ctx.fillText('Fig. A — Radial Plan', cx, 226);
  ctx.fillText('Fig. B — Surface Section', sx, 226);
  ctx.globalAlpha = 1;
}
