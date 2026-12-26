'use strict';
importScripts('./geometry.js?v=17','./sculpture.js?v=17');
self.onmessage=({data:{id,chapter}})=>{
 try{
   const vertices=BotanicalGeometry.build(chapter);
   const points=SculptureData.sample(vertices,chapter);
   const lines=points.lines;
   self.postMessage({id,vertices,points,lines},[vertices.buffer,points.buffer,lines.buffer]);
 }catch(error){self.postMessage({id,error:String(error)});}
};
