// Sticky top navigation. On small screens the links move into a sheet opened by "Menu".
// Links come from content/site.js → nav. On inner pages they point back to the home page.

import { html } from '../lib/html.js';

export function nav(site, { home, alternates = [] }) {
  const other = alternates.find((a) => !a.current);
  const t = site.ui;
  const prefix = home ? '' : `${site.base}/`;
  const links = site.nav.map((item) => html`<li><a href="${prefix}#${item.id}" data-nav="${item.id}">${item.label}</a></li>`);

  return html`<header class="site-nav" data-nav-root>
  <div class="container site-nav__inner">
    <a class="site-nav__mark" href="${home ? '#top' : `${site.base}/`}" aria-label="${site.profile.name}, ${site.ui.home}"><span class="site-nav__win" aria-hidden="true"></span>${site.profile.name}</a>
    <nav aria-label="${site.ui.mainNav}">
      <button class="site-nav__toggle" type="button" aria-expanded="false" aria-controls="nav-menu" hidden data-menu="${site.ui.menu}" data-close="${site.ui.close}">
        <span class="site-nav__toggle-label">${site.ui.menu}</span>
        <span class="site-nav__toggle-icon" aria-hidden="true"></span>
      </button>
      <ul class="site-nav__list" id="nav-menu">${links}</ul>
      <span class="site-nav__ind" aria-hidden="true"></span>
    </nav>
    <div class="site-nav__tools">
      ${other ? html`<a class="tool tool--lang" href="${other.href}" hreflang="${other.lang}" lang="${other.lang}" aria-label="${other.label}"><span class="tool__cur" aria-hidden="true">${t.language.current}</span><span class="tool__sep" aria-hidden="true"></span><span class="tool__alt" aria-hidden="true">${t.language.other}</span></a>` : ''}
      <button class="tool tool--theme" type="button" data-theme-toggle data-to-light="${t.theme.toLight}" data-to-dark="${t.theme.toDark}" aria-label="${t.theme.toLight}" hidden>
        <svg class="tool__sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>
        <svg class="tool__moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>
      </button>
    </div>
  </div>
</header>`;
}

// Sticky "stairwell" index (desktop only): one window per section, the current one lit.
export function stairIndex(site) {
  return html`<nav class="stair" aria-label="${site.ui.sectionsNav}" data-stair hidden>
    <span class="stair__panel" aria-hidden="true"></span>
    <span class="stair__track" aria-hidden="true"><span class="stair__fill"></span></span>
    <span class="stair__glide" aria-hidden="true"></span>
    <ul>${site.nav.map((item, i) => html`<li style="${`--i:${i}`}"><a href="#${item.id}" data-nav="${item.id}" aria-label="${item.label}"><span class="stair__win" aria-hidden="true"></span><span class="stair__label"><span class="stair__num">${String(i + 1).padStart(2, '0')}</span>${item.label}</span></a></li>`)}</ul>
  </nav>`;
}
