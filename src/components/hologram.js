// Hero stage: the glass tree. An SVG poster (the no-JS / no-WebGL / reduced-data view and the
// first paint) is drawn at build time from the very same geometry and camera the live WebGL view
// uses (src/scripts/hologram.js), so the two never drift apart. Five real links — one per
// section — sit on the tree's lit nodes; on phones they become a list under the tree.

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
  return g.tips.map((t) => { const p = P(t.pos); return { x: r1(p[0] * 100), y: r1(p[1] * 100) }; });
}

const shapePath = (id, x, y, s) => {
  const k = (n) => r1(n);
  if (id === 0) return `<path d="M${k(x)} ${k(y - s)}L${k(x + s)} ${k(y)}L${k(x)} ${k(y + s)}L${k(x - s)} ${k(y)}Z"/>`;
  if (id === 1) return `<circle cx="${k(x)}" cy="${k(y)}" r="${k(s * 0.8)}" fill="none" stroke-width="${k(s * 0.34)}"/>`;
  if (id === 2) return `<path d="${[0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i; return `${i ? 'L' : 'M'}${k(x + Math.cos(a) * s)} ${k(y + Math.sin(a) * s)}`; }).join('')}Z"/>`;
  if (id === 3) return `<path d="M${k(x)} ${k(y - s * 1.2)}L${k(x + s * 0.28)} ${k(y - s * 0.28)}L${k(x + s * 1.2)} ${k(y)}L${k(x + s * 0.28)} ${k(y + s * 0.28)}L${k(x)} ${k(y + s * 1.2)}L${k(x - s * 0.28)} ${k(y + s * 0.28)}L${k(x - s * 1.2)} ${k(y)}L${k(x - s * 0.28)} ${k(y - s * 0.28)}Z"/>`;
  return `<circle cx="${k(x)}" cy="${k(y)}" r="${k(s * 0.55)}"/><circle cx="${k(x)}" cy="${k(y)}" r="${k(s * 1.25)}" fill="none" stroke-width="${k(s * 0.14)}"/>`;
};

/**
 * Inline SVG poster of the tree in its resting pose.
 * @param {{variant?: 'hero'|'dark', title?: string}} o
 *   hero: decorative (aria-hidden), the links live in the DOM
 *   dark: 404 — every node lit except one, drawn as a dashed empty ring
 */
export function hologramPoster({ variant = 'hero', title } = {}) {
  const { g, P, f } = pose();
  const id = `tree-${variant}`;
  // tubes as stroked centre lines; width from the projected radius
  const tube = (t, cls) => {
    let d = '';
    const n = t.pts.length;
    // split into a few chunks so the width can taper
    const parts = Math.min(6, n - 1);
    for (let c = 0; c < parts; c++) {
      const i0 = Math.floor((c / parts) * (n - 1)), i1 = Math.floor(((c + 1) / parts) * (n - 1));
      const seg = t.pts.slice(i0, i1 + 1).map((p) => P(p));
      const u = (i0 + i1) / 2 / (n - 1);
      const r = t.r0 + (t.r1 - t.r0) * Math.pow(u, 0.8);
      const w = Math.max(0.6, ((r * f) / seg[0][2]) * VB);
      d += `<path class="${cls}" stroke-width="${r1(w)}" d="M${seg.map((p) => `${r1(p[0] * VB)} ${r1(p[1] * VB)}`).join('L')}"/>`;
    }
    return d;
  };
  const glass = g.tubes.filter((t) => t.kind === 0).map((t) => tube(t, 'tp__glass')).join('');
  const glassCore = g.tubes.filter((t) => t.kind === 0).map((t) => {
    const pts = t.pts.map(P);
    return `<path class="tp__core" d="M${pts.map((p) => `${r1(p[0] * VB)} ${r1(p[1] * VB)}`).join('L')}"/>`;
  }).join('');
  const metal = g.tubes.filter((t) => t.kind === 1).map((t) => tube(t, 'tp__metal')).join('');
  // buds as tiny slim rhombi (crystals), mid-twig lights as dots
  const twigs = g.twigs.map((t, i) => {
    const p = P(t.pos), x = p[0] * VB, y = p[1] * VB;
    if (!t.bud) return `<circle class="tp__twig" cx="${r1(x)}" cy="${r1(y)}" r="1.8"/>`;
    const a = ((i * 2.399) % (Math.PI * 2)), c = Math.cos(a), sn = Math.sin(a), L = 6, Wd = 2.4;
    const pts = [[0, -L], [Wd, 0], [0, L], [-Wd, 0]].map(([u, v]) => `${r1(x + u * c - v * sn)} ${r1(y + u * sn + v * c)}`).join(' ');
    return `<polygon class="tp__bud" points="${pts}"/>`;
  }).join('');
  const missing = variant === 'dark' ? 4 : -1;
  const nodes = g.tips.map((t, i) => {
    const p = P(t.pos); const x = p[0] * VB, y = p[1] * VB;
    if (i === missing) return `<circle class="tp__missing" cx="${r1(x)}" cy="${r1(y)}" r="13"/>`;
    return `<g class="tp__node tp__node--${t.id}"><circle class="tp__halo" cx="${r1(x)}" cy="${r1(y)}" r="26"/>${shapePath(i, x, y, 9)}</g>`;
  }).join('');
  const base = P([0, 0, 0]);
  const label = title || '';
  return html`<svg class="holo-p tp tp--${variant}" viewBox="0 0 ${VB} ${VB}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" ${raw(label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"')}>
  <defs>
    <linearGradient id="${id}-g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" class="tp__s1"/><stop offset="0.55" class="tp__s2"/><stop offset="1" class="tp__s3"/></linearGradient>
    <radialGradient id="${id}-f" cx="0.5" cy="0.5" r="0.5"><stop offset="0" class="tp__floor0"/><stop offset="1" class="tp__floor1"/></radialGradient>
  </defs>
  <ellipse class="tp__floor" fill="url(#${id}-f)" cx="${r1(base[0] * VB)}" cy="${r1(base[1] * VB)}" rx="300" ry="58"/>
  <g class="tp__metals">${raw(metal)}</g>
  <g class="tp__glasses" stroke="url(#${id}-g)">${raw(glass)}</g>
  <g class="tp__cores">${raw(glassCore)}</g>
  <g class="tp__twigs">${raw(twigs)}</g>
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
    const side = a.x < 50 ? 'left' : 'right';
    return html`<li><a class="tree__link tree__link--${SECTIONS[i] || key} is-${side}" href="${l.href}" style="${`--x:${a.x};--y:${a.y};--i:${i}`}">
      <span class="tree__dot" aria-hidden="true"></span>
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
