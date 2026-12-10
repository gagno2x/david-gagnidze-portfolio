// Footer (v2): a solid stone base with a polished metal rule, a big silver wordmark,
// contact routes and a live Tbilisi clock whose small light is on at night.

import { html } from '../lib/html.js';

export function footer(site) {
  const p = site.profile;
  const socials = p.socials.filter((s) => /^https:\/\//.test(s.href));
  return html`<footer class="site-footer" data-cursor-drag="${site.ui.cursorDrag}">
  <div class="site-footer__body">
    <div class="container">
      <div class="site-footer__rule" aria-hidden="true"><span class="site-footer__glint"></span></div>
      <p class="site-footer__mark" aria-hidden="true">${p.name}</p>
      <div class="site-footer__row">
        <p class="site-footer__clock data"><span class="dot dot--unlit" data-night-window></span><span>${p.location}</span><span data-local-time data-tz="${p.timeZone}">GMT+4</span></p>
        <ul class="site-footer__links">
          ${p.showEmailPublicly ? html`<li><a href="mailto:${p.email}">${p.email}</a></li>` : ''}
          ${socials.map((s) => html`<li><a href="${s.href}" rel="noopener" target="_blank">${s.label}</a></li>`)}
          <li><a href="#main" data-back-to-top>${site.ui.backToTop}</a></li>
        </ul>
      </div>
      <p class="site-footer__note">${site.footer.note ? site.footer.note + ' ' : ''}${site.ui.lastUpdated} ${site.meta.lastUpdated}.</p>
    </div>
  </div>
</footer>`;
}
