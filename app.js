/* Herbarium of Light — Vol. VI Master Book Controller.
   Connects High-Density 3D WebGL Worker Engine + Curved 3D Hardcover Page Flip,
   Hover Corner Peel, Drag-to-Turn, Bloom Scrubber, and Showcase Tour. */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const total = CHAPTERS.length;
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const fmt = n => String(n + 1).padStart(2, '0');
  const clampVal = (v, a, b) => Math.max(a, Math.min(b, v));

  const book = $('book');
  const chapterEl = $('chapter');
  const specimenTag = $('specimenTag');
  const latinEl = $('latin');
  const flowerNameEl = $('flowerName');
  const epigraphEl = $('epigraph');
  const descEl = $('description');
  const formulaEl = $('formula');
  const geometryEl = $('geometry');
  const motionEl = $('motion');
  const folioEl = $('folio');
  const plateEl = $('plateNumber');
  const plateTitleEl = $('plateTitle');

  const prevBtn = $('prev');
  const nextBtn = $('next');
  const cornerBtn = $('cornerNext');
  const indexToggle = $('indexToggle');
  const indexPanel = $('indexPanel');
  const indexClose = $('indexClose');
  const indexList = $('indexList');
  const progress = $('pageProgress');
  const statusEl = $('screenReaderStatus');
  const autoTourBtn = $('autoTour');

  const timelineTrack = $('timelineTrack');
  const timelineFill = $('timelineFill');
  const timelineThumb = $('timelineThumb');
  const phaseLabel = $('phaseLabel');

  const modeBtns = [...document.querySelectorAll('.mode-btn')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => matchMedia('(max-width: 780px)').matches;
  const BLOOM_SPAN = FormationData.DURATION;

  const renderer = new BotanicalRenderer(
    $('flowerCanvas'),
    $('atmosphere'),
    $('backdrop'),
    $('fallback')
  );
  const flipper = new BookPageFlip($('flipCanvas'), book);
  const snapCanvas = document.createElement('canvas');

  let current = 0;
  let busy = false;
  let paused = false;
  let mode = 4; /* Cinematic reference; 3D studies remain available */
  flipper.cinematic=true;flipper.photoMode=mode;
  let autoTour = false;
  let tourTimer = null;
  let scrubbing = false;
  let peelState = null;
  let previewToken=0, activePointer=false, hoverIntent=false, tourDeadline=0, previewJob=false;
  const previews=new Map();
  const cinematicCopy=[
    ['Velvet crimson roses, satin ribbon and intricate folds caught in a soft, directional studio light.','Petal breathing · Satin movement'],
    ['A scarlet spider lily with translucent filaments and dew, reflected in rippling midnight water.','Wind-bent filaments · Water ripples'],
    ['Gold and pearl-silver koi turn through teal water, shimmering scales and finely ribbed veil tails.','Curved swimming · Caustic light'],
    ['A delicate, luminous trumpet opens toward the moon, revealing fine translucent veins and a warm inner glow.','Petal opening · Moonlit breath'],
    ['A crystalline blue jellyfish descends through the deep, with translucent magenta tentacles and drifting plankton.','Bell pulse · Tentacle drift'],
    ['Copper and scarlet feather layers surround a luminous firebird, suspended amid drifting embers.','Feather flex · Ember ascent'],
    ['Moonlight washes a diagonal cherry branch, delicate pink blossoms, dark bark and drifting petals.','Breeze-driven blossoms · Falling petals'],
    ['Purple florets, natural stems and a woven linen tie form a finely detailed botanical still life.','Stem sway · Floret movement'],
    ['A vivid blue Morpho rests on a rain-dotted leaf, with detailed wing veins and iridescent color.','Wing flex · Iridescent shimmer'],
    ['Pink lotus blossoms and round wet lily pads hover over a teal koi pond, lit by moving reflections.','Water caustics · Lotus breath']
  ];
  function referenceThumb(i){
    const item=indexList.children[i]?.querySelector('.index-thumb');
    if(item){item.style.backgroundImage='url("'+CinematicPlates.url(CHAPTERS[i].id)+'")';item.classList.add('ready');}
  }
  function modePresentation(){
    const isPhoto=mode!==3;
    book.classList.toggle('cinematic-mode',isPhoto);
    document.querySelector('.plate-hint').textContent=isPhoto?'Drag to pan · Turn at edge':'Drag to orbit · Turn at edge';
    $('artStage').setAttribute('aria-label',isPhoto?'Pixel-by-pixel animated construction. Arrow keys pan; plus and minus zoom.':'Interactive 3D sculpture. Arrow keys orbit; plus and minus zoom.');
  }
  const idle=(fn)=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:400}):setTimeout(fn,40);
  const reduceQuery=matchMedia('(prefers-reduced-motion: reduce)');
  const thumbFor=(i,vertices)=>{
    const c=CHAPTERS[i];
    if(!previews.has(c.id))previews.set(c.id,makeGeometryPreview(c,vertices));
    const cv=previews.get(c.id);
    const thumb=indexList.children[i]?.querySelector('.index-thumb');
    if(thumb)referenceThumb(i);
    return cv;
  };
  function showPreview(i,vertices){
    const p=$('introPreview');if(mode!==3){p.hidden=true;referenceThumb(i);return;}
    const cv=thumbFor(i,vertices);
    p.width=cv.width;p.height=cv.height;p.getContext('2d').drawImage(cv,0,0);p.hidden=false;
    p.style.opacity='.30';
  }
  function cacheCurrent(){
    if(busy||renderer.turning||!renderer.ch||renderer.ch.id!==CHAPTERS[current].id)return;
    if(renderer.captureFullPlate(snapCanvas,current)){
      flipper.cachePlateSnapshot(CHAPTERS[current].id,snapCanvas);
      const thumb=indexList.children[current]?.querySelector('.index-thumb');
      if(thumb)referenceThumb(current);
    }
  }
  renderer.onMatureFrame=()=>idle(cacheCurrent);
  async function populateIndex(){
    if(previewJob)return;previewJob=true;
    try{for(let i=0;i<total;i++){referenceThumb(i);CinematicPlates.load(CHAPTERS[i].id).catch(()=>{});}}
    finally{previewJob=false;}
  }

  function applyTheme(i) {
    const c = CHAPTERS[i];
    const root = document.documentElement.style;
    root.setProperty('--accent', c.accent);
    root.setProperty('--night', c.night);
    root.setProperty('--aura', c.aura);
    plateEl.textContent = `PLATE ${fmt(i)} · ${c.category}`;
    plateTitleEl.textContent = c.latin;
  }

  function setText(i) {
    const c = CHAPTERS[i];
    chapterEl.textContent = `CHAPTER ${roman[i]} · ${c.category}`;
    specimenTag.textContent = `NO. ${fmt(i)} / ${String(total).padStart(2, '0')}`;
    latinEl.textContent = c.latin;
    flowerNameEl.textContent = c.name;
    flowerNameEl.classList.toggle('long-title', c.name.length > 14);
    epigraphEl.textContent = c.line;
    const detail=mode!==3?cinematicCopy[i]:[c.description,c.motion];
    descEl.textContent = detail[0];
    formulaEl.textContent = c.formula;
    geometryEl.textContent = c.geometry;
    motionEl.textContent = detail[1];
    folioEl.textContent = fmt(i);
    sketchStudy($('botanicalStudy'), c);
    $('notesDescription').textContent=detail[0];
    $('notesFormula').textContent=c.formula;
    $('notesGeometry').textContent=c.geometry;
    $('notesMotion').textContent=detail[1];
    sketchStudy($('notesStudy'),c);
    renderer.canvas.setAttribute('aria-label',mode!==3?`Particle-by-particle construction of ${c.name}. ${detail[0]}`:`Animated 3D procedural ${c.name} sculpture. ${detail[0]}`);
    $('rightPage').setAttribute('aria-label',`${c.name} — ${c.category} living plate`);modePresentation();
  }

  function setArtwork(i, vertices, startT = null) {
    const c = CHAPTERS[i];
    applyTheme(i);
    renderer.mode=mode;
    showPreview(i,vertices);
    renderer.load(c, vertices, startT);
    if (paused) {
      renderer.time = BLOOM_SPAN;
      renderer.draw(true);
    }
    renderer.setPause(paused);
    syncTimeline(renderer.time);
    if(paused||reduce) idle(cacheCurrent);
  }

  function syncTimeline(t) {
    const pct = clampVal(t / BLOOM_SPAN, 0, 1);
    timelineFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    timelineThumb.style.left = (pct * 100).toFixed(1) + '%';
    timelineTrack.setAttribute('aria-valuenow', String(Math.round(pct * 100)));
    $('elapsed').textContent='0:'+String(Math.floor(Math.min(t,BLOOM_SPAN))).padStart(2,'0')+' / 0:'+String(Math.floor(BLOOM_SPAN)).padStart(2,'0');
    const preview=$('introPreview');if(mode!==3||t>.9){preview.hidden=true;}else {preview.hidden=false;preview.style.opacity=String(.30*(1-Math.min(1,t/.9)));}

    let label = paused ? 'STILL STUDY' : 'ALIVE';
    if(mode!==3){if(t<1.25)label='PARTICLES';else if(t<3.05)label='STRUCTURE';else if(t<6.35)label='ASSEMBLY';else if(t<BLOOM_SPAN)label='DETAIL';}
    else if(t<1.25)label='TRACE';else if(t<3.2)label='UNFOLD';else if(t<5.6)label=CHAPTERS[current]?.type==='lotus_koi'?'THAW':'SETTLE';
    timelineTrack.setAttribute('aria-valuetext',Math.round(pct*100)+'%, '+label.toLowerCase());
    if (phaseLabel.textContent !== label) phaseLabel.textContent = label;
  }

  renderer.onTimeUpdate = syncTimeline;

  function updateControls() {
    $('currentPage').textContent = fmt(current);
    $('totalPages').textContent = String(total).padStart(2, '0');
    prevBtn.disabled = busy || current === 0;
    nextBtn.disabled = busy || current === total - 1;
    cornerBtn.disabled = busy || current === total - 1;

    for (const [idx, dot] of [...progress.children].entries()) {
      dot.classList.toggle('active', idx === current);
      if (idx === current) dot.setAttribute('aria-current', 'page');
      else dot.removeAttribute('aria-current');
    }
    for (const [idx, item] of [...indexList.children].entries()) {
      if (idx === current) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  }

  function setHash(i) {
    history.replaceState(null, '', '#' + CHAPTERS[i].id);
  }

  function prefetchNeighbors(i) {
    renderer.keep([CHAPTERS[i], CHAPTERS[i + 1], CHAPTERS[i - 1]]);
    idle(()=>{for(const j of [i-1,i+1])if(CHAPTERS[j]){flipper.getPaperCanvas(CHAPTERS[j],j,total);renderer.prepare(CHAPTERS[j]).then(v=>{if(mode!==3)referenceThumb(j);else thumbFor(j,v);}).catch(()=>{});}});
  }

  function scheduleTour() {
    clearTimeout(tourTimer);
    if (!autoTour || paused) return;
    tourDeadline=Date.now()+10000;
    tourTimer = setTimeout(() => {
      if (!autoTour || paused || busy) return;
      go((current + 1) % total, true,{tour:true});
    }, 10000);
  }

  function setAutoTour(on) {
    autoTour = on;
    autoTourBtn.setAttribute('aria-pressed', String(on));
    autoTourBtn.classList.toggle('active', on);
    if (on) {
      if (paused) setPaused(false);
      scheduleTour();
      statusEl.textContent = 'Showcase gallery tour started';
    } else {
      clearTimeout(tourTimer);
      $('tourLabel').textContent='Showcase';
      statusEl.textContent = 'Showcase tour stopped';
    }
  }

  function finishChapter(i, vertices, options = {}) {
    current = i;
    if (!options.skipText) setText(i);
    if (!options.skipArtwork) setArtwork(i, vertices, options.startT ?? null);
    setHash(i);
    busy = false;
    updateControls();
    statusEl.textContent = `${CHAPTERS[i].name}, chapter ${i + 1} of ${total}`;
    $('preparing').hidden=true;syncTimeline(renderer.time);
    if(paused||reduce)idle(cacheCurrent);
    setTimeout(() => {
      if (current === i && !busy) prefetchNeighbors(i);
    }, 100);
    scheduleTour();
  }

  function cancelPeelImmediately() {
    if (!peelState) return;
    flipper.cancelAnim();
    flipper.hide();
    renderer.setTurning(false);
    book.classList.remove('turning');
    setText(current);
    applyTheme(current);
    if (peelState.swappedArt && peelState.origVertices) {
      showPreview(current,peelState.origVertices);renderer.load(CHAPTERS[current], peelState.origVertices, peelState.origTime);syncTimeline(renderer.time);
    }
    peelState = null;
  }

  /* ==================== REALISTIC 3D CURVED PAGE TURN ==================== */
  async function go(i, animate = true, opts = {}) {
    i = Number(i);
    if (!Number.isInteger(i) || i < 0 || i >= total || i === current || busy) return;
    if(autoTour&&!opts.tour)setAutoTour(false);
    if(paused)setPaused(false); // Every new plate starts its own construction.
    clearTimeout(tourTimer);

    const existingPeel = (peelState && peelState.targetIdx === i) ? peelState : null;
    if (!existingPeel && peelState) cancelPeelImmediately();

    busy = true;
    updateControls();
    book.dataset.turnState = 'preparing';
    const preparingTimer=setTimeout(()=>{$('preparing').hidden=false;},180);
    let vertices;
    try {
      vertices = existingPeel?.vertices || await renderer.prepare(CHAPTERS[i]);
    } catch (error) {
      console.error(error);clearTimeout(preparingTimer);$('preparing').hidden=true;
      busy = false;
      updateControls();
      book.dataset.turnState = 'idle';
      statusEl.textContent = 'Could not prepare the 3D plate. Please try again.';
      return;
    }

    clearTimeout(preparingTimer);$('preparing').hidden=true;
    if (!animate || reduceQuery.matches) {
      if (existingPeel) { flipper.hide(); peelState = null; }
      finishChapter(i, vertices);
      book.dataset.turnState = 'idle';
      return;
    }

    const from = current;
    const forward = i > from;
    const dir = forward ? 1 : -1;

    if (isMobile()) {
      renderer.setTurning(true);book.classList.add('mobile-turning');
      book.style.setProperty('--turn-dir',dir);
      const page=$('rightPage');
      const first=page.animate([{transform:'perspective(1100px) rotateY(0deg)',opacity:1},{transform:`perspective(1100px) rotateY(${-dir*68}deg)`,opacity:.68}],{duration:280,easing:'cubic-bezier(.45,0,.55,1)',fill:'forwards'});
      first.finished.catch(()=>{}).then(()=>{
        finishChapter(i,vertices);busy=true;updateControls();renderer.setTurning(false);
        first.cancel();
        const settle=page.animate([{transform:`perspective(1100px) rotateY(${dir*55}deg)`,opacity:.68},{transform:'perspective(1100px) rotateY(0deg)',opacity:1}],{duration:310,easing:'cubic-bezier(.2,.8,.25,1)'});
        settle.finished.catch(()=>{}).then(()=>{book.classList.remove('mobile-turning');busy=false;updateControls();book.dataset.turnState='idle';scheduleTour();});
      });
      return;
    }

    const startP = existingPeel ? existingPeel.p : 0;
    const peelY = opts.peelY ?? (existingPeel ? existingPeel.peelY : 0.86);

    if (!existingPeel) {
      let frontPlate=flipper.plateCache.get(CHAPTERS[from].id);
      if(!frontPlate&&renderer.captureFullPlate(snapCanvas,from)){flipper.cachePlateSnapshot(CHAPTERS[from].id,snapCanvas);frontPlate=flipper.plateCache.get(CHAPTERS[from].id);}
      frontPlate=frontPlate||flipper.getCachedPlate(CHAPTERS[from],from);
      const frontTex = forward ? frontPlate : flipper.getPaperCanvas(CHAPTERS[from], from, total);
      const backTex = forward ? flipper.getPaperCanvas(CHAPTERS[i], i, total) : flipper.getCachedPlate(CHAPTERS[i], i);

      flipper.setTextures(frontTex, backTex);
      flipper.show();
      flipper.render(0, dir, peelY);

      renderer.setTurning(true);
      book.classList.add('turning');

      if (forward) {
        applyTheme(i);
        renderer.mode=mode;
        showPreview(i,vertices);
        renderer.load(CHAPTERS[i], vertices, reduceQuery.matches?BLOOM_SPAN:.035);
      } else {
        setText(i);
      }
    } else {
      peelState = null;
    }

    book.dataset.turnState = 'turning';
    const duration = Math.round(clampVal((1 - startP) * 740, 180, 760));

    flipper.animate(startP, 1, dir, duration, peelY, () => {
      book.classList.remove('turning');
      if (forward) {
        setText(i);
        flipper.hide();
        renderer.setTurning(false);
        finishChapter(i, vertices, { skipText: true, skipArtwork: true });
        renderer.setPause(paused);
        if (paused) { renderer.time = BLOOM_SPAN; renderer.draw(true);syncTimeline(BLOOM_SPAN); }
      } else {
        setArtwork(i, vertices, reduceQuery.matches?BLOOM_SPAN:0);
        flipper.hide();
        renderer.setTurning(false);
        finishChapter(i, vertices, { skipText: true, skipArtwork: true });
      }
      book.dataset.turnState = 'idle';
    });
  }

  /* ==================== INTERACTIVE HOVER CORNER PEEL & DRAG-TO-TURN ==================== */
  async function beginInteractivePeel(dir, peelY, isDrag) {
    if (busy || reduceQuery.matches || isMobile()) return null;
    const targetIdx = current + dir;
    if (targetIdx < 0 || targetIdx >= total) return null;

    const origTime = renderer.time;
    const origVertices = await renderer.prepare(CHAPTERS[current]);
    let nextVertices = null;
    try { nextVertices = await renderer.prepare(CHAPTERS[targetIdx]); }
    catch { return null; }
    if(busy || (isDrag&&!activePointer)||(!isDrag&&!hoverIntent))return null;
    let frontPlate=flipper.plateCache.get(CHAPTERS[current].id);
    if(!frontPlate){
      if(!isDrag)return null;
      if(renderer.captureFullPlate(snapCanvas,current)){flipper.cachePlateSnapshot(CHAPTERS[current].id,snapCanvas);frontPlate=flipper.plateCache.get(CHAPTERS[current].id);}
    }
    frontPlate=frontPlate||flipper.getCachedPlate(CHAPTERS[current],current);
    const frontTex = dir > 0 ? frontPlate : flipper.getPaperCanvas(CHAPTERS[current], current, total);
    const backTex = dir > 0 ? flipper.getPaperCanvas(CHAPTERS[targetIdx], targetIdx, total) : flipper.getCachedPlate(CHAPTERS[targetIdx], targetIdx);

    flipper.setTextures(frontTex, backTex);
    flipper.show();
    flipper.render(0, dir, peelY);

    renderer.setTurning(true);
    book.classList.add('turning');

    let swappedArt = false;
    if (dir > 0) {
      applyTheme(targetIdx);
      renderer.mode=mode;showPreview(targetIdx,nextVertices);
      renderer.load(CHAPTERS[targetIdx], nextVertices, reduceQuery.matches?BLOOM_SPAN:.035);
      swappedArt = true;
    } else {
      setText(targetIdx);
    }

    peelState = {
      dir, targetIdx, p: 0, peelY, dragging: isDrag,
      vertices: nextVertices, origVertices, origTime, swappedArt
    };
    return peelState;
  }

  cornerBtn.addEventListener('pointerenter', async () => {
    hoverIntent=true;
    if (busy || peelState || reduce || isMobile() || current >= total - 1) return;
    const st = await beginInteractivePeel(1, 0.94, false);
    if (!st || st.dragging) return;
    flipper.animate(0, 0.095, 1, 260, 0.94, () => {
      if (peelState === st) st.p = 0.095;
    });
  });

  cornerBtn.addEventListener('pointerleave', () => {
    hoverIntent=false;
    if (!peelState || peelState.dragging || busy) return;
    const st = peelState;
    flipper.animate(st.p, 0, st.dir, 220, st.peelY, () => {
      if (peelState === st) cancelPeelImmediately();
    });
  });

  book.addEventListener('pointerdown', async e => {
    if (e.button !== 0 || busy || reduceQuery.matches || isMobile() || (e.target.closest('button, [role=slider]')&&!e.target.closest('#cornerNext'))) return;
    activePointer=true;
    const r = book.getBoundingClientRect();
    const fromRight = r.right - e.clientX;
    const fromLeft = e.clientX - r.left;

    let dir = 0;
    if (fromRight < 56 && current < total - 1) dir = 1;
    else if (fromLeft < 56 && current > 0) dir = -1;
    if (!dir) return;

    e.preventDefault();
    const peelY = clampVal((e.clientY - r.top) / Math.max(1, r.height), 0.12, 0.95);
    let st = peelState;
    if (!st || st.dir !== dir) {
      if (st) cancelPeelImmediately();
      st = await beginInteractivePeel(dir, peelY, true);
    } else {
      flipper.cancelAnim();
      st.dragging = true;
      st.peelY = peelY;
    }
    if (!st || !activePointer) return;
    st.startX = e.clientX;
    st.bookRect = r;
    st.moved = false;
  });

  window.addEventListener('pointermove', e => {
    if (!peelState || !peelState.dragging) return;
    const st = peelState;
    const r = st.bookRect;
    const dx = st.dir > 0 ? (st.startX - e.clientX) : (e.clientX - st.startX);
    if (Math.abs(dx) > 6) st.moved = true;
    const p = clampVal(dx / Math.max(180, r.width * 0.78), 0.01, 0.98);
    st.p = p;
    st.peelY = clampVal((e.clientY - r.top) / Math.max(1, r.height), 0.12, 0.95);
    flipper.render(p, st.dir, st.peelY);
  });

  window.addEventListener('pointerup', () => {
    activePointer=false;
    if (!peelState || !peelState.dragging) return;
    const st = peelState;
    st.dragging = false;

    if (!st.moved && st.p < 0.05) {
      go(st.targetIdx, true, { peelY: st.peelY });
      return;
    }
    if (st.p >= 0.28) {
      go(st.targetIdx, true, { peelY: st.peelY });
    } else {
      const settleMs = Math.round(clampVal(st.p * 650, 180, 340));
      flipper.animate(st.p, 0, st.dir, settleMs, st.peelY, () => {
        if (peelState === st) cancelPeelImmediately();
      });
    }
  });

  window.addEventListener('pointercancel',()=>{activePointer=false;hoverIntent=false;if(peelState&&!busy)cancelPeelImmediately();});
  window.addEventListener('resize', () => {flipper.resize();flipper.plateCache.clear();});

  /* ==================== PROGRESS DOTS & INDEX DRAWER ==================== */
  for (let i = 0; i < total; i++) {
    const c = CHAPTERS[i];
    const dot = document.createElement('button');
    dot.className = 'progress-dot';
    dot.type = 'button';
    dot.title = `${fmt(i)} · ${c.name} (${c.category})`;
    dot.setAttribute('aria-label', `Go to ${c.name}`);
    dot.addEventListener('click', () => go(i));
    progress.append(dot);

    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'index-item';
    item.style.setProperty('--swatch', c.accent);
    item.innerHTML = `
      <span class="number">${fmt(i)}</span>
      <span class="index-thumb" aria-hidden="true"></span>
      <span class="index-meta">
        <strong>${c.name}</strong>
        <em>${c.category} · ${c.latin}</em>
      </span>
      <small aria-hidden="true">↗</small>`;
    item.addEventListener('click', () => {
      setIndex(false, true);
      go(i);
    });
    indexList.append(item);referenceThumb(i);
  }

  /* ==================== CONTROLS, MODES & TIMELINE SCRUBBER ==================== */
  function setIndex(open, focus = true) {
    indexPanel.hidden = !open;$('indexBackdrop').hidden=!open;
    document.querySelector('.experience').inert=open;
    document.querySelector('.masthead').inert=open;
    indexToggle.setAttribute('aria-expanded', String(open));
    if(open)populateIndex();
    if (focus) {
      if (open) indexClose.focus();
      else indexToggle.focus();
    }
  }

  function setPaused(p) {
    if (busy) return;
    paused = p;
    renderer.setPause(p);syncTimeline(renderer.time);
    $('pause').setAttribute('aria-pressed', String(p));
    $('pause').innerHTML = p
      ? '<span aria-hidden="true">▷</span> Resume'
      : '<span aria-hidden="true">Ⅱ</span> Pause';
    $('modeLabel').textContent = p ? 'STILL STUDY' : 'LIVE STUDY';
    if (p) clearTimeout(tourTimer);
    else scheduleTour();
  }

  let styleRequest=0;
  async function setShaderMode(newMode) {
    const requested=Number(newMode),request=++styleRequest,chapter=CHAPTERS[current];
    if(busy||requested===mode)return;
    if(requested!==3){
      try{const key=CinematicPlates.variantKey(chapter.id,requested),img=await CinematicPlates.load(key);await FormationCache.prepare(key,img);}
      catch(err){console.warn('Style formation preparation failed',err);return;}
    }
    if(request!==styleRequest||busy||chapter!==CHAPTERS[current])return;
    if(autoTour)setAutoTour(false);
    if(paused)setPaused(false);
    mode=requested;flipper.cinematic=mode!==3;flipper.photoMode=mode;
    flipper.plateCache.clear();renderer.mode=mode;renderer.replay();
    setText(current);syncTimeline(renderer.time);
    modeBtns.forEach(btn=>{const active=Number(btn.dataset.mode)===mode;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));});
  }

  function scrubTo(t) {
    if(busy)return;
    if(autoTour)setAutoTour(false);
    if(!paused)setPaused(true);
    renderer.setTime(clampVal(t,0,BLOOM_SPAN));syncTimeline(renderer.time);
  }
  function scrubFromClientX(clientX) {
    const r=timelineTrack.getBoundingClientRect();
    scrubTo(clampVal((clientX-r.left)/Math.max(1,r.width),0,1)*BLOOM_SPAN);
  }
  timelineTrack.addEventListener('pointerdown',e=>{
    if(busy)return;e.preventDefault();timelineTrack.focus();scrubbing=true;
    timelineTrack.setPointerCapture(e.pointerId);scrubFromClientX(e.clientX);
  });
  timelineTrack.addEventListener('pointermove',e=>{if(scrubbing)scrubFromClientX(e.clientX);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])timelineTrack.addEventListener(ev,()=>{scrubbing=false;});
  timelineTrack.addEventListener('keydown',e=>{
    const keys=['Home','End','ArrowRight','ArrowUp','ArrowLeft','ArrowDown','PageUp','PageDown'];
    if(!keys.includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const t=e.key==='Home'?0:e.key==='End'?BLOOM_SPAN:renderer.time+(['ArrowRight','ArrowUp','PageUp'].includes(e.key)?1:-1)*(e.key.startsWith('Page')?1:.25);
    scrubTo(t);
  });

  indexToggle.addEventListener('click', () => setIndex(indexPanel.hidden));
  indexClose.addEventListener('click', () => setIndex(false));
  $('indexBackdrop').addEventListener('click',()=>setIndex(false));
  document.addEventListener('pointerdown', e => {
    if (!indexPanel.hidden && !indexPanel.contains(e.target) && !indexToggle.contains(e.target)) {
      setIndex(false, true);
    }
  });

  autoTourBtn.addEventListener('click', () => setAutoTour(!autoTour));
  prevBtn.addEventListener('click', () => go(current - 1));
  nextBtn.addEventListener('click', () => go(current + 1));
  cornerBtn.addEventListener('click', () => go(current + 1, true, { peelY: 0.94 }));

  $('replay').addEventListener('click', () => {
    if (busy) return;
    if(autoTour)setAutoTour(false);
    if(paused)setPaused(false);renderer.replay();
    syncTimeline(0);
    statusEl.textContent = `Replaying ${CHAPTERS[current].name}`;
  });

  $('pause').addEventListener('click', () => setPaused(!paused));
  $('resetCamera').addEventListener('click',()=>renderer.resetCamera());
  function setFocusArt(on){
    if(on){document.body.classList.add('art-focus');$('exitFocus').hidden=false;$('exitFocus').focus();}
    else{document.body.classList.remove('art-focus');$('exitFocus').hidden=true;$('focusArt').focus();}
    renderer.resize();
  }
  $('focusArt').addEventListener('click',()=>setFocusArt(true));$('exitFocus').addEventListener('click',()=>setFocusArt(false));
  $('artStage').addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='0')renderer.resetCamera();
    else if(e.key==='+'||e.key==='=')renderer.targetZoom=clampVal(renderer.targetZoom+.08,.8,1.38);
    else if(e.key==='-')renderer.targetZoom=clampVal(renderer.targetZoom-.08,.8,1.38);
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')renderer.targetOrbit[0]=clampVal(renderer.targetOrbit[0]+(e.key==='ArrowRight'?.12:-.12),-.88,.88);
    else renderer.targetOrbit[1]=clampVal(renderer.targetOrbit[1]+(e.key==='ArrowDown'?.08:-.08),-.45,.45);
    renderer.cameraDirty=true;
  });
  setInterval(()=>{if(autoTour)$('tourLabel').textContent=paused?'Tour paused':`Stop · ${Math.max(0,Math.ceil((tourDeadline-Date.now())/1000))}s`;},500);

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setShaderMode(btn.dataset.mode));
  });

  document.addEventListener('keydown', e => {
    if(e.key==='Escape'&&document.body.classList.contains('art-focus')){setFocusArt(false);return;}
    if(e.key==='Escape'&&!indexPanel.hidden){setIndex(false);return;}
    if(!indexPanel.hidden){
      if(e.key==='Tab'){
        const focusables=[...indexPanel.querySelectorAll('button:not([disabled])')];const first=focusables[0],last=focusables.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }return;
    }
    if(e.defaultPrevented||e.target.closest('input,textarea,select,button,summary,[role=slider],[contenteditable=true],#artStage')||e.altKey||e.ctrlKey||e.metaKey)return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); }
    else if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); $('replay').click(); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); setShaderMode([4,3,0,1,2][([4,3,0,1,2].indexOf(mode)+1)%5]); }
  });

  /* Mobile horizontal swipe */
  let touch = null;
  book.addEventListener('touchstart', e => {
    if (isMobile() && e.touches.length===1 && !e.target.closest('#artStage, [role=slider], button')) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    else touch = null;
  }, { passive: true });
  book.addEventListener('touchend', e => {
    if (!touch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      go(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
  book.addEventListener('touchcancel', () => { touch = null; }, { passive: true });

  document.querySelector('.brand').addEventListener('click', e => {
    e.preventDefault();
    go(0);
  });

  /* ==================== BOOTSTRAP ==================== */
  const hashId = location.hash.slice(1).toLowerCase();
  const initial = CHAPTERS.findIndex(c => c.id === hashId || c.name.toLowerCase() === hashId);
  current = initial >= 0 ? initial : 0;
  setText(current);
  applyTheme(current);
  busy = true;
  updateControls();
  book.dataset.turnState = 'preparing';$('preparing').hidden=false;

  renderer.prepare(CHAPTERS[current])
    .then(vertices => {
      finishChapter(current, vertices);
      book.dataset.turnState = 'idle';
    })
    .catch(error => {
      console.error(error);
      busy = false;
      updateControls();
      $('fallback').hidden = false;$('preparing').hidden=true;
    });

  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1).toLowerCase();
    const idx = CHAPTERS.findIndex(c => c.id === h || c.name.toLowerCase() === h);
    if (idx >= 0) go(idx, false);
  });
})();
