const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const chapters = vm.runInNewContext(fs.readFileSync(path.join(root, 'chapters.js'), 'utf8') + '\nCHAPTERS;');
const ctx = { globalThis: {} };
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'scenes.js'), 'utf8'), ctx);
const { SCENES } = ctx.MidnightScenes;

assert.equal(chapters.length, 10, 'Expected 10 chapters');
for (const ch of chapters) {
  const sc = SCENES[ch.id];
  assert.ok(sc, `Missing scene for ${ch.id}`);
  const state = sc.init(ch.seed);
  let pts = 0, stars = 0, glows = 0;
  const api = {
    point(x, y, z, col, lum) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `${ch.id} non-finite coord`);
      assert.ok(col.every(Number.isFinite) && Number.isFinite(lum), `${ch.id} non-finite color/lum`);
      pts++;
    },
    star(x, y, col, lum) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `${ch.id} non-finite star`);
      stars++;
    },
    glow(x, y, rad, col, alpha) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y) && alpha <= 0.30, `${ch.id} glow out of safe range`);
      glows++;
    }
  };
  sc.render(state, 3.8, api);
  assert.ok(pts > 120, `${ch.id} rendered too few points (${pts})`);
  console.log(ch.name.padEnd(22), `points:${String(pts).padStart(5)}  stars:${String(stars).padStart(3)}  glows:${glows}`);
}
console.log('PASS: All 10 scenes emit finite coordinates, safe glow intensity, and rich detail.');
