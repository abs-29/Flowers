/* An original ink study, based on the same geometric principles as the live plate. */
function sketchStudy(canvas,ch){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width=600,h=canvas.height=228,cx=156,cy=113;
 ctx.clearRect(0,0,w,h);
 ctx.strokeStyle='#8b8876';ctx.lineWidth=.9;ctx.globalAlpha=.69;
 const line=(fn,n=64)=>{ctx.beginPath();for(let k=0;k<=n;k++){const p=fn(k/n);if(!k)ctx.moveTo(...p);else ctx.lineTo(...p)}ctx.stroke()};
 const rosette=['rose','peony','lotus'].includes(ch.type),disk=['sunflower','daisy'].includes(ch.type);
 const count=ch.type==='lily'?6:ch.type==='sakura'?5:ch.type==='orchid'?5:ch.type==='tulip'?6:disk?24:8;
 if(ch.type==='lavender'){
  for(let k=0;k<5;k++){let x=cx-58+k*29,y=32+Math.abs(k-2)*15;line(u=>[cx+(x-cx)*u,208+(y-208)*u+5*Math.sin(u*Math.PI)]);for(let j=0;j<10;j++){const yy=y+j*8;for(const side of [-1,1])line(u=>[x+side*(3+6*Math.sin(u*Math.PI))*(1+j*.035),yy-4+8*u],16)}}
 }else{
  const rings=rosette?5:1;
  for(let k=0;k<rings;k++){
   let r=91-k*14,n=rosette?Math.round(9-k*1.1):count;
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n+k*.8,spread=Math.PI/n*1.14;
    line(u=>{const t=u*Math.PI*2,angle=a+Math.sin(t)*spread,rad=(disk?28:8)+r*(.5-.5*Math.cos(t));return[cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad]});
    if(!rosette && !disk) for(let v of [-.6,-.3,0,.3,.6])line(u=>{const rad=12+75*u,angle=a+Math.sin(u*Math.PI)*v*spread;return[cx+Math.cos(angle)*rad,cy+Math.sin(angle)*rad]},25);
   }
  }
  if(disk){for(let j=0;j<138;j++){let a=j*2.399963,r=26*Math.sqrt(j/138);ctx.beginPath();ctx.arc(cx+r*Math.cos(a),cy+r*Math.sin(a),1.2,0,Math.PI*2);ctx.stroke()}}
 }
 ctx.globalAlpha=.43;ctx.setLineDash([3,5]);line(u=>[cx+105*Math.cos(u*Math.PI*2),cy+105*Math.sin(u*Math.PI*2)]);ctx.setLineDash([]);
 ctx.globalAlpha=.73;ctx.lineWidth=1;
 // A cross-section shows the surface curvature independently of the plan view.
 const height=rosette?55:ch.type==='tulip'?81:disk?19:ch.type==='lavender'?45:37;
 for(let k=0;k<4;k++)line(u=>[414+(u-.5)*(196-k*28),156-height*Math.sin(Math.PI*u)*(.85-k*.14)-k*10+14*Math.sin(u*2*Math.PI)],60);
 ctx.globalAlpha=.46;ctx.setLineDash([4,4]);line(u=>[308+u*218,156]);line(u=>[414,44+u*135]);ctx.setLineDash([]);
 ctx.fillStyle='#777a6e';ctx.font='16px Georgia';ctx.globalAlpha=.8;ctx.fillText('Plan',124,224);ctx.fillText('Section',389,224);ctx.globalAlpha=1;
}
