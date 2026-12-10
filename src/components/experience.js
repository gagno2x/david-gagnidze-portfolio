// Experience (v2.4): two stories told side by side — "On the court" and "In communities".
// Same structure, different character:
//  - court: steel and silver, a faint volleyball-court drawing behind the chapter head, metal
//    markers; it reads in order (player → coach), the way it happened;
//  - communities: cyan light, a faint node network behind the head, ringed markers, and the
//    real community cards under the role.
// Each chapter: head (mark, title, Past / Online tag, one-line lede), stat tiles, then its steps
// on a thin line that draws itself when the chapter comes into view — one guided sequence
// (head → stats → line → steps), not every element animating on its own.
// Items come from content/record.js. Unknown dates are left out (never guessed).

import { html, raw, text, filled, complete } from '../lib/html.js';
import { communityCards } from './links.js';

const MARK = {
  court: raw(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.2"/><path d="M12 3.8c-2.6 3-2.6 6.5 0 8.2 2.6 1.7 6.6 1.3 8.1-1.2M4.6 15.6c3.4 1.1 6.1-.4 7.4-3.6M6.8 5.6c2.6.4 4.6 2.6 5.2 6.4"/></svg>`),
  community: raw(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 7v4.2M8.6 15.2l2.4-2.4M15.4 15.2 13 12.8"/><circle cx="12" cy="5.2" r="2.2"/><circle cx="12" cy="12" r="1.6"/><circle cx="6.8" cy="17.2" r="2.2"/><circle cx="17.2" cy="17.2" r="2.2"/></svg>`),
};

// Decorative backdrops for the chapter heads.
const BACKDROP = {
  // a volleyball court from above: outline, centre line, two attack lines
  court: raw(`<svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect x="20" y="20" width="320" height="140" rx="2"/><path d="M180 12v156M126.7 20v140M233.3 20v140"/><path d="M180 12h0" stroke-width="4"/><circle cx="252" cy="62" r="7"/></svg>`),
  // a small network of nodes
  community: raw(`<svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><path d="M40 120 104 70l70 36 62-58 84 40M104 70l-8-46M174 106l22 54M236 48l48 92M320 88l-6 70"/><circle cx="40" cy="120" r="4"/><circle cx="104" cy="70" r="6"/><circle cx="174" cy="106" r="5"/><circle cx="236" cy="48" r="7"/><circle cx="320" cy="88" r="5"/><circle cx="96" cy="24" r="3"/><circle cx="196" cy="160" r="3"/><circle cx="284" cy="140" r="4"/><circle cx="314" cy="158" r="3"/></svg>`),
};

export function experienceBody(site) {
  const worlds = site.ui.worlds || { court: 'On the court', community: 'In communities' };
  const all = site.experience.filter((e) => filled(e.title));
  // record.js lists the coaching role first; the court story reads in the order it happened.
  const court = all.filter((e) => e.world === 'court').reverse();
  const community = all.filter((e) => e.world !== 'court');

  const step = (e, i, kind) => {
    const when = complete(e.dates) ? text(e.dates) : '';
    return html`<li class="xp__step" style="${`--i:${i}`}">
      <span class="xp__marker" aria-hidden="true">${MARK[kind]}</span>
      <div class="xp__body">
        ${when ? html`<p class="xp__when data">${when}</p>` : ''}
        <h4 class="xp__title">${e.title}</h4>
        <p class="xp__org">${e.org}${filled(e.place) ? html`<span>${e.place}</span>` : ''}</p>
        ${filled(e.body) ? html`<p class="xp__text">${text(e.body)}</p>` : ''}
        ${kind === 'community' && site.profile.communities?.length ? html`<div class="xp__communities">${communityCards(site)}</div>` : ''}
      </div>
    </li>`;
  };

  const chapter = (kind, title, tag, lede, facts, items) => html`<section class="xp__ch xp__ch--${kind}" aria-labelledby="${`xp-${kind}`}" data-reveal>
    <header class="xp__head">
      <span class="xp__backdrop" aria-hidden="true">${BACKDROP[kind]}</span>
      <p class="xp__kicker"><span class="xp__icon" aria-hidden="true">${MARK[kind]}</span>${tag ? html`<span class="xp__tag${kind === 'community' ? ' xp__tag--live' : ''}">${tag}</span>` : ''}</p>
      <h3 class="xp__h" id="${`xp-${kind}`}">${title}</h3>
      ${filled(lede) ? html`<p class="xp__lede voice">${lede}</p>` : ''}
    </header>
    ${facts?.length ? html`<ul class="xp__stats">${facts.map((f, i) => html`<li class="xp__stat" style="${`--i:${i}`}"><span class="xp__stat-value">${f.value}</span><span class="xp__stat-label">${f.label}</span></li>`)}</ul>` : ''}
    ${items.length ? html`<ol class="xp__steps">${items.map((e, i) => step(e, i, kind))}</ol>` : ''}
  </section>`;

  return html`<div class="xp">
    ${chapter('court', worlds.court, worlds.courtTag, worlds.courtLede, site.worldFacts?.court, court)}
    ${chapter('community', worlds.community, worlds.communityTag, worlds.communityLede, site.worldFacts?.community, community)}
  </div>`;
}
