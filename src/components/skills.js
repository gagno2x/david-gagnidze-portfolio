// Skills: two diagrams (orbit + where-used map), then three columns of rows.
// Each level shows as 1–3 lit windows AND its words (colour never carries meaning alone).

import { html, text, filled } from '../lib/html.js';
import { skillOrbit, skillMap } from './skill-diagrams.js';

const LIT = { Explored: 1, 'Currently learning': 1, 'Basic knowledge': 2, 'Use regularly': 3 };
const meter = (level) => {
  const n = LIT[level] ?? 1;
  return html`<span class="meter" aria-hidden="true">${[0, 1, 2].map((i) => html`<i class="${i < n ? 'on' : ''}"></i>`)}</span>`;
};

export function skillsBody(site) {
  return html`<div class="skills">
    <div class="diagrams" data-diagrams>${skillOrbit(site)}${skillMap(site)}</div>
    <dl class="skills__legend" data-reveal>
      ${Object.entries(site.skillLevels).filter(([k]) => site.skills.some((g) => g.items.some((i) => i.level === k))).map(([k, v]) => html`<div>${meter(k)}<dt>${k}</dt><dd>${v}</dd></div>`)}
    </dl>
    <div class="skills__groups">
      ${site.skills.map((g) => html`<div class="skill-group" data-reveal>
        <h3 class="skill-group__title">${g.group}</h3>
        <ul class="skill-group__list">
          ${g.items.map((s) => html`<li class="skill">
            <span class="skill__name">${s.name}</span>
            <span class="skill__level">${meter(s.level)}<span>${s.level}</span></span>
            ${filled(s.note) ? html`<span class="skill__note">${text(s.note)}</span>` : ''}
          </li>`)}
        </ul>
      </div>`)}
    </div>
  </div>`;
}
