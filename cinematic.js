/* Volume VII: reference artwork, photographed-detail image-space choreography.
   The actual authored concept images are the texture source. No simplified
   geometry is substituted for them. Each plate has a distinct motion field. */
'use strict';
(() => {
const ids=['rose','spider-lily','koi','moonflower','jellyfish','phoenix','sakura','lavender','butterfly','lotus-koi'];
const cache=new Map();
const variants={rose:{0:'rose-velvet'},moonflower:{0:'moonflower-velvet',1:'moonflower-ascii',2:'moonflower-lace'}};
const variantKey=(id,mode)=>variants[id]?.[mode]||id;
const valid=[...ids,...Object.values(variants).flatMap(Object.values)];
const url=id=>'./assets/art/'+id+'.webp';
function load(id){
  if(!valid.includes(id))return Promise.reject(Error('Unknown cinematic plate'));
  if(cache.has(id))return cache.get(id).promise;
  const img=new Image(), entry={img,ready:false};
  entry.promise=new Promise((resolve,reject)=>{
    img.onload=()=>{entry.ready=true;resolve(img)};
    img.onerror=()=>{cache.delete(id);reject(Error('Artwork unavailable: '+id))};
    img.decoding='async';img.src=url(id);
  });
  cache.set(id,entry);return entry.promise;
}
function get(id,mode=4){const item=cache.get(variantKey(id,mode));return item?.ready?item.img:cache.get(id)?.ready?cache.get(id).img:null;}
async function prepare(id){
  const img=await load(id);
  await FormationCache.prepare(id,img);
  // Alternate styles begin precomputing without delaying the first plate.
  for(const v of Object.values(variants[id]||{}))load(v).then(im=>FormationCache.prepare(v,im)).catch(()=>{});
  return img;
}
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
uniform sampler2D uFormation;
uniform float uBuild;
uniform sampler2D uGlyphTex;
uniform vec2 uResolution;
uniform float uPhotoMode;
uniform float uPixel;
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
  float M=uMotion*smoothstep(8.18,8.60,t);
  float motionTime=t*.78;
  vec2 base=(vUv-.5-uPan)/max(uFrame*uZoom,vec2(.01))+.5;
  vec4 schedule=texture2D(uFormation,clamp(base,vec2(.0001),vec2(.9999)));
  float land=(schedule.r*.99610895+schedule.g*.00389105)*8.4;
  float arrived=mix(1.,smoothstep(land-.065,land+.14,t),uBuild);
  // Most pixels are not yet present in the early cloud. Skip the expensive
  // mature material shader on those fragments, including photo edges.
  if(uBuild>.5&&t<6.45&&(arrived<.001||base.x<-.012||base.x>1.012||base.y<-.012||base.y>1.012)){
    gl_FragColor=vec4(.013,.018,.023,1.);return;
  }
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
    p=rotate2(p,M*ring*(.24*sin(t*.69)+.048*sin(t*1.74)));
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
  vec2 cover=uFrame/min(uFrame.x,uFrame.y);
  vec2 cp=(vUv-.5)/cover+.5;
  // Large, low-frequency soft light from a cover-fit sample: no repeated
  // edge-column streaks or stretched image edges on the tall mount.
  vec3 surround=(src(cp+vec2(.22,.12))+src(cp-vec2(.22,.12))+src(cp+vec2(-.22,.12))+src(cp-vec2(-.22,.12))+src(cp+vec2(.0,.25))+src(cp-vec2(.0,.25))+src(cp+vec2(.28,0.))+src(cp-vec2(.28,0.)))*.125;
  float halo=exp(-pow((vUv.y-.5)*2.6,2.));
  vec3 matte=surround*(.085+.11*halo)+vec3(.009,.013,.017);
  col*=1.+M*(light+caustic);
  col+=M*tint*max(0.,light)*lum(col)*.13;
  if(uPhotoMode>.5&&uPhotoMode<1.5){
    // Reference-derived ASCII: readable, screen-aligned glyphs sampled at
    // cell centres. Dark background remains genuinely dark.
    float cellSize=max(4.4,5.3*uPixel);
    vec2 cells=vUv*uResolution/cellSize;
    vec2 cellCenter=(floor(cells)+.5)*cellSize/uResolution;
    vec2 cellQ=q+(cellCenter-vUv)/max(uFrame*uZoom,vec2(.01));
    vec3 cc=src(cellQ);
    float l=pow(lum(cc),.68);
    float level=floor(clamp(l*16.,0.,15.99));
    vec2 glyphUv=(vec2(level,mod(floor(cells.y),2.))+fract(cells))/vec2(16.,2.);
    float ink=smoothstep(.16,.58,texture2D(uGlyphTex,glyphUv).r);
    col=vec3(.84,.91,.89)*ink*clamp(l*1.55,0.,1.);
    matte*=.24;
  }else if(uPhotoMode>1.5&&uPhotoMode<2.5){
    // Crystal: optical contours and a fine triangular lattice follow the
    // *original photograph* rather than a low-poly flower silhouette.
    vec2 px=vec2(.0025);
    float e=length(vec2(lum(src(q+vec2(px.x,0.)))-lum(src(q-vec2(px.x,0.))),lum(src(q+vec2(0.,px.y)))-lum(src(q-vec2(0.,px.y)))));
    float brightness=lum(col);
    vec2 g=q*vec2(27.,21.);
    float dx=abs(fract(g.x+.5)-.5),dy=abs(fract(g.y+.5)-.5),dd=abs(fract(g.x+g.y+.5)-.5);
    float lattice=1.-smoothstep(.013,.056,min(dx,min(dy,dd)));
    float mask=smoothstep(.055,.27,brightness+max(col.r,max(col.g,col.b))*.22);
    float contour=smoothstep(.013,.13,e);
    vec3 crystal=mix(vec3(.42,.60,.82),vec3(.95,.86,.74),clamp(brightness*1.4,0.,1.));
    col=col*.18+crystal*(contour*.68+lattice*.21*mask)*(.75+.25*sin(q.y*10.-t*.83));
    matte*=.34;
  }else if(uPhotoMode<.5){
    // Velvet: deeper creases and rich natural color, no neon edge wash.
    col=pow(max(col,vec3(0.)),vec3(1.16))*1.10;
  }
  // A reference pixel does not exist on the canvas until its scheduled
  // atom arrives. Nearest-sampled 16-bit map, exactly aligned to source UV.
  // Source-derived ambient colour is withheld until the surrounding scene
  // is assembled. No full-picture fade or ghost of a finished artwork.
  matte=mix(vec3(.013,.018,.023),matte,mix(1.,smoothstep(6.45,8.2,t),uBuild));
  col=mix(matte,col,visible*arrived);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;

const particleVS = `
precision highp float;
attribute vec2 aTarget;
attribute vec4 aInfo;
attribute vec2 aAnchor;
attribute vec3 aRGB;
uniform vec2 uFrame;
uniform vec2 uPan;
uniform float uZoom;
uniform float uTime;
uniform float uPixel;
varying vec3 vColor;
varying float vAlpha;
varying float vSettle;
const float PI=3.14159265;
void main(){
  float launch=aInfo.x,land=aInfo.y,seed=aInfo.z,group=aInfo.w;
  // Each pixel has its own flight. Sparse early seeds show the waiting cloud;
  // the remaining particles begin just before their object-specific launch.
  if(uTime>land+.16||(uTime<launch-.48&&seed>.024)){
    gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;
    vAlpha=0.;vColor=vec3(0.);vSettle=0.;return;
  }
  float p=clamp((uTime-launch)/max(.1,land-launch),0.,1.);
  float e=p*p*(3.-2.*p);
  float a=seed*6.283185+group*.739;
  vec2 dir=vec2(cos(a),sin(a));
  float rad=.17+fract(seed*7.413)*.53;
  vec2 origin=clamp(aAnchor+dir*vec2(rad,rad*.94),vec2(-.16),vec2(1.16));
  // Spiral transport, decelerating to the exact texel centre. Its tangent
  // and depth pulse are deterministic; scrubbing backwards is reversible.
  float sweep=sin(PI*p)*(1.-p)*(.19+.13*seed);
  vec2 arc=vec2(-dir.y,dir.x)*sweep;
  vec2 hover=vec2(sin(uTime*1.8+seed*20.),cos(uTime*1.3+seed*19.))*.016*(1.-e);
  vec2 q=mix(origin,aTarget,e)+arc+hover;
  vec2 screen=(q-.5)*uFrame*uZoom+.5+uPan;
  gl_Position=vec4(screen.x*2.-1.,1.-screen.y*2.,0.,1.);
  gl_PointSize=max(1.15,uPixel*(mix(2.20,1.20,e)+.66*fract(seed*17.4)*(1.-e)));
  float ready=smoothstep(launch-.48,launch+.08,uTime);
  float waiting=(seed<.024?.24:0.)*(1.-ready);
  float settled=1.-smoothstep(land-.06,land+.135,uTime);
  vAlpha=(ready*.75+waiting)*settled;
  // Bright scattered atoms carry the actual source hue. They lose their
  // temporary luminance boost precisely as they reach the source pixel.
  vec3 vivid=max(aRGB,vec3(.025));
  vColor=mix(clamp(vivid*1.75+normalize(vivid+.08)*.12,0.,1.),aRGB,e);
  vSettle=e;
}
`;
const particleFS = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
varying float vSettle;
void main(){
  vec2 p=gl_PointCoord-.5;
  float r=length(p);
  float core=1.-smoothstep(.19,.50,r);
  float rim=1.-smoothstep(.34,.70,r);
  float a=(core*.88+rim*.12)*vAlpha;
  gl_FragColor=vec4(vColor,a);
}
`;

class CinematicRenderer {
  constructor(gl,disableAttributes,link){
    this.gl=gl; this.disableAttributes=disableAttributes;this.textures=new Map();this.formationGPU=new Map();this.pending=new Set();
    this.particleProgram=link(gl,particleVS,particleFS);
    this.pAttrs={};for(const n of ['aTarget','aInfo','aAnchor','aRGB'])this.pAttrs[n]=gl.getAttribLocation(this.particleProgram,n);
    this.pUniform={};for(const n of ['uFrame','uPan','uZoom','uTime','uPixel'])this.pUniform[n]=gl.getUniformLocation(this.particleProgram,n);
    this.program=link(gl,photoVS,photoFS);
    this.pos=gl.getAttribLocation(this.program,'aQuad');
    this.u={};for(const n of ['uImage','uFormation','uBuild','uGlyphTex','uResolution','uPhotoMode','uPixel','uFrame','uPan','uTime','uZoom','uScene','uMotion'])this.u[n]=gl.getUniformLocation(this.program,n);
    this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  }
  texture(key,img){
    const gl=this.gl;
    if(this.textures.has(key)){const hit=this.textures.get(key);this.textures.delete(key);this.textures.set(key,hit);return hit;}
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.textures.set(key,tex);
    while(this.textures.size>4){const key=this.textures.keys().next().value;gl.deleteTexture(this.textures.get(key));this.textures.delete(key);}
    return tex;
  }
  formation(key,item){
    const gl=this.gl;
    if(this.formationGPU.has(key)){const hit=this.formationGPU.get(key);this.formationGPU.delete(key);this.formationGPU.set(key,hit);return hit;}
    const map=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,item.width,item.height,0,gl.RGBA,gl.UNSIGNED_BYTE,item.mask);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.bufferData(gl.ARRAY_BUFFER,item.data,gl.STATIC_DRAW);
    const entry={map,vbo,count:item.count};this.formationGPU.set(key,entry);
    while(this.formationGPU.size>3){const k=this.formationGPU.keys().next().value,p=this.formationGPU.get(k);gl.deleteTexture(p.map);gl.deleteBuffer(p.vbo);this.formationGPU.delete(k);}
    return entry;
  }
  drawParticles(entry,frame,pan,zoom,t,pixel){
    const gl=this.gl;
    if(t>=FormationData.ASSEMBLY_END+.02)return;
    gl.useProgram(this.particleProgram);gl.bindBuffer(gl.ARRAY_BUFFER,entry.vbo);
    const stride=FormationData.STRIDE*4;
    for(const [name,size,offset] of [['aTarget',2,0],['aInfo',4,8],['aAnchor',2,24],['aRGB',3,32]]){
      const a=this.pAttrs[name];if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,stride,offset);}
    }
    const u=this.pUniform;gl.uniform2f(u.uFrame,frame[0],frame[1]);gl.uniform2f(u.uPan,pan[0],pan[1]);
    gl.uniform1f(u.uZoom,zoom);gl.uniform1f(u.uTime,t);gl.uniform1f(u.uPixel,pixel);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,0,entry.count);
    gl.disable(gl.BLEND);
    for(const a of Object.values(this.pAttrs))if(a>=0)gl.disableVertexAttribArray(a);
  }
  draw(ch,w,h,t,zoom,pan,motion,mode,glyph,pixel,onReady){
    const img=get(ch.id,mode);if(!img||w<2||h<2)return false;
    const gl=this.gl;gl.viewport(0,0,w,h);
    const key=variantKey(ch.id,mode),special=key!==ch.id&&cache.get(key)?.ready,actualKey=special?key:ch.id;
    let entry=this.formationGPU.get(actualKey);
    if(!entry){
      const data=FormationCache.get(actualKey);
      if(data){gl.activeTexture(gl.TEXTURE2);entry=this.formation(actualKey,data);}
      else{
        if(!this.pending.has(actualKey)){this.pending.add(actualKey);FormationCache.prepare(actualKey,img).then(()=>onReady?.()).catch(console.warn).finally(()=>this.pending.delete(actualKey));}
        gl.clearColor(.013,.018,.023,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return true;
      }
    }
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    for(const attr of this.disableAttributes)if(attr>=0)gl.disableVertexAttribArray(attr);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    gl.enableVertexAttribArray(this.pos);gl.vertexAttribPointer(this.pos,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.texture(actualKey,img));
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,glyph);
    gl.uniform1i(this.u.uGlyphTex,1);gl.uniform2f(this.u.uResolution,w,h);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,entry.map);gl.uniform1i(this.u.uFormation,2);
    gl.uniform1f(this.u.uBuild,motion?1:0);
    gl.uniform1f(this.u.uPhotoMode,special?4:mode);gl.uniform1f(this.u.uPixel,pixel);
    gl.activeTexture(gl.TEXTURE0);
    const f=fit(w,h,img);gl.uniform2f(this.u.uFrame,f[0],f[1]);
    gl.uniform2f(this.u.uPan,pan[0],pan[1]);
    gl.uniform1f(this.u.uZoom,zoom);gl.uniform1f(this.u.uTime,Math.min(t,10000));
    gl.uniform1f(this.u.uScene,ids.indexOf(ch.id));gl.uniform1f(this.u.uMotion,motion?1:0);
    gl.uniform1i(this.u.uImage,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.disableVertexAttribArray(this.pos);
    if(motion)this.drawParticles(entry,f,pan,zoom,t,pixel);
    gl.enable(gl.DEPTH_TEST);return true;
  }
}
window.CinematicPlates={load,prepare,get,url,paint,ids,fit,variantKey};
window.CinematicRenderer=CinematicRenderer;
})();
