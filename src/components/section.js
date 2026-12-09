// A home-page section: a full-width hairline ("floor slab"), a split header
// (heading left, intro right on desktop), then full-width content.

import { html, text } from '../lib/html.js';

export function section({ id, heading, intro, body, className = '' }) {
  return html`<section class="section section--${id} ${className}" id="${id}" aria-labelledby="${id}-title" data-section>
  <div class="container">
    <div class="section__slab" aria-hidden="true"></div>
    <header class="section__head">
      <h2 class="section__title" id="${id}-title" data-text="${heading}" data-reveal>${heading}</h2>
      ${intro ? html`<p class="section__intro" data-reveal>${text(intro)}</p>` : ''}
    </header>
    <div class="section__body">${body}</div>
  </div>
</section>`;
}
