// Project models: small hologram models in the hero's visual language, one per project slug
// (procedural, defined in src/scripts/holo-models.js), drawn live with WebGL2 and draggable.
// The SVG poster below is computed at build time from the same geometry and camera, and is
// what visitors see without JS / WebGL2, with saveData, or before the canvas is ready.
// A project with a real cover image (cover.src) shows the image instead (see projects.js).

import { raw } from '../lib/html.js';
import { modelFor, MODEL_ASPECT } from '../scripts/holo-models.js';
import { camera, project, rotateY } from '../scripts/holo-engine.js';

const VW = 1600, VH = Math.round(VW / MODEL_ASPECT);
const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let uid = 0;

export function modelPoster(slug) {
  const def = modelFor(slug);
  const cam = camera(def.pose, { aspect: MODEL_ASPECT });
  const P = (p) => project(cam.mvp, p);
  const xy = (s) => `${r1(s[0] * VW)} ${r1(s[1] * VH)}`;
  const facing = (p, n) => {
    const w = rotateY(def.pose.yaw, p), nw = rotateY(def.pose.yaw, n);
    const v = [cam.eye[0] - w[0], cam.eye[1] - w[1], cam.eye[2] - w[2]], l = Math.hypot(...v) || 1;
    return (v[0] * nw[0] + v[1] * nw[1] + v[2] * nw[2]) / l;
  };

  // lines → a few paths bucketed by class + opacity
  const buckets = new Map();
  const L = def.lines;
  for (let i = 0; i < L.length; i += 14) {
    const a = [L[i], L[i + 1], L[i + 2]], b = [L[i + 7], L[i + 8], L[i + 9]], n = [L[i + 3], L[i + 4], L[i + 5]], kind = L[i + 6];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    let cls = 'pm-p__l', op;
    if (kind === 1) {
      const h = rotateY(def.pose.yaw, [mid[0], 0, mid[2]]), hl = Math.hypot(h[0], h[2]) || 1;
      op = h[2] / hl > 0.86 ? 0.45 : 0.3;
    } else if (kind === 2) { cls = 'pm-p__a'; op = 0.85; }
    else if (kind === 3) { op = 0.3; }
    else {
      const depth = clamp(facing(mid, n) * 0.5 + 0.5, 0.35, 1);
      op = 0.24 + ((depth - 0.35) / 0.65) * 0.36;
    }
    const key = `${cls}|${(Math.round(op * 20) / 20).toFixed(2)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(`M${xy(P(a))}L${xy(P(b))}`);
  }
  const paths = [...buckets].sort().map(([k, d]) => {
    const [cls, op] = k.split('|');
    return `<path class="${cls}" d="${d.join('')}" stroke-opacity="${op}"/>`;
  }).join('');

  // quads (painter's order, far first)
  const Q = def.quads, quads = [];
  for (let i = 0; i < Q.length; i += 12) {
    const c = [Q[i], Q[i + 1], Q[i + 2]], u = [Q[i + 3], Q[i + 4], Q[i + 5]], v = [Q[i + 6], Q[i + 7], Q[i + 8]];
    const state = Q[i + 9], mull = Q[i + 10], taper = Q[i + 11];
    const at = (x, y) => {
      const t = x * (1 + (taper - 1) * (y + 0.5));
      return P([c[0] + u[0] * t + v[0] * y, c[1] + u[1] * t + v[1] * y, c[2] + u[2] * t + v[2] * y]);
    };
    const w = P(c)[2];
    if (state === 3) {
      let s = '';
      for (const [k, op] of [[0.5, 0.07], [0.34, 0.08], [0.2, 0.1]]) {
        const ring = [];
        for (let j = 0; j < 24; j++) { const a = (j / 24) * Math.PI * 2; ring.push(xy(at(Math.cos(a) * k, Math.sin(a) * k))); }
        s += `<polygon class="pm-p__glow" fill-opacity="${op}" points="${ring.join(' ')}"/>`;
      }
      quads.push({ w: 1e9, s });
      continue;
    }
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const back = facing(c, n) < 0;
    let cls = 'pm-p__q' + (state === 2 ? ' pm-p__q--lit' : state === 1 ? ' pm-p__q--amb' : '') + (back ? ' pm-p__q--back' : '');
    let s = `<polygon class="${cls}" points="${[at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)].map(xy).join(' ')}"/>`;
    if (mull && state) s += `<path class="pm-p__mull" d="M${xy(at(0, -0.12))}L${xy(at(0, 0.5))}M${xy(at(-0.5, -0.12))}L${xy(at(0.5, -0.12))}"/>`;
    quads.push({ w, s });
  }
  quads.sort((a, b) => b.w - a.w);

  // lamps + snow
  let pts = '';
  const Pt = def.points;
  for (let i = 0; i < Pt.length; i += 4) {
    const s = P([Pt[i], Pt[i + 1], Pt[i + 2]]);
    const cx = r1(s[0] * VW), cy = r1(s[1] * VH);
    pts += Pt[i + 3] > 0.5
      ? `<circle class="pm-p__snow" cx="${cx}" cy="${cy}" r="2"/>`
      : `<circle class="pm-p__lamp-halo" cx="${cx}" cy="${cy}" r="16"/><circle class="pm-p__lamp" cx="${cx}" cy="${cy}" r="5"/>`;
  }

  // beam silhouette
  const [b0, b1, bh] = def.beamDims, ring = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ring.push(P([Math.cos(a) * b0, 0, Math.sin(a) * b0]), P([Math.cos(a) * b1, bh, Math.sin(a) * b1]));
  }
  const hull = convexHull(ring.map((s) => [s[0] * VW, s[1] * VH]));
  const top = Math.min(...hull.map((p) => p[1])), bottom = Math.max(...hull.map((p) => p[1]));
  const id = `pm-beam-${++uid}`;

  return `<svg class="pm-p" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(bottom)}" x2="0" y2="${r1(top)}">
    <stop offset="0" class="pm-p__beam-stop" stop-opacity="0.09"/><stop offset="1" class="pm-p__beam-stop" stop-opacity="0"/>
  </linearGradient></defs>
  <polygon fill="url(#${id})" points="${hull.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' ')}"/>
  <g class="pm-p__lines">${paths}</g>
  <g>${quads.map((q) => q.s).join('')}</g>
  ${pts}
</svg>`;
}

/** Markup for a live model: poster + canvas. Decorative (the surrounding link / heading names it). */
export const projectModel = (slug, { size = 'card' } = {}) =>
  raw(`<div class="pmodel pmodel--${size}" data-pmodel="${String(slug).replace(/[^a-z0-9-]/gi, '')}" aria-hidden="true"><span class="sea"><i></i><i></i><i></i></span>${modelPoster(slug)}<canvas class="pmodel__canvas"></canvas></div>`);

function convexHull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
  for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
