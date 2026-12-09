// Small reusable marks built on the lit-window motif.

import { html, raw } from '../lib/html.js';

/** A small window glyph. state: 'lit' | 'half' | 'unlit'. Decorative (aria-hidden). */
export const windowGlyph = (state = 'unlit', className = '') =>
  raw(`<svg class="glyph glyph--${state} ${className}" viewBox="0 0 10 13" width="10" height="13" aria-hidden="true" focusable="false">` +
    `<rect x="0.5" y="0.5" width="9" height="12" rx="1"/>` +
    (state === 'half' ? `<rect class="glyph__fill" x="0.5" y="6.5" width="9" height="6" rx="1"/>` : '') +
    `<line x1="5" y1="0.5" x2="5" y2="8"/><line x1="0.5" y1="8" x2="9.5" y2="8"/></svg>`);

/** Project status → label + glyph state. Edit labels here if you want different wording. */
export const STATUS = {
  live: { label: 'Live', glyph: 'lit' },
  'in-progress': { label: 'In development', glyph: 'half' },
  paused: { label: 'Paused', glyph: 'unlit' },
  planned: { label: 'Planned', glyph: 'unlit' },
};

export const statusTag = (status, labels = {}) => {
  const s = STATUS[status] || STATUS.planned;
  return html`<span class="tag tag--status tag--${status}"><span class="dot dot--${s.glyph}" aria-hidden="true"></span>${labels[status] || s.label}</span>`;
};

/** A divider: hairline with a short run of windows, one lit. */
export const divider = () => html`<div class="divider" aria-hidden="true">
  <span class="divider__line"></span>
  <span class="divider__windows">${windowGlyph('unlit')}${windowGlyph('lit')}${windowGlyph('unlit')}</span>
  <span class="divider__line"></span>
</div>`;

/** Arrow used after "read more" style links. */
export const arrow = () => raw('<span class="arrow" aria-hidden="true">→</span>');
export const external = () => raw('<span class="arrow" aria-hidden="true">↗</span>');
