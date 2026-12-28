// Made by tools/export.py in kinsppl/design-system. Do not edit here: change the design system, then export again.
// M1 Slide: one-line things that are too long move sideways (one-liners, pill rows). M3 Rise: two-line titles and names move up.
// Timing is Kinsmusic's song title: 34 px a second, 2 s still at the end, back, 3 s rest, again.
// In one card the lines take turns, top to bottom. A finger or a mouse can always move the line; 2 s after letting go, it goes on by itself.
// Text that fits never moves. With "reduce motion" on, nothing moves by itself.
(() => {
  const SPEED = 34, STAY = 2000, AGAIN = 3000, START = 300;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const room = el => el.scrollWidth - el.clientWidth;
  const seen = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= -1 && r.right <= innerWidth + 1; };

  // M3 Rise. Two-line titles (data-lines="2") wrap like normal text. A third line or more moves up, one line at a time. Never sideways.
  const tall = el => el.scrollHeight - el.clientHeight;
  const line = el => parseFloat(getComputedStyle(el).lineHeight);
  function wrap(h) {
    h.dataset.text = h.textContent.trim(); const s = document.createElement('span');
    s.className = 'k-rise'; s.textContent = h.dataset.text; h.replaceChildren(s);
    h.classList.toggle('k-two', s.clientHeight > line(s) * 1.5);
  }
  const edges = el => { el.classList.toggle('k-more-left', el.scrollLeft > 1); el.classList.toggle('k-more-right', el.scrollLeft < room(el) - 1); };

  // By hand. Finger, trackpad and wheel: the browser's own scrolling. Mouse: press and drag.
  function hands(el) {
    const now = () => { el.touched = performance.now(); };
    for (const e of ['touchstart', 'touchmove', 'wheel']) el.addEventListener(e, now, { passive: true });
    el.addEventListener('touchstart', () => { el.held = true; }, { passive: true });
    for (const e of ['touchend', 'touchcancel']) el.addEventListener(e, () => { el.held = false; now(); }, { passive: true });
    let from = null, dragged = false;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || room(el) < 2) return; from = { x: e.clientX, left: el.scrollLeft }; dragged = false; el.held = true; now(); });
    el.addEventListener('pointermove', e => {
      if (!from) return; const d = e.clientX - from.x;
      if (!dragged && Math.abs(d) < 5) return;
      if (!dragged) { dragged = true; el.setPointerCapture(e.pointerId); el.classList.add('k-dragging'); }
      el.scrollLeft = from.left - d; now();
    });
    const up = () => { if (!from) return; from = null; el.held = false; el.classList.remove('k-dragging'); now(); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    el.addEventListener('dragstart', e => e.preventDefault());
    // A drag is not a tap: it never opens the card or a tile.
    el.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  }

  async function move(el, to) {
    while (el.isConnected) {
      if (el.touched) { const t = el.touched; await wait(STAY); if (!el.held && el.touched === t) el.touched = 0; continue; }
      const from = el.scrollLeft, goal = to(); if (Math.abs(goal - from) < 1) return;
      const time = Math.abs(goal - from) / SPEED * 1000, t0 = performance.now();
      await new Promise(done => { const step = () => {
        if (el.touched) return done();
        const p = Math.min(1, (performance.now() - t0) / time);
        el.scrollLeft = from + (goal - from) * (0.5 - Math.cos(Math.PI * p) / 2);
        p < 1 ? requestAnimationFrame(step) : done();
      }; requestAnimationFrame(step); });
      if (!el.touched) return;
    }
  }
  async function glide(el, goal) {
    const from = el.scrollTop, time = Math.abs(goal - from) / SPEED * 1000, t0 = performance.now();
    await new Promise(done => { const step = () => {
      const p = time ? Math.min(1, (performance.now() - t0) / time) : 1;
      el.scrollTop = from + (goal - from) * (0.5 - Math.cos(Math.PI * p) / 2);
      p < 1 && el.isConnected ? requestAnimationFrame(step) : done();
    }; requestAnimationFrame(step); });
  }
  async function rise(el) {
    const one = line(el), more = Math.round(tall(el) / one);
    await wait(STAY);
    for (let i = 1; i <= more; i++) { await glide(el, i * one); await wait(STAY); }
    await glide(el, 0);
  }
  async function run(card) {
    await wait(START);
    while (card.isConnected) {
      let moved = false;
      if (!calm.matches && !document.hidden) for (const el of card.querySelectorAll('.k-rise, .k-slide')) {
        if (el.matches('.k-rise')) { if (tall(el) > 2 && seen(el)) { moved = true; await rise(el); } continue; }
        if (room(el) < 2 || !seen(el)) continue;
        moved = true; await move(el, () => room(el)); await wait(STAY); await move(el, () => 0);
      }
      await wait(moved ? AGAIN : 500);
    }
  }
  // Safe to call again when a new screen is shown: it only prepares what is visible and new.
  function setup() {
    document.querySelectorAll('[data-lines="2"]').forEach(h => { if (h.clientWidth && !h.dataset.text) wrap(h); });
    document.querySelectorAll('.k-rise, .k-slide').forEach(el => {
      if (!el.clientWidth || el.ready) return; el.ready = true;
      const c = el.closest('.k-card') || el.parentElement;
      if (!c.running) { c.running = true; run(c); }
      if (el.matches('.k-rise')) return;
      edges(el); el.addEventListener('scroll', () => edges(el), { passive: true });
      hands(el);
    });
  }
  window.kinsSlide = setup;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(setup);
})();

// B1 Ring: plays the recorded silver colours around every .k-btn.k-ring. Same picture and timing as Kinsmusic.
(() => {
  const all = document.querySelectorAll('.k-btn.k-ring'); if (!all.length) return;
  const img = new Image(), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  img.onload = () => {
    const c = document.createElement('canvas'), w = c.width = img.width, h = c.height = img.height, x = c.getContext('2d');
    x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data;
    const FPS = 60, FADE = .4, len = h / FPS;
    const paint = s => {
      let t = s % (len + FADE), i, j, m;
      if (t <= (h - 1) / FPS) { i = Math.floor(t * FPS); j = (i + 1) % h; m = t * FPS - i; }
      else { i = h - 1; j = 0; m = Math.min(1, (t - (h - 1) / FPS) / (FADE + 1 / FPS)); }
      let g = 'conic-gradient(from 0deg';
      for (let a = 0; a <= w; a += 4) { const p = (i * w + a % w) * 4, q = (j * w + a % w) * 4; g += `,rgb(${[0, 1, 2].map(k => d[p + k] + (d[q + k] - d[p + k]) * m | 0)}) ${a * 360 / w}deg`; }
      all.forEach(e => e.style.setProperty('--k-ring', g + ')'));
    };
    paint(0); if (reduced) return;
    let last = 0; const tick = n => { if (!document.hidden && n - last > 66) { last = n; paint(n / 1000); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  };
  img.src = 'assets/kinsppl/ring.png';
})();
