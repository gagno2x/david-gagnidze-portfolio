// Hero hologram stage: SVG poster (also the no-JS / no-WebGL view), the WebGL canvas,
// three real link labels and a short hint. The poster is computed at build time from the
// same geometry and camera code the live WebGL module uses (src/scripts/hologram.js),
// so the two can never drift apart.

import { html, raw, clean } from '../lib/html.js';
import { geometry, camera, project, rotateY, POSE, WIN, ISLAND, BLOCK } from '../scripts/hologram.js';

const VB = 1000;
const r1 = (n) => Math.round(n * 10) / 10;
const pt = (s) => `${r1(s[0] * VB)} ${r1(s[1] * VB)}`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let cache = null;
function pose() {
  if (cache) return cache;
  const g = geometry();
  const cam = camera({ aspect: 1 });
  const P = (p) => project(cam.mvp, p);
  const view = (p, n) => {
    const w = rotateY(POSE.yaw, p), nw = rotateY(POSE.yaw, n);
    const v = [cam.eye[0] - w[0], cam.eye[1] - w[1], cam.eye[2] - w[2]];
    const l = Math.hypot(...v);
    return (v[0] * nw[0] + v[1] * nw[1] + v[2] * nw[2]) / l;
  };
  // window quads (screen space) and centres
  const windows = g.windows.map((w) => {
    const t = [w.n[2], 0, -w.n[0]];
    const at = (u, v) => P([w.c[0] + t[0] * u * WIN.w, w.c[1] + v * WIN.h, w.c[2] + t[2] * u * WIN.w]);
    const q = [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)];
    return { ...w, q, at, centre: P(w.c), facing: view(w.c, w.n) };
  });
  cache = { g, cam, P, view, windows };
  return cache;
}

/** Static-pose anchor of each link window, in % of the (square) stage, plus window size. */
export function linkAnchors() {
  const { windows } = pose();
  return windows.filter((w) => w.slot >= 0).sort((a, b) => a.slot - b.slot).map((w) => ({
    x: r1(w.centre[0] * 100), y: r1(w.centre[1] * 100),
    ww: r1(Math.abs(w.q[1][0] - w.q[0][0]) * 100), wh: r1(Math.abs(w.q[3][1] - w.q[0][1]) * 100),
  }));
}

/**
 * Inline SVG poster of the hologram in its resting pose.
 * @param {{variant?: 'hero'|'dark', title?: string}} o
 *   hero: link + ambient windows lit (decorative, aria-hidden; links live in the DOM)
 *   dark: 404 — every window lit except one dark, dashed window; no links
 */
export function hologramPoster({ variant = 'hero', title } = {}) {
  const { g, P, view, windows } = pose();
  // lines, bucketed by opacity into a handful of paths
  const buckets = new Map();
  const L = g.lines;
  for (let i = 0; i < L.length; i += 14) {
    const a = [L[i], L[i + 1], L[i + 2]], b = [L[i + 7], L[i + 8], L[i + 9]], n = [L[i + 3], L[i + 4], L[i + 5]], kind = L[i + 6];
    let op;
    if (kind === 1) {
      const m = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
      const h = rotateY(POSE.yaw, m), hl = Math.hypot(h[0], h[2]) || 1;
      const facing = h[2] / hl > 0.86;
      op = facing ? 0.3 : 0.12;
    } else {
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const depth = clamp(view(mid, n) * 0.5 + 0.5, 0.35, 1);
      op = (kind === 3 ? 0.06 : 0.16) + ((depth - 0.35) / 0.65) * (kind === 3 ? 0.1 : 0.3);
    }
    const key = (Math.round(op * 20) / 20).toFixed(2);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(`M${pt(P(a))}L${pt(P(b))}`);
  }
  const paths = [...buckets].sort().map(([op, d]) => `<path d="${d.join('')}" stroke-opacity="${op}"/>`).join('');

  // island (projected circle) and the two visible frosted faces + roof snow
  const isl = [];
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; const q = P([Math.cos(a) * ISLAND, 0, Math.sin(a) * ISLAND]); isl.push([q[0] * VB, q[1] * VB]); }
  const islTop = Math.min(...isl.map((p) => p[1])), islBottom = Math.max(...isl.map((p) => p[1]));
  const { w: bw, d: bd, base: bb, floors: bf, floorH: bh, parapet: bp } = BLOCK;
  const X = bw / 2, Z = bd / 2, T = bb + bf * bh + bp;
  const poly = (pts) => pts.map((p) => pt(P(p))).join(' ');
  const faces = `<polygon class="holo-p__face" points="${poly([[-X, bb, Z], [X, bb, Z], [X, T, Z], [-X, T, Z]])}"/>`
    + `<polygon class="holo-p__face holo-p__face--side" points="${poly([[-X, bb, -Z], [-X, bb, Z], [-X, T, Z], [-X, T, -Z]])}"/>`
    + `<polygon class="holo-p__roof" points="${poly([[-X, T + 0.06, Z], [X, T + 0.06, Z], [X, T + 0.06, -Z], [-X, T + 0.06, -Z]])}"/>`;

  // windows
  const wins = windows.map((w) => {
    const poly = w.q.map(pt).join(' ');
    const back = w.facing < 0;
    let cls = 'holo-p__win';
    if (variant === 'dark') cls += w.missing ? ' holo-p__win--missing' : ' holo-p__win--lit';
    else if (w.state === 2) cls += ' holo-p__win--lit holo-p__win--link';
    else if (w.state === 1) cls += ' holo-p__win--ambient';
    if (back) cls += ' holo-p__win--back';
    let s = `<polygon class="${cls}" points="${poly}"/>`;
    if (cls.includes('--lit') || cls.includes('--ambient')) {
      s += `<path class="holo-p__mullion" d="M${pt(w.at(0, -0.12))}L${pt(w.at(0, 0.5))}M${pt(w.at(-0.5, -0.12))}L${pt(w.at(0.5, -0.12))}"/>`;
    }
    return { s, back };
  });
  // back-facing windows first so the near ones sit on top
  const winSvg = [...wins.filter((w) => w.back), ...wins.filter((w) => !w.back)].map((w) => w.s).join('');
  const lamp = P(g.lamp);
  const id = `holo-island-${variant}`;
  const label = title || (variant === 'dark'
    ? 'A projected model of an apartment block at night: every window lit except one'
    : '');

  return html`<svg class="holo-p holo-p--${variant}" viewBox="0 0 ${VB} ${VB}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" ${raw(label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"')}>
  <defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r1((Math.min(...isl.map((p) => p[0])) + Math.max(...isl.map((p) => p[0]))) / 2)}" cy="${r1((islTop + islBottom) / 2)}" r="${r1((Math.max(...isl.map((p) => p[0])) - Math.min(...isl.map((p) => p[0]))) / 2)}">
    <stop offset="0.3" class="holo-p__snow-stop" stop-opacity="0.32"/><stop offset="1" class="holo-p__snow-stop" stop-opacity="0"/>
  </radialGradient></defs>
  <polygon class="holo-p__island" fill="url(#${id})" points="${isl.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' ')}"/>
  <g class="holo-p__faces">${raw(faces)}</g>
  <g class="holo-p__lines">${raw(paths)}</g>
  <g class="holo-p__windows">${raw(winSvg)}</g>
  <circle class="holo-p__lamp-halo" cx="${r1(lamp[0] * VB)}" cy="${r1(lamp[1] * VB)}" r="14"/>
  <circle class="holo-p__lamp" cx="${r1(lamp[0] * VB)}" cy="${r1(lamp[1] * VB)}" r="4.5"/>
</svg>`;
}

function convexHull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
  for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** The hero stage. Links come from site.heroWindows; longer labels from site.hologram.windowLabels. */
export function hologram(site) {
  const h = site.hologram || {};
  const long = h.windowLabels || {};
  const anchors = linkAnchors();
  const links = (site.heroWindows || []).slice(0, anchors.length).map((l, i) => {
    const a = anchors[i];
    const key = String(l.href).replace(/^.*#/, '');
    const full = clean(long[key]) || '';
    // "Projects: the shop and the map" → visible label "Projects", detail "the shop and the map"
    const rest = full.startsWith(l.label) ? full.slice(l.label.length) : full ? `: ${full}` : '';
    const m = /^(\s*[:,–—-]?\s*)(.*)$/.exec(rest);
    const more = rest ? html`<span class="holo__sep">${m[1]}</span>${m[2]}` : '';
    return html`<li><a class="holo__link" href="${l.href}" style="${`--x:${a.x};--y:${a.y};--ww:${a.ww};--wh:${a.wh}`}">
      <span class="holo__hit" aria-hidden="true"></span><span class="holo__leader" aria-hidden="true"></span>
      <span class="holo__label">${l.label}${more ? html`<span class="holo__more">${more}</span>` : ''}</span>
    </a></li>`;
  });
  const hintStatic = clean(h.hintReducedMotion) || 'Each lit window is a link';
  return html`<div class="holo" data-hologram>
  <div class="holo__stage">
    ${hologramPoster({ variant: 'hero' })}
    <canvas class="holo__canvas" aria-hidden="true"></canvas>
  </div>
  <ul class="holo__links" aria-label="${site.ui?.jumpTo || 'Jump to a section'}">${links}</ul>
  <p class="holo__hint" data-hint="${clean(h.hint) || ''}" data-hint-touch="${clean(h.hintTouch) || ''}" data-hint-reduced="${hintStatic}">${hintStatic}</p>
</div>`;
}
