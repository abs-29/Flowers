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
 patch(nu,nv,form,color,closed,delay,kind,tex=[1,1]){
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
 mesh.patch(19,9,form,(u,v)=>mix(blade[0],blade[1],.32+.53*Math.sin(v*TAU+.8)**2),()=>base,delay,1,[2.7,.55]);
 return center;
}
function leaf(mesh,start,angle,length,width,bend,delay,depth=.05){
 const heading=[Math.cos(angle),Math.sin(angle),depth],side=norm([-heading[1],heading[0],.1]);
 const form=(u,v)=>{
  const s=(v-.5)*2,env=Math.pow(Math.sin(PI*u),.86);
  return add(start,add(mul(heading,length*u),add(mul(side,width*env*s*(1-.035*Math.cos(u*PI*25))),[0,bend*Math.sin(u*PI),.115*Math.sin(PI*u)*(1-Math.abs(s))-.045*s*s])));
 };
 const tint=(u,v)=>{
  const vein=Math.exp(-Math.abs(v-.5)*20)+.13*Math.cos(36*u+Math.abs(v-.5)*11);
  return mix(blade[0],blade[2],clamp(.30+.42*Math.sin(PI*u)+vein*.25));
 };
 mesh.patch(21,10,form,tint,()=>start,delay,1,[1,1]);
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
  if(shape==='lily')r-=len*.09*k*k*Math.pow(u,3);
  if(shape==='orchid')r+=len*.07*Math.cos(k*PI)*Math.sin(PI*u);
  r+=len*ruffle*Math.sin(6.3*k+phase+u*7)*Math.pow(u,2.8)*op;
  const z=height+len*((1-op)*(.48+.58*u)*u+op*(cup*u*u+(shape==='lily'?.26:.13)*Math.sin(u*PI)+.14*k*k*env))+.025*k*Math.sin(PI*u+phase);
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
 const res=opt.res??[25,14];
 mesh.patch(res[0],res[1],(u,v)=>place(u,v,1),tone,(u,v)=>place(u,v,0),delay,0,opt.tex??[1,1]);
}
// Curved, overlapping rose and peony petal shells. The radial profile
// and the reflexed edge are independent of the angular width of each petal.
function shell(mesh,base,s,rx,ry,angle,outer,root,height,spread,depth,ruffle,pal,delay,seed,res){
 const random=rng(seed),phase=random()*TAU,tilt=(random()-.5)*.17,twist=(random()-.5)*.19;
 const f=(u,v,op)=>{
  const k=v*2-1,edge=Math.pow(Math.abs(k),3),wide=Math.pow(Math.sin(u*PI*.49),.83);
  const a=angle+spread*k*(.12+.88*wide)+twist*u;
  const reflex=Math.pow(u,4.7);
  const scallop=ruffle*(Math.cos(k*9.5+phase)+.45*Math.cos(k*18.5-phase))*Math.pow(u,3);
  const rimShape=1-.24*Math.pow(Math.abs(k),2.1)*reflex+.047*Math.sin(k*2.8+phase)*reflex;
  const r=root+(outer-root)*Math.sin(u*PI*.56)*rimShape+scallop;
  const z=height+depth*Math.sin(u*PI*.76)+.055*edge*Math.sin(u*PI*.8)-depth*.31*reflex+tilt*k*u+(scallop*.7)+.072*Math.sin(k*2.7+phase)*reflex+.047*Math.cos(k*PI)*Math.sin(u*PI);
  const open=[r*Math.cos(a),r*Math.sin(a),z];
  const closed=[(root+outer*.15*u)*Math.cos(a),(root+outer*.15*u)*Math.sin(a),height+depth*.6+outer*.64*u];
  return add(base,mul(rotate(mix(closed,open,op),rx,ry),s));
 };
 const tone=(u,v)=>{
  const k=v*2-1,edge=Math.pow(Math.abs(k),7),striation=Math.sin(v*97+u*3+phase)*.028;
  const t=clamp(.08+.72*Math.pow(u,.77)+.10*edge+.09*Math.sin(PI*u)+striation+(randomBias(seed)-.5)*.13);
  return t<.5?mix(pal[0],pal[1],t*2):mix(pal[1],pal[2],(t-.5)*2);
 };
 mesh.patch(res[0],res[1],(u,v)=>f(u,v,1),tone,(u,v)=>f(u,v,0),delay,0,[1,1]);
}
function randomBias(seed){return rng(seed+799)()}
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
 case 'peony':{
  const peony=ch.type==='peony',layers=peony?7:6;
  // A spiral that shifts in phase, depth, curl and opening order per layer.
  for(let l=0;l<layers;l++){
   const t=l/(layers-1),n=Math.round(lerp(peony?11:8,peony?6:3,t));
   const outer=lerp(1.02,.19,Math.pow(t,.91)),root=lerp(.15,.025,t);
   const height=lerp(-.22,.39,t),depth=lerp(.48,.24,t);
   for(let j=0;j<n;j++){
    const a=phase+j*TAU/n+l*1.14+(rr()-.5)*.13;
    const palette=head[6]||pal;
    shell(mesh,p,s,rx,ry,a,outer*(.88+rr()*.20),root,height+(rr()-.5)*.13,PI/n*(1.23+rr()*.23),depth*(.90+rr()*.18),peony?.046:.024,palette,delay+l*.29+j/n*.20,ch.seed+index*1371+l*811+j*91,s>.75?[24,14]:[18,11]);
   }
  }
  // Sepals visible at the base, independently veined.
  if(s>.6) for(let j=0;j<5;j++)petal(mesh,local([0,0,-.13]),s,rx,ry,{angle:phase+j*TAU/5,len:.44,width:.10,cup:-.37,shape:'point',res:[9,5]},blade,delay-.2,ch.seed+index*53+j);
  break;
 }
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
 for(let k=0;k<27;k++){
  const rank=k%9,layer=Math.floor(k/9),x=(rank-4)*.31+(.5-random())*.23,y=1.08+.87*Math.sin((rank+1)/10*PI)+random()*.23-layer*.37,z=(layer-1)*.35+(random()-.5)*.24;
  const base=[(rank-4)*.06,-2.48,(layer-1)*.12],tip=[x,y,z];
  const line=stem(mesh,base,tip,(-.16+.32*random()),k*.023,.017);
  leaf(mesh,line(.31),k%2?2.55:.61,.52,.07,.08,.22+k*.045);
  leaf(mesh,line(.47),k%2?.72:2.25,.40,.052,.07,.3+k*.045);
  for(let i=0;i<11;i++){
   const u=.63+i*.035,center=line(u),radius=(.088-.043*(i/11))*(.83+random()*.32);
   for(let j=0;j<4;j++){
    const a=j*TAU/4+i*1.12+k*.82;
    const p=add(center,[Math.cos(a)*radius,.055*Math.sin(a*.7),Math.sin(a)*radius]);
    const colors=[mix(ch.palette[0],ch.palette[1],random()*.4),mix(ch.palette[1],ch.palette[2],.42+random()*.58)];
    sphere(mesh,p,[.041,.082,.041],colors,.54+k*.035+i*.055,center,2,[5,4]);
    if((i+j)%2===0){const lobe=add(p,[Math.cos(a)*.025,.025,Math.sin(a)*.025]);sphere(mesh,lobe,[.029,.043,.029],colors,.76+k*.035+i*.055,center,2,[4,3]);}
   }
  }
 }
}
function wrap(mesh,ch){
 const r=rng(ch.seed+777),base=[0,-1.76,.06],paper=ch.type==='lavender'?[[.13,.17,.24],[.36,.37,.52]]:ch.type==='rose'?[[.24,.16,.12],[.66,.49,.34]]:[[.16,.21,.19],[.43,.49,.35]];
 // Multiple asymmetric creased sheets, open to reveal the stems. Back sheets fan upward.
 for(let j=0;j<4;j++){
  const side=j%2?1:-1,back=j<2,angle=back?-.9:0.7,variant=(ch.seed%7-3)*.07;
  const f=(u,v)=>{
   const k=v*2-1,flare=.19+u*(back?1.16+variant:.68-variant),fold=(Math.sin(v*PI*4+j*.45)*.07+Math.sin(v*PI*13+j)*.015)*u;
   const y=base[1]+(back?1.32+variant:.83-variant)*u-.40*Math.pow(Math.abs(k),2)*u+.14*k*u*side;
   return [side*(.10+u*(back?.53:.31))+k*flare*.68,y+fold,(back?-.35:.32)+.16*u*Math.cos(k*PI)+fold];
  };
  mesh.patch(19,25,f,(u,v)=>mix(paper[0],paper[1],.30+.52*u+.15*Math.sin(v*PI*4+j)),()=>base,.24+j*.09,3,[1,1]);
 }
 // Narrow satin sash, tied loops and curved ribbon tails, not rigid blocks.
 const ribbon=ch.type==='lavender'?[[.12,.08,.32],[.48,.31,.71]]:ch.type==='rose'?[[.29,.018,.035],[.88,.16,.28]]:[[.14,.18,.08],[.58,.63,.34]];
 const knot=[0,-1.76,.54];
 const band=(f,width,lag)=>{
  mesh.patch(28,9,(u,v)=>{
   const q=f(u),a=f(Math.max(0,u-.01)),b=f(Math.min(1,u+.01)),d=norm(sub(b,a)),side=norm([-d[1],d[0],.37*Math.sin(u*PI*2)]);
   return add(q,add(mul(side,(v-.5)*width),[0,0,.035*Math.sin(v*PI)]));
  },(u,v)=>mix(ribbon[0],ribbon[1],.43+.52*Math.sin(v*PI)**2),()=>knot,lag,4,[1,1]);
 };
 for(const side of [-1,1]){
  band(u=>[side*(.43+(ch.seed%6)*.03)*Math.sin(PI*u),knot[1]+.32*Math.sin(PI*u)+.11*Math.sin(TAU*u+side*.2),knot[2]+.10*Math.sin(PI*u)],.20,.83);
  band(u=>[side*(.15*u+.36*u*u+.10*Math.sin(u*TAU)),knot[1]-.67*u,knot[2]+.05+.10*Math.sin(u*PI*2)],.14,.95);
 }
 sphere(mesh,knot,[.15,.12,.09],ribbon,.90,knot,4,[13,12]);
}
function build(ch){
 const mesh=new Mesh(),r=rng(ch.seed);
 if(ch.type==='lavender'){lavender(mesh,ch);wrap(mesh,ch);return mesh.array()}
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
 if(!['lotus','orchid','sakura'].includes(ch.type))wrap(mesh,ch);
 if(ch.type==='lotus'){
  // Low floating leaves rather than tall bouquet wrapping.
  leaf(mesh,[-.16,-1.8,.05],2.95,1.72,.46,.19,.3,.06);
  leaf(mesh,[.16,-1.75,-.06],.18,1.48,.43,.15,.45,.06);
 }
 return mesh.array();
}

globalThis.BotanicalGeometry={build,clamp,lerp,rng,TAU};
})();
