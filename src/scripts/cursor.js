// Custom cursor (v2.5): a precise dot exactly at the pointer + a thin ring that follows with a soft
// lag. States: over links/buttons the ring opens and the dot hides; pressing tightens the ring and
// releasing sends a small ripple from the click point; over draggable things (tree, graph, models)
// the ring stretches sideways; over text fields the native I-beam returns.
// Only for a fine pointer with hover and motion allowed; it never receives clicks (pointer-events none)
// and only animates transform/opacity, so it stays smooth. The ring loop sleeps when settled.

export function initCursor() {
  const ok = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!ok) return;
  const root = document.documentElement;
  const el = document.createElement('div');
  el.className = 'cur';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="cur__ring"></span><span class="cur__dot"></span>';
  document.body.append(el);
  const ring = el.firstElementChild, dot = el.lastElementChild;

  const HIT = 'a, button, summary, label, select, [role="button"], [role="tab"], [role="option"], [data-tip], .tree__link, .lcard, .seg__opt';
  const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]';
  const DRAG = '.holo, .kgraph__canvas, .kgraph canvas, .pmodel, [data-cursor="drag"]';

  let x = -100, y = -100, rx = -100, ry = -100, raf = 0, seen = false, state = '';
  const setState = (s) => { if (s !== state) { state = s; el.dataset.state = s; } };

  let last = 0;
  const loop = (now) => {
    // time-based easing: the ring keeps the same feel even if the page drops frames
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const k = 1 - Math.exp(-dt * 16);
    rx += (x - rx) * k; ry += (y - ry) * k;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    if (Math.abs(x - rx) + Math.abs(y - ry) > 0.2) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; }
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; rx = x; ry = y; root.classList.add('has-cur'); }
    el.classList.add('is-on');
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const t = e.target;
    setState(t.closest?.(TEXT) ? 'text' : t.closest?.(HIT) ? 'hit' : t.closest?.(DRAG) ? 'drag' : '');
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });

  document.addEventListener('pointerleave', () => el.classList.remove('is-on'));
  addEventListener('blur', () => el.classList.remove('is-on'));
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') el.classList.add('is-down'); }, { passive: true });
  addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') return;
    el.classList.remove('is-down');
    if (state === 'text') return;
    const r = document.createElement('span');
    r.className = 'cur__ripple';
    r.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    el.append(r);
    r.addEventListener('animationend', () => r.remove(), { once: true });
  }, { passive: true });
}
