// Procedural hologram models for project cards and case-study pages (no model files).
// Same visual language as the hero: thin-film ice lines, amber lit details, calibration plate.
// Imported at build time by src/components/project-art.js (SVG poster) and in the browser
// by main.js (live WebGL via holo-engine.js), so poster and live model share one geometry.
//
// Add a model for a new project: add a builder keyed by its slug to MODELS. Anything else
// gets the abstract fallback (nested wireframe boxes on a plate).

import { Shape, frame, beamStrip, mountModel } from './holo-engine.js';

/* ── GAGNEX | AVATAR SHOP: a small boutique ───────────────────────────────────────── */
function shop() {
  const S = new Shape();
  const F0 = frame();
  const Y0 = 0.18;
  // low plinth + inset top line
  S.box(F0, -2.1, 0, -0.95, 2.1, Y0, 0.95);
  S.path([[-2.0, Y0, 0.85], [2.0, Y0, 0.85], [2.0, Y0, -0.85], [-2.0, Y0, -0.85]], [0, 1, 0], 0, true);

  // clothes rail (face-out)
  const rz = -0.45, by = Y0 + 1.68, F = [0, 0, 1];
  for (const x of [-1.85, 0.15]) {
    S.seg([x, Y0, rz], [x, by + 0.06, rz], F);
    S.seg([x, Y0 + 0.02, rz - 0.3], [x, Y0 + 0.02, rz + 0.3], [0, 1, 0]);
  }
  S.seg([-1.95, by, rz], [0.25, by, rz], F);
  const garments = [
    { x: -1.6, L: 0.7, lit: false }, { x: -1.12, L: 0.86, lit: true, hood: true },
    { x: -0.64, L: 0.64, lit: false }, { x: -0.16, L: 0.74, lit: true },
  ];
  for (const g of garments) {
    const x = g.x, s = by - 0.2, z = rz + 0.02, k = g.lit ? 2 : 0;
    // hook + shoulder triangle
    S.path([[x - 0.03, by, rz], [x - 0.02, by + 0.04, rz], [x + 0.02, by + 0.04, rz], [x + 0.03, by, rz], [x, by - 0.07, rz]], F);
    S.path([[x, by - 0.07, rz], [x - 0.2, s + 0.02, rz], [x + 0.2, s + 0.02, rz]], F, 0, true);
    // shirt silhouette
    const P = (dx, dy) => [x + dx, s + dy, z];
    S.path([P(-0.07, 0.02), P(-0.2, 0), P(-0.31, -0.2), P(-0.23, -0.27), P(-0.19, -0.15), P(-0.19, -g.L),
      P(0.19, -g.L), P(0.19, -0.15), P(0.23, -0.27), P(0.31, -0.2), P(0.2, 0), P(0.07, 0.02), P(0, -0.06)], F, k, true);
    if (g.hood) S.path([P(-0.07, 0.02), P(-0.1, 0.1), P(0, 0.14), P(0.1, 0.1), P(0.07, 0.02)], F, k);
    if (g.lit) {
      S.quad([x, s - g.L / 2, z], [0.38, 0, 0], [0, g.L, 0], 2, { taper: 1.04 });
      for (const sd of [-1, 1]) {
        const a = [sd * 0.2, 0], b = [sd * 0.27, -0.235];
        const d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d), n = [-d[1] / len, d[0] / len];
        S.quad([x + (a[0] + b[0]) / 2, s + (a[1] + b[1]) / 2, z - 0.002], [n[0] * 0.1, n[1] * 0.1, 0], [d[0], d[1], 0], 2);
      }
      // a pocket / print line for detail
      S.seg(P(-0.08, -g.L * 0.55), P(0.08, -g.L * 0.55), F, 2);
    }
  }

  // blocky avatar on a round stand
  const A = frame([1.0, Y0, 0.12], -12);
  S.ring([1.0, 0, 0.12], 0.34, 28, 0, Y0 + 0.002).ring([1.0, 0, 0.12], 0.34, 28, 0, Y0 + 0.07);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    S.seg([1.0 + Math.cos(a) * 0.34, Y0, 0.12 + Math.sin(a) * 0.34], [1.0 + Math.cos(a) * 0.34, Y0 + 0.07, 0.12 + Math.sin(a) * 0.34], [Math.cos(a), 0, Math.sin(a)]);
  }
  const b = 0.07;
  S.box(A, -0.29, b, -0.14, -0.01, b + 0.58, 0.14).box(A, 0.01, b, -0.14, 0.29, b + 0.58, 0.14); // legs
  S.box(A, -0.3, b + 0.6, -0.15, 0.3, b + 1.18, 0.15); // torso
  S.box(A, -0.58, b + 0.62, -0.14, -0.32, b + 1.18, 0.14).box(A, 0.32, b + 0.62, -0.14, 0.58, b + 1.18, 0.14); // arms
  S.box(A, -0.17, b + 1.2, -0.17, 0.17, b + 1.54, 0.17); // head
  const hz = 0.171, fy = b + 1.37, FN = A.n([0, 0, 1]);
  S.seg(A.p([-0.07, fy, hz]), A.p([-0.07, fy + 0.06, hz]), FN).seg(A.p([0.07, fy, hz]), A.p([0.07, fy + 0.06, hz]), FN);
  S.path([[-0.09, fy - 0.05], [-0.05, fy - 0.09], [0, fy - 0.1], [0.05, fy - 0.09], [0.09, fy - 0.05]].map(([x, y]) => A.p([x, y, hz])), FN);
  // the avatar wears a shop item: torso + sleeves softly lit
  S.quad(A.p([0, b + 0.89, 0.152]), A.n([0.56, 0, 0]), [0, 0.54, 0], 1);
  S.quad(A.p([-0.45, b + 1.07, 0.142]), A.n([0.24, 0, 0]), [0, 0.18, 0], 1);
  S.quad(A.p([0.45, b + 1.07, 0.142]), A.n([0.24, 0, 0]), [0, 0.18, 0], 1);

  // standing mirror, angled toward the avatar
  const M = frame([1.85, Y0, -0.4], -38), MN = M.n([0, 0, 1]);
  const arc = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; arc.push([Math.cos(a) * 0.32, 1.32 + Math.sin(a) * 0.32]); }
  const outer = [[-0.32, 0.14], ...arc, [0.32, 0.14]];
  S.path(outer.map(([x, y]) => M.p([x, y, 0])), MN, 0, true);
  const inner = [[-0.26, 0.2], ...arc.map(([x, y]) => [x * 0.8, 1.32 + (y - 1.32) * 0.8]), [0.26, 0.2]];
  S.path(inner.map(([x, y]) => M.p([x, y, 0.005])), MN, 0, true);
  S.quad(M.p([0, 0.76, 0.006]), M.n([0.52, 0, 0]), [0, 1.12, 0], 0);
  S.seg(M.p([-0.16, 0.62, 0.01]), M.p([0.06, 0.98, 0.01]), MN).seg(M.p([-0.06, 0.52, 0.01]), M.p([0.12, 0.82, 0.01]), MN);
  for (const sx of [-1, 1]) {
    S.seg(M.p([sx * 0.3, 0.14, 0]), M.p([sx * 0.34, 0, 0.12]), MN).seg(M.p([sx * 0.3, 0.14, 0]), M.p([sx * 0.34, 0, -0.16]), MN);
  }

  S.plate(2.75);
  return finish(S, {
    pose: { yaw: -20, pitch: -15, fov: 26, dist: 9.3, targetY: 0.92 },
    beam: [2.34, 2.9, 2.4], sway: 13,
  });
}

/* ── LanternRow: a winter courtyard ───────────────────────────────────────────────── */
const g2 = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));
const snowH = (x, z) => 0.3 * g2(x, z, -1.35, 0.95, 0.55) + 0.42 * g2(x, z, 1.25, 1.15, 0.62)
  + 0.22 * g2(x, z, -0.2, 1.9, 0.45) + 0.12 * g2(x, z, 0.35, 0.05, 0.42) + 0.1 * g2(x, z, -2.0, -0.1, 0.4)
  + 0.03 * Math.sin(x * 3.1 + z * 1.7) * Math.cos(z * 2.3 - x);

function courtyard() {
  const S = new Shape();
  const bw = 0.42, fh = 0.34, base = 0.1, d = 0.84;
  const blocks = [];
  const block = (pos, rot, bays, lit, ambient, sideLit = []) => {
    const F = frame(pos, rot), w = bays * bw, X = w / 2, top = base + 5 * fh, roof = top + 0.08;
    blocks.push({ pos, rot, X, d });
    const FN = F.n([0, 0, 1]), RN = F.n([1, 0, 0]), LN = F.n([-1, 0, 0]), BN = F.n([0, 0, -1]);
    S.box(F, -X, 0, -d, X, roof, 0);
    for (let f = 0; f <= 5; f++) {
      const y = base + f * fh;
      S.seg(F.p([-X, y, 0]), F.p([X, y, 0]), FN).seg(F.p([-X, y, -d]), F.p([X, y, -d]), BN);
      S.seg(F.p([-X, y, -d]), F.p([-X, y, 0]), LN).seg(F.p([X, y, -d]), F.p([X, y, 0]), RN);
    }
    for (let i = 1; i < bays; i++) S.seg(F.p([-X + i * bw, base, 0]), F.p([-X + i * bw, top, 0]), FN);
    // entrance canopy + door on bay 1
    const dx = -X + bw * 1.5;
    S.path([F.p([dx - 0.1, 0, 0.002]), F.p([dx - 0.1, 0.3, 0.002]), F.p([dx + 0.1, 0.3, 0.002]), F.p([dx + 0.1, 0, 0.002])], FN);
    S.path([F.p([dx - 0.16, 0.34, 0]), F.p([dx - 0.16, 0.34, 0.12]), F.p([dx + 0.16, 0.34, 0.12]), F.p([dx + 0.16, 0.34, 0])], FN);
    const has = (set, b, f) => set.some(([sb, sf]) => sb === b && sf === f);
    for (let f = 0; f < 5; f++) for (let b = 0; b < bays; b++) {
      if (f === 0 && b === 1) continue;
      const st = has(lit, b, f) ? 2 : has(ambient, b, f) ? 1 : 0;
      S.quad(F.p([-X + (b + 0.5) * bw, base + (f + 0.52) * fh, 0.004]), F.n([0.2, 0, 0]), [0, 0.22, 0], st, { mullion: 1 });
    }
    for (const sd of [-1, 1]) for (let f = 0; f < 5; f++) for (let b = 0; b < 2; b++) {
      const st = has(sideLit, sd * (b + 1), f) ? 2 : 0;
      S.quad(F.p([sd * (X + 0.004), base + (f + 0.52) * fh, -d + (b + 0.5) * bw]), F.n([0, 0, -sd * 0.2]), [0, 0.22, 0], st, { mullion: 1 });
    }
    return F;
  };
  const A = block([-0.95, 0, -0.75], 18, 5, [[1, 3], [3, 1], [4, 4]], [[0, 2], [2, 4]], [[-1, 2]]);
  block([1.4, 0, -0.45], -48, 4, [[2, 2], [0, 4]], [[0, 0], [3, 3]], [[1, 1]]);
  // roof antenna on block A
  const ax = A.p([-0.5, base + 5 * fh + 0.08, -0.4]);
  S.seg(ax, [ax[0], ax[1] + 0.34, ax[2]], [0, 0, 1]).seg([ax[0] - 0.12, ax[1] + 0.26, ax[2]], [ax[0] + 0.12, ax[1] + 0.26, ax[2]], [0, 0, 1]);

  // snow as uneven relief: rows across the courtyard following the mounds, clipped to the plate
  const R = 2.5;
  const inside = (x, z) => blocks.some((b) => {
    const c = Math.cos((b.rot * Math.PI) / 180), s = Math.sin((b.rot * Math.PI) / 180);
    const dx = x - b.pos[0], dz = z - b.pos[2];
    const lx = c * dx - s * dz, lz = s * dx + c * dz; // inverse of frame()
    return Math.abs(lx) < b.X + 0.04 && lz < 0.04 && lz > -b.d - 0.04;
  });
  for (let z = -2.4; z <= 2.41; z += 0.2) {
    const half = Math.sqrt(Math.max(0, R * R - z * z));
    let prev = null;
    for (let x = -half; x <= half + 1e-6; x += 0.08) {
      const xx = Math.min(x, half);
      const p = inside(xx, z) ? null : [xx, snowH(xx, z) + 0.012, z];
      if (p && prev) {
        const ny = 1, nx = -(snowH(xx + 0.01, z) - snowH(xx - 0.01, z)) / 0.02;
        S.seg(prev, p, [nx * 0.5, ny, 0.3], 3);
      }
      prev = p;
    }
  }

  // lamp post with an amber lamp and a warm pool of light on the snow
  const lp = [0.3, 0, 0.75]; lp[1] = snowH(lp[0], lp[2]);
  const H = lp[1] + 1.2;
  S.seg(lp, [lp[0], H, lp[2]], [0, 0, 1]);
  S.seg([lp[0] - 0.05, lp[1] + 0.12, lp[2]], [lp[0] + 0.05, lp[1] + 0.12, lp[2]], [0, 0, 1]);
  S.path([[lp[0], H, lp[2]], [lp[0] - 0.1, H + 0.07, lp[2]], [lp[0] - 0.24, H + 0.07, lp[2]], [lp[0] - 0.3, H + 0.01, lp[2]]], [0, 0, 1]);
  S.path([[lp[0] - 0.36, H - 0.02, lp[2]], [lp[0] - 0.24, H - 0.02, lp[2]], [lp[0] - 0.27, H + 0.03, lp[2]], [lp[0] - 0.33, H + 0.03, lp[2]]], [0, 0, 1], 2, true);
  const lamp = [lp[0] - 0.3, H - 0.05, lp[2]];
  S.lamp(lamp);
  S.quad([lamp[0], snowH(lamp[0], lamp[2]) + 0.03, lamp[2]], [1.3, 0, 0], [0, 0, 1.0], 3);

  // bench under the lamp
  const bp = [-0.45, 0, 0.95]; bp[1] = snowH(bp[0], bp[2]) - 0.02;
  const B = frame(bp, 14), BN = B.n([0, 0, 1]);
  S.box(B, -0.3, 0.17, -0.08, 0.3, 0.2, 0.08);
  S.seg(B.p([-0.3, 0.26, -0.09]), B.p([0.3, 0.26, -0.09]), BN).seg(B.p([-0.3, 0.33, -0.1]), B.p([0.3, 0.33, -0.1]), BN);
  for (const x of [-0.26, 0.26]) {
    S.seg(B.p([x, 0.2, -0.08]), B.p([x, 0.36, -0.11]), BN);
    S.seg(B.p([x, 0, 0.06]), B.p([x, 0.17, 0.06]), BN).seg(B.p([x, 0, -0.06]), B.p([x, 0.17, -0.06]), BN);
  }

  S.plate(2.75);
  // light snowfall (points; static under reduced motion)
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const snow = [];
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 2.4;
    snow.push(Math.cos(a) * r, rnd() * 2.6, Math.sin(a) * r, 1);
  }
  return finish(S, {
    pose: { yaw: -6, pitch: -17, fov: 26, dist: 10.6, targetY: 0.95 }, // pulled back so the plinth ring sits inside the frame
    beam: [2.34, 2.9, 2.5], sway: 13, snow, snowTop: 2.6,
  });
}

/* ── Fallback: nested wireframe boxes on a plate ──────────────────────────────────── */
function abstract() {
  const S = new Shape();
  const c = 1.05;
  S.box(frame([0, 0, 0], 0), -0.8, c - 0.8, -0.8, 0.8, c + 0.8, 0.8);
  S.box(frame([0, 0, 0], 45), -0.5, c - 0.5, -0.5, 0.5, c + 0.5, 0.5);
  S.box(frame([0, 0, 0], 20), -0.2, c - 0.2, -0.2, 0.2, c + 0.2, 0.2, 2);
  for (let y = 0.04; y < c - 0.82; y += 0.08) S.seg([0, y, 0], [0, y + 0.04, 0], [0, 0, 1]);
  S.lamp([0, c, 0]);
  S.plate(1.7);
  return finish(S, {
    pose: { yaw: -24, pitch: -16, fov: 26, dist: 9.2, targetY: 0.95 },
    beam: [1.45, 1.9, 2.2], sway: 18, lampSize: 0.1,
  });
}

function finish(S, o) {
  const pts = [];
  for (let i = 0; i < S.lamps.length; i += 3) pts.push(S.lamps[i], S.lamps[i + 1], S.lamps[i + 2], 0);
  if (o.snow) pts.push(...o.snow);
  return {
    lines: new Float32Array(S.L), quads: new Float32Array(S.Q), points: new Float32Array(pts),
    beam: beamStrip(...o.beam), beamA: 0.07, beamDims: o.beam, plateR: S.plateR,
    pose: o.pose, sway: o.sway, top: S.top, lampSize: o.lampSize || 0.11, snowTop: o.snowTop || 3,
  };
}

export const MODELS = { 'gagnex-avatar-shop': shop, lanternrow: courtyard };
const cache = new Map();
/** The built model for a project slug (fallback for unknown slugs). */
export function modelFor(slug) {
  const key = MODELS[slug] ? slug : '*';
  if (!cache.has(key)) cache.set(key, (MODELS[slug] || abstract)());
  return cache.get(key);
}
/** Poster/stage aspect ratio. The live camera keeps the vertical field, so wider boxes just show more. */
export const MODEL_ASPECT = 16 / 9;

export function mountModels(nodes) {
  for (const el of nodes) mountModel(el, modelFor(el.dataset.pmodel));
}
