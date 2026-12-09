// Home hero: who David is + the façade illustration whose lit windows are links.

import { html, text } from '../lib/html.js';
import { facade } from './facade.js';
import { arrow, windowGlyph } from './glyphs.js';

export function hero(site) {
  const h = site.profile.hero;
  return html`<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="container hero__grid">
    <div class="hero__text">
      <p class="hero__who">${windowGlyph('lit')}<span>${site.profile.location}</span></p>
      <h1 class="hero__title" id="hero-title">${h.headline}</h1>
      <p class="hero__intro">${text(h.intro)}</p>
      <p class="hero__school">${site.profile.school}</p>
      <div class="hero__actions">
        <a class="button button--primary" href="${h.primary.href}">${h.primary.label}${arrow()}</a>
        <a class="button button--quiet" href="${h.secondary.href}">${h.secondary.label}</a>
      </div>
    </div>
    <div class="hero__art">
      ${facade({ links: site.heroWindows, variant: 'hero', title: 'An apartment block at dusk. Three lit windows link to sections of this page.' })}
    </div>
  </div>
</section>`;
}
