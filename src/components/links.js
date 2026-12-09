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

export const icon = (kind, cls = '') =>
  raw(`<svg class="ico ${cls}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[kind] || ICONS.arrow}</svg>`);

const live = (links) => (links || []).filter((l) => /^https:\/\//.test(l.href));

/** Glass link cards: icon, name, handle, arrow. */
export function socialCards(site, { className = '' } = {}) {
  const items = live(site.profile.socials);
  if (!items.length) return '';
  return html`<ul class="links ${className}">
    ${items.map((l) => html`<li><a class="lcard" href="${l.href}" rel="noopener" target="_blank" data-light>
      <span class="lcard__icon">${icon(l.kind)}</span>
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
      <span class="lcard__icon">${icon(c.kind)}</span>
      <span class="lcard__text"><span class="lcard__name">${c.name}</span><span class="lcard__handle">${c.platform}</span>
      ${filled(c.note) ? html`<span class="lcard__note">${clean(c.note)}</span>` : ''}</span>
      ${icon('arrow', 'lcard__arrow')}
    </a></li>`)}
  </ul>`;
}
