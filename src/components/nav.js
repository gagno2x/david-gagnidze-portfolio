// Sticky top navigation. On small screens the links move into a sheet opened by "Menu".
// Links come from content/site.js → nav. On inner pages they point back to the home page.

import { html } from '../lib/html.js';

export function nav(site, { home }) {
  const prefix = home ? '' : '/';
  const links = site.nav.map((item) => html`<li><a href="${prefix}#${item.id}" data-nav="${item.id}">${item.label}</a></li>`);

  return html`<header class="site-nav" data-nav-root>
  <div class="container site-nav__inner">
    <a class="site-nav__mark" href="${home ? '#top' : '/'}" aria-label="${site.profile.name}, home"><span class="site-nav__win" aria-hidden="true"></span>${site.profile.name}</a>
    <nav aria-label="Main">
      <button class="site-nav__toggle" type="button" aria-expanded="false" aria-controls="nav-menu" hidden>
        <span class="site-nav__toggle-label">Menu</span>
        <span class="site-nav__toggle-icon" aria-hidden="true"></span>
      </button>
      <ul class="site-nav__list" id="nav-menu">${links}</ul>
    </nav>
  </div>
</header>`;
}

// Sticky "stairwell" index (desktop only): one window per section, the current one lit.
export function stairIndex(site) {
  return html`<nav class="stair" aria-label="Sections" data-stair hidden>
    <ul>${site.nav.map((item) => html`<li><a href="#${item.id}" data-nav="${item.id}" aria-label="${item.label}"><span class="stair__win" aria-hidden="true"></span><span class="stair__label">${item.label}</span></a></li>`)}</ul>
  </nav>`;
}
