// Footer: the roofline of the building, contact routes, Tbilisi time, last-updated note.

import { html, raw } from '../lib/html.js';
import { windowGlyph } from './glyphs.js';

function roofline() {
  // The top floor of the building: bays of two windows separated by panel seams; one lit. Decorative.
  const W = 1184, bays = 8, bayW = W / bays;
  let parts = '';
  for (let b = 0; b < bays; b++) {
    const x0 = b * bayW;
    if (b > 0) parts += `<line class="roofline__seam" x1="${x0}" y1="26" x2="${x0}" y2="72"/>`;
    for (let k = 0; k < 2; k++) {
      const x = x0 + bayW * (k ? 0.58 : 0.22);
      const lit = b === 5 && k === 1;
      parts += `<rect class="roofline__win${lit ? ' roofline__win--lit' : ''}" x="${x}" y="38" width="22" height="30" rx="1.5"/>`;
    }
  }
  return raw(`<svg class="roofline" viewBox="0 0 ${W} 72" aria-hidden="true" focusable="false">
    <path class="roofline__antenna" d="M 240 14 V -10 M 226 -4 H 254 M 230 3 H 250 M 900 14 V 0 M 890 4 H 910"/>
    <rect class="roofline__parapet" x="-6" y="14" width="${W + 12}" height="12"/>
    <rect class="roofline__wall" x="0" y="26" width="${W}" height="46"/>${parts}
  </svg>`);
}

export function footer(site) {
  const p = site.profile;
  const socials = p.socials.filter((s) => /^https:\/\//.test(s.href));
  return html`<footer class="site-footer">
  <div class="container site-footer__roof">${roofline()}</div>
  <div class="site-footer__body">
    <div class="container site-footer__grid">
      <div class="site-footer__id">
        <p class="site-footer__name">${p.name}</p>
        <p class="site-footer__place">${windowGlyph('lit')}<span>${p.location}<span class="site-footer__time" data-local-time data-tz="${p.timeZone}">GMT+4</span></span></p>
      </div>
      <ul class="site-footer__links">
        ${p.showEmailPublicly ? html`<li><a href="mailto:${p.email}">${p.email}</a></li>` : ''}
        ${socials.map((s) => html`<li><a href="${s.href}" rel="noopener" target="_blank">${s.label}</a></li>`)}
        <li><a href="#main" data-back-to-top>Back to top</a></li>
      </ul>
      <p class="site-footer__note">${site.footer.note ? site.footer.note + ' ' : ''}Last updated ${site.meta.lastUpdated}.</p>
    </div>
  </div>
</footer>`;
}
