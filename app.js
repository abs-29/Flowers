/* Herbarium of Light — Vol. V Master Book Controller.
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
  const isMobile = () => matchMedia('(max-width: 720px)').matches;
  const BLOOM_SPAN = 6.2;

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
  let mode = 1; /* 1: ASCII, 0: Velvet 3D, 2: Crystal Lace */
  let autoTour = false;
  let tourTimer = null;
  let scrubbing = false;
  let peelState = null;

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
    descEl.textContent = c.description;
    formulaEl.textContent = c.formula;
    geometryEl.textContent = c.geometry;
    motionEl.textContent = c.motion;
    folioEl.textContent = fmt(i);
    sketchStudy($('botanicalStudy'), c);
  }

  function setArtwork(i, vertices, startT = null) {
    const c = CHAPTERS[i];
    applyTheme(i);
    $('flowerCanvas').setAttribute('aria-label', `Animated 3D procedural ${c.name} sculpture.`);
    renderer.setMode(mode);
    renderer.load(c, vertices, startT);
    if (paused) {
      renderer.time = 6.2;
      renderer.draw(true);
    }
    renderer.setPause(paused);
    syncTimeline(renderer.time);
  }

  function syncTimeline(t) {
    if (scrubbing) return;
    const pct = clampVal(t / BLOOM_SPAN, 0, 1);
    timelineFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    timelineThumb.style.left = (pct * 100).toFixed(1) + '%';
    timelineTrack.setAttribute('aria-valuenow', String(Math.round(pct * 100)));

    let label = 'ALIVE';
    if (t < 1.25) label = 'LACE TRACE';
    else if (t < 3.2) label = 'UNFOLDING';
    else if (t < 5.6) label = CHAPTERS[current]?.type === 'lotus_koi' ? 'THAW WAVE' : 'RADIANCE';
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
    renderer.keep([CHAPTERS[i], CHAPTERS[i + 1], CHAPTERS[i - 1], CHAPTERS[i + 2]]);
  }

  function scheduleTour() {
    clearTimeout(tourTimer);
    if (!autoTour || paused) return;
    tourTimer = setTimeout(() => {
      if (!autoTour || paused || busy) return;
      go((current + 1) % total, true);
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
      renderer.load(CHAPTERS[current], peelState.origVertices, peelState.origTime);
    }
    peelState = null;
  }

  /* ==================== REALISTIC 3D CURVED PAGE TURN ==================== */
  async function go(i, animate = true, opts = {}) {
    i = Number(i);
    if (!Number.isInteger(i) || i < 0 || i >= total || i === current || busy) return;
    clearTimeout(tourTimer);

    const existingPeel = (peelState && peelState.targetIdx === i) ? peelState : null;
    if (!existingPeel && peelState) cancelPeelImmediately();

    busy = true;
    updateControls();
    book.dataset.turnState = 'preparing';

    let vertices;
    try {
      vertices = existingPeel?.vertices || await renderer.prepare(CHAPTERS[i]);
    } catch (error) {
      console.error(error);
      busy = false;
      updateControls();
      book.dataset.turnState = 'idle';
      statusEl.textContent = 'Could not prepare the 3D plate. Please try again.';
      return;
    }

    if (!animate || reduce) {
      if (existingPeel) { flipper.hide(); peelState = null; }
      finishChapter(i, vertices);
      book.dataset.turnState = 'idle';
      return;
    }

    const from = current;
    const forward = i > from;
    const dir = forward ? 1 : -1;

    if (isMobile()) {
      book.classList.add('mobile-turning');
      setTimeout(() => {
        finishChapter(i, vertices);
        book.classList.remove('mobile-turning');
        book.dataset.turnState = 'idle';
      }, 220);
      return;
    }

    const startP = existingPeel ? existingPeel.p : 0;
    const peelY = opts.peelY ?? (existingPeel ? existingPeel.peelY : 0.86);

    if (!existingPeel) {
      renderer.captureFullPlate(snapCanvas, from);
      flipper.cachePlateSnapshot(CHAPTERS[from].id, snapCanvas);

      const frontTex = forward ? snapCanvas : flipper.getPaperCanvas(CHAPTERS[from], from, total);
      const backTex = forward ? flipper.getPaperCanvas(CHAPTERS[i], i, total) : flipper.getCachedPlate(CHAPTERS[i], i);

      flipper.setTextures(frontTex, backTex);
      flipper.show();
      flipper.render(0, dir, peelY);

      renderer.setTurning(true);
      book.classList.add('turning');

      if (forward) {
        applyTheme(i);
        renderer.setMode(mode);
        renderer.load(CHAPTERS[i], vertices, 0.05);
      } else {
        setText(i);
      }
    } else {
      peelState = null;
    }

    book.dataset.turnState = 'turning';
    const duration = Math.round(clampVal((1 - startP) * 860, 260, 880));

    flipper.animate(startP, 1, dir, duration, peelY, () => {
      book.classList.remove('turning');
      if (forward) {
        setText(i);
        flipper.hide();
        renderer.setTurning(false);
        finishChapter(i, vertices, { skipText: true, skipArtwork: true });
        renderer.setPause(paused);
        if (paused) { renderer.time = 6.2; renderer.draw(true); }
      } else {
        setArtwork(i, vertices, 0);
        flipper.hide();
        renderer.setTurning(false);
        finishChapter(i, vertices, { skipText: true, skipArtwork: true });
      }
      book.dataset.turnState = 'idle';
    });
  }

  /* ==================== INTERACTIVE HOVER CORNER PEEL & DRAG-TO-TURN ==================== */
  async function beginInteractivePeel(dir, peelY, isDrag) {
    if (busy || reduce || isMobile()) return null;
    const targetIdx = current + dir;
    if (targetIdx < 0 || targetIdx >= total) return null;

    const origTime = renderer.time;
    const origVertices = await renderer.prepare(CHAPTERS[current]);
    let nextVertices = null;
    try { nextVertices = await renderer.prepare(CHAPTERS[targetIdx]); }
    catch { return null; }
    if (busy) return null;

    renderer.captureFullPlate(snapCanvas, current);
    flipper.cachePlateSnapshot(CHAPTERS[current].id, snapCanvas);

    const frontTex = dir > 0 ? snapCanvas : flipper.getPaperCanvas(CHAPTERS[current], current, total);
    const backTex = dir > 0 ? flipper.getPaperCanvas(CHAPTERS[targetIdx], targetIdx, total) : flipper.getCachedPlate(CHAPTERS[targetIdx], targetIdx);

    flipper.setTextures(frontTex, backTex);
    flipper.show();
    flipper.render(0, dir, peelY);

    renderer.setTurning(true);
    book.classList.add('turning');

    let swappedArt = false;
    if (dir > 0) {
      applyTheme(targetIdx);
      renderer.setMode(mode);
      renderer.load(CHAPTERS[targetIdx], nextVertices, 0.05);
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
    if (busy || peelState || reduce || isMobile() || current >= total - 1) return;
    const st = await beginInteractivePeel(1, 0.94, false);
    if (!st || st.dragging) return;
    flipper.animate(0, 0.095, 1, 260, 0.94, () => {
      if (peelState === st) st.p = 0.095;
    });
  });

  cornerBtn.addEventListener('pointerleave', () => {
    if (!peelState || peelState.dragging || busy) return;
    const st = peelState;
    flipper.animate(st.p, 0, st.dir, 220, st.peelY, () => {
      if (peelState === st) cancelPeelImmediately();
    });
  });

  book.addEventListener('pointerdown', async e => {
    if (e.button !== 0 || busy || reduce || isMobile()) return;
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
    if (!st) return;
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

  window.addEventListener('resize', () => flipper.resize());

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
      <span class="swatch"></span>
      <span class="index-meta">
        <strong>${c.name}</strong>
        <em>${c.category} · ${c.latin}</em>
      </span>
      <small aria-hidden="true">↗</small>`;
    item.addEventListener('click', () => {
      setIndex(false, false);
      go(i);
    });
    indexList.append(item);
  }

  /* ==================== CONTROLS, MODES & TIMELINE SCRUBBER ==================== */
  function setIndex(open, focus = true) {
    indexPanel.hidden = !open;
    indexToggle.setAttribute('aria-expanded', String(open));
    if (focus) {
      if (open) indexClose.focus();
      else indexToggle.focus();
    }
  }

  function setPaused(p) {
    if (busy) return;
    paused = p;
    renderer.setPause(p);
    $('pause').setAttribute('aria-pressed', String(p));
    $('pause').innerHTML = p
      ? '<span aria-hidden="true">▷</span> Resume'
      : '<span aria-hidden="true">Ⅱ</span> Pause';
    $('modeLabel').textContent = p ? 'STILL STUDY' : 'LIVE STUDY';
    if (p) clearTimeout(tourTimer);
    else scheduleTour();
  }

  function setShaderMode(newMode) {
    mode = Number(newMode);
    renderer.setMode(mode);
    modeBtns.forEach(btn => {
      const active = Number(btn.dataset.mode) === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function scrubFromClientX(clientX) {
    const rect = timelineTrack.getBoundingClientRect();
    const frac = clampVal((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const targetT = frac * BLOOM_SPAN;
    timelineFill.style.transform = `scaleX(${frac.toFixed(4)})`;
    timelineThumb.style.left = (frac * 100).toFixed(1) + '%';
    timelineTrack.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
    phaseLabel.textContent = targetT < 1.25 ? 'LACE TRACE' : targetT < 3.2 ? 'UNFOLDING' : 'ALIVE';
    renderer.setTime(targetT);
  }

  timelineTrack.addEventListener('pointerdown', e => {
    if (busy) return;
    scrubbing = true;
    timelineTrack.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  });
  timelineTrack.addEventListener('pointermove', e => {
    if (!scrubbing) return;
    scrubFromClientX(e.clientX);
  });
  timelineTrack.addEventListener('pointerup', () => { scrubbing = false; });
  timelineTrack.addEventListener('pointercancel', () => { scrubbing = false; });
  timelineTrack.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      renderer.setTime(Math.min(BLOOM_SPAN, renderer.time + 0.4));
      syncTimeline(renderer.time);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      renderer.setTime(Math.max(0, renderer.time - 0.4));
      syncTimeline(renderer.time);
    }
  });

  indexToggle.addEventListener('click', () => setIndex(indexPanel.hidden));
  indexClose.addEventListener('click', () => setIndex(false));
  document.addEventListener('pointerdown', e => {
    if (!indexPanel.hidden && !indexPanel.contains(e.target) && !indexToggle.contains(e.target)) {
      setIndex(false, false);
    }
  });

  autoTourBtn.addEventListener('click', () => setAutoTour(!autoTour));
  prevBtn.addEventListener('click', () => go(current - 1));
  nextBtn.addEventListener('click', () => go(current + 1));
  cornerBtn.addEventListener('click', () => go(current + 1, true, { peelY: 0.94 }));

  $('replay').addEventListener('click', () => {
    if (busy) return;
    if (paused) setPaused(false);
    renderer.replay();
    syncTimeline(0);
    statusEl.textContent = `Replaying ${CHAPTERS[current].name}`;
  });

  $('pause').addEventListener('click', () => setPaused(!paused));

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setShaderMode(btn.dataset.mode));
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !indexPanel.hidden) { setIndex(false); return; }
    if (!indexPanel.hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); }
    else if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); $('replay').click(); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); setShaderMode((mode + 1) % 3); }
  });

  /* Mobile horizontal swipe */
  let touch = null;
  book.addEventListener('touchstart', e => {
    if (e.touches.length === 1) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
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
  book.dataset.turnState = 'preparing';

  renderer.prepare(CHAPTERS[current])
    .then(vertices => {
      finishChapter(current, vertices);
      book.dataset.turnState = 'idle';
    })
    .catch(error => {
      console.error(error);
      busy = false;
      updateControls();
      $('fallback').hidden = false;
    });

  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1).toLowerCase();
    const idx = CHAPTERS.findIndex(c => c.id === h || c.name.toLowerCase() === h);
    if (idx >= 0) go(idx, false);
  });
})();
