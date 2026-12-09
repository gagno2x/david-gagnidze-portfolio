// About: a pull statement, the bio in two columns, then quick facts about me
// (school, languages, achievements, courses, interests) — light info, not a CV.

import { html, text, filled, complete } from '../lib/html.js';

export function aboutBody(site) {
  const u = site.ui;
  const pull = site.profile.aboutPull;
  const paras = site.profile.about.filter(filled);
  const edu = site.education[0];
  const traits = (site.profile.traits || []).filter((t) => filled(t.label));
  const facts = [
    edu && [u.factSchool, html`${edu.school}<span class="facts__sub">${edu.note}</span>`],
    [u.factLanguages, html`${site.languages.map((l, i) => html`${i ? html`<span class="facts__sep" aria-hidden="true"></span>` : ''}<span>${l.name} <span class="facts__sub facts__sub--inline">${l.level}</span></span>`)}`],
    site.courses.length && [u.factCourses, html`<ul class="facts__list">${site.courses.map((c) => html`<li>${c.title} <span class="facts__sub facts__sub--inline">${c.provider}, ${c.result.toLowerCase()}</span></li>`)}</ul>`],
    site.interests.length && [u.factInterests, html`<span class="facts__plain">${site.interests.join(', ')}</span>`],
  ].filter(Boolean);
  return html`<div class="about">
    ${filled(pull) ? html`<p class="about__pull voice" data-reveal>${text(pull)}</p>` : ''}
    <div class="about__cols" data-reveal>${paras.map((p) => html`<p>${text(p)}</p>`)}</div>
    ${traits.length ? html`<ul class="traits" data-reveal>
      ${traits.map((t, i) => html`<li class="trait" style="${`--i:${i}`}">
        <button class="trait__card" type="button" aria-pressed="false">
          <span class="trait__face trait__face--front"><span class="trait__label">${t.label}</span><span class="trait__mark" aria-hidden="true"></span></span>
          <span class="trait__face trait__face--back">${filled(t.from) ? html`<span class="trait__from">${t.from}</span>` : html`<span class="trait__from">${t.label}</span>`}</span>
        </button>
      </li>`)}
    </ul>` : ''}
    <dl class="facts" data-reveal>
      ${facts.map(([k, v]) => html`<div class="facts__row"><dt>${k}</dt><dd>${v}</dd></div>`)}
    </dl>
    ${site.profile.cv ? html`<p class="about__cv"><a class="button button--glass" href="${site.profile.cv}" download>${u.downloadCv}</a></p>` : ''}
  </div>`;
}
