// Hero stage: the glass tree on its rock island. An SVG poster (the no-JS / no-WebGL / reduced-data view and the
// first paint) is drawn at build time from the very same geometry and camera the live WebGL view
// uses (src/scripts/hologram.js), so the two never drift apart. Five real links — one per
// section — sit on the limbs' glass orbs; on phones they become a list under the scene.

import { html, raw, clean } from '../lib/html.js';
import { geometry, camera, project, POSE, SECTIONS } from '../scripts/hologram.js';

const VB = 1000;
const r1 = (n) => Math.round(n * 10) / 10;

let cache = null;
function pose() {
  if (cache) return cache;
  const g = geometry();
  const cam = camera({ aspect: 1 });
  const P = (p) => project(cam.mvp, p);
  const f = 1 / Math.tan((POSE.fov * Math.PI) / 360);
  cache = { g, cam, P, f };
  return cache;
}

/** Static-pose position of each section node, in % of the (square) stage. */
export function linkAnchors() {
  const { g, P } = pose();
  return g.tips.map((t) => {
    const p = P(t.pos), q = P(t.stem);
    let dx = p[0] - q[0], dy = p[1] - q[1]; const dl = Math.hypot(dx, dy) || 1;
    return { x: r1(p[0] * 100), y: r1(p[1] * 100), dx: Math.round((dx / dl) * 1000) / 1000, dy: Math.round((dy / dl) * 1000) / 1000 };
  });
}

// Line icons inside the section orbs (24×24, stroked with currentColor)
export const ICONS = {
  projects: '<path d="M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.4 5.5l-2.8 13"/>',
  about: '<circle cx="12" cy="8.6" r="3.4"/><path d="M5.2 19.4c1.3-3.5 3.9-5.1 6.8-5.1s5.5 1.6 6.8 5.1"/>',
  experience: '<rect x="4" y="8" width="16" height="11" rx="2.2"/><path d="M9 8V6.6A1.6 1.6 0 0 1 10.6 5h2.8A1.6 1.6 0 0 1 15 6.6V8M4 12.6h16"/>',
  skills: '<path d="M12 3.6 19.4 7.8v8.4L12 20.4 4.6 16.2V7.8Z"/><path d="M4.6 7.8 12 12l7.4-4.2M12 12v8.4"/>',
  contact: '<rect x="3.6" y="6" width="16.8" height="12" rx="2.2"/><path d="m4.2 7.2 7.8 5.9 7.8-5.9"/>',
};

/**
 * Inline SVG poster of the scene in its resting pose: water, the rock island, the braided glass
 * trunk and limbs, the leaf clouds and a faint reflection.
 * @param {{variant?: 'hero'|'dark', title?: string}} o
 *   hero: decorative (aria-hidden), the links live in the DOM
 *   dark: 404 — every node lit except one, drawn as a dashed empty ring
 */
export function hologramPoster({ variant = 'hero', title } = {}) {
  const { g, P, f } = pose();
  const id = `tree-${variant}`;
  const xy = (p) => `${r1(p[0] * VB)} ${r1(p[1] * VB)}`;
  const tube = (t, cls) => {
    let d = '';
    const n = t.pts.length;
    const parts = Math.min(t.radii ? 8 : t.r0 < 0.05 ? 2 : 5, n - 1);
    for (let c = 0; c < parts; c++) {
      const i0 = Math.floor((c / parts) * (n - 1)), i1 = Math.floor(((c + 1) / parts) * (n - 1));
      const seg = t.pts.slice(i0, i1 + 1).map((p) => P(p));
      const u = (i0 + i1 * 2) / 3 / (n - 1);
      const r = t.radii ? t.radii[Math.round((i0 + i1) / 2)] : t.r0 + (t.r1 - t.r0) * Math.pow(u, 0.75) + (t.flare || 0) * Math.exp(-u * 10);
      const w = Math.max(0.6, ((r * f) / seg[0][2]) * VB * (cls === 'tp__metal' ? 0.6 : 0.85));
      d += `<path class="${cls}" stroke-width="${r1(w)}" d="M${seg.map(xy).join('L')}"/>`;
    }
    return d;
  };
  const glass = g.tubes.filter((t) => t.kind !== 1).map((t) => tube(t, t.kind === 2 ? 'tp__glass tp__glass--main' : 'tp__glass')).join('');
  const metal = g.tubes.filter((t) => t.kind === 1 && (t.depth ?? 0) <= 2).map((t) => tube(t, 'tp__metal')).join('');
  const leaves = g.leaves.filter((_, i) => i % 4 === 0).map((l) => {
    const p = P(l.pos), x = p[0] * VB, y = p[1] * VB, sz = Math.max(0.8, (l.size * f / p[2]) * VB * 0.38);
    return `M${r1(x - sz)} ${r1(y)}a${r1(sz)} ${r1(sz)} 0 1 0 ${r1(sz * 2)} 0a${r1(sz)} ${r1(sz)} 0 1 0 ${r1(-sz * 2)} 0`;
  }).join('');
  const island = g.silhouette.map((p) => P(p));
  const hullTop = island.map(xy).join('L');
  const water = P([0, 0, 0]);
  const wy = water[1] * VB;
  const missing = variant === 'dark' ? 4 : -1;
  const nodes = g.tips.map((t, i) => {
    const p = P(t.pos); const x = p[0] * VB, y = p[1] * VB;
    if (i === missing) return `<circle class="tp__missing" cx="${r1(x)}" cy="${r1(y)}" r="14"/>`;
    return `<g class="tp__node tp__node--${t.id}"><circle class="tp__halo" cx="${r1(x)}" cy="${r1(y)}" r="26"/></g>`;
  }).join('');
  const label = title || '';
  const top0 = P([0, 6, 0]);
  return html`<svg class="holo-p tp tp--${variant}" viewBox="0 0 ${VB} ${VB}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" ${raw(label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"')}>
  <defs>
    <linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(wy)}" x2="0" y2="${r1(top0[1] * VB)}"><stop offset="0" class="tp__s1"/><stop offset="0.55" class="tp__s2"/><stop offset="1" class="tp__s3"/></linearGradient>
    <radialGradient id="${id}-w" cx="0.5" cy="0.5" r="0.5"><stop offset="0" class="tp__water0"/><stop offset="1" class="tp__water1"/></radialGradient>
    <linearGradient id="${id}-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="${id}-m"><rect x="0" y="${r1(wy)}" width="${VB}" height="${r1(VB - wy)}" fill="url(#${id}-fade)"/></mask>
  </defs>
  <ellipse class="tp__water" fill="url(#${id}-w)" cx="${r1(water[0] * VB)}" cy="${r1(wy + 30)}" rx="480" ry="120"/>
  <g mask="url(#${id}-m)"><use href="#${id}-tree" transform="translate(0 ${r1(wy * 2)}) scale(1 -1)" class="tp__reflect"/></g>
  <path class="tp__island" d="M${hullTop}Z"/>
  <g id="${id}-tree">
    <g class="tp__metals">${raw(metal)}</g>
    <g class="tp__glasses" stroke="url(#${id}-g)">${raw(glass)}</g>
    <path class="tp__leaves" d="${leaves}"/>
  </g>
  <g class="tp__nodes">${raw(nodes)}</g>
</svg>`;
}

/** The hero stage. Links come from site.heroWindows; previews from site.hologram.windowLabels. */
export function hologram(site) {
  const h = site.hologram || {};
  const long = h.windowLabels || {};
  const anchors = linkAnchors();
  const items = (site.heroWindows || []).slice(0, anchors.length).map((l, i) => {
    const a = anchors[i];
    const key = String(l.href).replace(/^.*#/, '');
    const full = clean(long[key]) || '';
    // "Projects: what I make" → label "Projects", preview "what I make"
    const rest = full.startsWith(l.label) ? full.slice(l.label.length) : full;
    const more = rest.replace(/^\s*[:,–—-]\s*/, '');
    const side = a.dx < -0.2 ? 'left' : 'right';
    const sec = SECTIONS[i] || key;
    return html`<li><a class="tree__link tree__link--${sec} is-${side}" href="${l.href}" style="${`--x:${a.x};--y:${a.y};--dx:${a.dx};--dy:${a.dy};--i:${i}`}">
      <span class="tree__orb" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${raw(ICONS[sec] || '')}</svg></span>
      <span class="tree__text"><span class="tree__label">${l.label}</span>${more ? html`<span class="tree__more">${more}</span>` : ''}</span>
    </a></li>`;
  });
  const hintStatic = clean(h.hintReducedMotion) || '';
  return html`<div class="holo tree" data-hologram>
  <div class="holo__stage">
    ${hologramPoster({ variant: 'hero' })}
    <canvas class="holo__canvas" aria-hidden="true"></canvas>
  </div>
  <ul class="tree__links" aria-label="${site.ui?.jumpTo || 'Jump to a section'}">${items}</ul>
  <p class="holo__hint" data-hint="${clean(h.hint) || ''}" data-hint-touch="${clean(h.hintTouch) || ''}" data-hint-reduced="${hintStatic}">${hintStatic}</p>
</div>`;
}
