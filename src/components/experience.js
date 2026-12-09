// Experience as "floors": full-width rows — role, organisation + place, period.
// Unknown periods are left out (never guessed).

import { html, text, filled, complete } from '../lib/html.js';

export function experienceBody(site) {
  return html`<ol class="floors">
    ${site.experience.map((e) => html`<li class="floor" data-reveal>
      <div class="floor__role"><h3>${e.title}</h3></div>
      <p class="floor__org">${e.org}<span>${e.place}</span></p>
      <p class="floor__when data">${complete(e.dates) ? text(e.dates) : ''}</p>
      ${filled(e.body) ? html`<p class="floor__body">${text(e.body)}</p>` : ''}
    </li>`)}
  </ol>`;
}
