// About (v2.4): an editorial page, not a stack of cards.
//  1. the pull line and the bio side by side;
//  2. "three things about me": each trait with the real fact behind it, set as type between
//     hairlines (no flip, nothing hidden — the award is right there under the trait);
//  3. an index of facts — school, languages, courses (finished → learning now), interests —
//     as labelled rows, two columns on wide screens.

import { html, raw, text, filled, complete } from '../lib/html.js';

// Small line marks for the three traits (idea, podium, flight path). Decorative only.
const TRAIT_GLYPHS = [
  raw('<svg viewBox="0 0 32 32"><path d="M16 4.5a8 8 0 0 0-4.6 14.6c.9.6 1.4 1.6 1.4 2.6V23h6.4v-1.3c0-1 .5-2 1.4-2.6A8 8 0 0 0 16 4.5Z"/><path d="M13 26.5h6M16 9.5v4M13.6 12l2.4 1.5 2.4-1.5"/></svg>'),
  raw('<svg viewBox="0 0 32 32"><path d="M4 27.5h24M6 27.5V18h7v9.5M13 27.5V12h7v15.5M20 27.5V21h6v6.5"/><path d="m16.5 5 .9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3Z"/></svg>'),
  raw('<svg viewBox="0 0 32 32"><path d="M4 22c5-1 9-4 12-8s6-7 12-8"/><path d="m24 5.5 4.3.4-1.8 3.9"/><circle cx="6" cy="24" r="2.2"/><path d="M3 28.5h26" stroke-dasharray="1.5 3"/></svg>'),
];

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
        <span class="course__meta">${[c.provider, c.status === 'done' ? [u.courseDone, c.result && c.result.toLowerCase()].filter(Boolean).join(', ') : u.courseActive].filter(Boolean).join(' · ')}</span>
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
    ${traits.length ? html`<section class="atraits" aria-labelledby="atraits-h" data-reveal>
      <h3 class="atraits__label" id="atraits-h">${u.aboutTraits}</h3>
      <ol class="atraits__list">
        ${traits.map((t, i) => html`<li class="atrait" style="${`--i:${i}`}">
          <span class="atrait__num data" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <span class="atrait__glyph" aria-hidden="true">${TRAIT_GLYPHS[i % TRAIT_GLYPHS.length]}</span>
          <span class="atrait__name">${t.label}</span>
          ${filled(t.from) ? html`<span class="atrait__from">${t.from}</span>` : ''}
        </li>`)}
      </ol>
    </section>` : ''}
    <dl class="facts facts--index" data-reveal>
      ${facts.map(([k, v], n) => html`<div class="facts__row facts__row--${factCls[n] || 'more'}"><dt>${k}</dt><dd>${v}</dd></div>`)}
    </dl>
    ${site.profile.cv ? html`<p class="about__cv"><a class="button button--glass" href="${site.profile.cv}" download>${u.downloadCv}</a></p>` : ''}
  </div>`;
}
