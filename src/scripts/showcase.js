// Showcase behaviours for Projects and case-study pages (v2).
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

/* ── Websites folder: open / close with the cards flying out of (and back into) it ── */
for (const f of $$('[data-wfold]')) {
  const btn = f.querySelector('.wfold__folder');
  const drawer = f.querySelector('.wfold__drawer');
  const hint = f.querySelector('.wfold__hint-t');
  const closeBtn = f.querySelector('[data-wfold-close]');
  const cards = () => $$('[data-wsite]', f);
  let busy = false;
  let open = false;

  const label = () => {
    btn.setAttribute('aria-expanded', String(open));
    if (hint) hint.textContent = open ? btn.dataset.closeLabel : btn.dataset.openLabel;
  };
  label();

  // where a card should start (or end) so it looks like it lives inside the folder
  const fromFolder = (card, i) => {
    const fr = btn.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    const s = Math.min(0.42, (fr.width * 0.7) / r.width);
    const dx = fr.left + fr.width / 2 - (r.left + r.width / 2);
    const dy = fr.top + fr.height * 0.42 - (r.top + r.height / 2);
    const rot = ((i % 3) - 1) * 7;
    return `translate(${dx}px, ${dy}px) scale(${s}) rotate(${rot}deg)`;
  };

  const doOpen = () => {
    open = true; f.classList.add('is-open'); label();
    if (reduce) return;
    busy = true;
    const h = drawer.offsetHeight;
    drawer.animate([{ height: '0px', opacity: 0.4 }, { height: `${h}px`, opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
    const list = cards();
    const anims = list.map((c, i) => c.animate(
      [
        { transform: fromFolder(c, i), opacity: 0, filter: 'blur(4px)' },
        { opacity: 1, filter: 'blur(0px)', offset: 0.3 },
        { transform: 'none', opacity: 1, filter: 'blur(0px)' },
      ],
      { duration: 950, delay: 160 + i * 80, easing: 'cubic-bezier(.18,.9,.22,1.04)', fill: 'backwards' },
    ));
    Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(() => { busy = false; });
  };

  const doClose = async () => {
    if (reduce) { open = false; f.classList.remove('is-open'); label(); return; }
    busy = true;
    // bring the folder back into view first, so the cards have somewhere visible to fly to
    const fr = btn.getBoundingClientRect();
    if (fr.top < 0 || fr.bottom > innerHeight) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await new Promise((r) => setTimeout(r, 520));
    }
    const list = cards();
    const n = list.length;
    const anims = list.map((c, i) => c.animate(
      [
        { transform: 'none', opacity: 1 },
        { opacity: 1, offset: 0.7 },
        { transform: fromFolder(c, i), opacity: 0 },
      ],
      { duration: 620, delay: (n - 1 - i) * 55, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' },
    ));
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
    f.classList.remove('is-open'); // the flap closes as the last card goes in
    open = false; label();
    anims.forEach((a) => a.cancel());
    busy = false;
  };

  btn.addEventListener('click', () => { if (!busy) (open ? doClose() : doOpen()); });
  closeBtn?.addEventListener('click', () => { if (!busy && open) doClose().then(() => btn.focus({ preventScroll: true })); });
  f.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !busy) { doClose(); btn.focus({ preventScroll: true }); } });
}
