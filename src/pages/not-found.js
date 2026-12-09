import { html } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { hologramPoster } from '../components/hologram.js';

export function renderNotFound(site) {
  const body = html`<section class="not-found">
    <div class="container not-found__grid">
      <div class="not-found__art">${hologramPoster({ variant: 'dark', title: 'An apartment block at night, every window lit except one' })}</div>
      <div class="not-found__text">
        <p class="not-found__code tabular">404</p>
        <h1>${site.notFound.heading}</h1>
        <p>${site.notFound.body}</p>
        <div class="hero__actions">
          <a class="button button--primary" href="/">Go to the homepage</a>
          <a class="button button--quiet" href="/#projects">See my projects</a>
        </div>
      </div>
    </div>
  </section>`;
  return layout(site, { title: 'Page not found', description: site.notFound.body, path: '/404', body });
}
