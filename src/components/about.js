// About: one pull statement in the "voice" face, the rest of the bio in two columns,
// then languages as a quiet row.

import { html, text, filled } from '../lib/html.js';

export function aboutBody(site) {
  const pull = site.profile.aboutPull;
  const remainder = site.profile.about.filter(filled);
  return html`<div class="about">
    ${filled(pull) ? html`<p class="about__pull voice" data-reveal>${text(pull)}</p>` : ''}
    <div class="about__cols" data-reveal>${remainder.map((p) => html`<p>${text(p)}</p>`)}</div>
    <ul class="about__langs" data-reveal>
      ${site.languages.map((l) => html`<li><span class="about__lang">${l.name}</span><span class="about__level">${l.level}</span></li>`)}
    </ul>
    ${site.profile.cv ? html`<p class="about__cv"><a class="button button--glass" href="${site.profile.cv}" download>Download my CV (PDF)</a></p>` : ''}
  </div>`;
}
