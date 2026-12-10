// Motion & interaction layer (progressive enhancement, respects reduced motion).
//  - [data-reveal] elements rise into place as they enter the viewport, staggered.
//  - .button: pointer-tracked light; large CTAs ([data-magnetic], hero, send) lean towards the pointer.
//  - [data-tilt] cards: 3D tilt with a light sheen that follows the pointer.
//  - Page-wide soft light that follows the pointer (hologram ambience).
// Only transform/opacity/CSS variables are animated, so it stays smooth.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* Hover wave: add one <span class="wave"> layer to every button-like control (see wave.css) -- */
{
  const WAVE = '.button, .lcard, .copy, .tool, .site-nav__toggle, .nohello__go, .kgraph__enter, .kgraph__reset, .seg__opt, .kgraph__card-close';
  const addWave = (el) => {
    if (el.classList.contains('has-wave')) return;
    const s = document.createElement('span');
    s.className = 'wave'; s.setAttribute('aria-hidden', 'true');
    el.classList.add('has-wave'); el.prepend(s);
  };
  $$(WAVE).forEach(addWave);
  // controls that appear later (contact routes, graph cards)
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.nodeType !== 1 || n.classList.contains('wave')) return;
    if (n.matches(WAVE)) addWave(n);
    n.querySelectorAll?.(WAVE).forEach(addWave);
  }))).observe(document.body, { childList: true, subtree: true });
}

/* Reveal on scroll ----------------------------------------------------------- */
if (!reduce && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('motion');
  // Elements that start fully clipped (wipe reveal) can't be observed directly — an element
  // clipped to nothing never "intersects" — so we watch their parent and reveal the children.
  const WIPE = '.prow, .diagram, .contact__formwrap, .section__title, .case__title'; // clipped while hidden: observe the parent instead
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
  // Safety net: anything already on screen or scrolled past (a jump from the menu, a fast fling,
  // returning with Back) is shown at once, so a section never stays as an empty gap.
  let sweepRaf = 0;
  const sweep = () => {
    sweepRaf = 0;
    for (const el of document.querySelectorAll('[data-reveal]:not(.is-in)')) {
      const r = (el.matches(WIPE) ? el.parentElement : el).getBoundingClientRect();
      if (r.top < innerHeight * 0.95) el.classList.add('is-in');
    }
  };
  const queueSweep = () => { if (!sweepRaf) sweepRaf = requestAnimationFrame(sweep); };
  addEventListener('scroll', queueSweep, { passive: true });
  addEventListener('hashchange', () => setTimeout(sweep, 60));
  addEventListener('pageshow', () => setTimeout(sweep, 60));
  setTimeout(sweep, 400);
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

/* Light that follows the pointer — eased, so it glides instead of jumping ------------ */
// Each element keeps a target (where the pointer is) and a current position that moves
// a fraction of the way every frame. One shared rAF loop drives all of them.
const glides = new Set();
let glideRaf = 0;
function glideLoop() {
  glideRaf = 0;
  for (const g of glides) {
    g.x += (g.tx - g.x) * 0.14;
    g.y += (g.ty - g.y) * 0.14;
    g.el.style.setProperty('--mx', `${g.x.toFixed(1)}px`);
    g.el.style.setProperty('--my', `${g.y.toFixed(1)}px`);
    if (Math.abs(g.tx - g.x) < 0.3 && Math.abs(g.ty - g.y) < 0.3) glides.delete(g);
  }
  if (glides.size) glideRaf = requestAnimationFrame(glideLoop);
}
function glide(el, pull = 0) {
  const g = { el, x: 0, y: 0, tx: 0, ty: 0 };
  el.addEventListener('pointerenter', (e) => {
    const r = el.getBoundingClientRect();
    g.x = g.tx = e.clientX - r.left; g.y = g.ty = e.clientY - r.top;
  });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    g.tx = e.clientX - r.left; g.ty = e.clientY - r.top;
    if (pull && !reduce) {
      el.style.setProperty('--pull-x', `${((g.tx / r.width) - 0.5) * pull}px`);
      el.style.setProperty('--pull-y', `${((g.ty / r.height) - 0.5) * pull * 0.6}px`);
    }
    glides.add(g);
    if (!glideRaf) glideRaf = requestAnimationFrame(glideLoop);
  });
  el.addEventListener('pointerleave', () => {
    el.style.setProperty('--pull-x', '0px');
    el.style.setProperty('--pull-y', '0px');
  });
}

if (finePointer) {
  for (const el of $$('[data-light]')) glide(el);
  // Buttons: the highlight follows the pointer; big calls to action also lean towards it (magnetic).
  const MAGNETIC = '[data-magnetic], .hero .button, .composer__send';
  for (const el of $$('.button')) glide(el, el.matches(MAGNETIC) && !reduce ? 10 : 0);

  /* Nav: a glass pill glides between links */
  const list = document.querySelector('.site-nav__list');
  if (list && matchMedia('(min-width: 860px)').matches) {
    const pill = document.createElement('span');
    pill.className = 'nav-pill';
    pill.setAttribute('aria-hidden', 'true');
    list.prepend(pill);
    const moveTo = (a) => {
      const lr = list.getBoundingClientRect(), r = a.getBoundingClientRect();
      pill.style.width = `${r.width}px`;
      pill.style.transform = `translateX(${r.left - lr.left}px)`;
      list.classList.add('has-pill');
    };
    list.addEventListener('pointerover', (e) => { const a = e.target.closest('a'); if (a) moveTo(a); });
    list.addEventListener('focusin', (e) => { const a = e.target.closest('a'); if (a) moveTo(a); });
    list.addEventListener('pointerleave', () => list.classList.remove('has-pill'));
    list.addEventListener('focusout', () => list.classList.remove('has-pill'));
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

/* Tooltips: one small floating label for [data-tooltip] (hover after a beat, or keyboard focus).
   flashTip(el, text) shows a short confirmation (used by copy-email). The target keeps its own
   aria-label; the tooltip itself is aria-hidden and never blocks the pointer. */
let tipEl = null, tipTimer = 0, tipHide = 0, flashing = false;
function tip() {
  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.className = 'tooltip';
    tipEl.setAttribute('aria-hidden', 'true');
    document.body.append(tipEl);
  }
  return tipEl;
}
function placeTip(el, text, kind = '') {
  const t = tip();
  t.textContent = text;
  t.dataset.kind = kind;
  const r = el.getBoundingClientRect();
  t.style.left = '0px'; t.style.top = '0px'; t.classList.remove('is-below');
  const w = t.offsetWidth, h = t.offsetHeight;
  let x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
  let y = r.top - h - 10;
  if (y < 8) { y = r.bottom + 10; t.classList.add('is-below'); }
  t.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  t.style.setProperty('--arrow-x', `${Math.round(r.left + r.width / 2 - x)}px`);
  t.classList.add('is-on');
}
function hideTip() { tipEl?.classList.remove('is-on'); }
export function flashTip(el, text, kind = '') {
  if (!text) return;
  clearTimeout(tipTimer); clearTimeout(tipHide);
  placeTip(el, text, kind);
  flashing = true;
  tipHide = setTimeout(() => { flashing = false; hideTip(); }, 1600);
}
document.addEventListener('pointerover', (e) => {
  const el = e.target.closest?.('[data-tooltip]');
  if (!el || e.pointerType !== 'mouse' || flashing) return;
  clearTimeout(tipTimer); clearTimeout(tipHide);
  tipTimer = setTimeout(() => placeTip(el, el.dataset.tooltip), 380);
});
document.addEventListener('pointerout', (e) => {
  const el = e.target.closest?.('[data-tooltip]');
  if (el && !flashing && !el.contains(e.relatedTarget)) { clearTimeout(tipTimer); tipHide = setTimeout(hideTip, 80); }
});
document.addEventListener('focusin', (e) => {
  const el = e.target.closest?.('[data-tooltip]');
  if (el && el.matches(':focus-visible')) placeTip(el, el.dataset.tooltip);
});
document.addEventListener('focusout', () => { if (!flashing) hideTip(); });
addEventListener('scroll', () => { if (tipEl?.classList.contains('is-on')) hideTip(); }, { passive: true });
