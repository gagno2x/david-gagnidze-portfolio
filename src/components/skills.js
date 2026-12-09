// Skills: two diagrams (orbit + where-used map), then three columns of rows.
// Each level shows as 1–3 lit windows AND its words (colour never carries meaning alone).

import { html, text, filled } from '../lib/html.js';
import { skillOrbit, skillMap } from './skill-diagrams.js';

// Honest levels as a 4-stop track: Explored → Currently learning → Basic knowledge → Use regularly.
// The words are always shown next to it; the track only shows where that word sits on the scale.
const ORDER = ['Explored', 'Currently learning', 'Basic knowledge', 'Use regularly'];
const level = (name) => {
  const n = Math.max(0, ORDER.indexOf(name)) + 1;
  return html`<span class="lvl" style="${`--lvl:${n}`}" data-lvl="${n}">
    <span class="lvl__track" aria-hidden="true"><span class="lvl__fill"></span>${ORDER.map((_, i) => html`<i class="${i < n ? 'on' : ''}${i === n - 1 ? ' now' : ''}"></i>`)}</span>
    <span class="lvl__text">${name}</span>
  </span>`;
};

export function skillsBody(site) {
  return html`<div class="skills">
    <div class="diagrams" data-diagrams>${skillOrbit(site)}${skillMap(site)}</div>
    <div class="scale" data-reveal>
      <p class="scale__title">How to read the levels</p>
      <ol class="scale__stops">
        ${ORDER.map((k, i) => html`<li style="${`--i:${i}`}"><span class="scale__dot" aria-hidden="true"></span><span class="scale__name">${k}</span><span class="scale__desc">${site.skillLevels[k]}</span></li>`)}
      </ol>
    </div>
    <div class="skills__groups">
      ${site.skills.map((g) => html`<div class="skill-group" data-reveal>
        <h3 class="skill-group__title">${g.group}</h3>
        <ul class="skill-group__list">
          ${g.items.map((s) => html`<li class="skill">
            <span class="skill__name">${s.name}</span>
            ${level(s.level)}
            ${filled(s.note) ? html`<span class="skill__note">${text(s.note)}</span>` : ''}
          </li>`)}
        </ul>
      </div>`)}
    </div>
  </div>`;
}
