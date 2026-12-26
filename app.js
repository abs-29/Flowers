/* Herbarium of Light — Zero-Lag Persistent-Leaf Book Controller,
   Bloom Timeline Scrubber, Showcase Exhibition Tour & Multi-Mode Shader Controls. */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const total = CHAPTERS.length;
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const fmt = n => String(n + 1).padStart(2, '0');
  const slug = ch => ch.name.toLowerCase();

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

  const turnLeaf = $('turnLeaf');
  const turnFrontArt = $('turnFrontArt');
  const turnFrontCanvas = $('turnFrontCanvas');
  const turnFrontLabel = $('turnFrontLabel');
  const turnFrontPaper = $('turnFrontPaper');
  const turnBackArt = $('turnBackArt');
  const turnBackLabel = $('turnBackLabel');
  const turnBackPaper = $('turnBackPaper');

  const modeBtns = [...document.querySelectorAll('.mode-btn')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BLOOM_SPAN = 6.2;

  const renderer = new BotanicalRenderer(
    $('flowerCanvas'),
    $('atmosphere'),
    $('backdrop'),
    $('fallback')
  );

  let current = 0;
  let busy = false;
  let paused = false;
  let mode = 1; /* 0: Silk, 1: ASCII, 2: Contour */
  let autoTour = false;
  let tourTimer = null;
  let scrubbing = false;
  let activeTurnCleanup = null;

  /* Lightweight HTML preview for the back/front of the turning paper leaf (NO DOM cloning or canvas redraw!) */
  function buildLeafPaperHTML(i) {
    const c = CHAPTERS[i];
    return `
      <div class="leaf-paper-inner">
        <div class="chapter-header">
          <div class="chapter-label"><span class="chapter-line"></span><span>CHAPTER ${roman[i]}</span></div>
          <span class="specimen-tag">NO. ${fmt(i)} / ${String(total).padStart(2, '0')}</span>
        </div>
        <div class="chapter-body">
          <p class="latin">${c.latin}</p>
          <div class="leaf-title">${c.name}</div>
          <p class="epigraph">${c.line}</p>
          <p class="description">${c.description}</p>
        </div>
        <div class="leaf-rule-block">
          <code class="formula-tag">${c.formula}</code>
          <div class="detail-rule"></div>
          <div class="details-grid">
            <div><span>Geometry</span><strong>${c.geometry}</strong></div>
            <div><span>Choreography</span><strong>${c.motion}</strong></div>
          </div>
        </div>
        <div class="paper-footer"><span>THE LIVING ATLAS</span><span>${fmt(i)}</span></div>
      </div>`;
  }

  function applyTheme(i) {
    const c = CHAPTERS[i];
    const root = document.documentElement.style;
    root.setProperty('--accent', c.accent);
    root.setProperty('--night', c.night);
    root.setProperty('--aura', c.aura);
    plateEl.textContent = 'PLATE ' + fmt(i);
    plateTitleEl.textContent = c.latin;
  }

  function setText(i) {
    const c = CHAPTERS[i];
    chapterEl.textContent = 'CHAPTER ' + roman[i];
    specimenTag.textContent = `NO. ${fmt(i)} / ${String(total).padStart(2, '0')}`;
    latinEl.textContent = c.latin;
    flowerNameEl.textContent = c.name;
    epigraphEl.textContent = c.line;
    descEl.textContent = c.description;
    formulaEl.textContent = c.formula;
    geometryEl.textContent = c.geometry;
    motionEl.textContent = c.motion;
    folioEl.textContent = fmt(i);
    sketchStudy($('botanicalStudy'), c);
  }

  function setArtwork(i, vertices) {
    const c = CHAPTERS[i];
    applyTheme(i);
    $('flowerCanvas').setAttribute('aria-label', `Animated procedural ${c.name} illustration made of mathematical 3D surfaces.`);
    renderer.setMode(mode);
    renderer.load(c, vertices);
    if (paused) {
      renderer.time = 6.2;
      renderer.draw();
    }
    renderer.setPause(paused);
    syncTimeline(renderer.time);
  }

  function syncTimeline(t) {
    if (scrubbing) return;
    const pct = Math.max(0, Math.min(1, t / BLOOM_SPAN));
    const pctStr = (pct * 100).toFixed(1) + '%';
    timelineFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    timelineThumb.style.left = pctStr;
    timelineTrack.setAttribute('aria-valuenow', String(Math.round(pct * 100)));

    let label = 'FULL BLOOM';
    if (t < 1.35) label = 'TRACING';
    else if (t < 3.6) label = 'UNFURLING';
    else if (t < 5.6) label = 'RADIANCE';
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
    history.replaceState(null, '', '#' + slug(CHAPTERS[i]));
  }

  function prefetchNeighbors(i) {
    renderer.keep([CHAPTERS[i], CHAPTERS[i + 1], CHAPTERS[i - 1], CHAPTERS[i + 2]]);
  }

  function scheduleTour() {
    clearTimeout(tourTimer);
    if (!autoTour || paused) return;
    tourTimer = setTimeout(() => {
      if (!autoTour || paused || busy) return;
      const nextIdx = (current + 1) % total;
      go(nextIdx, true);
    }, 9500);
  }

  function setAutoTour(on) {
    autoTour = on;
    autoTourBtn.setAttribute('aria-pressed', String(on));
    autoTourBtn.classList.toggle('active', on);
    if (on) {
      if (paused) setPaused(false);
      scheduleTour();
      statusEl.textContent = 'Showcase exhibition tour started';
    } else {
      clearTimeout(tourTimer);
      statusEl.textContent = 'Showcase tour stopped';
    }
  }

  function finishChapter(i, vertices, skipText = false) {
    current = i;
    if (!skipText) setText(i);
    setArtwork(i, vertices);
    setHash(i);
    busy = false;
    updateControls();
    statusEl.textContent = `${CHAPTERS[i].name}, chapter ${i + 1} of ${total}`;
    setTimeout(() => {
      if (current === i && !busy) prefetchNeighbors(i);
    }, 100);
    scheduleTour();
  }

  /* ==================== ZERO-LAG GPU COMPOSITOR PAGE TURN ==================== */
  async function go(i, animate = true) {
    i = Number(i);
    if (!Number.isInteger(i) || i < 0 || i >= total || i === current || busy) return;
    clearTimeout(tourTimer);
    busy = true;
    updateControls();
    book.dataset.turnState = 'preparing';

    let vertices;
    try {
      vertices = await renderer.prepare(CHAPTERS[i]);
    } catch (error) {
      console.error(error);
      busy = false;
      updateControls();
      book.dataset.turnState = 'idle';
      statusEl.textContent = 'Could not prepare the flower. Please try again.';
      return;
    }

    if (!animate || reduce) {
      finishChapter(i, vertices);
      book.dataset.turnState = 'idle';
      return;
    }

    const from = current;
    const forward = i > from;
    const oldCh = CHAPTERS[from];
    const nextCh = CHAPTERS[i];
    const mobile = matchMedia('(max-width: 720px)').matches;

    /* 1. Freeze renderer and capture outgoing art into pre-allocated canvas */
    renderer.setTurning(true);
    if (forward || mobile) {
      renderer.captureInto(turnFrontCanvas);
    }

    /* 2. Configure the persistent GPU leaf faces (zero node creation/cloning) */
    turnLeaf.classList.remove('active', 'forward', 'backward', 'animate');

    if (mobile) {
      turnFrontArt.style.display = 'block';
      turnFrontArt.style.background = `radial-gradient(ellipse at 50% 38%, ${oldCh.night}, #08080c 78%)`;
      turnFrontLabel.textContent = oldCh.latin;
      turnFrontPaper.style.display = 'none';
      turnBackArt.style.display = 'none';
      turnBackPaper.style.display = 'none';
      setText(i);
      applyTheme(i);
    } else if (forward) {
      /* Right leaf turns from right to left (0deg -> -180deg) */
      turnFrontArt.style.display = 'block';
      turnFrontArt.style.background = `radial-gradient(ellipse at 50% 38%, ${oldCh.night}, #08080c 78%)`;
      turnFrontLabel.textContent = oldCh.latin;
      turnFrontPaper.style.display = 'none';

      turnBackArt.style.display = 'none';
      turnBackPaper.style.display = 'block';
      turnBackPaper.innerHTML = buildLeafPaperHTML(i);

      /* Underlying right page immediately switches to next chapter dark backdrop */
      applyTheme(i);
    } else {
      /* Left leaf turns from left to right (0deg -> 180deg) */
      turnFrontArt.style.display = 'none';
      turnFrontPaper.style.display = 'block';
      turnFrontPaper.innerHTML = buildLeafPaperHTML(from);

      turnBackPaper.style.display = 'none';
      turnBackArt.style.display = 'block';
      turnBackArt.style.background = `radial-gradient(ellipse at 50% 38%, ${nextCh.night}, #08080c 78%)`;
      turnBackLabel.textContent = nextCh.latin;

      /* Underlying left page immediately reveals previous chapter text */
      setText(i);
    }

    turnLeaf.classList.add('active', forward ? 'forward' : 'backward');
    book.classList.add('turning');
    if (!forward && !mobile) book.classList.add('turning-back');

    /* 3. Let compositor promote layer cleanly on next frame, then animate transform+opacity ONLY */
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        let finished = false;
        const duration = mobile ? 520 : 640;
        book.dataset.turnState = 'turning';
        turnLeaf.classList.add('animate');

        const finish = () => {
          if (finished) return;
          finished = true;
          turnLeaf.removeEventListener('animationend', onAnimEnd);
          clearTimeout(fallbackTimer);
          activeTurnCleanup = null;

          book.classList.remove('turning', 'turning-back');
          turnLeaf.classList.remove('active', 'forward', 'backward', 'animate');
          renderer.setTurning(false);
          finishChapter(i, vertices, !forward || mobile);
          book.dataset.turnState = 'idle';
        };

        const onAnimEnd = e => {
          if (e.target === turnLeaf) finish();
        };

        const fallbackTimer = setTimeout(finish, duration + 120);
        turnLeaf.addEventListener('animationend', onAnimEnd);
        activeTurnCleanup = finish;
      });
    });
  }

  /* ==================== BUILD PROGRESS DOTS & INDEX DRAWER ==================== */
  for (let i = 0; i < total; i++) {
    const c = CHAPTERS[i];
    const dot = document.createElement('button');
    dot.className = 'progress-dot';
    dot.type = 'button';
    dot.title = `${fmt(i)} · ${c.name}`;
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
        <em>${c.latin}</em>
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
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const targetT = frac * BLOOM_SPAN;
    timelineFill.style.transform = `scaleX(${frac.toFixed(4)})`;
    timelineThumb.style.left = (frac * 100).toFixed(1) + '%';
    timelineTrack.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
    phaseLabel.textContent = targetT < 1.35 ? 'TRACING' : targetT < 3.6 ? 'UNFURLING' : 'FULL BLOOM';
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
  cornerBtn.addEventListener('click', () => go(current + 1));

  $('replay').addEventListener('click', () => {
    if (busy) return;
    if (paused) setPaused(false);
    renderer.replay();
    syncTimeline(0);
    statusEl.textContent = `Replaying ${CHAPTERS[current].name} bloom`;
  });

  $('pause').addEventListener('click', () => setPaused(!paused));

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setShaderMode(btn.dataset.mode));
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !indexPanel.hidden) {
      setIndex(false);
      return;
    }
    if (!indexPanel.hidden || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); }
    else if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); $('replay').click(); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); setShaderMode((mode + 1) % 3); }
  });

  /* Horizontal swipe navigation (ignores drag-to-orbit on desktop mouse) */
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
  const initial = CHAPTERS.findIndex(c => slug(c) === location.hash.slice(1).toLowerCase());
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
    const idx = CHAPTERS.findIndex(c => slug(c) === location.hash.slice(1).toLowerCase());
    if (idx >= 0) go(idx, false);
  });
})();
