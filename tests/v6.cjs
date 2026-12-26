const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const chapters=vm.runInNewContext(read('chapters.js')+'\nCHAPTERS;');
const ctx={};ctx.globalThis=ctx;vm.runInNewContext(read('geometry.js'),ctx);
for(const [id,len,groups] of [['koi',2.05,2],['lotus-koi',.74,5]]){
 const ch=chapters.find(c=>c.id===id),verts=ctx.BotanicalGeometry.build(ch),by=new Map();
 for(let i=0;i<verts.length;i+=16){
  if(verts[i+15]!==5)continue;
  const expected=(.47-verts[i]/len)/.94;
  assert.ok(Math.abs(expected-verts[i+12])<.00001,'Shared longitudinal coordinate mismatch');
  const group=[verts[i+3],verts[i+4],verts[i+5]].join('/');
  const v=by.get(group)||{delay:verts[i+14],body:false,tail:false};
  assert.equal(v.delay,verts[i+14],'Fish mesh parts have inconsistent onset');
  if(verts[i]>0)v.body=true;if(verts[i]<-.52*len)v.tail=true;
  by.set(group,v);
 }
 assert.equal(by.size,groups);for(const v of by.values())assert.ok(v.body&&v.tail);
 console.log(id+': shared fish coordinate, delayed orbit and connected root group PASS');
}
const page=read('index.html'),app=read('app.js');
const ids=new Set([...page.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.has(m[1]),'Missing element '+m[1]);
assert.ok(app.includes("e.preventDefault();e.stopPropagation();"),'Slider event isolation');
assert.ok(app.includes("e.key==='Home'?0:e.key==='End'?BLOOM_SPAN"),'Slider endpoints');
assert.ok(read('pageflip.js').includes('gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW)'),'Static GPU page grid');
assert.ok(!read('pageflip.js').includes('gl.DYNAMIC_DRAW'),'Per-frame CPU buffer upload');
assert.ok(read('renderer.js').includes('gl.depthMask(false)'),'Transparent bell pass');
assert.ok(read('renderer.js').includes('cameraMoving'),'Paused camera redraw');
console.log('PASS: V6 source contracts and geometry regression checks');
