'use strict';
importScripts('./geometry.js?v=13','./sculpture.js?v=13');
self.onmessage=({data:{id,chapter}})=>{
 try{
   const vertices=BotanicalGeometry.build(chapter);
   const points=SculptureData.sample(vertices,chapter);
   self.postMessage({id,vertices,points},[vertices.buffer,points.buffer]);
 }catch(error){self.postMessage({id,error:String(error)});}
};
