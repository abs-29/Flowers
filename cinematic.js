/* Volume VII: reference artwork, photographed-detail image-space choreography.
   The actual authored concept images are the texture source. No simplified
   geometry is substituted for them. Each plate has a distinct motion field. */
'use strict';
(() => {
const ids=['rose','spider-lily','koi','moonflower','jellyfish','phoenix','sakura','lavender','butterfly','lotus-koi'];
const cache=new Map();
const url=id=>'./assets/art/'+id+'.webp';
function load(id){
  if(!ids.includes(id))return Promise.reject(Error('Unknown cinematic plate'));
  if(cache.has(id))return cache.get(id).promise;
  const img=new Image(), entry={img,ready:false};
  entry.promise=new Promise((resolve,reject)=>{
    img.onload=()=>{entry.ready=true;resolve(img)};
    img.onerror=()=>{cache.delete(id);reject(Error('Artwork unavailable: '+id))};
    img.decoding='async';img.src=url(id);
  });
  cache.set(id,entry);return entry.promise;
}
function get(id){const item=cache.get(id);return item?.ready?item.img:null;}
function fit(w,h,img){
  // Optically preserve the whole wide composition; no stretching. Square
  // plates almost fill the portrait frame, with only slight edge cropping.
  const a=w/h,b=img.naturalWidth/img.naturalHeight;
  const z=b>1.2?1.055:1.04;
  return [Math.min(1,a/b)*b/a*z,Math.min(1,a/b)*z];
}
function paint(ctx,img,x,y,w,h,t=6.2,pan=[0,0],zoom=1){
  if(!img||!w||!h)return false;
  const [fx,fy]=fit(w,h,img);
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  const bg=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,h*.7);
  bg.addColorStop(0,'#141719');bg.addColorStop(1,'#040609');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  // Safe, low-cost 2D fallback; preserve original colors and composition.
  const reveal=.58+.42*Math.min(1,Math.max(0,t)/1.8);
  const dw=w*fx*zoom,dh=h*fy*zoom;
  ctx.globalAlpha=reveal;
  ctx.drawImage(img,(w-dw)*.5+pan[0]*w*.13,(h-dh)*.5+pan[1]*h*.13,dw,dh);
  ctx.restore();return true;
}
const photoVS = `
attribute vec2 aQuad;
varying vec2 vUv;
void main(){vUv=vec2(aQuad.x*.5+.5,.5-aQuad.y*.5);gl_Position=vec4(aQuad,0.,1.);}
`;
const photoFS = `
precision mediump float;
uniform sampler2D uImage;
uniform vec2 uFrame;
uniform vec2 uPan;
uniform float uTime;
uniform float uZoom;
uniform float uScene;
uniform float uMotion;
varying vec2 vUv;
const float PI=3.14159265;
float bell(vec2 p,vec2 c,vec2 radius){vec2 d=(p-c)/radius;return exp(-dot(d,d)*1.6);}
float linewave(float v,float t){return sin(v*21.0+t)*.54+sin(v*37.0-t*.73)*.32;}
vec2 rotate2(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c)*p;}
vec2 relax(vec2 p,vec2 c,vec2 radius,float force){return (p-c)*bell(p,c,radius)*force;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.8545);}
vec3 src(vec2 p){return texture2D(uImage,clamp(p,vec2(.001),vec2(.999))).rgb;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}

void main(){
  float t=uTime;
  float intro=smoothstep(0.,2.5,t);
  float M=uMotion;
  float motionTime=t*.78;
  vec2 base=(vUv-.5-uPan)/max(uFrame*uZoom,vec2(.01))+.5;
  vec2 q=base;
  float sway=sin(t*.96);
  vec3 reference=src(q);
  float red=max(0.,reference.r-reference.g);
  float green=max(0.,reference.g-reference.r);
  float blue=max(0.,reference.b-reference.r);
  float highlights=lum(reference);
  float caustic=0.;
  float light=0.;
  vec3 tint=vec3(1.,.85,.66);

  if(uScene<.5){
    // Rose: separate, soft radial breathing fields over the visible rosettes,
    // with a slower satin-ribbon shift. The authored petals stay detailed.
    q+=M*relax(q,vec2(.35,.29),vec2(.39,.36),.035*sin(t*1.1));
    q+=M*relax(q,vec2(.64,.43),vec2(.36,.4),.044*sin(t*.9+.7));
    q.x+=M*.012*sin(t*.62+q.y*5.)*bell(q,vec2(.49,.82),vec2(.7,.23));
    light=.13*sin(t*.8+q.x*4.)*red; tint=vec3(1.,.38,.34);
  }else if(uScene<1.5){
    // Spider lily: flower head bends above the anchored stem; rain ripples
    // remain concentrated at the waterline, not across the petals.
    float head=bell(q,vec2(.68,.31),vec2(.55,.42));
    q.x+=M*.023*sway*head;q.y+=M*.010*sin(t*1.12+q.x*4.)*head;
    float water=smoothstep(.60,.9,q.y);
    q.x+=M*.009*water*linewave(q.y,t*2.1);
    q.y+=M*.006*water*sin(q.x*25.+q.y*16.-t*2.4);
    caustic=water*.036*sin(q.x*37.+q.y*50.-t*2.5);tint=vec3(1.,.36,.28);
  }else if(uScene<2.5){
    // Koi: ring movement bends the paired fish together in a curved pond
    // rather than shifting independently disconnected fins.
    vec2 p=q-.5; p.x*=1.48;float r=length(p);
    float ring=exp(-pow((r-.37)/.28,2.));
    p=rotate2(p,M*ring*(.13*sin(t*.69)+.035*sin(t*1.74)));
    q=vec2(p.x/1.48,p.y)+.5;
    q.x+=M*.011*sin(q.y*16.+t*2.4)*ring;
    q.y+=M*.009*sin(q.x*19.-t*1.8)*ring;
    float water=1.-smoothstep(.014,.12,red+max(0.,reference.r-reference.b)*.5);
    caustic=.055*water*sin(q.x*48.+sin(q.y*20.+t)*2.5+t*2.)*sin(q.y*39.+t*.93);
    light=.10*sin(q.y*5.5-t*1.3)*highlights;tint=vec3(.88,.94,1.);
  }else if(uScene<3.5){
    // Moonflower: the translucent chalice slowly opens from its glowing throat.
    vec2 c=vec2(.67,.47);
    q+=M*relax(q,c,vec2(.49,.47),.078*(1.-intro)+.021*sin(t*1.1));
    q.x+=M*.008*sin(t*.78+q.y*4.)*bell(q,vec2(.73,.48),vec2(.38,.51));
    light=(.15+.10*sin(t*1.05))*bell(q,c,vec2(.24,.21))*highlights;
    tint=vec3(1.,.87,.58);
  }else if(uScene<4.5){
    // The translucent bell pulses as its tentacles lag behind, with depth
    // conveyed by blue/pink light and different phase speeds.
    vec2 c=vec2(.35,.25);
    float pulse=sin(t*1.85);
    q+=M*relax(q,c,vec2(.42,.34),.052*pulse);
    float tent=smoothstep(.27,.78,q.y);
    q.x+=M*tent*.038*sin(q.y*10.-t*1.6+q.x*5.);
    q.y+=M*.016*sin(t*.85)*bell(q,vec2(.52,.52),vec2(.48,.6));
    light=.13*sin(t*1.85-q.y*4.)*highlights;tint=vec3(.53,.86,1.);
  }else if(uScene<5.5){
    // Phoenix: directional feather flex around a steadier head and chest.
    float wing=bell(q,vec2(.20,.26),vec2(.38,.36))+bell(q,vec2(.85,.48),vec2(.28,.32));
    q.y+=M*.029*sin(t*1.8-q.x*6.)*wing;
    q.x+=M*.011*sin(t*1.8+q.y*4.)*wing;
    float tail=bell(q,vec2(.23,.83),vec2(.5,.32));
    q.x+=M*.035*sin(t*2.2-q.y*8.)*tail;
    light=.20*(.55+.45*sin(t*3.1-q.y*13.+q.x*7.))*red;tint=vec3(1.,.44,.10);
  }else if(uScene<6.5){
    // Sakura: anchored main branch, staggered blossom clusters in a breeze.
    float branch=bell(q,vec2(.53,.39),vec2(.62,.43));
    q.y+=M*.012*sin(t*.9+q.x*7.)*branch;
    q.x+=M*.010*sin(t*1.2+q.y*8.)*branch*red;
    light=.09*sin(t*.65+q.x*5.)*highlights;tint=vec3(.92,.77,.91);
  }else if(uScene<7.5){
    // Lavender: stems bend about their base, micro florets oscillate in phase.
    float tips=1.-smoothstep(.18,.83,q.y);
    q.x+=M*.028*tips*sin(t*.92+q.x*5.+q.y*2.);
    q.y+=M*.009*tips*sin(t*1.13+q.x*6.);
    light=.085*sin(t*.8+q.y*7.)*highlights;tint=vec3(.64,.50,1.);
  }else if(uScene<8.5){
    // Morpho: subtle opening and wing iridescence, anchored along its body.
    vec2 c=vec2(.51,.54);
    float outer=pow(clamp(abs(q.x-c.x)*2.1,0.,1.),1.1)*bell(q,c,vec2(.8,.65));
    q.x+=M*(q.x-c.x)*outer*.065*sin(t*1.7);
    q.y+=M*.017*outer*sin(t*1.7+q.x*5.);
    light=.24*(.35+.65*sin(t*1.48+q.x*5.5))*blue;tint=vec3(.26,.83,1.);
  }else{
    // Sanctuary: pollen core and water have independent motion fields;
    // koi, reflections and pads sway with the flowing surface.
    float water=smoothstep(.014,.098,blue+green);
    q.x+=M*.014*water*linewave(q.y,t*1.55);
    q.y+=M*.008*water*sin(q.x*27.-t*1.9);
    q+=M*relax(q,vec2(.35,.36),vec2(.31,.3),.027*sin(t*.95));
    caustic=.047*water*sin(q.x*43.+sin(q.y*32.+t)*1.9+t*1.7)*sin(q.y*32.-t*1.2);
    light=.10*sin(t*.75+q.x*4.)*red;tint=vec3(.85,1.,.85);
  }
  // Full-resolution original panel; an edge-aware dark matte extends the
  // original palette into tall book pages without stretching the image.
  vec3 col=src(q);
  float edge=min(min(base.x,1.-base.x),min(base.y,1.-base.y));
  float visible=smoothstep(-.012,.025,edge);
  vec2 cp=clamp(base,vec2(.12),vec2(.88));
  vec3 surround=(src(cp+vec2(.12,.0))+src(cp-vec2(.12,.0))+src(cp+vec2(.0,.12))+src(cp-vec2(.0,.12)))*.25;
  float halo=exp(-pow((vUv.y-.5)*2.6,2.));
  vec3 matte=surround*(.095+.10*halo)+vec3(.012,.016,.020);
  col*=1.+M*(light+caustic);
  col+=M*tint*max(0.,light)*lum(col)*.13;
  float reveal=.53+.47*smoothstep(0.,1.9,t);
  // Deep, subtle photographic lighting reveal, not an artificial neon shader.
  col*=reveal;
  col=mix(matte,col,visible);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;

class CinematicRenderer {
  constructor(gl,disableAttributes,link){
    this.gl=gl; this.disableAttributes=disableAttributes;this.textures=new Map();
    this.program=link(gl,photoVS,photoFS);
    this.pos=gl.getAttribLocation(this.program,'aQuad');
    this.u={};for(const n of ['uImage','uFrame','uPan','uTime','uZoom','uScene','uMotion'])this.u[n]=gl.getUniformLocation(this.program,n);
    this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  }
  texture(ch,img){
    const gl=this.gl;
    if(this.textures.has(ch.id)){const hit=this.textures.get(ch.id);this.textures.delete(ch.id);this.textures.set(ch.id,hit);return hit;}
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.textures.set(ch.id,tex);
    while(this.textures.size>4){const key=this.textures.keys().next().value;gl.deleteTexture(this.textures.get(key));this.textures.delete(key);}
    return tex;
  }
  draw(ch,w,h,t,zoom,pan,motion){
    const img=get(ch.id);if(!img||w<2||h<2)return false;
    const gl=this.gl;gl.viewport(0,0,w,h);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    for(const attr of this.disableAttributes)if(attr>=0)gl.disableVertexAttribArray(attr);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.enableVertexAttribArray(this.pos);gl.vertexAttribPointer(this.pos,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture(ch,img));
    const f=fit(w,h,img);gl.uniform2f(this.u.uFrame,f[0],f[1]);
    gl.uniform2f(this.u.uPan,pan[0],pan[1]);
    gl.uniform1f(this.u.uZoom,zoom);gl.uniform1f(this.u.uTime,Math.min(t,10000));
    gl.uniform1f(this.u.uScene,ids.indexOf(ch.id));gl.uniform1f(this.u.uMotion,motion?1:0);
    gl.uniform1i(this.u.uImage,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.enable(gl.DEPTH_TEST);return true;
  }
}
window.CinematicPlates={load,get,url,paint,ids,fit};
window.CinematicRenderer=CinematicRenderer;
})();
