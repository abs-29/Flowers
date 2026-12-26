/* A tiny original procedural botanical engine. No model, image, external
   library or third-party source file is required. */
(() => {
'use strict';
const TAU = Math.PI*2, PI=Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s), mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const bez=(a,b,c,d,t)=>{const s=1-t;return a.map((x,i)=>s*s*s*x+3*s*s*t*b[i]+3*s*t*t*c[i]+t*t*t*d[i])};
const rotate=(p,rx,ry)=>{
 const x=p[0],y=p[1]*Math.cos(rx)-p[2]*Math.sin(rx),z=p[1]*Math.sin(rx)+p[2]*Math.cos(rx);
 return [x*Math.cos(ry)+z*Math.sin(ry),y,-x*Math.sin(ry)+z*Math.cos(ry)];
};
const golden=PI*(3-Math.sqrt(5));
const blade=[[.035,.11,.095],[.13,.32,.22],[.49,.67,.37]];
class Mesh{
 constructor(){this.vertices=[]}
 patch(nu,nv,form,color,closed,delay,kind,tex=[2.1,1.45]){
  const grid=[];
  for(let i=0;i<=nu;i++){
   const row=[];
   for(let j=0;j<=nv;j++){
    const u=i/nu,v=j/nv;
    row.push({p:form(u,v),c:color(u,v),q:closed(u,v),uv:[u*tex[0],v*tex[1]]});
   }
   grid.push(row);
  }
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
   const a=grid[Math.min(i+1,nu)][j].p,b=grid[Math.max(i-1,0)][j].p,c=grid[i][Math.min(j+1,nv)].p,d=grid[i][Math.max(j-1,0)].p;
   grid[i][j].n=norm(cross(sub(a,b),sub(c,d)));
  }
  const put=({p,q,n,c,uv})=>{this.vertices.push(...p,...q,...n,...c,...uv,delay,kind)};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const a=grid[i][j],b=grid[i+1][j],c=grid[i][j+1],d=grid[i+1][j+1];
   put(a);put(b);put(c);put(b);put(d);put(c);
  }
 }
 array(){return new Float32Array(this.vertices)}
}
function stem(mesh,base,tip,bend,delay=0,r=.033){
 const c1=[base[0]+bend,base[1]+(tip[1]-base[1])*.34,base[2]+.11];
 const c2=[tip[0]-bend*.52,tip[1]-.42,tip[2]-.19];
 const center=t=>bez(base,c1,c2,tip,t);
 const form=(t,v)=>{
  const p=center(t),dir=norm(sub(center(clamp(t+.015)),center(clamp(t-.015))));
  const side=norm(cross(dir,[0,0,1])),up=norm(cross(dir,side));
  const radius=r*(1-.46*t);return add(p,add(mul(side,Math.cos(v*TAU)*radius),mul(up,Math.sin(v*TAU)*radius)));
 };
 mesh.patch(25,7,form,(u,v)=>mix(blade[0],blade[1],.32+.53*Math.sin(v*TAU+.8)**2),()=>base,delay,1,[2.7,.55]);
 return center;
}
function leaf(mesh,start,angle,length,width,bend,delay,depth=.05){
 const heading=[Math.cos(angle),Math.sin(angle),depth],side=norm([-heading[1],heading[0],.1]);
 const form=(u,v)=>{
  const s=(v-.5)*2,env=Math.pow(Math.sin(PI*u),.86);
  return add(start,add(mul(heading,length*u),add(mul(side,width*env*s),[0,bend*Math.sin(u*PI),.15*Math.sin(PI*u)*(1-s*s)-.085*s*s])));
 };
 const tint=(u,v)=>{
  const vein=Math.exp(-Math.abs(v-.5)*20)+.13*Math.cos(36*u+Math.abs(v-.5)*11);
  return mix(blade[0],blade[2],clamp(.30+.42*Math.sin(PI*u)+vein*.25));
 };
 mesh.patch(17,8,form,tint,()=>start,delay,1,[1.5,1]);
}
function petal(mesh,base,s,rx,ry,opt,pal,delay,seed){
 const rand=rng(seed),phase=rand()*TAU,offset=opt.angle,radial=opt.radial??.03,len=opt.len,width=opt.width,cup=opt.cup??.16,height=opt.height??0,ruffle=opt.ruffle??.025,shape=opt.shape??'round',twist=opt.twist??0;
 const local=(u,v,op)=>{
  const k=(v-.5)*2,env=Math.pow(Math.sin(PI*u*(shape==='round'?.88:1)),shape==='narrow'?.8:.58);
  const taper=shape==='point'?1-.33*u:shape==='narrow'?1-.22*u:1;
  let r=radial+len*(u*(.23+.77*op));
  let y=width*env*k*taper*(.30+.70*op);
  if(shape==='round')r-=len*.16*k*k*Math.pow(u,3)*op;
  if(shape==='sakura')r-=len*.135*Math.exp(-k*k*28)*Math.pow(u,9)*op;
  if(shape==='orchid')r+=len*.07*Math.cos(k*PI)*Math.sin(PI*u);
  r+=len*ruffle*Math.sin(6.3*k+phase+u*7)*Math.pow(u,2.8)*op;
  const z=height+len*((1-op)*(.48+.58*u)*u+op*(cup*u*u+.13*Math.sin(u*PI)+.16*k*k*env))+.025*k*Math.sin(PI*u+phase);
  const angle=offset+twist*u+0.015*Math.sin(u*PI+phase);
  return [r*Math.cos(angle)-y*Math.sin(angle),r*Math.sin(angle)+y*Math.cos(angle),z];
 };
 const place=(u,v,op)=>add(base,mul(rotate(local(u,v,op),rx,ry),s));
 const tone=(u,v)=>{
  const edge=Math.pow(Math.abs(v-.5)*2,5);
  const stripes=.05*Math.sin((v-.5)*40+u*4+phase)*Math.sin(PI*u);
  let t=clamp(.22+u*.60+edge*.11+stripes+(randBias(seed)-.5)*.18);
  if(shape==='lily')t=clamp(t+.2*Math.exp(-(((v-.5)*7)**2))-.13*Math.cos(u*20+v*25)**8);
  if(shape==='orchid')t=clamp(.33+u*.45+edge*.17+.06*Math.cos(v*43+u*7));
  return t<.54?mix(pal[0],pal[1],t/.54):mix(pal[1],pal[2],(t-.54)/.46);
 };
 const res=opt.res??[17,10];
 mesh.patch(res[0],res[1],(u,v)=>place(u,v,1),tone,(u,v)=>place(u,v,0),delay,0,opt.tex??[2.2,1.3]);
}
function randBias(seed){return rng(seed+93)()}
function sphere(mesh,pos,scale,pal,delay,closed=pos,kind=2,res=[6,5]){
 const f=(u,v)=>{const a=u*PI,b=v*TAU;return add(pos,[scale[0]*Math.sin(a)*Math.cos(b),scale[1]*Math.cos(a),scale[2]*Math.sin(a)*Math.sin(b)])};
 mesh.patch(res[0],res[1],f,(u,v)=>mix(pal[0],pal[1],.30+.60*Math.sin(u*PI)**2),()=>closed,delay,kind,[.3,.3]);
}
function flower(mesh,ch,head,index){
 const [x,y,z,s,rx0,ry]=head,p=[x,y,z],rx=rx0+(ch.type==='tulip'?-1.02:ch.type==='lotus'?-.39:0);
 const pal=ch.palette,delay=.65+index*.14;
 const rr=rng(ch.seed+index*125),phase=rr()*TAU;
 const addPet=(opts,i,lag=0)=>petal(mesh,p,s,rx,ry,opts,pal,delay+lag,ch.seed+index*231+i*911);
 const ring=(n,params,lag=0,turn=0)=>{for(let i=0;i<n;i++)addPet({...params,angle:phase+i*TAU/n+turn+(rr()-.5)*.09,len:params.len*(.94+rr()*.12),width:params.width*(.91+rr()*.16)},i+Math.round(params.len*399)+n*7,lag+i/n*.12)};
 const local=q=>add(p,mul(rotate(q,rx,ry),s));
 const disk=(radius,count,colors,depth=.10)=>{
  for(let i=0;i<count;i++){const a=i*golden,r=radius*Math.sqrt((i+.5)/count),center=local([r*Math.cos(a),r*Math.sin(a),depth+.065*(1-r/radius)]),size=(.016+.010*rr())*s*(ch.type==='sunflower'?1.16:.90);sphere(mesh,center,[size,size,size*.87],colors,delay+.28+i/count*.45,p,2,[4,4]);}
 };
 const stamens=(n,r,h,shade)=>{
  for(let i=0;i<n;i++){const angle=i*TAU/n+phase,from=local([.03*Math.cos(angle),.03*Math.sin(angle),.075]),to=local([r*Math.cos(angle),r*Math.sin(angle),h*(.86+rr()*.24)]);
   const curve=stem(mesh,from,to,.012,delay+.34,.009*s);
   sphere(mesh,to,[.032*s,.045*s,.024*s],shade,delay+.75,from,2,[5,5]);
  }
 };
 switch(ch.type){
 case 'rose':
  ring(8,{radial:.018,len:1.02,width:.42,cup:.11,height:-.11,ruffle:.055},0);
  ring(8,{radial:.025,len:.79,width:.37,cup:.29,height:-.03,ruffle:.045},.16,.32);
  ring(6,{radial:.015,len:.58,width:.32,cup:.48,height:.09,ruffle:.06},.30,.53);
  ring(5,{radial:.018,len:.40,width:.25,cup:.68,height:.18,ruffle:.045,twist:.48},.43,1.01);
  ring(4,{radial:.0,len:.22,width:.17,cup:.88,height:.23,twist:.62},.55,1.3);
  break;
 case 'peony':
  ring(10,{len:1,width:.34,radial:.035,cup:.08,height:-.13,ruffle:.12},0);
  ring(11,{len:.82,width:.32,cup:.29,height:-.04,ruffle:.13},.12,.37);
  ring(9,{len:.63,width:.30,cup:.51,height:.04,ruffle:.16,twist:.12},.25,.14);
  ring(7,{len:.48,width:.26,cup:.62,height:.13,ruffle:.15,twist:.17},.37,.52);
  ring(6,{len:.33,width:.23,cup:.82,height:.21,ruffle:.16,twist:.34},.49,.72);
  break;
 case 'lily':
  ring(3,{len:1.06,width:.23,cup:-.14,height:0,ruffle:.06,shape:'lily',twist:.06},.04);
  ring(3,{len:1.17,width:.34,cup:-.02,height:.015,ruffle:.055,shape:'lily',twist:-.08},.10,PI/3);
  stamens(6,.27,.48,[[.35,.07,.02],[1,.74,.22]]);
  sphere(mesh,local([0,0,.43]),[.033*s,.033*s,.05*s],[[.35,.48,.07],[.88,.96,.62]],delay+.6,p);
  break;
 case 'sunflower':
  ring(27,{len:.68,radial:.31,width:.104,cup:-.07,height:-.09,shape:'narrow',ruffle:.015,res:[12,5]},.04);
  ring(24,{len:.55,radial:.29,width:.117,cup:.06,height:-.06,shape:'point',res:[11,5]},.17,.086);
  sphere(mesh,local([0,0,-.005]),[.35*s,.35*s,.15*s],[[.083,.035,.012],[.34,.19,.032]],delay+.07,p,2,[14,14]);
  disk(.34,188,[[.12,.052,.014],[.73,.44,.078]],.105);break;
 case 'daisy':
  ring(25,{len:.76,radial:.21,width:.085,cup:-.08,height:-.015,shape:'narrow',ruffle:.014,res:[12,6]},0);
  ring(19,{len:.57,radial:.18,width:.083,cup:.1,height:-.005,shape:'narrow',res:[11,5]},.13,.074);
  sphere(mesh,local([0,0,.025]),[.25*s,.25*s,.11*s],[[.34,.09,.018],[.95,.62,.055]],delay,p,2,[12,12]);
  disk(.245,112,[[.62,.19,.018],[1,.82,.19]],.103);break;
 case 'sakura':
  ring(5,{len:1,width:.44,cup:.07,height:0,ruffle:.035,shape:'sakura'},.12);
  disk(.16,30,[[.67,.12,.30],[1,.99,.64]],.14);
  stamens(8,.22,.14,[[.50,.07,.17],[1,.9,.57]]);break;
 case 'tulip':
  ring(3,{len:.69,width:.42,radial:.045,cup:1.22,height:-.02,ruffle:.025,shape:'round'},.04);
  ring(3,{len:.56,width:.40,radial:.025,cup:1.58,height:.085,ruffle:.035,shape:'round'},.20,PI/3);
  stamens(5,.095,.48,[[.34,.13,.05],[1,.79,.25]]);break;
 case 'orchid':
  // Broad lateral petals, three narrower sepals, then the distinctive lip.
  [PI*.5,PI*1.18,PI*1.82].forEach((a,i)=>addPet({angle:a,len:1.01,width:.22,cup:.10,height:-.08,ruffle:.03,shape:'point'},i,0));
  [PI*.07,PI*.93].forEach((a,i)=>addPet({angle:a,len:.91,width:.51,cup:.16,height:.03,ruffle:.085,shape:'orchid'},i+5,.15));
  addPet({angle:PI*1.5,len:.52,width:.31,cup:.41,height:.16,ruffle:.15,shape:'orchid'},11,.40);
  sphere(mesh,local([0,-.02,.25]),[.145*s,.12*s,.13*s],[[.72,.17,.36],[1,.93,.51]],delay+.5,p,2,[10,10]);break;
 case 'lotus':
  ring(10,{len:1.0,radial:.06,width:.23,cup:.06,height:-.12,shape:'point',ruffle:.025},0);
  ring(9,{len:.77,radial:.05,width:.25,cup:.39,height:.0,shape:'point'},.17,.38);
  ring(7,{len:.54,radial:.035,width:.20,cup:.69,height:.09,shape:'point'},.34,.63);
  sphere(mesh,local([0,0,.24]),[.19*s,.19*s,.115*s],[[.30,.42,.06],[.92,.84,.27]],delay+.45,p,2,[11,11]);disk(.14,28,[[.39,.24,.07],[1,.96,.38]],.34);break;
 }
}
function lavender(mesh,ch){
 const random=rng(ch.seed);
 for(let k=0;k<9;k++){
  const x=(k-4)*.32+(.5-random())*.14,y=1.22+.76*Math.sin((k+1)/10*PI)+random()*.23,z=(random()-.5)*.55;
  const base=[(k-4)*.065,-2.45,-.06],tip=[x,y,z];
  const line=stem(mesh,base,tip,(-.16+.32*random()),k*.055,.027);
  leaf(mesh,line(.31),k%2?2.55:.61,.52,.07,.08,.22+k*.045);
  leaf(mesh,line(.47),k%2?.72:2.25,.40,.052,.07,.3+k*.045);
  for(let i=0;i<13;i++){
   const u=.64+i*.0275,center=line(u),radius=(.13-.064*(i/13))*(.83+random()*.32);
   for(let j=0;j<5;j++){
    const a=j*TAU/5+i*1.12+k*.82;
    const p=add(center,[Math.cos(a)*radius,.055*Math.sin(a*.7),Math.sin(a)*radius]);
    const colors=[mix(ch.palette[0],ch.palette[1],random()*.4),mix(ch.palette[1],ch.palette[2],.42+random()*.58)];
    sphere(mesh,p,[.08,.108,.076],colors,.54+k*.07+i*.035,center,2,[5,5]);
   }
  }
 }
}
function build(ch){
 const mesh=new Mesh(),r=rng(ch.seed);
 if(ch.type==='lavender'){lavender(mesh,ch);return mesh.array()}
 ch.heads.forEach((head,i)=>{
  const [x,y,z,s]=head;
  const base=[(i-(ch.heads.length-1)/2)*.14,-2.56,(i%2)*.13-.07],tip=[x,y-.05,z-.032];
  const path=stem(mesh,base,tip,(i%2?-1:1)*(.20+.30*r()),i*.04,ch.type==='sakura'?.038:.033);
  const count=ch.type==='sakura'?1:ch.type==='tulip'?2:3;
  for(let j=0;j<count;j++){
   const t=.25+.15*j+(r()-.5)*.055,start=path(t),left=(i+j)%2===0;
   leaf(mesh,start,left?2.60-r()*.5:.52+r()*.34,.60+r()*.45,(ch.type==='tulip'?.19:.135)+r()*.06,.06+.06*r(),.28+.06*i+j*.07,.10*(left?-1:1));
  }
  flower(mesh,ch,head,i);
 });
 if(ch.type==='lotus'){
  // Low floating leaves rather than tall bouquet wrapping.
  leaf(mesh,[-.16,-1.8,.05],2.95,1.72,.46,.19,.3,.06);
  leaf(mesh,[.16,-1.75,-.06],.18,1.48,.43,.15,.45,.06);
 }
 return mesh.array();
}
const vertexSource=`
precision mediump float;
attribute vec3 aPos; attribute vec3 aClosed; attribute vec3 aNormal; attribute vec3 aColor; attribute vec2 aUv; attribute vec2 aInfo;
uniform float uTime; uniform float uAspect; uniform float uYaw; uniform float uPitch; uniform float uFit;
varying vec3 vColor; varying vec3 vNormal; varying vec2 vUv; varying float vKind; varying float vLight; varying float vDepth;
vec3 spin(vec3 p,float y,float x){float c=cos(y),s=sin(y);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);c=cos(x);s=sin(x);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
void main(){
 float bloom=smoothstep(aInfo.x,aInfo.x+1.38,uTime);
 vec3 p=mix(aClosed,aPos,bloom);
 float strength=clamp((p.y+2.55)/4.7,0.0,1.0);
 p.x += .055*sin(uTime*.83+p.y*.58)*strength + .018*sin(uTime*1.38+p.y*1.2)*strength;
 p.z += .04*cos(uTime*.69+p.y*.58)*strength;
 vec3 view=spin(p,uYaw,uPitch);
 vec3 normal=normalize(spin(aNormal,uYaw,uPitch));
 float projection=6.9/(6.9-view.z);
 float scale=uFit*projection;
 gl_Position=vec4(view.x*scale/uAspect,(view.y+.16)*scale,(-view.z+0.1)/6.0,1.);
 vNormal=normal; vColor=aColor; vUv=aUv; vKind=aInfo.y; vLight=bloom; vDepth=view.z;
}`;
const fragmentSource=`
precision mediump float;
uniform sampler2D uGlyphTex; uniform float uGlyph; uniform float uTime;
varying vec3 vColor; varying vec3 vNormal; varying vec2 vUv; varying float vKind; varying float vLight; varying float vDepth;
void main(){
 vec3 n=normalize(vNormal);
 vec3 light=normalize(vec3(-.45,.75,1.0));
 float diffuse=abs(dot(n,light));
 float rim=pow(1.-abs(n.z),2.8);
 float shine=pow(max(0.,abs(dot(n,normalize(vec3(-.35,.5,1.0))))),12.);
 float pulse=.96+.04*sin(uTime*1.35+vUv.x*1.8);
 vec3 color=vColor*(.58+.71*diffuse)+vec3(.18,.14,.115)*shine;
 color+=mix(vColor,vec3(1.,.91,.83),.68)*rim*.45;
 if(vKind<.5){float vein=pow(.5+.5*sin(vUv.y*39.+vUv.x*3.),13.);color+=vColor*vein*.13;}
 float mark=texture2D(uGlyphTex,fract(vUv)).r;
 float ascii=mix(.45,1.42,smoothstep(.09,.73,mark));
 float textmix=uGlyph*(vKind<.5?1.:vKind<1.5?.82:.37);
 color*=mix(1.,ascii,textmix)*pulse;
 color+=vColor*.08*rim;
 if(vLight<.015) discard;
 color=pow(max(color,vec3(0.)),vec3(.73))*smoothstep(0.,.27,vLight);
 gl_FragColor=vec4(color,1.);
}`;
const makeShader=(gl,type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
class BotanicalRenderer{
 constructor(canvas,atmosphere,fallback){
  this.canvas=canvas;this.atmosphere=atmosphere;this.overlay=atmosphere.getContext('2d');this.fallback=fallback;
  this.time=0;this.paused=false;this.glyph=true;this.pointer=[0,0];this.view=[0,0];this.data=null;this.reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  this.uniform={};for(const n of ['uTime','uAspect','uYaw','uPitch','uFit','uGlyph','uGlyphTex'])this.uniform[n]=gl.getUniformLocation(program,n);
  const texture=document.createElement('canvas');texture.width=texture.height=128;const c=texture.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,128,128);c.fillStyle='#fff';c.font='bold 14px monospace';c.textAlign='center';c.textBaseline='middle';
  const code='petal.01 / grow(x) ∙ * light+flora() / bloom · 0101'.replace(/ /g,'·');
  for(let row=0;row<8;row++)for(let col=0;col<8;col++)c.fillText(code[(row*8+col)%code.length],col*16+8,row*16+8);
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(this.uniform.uGlyphTex,0);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 }
 resize(){
  const rect=this.canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.75);
  if(rect.width<1||rect.height<1)return;
  this.canvas.width=Math.round(rect.width*dpr);this.canvas.height=Math.round(rect.height*dpr);this.atmosphere.width=this.canvas.width;this.atmosphere.height=this.canvas.height;
  if(this.gl)this.gl.viewport(0,0,this.canvas.width,this.canvas.height);
  this.draw();
 }
 load(ch){
  this.ch=ch;this.time=this.reduced?5.5:0;this.last=performance.now();this.particles=[];this.view=[0,0];const r=rng(ch.seed+61);
  for(let i=0;i<85;i++)this.particles.push({x:r(),y:r(),r:.35+r()*1.45,phase:r()*TAU,speed:.013+r()*.034,bright:r(),drift:.006+r()*.025});
  if(this.gl||this.soft){
   this.data=build(ch);this.count=this.data.length/16;
   if(this.gl){this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.buffer);this.gl.bufferData(this.gl.ARRAY_BUFFER,this.data,this.gl.STATIC_DRAW)}
   else {this.samples=[];const stride=Math.max(3,Math.ceil(this.count/10000/3)*3);for(let i=0;i<this.count;i+=stride)this.samples.push(i*16)}
   this.draw();
  }
 }
 replay(){this.time=this.reduced?5.5:0;this.last=performance.now();this.draw()}
 setPause(p){this.paused=p;this.last=performance.now()}
 setGlyph(p){this.glyph=p;this.draw()}
 tick(now){
  const dt=Math.min(Math.max((now-this.last)/1000,0),.045);this.last=now;
  if(!this.paused&&!this.reduced&&!document.hidden){this.time+=dt;if(!this.soft||now-(this.softLast||0)>65){this.softLast=now;this.draw()}}
  requestAnimationFrame(this.tick);
 }
 draw(){
  if(!this.data||!this.ch)return;
  if(this.soft){this.drawSoft();this.drawAir();return}
  if(!this.gl)return;
  const gl=this.gl,w=this.canvas.width,h=this.canvas.height,aspect=w/h;
  if(w<1||h<1)return;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
  this.view[0]=lerp(this.view[0],this.pointer[0],.045);this.view[1]=lerp(this.view[1],this.pointer[1],.045);
  const yaw=this.reduced?0:.11*Math.sin(this.time*.43)+this.view[0]*.19,pitch=this.reduced?0:.025*Math.sin(this.time*.34)-this.view[1]*.11;
  gl.uniform1f(this.uniform.uTime,this.time);gl.uniform1f(this.uniform.uAspect,aspect);gl.uniform1f(this.uniform.uFit,Math.min(.348,aspect*.46));
  gl.uniform1f(this.uniform.uYaw,yaw);gl.uniform1f(this.uniform.uPitch,pitch);gl.uniform1f(this.uniform.uGlyph,this.glyph?1:0);
  gl.drawArrays(gl.TRIANGLES,0,this.count);
  this.drawAir();
 }
 drawSoft(){
  const c=this.soft,w=this.canvas.width,h=this.canvas.height,t=this.time,d=this.data,aspect=w/h,fit=Math.min(.348,aspect*.46);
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
  // Ambient dust is seeded and continuous. Stars are rare and remain subtle.
  const hex=this.ch.accent;
  for(const p of this.particles){
   const x=((p.x+Math.sin(t*.25+p.phase)*p.drift+1)%1)*w;
   const yy=this.ch.type==='sakura'?p.y+t*p.speed*.72:p.y-t*p.speed*.48;
   const y=((yy%1+1)%1)*h;
   const a=(.13+.5*p.bright)*(.24+.76*Math.sin(t*.82+p.phase)**2)*Math.min(1,.2+t*.5);
   c.globalAlpha=a;c.fillStyle=hex;c.shadowColor=hex;c.shadowBlur=p.r*3;c.beginPath();c.arc(x,y,p.r*Math.min(1.5,w/500),0,TAU);c.fill();
   if(p.bright>.95){c.strokeStyle=hex;c.lineWidth=.65;c.beginPath();c.moveTo(x-4*p.r,y);c.lineTo(x+4*p.r,y);c.moveTo(x,y-4*p.r);c.lineTo(x,y+4*p.r);c.stroke()}
  }
  c.shadowBlur=0;c.globalAlpha=1;
  if(this.ch.type==='lotus'){
   for(let i=0;i<3;i++){const p=((t*.13+i/3)%1),radius=25+p*w*.48;c.globalAlpha=(1-p)*.14;c.strokeStyle=hex;c.lineWidth=1;c.beginPath();c.ellipse(w*.5,h*.85,radius,radius*.15,0,0,TAU);c.stroke()}c.globalAlpha=1;
  }
 }
 snapshot(){try{return this.canvas.toDataURL('image/png')}catch{return ''}}
}
window.BotanicalRenderer=BotanicalRenderer;
})();
