// Ambient background: fine snow / dust drifting through the projector light.
// Full-viewport canvas behind the page. ~70 particles, < 0.3 ms per frame.
// Particles drift slowly, twinkle, shift a little with scroll (depth) and part around the pointer.
// Reduced motion: a single still frame. Pauses when the tab is hidden.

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
    warm: Math.random() < 0.12,                   // a few catch the amber light
  }));

  // Distant courtyard: wireframe blocks along the bottom of the viewport, visible once the
  // hero has scrolled away. Windows switch on and off now and then, like people coming home.
  const blocks = [];
  {
    let x = -40;
    while (x < 2600) {
      const floors = 3 + Math.floor(Math.random() * 5), bays = 3 + Math.floor(Math.random() * 5);
      const bw = bays * 22, bh = floors * 24;
      const wins = [];
      for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) wins.push({ f, b, on: Math.random() < 0.12, next: Math.random() * 20000 });
      blocks.push({ x, w: bw, h: bh, floors, bays, wins, depth: 0.5 + Math.random() * 0.5, antenna: Math.random() < 0.5 });
      x += bw + 40 + Math.random() * 120;
    }
  }
  let colDust = '#CFE7EC', colWarm = '#F2B661', colLine = '#A9D6DF';
  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    colDust = cs.getPropertyValue('--dust').trim() || colDust;
    colWarm = cs.getPropertyValue('--c-accent').trim() || colWarm;
    colLine = cs.getPropertyValue('--c-holo').trim() || colLine;
  };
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

  function drawSkyline(sy, dt) {
    // fades in after the first screen, gone again near the very bottom (footer has its own roofline)
    const docH = document.documentElement.scrollHeight;
    const a = Math.min(1, Math.max(0, (sy - h * 0.55) / (h * 0.6))) * Math.min(1, Math.max(0, (docH - h - sy) / (h * 0.8)));
    if (a <= 0.01) return;
    const base = h + 30 - Math.min(80, sy * 0.02);
    const shift = -(sy * 0.035) % 2600;
    const now = performance.now();
    ctx.lineWidth = 1;
    for (const k of blocks) {
      const x0 = ((k.x + shift * k.depth) % 2600 + 2600) % 2600 - 200;
      if (x0 > w + 50 || x0 + k.w < -50) continue;
      const sc = Math.min(1, (h * 0.24) / 190) * (0.7 + k.depth * 0.4);
      const bw = k.w * sc, bh = k.h * sc, top = base - bh;
      ctx.globalAlpha = a * (0.035 + k.depth * 0.045);
      ctx.strokeStyle = colLine;
      ctx.strokeRect(x0 + 0.5, top + 0.5, bw, bh);
      ctx.beginPath();
      ctx.moveTo(x0 - 3, top); ctx.lineTo(x0 + bw + 3, top);
      if (k.antenna) { const ax = x0 + bw * 0.3; ctx.moveTo(ax, top); ctx.lineTo(ax, top - 16 * sc); ctx.moveTo(ax - 6, top - 12 * sc); ctx.lineTo(ax + 6, top - 12 * sc); }
      ctx.stroke();
      const cw = bw / k.bays, ch = bh / k.floors;
      for (const win of k.wins) {
        if (dt && !reduce && now > win.next) { win.on = Math.random() < 0.14; win.next = now + 6000 + Math.random() * 22000; }
        const wx = x0 + win.b * cw + cw * 0.3, wy = top + win.f * ch + ch * 0.28;
        if (win.on) {
          ctx.globalAlpha = a * (0.08 + k.depth * 0.12);
          ctx.fillStyle = colWarm;
          ctx.fillRect(wx, wy, cw * 0.4, ch * 0.45);
        } else {
          ctx.globalAlpha = a * (0.02 + k.depth * 0.03);
          ctx.strokeRect(wx + 0.5, wy + 0.5, cw * 0.4, ch * 0.45);
        }
      }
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
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  resize();
  start();
}
