// Social links and community cards. Icons are simple line drawings (stroke = currentColor).
// Add a new platform: add an icon below, then use its key as `kind` in content/profile.js.

import { html, raw, clean, filled } from '../lib/html.js';

const ICONS = {
  telegram: '<path d="M3.5 11.2 20 4.6l-2.9 14.6-5.4-4-2.6 2.5.4-3.9 7.2-6.6-8.9 5.6L3.5 11.2Z"/>',
  discord: '<path d="M7.5 6.5a14 14 0 0 1 9 0M6 17.5c3.8 1.9 8.2 1.9 12 0M5.4 7.2C3.8 9.9 3.2 12.7 3.4 15.6c1.2 1 2.6 1.7 4 2.1l1-1.8M18.6 7.2c1.6 2.7 2.2 5.5 2 8.4-1.2 1-2.6 1.7-4 2.1l-1-1.8"/><circle cx="9.2" cy="12.3" r="1.3"/><circle cx="14.8" cy="12.3" r="1.3"/>',
  roblox: '<path d="M6.3 3.6 20.4 7.3 16.7 21.4 2.6 17.7Z"/><path d="M10.4 9.6l4 1-1 4-4-1Z"/>',
  github: '<path d="M9 19.5c-4 1.2-4-2-5.6-2.4M14.6 21.5v-3.4c0-1 .1-1.5-.5-2 2.6-.3 5.3-1.3 5.3-5.8a4.5 4.5 0 0 0-1.2-3.1 4.2 4.2 0 0 0-.1-3.1s-1-.3-3.2 1.2a11 11 0 0 0-5.8 0C6.9 3.8 5.9 4.1 5.9 4.1a4.2 4.2 0 0 0-.1 3.1 4.5 4.5 0 0 0-1.2 3.1c0 4.5 2.7 5.5 5.3 5.8-.6.5-.6 1.1-.5 2v3.4"/>',
  linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.6v.1M11.5 16v-5.5M11.5 13c0-1.6 1.1-2.6 2.4-2.6s2.1.9 2.1 2.6V16"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/>',
  arrow: '<path d="M7 17 17 7M9 7h8v8"/>',
};

// Filled glyphs for the 3D icon tiles (white on a brand-coloured tile; see sea.css).
const GLYPHS = {
  telegram: '<path d="M20.4 4.3 3.6 10.8c-1.1.4-1.1 1.1-.2 1.4l4.3 1.3 1.6 5c.2.6.4.8.8.8s.6-.2.9-.5l2.1-2 4.4 3.2c.8.4 1.4.2 1.6-.8l2.9-13.5c.3-1.2-.4-1.7-1.6-1.4Zm-2.9 3.2-7.4 6.7-.3 3-1.3-4.2 8.6-5.4c.4-.3.7-.2.4-.1Z"/>',
  discord: '<path fill-rule="evenodd" d="M7.2 6.2c1.5-.7 3.1-1 4.8-1s3.3.3 4.8 1c1.8 2.7 2.8 5.6 2.7 9.4-1.4 1.1-3 1.9-4.6 2.4l-1-1.6c.6-.2 1.2-.5 1.7-.8l-.4-.3a11 11 0 0 1-6.4 0l-.4.3c.5.3 1.1.6 1.7.8l-1 1.6c-1.6-.5-3.2-1.3-4.6-2.4-.1-3.8.9-6.7 2.7-9.4ZM9.4 11.1a1.5 1.6 0 1 0 0 3.2 1.5 1.6 0 0 0 0-3.2Zm5.2 0a1.5 1.6 0 1 0 0 3.2 1.5 1.6 0 0 0 0-3.2Z"/>',
  roblox: '<path fill-rule="evenodd" d="M6.52 2.1 21.9 6.52 17.48 21.9 2.1 17.48ZM10.42 9.16 14.84 10.42 13.58 14.84 9.16 13.58Z"/>',
  github: '<path d="M12 2.8a9.4 9.4 0 0 0-3 18.3c.5.1.6-.2.6-.5v-1.7c-2.6.6-3.2-1.2-3.2-1.2-.4-1.1-1-1.4-1-1.4-.9-.6 0-.6 0-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.1-.2-4.3-1-4.3-4.6 0-1 .4-1.9 1-2.5-.1-.3-.4-1.2.1-2.5 0 0 .8-.3 2.6 1a9 9 0 0 1 4.7 0c1.8-1.2 2.6-1 2.6-1 .5 1.3.2 2.2.1 2.5.6.7 1 1.5 1 2.5 0 3.6-2.2 4.4-4.3 4.6.3.3.6.9.6 1.7v2.6c0 .3.2.6.7.5A9.4 9.4 0 0 0 12 2.8Z"/>',
  linkedin: '<path d="M6.9 9.4H4.1V19h2.8V9.4ZM5.5 5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM19.9 13.7c0-2.8-1.5-4.5-3.8-4.5a3.3 3.3 0 0 0-3 1.6V9.4h-2.7V19h2.8v-5c0-1.4.7-2.3 1.8-2.3s1.7.8 1.7 2.3v5h2.8v-5.3Z"/>',
  // a grass block (GeoTown is a Minecraft community) — drawn in its own colours
  geotown: '<path d="M12 3.2 20.2 7.6 12 12 3.8 7.6Z" fill="#7CC64B"/><path d="M3.8 7.6 12 12v9L3.8 16.6Z" fill="#8A5A2E"/><path d="M12 12 20.2 7.6v9L12 21Z" fill="#6B4322"/><path d="M3.8 7.6 12 12v2.4L3.8 10Z" fill="#5FA83A"/><path d="M12 12 20.2 7.6V10L12 14.4Z" fill="#4E8F2E"/><path d="M6 13.2h1.4v1.4H6ZM8.6 16h1.2v1.2H8.6ZM14.6 15.4h1.3v1.3h-1.3ZM17.2 12.6h1.2v1.2h-1.2ZM9.8 6.6h1.3v1.3H9.8ZM13.6 7.6h1.2v1.2h-1.2Z" fill="#000" fill-opacity=".14"/><path d="M12 3.2 20.2 7.6 12 12 3.8 7.6Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>',
  // GagneXx monogram
  gagnex: '<text x="12" y="16.2" text-anchor="middle" font-size="11.5" font-weight="800" font-family="Schibsted Grotesk, system-ui, sans-serif" letter-spacing="-0.6">GX</text>',
};
const glyph = (kind, cls = '') => raw(`<svg class="glyph3d ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">${GLYPHS[kind] || ''}</svg>`);
/** A 3D icon tile: brand-tinted, its own drifting sea, the glyph lifted above it, and an optional
 *  small platform badge in the corner (e.g. a community's own mark + Discord). */
export const tile = (kind, badge = '', image = '') => raw(`<span class="lcard__icon tile3d tile3d--${kind}${image ? ' tile3d--image' : ''}" aria-hidden="true"><span class="tile3d__sea">${image ? `<img class="tile3d__img" src="${image}" alt="" loading="lazy" decoding="async" width="52" height="52">` : ''}</span>${image ? '' : glyph(kind)}${badge && GLYPHS[badge] ? `<span class="tile3d__badge tile3d--${badge}">${glyph(badge)}</span>` : ''}</span>`);

export const icon = (kind, cls = '') =>
  raw(`<svg class="ico ${cls}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[kind] || ICONS.arrow}</svg>`);

const live = (links) => (links || []).filter((l) => /^https:\/\//.test(l.href));

/** Glass link cards: icon, name, handle, arrow. */
export function socialCards(site, { className = '' } = {}) {
  const items = live(site.profile.socials);
  if (!items.length) return '';
  return html`<ul class="links ${className}">
    ${items.map((l) => html`<li><a class="lcard" href="${l.href}" rel="noopener" target="_blank" data-light>
      ${GLYPHS[l.kind] ? tile(l.kind) : html`<span class="lcard__icon">${icon(l.kind)}</span>`}
      <span class="lcard__text"><span class="lcard__name">${l.label}</span>${l.handle ? html`<span class="lcard__handle">${l.handle}</span>` : ''}</span>
      ${icon('arrow', 'lcard__arrow')}
    </a></li>`)}
  </ul>`;
}

/** Community cards (Discord servers, Roblox community). */
export function communityCards(site, { className = '' } = {}) {
  const items = live(site.profile.communities);
  if (!items.length) return '';
  return html`<ul class="links links--communities ${className}">
    ${items.map((c) => html`<li><a class="lcard lcard--community" href="${c.href}" rel="noopener" target="_blank" data-light>
      ${tile(c.badge || c.kind, c.badge ? c.kind : '', c.image ? `${site.base || ''}${c.image}`.replace(/^\/ru(?=\/images)/, '') : '')}
      <span class="lcard__text"><span class="lcard__name">${c.name}</span><span class="lcard__handle">${c.platform}</span>
      ${filled(c.note) ? html`<span class="lcard__note">${clean(c.note)}</span>` : ''}</span>
      ${icon('arrow', 'lcard__arrow')}
    </a></li>`)}
  </ul>`;
}
