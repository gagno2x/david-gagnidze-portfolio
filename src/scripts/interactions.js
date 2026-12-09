// Motion & interaction layer (progressive enhancement, respects reduced motion).
//  - [data-reveal] elements rise into place as they enter the viewport, staggered.
//  - .button: pointer-tracked specular light + slight magnetic pull.
//  - [data-tilt] cards: 3D tilt with a light sheen that follows the pointer.
//  - Page-wide soft light that follows the pointer (hologram ambience).
// Only transform/opacity/CSS variables are animated, so it stays smooth.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* Reveal on scroll ----------------------------------------------------------- */
if (!reduce && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('motion');
  // Elements that start fully clipped (wipe reveal) can't be observed directly — an element
  // clipped to nothing never "intersects" — so we watch their parent and reveal the children.
  const WIPE = '.prow, .diagram, .contact__formwrap';
  const byParent = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const kids = byParent.get(e.target);
      if (kids) {
        for (const k of kids) {
          const r = k.getBoundingClientRect();
          if (r.top < innerHeight * 0.92) k.classList.add('is-in');
        }
        if (kids.every((k) => k.classList.contains('is-in'))) io.unobserve(e.target);
        continue;
      }
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: [0, 0.08, 0.2, 0.4, 0.6, 0.8, 1] });
  // Wiped elements are also re-checked on scroll, since their parent may already be in view.
  const pending = () => {
    for (const kids of byParent.values()) for (const k of kids) {
      if (!k.classList.contains('is-in') && k.parentElement.getBoundingClientRect().top < innerHeight) {
        const r = k.getBoundingClientRect();
        if (r.top < innerHeight * 0.92) k.classList.add('is-in');
      }
    }
  };
  addEventListener('scroll', pending, { passive: true });
  // Stagger children inside the same parent.
  const groups = new Map();
  for (const el of $$('[data-reveal]')) {
    const key = el.parentElement;
    const i = groups.get(key) || 0;
    el.style.setProperty('--reveal-i', i);
    groups.set(key, i + 1);
    if (el.matches(WIPE)) {
      const p = el.parentElement;
      if (!byParent.has(p)) { byParent.set(p, []); io.observe(p); }
      byParent.get(p).push(el);
    } else io.observe(el);
  }
}

/* Light that follows the pointer on buttons + magnetic pull -------------------- */
if (finePointer) {
  for (const btn of $$('.button')) {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      btn.style.setProperty('--mx', `${x}px`);
      btn.style.setProperty('--my', `${y}px`);
      if (!reduce) btn.style.setProperty('--pull', `translate(${(x / r.width - 0.5) * 6}px, ${(y / r.height - 0.5) * 5}px)`);
    });
    btn.addEventListener('pointerleave', () => btn.style.setProperty('--pull', 'translate(0, 0)'));
  }

  for (const el of $$('[data-light]')) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  /* 3D tilt cards ---------------------------------------------------------------- */
  for (const card of $$('[data-tilt]')) {
    let raf = 0;
    card.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        card.style.setProperty('--sx', `${nx * 100}%`);
        card.style.setProperty('--sy', `${ny * 100}%`);
        if (!reduce) {
          card.style.setProperty('--rx', `${(0.5 - ny) * 7}deg`);
          card.style.setProperty('--ry', `${(nx - 0.5) * 9}deg`);
        }
      });
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }

  /* Page light ----------------------------------------------------------------- */
  if (!reduce) {
    let raf = 0, x = 0, y = 0;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--px', `${x}px`);
        document.documentElement.style.setProperty('--py', `${y}px`);
      });
    }, { passive: true });
  }
}

/* Press feedback for touch (ripple-free: a quick scale) ----------------------- */
for (const el of $$('.button, [data-tilt] a')) {
  el.addEventListener('pointerdown', () => el.classList.add('is-pressed'));
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, () => el.classList.remove('is-pressed'));
}
