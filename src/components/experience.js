// Experience (v2): one interactive timeline. A compact stat row on top (court / communities),
// then a vertical spine — centred on desktop, on the left on phones — that draws itself as you
// scroll (showcase.js). Each entry has its own marker (a ball for the court, a node cluster for
// communities) and opens to show details; community entries carry the community cards.
// Items come from content/record.js in their order. Unknown dates are left out (never guessed).

import { html, raw, text, filled, complete } from '../lib/html.js';
import { communityCards } from './links.js';

const MARK = {
  court: raw(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.2"/><path d="M12 3.8c-2.6 3-2.6 6.5 0 8.2 2.6 1.7 6.6 1.3 8.1-1.2M4.6 15.6c3.4 1.1 6.1-.4 7.4-3.6M6.8 5.6c2.6.4 4.6 2.6 5.2 6.4"/></svg>`),
  community: raw(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 7v4.2M8.6 15.2l2.4-2.4M15.4 15.2 13 12.8"/><circle cx="12" cy="5.2" r="2.2"/><circle cx="12" cy="12" r="1.6"/><circle cx="6.8" cy="17.2" r="2.2"/><circle cx="17.2" cy="17.2" r="2.2"/></svg>`),
};

const stats = (label, tag, list, kind) => list?.length ? html`<div class="tl-stats__group tl-stats__group--${kind}">
  <p class="tl-stats__label"><span class="tl-stats__icon">${MARK[kind]}</span>${label}${tag ? html`<span class="tl-tag${kind === 'community' ? ' tl-tag--live' : ''}">${tag}</span>` : ''}</p>
  <ul class="tl-stats__list">${list.map((f, i) => html`<li class="tl-stat" style="${`--i:${i}`}"><span class="tl-stat__value">${f.value}</span><span class="tl-stat__label">${f.label}</span></li>`)}</ul>
</div>` : '';

export function experienceBody(site) {
  const worlds = site.ui.worlds || { court: 'On the court', community: 'In communities' };
  const u = site.ui;
  const items = site.experience.filter((e) => filled(e.title));
  let n = 0;
  const entry = (e, i) => {
    const kind = e.world === 'court' ? 'court' : 'community';
    const id = `tl-${++n}`;
    const when = complete(e.dates) ? text(e.dates) : '';
    const details = html`${filled(e.body) ? html`<p class="tl__body">${text(e.body)}</p>` : ''}
      ${kind === 'community' && site.profile.communities?.length ? html`<div class="tl__communities">${communityCards(site)}</div>` : ''}`;
    return html`<li class="tl__item tl__item--${kind}${i % 2 ? ' tl__item--right' : ''}" style="${`--i:${i}`}" data-reveal>
      <span class="tl__marker" aria-hidden="true">${MARK[kind]}</span>
      <article class="tl__card">
        <h3 class="tl__head">
          <button class="tl__toggle" type="button" aria-expanded="true" aria-controls="${id}">
            <span class="tl__kind">${worlds[kind]}${when ? html`<span class="tl__when data">${when}</span>` : ''}</span>
            <span class="tl__title">${e.title}</span>
            <span class="tl__org">${e.org}${filled(e.place) ? html`<span>${e.place}</span>` : ''}</span>
            <span class="tl__chev" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="tl__details" id="${id}"><div class="tl__inner">${details}</div></div>
      </article>
    </li>`;
  };
  return html`<div class="timeline">
    <div class="tl-stats" data-reveal>
      ${stats(worlds.court, worlds.courtTag, site.worldFacts?.court, 'court')}
      ${stats(worlds.community, worlds.communityTag, site.worldFacts?.community, 'community')}
    </div>
    <div class="tl" data-timeline>
      <span class="tl__spine" aria-hidden="true"><span class="tl__draw"></span></span>
      <ol class="tl__list" aria-label="${u.timelineLabel || site.sections?.experience?.heading || ''}">${items.map(entry)}</ol>
    </div>
  </div>
  <script type="module" src="/assets/showcase.js"></script>`;
}
