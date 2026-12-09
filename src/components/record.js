// Education, achievements, courses and interests — one consistent entry pattern.

import { html, text, filled, complete } from '../lib/html.js';
import { windowGlyph, external } from './glyphs.js';

const year = (y) => (complete(y) ? html`<span class="tabular">${text(y)}</span>` : '');

export function recordBody(site) {
  return html`<div class="record">
    <div class="record__block">
      <h3 class="record__heading">Education</h3>
      <ul class="record__list">
        ${site.education.map((e) => html`<li class="record__item">
          <p class="record__year tabular">${e.dates}</p>
          <div><p class="record__title">${e.school}</p><p class="record__note">${e.note}, ${e.place}</p></div>
        </li>`)}
      </ul>
    </div>

    <div class="record__block">
      <h3 class="record__heading">Achievements</h3>
      <ul class="record__list">
        ${site.awards.map((a) => html`<li class="record__item">
          <p class="record__year">${year(a.year)}</p>
          <div>
            <p class="record__title">${windowGlyph('lit', 'record__glyph')}${a.title}</p>
            ${filled(a.note) ? html`<p class="record__note">${text(a.note)}</p>` : ''}
            ${a.image ? html`<p class="record__note"><a href="${a.image}">View photo or certificate</a></p>` : ''}
          </div>
        </li>`)}
      </ul>
    </div>

    <div class="record__block">
      <h3 class="record__heading">Courses & certificates</h3>
      <ul class="record__list">
        ${site.courses.map((c) => html`<li class="record__item">
          <p class="record__year">${c.provider}</p>
          <div>
            <p class="record__title">${c.title}</p>
            <p class="record__note">${c.result}${c.link ? html` · <a href="${c.link}" rel="noopener" target="_blank">View certificate${external()}</a>` : ''}</p>
          </div>
        </li>`)}
      </ul>
    </div>

    <div class="record__block">
      <h3 class="record__heading">Interests</h3>
      <ul class="interests">${site.interests.map((i) => html`<li class="tag">${i}</li>`)}</ul>
    </div>
  </div>`;
}
