const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const chapters=vm.runInNewContext(read('chapters.js')+'\nCHAPTERS;');
const window={};vm.runInNewContext(read('cinematic.js'),{window,Map,Math});
const plates=window.CinematicPlates;
assert.deepEqual([...plates.ids],Array.from(chapters,c=>c.id));
for(const c of chapters){
  const buf=fs.readFileSync(path.join(root,plates.url(c.id)));
  assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');
  assert.ok(buf.length>10000);
}
for(const img of [{naturalWidth:764,naturalHeight:508},{naturalWidth:508,naturalHeight:508}]){
 for(const [w,h] of [[550,650],[350,440],[800,450]]){
  const [fx,fy]=plates.fit(w,h,img);
  assert.ok(Math.abs(w*fx/(h*fy)-img.naturalWidth/img.naturalHeight)<1e-9,'Photo stretched');
 }
}
for(const [id,mode] of [['rose',0],['moonflower',0],['moonflower',1],['moonflower',2]])assert.ok(fs.existsSync(path.join(root,plates.url(plates.variantKey(id,mode)))));
const html=read('index.html'),app=read('app.js'),renderer=read('renderer.js');
assert.ok(html.includes('data-mode="4"'));assert.ok(html.indexOf('cinematic.js')<html.indexOf('renderer.js'));
assert.ok(app.includes('let mode = 4'));assert.ok(renderer.includes('this.mode!==3&&this.renderCinematic()'));
assert.ok(renderer.includes('this.mode!==3){if(!this.renderCinematic()'));
assert.ok(renderer.includes('CinematicPlates.prepare(ch.id)'));assert.ok(read('pageflip.js').includes('CinematicPlates.paint'));
console.log('PASS: ten real reference assets, correct aspect ratios, cinematic default, preload and snapshot integration.');
