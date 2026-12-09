// Experience as two "worlds": the court (volleyball) and communities (Discord, Roblox).
// Each world is a panel with its own small 3D line drawing; items come from content/record.js
// (`world: 'court' | 'community'`). Unknown periods are left out (never guessed).

import { html, raw, text, filled, complete } from '../lib/html.js';
import { communityCards } from './links.js';

// A volleyball court seen in perspective (CSS 3D tilts it; lines are SVG).
const courtArt = () => raw(`<svg class="world__art world__art--court" viewBox="0 0 360 200" aria-hidden="true" focusable="false">
  <g fill="none" stroke="currentColor" stroke-linecap="round">
    <rect x="20" y="20" width="320" height="160" rx="1" stroke-opacity=".7"/>
    <line x1="180" y1="20" x2="180" y2="180" stroke-opacity=".9" stroke-width="2"/>
    <line x1="126" y1="20" x2="126" y2="180" stroke-opacity=".45" stroke-dasharray="3 5"/>
    <line x1="234" y1="20" x2="234" y2="180" stroke-opacity=".45" stroke-dasharray="3 5"/>
    <line x1="180" y1="6" x2="180" y2="194" stroke-opacity=".35"/>
    <path d="M176 6h8M176 194h8" stroke-opacity=".6"/>
  </g>
  <circle class="world__ball" cx="96" cy="70" r="6"/>
  <path class="world__arc" d="M96 70 Q 170 -20 262 118" fill="none" stroke-dasharray="2 6"/>
</svg>`);

// A small network: servers and people as connected points.
const communityArt = () => {
  const pts = [[60, 120], [120, 60], [180, 110], [240, 50], [300, 120], [150, 160], [220, 170], [95, 175], [270, 175]];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [2, 6], [5, 7], [6, 8], [0, 5], [4, 6], [1, 3]];
  const hubs = new Set([2, 3]);
  return raw(`<svg class="world__art world__art--community" viewBox="0 0 360 200" aria-hidden="true" focusable="false">
    <g stroke="currentColor" stroke-opacity=".4">${edges.map(([a, b]) => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}"/>`).join('')}</g>
    ${pts.map(([x, y], i) => `<circle class="world__node${hubs.has(i) ? ' world__node--hub' : ''}" style="--d:${i * 0.35}s" cx="${x}" cy="${y}" r="${hubs.has(i) ? 6 : 3.5}"/>`).join('')}
  </svg>`);
};

const stats = (list) => list?.length ? html`<ul class="wstats">${list.map((f, i) => html`<li class="wstat" style="${`--i:${i}`}"><span class="wstat__value">${f.value}</span><span class="wstat__label">${f.label}</span></li>`)}</ul>` : '';

const item = (e) => html`<li class="wrow" data-reveal>
  <span class="wrow__dot" aria-hidden="true"></span>
  <div class="wrow__head"><h3>${e.title}</h3>${complete(e.dates) ? html`<span class="wrow__when data">${text(e.dates)}</span>` : ''}</div>
  <p class="wrow__org">${e.org}<span>${e.place}</span></p>
  ${filled(e.body) ? html`<p class="wrow__body">${text(e.body)}</p>` : ''}
</li>`;

export function experienceBody(site) {
  const worlds = site.ui.worlds || { court: 'On the court', community: 'In communities' };
  const court = site.experience.filter((e) => e.world === 'court');
  const community = site.experience.filter((e) => e.world !== 'court');
  return html`<div class="worlds">
    <article class="world world--court" data-reveal data-tilt>
      <div class="world__stage"><span class="sea"><i></i><i></i><i></i></span>${courtArt()}</div>
      <div class="world__head"><h3 class="world__title">${worlds.court}</h3>${worlds.courtTag ? html`<span class="world__tag">${worlds.courtTag}</span>` : ''}</div>
      ${stats(site.worldFacts?.court)}
      <ul class="world__list">${court.map(item)}</ul>
    </article>
    <article class="world world--community" data-reveal data-tilt>
      <div class="world__stage"><span class="sea"><i></i><i></i><i></i></span>${communityArt()}</div>
      <div class="world__head"><h3 class="world__title">${worlds.community}</h3>${worlds.communityTag ? html`<span class="world__tag world__tag--live">${worlds.communityTag}</span>` : ''}</div>
      ${stats(site.worldFacts?.community)}
      <ul class="world__list">${community.map(item)}</ul>
      ${site.profile.communities?.length ? html`<div class="communities">${communityCards(site)}</div>` : ''}
    </article>
  </div>`;
}
