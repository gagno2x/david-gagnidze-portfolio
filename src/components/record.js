// Education, achievements and courses as one ledger (year column + entry), then interests.

import { html, text, filled, complete } from '../lib/html.js';

const when = (v) => (complete(v) ? text(v) : '');

export function recordBody(site) {
  const row = (yr, title, note, extra = '') => html`<li class="ledger__row" data-reveal>
    <span class="ledger__year data">${yr}</span>
    <div class="ledger__entry"><p class="ledger__title">${title}</p>${note ? html`<p class="ledger__note">${note}</p>` : ''}${extra}</div>
  </li>`;
  return html`<div class="record">
    <div class="ledger">
      <h3 class="ledger__head">Education</h3>
      <ul>${site.education.map((e) => row(when(e.dates), e.school, `${clean2(e.note)}, ${e.place}`))}</ul>
    </div>
    <div class="ledger">
      <h3 class="ledger__head">Achievements</h3>
      <ul>${site.awards.map((a) => row(when(a.year), a.title, filled(a.note) ? text(a.note) : '',
        a.image ? html`<p class="ledger__note"><a href="${a.image}">View photo or certificate</a></p>` : ''))}</ul>
    </div>
    <div class="ledger">
      <h3 class="ledger__head">Courses and certificates</h3>
      <ul>${site.courses.map((c) => row(c.provider, c.title, c.result,
        c.link ? html`<p class="ledger__note"><a href="${c.link}" rel="noopener" target="_blank">View certificate<span class="arrow" aria-hidden="true">↗</span></a></p>` : ''))}</ul>
    </div>
    <div class="ledger ledger--interests" data-reveal>
      <h3 class="ledger__head">Interests</h3>
      <p class="interests">${site.interests.map((i, k) => html`${k ? html`<span aria-hidden="true">  </span>` : ''}<span>${i}</span>`)}</p>
    </div>
  </div>`;
}
const clean2 = (s) => s;
