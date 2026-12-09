// Experience & leadership: a vertical timeline. Unknown dates show as "dates to confirm"
// instead of being guessed.

import { html, text, filled, complete } from '../lib/html.js';

// Unknown dates are simply left out (no guessed dates).
const dateLabel = (d) => (complete(d) ? html`<p class="timeline__date tabular">${text(d)}</p>` : '');

export function experienceBody(site) {
  return html`<ol class="timeline">
    ${site.experience.map((e) => html`<li class="timeline__item">
      ${dateLabel(e.dates)}
      <h3 class="timeline__title">${e.title}</h3>
      <p class="timeline__org">${e.org}<span class="timeline__place">${e.place}</span></p>
      ${filled(e.body) ? html`<p class="timeline__body">${text(e.body)}</p>` : ''}
    </li>`)}
  </ol>`;
}
