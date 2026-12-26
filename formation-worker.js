'use strict';
importScripts('./formation.js?v=12');
self.onmessage=({data:m})=>{
  try{
    const result=FormationData.build(m.key,m.width,m.height,new Uint8ClampedArray(m.pixels),{density:m.density});
    self.postMessage({id:m.id,result},[result.pixels.buffer,result.mask.buffer,result.data.buffer]);
  }catch(e){self.postMessage({id:m.id,error:String(e)});}
};
