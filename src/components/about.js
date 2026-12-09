import { html, paragraphs } from '../lib/html.js';

export function aboutBody(site) {
  return html`<div class="about prose">
    ${paragraphs(site.profile.about)}
    <ul class="about__facts">
      ${site.languages.map((l) => html`<li><span class="about__fact-label">${l.name}</span> <span class="about__fact-value">${l.level}</span></li>`)}
    </ul>
    ${site.profile.cv ? html`<p class="about__cv"><a href="${site.profile.cv}" download>Download my CV (PDF)</a></p>` : ''}
  </div>`;
}
