// About: a pull statement, the bio in two columns, then quick facts about me
// (school, languages, achievements, courses, interests) — light info, not a CV.

import { html, text, filled, complete } from '../lib/html.js';

export function aboutBody(site) {
  const u = site.ui;
  const pull = site.profile.aboutPull;
  const paras = site.profile.about.filter(filled);
  const edu = site.education[0];
  const traits = (site.profile.traits || []).filter((t) => filled(t.label));
  const ring = (c) => {
    // progress ring: a full circle for finished courses, a slowly turning arc for current ones
    const R = 22, L = 2 * Math.PI * R, pct = c.status === 'done' ? Math.max(0, Math.min(100, c.progress ?? 100)) : 0;
    return html`<span class="course__ring${c.status === 'active' ? ' course__ring--active' : ''}" aria-hidden="true">
      <svg viewBox="0 0 56 56"><circle class="course__track" cx="28" cy="28" r="${R}"></circle>
        ${c.status === 'done'
          ? html`<circle class="course__arc" cx="28" cy="28" r="${R}" style="${`--len:${L.toFixed(1)};--off:${(L * (1 - pct / 100)).toFixed(1)}`}"></circle>`
          : html`<circle class="course__spin" cx="28" cy="28" r="${R}" style="${`--len:${L.toFixed(1)}`}"></circle>`}
      </svg>
      ${c.status === 'done' ? html`<span class="course__pct">${pct}%</span>` : html`<span class="course__live"></span>`}
    </span>`;
  };
  const note = site.interestNote;
  const facts = [
    edu && [u.factSchool, html`${edu.school}<span class="facts__sub">${edu.note}</span>`],
    [u.factLanguages, html`<ul class="langs">${site.languages.map((l) => html`<li class="lang">
      <span class="lang__name">${l.name}</span>
      <span class="lang__meter" role="img" aria-label="${`${l.meter || 0} ${u.langMeter}`}">${[1, 2, 3, 4, 5].map((n) => html`<i class="${n <= (l.meter || 0) ? 'is-on' : ''}" style="${`--n:${n}`}"></i>`)}</span>
      <span class="lang__level">${l.level}</span>
    </li>`)}</ul>`],
    site.courses.length && [u.factCourses, html`<ul class="courses courses--path">${site.courses.map((c) => html`<li class="course${c.status === 'active' ? ' course--active' : ''}">
      ${ring(c)}
      <span class="course__body">
        <span class="course__title">${c.link ? html`<a href="${c.link}" rel="noopener">${c.title}</a>` : c.title}</span>
        <span class="course__meta">${c.provider} · ${c.status === 'done' ? `${u.courseDone}, ${c.result.toLowerCase()}` : u.courseActive}</span>
        ${c.status === 'active' ? html`<span class="course__now" aria-hidden="true">
          <span class="course__code"><span class="course__prompt">&gt;&gt;&gt;</span> <span class="course__typed" data-typed="${u.courseCode}"></span><span class="course__caret"></span></span>
          <span class="course__track-bar">${Array.from({ length: 18 }, (_, k) => html`<i style="${`--k:${k}`}"></i>`)}</span>
        </span>` : ''}
      </span>
    </li>`)}</ul>`],
    site.interests.length && [u.factInterests, html`<ul class="chips">${site.interests.map((it, i) => html`<li class="${note && note.index === i ? 'chip chip--lead' : 'chip'}">${it}${note && note.index === i && filled(note.text) ? html`<span class="chip__note">${note.text}</span>` : ''}</li>`)}</ul>`],
  ].filter(Boolean);
  const factCls = ['school', 'langs', 'courses', 'interests'];
  return html`<div class="about">
    <div class="about__lead">
      ${filled(pull) ? html`<p class="about__pull voice" data-reveal>${text(pull)}</p>` : ''}
      <div class="about__cols" data-reveal>${paras.map((p) => html`<p>${text(p)}</p>`)}</div>
    </div>
    ${traits.length ? html`<ul class="traits" data-reveal>
      ${traits.map((t, i) => html`<li class="trait" style="${`--i:${i}`}">
        <button class="trait__card" type="button" aria-pressed="false">
          <span class="trait__face trait__face--front"><span class="trait__num data" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="trait__label">${t.label}</span><span class="trait__mark" aria-hidden="true"></span></span>
          <span class="trait__face trait__face--back">${filled(t.from) ? html`<span class="trait__from">${t.from}</span>` : html`<span class="trait__from">${t.label}</span>`}</span>
        </button>
      </li>`)}
    </ul>` : ''}
    <dl class="facts" data-reveal>
      ${facts.map(([k, v], n) => html`<div class="facts__row facts__row--${factCls[n] || 'more'}"><dt>${k}</dt><dd>${v}</dd></div>`)}
    </dl>
    ${site.profile.cv ? html`<p class="about__cv"><a class="button button--glass" href="${site.profile.cv}" download>${u.downloadCv}</a></p>` : ''}
  </div>`;
}
