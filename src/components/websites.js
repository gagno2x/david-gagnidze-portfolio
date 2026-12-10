// Websites folder (v2.7): a glass folder at the end of Projects. Closed, it shows a tab, a label
// and the corners of three screenshots peeking out. Pressing it tips the front flap open, the
// sheets lift out and fly into a grid of site cards (src/scripts/showcase.js runs the motion);
// pressing it again sends them back in. Without JS the grid is simply shown open.
// Data: content/websites.js (+ ru.js → websites). Styles: src/styles/components/websites.css.

import { html } from '../lib/html.js';

const host = (url) => String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');

function siteCard(w, i, u) {
  const shot = `/images/websites/${w.id}.jpg`;
  return html`<li class="wsite${w.feature ? ' wsite--feature' : ''}" style="${`--i:${i}`}" data-wsite>
    <a class="wsite__shot" href="${w.site}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
      <span class="wsite__bar"><i></i><i></i><i></i><span class="wsite__url">${host(w.site)}</span></span>
      <img src="${shot}" alt="${`${u.sitesShot}: ${w.name}`}" width="1200" height="750" loading="lazy" decoding="async">
      <span class="wsite__glare"></span>
    </a>
    <div class="wsite__body">
      <span class="wsite__kind">${w.kind}</span>
      <h4 class="wsite__name">${w.name}</h4>
      <p class="wsite__line">${w.line}</p>
      ${w.stack?.length ? html`<ul class="wsite__stack">${w.stack.map((t) => html`<li>${t}</li>`)}</ul>` : ''}
      <div class="wsite__links">
        <a class="wsite__open" href="${w.site}" target="_blank" rel="noopener">${u.sitesOpen}<span class="visually-hidden">: ${w.name}</span><span aria-hidden="true">↗</span></a>
        <a class="wsite__code" href="${w.code}" target="_blank" rel="noopener">${u.sitesCode}<span class="visually-hidden">: ${w.name}</span><span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </li>`;
}

export function websitesFolder(site) {
  const list = (site.websites || []).filter((w) => w && w.site);
  if (!list.length) return '';
  const u = site.ui;
  const peek = list.slice(0, 3);
  return html`<div class="wfold" data-wfold data-reveal>
    <div class="wfold__stage">
      <button class="wfold__folder" type="button" aria-expanded="true" aria-controls="wfold-drawer"
        data-open-label="${u.sitesHint}" data-close-label="${u.sitesClose}">
        <span class="wfold__back" aria-hidden="true"><span class="wfold__tab">${u.sitesPath}</span></span>
        <span class="wfold__sheets" aria-hidden="true">
          ${peek.map((w, i) => html`<span class="wfold__sheet" style="${`--k:${i}`}"><img src="${`/images/websites/${w.id}.jpg`}" alt="" loading="lazy" decoding="async"></span>`)}
        </span>
        <span class="wfold__front">
          <span class="wfold__label">${u.sitesFolder}</span>
          <span class="wfold__count" aria-hidden="true">${String(list.length).padStart(2, '0')}</span>
          <span class="wfold__note">${u.sitesNote}</span>
          <span class="wfold__hint"><span class="wfold__hint-t">${u.sitesHint}</span><span class="wfold__chev" aria-hidden="true"></span></span>
        </span>
        <span class="wfold__shadow" aria-hidden="true"></span>
      </button>
    </div>
    <div class="wfold__drawer" id="wfold-drawer">
      <div class="wfold__inner">
        <ul class="wfold__grid">${list.map((w, i) => siteCard(w, i, u))}</ul>
        <button class="wfold__close" type="button" data-wfold-close><span class="wfold__chev wfold__chev--up" aria-hidden="true"></span>${u.sitesClose}</button>
      </div>
    </div>
  </div>`;
}
