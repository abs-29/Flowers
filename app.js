'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const total=CHAPTERS.length, roman=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
 const book=$('book'), chapter=$('chapter'), latin=$('latin'), flowerName=$('flowerName'), epigraph=$('epigraph'), desc=$('description'), geometry=$('geometry'), motion=$('motion'), folio=$('folio'), plate=$('plateNumber'), plateTitle=$('plateTitle');
 const prev=$('prev'), next=$('next'), corner=$('cornerNext'), indexToggle=$('indexToggle'), indexPanel=$('indexPanel'), indexClose=$('indexClose'), indexList=$('indexList'), progress=$('pageProgress'), status=$('screenReaderStatus');
 const renderer=new BotanicalRenderer($('flowerCanvas'),$('atmosphere'),$('fallback'));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let current=0, busy=false, paused=false, glyph=true;
 const fmt=n=>String(n+1).padStart(2,'0');
 const slug=ch=>ch.name.toLowerCase();
 function setText(i){
  const c=CHAPTERS[i];chapter.textContent='CHAPTER '+roman[i];latin.textContent=c.latin;flowerName.textContent=c.name;epigraph.textContent=c.line;desc.textContent=c.description;geometry.textContent=c.geometry;motion.textContent=c.motion;folio.textContent=fmt(i);
 }
 function setArtwork(i){
  const c=CHAPTERS[i];document.documentElement.style.setProperty('--accent',c.accent);document.documentElement.style.setProperty('--night',c.night);document.documentElement.style.setProperty('--aura',c.aura);
  plate.textContent='PLATE '+fmt(i);plateTitle.textContent=c.latin;
  $('flowerCanvas').setAttribute('aria-label','Animated procedural '+c.name+' illustration made of mathematical 3D surfaces.');
  renderer.load(c);if(paused)renderer.time=5.5;renderer.setPause(paused);renderer.setGlyph(glyph);
 }
 function controls(){
  $('currentPage').textContent=fmt(current);$('totalPages').textContent=String(total).padStart(2,'0');
  prev.disabled=busy||current===0;next.disabled=busy||current===total-1;corner.disabled=busy||current===total-1;
  for(const [i,b] of [...progress.children].entries()){b.classList.toggle('active',i===current);if(i===current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  for(const [i,b] of [...indexList.children].entries()){if(i===current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 }
 function setHash(i){history.replaceState(null,'','#'+slug(CHAPTERS[i]))}
 function makeArtFace(klass,src,c){
  const div=document.createElement('div');div.className='turn-face art '+klass;div.style.background='radial-gradient(ellipse at 50% 35%,'+c.night+',#09090c 75%)';
  const image=new Image();image.alt='';image.src=src;div.append(image);const text=document.createElement('span');text.style.cssText='position:absolute;left:7%;top:6%;font:9px Arial;letter-spacing:2px;color:#c6b9a9';text.textContent=c.latin;div.append(text);return div;
 }
 function makePaperFace(klass,clonedContent){
  const div=document.createElement('div');div.className='turn-face '+klass+' paper';
  if(clonedContent){const content=clonedContent.cloneNode(true);content.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));div.append(content)}
  return div;
 }
 function go(i,animate=true){
  i=Number(i);if(!Number.isInteger(i)||i<0||i>=total||i===current||busy)return;
  const from=current,forward=i>from,old=CHAPTERS[from];current=i;
  if(!animate||reduce){setArtwork(i);setText(i);controls();setHash(i);status.textContent=CHAPTERS[i].name+', chapter '+(i+1)+' of '+total;return}
  busy=true;controls();
  const sheet=document.createElement('div');sheet.className='turn-leaf '+(forward?'forward':'backward');sheet.setAttribute('aria-hidden','true');
  const mobile=window.matchMedia('(max-width: 720px)').matches;
  const oldPaper=$('leftPage').querySelector('.paper-content');
  const oldArt=renderer.snapshot();
  if(forward||mobile){
   sheet.append(makeArtFace('front',oldArt,old));const back=makePaperFace('back',null);sheet.append(back);
  }else{
   sheet.append(makePaperFace('front',oldPaper));sheet.append(makeArtFace('back',oldArt,CHAPTERS[i]));
  }
  book.append(sheet);
  setArtwork(i);setHash(i);
  let swapped=false;
  const swap=()=>{if(swapped)return;swapped=true;setText(i);
   if(forward&&!mobile){const back=sheet.querySelector('.back');const content=$('leftPage').querySelector('.paper-content').cloneNode(true);content.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));back.append(content)}
   if(!forward&&!mobile){const img=sheet.querySelector('.back img');if(img)img.src=renderer.snapshot()}
   book.classList.add('page-changing');
  };
  setTimeout(swap,mobile?245:420);
  let finished=false;
  const finish=()=>{if(finished)return;finished=true;swap();sheet.remove();book.classList.remove('page-changing');busy=false;controls();status.textContent=CHAPTERS[i].name+', chapter '+(i+1)+' of '+total};
  sheet.addEventListener('animationend',finish,{once:true});setTimeout(finish,1100);
 }
 for(let i=0;i<total;i++){
  const c=CHAPTERS[i],b=document.createElement('button');b.className='progress-dot';b.type='button';b.title=c.name;b.setAttribute('aria-label','Go to '+c.name);b.addEventListener('click',()=>go(i));progress.append(b);
  const item=document.createElement('button');item.type='button';item.className='index-item';item.style.setProperty('--swatch',c.accent);
  const n=document.createElement('span');n.className='number';n.textContent=fmt(i);const s=document.createElement('span');s.className='swatch';const title=document.createElement('strong');title.textContent=c.name;const indicator=document.createElement('small');indicator.textContent='↗';item.append(n,s,title,indicator);
  item.addEventListener('click',()=>{setIndex(false);go(i)});indexList.append(item);
 }
 function setIndex(open,focus=true){
  indexPanel.hidden=!open;indexToggle.setAttribute('aria-expanded',String(open));
  if(focus){if(open)indexClose.focus();else indexToggle.focus()}
 }
 indexToggle.addEventListener('click',()=>setIndex(indexPanel.hidden));indexClose.addEventListener('click',()=>setIndex(false));
 document.addEventListener('pointerdown',e=>{if(!indexPanel.hidden&&!indexPanel.contains(e.target)&&!indexToggle.contains(e.target))setIndex(false,false)});
 prev.addEventListener('click',()=>go(current-1));next.addEventListener('click',()=>go(current+1));corner.addEventListener('click',()=>go(current+1));
 $('replay').addEventListener('click',()=>{if(paused)setPaused(false);renderer.replay();status.textContent='Replaying '+CHAPTERS[current].name+' bloom'});
 function setPaused(p){paused=p;renderer.setPause(p);$('pause').setAttribute('aria-pressed',String(p));$('pause').innerHTML=p?'<span aria-hidden="true">▷</span> Resume':'<span aria-hidden="true">Ⅱ</span> Pause';$('modeLabel').textContent=p?'STILL STUDY':'LIVE STUDY'}
 $('pause').addEventListener('click',()=>setPaused(!paused));
 $('glyphMode').addEventListener('click',()=>{glyph=!glyph;renderer.setGlyph(glyph);$('glyphMode').setAttribute('aria-pressed',String(glyph))});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!indexPanel.hidden){setIndex(false);return}
  if(!indexPanel.hidden||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'){e.preventDefault();go(current+1)}
  else if(e.key==='ArrowLeft'){e.preventDefault();go(current-1)}
  else if(e.key==='Home'){e.preventDefault();go(0)}
  else if(e.key==='End'){e.preventDefault();go(total-1)}
 });
 let touch=null;
 book.addEventListener('touchstart',e=>{if(e.touches.length===1)touch={x:e.touches[0].clientX,y:e.touches[0].clientY};else touch=null},{passive:true});
 book.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.4)go(current+(dx<0?1:-1))},{passive:true});
 book.addEventListener('touchcancel',()=>touch=null,{passive:true});
 document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();go(0)});
 let initial=CHAPTERS.findIndex(c=>slug(c)===location.hash.slice(1).toLowerCase());current=initial>=0?initial:0;
 setText(current);setArtwork(current);controls();
 window.addEventListener('hashchange',()=>{const i=CHAPTERS.findIndex(c=>slug(c)===location.hash.slice(1).toLowerCase());if(i>=0)go(i,false)});
})();
