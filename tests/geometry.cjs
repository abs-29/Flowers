const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const chapters = vm.runInNewContext(fs.readFileSync(path.join(root, 'chapters.js'), 'utf8') + '\nCHAPTERS;');
const ctx = { globalThis: {} };
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'geometry.js'), 'utf8'), ctx);

assert.equal(chapters.length, 10, 'Expected 10 chapters');
for (const c of chapters) {
  const a = ctx.BotanicalGeometry.build(c);
  assert.ok(a.length > 16000, c.name + ' mesh is too small');
  assert.equal(a.length % 48, 0, c.name + ' incomplete triangle');
  assert.ok(a.every(Number.isFinite), c.name + ' invalid vertex data');
  let x = 0, y = 0, z = 0, delay = 0;
  for (let i = 0; i < a.length; i += 16) {
    x = Math.max(x, Math.abs(a[i]));
    y = Math.max(y, Math.abs(a[i + 1]));
    z = Math.max(z, Math.abs(a[i + 2]));
    delay = Math.max(delay, a[i + 14]);
  }
  assert.ok(x < 3.8 && y < 3.8 && z < 3.8, c.name + ' view bounds exceeded');
  assert.ok(delay > 0.3 && delay < 6.5, c.name + ' growth timing out of range');
  console.log(c.name.padEnd(22), String(a.length / 48).padStart(6), 'triangles  bounds:', [x, y, z].map(v => v.toFixed(2)).join('/'), ' maxDelay:', delay.toFixed(2));
}
console.log('PASS: All 10 high-density 3D sculpted meshes verified!');
