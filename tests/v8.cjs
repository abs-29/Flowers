const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');const F=require(path.join(root,'formation.js'));
const ids=['rose','spider-lily','koi','moonflower','jellyfish','phoenix','sakura','lavender','butterfly','lotus-koi','rose-velvet','moonflower-ascii','moonflower-lace','moonflower-velvet'];
for(const id of ids){
 const f=path.join(root,'assets/art',id+'.webp');
 const [width,height]=execFileSync('identify',['-format','%w %h',f],{encoding:'utf8'}).split(' ').map(Number);
 const raw=execFileSync('magick',[f,'-depth','8','RGBA:-'],{maxBuffer:5*1024*1024});
 const result=F.build(id,width,height,new Uint8ClampedArray(raw));
 assert.equal(result.mask.length,width*height*4);
 assert.equal(result.data.length,result.count*F.STRIDE);
 assert.equal(result.pixelCount,width*height);
 assert.ok(result.count>8000,id+' sparse');
 const groups=Object.entries(result.buckets).filter(([k,v])=>+k>0&&v.points>80);
 assert.ok(groups.length>=3,id+' lacks individual regions');
 assert.ok(result.maxLand<F.DURATION-.10);
 assert.ok(result.minLand>0.8);
 assert.ok(result.buckets[0].min>6.1,'Background appears too early');
 assert.ok(groups.some(([,v])=>v.min<2.5),'Missing earliest object phase');
 const arrived=[0,2.5,4.5,6.5,8.4].map(t=>{let n=0;for(let k=0;k<result.mask.length;k+=4){const tt=(result.mask[k]*256+result.mask[k+1])/65535*F.DURATION;if(tt<=t)n++;}return n;});
 assert.equal(arrived[0],0);assert.equal(arrived[4],result.pixelCount);assert.ok(arrived[1]>0&&arrived[2]>arrived[1]&&arrived[3]>arrived[2]&&arrived[3]<arrived[4],'No progressive formation');
 for(let k=0;k<result.data.length;k+=F.STRIDE){
  const d=result.data;assert.ok(d[k]>=0&&d[k]<=1&&d[k+1]>=0&&d[k+1]<=1);
  assert.ok(d[k+2]<d[k+3]&&d[k+3]<F.DURATION);
  const x=Math.min(width-1,Math.floor(d[k]*width)),y=Math.min(height-1,Math.floor(d[k+1]*height)),o=(y*width+x)*4;
  const t=(result.mask[o]*256+result.mask[o+1])/65535*F.DURATION;
  assert.ok(Math.abs(d[k+3]-t)<.001,'mismatched landing time');
  assert.ok(Math.abs(d[k+8]-raw[o]/255)<1e-6&&Math.abs(d[k+9]-raw[o+1]/255)<1e-6&&Math.abs(d[k+10]-raw[o+2]/255)<1e-6,'not source RGB');
 }
 console.log(id.padEnd(19),result.pixelCount+' pixels',result.count+' moving points',groups.length+' object groups',result.minLand.toFixed(2)+'–'+result.maxLand.toFixed(2)+'s');
}
assert.ok(F.classify('moonflower',.23,.17,170,175,180)[0]===1,'Moon independent');
assert.ok(F.classify('moonflower',.65,.45,190,190,205)[0]>=4,'Main petal independent');
assert.ok(F.classify('butterfly',.22,.22,10,120,200)[0]!==F.classify('butterfly',.79,.58,10,120,200)[0],'Wing separation');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),cin=fs.readFileSync(path.join(root,'cinematic.js'),'utf8'),app=fs.readFileSync(path.join(root,'app.js'),'utf8');
assert.ok(html.indexOf('formation.js')<html.indexOf('cinematic.js'));
assert.ok(cin.includes('gl.drawArrays(gl.POINTS,0,entry.count)'));
assert.ok(cin.includes('visible*arrived')&&cin.includes('uTime>land+.16'));
assert.ok(app.includes('BLOOM_SPAN = FormationData.DURATION'));
console.log('PASS: actual source colors, individual pixel landing schedules, distinct mapped object regions and WebGL particle draw.');
