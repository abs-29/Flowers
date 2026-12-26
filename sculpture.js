/* Vol IX: mesh-surface particles; no pixels, textures or image sampling.
   Every point is a barycentric surface sample of an authored parametric 3D patch.
   The UV-axis samples form persistent curves; random interior samples form flesh.
   Stable delay/kind/UV/color/normal stay attached to the moving sculpture. */
(function(root){
'use strict';
const STRIDE=20,DURATION=8.4;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function sample(vertices,ch){
 const r=rng((ch.seed||1)+9701), tris=vertices.length/48, area=new Float32Array(tris);
 let sum=0;
 for(let k=0;k<tris;k++){
   const i=k*48;const ax=vertices[i+16]-vertices[i],ay=vertices[i+17]-vertices[i+1],az=vertices[i+18]-vertices[i+2],bx=vertices[i+32]-vertices[i],by=vertices[i+33]-vertices[i+1],bz=vertices[i+34]-vertices[i+2];
   const a=.5*Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);area[k]=a;sum+=a;
 }
 const cap=ch.type==='rose'?58000:ch.type==='spider_lily'?54000:ch.type==='jellyfish'?42000:ch.type==='moonflower'?69000:72000;
 const out=[], grid=[], lines=[];
 function point(dest,i,w0,w1,w2,line){
   const kind=vertices[i+15],j=i+16,k=i+32;
   for(let m=0;m<16;m++)dest.push(vertices[i+m]*w0+vertices[j+m]*w1+vertices[k+m]*w2);
   const u=clamp(dest[dest.length-4],0,1),delay=vertices[i+14],s=r(),s2=r();
   let land=.95+delay*1.08+u*1.55+s*.55;
   if(ch.type==='rose'&&kind===0)land=1.28+delay*1.20+u*1.95+s*.55;
   if(ch.type==='rose'&&kind===0&&line>1.5)land-=.13;
   if(kind===1)land=.40+delay*1.15+u*1.65+s*.30;
   if(kind===2)land=1.05+delay*1.10+s*.85+u*.40;
   if(kind===5)land=.90+delay*1.55+u*2.85+s*.75;
   if(kind===6)land=1.1+u*1.5+s*.55;
   if(kind===7)land=2.2+delay*.75+u*2.5+s*.45;
   if(kind===8)land=1.7+delay+s*.55;
   if(kind===9)land=1.05+delay*1.3+u*2.9+s*.55;
   if(ch.type==='lotus_koi'&&kind===5)land+=1.10;
   land=clamp(land,.45,7.65);
   const launch=Math.max(0,land-(.68+s2*1.25+(kind===1?.12:.42)));
   dest.push(s,launch,land,line);
 }
 // Interior samples weighted by real surface area, not tessellation density.
 for(let k=0;k<tris;k++){
   const i=k*48, expected=area[k]/Math.max(sum,1e-6)*cap;
   let n=Math.floor(expected);if(r()<expected-n)n++;
   for(let j=0;j<n;j++){const a=Math.sqrt(r()),b=r();point(out,i,1-a,a*(1-b),a*b,0);}
 }
 // Two parametric directions; exclude triangle diagonals (not UV isocurves).
 // Per-curve points are spaced by their true 3D segment lengths.
 for(let k=0;k<tris;k++){
   const i=k*48,kind=vertices[i+15];if(area[k]<1e-8)continue;
   // A complete petal boundary lives on both halves of each quad. Keep
   // every edge segment with a constant UV boundary, including u=1/v=1
   // on the second triangle. These actual 3D rims arrive individually.
   if(ch.type==='rose'&&kind===0){
     for(const [a,b] of [[0,1],[0,2],[1,2]]){
       const ia=i+16*a,ib=i+16*b;
       const u0=vertices[ia+12],u1=vertices[ib+12],v0=vertices[ia+13],v1=vertices[ib+13];
       const border=(Math.abs(u0-u1)<1e-6&&u0>.999)||(Math.abs(v0-v1)<1e-6&&(v0<.001||v0>.999));
       if(!border)continue;
       const weights=[0,0,0];weights[a]=1;point(lines,i,...weights,2);weights[a]=0;weights[b]=1;point(lines,i,...weights,2);
       const len=Math.hypot(vertices[ia]-vertices[ib],vertices[ia+1]-vertices[ib+1],vertices[ia+2]-vertices[ib+2]),n=Math.max(1,Math.ceil(len/.008));
       for(let j=0;j<n;j++){const w=[0,0,0],t=(j+.5)/n;w[a]=1-t;w[b]=t;point(grid,i,...w,2);}
     }
   }
   for(const q of [1,2]){
     const j=i+q*16,du=Math.abs(vertices[i+12]-vertices[j+12]),dv=Math.abs(vertices[i+13]-vertices[j+13]);
     if(du>1e-5&&dv>1e-5)continue;
     // Skip alternating mesh cells to retain elegant, legible fine filaments.
     const twice=(k%2===1);if(twice)continue;
     const len=Math.hypot(vertices[i]-vertices[j],vertices[i+1]-vertices[j+1],vertices[i+2]-vertices[j+2]);
     const n=Math.min(18,Math.max(1,Math.ceil(len/(kind===7||kind===1?.010:.019))));
     if(kind===2&&k%4!==0)continue;
     // Preserve selected real longitudinal/transverse isocurves as connected
     // 3D segments. Whole rows share a selection so they never look dashed.
     const iso=du<1e-5?vertices[i+12]:vertices[i+13];
     const rim=iso<.012||iso>.988;
     const selected=rim||Math.cos(iso*55.3)>.30;
     if(selected&&len>.009&&kind!==2&&lines.length<2000000){
       point(lines,i,1,0,0,1);
       point(lines,i,0,q===1?1:0,q===2?1:0,1);
     }
     for(let s=0;s<n;s++){const a=(s+.3)/n;point(grid,i,1-a,q===1?a:0,q===2?a:0,1);}
   }
 }
 // Bound GPU load; shuffle downsample curves, maintaining coverage of every object.
 const maxGrid=ch.type==='rose'?68000:56000, stride=Math.max(1,Math.ceil(grid.length/STRIDE/maxGrid));
 for(let i=0;i<grid.length;i+=STRIDE*stride)for(let j=0;j<STRIDE;j++)out.push(grid[i+j]);
 // Interleave particles from all patches, so any adaptive truncation remains unbiased.
 const result=new Float32Array(out);
 for(let i=result.length/STRIDE-1;i>0;i--){
   const j=Math.floor(r()*(i+1));for(let k=0;k<STRIDE;k++){const a=i*STRIDE+k,b=j*STRIDE+k,temp=result[a];result[a]=result[b];result[b]=temp;}
 }
 result.lines=new Float32Array(lines);
 return result;
}
root.SculptureData={sample,STRIDE,DURATION};
if(typeof module!=='undefined')module.exports=root.SculptureData;
})(globalThis);
