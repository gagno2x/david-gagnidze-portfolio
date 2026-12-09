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

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    draw(0);
  };

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const sy = scrollY;
    const t = performance.now() / 1000;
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
      ctx.fillStyle = p.warm ? '#F2B661' : '#CFE7EC';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function frame(now) {
    const dt = Math.min(now - last, 50); last = now;
    draw(dt);
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!reduce && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  resize();
  start();
}
