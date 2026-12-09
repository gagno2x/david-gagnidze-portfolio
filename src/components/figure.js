// A screenshot shown like a window frame, with a caption.
// With no image yet, shows a designed placeholder instead of a fake screenshot.

import { html, raw, text } from '../lib/html.js';

export function figure(img, { ratio = '16 / 10', eager = false, sizes = '(min-width: 960px) 760px, 100vw' } = {}) {
  if (!img || !img.src) {
    return html`<figure class="frame frame--empty" style="${`--ratio:${ratio}`}">
      <div class="frame__placeholder">
        ${raw('<svg viewBox="0 0 40 52" width="28" height="36" aria-hidden="true"><rect x="1" y="1" width="38" height="50" rx="2"/><line x1="20" y1="1" x2="20" y2="32"/><line x1="1" y1="32" x2="39" y2="32"/></svg>')}
        <span>Screenshot coming soon</span>
      </div>
      ${img?.caption ? html`<figcaption>${text(img.caption)}</figcaption>` : ''}
    </figure>`;
  }
  return html`<figure class="frame" style="${`--ratio:${ratio}`}">
    <img src="${img.src}" alt="${img.alt || ''}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" sizes="${sizes}">
    ${img.caption ? html`<figcaption>${text(img.caption)}</figcaption>` : ''}
  </figure>`;
}
