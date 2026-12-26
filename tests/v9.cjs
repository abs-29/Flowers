const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
require('../geometry.js');const S=require('../sculpture.js');
const ch=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../chapters.js'),'utf8')+'\nCHAPTERS;');
for(const c of ch){
 const v=BotanicalGeometry.build(c),d=S.sample(v,c);assert.ok(d.length%20===0);assert.ok(d.lines.length%40===0&&d.lines.length>400);
 let min=10,max=0,curves=0,kinds=new Set(),later=0,early=0;
 for(let i=0;i<d.length;i+=20){
   for(let j=0;j<20;j++)assert.ok(Number.isFinite(d[i+j]),c.id+' nonfinite');
   assert.ok(d[i+17]>=0&&d[i+17]<d[i+18]&&d[i+18]<S.DURATION);
   min=Math.min(min,d[i+18]);max=Math.max(max,d[i+18]);
   if(d[i+19]>.5)curves++;kinds.add(Math.round(d[i+15]));
   if(d[i+18]<2)early++;if(d[i+18]>3)later++;
 }
 assert.ok(d.length/20>20000);assert.ok(curves>1500);assert.ok(early>20&&later>20);
 console.log(c.id.padEnd(16),d.length/20,'3D points;',d.lines.length/40,'connected edges;',curves,'curve points;',kinds.size,'primitive classes;',min.toFixed(2)+'–'+max.toFixed(2)+'s');
}
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),r=fs.readFileSync(path.join(__dirname,'../renderer.js'),'utf8'),a=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
assert.ok(html.includes('sculpture.js')&&!html.includes('cinematic.js')&&!html.includes('formation-cache.js'));
assert.ok(r.includes('gl.drawArrays(gl.POINTS,0,count)')&&r.includes('aParticle')&&!r.includes('renderCinematic')&&!r.includes('CinematicPlates'));
assert.ok(a.includes('Particle')||a.includes('particle'));assert.ok(!a.includes('CinematicPlates'));
console.log('PASS: 3D geometry, UV curve samples, staggered timing, live scene and no raster-based renderer.');
