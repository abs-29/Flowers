const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
require('../geometry.js');const S=require('../sculpture.js');
const ch=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../chapters.js'),'utf8')+'\nCHAPTERS;')[0];
const mesh=BotanicalGeometry.build(ch),cloud=S.sample(mesh,ch);
const groups=new Set(),rims=new Map();let edgeCount=0,petalCount=0;
for(let i=0;i<mesh.length;i+=16){if(mesh[i+15]===0)groups.add(mesh[i+14]);}
for(let i=0;i<cloud.lines.length;i+=40){
 const a=cloud.lines[i+19],b=cloud.lines[i+39];
 if(a>1.5||b>1.5){
  assert.equal(a,2);assert.equal(b,2);
  assert.equal(cloud.lines[i+15],0);assert.equal(cloud.lines[i+35],0);
  for(const off of [i,i+20]){
    const u=cloud.lines[off+12],v=cloud.lines[off+13];
    assert.ok(u>.999||v<.001||v>.999,'rim must be an actual 3D petal UV boundary');
    assert.ok(cloud.lines[off+17]<cloud.lines[off+18]);
    assert.ok(cloud.lines[off+18]<S.DURATION);
  }
  const delay=cloud.lines[i+14];
  rims.set(delay,(rims.get(delay)||0)+1);edgeCount++;
 }
}
for(const d of groups)if(d>.57)petalCount++;
assert.ok(petalCount>=32,'missing independent rose petals');assert.ok(rims.size>=32,'missing complete rims');assert.ok(edgeCount>2000);
assert.ok(cloud.length/20>90000);
const code=fs.readFileSync(path.join(__dirname,'../renderer.js'),'utf8');
assert.ok(code.includes('gl.drawArrays(gl.TRIANGLES,0,this.count)')&&code.includes('roseDepthProgram'));
assert.ok(code.includes('gl.drawArrays(gl.POINTS,0,count)')&&code.includes('gl.drawArrays(gl.LINES,0,this.wireCount)'));
console.log('PASS',petalCount,'individual petal timings;',rims.size,'rim groups;',edgeCount,'actual petal boundary segments;',cloud.length/20,'3D particles. No raster shading.');
