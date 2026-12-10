// Two small discoveries for people who explore:
//  1. Type "davit" anywhere on the page (not in a text field), or the Konami code
//     (↑ ↑ ↓ ↓ ← → ← → B A): a single iridescent ripple washes across the page from the centre.
//  2. A short note in the browser console for developers.
// Harmless: no state, no sound, pointer-events none, a plain fade for reduced motion.

export function initEasterEggs() {
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  const WORD = 'davit';
  let keys = [], typed = '', busy = false;

  const ripple = (x = innerWidth / 2, y = innerHeight / 2) => {
    if (busy) return;
    busy = true;
    const el = document.createElement('div');
    el.className = 'egg-ripple';
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--ex', `${x}px`); el.style.setProperty('--ey', `${y}px`);
    document.body.append(el);
    const done = () => { el.remove(); busy = false; };
    el.addEventListener('animationend', done, { once: true });
    setTimeout(done, 2600);
  };

  addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.closest?.('input, textarea, select, [contenteditable="true"]'))) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys = [...keys, k].slice(-KONAMI.length);
    if (keys.join() === KONAMI.join()) { keys = []; ripple(); }
    if (k.length === 1) {
      typed = (typed + k).slice(-WORD.length);
      if (typed === WORD) { typed = ''; ripple(); }
    }
  });

  try {
    const s1 = 'font: 600 13px/1.6 system-ui, sans-serif; color: #8FD8F2;';
    const s2 = 'font: 12px/1.6 ui-monospace, monospace; color: #A7AFBC;';
    console.log('%cHi, fellow developer 👋%c\nThis site is hand-built: plain Node, no frameworks, WebGL written by hand.\nSource: github.com/gagno2x/david-gagnidze-portfolio\nTry typing "davit" on the page.', s1, s2);
  } catch { /* consoles can be absent */ }
}
