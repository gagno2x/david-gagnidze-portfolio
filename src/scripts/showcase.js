// Showcase behaviours for Projects, case-study pages and the Experience timeline (v2).
// Loaded as a module from those sections only. No dependencies; everything degrades:
// without JS the timeline shows every entry open and the gallery is a plain list of figures.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ── Project previews: a gentle parallax on real images ─────────────────────────── */
{
  const imgs = $$('.pshow [data-parallax]');
  if (imgs.length && !reduce) {
    const visible = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target))), { rootMargin: '10% 0px' });
    imgs.forEach((i) => io.observe(i));
    let raf = 0;
    const paint = () => {
      raf = 0;
      const vh = innerHeight;
      for (const img of visible) {
        const r = img.parentElement.getBoundingClientRect();
        const t = ((r.top + r.height / 2) - vh / 2) / vh; // -1 … 1
        img.style.setProperty('--par', `${(t * -5).toFixed(2)}%`);
      }
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    paint();
  }
}

/* ── Experience timeline: open/close entries, draw the spine as you scroll ─────── */
for (const tl of $$('[data-timeline]')) {
  tl.classList.add('tl--js');
  const toggles = $$('.tl__toggle', tl);
  const set = (btn, open) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.closest('.tl__item').classList.toggle('is-open', open);
  };
  toggles.forEach((b, i) => {
    set(b, i === 0);
    b.addEventListener('click', () => set(b, b.getAttribute('aria-expanded') !== 'true'));
  });

  const draw = tl.querySelector('.tl__draw');
  const items = $$('.tl__item', tl);
  let raf = 0;
  const paint = () => {
    raf = 0;
    const r = tl.getBoundingClientRect();
    const line = innerHeight * 0.62;
    const p = Math.max(0, Math.min(1, (line - r.top) / r.height));
    if (draw) draw.style.transform = `scaleY(${p.toFixed(4)})`;
    for (const it of items) {
      const m = it.querySelector('.tl__marker').getBoundingClientRect();
      it.classList.toggle('is-reached', m.top + m.height / 2 < line || reduce);
    }
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(paint); });
  paint();
}

/* ── Case-study gallery: prev/next, thumbnails, keys, swipe ─────────────────────── */
for (const g of $$('[data-gallery]')) {
  const slides = $$('.gal__slide', g);
  const thumbs = $$('.gal__thumb', g);
  const counter = g.querySelector('[data-gal-i]');
  let cur = 0;
  g.classList.add('gal--js');
  g.tabIndex = 0;
  const go = (n, dir = n > cur ? 1 : -1) => {
    n = (n + slides.length) % slides.length;
    if (n === cur) return;
    slides[cur].classList.remove('is-current');
    slides[cur].setAttribute('aria-hidden', 'true');
    g.style.setProperty('--dir', dir);
    slides[n].classList.add('is-current');
    slides[n].setAttribute('aria-hidden', 'false');
    thumbs.forEach((t, i) => t.classList.toggle('is-current', i === n));
    cur = n;
    if (counter) counter.textContent = String(n + 1);
  };
  g.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gal], [data-gal-to]');
    if (!b) return;
    if (b.dataset.gal === 'prev') go(cur - 1, -1);
    else if (b.dataset.gal === 'next') go(cur + 1, 1);
    else go(Number(b.dataset.galTo));
  });
  g.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, -1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, 1); }
  });
  let x0 = null;
  g.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  g.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
}
