/* Worker-generated source-pixel schedules; bounded cache and a 2D fallback. */
(function(root){
'use strict';
const cache=new Map(),jobs=new Map();
let worker=null,serial=0;
try{
  worker=new Worker('./formation-worker.js?v=12');
  worker.onmessage=({data})=>{const job=jobs.get(data.id);if(!job)return;jobs.delete(data.id);data.error?job.reject(Error(data.error)):job.resolve(data.result);};
  worker.onerror=()=>{worker?.terminate();worker=null;for(const j of jobs.values())j.reject(Error('Formation worker unavailable'));jobs.clear();};
}catch(_){}
function get(key){const e=cache.get(key);if(e?.result){cache.delete(key);cache.set(key,e);return e.result;}return null;}
function trim(protect){
  while(cache.size>7){
    const key=[...cache.keys()].find(k=>k!==protect&&cache.get(k)?.result);
    if(!key)break;cache.delete(key);
  }
}
function prepare(key,img){
  const existing=cache.get(key);
  if(existing){cache.delete(key);cache.set(key,existing);return existing.promise;}
  const entry={result:null,promise:null};cache.set(key,entry);
  entry.promise=new Promise((resolve,reject)=>{
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0);let raw=ctx.getImageData(0,0,c.width,c.height).data;
    const low=matchMedia('(max-width: 780px)').matches;
    const density=low?.65:1;
    const fallback=()=>setTimeout(()=>{try{
      const bytes=raw.byteLength?raw:ctx.getImageData(0,0,c.width,c.height).data;
      resolve(FormationData.build(key,c.width,c.height,bytes,{density}));
    }catch(e){reject(e);}},0);
    if(worker){
      const id=++serial;
      jobs.set(id,{resolve,reject:fallback});
      try{worker.postMessage({id,key,width:c.width,height:c.height,pixels:raw.buffer,density},[raw.buffer]);}
      catch(_){jobs.delete(id);fallback();}
    }else fallback();
  }).then(result=>{
    entry.result=result;trim(key);return result;
  }).catch(error=>{cache.delete(key);throw error;});
  return entry.promise;
}
function getArrival(map,i){return (map[i]*256+map[i+1])/65535*FormationData.DURATION;}
const ease=(a,b,t)=>{const p=Math.max(0,Math.min(1,(t-a)/(b-a)));return p*p*(3-2*p);};
const smooth=t=>t*t*(3-2*t);
function paint2D(ctx,item,img,x,y,w,h,t,pan,zoom,motion=true){
  if(!item)return false;
  const [fx,fy]=root.CinematicPlates.fit(w,h,img),dw=w*fx*zoom,dh=h*fy*zoom;
  const ox=w*.5-dw*.5+pan[0]*w,oy=h*.5-dh*.5+pan[1]*h;
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();ctx.fillStyle='#06090c';ctx.fillRect(0,0,w,h);
  if(t>=FormationData.ASSEMBLY_END||!motion){ctx.drawImage(img,ox,oy,dw,dh);ctx.restore();return true;}
  if(!item.canvas){
    item.canvas=document.createElement('canvas');item.canvas.width=item.width;item.canvas.height=item.height;
    item.ctx=item.canvas.getContext('2d');item.frame=item.ctx.createImageData(item.width,item.height);item.frame.data.set(item.pixels);
  }
  for(let i=0;i<item.mask.length;i+=4){
    const l=getArrival(item.mask,i);
    item.frame.data[i+3]=Math.round(ease(l-.067,l+.13,t)*255);
  }
  item.ctx.putImageData(item.frame,0,0);ctx.drawImage(item.canvas,ox,oy,dw,dh);
  const d=item.data,step=Math.max(1,Math.floor(item.count/4000))*FormationData.STRIDE;
  for(let n=0;n<d.length;n+=step){
    const launch=d[n+2],land=d[n+3],seed=d[n+4],id=d[n+5];
    if(t<launch-.23||t>land+.15)continue;
    const p=Math.max(0,Math.min(1,(t-launch)/(land-launch))),e=smooth(p),a=seed*6.283+id*.74;
    const radius=.19+seed*.47;
    const sx=Math.max(-.1,Math.min(1.1,d[n+6]+Math.cos(a)*radius));
    const sy=Math.max(-.1,Math.min(1.1,d[n+7]+Math.sin(a)*radius*.88));
    const arc=Math.sin(Math.PI*p)*(1-p)*.16;
    const px=sx+(d[n]-sx)*e-Math.sin(a)*arc,py=sy+(d[n+1]-sy)*e+Math.cos(a)*arc;
    const alpha=ease(launch-.20,launch+.10,t)*(1-ease(land-.11,land+.13,t));
    ctx.globalAlpha=alpha*.64;ctx.fillStyle='rgb('+Math.round(Math.min(1,d[n+8]*1.5+.15)*255)+','+Math.round(Math.min(1,d[n+9]*1.5+.15)*255)+','+Math.round(Math.min(1,d[n+10]*1.5+.15)*255)+')';
    const s=1.7-p*.65;ctx.fillRect(ox+dw*px-s*.5,oy+dh*py-s*.5,s,s);
  }
  ctx.restore();return true;
}
root.FormationCache={prepare,get,paint2D};
})(window);
