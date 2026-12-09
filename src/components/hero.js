// Home hero: headline, lede, actions, live data strip — and the hologram stage.
// The hologram component lives in ./hologram.js; if it's missing the SVG façade is used.

import { html, text, clean } from '../lib/html.js';
import { facade } from './facade.js';

let holo = null;
try { holo = await import('./hologram.js'); } catch { holo = null; }

const arrowSvg = html`<svg class="button__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function hero(site) {
  const h = site.profile.hero;
  const stage = holo?.hologram
    ? holo.hologram(site)
    : facade({ links: site.heroWindows, variant: 'hero', title: 'An apartment block at dusk. Three lit windows link to sections of this page.' });
  return html`<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="container hero__grid">
    <div class="hero__text">
      <h1 class="hero__title" id="hero-title" data-reveal>${h.headline}</h1>
      <p class="hero__lede voice" data-reveal>${text(h.intro)}</p>
      <div class="hero__actions" data-reveal>
        <a class="button button--primary" href="${h.primary.href}">${h.primary.label}${arrowSvg}</a>
        <a class="button button--glass" href="${h.secondary.href}">${h.secondary.label}</a>
      </div>
    </div>
    <div class="hero__stage">${stage}</div>
    <ul class="hero__data data" aria-label="${site.ui.rightNow}">
      <li>41.72° N, 44.83° E</li>
      <li><span data-local-time data-tz="${site.profile.timeZone}" data-format="place" data-place="${site.ui.localTime}">${site.ui.localTime}</span></li>
      ${clean(h.currently) ? html`<li class="hero__now"><span class="hero__pulse" aria-hidden="true"></span>${clean(h.currently)}</li>` : ''}
    </ul>
  </div>
</section>`;
}
