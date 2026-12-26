/* GPU renderer, screen-space text and staged botanical illumination. */
(()=>{
'use strict';
const {clamp,lerp,rng,TAU}=globalThis.BotanicalGeometry;
const vertexSource=`
precision mediump float;
attribute vec3 aPos; attribute vec3 aClosed; attribute vec3 aNormal; attribute vec3 aColor; attribute vec2 aUv; attribute vec2 aInfo;
uniform float uTime; uniform float uAspect; uniform float uYaw; uniform float uPitch; uniform float uFit;
varying vec3 vColor; varying vec3 vNormal; varying vec2 vUv; varying float vKind; varying float vLight; varying float vDepth; varying float vAge;
vec3 spin(vec3 p,float y,float x){float c=cos(y),s=sin(y);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);c=cos(x);s=sin(x);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
void main(){
 float age=uTime-aInfo.x;
 float bloom=smoothstep(0.,2.05,age);
 vec3 p=mix(aClosed,aPos,bloom);
 float strength=clamp((p.y+2.55)/4.7,0.0,1.0);
 p.x += .055*sin(uTime*.83+p.y*.58)*strength + .018*sin(uTime*1.38+p.y*1.2)*strength;
 p.z += .04*cos(uTime*.69+p.y*.58)*strength;
 vec3 view=spin(p,uYaw,uPitch);
 vec3 normal=normalize(spin(aNormal,uYaw,uPitch));
 float projection=6.9/(6.9-view.z);
 float scale=uFit*projection;
 gl_Position=vec4(view.x*scale/uAspect,(view.y+.16)*scale,(-view.z+0.1)/6.0,1.);
 vNormal=normal; vColor=aColor; vUv=aUv; vKind=aInfo.y; vLight=bloom; vDepth=view.z; vAge=age;
}`;
const fragmentSource=`
precision mediump float;
uniform sampler2D uGlyphTex; uniform float uGlyph; uniform float uTime; uniform float uPixel;
varying vec3 vColor; varying vec3 vNormal; varying vec2 vUv; varying float vKind; varying float vLight; varying float vDepth; varying float vAge;
void main(){
 if(vAge<.0||vLight<.008)discard;
 vec3 n=normalize(vNormal);
 if(n.z<0.)n=-n;
 vec3 key=normalize(vec3(-.68,.85,1.0)),fill=normalize(vec3(.76,-.2,.65));
 float diffuse=max(0.,dot(n,key)),bounce=max(0.,dot(n,fill));
 float rim=pow(1.-abs(n.z),3.);
 float sheen=pow(max(0.,dot(n,normalize(vec3(-.28,.45,1.0)))),30.);
 float edge=pow(abs(vUv.y-.5)*2.,9.);
 float tip=pow(clamp(vUv.x,0.,1.),11.);
 float vein=0.;
 float center=abs(vUv.y-.5);
 if(vKind<1.5){
  float line=sin(90.*(vUv.y-.5)+9.*sin(vUv.x*3.14159)+vUv.x*9.);
  float fine=pow(.5+.5*line,14.);
  float branch=pow(.5+.5*cos(66.*vUv.x-76.*center+10.*center*center),16.);
  vein=(fine*.45+branch*.23+exp(-center*92.)*.78)*(.25+.75*sin(clamp(vUv.x,0.,1.)*3.14159));
 }
 vec3 base=vColor;
 float ao=1.;
 if(vKind<.5) ao=.45+.55*pow(clamp(vUv.x,0.,1.),.47);
 if(vKind>2.5&&vKind<3.5){base*=.82+.18*sin(vUv.y*13.);ao=.72+.28*vUv.x;}
 vec3 color=base*(.24+1.05*diffuse+.36*bounce)*ao;
 color+=mix(base,vec3(1.,.87,.76),.68)*rim*(vKind<.5?.33:.21);
 color+=vec3(1.,.92,.82)*sheen*(vKind>3.5?.58:vKind>2.5?.07:.15);
 color+=mix(base,vec3(1.,.83,.78),.56)*vein*(vKind<.5?.37:.35);
 if(vKind<.5)color+=mix(base,vec3(1.,.88,.86),.47)*(edge*.15+tip*.31);
 // A luminous tracing wave precedes the material. Each surface is revealed at its own time.
 float painted=smoothstep(.43,1.96,vAge);
 float trace=exp(-pow((vUv.x-clamp(vAge*.72,0.,1.))/0.11,2.));
 float contour=max(max(edge,tip),rim);
 vec3 lightColor=mix(base,vec3(1.,.79,.62),.56);
 vec3 wire=lightColor*(.045+contour*1.60+trace*1.56+vein*.69);
 color=mix(wire,color,painted);
 color+=lightColor*trace*(1.-painted)*.25;
 color=pow(max(color,vec3(0.)),vec3(.76));
 // Stable screen-aligned ASCII cells, never stretched along the petal UVs.
 vec2 cell=gl_FragCoord.xy/(6.1*uPixel);
 float lum=dot(color,vec3(.299,.587,.114));
 float index=floor(clamp(lum*9.0,0.,7.99));
 vec2 tile=vec2(mod(index,8.),mod(floor(cell.x)+floor(cell.y),2.));
 float mark=texture2D(uGlyphTex,(tile+fract(cell))/vec2(8.,2.)).r;
 float ascii=mix(.50,1.38,smoothstep(.12,.69,mark));
 color*=mix(1.,ascii,uGlyph*(vKind<2.5?.73:.48));
 color*=smoothstep(0.,.15,vLight);
 gl_FragColor=vec4(color,1.);
}`;
const makeShader=(gl,type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
class BotanicalRenderer{
 constructor(canvas,atmosphere,fallback){
  this.canvas=canvas;this.atmosphere=atmosphere;this.overlay=atmosphere.getContext('2d');this.fallback=fallback;
  this.time=0;this.paused=false;this.turning=false;this.cache=new Map();this.jobs=new Map();this.jobId=0;this.snapshotUrl="";
  try{this.worker=new Worker("./geometry-worker.js?v=5");this.worker.onmessage=({data})=>{const job=this.jobs.get(data.id);if(!job)return;this.jobs.delete(data.id);if(data.error)job.reject(Error(data.error));else job.resolve(data.vertices)};this.worker.onerror=()=>{this.worker.terminate();this.worker=null;for(const [,job] of this.jobs)job.reject(Error("Worker unavailable"));this.jobs.clear()}}catch{this.worker=null}
  this.glyph=true;this.pointer=[0,0];this.view=[0,0];this.data=null;this.reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:false});
  if(this.gl){
   try{this.setup()}catch(error){console.warn('Switching to software rendering:',error.message);this.gl=null}
  }
  if(!this.gl){
   // WebGL may have reserved the original canvas. Replace it before obtaining
   // a Canvas 2D context, retaining its accessibility and styling attributes.
   const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);this.canvas=replacement;
   this.soft=replacement.getContext('2d');if(!this.soft){fallback.hidden=false;return}
  }
  const area=this.canvas.parentElement;
  area.addEventListener('pointermove',e=>{const r=area.getBoundingClientRect();this.pointer=[clamp((e.clientX-r.left)/r.width*2-1,-1,1),clamp((e.clientY-r.top)/r.height*2-1,-1,1)]});
  area.addEventListener('pointerleave',()=>this.pointer=[0,0]);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(area);
  document.addEventListener('visibilitychange',()=>{this.last=performance.now()});
  this.resize();this.last=performance.now();this.tick=this.tick.bind(this);requestAnimationFrame(this.tick);
 }
 setup(){
  const gl=this.gl,program=gl.createProgram();gl.attachShader(program,makeShader(gl,gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,makeShader(gl,gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));this.program=program;gl.useProgram(program);
  this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  const attrs=[['aPos',3],['aClosed',3],['aNormal',3],['aColor',3],['aUv',2],['aInfo',2]];let offset=0;
  for(const [name,count]of attrs){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,count,gl.FLOAT,false,64,offset*4);offset+=count}
  this.uniform={};for(const n of ['uTime','uAspect','uYaw','uPitch','uFit','uGlyph','uGlyphTex','uPixel'])this.uniform[n]=gl.getUniformLocation(program,n);
  const texture=document.createElement('canvas');texture.width=128;texture.height=32;const c=texture.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,128,32);c.fillStyle='#fff';c.font='bold 16px monospace';c.textAlign='center';c.textBaseline='middle';
  const rows=[' .:itxM#',' ·;rsoW@'];
  for(let row=0;row<2;row++)for(let col=0;col<8;col++)c.fillText(rows[row][col],col*16+8,row*16+8);
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(this.uniform.uGlyphTex,0);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 }
 resize(){
  const rect=this.canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.4);
  if(rect.width<1||rect.height<1)return;
  this.canvas.width=Math.round(rect.width*dpr);this.canvas.height=Math.round(rect.height*dpr);this.atmosphere.width=this.canvas.width;this.atmosphere.height=this.canvas.height;
  if(this.gl)this.gl.viewport(0,0,this.canvas.width,this.canvas.height);
  this.draw();
 }
 prepare(ch){
  if(this.cache.has(ch.name))return this.cache.get(ch.name);
  const compute=()=>new Promise(resolve=>setTimeout(()=>resolve(BotanicalGeometry.build(ch)),0));
  const work=this.worker?new Promise((resolve,reject)=>{const id=++this.jobId;this.jobs.set(id,{resolve,reject});this.worker.postMessage({id,chapter:ch})}).catch(compute):compute();
  this.cache.set(ch.name,work);
  work.catch(()=>this.cache.delete(ch.name));
  return work;
 }
 keep(chapters){const names=new Set(chapters.filter(Boolean).map(c=>c.name));for(const key of this.cache.keys())if(!names.has(key))this.cache.delete(key);for(const ch of chapters.filter(Boolean))this.prepare(ch).catch(console.warn)}
 load(ch,vertices){
  this.ch=ch;this.time=this.reduced?7:0;this.last=performance.now();this.particles=[];this.view=[0,0];const r=rng(ch.seed+61);
  for(let i=0;i<108;i++)this.particles.push({x:r(),y:r(),r:.35+r()*1.45,phase:r()*TAU,speed:.013+r()*.034,bright:r(),drift:.006+r()*.025});
  if(this.gl||this.soft){
   this.data=vertices;this.count=this.data.length/16;
   if(this.gl){this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.buffer);this.gl.bufferData(this.gl.ARRAY_BUFFER,this.data,this.gl.STATIC_DRAW)}
   else {this.samples=[];const stride=Math.max(3,Math.ceil(this.count/10000/3)*3);for(let i=0;i<this.count;i+=stride)this.samples.push(i*16)}
   this.draw();
  }
  this.snapshotUrl="";this.lastCapture=0;
 }
 replay(){this.time=this.reduced?7:0;this.last=performance.now();this.draw()}
 setPause(p){this.paused=p;this.last=performance.now()}
 setGlyph(p){this.glyph=p;if(!this.turning)this.draw()}
 setTurning(p){this.turning=p;this.last=performance.now();this.canvas.dataset.rendering=p?"frozen":"live"}
 tick(now){
  const dt=Math.min(Math.max((now-this.last)/1000,0),.10);this.last=now;
  if(!this.turning&&!this.paused&&!this.reduced&&!document.hidden){this.time+=dt;if(now-(this.softLast||0)>(this.soft?65:29)){this.softLast=now;this.draw()}}
  requestAnimationFrame(this.tick);
 }
 draw(){
  if(!this.data||!this.ch||this.turning)return;
  if(this.soft){this.drawSoft();this.drawAir();return}
  if(!this.gl)return;
  const gl=this.gl,w=this.canvas.width,h=this.canvas.height,aspect=w/h;
  if(w<1||h<1)return;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
  this.view[0]=lerp(this.view[0],this.pointer[0],.045);this.view[1]=lerp(this.view[1],this.pointer[1],.045);
  const yaw=this.reduced?0:.11*Math.sin(this.time*.43)+this.view[0]*.19,pitch=this.reduced?0:.025*Math.sin(this.time*.34)-this.view[1]*.11;
  gl.uniform1f(this.uniform.uTime,this.time);gl.uniform1f(this.uniform.uAspect,aspect);gl.uniform1f(this.uniform.uFit,Math.min(.346,aspect*.46));
  gl.uniform1f(this.uniform.uYaw,yaw);gl.uniform1f(this.uniform.uPitch,pitch);gl.uniform1f(this.uniform.uGlyph,this.glyph?1:0);gl.uniform1f(this.uniform.uPixel,this.canvas.width/Math.max(1,this.canvas.clientWidth));
  gl.drawArrays(gl.TRIANGLES,0,this.count);
  this.drawAir();
 }
 drawSoft(){
  const c=this.soft,w=this.canvas.width,h=this.canvas.height,t=this.time,d=this.data,aspect=w/h,fit=Math.min(.346,aspect*.46);
  if(w<1||h<1)return;
  this.view[0]=lerp(this.view[0],this.pointer[0],.08);this.view[1]=lerp(this.view[1],this.pointer[1],.08);
  const yaw=this.reduced?0:.11*Math.sin(t*.43)+this.view[0]*.19,pitch=this.reduced?0:.025*Math.sin(t*.34)-this.view[1]*.11;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const items=[];
  for(const i of this.samples){
   let g=clamp((t-d[i+14])/1.38);g=g*g*(3-2*g);
   let x=lerp(d[i+3],d[i],g),y=lerp(d[i+4],d[i+1],g),z=lerp(d[i+5],d[i+2],g);
   const sway=clamp((y+2.55)/4.7);x+=.055*Math.sin(t*.83+y*.58)*sway;z+=.04*Math.cos(t*.69+y*.58)*sway;
   const X=cy*x+sy*z,Z0=-sy*x+cy*z,Y=cp*y-sp*Z0,Z=sp*y+cp*Z0,projection=6.9/(6.9-Z);
   const sx=w*.5+X*fit*projection/aspect*w*.5, yy=h*.5-(Y+.16)*fit*projection*h*.5;
   if(sx<0||sx>w||yy<0||yy>h)continue;
   const light=.64+.64*Math.abs(d[i+6]*-.36+d[i+7]*.59+d[i+8]*.71);
   items.push([sx,yy,Z,light,i]);
  }
  items.sort((a,b)=>a[2]-b[2]);
  c.clearRect(0,0,w,h);const size=Math.max(1.3,h/300),characters='·*+o:abcdefghijklmnopqrstuvwxyz';
  c.textAlign='center';c.textBaseline='middle';c.font=(Math.max(3.5,h/145))+'px monospace';
  for(const [x,y,z,l,i] of items){
   c.fillStyle='rgb('+Math.round(clamp(Math.pow(d[i+9]*l,.73))*255)+','+Math.round(clamp(Math.pow(d[i+10]*l,.73))*255)+','+Math.round(clamp(Math.pow(d[i+11]*l,.73))*255)+')';
   if(this.glyph&&d[i+15]<1.5)c.fillText(characters[(i/16|0)%characters.length],x,y);
   else c.fillRect(x-size*.5,y-size*.5,size*(1+.16*z),size*(1+.16*z));
  }
 }
 drawAir(){
  const c=this.overlay,w=this.atmosphere.width,h=this.atmosphere.height,t=this.time;
  c.clearRect(0,0,w,h);
  const hex=this.ch.accent;
  const bloom=Math.min(1,t/2.8),formation=Math.max(0,1-t/5.5);
  c.globalCompositeOperation='screen';
  // Flowing filaments rise from the stems in the formation stage, then dissipate.
  for(let k=0;k<7;k++){
   const power=.34*formation+.038,turn=k*0.88+t*.69;
   c.globalAlpha=power;c.strokeStyle=hex;c.lineWidth=(k%3===0?1.9:.9);c.shadowColor=hex;c.shadowBlur=5*formation;
   c.beginPath();
   for(let j=0;j<=45;j++){
    const u=j/45,a=turn+u*8.4,amp=(.07+.33*u)*w;
    const x=w*.5+Math.sin(a)*amp*Math.sin(Math.PI*u*.88),y=h*(.86-u*.72)+Math.cos(a)*h*.045;
    if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
   }
   c.stroke();
  }
  c.shadowBlur=0;
  for(const p of this.particles){
   const travel=((p.y-t*p.speed*.48)%1+1)%1,swirl=Math.sin(t*.45+p.phase+travel*5.);
   const x=((p.x+swirl*p.drift*(1+formation*3)+1)%1)*w;
   const y=travel*h,alpha=(.14+.48*p.bright)*(.25+.75*Math.sin(t*.76+p.phase)**2)*Math.min(1,.25+t*.7);
   c.globalAlpha=alpha;c.fillStyle=hex;
   const rad=p.r*Math.min(1.3,w/500);
   c.fillRect(x,y,rad,rad);
   if(p.bright>.89){c.globalAlpha=alpha*.66;c.fillRect(x-rad*2,y+rad/2,rad*5,1);c.fillRect(x+rad/2,y-rad*2,1,rad*5)}
  }
  // Airborne fragments, softly lit as they turn edge-on.
  for(let i=0;i<12;i++){
   const p=this.particles[i],v=((p.y+t*(.019+p.speed*.3))%1+1)%1,x=(p.x+.07*Math.sin(t*.64+p.phase+v*5))*w,y=v*h;
   const rotation=t*.55+p.phase,sz=(2+p.r*4)*Math.min(1,w/420);
   c.save();c.translate(x,y);c.rotate(rotation);c.scale(.35+.65*Math.abs(Math.sin(rotation)),1);
   c.globalAlpha=(.16+.33*p.bright)*bloom;c.fillStyle=hex;c.beginPath();c.moveTo(0,-sz);c.bezierCurveTo(sz,-sz*.4,sz,sz*.5,0,sz);c.bezierCurveTo(-sz,sz*.1,-sz,-sz*.6,0,-sz);c.fill();c.restore();
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
  if(this.ch.type==='lotus'){
   for(let i=0;i<3;i++){const p=((t*.13+i/3)%1),radius=25+p*w*.48;c.globalAlpha=(1-p)*.14;c.strokeStyle=hex;c.lineWidth=1;c.beginPath();c.ellipse(w*.5,h*.85,radius,radius*.15,0,0,TAU);c.stroke()}c.globalAlpha=1;
  }
 }
 snapshot(){const frame=document.createElement('canvas');frame.width=this.canvas.width;frame.height=this.canvas.height;try{const c=frame.getContext('2d');c.drawImage(this.canvas,0,0);c.drawImage(this.atmosphere,0,0);return frame}catch{return null}}
}
window.BotanicalRenderer=BotanicalRenderer;
})();
