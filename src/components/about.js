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
  // Courses as a path (v2.8). A finished course gets a seal: a glass disc whose ring draws itself,
  // a tick, and its result written round the rim, which slowly turns. The current course gets a
  // small "object" being built: three orbits around a core with the course's short name, plus a
  // prompt that types a line of Python and a live build line. All motion: courses.css + main.js.
  const seal = (c, ci) => {
    const pct = Math.max(0, Math.min(100, c.progress ?? 100));
    const base = `${(c.result || u.courseDone).toUpperCase()} ✦ ${pct}% ✦ `;
    const rim = base.length < 16 ? base.repeat(2) : base;
    const id = `seal-${site.lang}-${ci}`;
    return html`<span class="cstep__node cseal" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <defs><path id="${id}" d="M32 32 m-23 0 a23 23 0 1 1 46 0 a23 23 0 1 1 -46 0"></path></defs>
        <circle class="cseal__disc" cx="32" cy="32" r="30"></circle>
        <circle class="cseal__ring" cx="32" cy="32" r="30" pathLength="100"></circle>
        <g class="cseal__rim"><text><textPath href="${`#${id}`}" textLength="143" lengthAdjust="spacing">${rim}</textPath></text></g>
        <circle class="cseal__core" cx="32" cy="32" r="14"></circle>
        <path class="cseal__tick" d="M25.5 32.5 l4.5 4.6 l8.8 -10" pathLength="100"></path>
      </svg>
    </span>`;
  };
  const orbit = (c) => html`<span class="cstep__node corbit" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <circle class="corbit__halo" cx="32" cy="32" r="30" pathLength="100"></circle>
        ${[0, 60, 120].map((deg, k) => html`<g transform="${`rotate(${deg} 32 32)`}"><g transform="translate(32 32) scale(1 0.38)">
          <circle class="corbit__path" r="25"></circle>
          <g class="${`corbit__spin corbit__spin--${k}`}"><circle class="corbit__e" cx="25" cy="0" r="3.6"></circle></g>
        </g></g>`)}
        <circle class="corbit__core" cx="32" cy="32" r="11"></circle>
      </svg>
      <span class="corbit__label">${c.short || ''}</span>
    </span>`;
  const done = site.courses.filter((c) => c.status === 'done').length;
  const courseList = html`<ol class="cpath" data-cpath style="${`--n:${site.courses.length}`}">${site.courses.map((c, ci) => {
    const active = c.status === 'active';
    const num = String(ci + 1).padStart(2, '0');
    const title = c.link ? html`<a href="${c.link}" rel="noopener">${c.title}</a>` : c.title;
    return html`<li class="${`cstep cstep--${active ? 'active' : 'done'}`}" style="${`--ci:${ci}`}">
      ${active ? orbit(c) : seal(c, ci)}
      <div class="cstep__card">
        <span class="cstep__top"><span class="cstep__num">${num}</span>${c.provider ? html`<span class="cstep__by">${c.provider}</span>` : ''}${active ? html`<span class="cstep__now">${u.courseNow}</span>` : ''}</span>
        <span class="cstep__title">${title}</span>
        <span class="cstep__badges">
          ${active
            ? html`<span class="cbadge cbadge--live"><i aria-hidden="true"></i>${u.courseActive}</span>`
            : html`<span class="cbadge cbadge--done"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.3l2.3 2.3 4.7-5"></path></svg>${u.courseDone}</span>${c.result ? html`<span class="cbadge cbadge--star"><span aria-hidden="true">✦</span>${c.result}</span>` : ''}`}
        </span>
        ${active ? html`<span class="cterm" aria-hidden="true">
          <span class="cterm__line"><span class="cterm__prompt">&gt;&gt;&gt;</span> <span class="course__typed" data-typed="${u.courseCode}" data-after="${`${380 + done * 650 + 900}`}"></span><span class="cterm__caret"></span></span>
          <span class="cterm__build"><span class="cterm__label">${u.courseBuild}</span><span class="cterm__track"><i></i></span></span>
        </span>` : ''}
        <span class="cstep__shine" aria-hidden="true"></span>
      </div>
    </li>`;
  })}</ol>`;
  const note = site.interestNote;
  const facts = [
    edu && [u.factSchool, html`${edu.school}<span class="facts__sub">${edu.note}</span>`],
    [u.factLanguages, html`<ul class="langs">${site.languages.map((l) => html`<li class="lang">
      <span class="lang__name">${l.name}</span>
      <span class="lang__meter" role="img" aria-label="${`${l.meter || 0} ${u.langMeter}`}">${[1, 2, 3, 4, 5].map((n) => html`<i class="${n <= (l.meter || 0) ? 'is-on' : ''}" style="${`--n:${n}`}"></i>`)}</span>
      <span class="lang__level">${l.level}</span>
    </li>`)}</ul>`],
    site.courses.length && [u.factCourses, courseList],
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
