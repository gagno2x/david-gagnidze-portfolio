import { initCursor } from './cursor.js';
// Progressive enhancement only — every page works without this file.
// 1. Mobile menu  2. Current-section highlighting  3. Tbilisi time  4. Contact form

import { flashTip } from './interactions.js';

import { initEasterEggs } from './eggs.js';

initCursor();
initEasterEggs();

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* 1. Navigation ------------------------------------------------------ */
const navRoot = $('[data-nav-root]');
if (navRoot) {
  const toggle = $('.site-nav__toggle', navRoot);
  const list = $('.site-nav__list', navRoot);
  toggle.hidden = false;

  const setOpen = (open) => {
    navRoot.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.site-nav__toggle-label', toggle).textContent = open ? (toggle.dataset.close || 'Close') : (toggle.dataset.menu || 'Menu');
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  list.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  navRoot.addEventListener('focusout', (e) => { if (navRoot.classList.contains('is-open') && !navRoot.contains(e.relatedTarget)) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navRoot.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (navRoot.classList.contains('is-open') && !navRoot.contains(e.target)) setOpen(false);
  });

  const onScroll = () => navRoot.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* 1b. Theme toggle (dark ↔ light), remembered per browser ------------------------ */
{
  const btn = $('[data-theme-toggle]');
  if (btn) {
    btn.hidden = false;
    const root = document.documentElement;
    const cur = () => (root.dataset.theme === 'light' ? 'light' : 'dark');
    const sync = () => btn.setAttribute('aria-label', cur() === 'light' ? btn.dataset.toDark : btn.dataset.toLight);
    sync();
    btn.addEventListener('click', () => {
      const next = cur() === 'light' ? 'dark' : 'light';
      const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
      const apply = async () => {
        root.classList.add('theme-switching'); // no colour transitions mid-switch: everything changes at once
        root.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch {}
        sync();
        document.dispatchEvent(new CustomEvent('themechange', { detail: next }));
        await frame(); await frame(); // let the canvases (hologram, graph, background) repaint first
      };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // the new theme spreads out from the button as a circle (not the page-turn used between pages)
        const r = btn.getBoundingClientRect();
        root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
        root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
        root.classList.add('theme-vt');
        const vt = document.startViewTransition(apply);
        vt.finished.finally(() => root.classList.remove('theme-vt', 'theme-switching'));
      } else apply().then(() => root.classList.remove('theme-switching'));
    });
  }
}

/* 2. Current section: lights the section's window marker + nav link -- */
const sections = $$('[data-section]');
if (sections.length && 'IntersectionObserver' in window) {
  // a section can have several links (top nav + side index): keep all of them
  const links = new Map();
  for (const a of $$('[data-nav]')) { if (!links.has(a.dataset.nav)) links.set(a.dataset.nav, []); links.get(a.dataset.nav).push(a); }
  const visible = new Map();
  const update = () => {
    let best = null;
    for (const [el, ratio] of visible) if (!best || ratio > visible.get(best)) best = el;
    for (const s of sections) {
      const on = s === best;
      s.classList.toggle('is-current', on);
      for (const link of links.get(s.id) || []) on ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current');
    }
    // the ambient light shifts a little per section (ambient.js / ambient.css read this)
    const id = best?.id || 'top';
    if (document.documentElement.dataset.section !== id) {
      document.documentElement.dataset.section = id;
      document.dispatchEvent(new CustomEvent('sectionchange', { detail: id }));
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.set(e.target, e.intersectionRatio) : visible.delete(e.target);
    update();
  }, { rootMargin: '-35% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
  sections.forEach((s) => io.observe(s));
}

/* 2b. Arriving at a section via a link: heading catches the light once ------------------ */
{
  const arrive = (id) => {
    const sec = document.getElementById(id);
    if (!sec || !sec.matches('[data-section]')) return;
    sec.classList.remove('is-arrived');
    void sec.offsetWidth;
    sec.classList.add('is-arrived');
    setTimeout(() => sec.classList.remove('is-arrived'), 2200);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const id = a.getAttribute('href').split('#')[1];
    if (id) setTimeout(() => arrive(id), 450);
  });
  if (location.hash) setTimeout(() => arrive(location.hash.slice(1)), 600);
  // …and the same whenever a section scrolls into view, so it is always there, not a one-off
  if ('IntersectionObserver' in window) {
    const seen = new WeakMap();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !seen.get(e.target)) { seen.set(e.target, true); arrive(e.target.id); }
      if (!e.isIntersecting) seen.set(e.target, false);
    }), { threshold: 0.3 });
    document.querySelectorAll('[data-section][id]').forEach((s) => io.observe(s));
  }
}

/* 3. Local time in Tbilisi (hero strip + footer); footer window lit at night ------ */
{
  const timeEls = $$('[data-local-time]');
  const night = $('[data-night-window]');
  const tick = () => {
    for (const el of timeEls) {
      const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.tz });
      const t = fmt.format(new Date());
      el.textContent = el.dataset.format === 'place' ? `${el.dataset.place || 'Tbilisi'} ${t}` : t;
      if (night) {
        const h = Number(t.slice(0, 2));
        const isNight = h >= 18 || h < 7;
        night.classList.toggle('dot--lit', isNight);
        night.classList.toggle('dot--unlit', !isNight);
      }
    }
  };
  if (timeEls.length) { tick(); setInterval(tick, 30_000); }
}

/* 3b. Copy email (with a confirmation tooltip from interactions.js) ---------------------- */
for (const btn of $$('[data-copy]')) {
  btn.hidden = false;
  const label = $('.copy__label', btn);
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.classList.add('is-done');
      label.textContent = btn.dataset.copied || '';
      flashTip(btn, btn.dataset.copiedTip || btn.dataset.copied || '', 'ok');
    } catch {
      const addr = $('.contact__address');
      if (addr) getSelection().selectAllChildren(addr);
      label.textContent = btn.dataset.selected || '';
      flashTip(btn, btn.dataset.selected || '');
    }
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => { btn.classList.remove('is-done'); label.textContent = ''; }, 1600);
  });
}

/* 3c. Stairwell index: visible after the hero; current section lit ------------------- */
{
  const stair = $('[data-stair]');
  const hero = $('.hero');
  if (stair) stair.hidden = false;
  if (stair && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => stair.classList.toggle('is-visible', !e.isIntersecting), { threshold: 0.15 }).observe(hero);
  }
  // Alive: it opens when the pointer comes near the right edge, labels cascade in, dots swell
  // like a dock as the pointer passes, a light glides to the hovered row, and the rail fills with
  // how far down the page you are.
  if (stair && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const items = $$('li', stair);
    const glide = $('.stair__glide', stair);
    let open = false, closeT = 0, raf = 0, py = -1;
    const setOpen = (v) => {
      clearTimeout(closeT);
      if (v) { if (!open) { open = true; stair.classList.add('is-open'); } }
      else closeT = setTimeout(() => { open = false; stair.classList.remove('is-open'); items.forEach((li) => li.style.setProperty('--m', 0)); glide.style.opacity = 0; }, 260);
    };
    const paint = () => {
      raf = 0;
      let best = null, bestD = 1e9;
      for (const li of items) {
        const r = li.getBoundingClientRect(), c = r.top + r.height / 2, d = Math.abs(py - c);
        li.style.setProperty('--m', Math.max(0, 1 - d / 70).toFixed(3));
        if (d < bestD) { bestD = d; best = r; }
      }
      if (best && bestD < 30) {
        const sr = stair.getBoundingClientRect();
        glide.style.transform = `translateY(${(best.top - sr.top).toFixed(1)}px)`; glide.style.opacity = 1;
      } else glide.style.opacity = 0;
    };
    addEventListener('pointermove', (e) => {
      if (!stair.classList.contains('is-visible')) return;
      const r = stair.getBoundingClientRect();
      const near = innerWidth - e.clientX < 110 && e.clientY > r.top - 60 && e.clientY < r.bottom + 60;
      setOpen(near || stair.matches(':hover'));
      if (open) { py = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }
    }, { passive: true });
    stair.addEventListener('focusin', () => setOpen(true));
    stair.addEventListener('focusout', () => setOpen(false));
  }
  if (stair) {
    const fill = $('.stair__fill', stair);
    let fr = 0;
    const progress = () => { fr = 0; const h = document.documentElement.scrollHeight - innerHeight; fill.style.transform = `scaleY(${h > 0 ? Math.min(1, scrollY / h).toFixed(3) : 0})`; };
    addEventListener('scroll', () => { if (!fr) fr = requestAnimationFrame(progress); }, { passive: true });
    progress();
  }
  // Case study "On this page" list follows the reader.
  const toc = $('[data-toc]');
  if (toc && 'IntersectionObserver' in window) {
    const links = new Map($$('a', toc).map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        for (const a of links.values()) a.removeAttribute('aria-current');
        links.get(e.target.id)?.setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-20% 0px -70% 0px' });
    for (const id of links.keys()) { const h = document.getElementById(id); if (h) io.observe(h); }
  }
}

/* 3e. Ambient background (dust in the projector light) ------------------------------ */
{
  const dust = $('.ambient__dust');
  const saveData = navigator.connection?.saveData;
  if (dust && !saveData) {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    idle(() => import('./ambient.js').then(({ mountAmbient }) => mountAmbient(dust)).catch(() => {}));
  }
}

/* 3d. Hologram ------------------------------------------------------------------------ */
const graphRoots = $$('[data-kgraph]');
if (graphRoots.length) import('./graph.js').then(({ mountGraph }) => graphRoots.forEach((g) => mountGraph(g))).catch(() => {});

const holoRoots = $$('[data-hologram]');
if (holoRoots.length) {
  import('./hologram.js').then(({ mountHologram }) => holoRoots.forEach((r) => mountHologram(r))).catch(() => {});
}

// Project models (cards + case-study pages): small draggable hologram models.
// A model under a real image is only a fallback: it starts only if the image fails to load.
{
  const all = $$('[data-pmodel]');
  const coverOf = (m) => m.parentElement?.querySelector('.pmedia__img');
  const mount = (roots) => roots.length && import('./holo-models.js').then(({ mountModels }) => mountModels(roots)).catch(() => {});
  mount(all.filter((m) => !coverOf(m)));
  all.filter(coverOf).forEach((m) => coverOf(m).addEventListener('error', () => mount([m]), { once: true }));
}

/* 4. Contact form: the composer + No-Hello check live in ./contact.js (loaded only when needed) */
{
  const contactForm = $('[data-contact-form]');
  if (contactForm) import('./contact.js').then(({ mountContact }) => mountContact(contactForm)).catch((err) => console.error(err));
}

/* Courses path: when the list comes on screen, the steps land one by one (courses.css, .is-run);
   once the current course has arrived, its prompt types a line of Python ------------------- */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const type = (el, delay) => {
    const text = el.dataset.typed;
    let i = 0;
    const step = () => { el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, 38 + Math.random() * 60); };
    setTimeout(step, delay);
  };
  document.querySelectorAll('[data-cpath]').forEach((list) => {
    const typed = list.querySelectorAll('.course__typed[data-typed]');
    if (reduce || !('IntersectionObserver' in window)) { typed.forEach((el) => (el.textContent = el.dataset.typed)); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      list.classList.add('is-run');
      typed.forEach((el) => type(el, Number(el.dataset.after) || 400));
    }, { threshold: 0.35 });
    io.observe(list);
  });
}

/* Nav capsule: the glass lozenge glides to the hovered link and rests under the current section */
{
  const nav = document.querySelector('.site-nav nav');
  const ind = nav?.querySelector('.site-nav__ind');
  const list = nav?.querySelector('.site-nav__list');
  if (ind && list && matchMedia('(min-width: 860px)').matches) {
    const place = (a) => {
      if (!a) { ind.classList.remove('is-on'); return; }
      const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
      ind.style.width = `${r.width}px`; ind.style.height = `${r.height}px`;
      ind.style.transform = `translate(${r.left - n.left}px, ${r.top - n.top}px)`;
      ind.classList.add('is-on');
    };
    const current = () => list.querySelector('a[aria-current="true"]');
    list.addEventListener('pointerover', (e) => { const a = e.target.closest('a'); if (a) place(a); });
    list.addEventListener('focusin', (e) => { const a = e.target.closest('a'); if (a) place(a); });
    list.addEventListener('pointerleave', () => place(current()));
    list.addEventListener('focusout', () => setTimeout(() => { if (!list.contains(document.activeElement)) place(current()); }, 0));
    new MutationObserver(() => { if (!list.matches(':hover')) place(current()); }).observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    addEventListener('resize', () => place(list.matches(':hover') ? null : current()), { passive: true });
    document.fonts?.ready.then(() => place(current()));
  }
}

/* Pause looping CSS animations in parts of the page that are off screen (see .anim-off) ---- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('anim-off', !e.isIntersecting)), { rootMargin: '120px 0px' });
  document.querySelectorAll('[data-section], .hero, .site-footer').forEach((el) => io.observe(el));
}
