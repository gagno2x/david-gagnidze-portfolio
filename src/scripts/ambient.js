// Ambient background (v2): cold dust drifting over a faint topographic map.
// Full-viewport canvas behind the page, ~30 fps, < 0.4 ms per frame, paused when the tab is hidden.
//  - Dust drifts, twinkles, shifts with scroll (depth) and parts around the pointer.
//  - Cursor light: the contour lines brighten softly under the pointer, as if lit by a torch.
//  - Each section tints the dust a little (cyan, silver, blue) — read from html[data-section].
// Reduced motion: a single still frame (redrawn on scroll).

export function mountAmbient(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = innerWidth < 700 ? 38 : 72;
  let w = 0, h = 0, dpr = 1, raf = 0, last = performance.now();
  let pointer = { x: -9999, y: -9999 };
  const parts = Array.from({ length: N }, () => ({
    x: Math.random(), y: Math.random(),
    z: 0.25 + Math.random() * 0.75,              // depth: near ones are bigger, faster, brighter
    tw: Math.random() * Math.PI * 2,
    sway: 0.4 + Math.random() * 0.8,
    warm: Math.random() < 0.14,                   // a few catch the accent light
  }));

  let colDust = '#C9DCEB', colWarm = '#8FD8F2', colLine = '#B4C6DC';
  const palette = {};
  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, f) => cs.getPropertyValue(n).trim() || f;
    colDust = v('--dust', colDust); colLine = v('--c-holo', colLine);
    Object.assign(palette, { accent: v('--c-accent', '#8FD8F2'), blue: v('--c-blue', '#7C9CFF'), silver: v('--c-silver', '#C9D1DC'), steel: v('--c-holo', '#B4C6DC') });
    colWarm = palette[SECTION_TINT[document.documentElement.dataset.section] || 'accent'];
  };
  // the small share of "lit" dust takes the section's light
  const SECTION_TINT = { top: 'accent', projects: 'accent', about: 'silver', experience: 'blue', skills: 'accent', contact: 'blue' };
  document.addEventListener('sectionchange', (e) => { colWarm = palette[SECTION_TINT[e.detail] || 'accent'] || colWarm; if (reduce) draw(0); });
  readColors();
  document.addEventListener('themechange', () => { readColors(); contourKey = ''; buildContours(); draw(0); });

  const resize = () => {
    const touch = matchMedia('(hover: none)').matches;
    dpr = Math.min(devicePixelRatio || 1, touch || innerWidth < 900 ? 1 : 1.25);
    // phones: the address bar showing/hiding changes the height while scrolling — ignore small changes
    if (w && innerWidth === w && Math.abs(innerHeight - h) < 160) return;
    w = innerWidth; h = touch ? Math.max(innerHeight, screen.height || 0) : innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px'; // on phones h is the tallest viewport, so the canvas never needs resizing mid-scroll
    buildContours();
    draw(0);
  };

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const sy = scrollY;
    const t = performance.now() / 1000;
    drawContours(sy);
    drawTorch(sy);
    for (const p of parts) {
      if (dt) {
        p.y += dt * 0.0000075 * (0.5 + p.z);       // slow fall
        p.x += Math.sin(t * 0.25 * p.sway + p.tw) * dt * 0.0000022;
        if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
      }
      let x = p.x * w;
      let y = ((p.y * h - sy * 0.08 * p.z) % (h + 20) + h + 20) % (h + 20) - 10; // depth with scroll
      const dx = x - pointer.x, dy = y - pointer.y, d2 = dx * dx + dy * dy;
      if (d2 < 140 * 140) { const f = (1 - Math.sqrt(d2) / 140) * 18 * p.z; const d = Math.sqrt(d2) || 1; x += (dx / d) * f; y += (dy / d) * f; }
      const tw = reduce ? 0.7 : 0.55 + 0.45 * Math.sin(t * 1.3 * p.sway + p.tw);
      const r = 0.5 + p.z * 1.3;
      ctx.globalAlpha = (0.1 + p.z * 0.35) * tw;
      ctx.fillStyle = p.warm ? colWarm : colDust;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ── Contour map: fine topographic lines generated once per size (value noise + marching
  // squares), drawn very faintly and drifting with scroll. Not a specific place — just terrain.
  let contour = null, contourKey = '';
  function buildContours() {
    const cw = Math.ceil(w * 1.1), ch = Math.ceil(h * 1.8);
    const key = `${cw}x${ch}|${colLine}`;
    if (key === contourKey) return;
    contourKey = key;
    const c = document.createElement('canvas');
    const k = Math.min(dpr, 1.5);
    c.width = Math.round(cw * k); c.height = Math.round(ch * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    // value noise
    const seed = 7;
    const hash = (x, y) => { let n = x * 374761393 + y * 668265263 + seed * 2147483647; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) & 0xffff) / 0xffff; };
    const smooth = (t) => t * t * (3 - 2 * t);
    const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const a = hash(xi, yi), b = hash(xi + 1, yi), c2 = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      const u = smooth(xf), v = smooth(yf); return a + (b - a) * u + (c2 - a) * v + (a - b - c2 + d) * u * v; };
    const field = (x, y) => noise(x / 420, y / 420) * 0.6 + noise(x / 170 + 9, y / 170 + 3) * 0.3 + noise(x / 70 + 21, y / 70 + 11) * 0.1;
    const step = 8, nx = Math.ceil(cw / step) + 1, ny = Math.ceil(ch / step) + 1;
    const F = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = field(i * step, j * step);
    const levels = 22;
    g.strokeStyle = colLine;
    g.lineCap = 'round';
    for (let L = 1; L < levels; L++) {
      const t = 0.18 + (L / levels) * 0.64;
      const index = L % 5 === 0;
      g.lineWidth = index ? 1 : 0.6;
      g.globalAlpha = index ? 0.55 : 0.32;
      g.beginPath();
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = F[j * nx + i], b = F[j * nx + i + 1], c3 = F[(j + 1) * nx + i + 1], d = F[(j + 1) * nx + i];
        const code = (a > t) | ((b > t) << 1) | ((c3 > t) << 2) | ((d > t) << 3);
        if (code === 0 || code === 15) continue;
        const x = i * step, y = j * step;
        const lerp = (p, q) => (t - p) / (q - p);
        const T = [x + step * lerp(a, b), y], R = [x + step, y + step * lerp(b, c3)], B = [x + step * lerp(d, c3), y + step], Lf = [x, y + step * lerp(a, d)];
        const segs = { 1: [Lf, T], 2: [T, R], 3: [Lf, R], 4: [R, B], 5: [Lf, T, R, B], 6: [T, B], 7: [Lf, B], 8: [B, Lf], 9: [B, T], 10: [T, R, B, Lf], 11: [B, R], 12: [R, Lf], 13: [R, T], 14: [T, Lf] }[code];
        for (let q = 0; q < segs.length; q += 2) { g.moveTo(segs[q][0], segs[q][1]); g.lineTo(segs[q + 1][0], segs[q + 1][1]); }
      }
      g.stroke();
    }
    contour = { c, cw, ch };
  }
  function drawContours(sy) {
    if (!contour) return;
    const t = performance.now() / 1000;
    const ox = -((reduce ? 0 : Math.sin(t / 60) * 30) + 0.05 * w);
    const oy = -Math.min(sy * 0.08, contour.ch - h);
    ctx.globalAlpha = 0.14;
    ctx.drawImage(contour.c, ox, oy, contour.cw, contour.ch);
    ctx.globalAlpha = 1;
  }

  // Cursor light: the same contour image again, only inside two soft discs around the pointer.
  let torch = { x: -9999, y: -9999, a: 0 };
  function drawTorch(sy) {
    if (!contour || reduce || torch.a < 0.02) return;
    torch.x += (pointer.x - torch.x) * 0.12; torch.y += (pointer.y - torch.y) * 0.12;
    const t = performance.now() / 1000;
    const ox = -((Math.sin(t / 60) * 30) + 0.05 * w), oy = -Math.min(sy * 0.08, contour.ch - h);
    for (const [r, a] of [[260, 0.10], [150, 0.12], [80, 0.1]]) {
      ctx.save(); ctx.beginPath(); ctx.arc(torch.x, torch.y, r, 0, Math.PI * 2); ctx.clip();
      ctx.globalAlpha = a * torch.a; ctx.drawImage(contour.c, ox, oy, contour.cw, contour.ch);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (now - last < 32) { raf = requestAnimationFrame(frame); return; } // ~30 fps is plenty for drifting dust
    const dt = Math.min(now - last, 66); last = now;
    draw(dt);
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!reduce && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  let resizeT = 0;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(resize, 150); });
  if (reduce) addEventListener('scroll', () => requestAnimationFrame(() => draw(0)), { passive: true });
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  addEventListener('pointermove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    if (fine && torch.a === 0) { torch.x = e.clientX; torch.y = e.clientY; }
    if (fine) torch.a = 1;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { torch.a = 0; });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  resize();
  start();
}
