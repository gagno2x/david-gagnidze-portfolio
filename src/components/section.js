// A home-page section: heading in the sticky left rail (with a window marker that
// lights while the section is on screen), content on the right.

import { html, text } from '../lib/html.js';
import { windowGlyph, divider } from './glyphs.js';

export function section({ id, heading, intro, body, className = '', rule = true }) {
  return html`<section class="section ${className}" id="${id}" aria-labelledby="${id}-title" data-section>
  ${rule ? html`<div class="container section__rule">${divider()}</div>` : ''}
  <div class="container section__grid">
    <div class="section__rail"><div class="section__rail-inner">
      <h2 class="section__title" id="${id}-title">${windowGlyph('unlit', 'section__marker')}<span>${heading}</span></h2>
      ${intro ? html`<p class="section__intro">${text(intro)}</p>` : ''}
    </div></div>
    <div class="section__body">${body}</div>
  </div>
</section>`;
}
