const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const chapterSource = fs.readFileSync(path.join(root, 'chapters.js'), 'utf8') + '\nCHAPTERS;';
const chapters = vm.runInNewContext(chapterSource);
const source = fs.readFileSync(path.join(root, 'geometry.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context);
assert.equal(chapters.length, 10);
for (const c of chapters) {
  const a = context.BotanicalGeometry.build(c);
  assert.ok(a.length > 10000, c.name + ' mesh is too small');
  assert.equal(a.length % 48, 0, c.name + ' incomplete triangle');
  assert.ok(a.every(Number.isFinite), c.name + ' invalid vertex data');
  let x = 0, y = 0, z = 0, delay = 0, movement = 0;
  for (let i = 0; i < a.length; i += 16) {
    x = Math.max(x, Math.abs(a[i]));
    y = Math.max(y, Math.abs(a[i + 1]));
    z = Math.max(z, Math.abs(a[i + 2]));
    delay = Math.max(delay, a[i + 14]);
    movement += Math.abs(a[i] - a[i + 3]) + Math.abs(a[i + 1] - a[i + 4]) + Math.abs(a[i + 2] - a[i + 5]);
  }
  assert.ok(x < 3.6 && y < 3.6 && z < 3.6, c.name + ' view bounds');
  assert.ok(delay > 0.5 && delay < 6.0, c.name + ' growth timing');
  assert.ok(movement > 100, c.name + ' no motion');
  console.log(c.name.padEnd(12), String(a.length / 48).padStart(6), 'triangles', 'bounds:', [x, y, z].map(v => v.toFixed(2)).join('/'), 'max delay:', delay.toFixed(2));
}
console.log('PASS: All ten independent meshes contain finite triangles, have growth motion, and stay inside scene bounds.');
