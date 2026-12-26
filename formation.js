/* Vol. VIII — Pixel Atelier.
   A deterministic per-source-pixel arrival map and a packed GPU particle
   buffer. Object regions are authored against each actual reference image.
   Colors are never substituted with a polygonal proxy. */
(function(root){
'use strict';
const DURATION=8.4,ASSEMBLY_END=8.24,STRIDE=11;
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const fract=n=>n-Math.floor(n);
const hash=(x,y,seed=0)=>{let n=(Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(seed+11,2246822519))>>>0;n=Math.imul(n^(n>>>13),1274126177)>>>0;return ((n^(n>>>16))>>>0)/4294967296;};
const hypot=Math.hypot;
const angle=(x,y,cx,cy)=>fract(Math.atan2(y-cy,x-cx)/(2*Math.PI)+1);
const oval=(x,y,cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2;
const group=(id,base,span,rank,cx,cy,bg=false)=>[id,base,span,clamp(rank),cx,cy,bg];
const background=(x,y)=>group(0,6.34,1.65,.48*y+.52*x,.5,.5,true);
const radial=(x,y,cx,cy,rx,ry)=>clamp(Math.sqrt(oval(x,y,cx,cy,rx,ry)));
function nearest(x,y,centers){let k=0,min=Infinity;for(let i=0;i<centers.length;i++){const c=centers[i],v=oval(x,y,c[0],c[1],c[2],c[3]);if(v<min){min=v;k=i;}}return [k,min];}
const ROSES=[[.30,.29,.17,.21],[.52,.12,.19,.17],[.65,.43,.24,.28],[.15,.15,.15,.17],[.79,.20,.18,.24],[.93,.40,.14,.19]];
const SAKURA=[[.09,.06,.15,.10],[.24,.14,.13,.12],[.39,.24,.14,.12],[.54,.37,.14,.12],[.64,.49,.15,.13],[.77,.61,.15,.13],[.93,.71,.14,.16],[.70,.32,.18,.12]];
const LAVENDER=[[.27,.27,.12,.19],[.38,.14,.12,.18],[.49,.24,.12,.22],[.60,.16,.12,.20],[.70,.31,.20,.22],[.56,.43,.20,.20],[.71,.51,.18,.16],[.31,.47,.16,.17]];
const GOLD=[[.60,.29],[.50,.19],[.35,.19],[.23,.32],[.20,.48],[.22,.64],[.33,.79],[.49,.88]];
const SILVER=[[.40,.56],[.48,.65],[.64,.67],[.76,.58],[.83,.45],[.78,.30],[.72,.20],[.54,.07]];
function pathPoint(x,y,path){
  let best=Infinity,progress=0,px=.5,py=.5;for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],dx=(b[0]-a[0])*1.35,dy=b[1]-a[1],vx=(x-a[0])*1.35,vy=y-a[1];
    const t=clamp((vx*dx+vy*dy)/(dx*dx+dy*dy||1));
    const d=(vx-t*dx)**2+(vy-t*dy)**2;
    if(d<best){best=d;progress=(i+t)/(path.length-1);px=a[0]+(b[0]-a[0])*t;py=a[1]+(b[1]-a[1])*t;}
  }return [Math.sqrt(best),progress,px,py];
}
function classify(key,x,y,r,g,b){
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),lum=.299*r+.587*g+.114*b;
  if(key==='rose-velvet'){
    if(r>g*1.22&&r>b*1.1&&hi>20&&x>.29&&y<.85){let q=radial(x,y,.66,.41,.48,.48),a=angle(x,y,.66,.41);return group(3+Math.floor(a*7),2.1+Math.floor(a*7)*.22,2.6,q,.66,.41);}
    if(r>g*1.18&&hi>22&&x<.37&&y<.38)return group(12,2.25,1.8,radial(x,y,.23,.19,.21,.22),.23,.19);
    if(hi>19&&(y>.42||x<.43))return group(1,1.45,2.45,1-y,.43,.67);
    return background(x,y);
  }
  if(key.startsWith('moonflower-')){
    if(key==='moonflower-velvet'&&oval(x,y,.84,.16,.14,.18)<1.1&&b>r*1.07&&hi>34)return group(1,1.2,1.8,radial(x,y,.84,.16,.14,.18),.84,.16);
    if(hi>28&&y<.79&&x>.12&&!(g>r*1.18&&g>b*1.05)){
      const a=angle(x,y,.56,.49),s=Math.floor(a*6);
      return group(4+s,2.15+s*.24,2.23,.78*radial(x,y,.56,.49,.49,.47)+.22*fract(a*6),.56,.49);
    }
    if(hi>21&&(y>.46||x<.22))return group(2,1.55,2.55,1-y,.36,.73);
    return background(x,y);
  }
  switch(key){
    case 'rose':{
      const red=r>g*1.23&&r>b*1.13&&hi>20;
      if(red){const [i,d]=nearest(x,y,ROSES),c=ROSES[i];
        if(d<1.28&&y<.72){
          const a=angle(x,y,c[0],c[1]),rank=.81*clamp(Math.sqrt(d))+.19*fract(a*5);
          return group(3+i,2.25+i*.39,2.0,rank,c[0],c[1]);
        }
        if(y>.48)return group(10,4.48,2.08,.65*Math.abs(x-.44)/.65+.35*y,.45,.79);
      }
      if(hi>19&&(g>r*.78&&g>b*.78||y>.50&&x>.20&&x<.68))return group(1+(x>.52?1:0),1.35+(x>.52?.5:0),2.32,1-y,.45,.82);
      return background(x,y);
    }
    case 'spider-lily':{
      if(y>.39&&Math.abs(x-(.62+.16*(y-.42)))<.055&&g>r*.48&&b<g*.90&&hi>16)return group(1,1.35,2.3,1-y,.71,.86);
      const red=r>g*1.39&&r>b*1.32&&hi>30;
      if(red&&y<.69&&x>.14){
        const a=angle(x,y,.67,.40),s=Math.floor(a*6);
        return group(3+s,2.18+s*.27,2.1,.62*radial(x,y,.67,.40,.51,.43)+.38*fract(a*6),.67,.40);
      }
      if(red&&y>.59)return group(10,5.25,1.65,x,.56,.76);
      return background(x,y);
    }
    case 'koi':{
      const warm=r>g*.94&&r>b*1.05&&hi>37,pearl=hi>48&&lo>34&&r>b*.79&&g>b*.84;
      if(!warm&&!pearl)return background(x,y);
      const a=pathPoint(x,y,GOLD),z=pathPoint(x,y,SILVER);
      const isGold=warm&&r>b*1.25?(a[0]<z[0]+.15):a[0]<z[0]-.04;
      const q=isGold?a:z;
      if(q[0]>.27)return background(x,y);
      const offset=isGold?0:.69,baseId=isGold?1:6,body=q[0]<.116;
      let part=q[1]<.14?0:q[1]>.70?3:body?1:2;
      return group(baseId+part,1.5+offset+part*.61,1.95,clamp(q[1]*.66+q[0]*1.2),q[2],q[3]);
    }
    case 'moonflower':{
      if(oval(x,y,.23,.17,.14,.16)<1.06&&hi>55&&r>b*.77&&b>r*.75)return group(1,1.18,1.7,radial(x,y,.23,.17,.14,.16),.23,.17);
      const main=oval(x,y,.66,.43,.36,.44)<1.09&&hi>34&&b>g*.83&&r>g*.70&&g>r*.62;
      if(main){
        const a=angle(x,y,.64,.44),s=Math.floor(a*6);
        return group(4+s,2.62+s*.32,2.23,.75*radial(x,y,.64,.44,.36,.44)+.25*fract(a*6),.64,.44);
      }
      if(oval(x,y,.23,.63,.095,.22)<1&&hi>24)return group(3,2.45,2.0,1-y,.23,.72);
      if(y>.45&&hi>15&&(g>r*.83||b>r*.98))return group(2,1.7,2.55,1-y,.51,.84);
      return background(x,y);
    }
    case 'jellyfish':{
      const color=hi>33&&(b>r*1.12||r>g*1.12);
      if(color&&y<.43&&oval(x,y,.33,.23,.31,.24)<1.25){
        const a=angle(x,y,.35,.25),part=y<.25?0:1;
        return group(1+part,1.4+part*.65,2.23,.76*radial(x,y,.33,.23,.31,.24)+.24*a,.33,.23);
      }
      if(color&&y>.22&&r>g*1.02&&b>g*1.15){
        const part=Math.min(4,Math.floor(x*5));
        return group(3+part,2.58+part*.28,2.45,.85*y+.15*x,.34+part*.035,.34);
      }
      return background(x,y);
    }
    case 'phoenix':{
      if(!(r>g*.95&&r>b*1.13&&hi>27))return background(x,y);
      if(oval(x,y,.68,.30,.19,.20)<1.02)return group(1,1.47,1.95,radial(x,y,.68,.30,.19,.20),.68,.30);
      if(oval(x,y,.55,.52,.21,.28)<1.04)return group(2,1.93,2.35,radial(x,y,.55,.50,.21,.28),.55,.50);
      if(y>.59&&x<.69){const k=Math.min(3,Math.floor((1-y+x)*2.7));return group(10+k,4.0+k*.28,2.15,.7*y+.3*(1-x),.48,.62);}
      if(x<.52){const k=Math.min(3,Math.floor(angle(x,y,.56,.44)*6));return group(3+k,2.42+k*.28,2.35,radial(x,y,.56,.44,.58,.57),.56,.44);}
      const k=Math.min(2,Math.floor(y*3));
      return group(7+k,3.02+k*.34,2.23,radial(x,y,.60,.45,.44,.46),.60,.45);
    }
    case 'sakura':{
      if(oval(x,y,.79,.11,.105,.11)<1.09&&hi>69&&hi-lo<65)return group(1,1.26,1.75,radial(x,y,.79,.11,.105,.11),.79,.11);
      const pink=r>g*1.06&&r>b*.94&&hi>42;
      if(pink){const [i,d]=nearest(x,y,SAKURA),c=SAKURA[i];
        if(d<1.9)return group(3+i,2.25+i*.32,1.93,radial(x,y,c[0],c[1],c[2],c[3]),c[0],c[1]);
        return group(12,5.08,1.7,y,.50,.72);
      }
      if(hi>22&&r>g*.89&&r>b*1.12&&Math.abs(y-(.19+.51*x))<.17)return group(2,1.38,2.48,x,.10,.21);
      return background(x,y);
    }
    case 'lavender':{
      const purple=hi>24&&b>g*1.12&&r>g*1.02&&r>b*.57;
      if(purple&&y<.73){const [i,d]=nearest(x,y,LAVENDER),c=LAVENDER[i];
        return group(3+i,2.34+i*.31,2.13,.66*clamp(Math.sqrt(d))+.34*(1-y),c[0],c[1]);}
      if(y>.57&&r>g*.97&&g>b*1.08&&hi>40)return group(12,4.8,2.05,Math.abs(x-.36)+.48*y,.32,.72);
      if(hi>19&&g>r*.84&&g>b*.88&&x<.77&&y>.25)return group(1,1.45,2.55,1-y,.22,.91);
      return background(x,y);
    }
    case 'butterfly':{
      const bodyX=.55-(y-.39)*.36;
      if(Math.abs(x-bodyX)<.055&&y>.34&&y<.79&&hi>18)return group(1,1.42,2.0,(y-.34)/.45,.49,.56);
      const wingBlue=b>r*1.15&&g>r*1.07&&hi>30;
      const wingDark=hi>21&&hi-lo<35&&oval(x,y,.48,.47,.49,.40)<1.04&&y<.83;
      if(wingBlue||wingDark){
        const left=x<bodyX,upper=y<.50+(x-.5)*.20;
        const i=left?(upper?0:2):(upper?1:3);
        return group(3+i,2.27+i*.52,2.42,radial(x,y,.49,.53,.55,.44),.49,.53);
      }
      if(g>r*1.06&&g>b*.88&&hi>26&&y>.48)return group(2,1.66,2.1,1-y,.54,.80);
      return background(x,y);
    }
    case 'lotus-koi':{
      const pink=r>g*1.16&&r>b*.99&&hi>51;
      if(pink&&y<.54){const c=x>.68?[.85,.12,.23,.18]:[.36,.32,.34,.25],a=angle(x,y,c[0],c[1]),i=Math.floor(a*5);
        return group((x>.68?8:3)+i,2.43+(x>.68?.63:0)+i*.28,1.94,radial(x,y,c[0],c[1],c[2],c[3]),c[0],c[1]);}
      if(hi>44&&r>g*.99&&r>b*1.20&&y>.37){const top=y<.60;return group(top?14:15,4.36+(top?0:.65),2.05,top?1-x:x,top?.76:.62,top?.49:.76);}
      if(g>r*1.06&&g>b*1.06&&hi>25){const i=y>.43?1:0;return group(1+i,1.45+i*.48,2.3,radial(x,y,i?.25:.16,i?.55:.18,.38,.32),i?.25:.16,i?.55:.18);}
      return background(x,y);
    }
  }
  return background(x,y);
}

function build(key,width,height,pixels,{density=1}={}){
  if(pixels.length!==width*height*4)throw Error('Invalid source pixels');
  const count=width*height,mask=new Uint8Array(count*4);
  const data=new Float32Array(count*STRIDE);
  const buckets={};let used=0,maxLand=0,minLand=DURATION;
  // Every source pixel receives its OWN 16 bit landing time. Visible
  // particles carry the exact target coordinates and source RGB, not a
  // random approximation of the outline. Dark background pixels resolve
  // by map; optional density reduction only affects moving point sprites.
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const index=j*width+i,o=index*4,x=(i+.5)/width,y=(j+.5)/height;
    const r=pixels[o],g=pixels[o+1],b=pixels[o+2],hi=Math.max(r,g,b),l=.299*r+.587*g+.114*b;
    const rand=hash(i,j,13),jitter=hash(i,j,47);
    const [id,base,span,rank,cx,cy,bg]=classify(key,x,y,r,g,b);
    // Neighboring pixels have similar growth timing, with fine-grained
    // seeded variation to make separate atoms visibly arrive.
    const land=clamp(base+span*rank+(rand-.5)*(bg?.31:.28),.90,ASSEMBLY_END-.15);
    const value=Math.round(land/DURATION*65535);
    mask[o]=value>>>8;mask[o+1]=value&255;mask[o+2]=id;mask[o+3]=255;
    const bin=buckets[id]||(buckets[id]={pixels:0,points:0,min:Infinity,max:0});
    bin.pixels++;bin.min=Math.min(bin.min,land);bin.max=Math.max(bin.max,land);
    maxLand=Math.max(maxLand,land);minLand=Math.min(minLand,land);
    // All recognizable foreground source pixels get a trajectory at full
    // quality. A sparse sample of the late atmosphere prevents needless
    // scattering of nearly-black pixels without sacrificing final detail.
    const chance=bg?clamp((hi-20)/155,.015,.31)*density:clamp((hi-11)/38,.20,1)*density;
    if(hi<12||rand>chance)continue;
    const travel=.92+jitter*.75+(bg?.14:.25);
    const launch=Math.max(.025,land-travel);
    const n=used*STRIDE;
    data[n]=x;data[n+1]=y;data[n+2]=launch;data[n+3]=land;data[n+4]=jitter;data[n+5]=id;
    data[n+6]=cx;data[n+7]=cy;data[n+8]=r/255;data[n+9]=g/255;
    data[n+10]=b/255;
    used++;bin.points++;
  }
  return {width,height,pixels,mask,data:data.slice(0,used*STRIDE),count:used,pixelCount:count,buckets,minLand,maxLand};
}
root.FormationData={build,classify,hash,DURATION,ASSEMBLY_END,STRIDE};
if(typeof module!=='undefined')module.exports=root.FormationData;
})(typeof self!=='undefined'?self:globalThis);
