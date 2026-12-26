/* Vol. VI lightweight geometry-derived preview silhouettes, for immediate trace
   and unvisited index thumbnails. Visited chapters use actual rendered snapshots. */
(() => {
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rot=(x,y,z,yaw,pitch)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
  const X=x*c+z*s,Z=-x*s+z*c;
  return [X,y*a-Z*b,y*b+Z*a];
};
function makePreview(ch,data,w=180,h=210){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d'), g=ctx.createRadialGradient(w*.52,h*.43,0,w/2,h/2,h*.68);
  g.addColorStop(0,ch.night);g.addColorStop(1,'#080a0d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const yaw=ch.type==='phoenix'?-.24:ch.type==='butterfly'?.11:0,pitch=ch.type==='lotus_koi'?.50:0;
  const fit=Math.min(ch.type==='butterfly'?.46:ch.type==='koi'?.34:.39,(w/h)*.47);
  const points=[],step=Math.max(1,Math.ceil(data.length/16/14000))*16;
  for(let i=0;i<data.length;i+=step){
    let x=data[i],y=data[i+1],z=data[i+2],kind=data[i+15];
    if(kind===5){
      const r=data[i+3],off=data[i+4],base=data[i+5],a=off+1.14,b=a+Math.PI/2,c=Math.cos(b),s=Math.sin(b),u=data[i+12];
      z+=Math.sin(u*6.2-3.7*2+off*2)*(.012+(r>1.2?.075:.17)*u*u);
      if(ch.type==='koi'){[x,y,z]=[r*Math.cos(a)+x*c-z*s,r*Math.sin(a)+x*s+z*c,y];}
      else {[x,y,z]=[r*Math.cos(a)+x*c-z*s,base+y,r*Math.sin(a)+x*s+z*c];}
    }
    const [X,Y,Z]=rot(x,y,z,yaw,pitch),pr=6.9/(6.9-Z),sx=w/2+X*fit*pr*h/2,sy=h/2-(Y+.1)*fit*pr*h/2;
    const light=.40+.56*Math.abs(data[i+6]*-.62+data[i+7]*.81+data[i+8]*.65);
    const c=[data[i+9],data[i+10],data[i+11]].map(v=>Math.round(Math.pow(clamp(v*light),.78)*255));
    points.push([sx,sy,Z,c,kind]);
  }
  points.sort((a,b)=>a[2]-b[2]);
  for(const [x,y,z,c,k] of points){ctx.fillStyle='rgba('+c.join(',')+','+(k===6?.46:.92)+')';ctx.fillRect(x-1.0,y-1.0,2.2,2.2);}
  return cv;
}
window.makeGeometryPreview=makePreview;
})();
