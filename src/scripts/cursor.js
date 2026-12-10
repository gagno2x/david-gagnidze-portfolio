// Custom cursor: a small dot that follows exactly, a thin ring that follows with a soft lag,
// and a faint trailing light. It only *decorates* the real cursor:
//  - only with a fine pointer that can hover, and never with reduced motion;
//  - pointer-events: none, so it never intercepts a click, a drag or a text selection;
//  - it fully replaces the arrow (html.has-cursor hides the native one); over text fields the native
//    I-beam comes back and the custom cursor steps aside, so selecting and typing feel normal;
//    and editable text the ring steps aside completely.
// States (from what is under the pointer):
//  link / button  → the ring grows and turns to light
//  [data-cursor="drag"] (graph canvas, tree, 3D models) → the ring widens into a pill that says "drag"
//  text input / textarea / editable → hidden
//  pressed → the ring tightens for a moment

export function initCursor() {
  const ok = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!ok || document.querySelector('.cursor')) return;

  const root = document.createElement('div');
  root.className = 'cursor';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<span class="cursor__trail"></span><span class="cursor__ring"><span class="cursor__label"></span></span><span class="cursor__dot"></span>';
  document.body.append(root);
  const ring = root.querySelector('.cursor__ring');
  const dot = root.querySelector('.cursor__dot');
  const trail = root.querySelector('.cursor__trail');
  const label = root.querySelector('.cursor__label');
  const dragWord = document.querySelector('[data-cursor-drag]')?.dataset.cursorDrag || '';

  let x = -100, y = -100, rx = x, ry = y, tx = x, ty = y, raf = 0, seen = false, state = '';

  const TEXT = 'input:not([type="radio"]):not([type="checkbox"]):not([type="range"]), textarea, select, [contenteditable="true"]';
  const HIT = 'a, button, label[for], summary, [role="button"], .seg__opt, [data-tilt]';
  const classify = (el) => {
    if (!el || el.nodeType !== 1) return '';
    if (el.closest(TEXT)) return 'text';
    if (el.closest('[data-cursor="drag"], canvas[data-drag], .kgraph__canvas, .pmodel, .holo canvas')) return 'drag';
    if (el.closest(HIT)) return 'hit';
    return '';
  };
  const setState = (next) => {
    if (next === state) return;
    state = next;
    root.dataset.state = next;
    label.textContent = next === 'drag' ? dragWord : '';
  };

  const loop = () => {
    raf = 0;
    rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
    tx += (x - tx) * 0.08; ty += (y - ty) * 0.08;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    trail.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
    if (Math.abs(x - rx) + Math.abs(y - ry) + Math.abs(x - tx) + Math.abs(y - ty) > 0.4) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; rx = tx = x; ry = ty = y; root.classList.add('is-on'); document.documentElement.classList.add('has-cursor'); }
    setState(classify(e.target));
    kick();
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') root.classList.add('is-down'); }, { passive: true });
  addEventListener('pointerup', () => root.classList.remove('is-down'), { passive: true });
  document.addEventListener('pointerleave', () => root.classList.remove('is-on'));
  document.addEventListener('pointerenter', () => { if (seen) root.classList.add('is-on'); });
  addEventListener('blur', () => root.classList.remove('is-on'));
}
