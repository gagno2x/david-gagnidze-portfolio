// Skills grouped by use, each with an honest level label. No bars, no percentages.

import { html, text, filled } from '../lib/html.js';

const levelClass = (level) => 'level--' + level.toLowerCase().replace(/[^a-z]+/g, '-');

export function skillsBody(site) {
  return html`<div class="skills">
    <div class="skills__groups">
      ${site.skills.map((g) => html`<div class="skill-group">
        <h3 class="skill-group__title">${g.group}</h3>
        <ul class="skill-group__list">
          ${g.items.map((s) => html`<li class="skill">
            <span class="skill__name">${s.name}</span>
            <span class="level ${levelClass(s.level)}">${s.level}</span>
            ${filled(s.note) ? html`<span class="skill__note">${text(s.note)}</span>` : ''}
          </li>`)}
        </ul>
      </div>`)}
    </div>
    <details class="skills__legend">
      <summary>What the labels mean</summary>
      <dl>
        ${Object.entries(site.skillLevels).map(([k, v]) => html`<div><dt><span class="level ${levelClass(k)}">${k}</span></dt><dd>${v}</dd></div>`)}
      </dl>
    </details>
  </div>`;
}
