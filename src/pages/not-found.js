import { html } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { hologramPoster } from '../components/hologram.js';

export function renderNotFound(site) {
  const body = html`<section class="not-found">
    <div class="container not-found__grid">
      <div class="not-found__art">${hologramPoster({ variant: 'dark', title: 'A glass tree with five lit branches: one light is missing' })}</div>
      <div class="not-found__text">
        <p class="not-found__code data">404</p>
        <h1>${site.notFound.heading}</h1>
        <p>${site.notFound.body}</p>
        <div class="hero__actions">
          <a class="button button--primary" href="${site.base}/">${site.ui.notFound.home}</a>
          <a class="button button--glass" href="${site.base}/#projects">${site.ui.notFound.projects}</a>
        </div>
      </div>
    </div>
  </section>`;
  return layout(site, { title: site.ui.notFound.title, description: site.notFound.body, path: '/404', body, noAlt: true });
}
