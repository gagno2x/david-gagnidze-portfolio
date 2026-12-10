// Hero centerpiece: a sculptural glass tree on a dark rock island, standing in still water.
// A braided trunk of four glass strands twists up and flares into roots that grip the rock;
// limbs fork into a broad crown of silver-glass twigs carrying soft clouds of small glass leaves.
// Five limbs end at the five sections of the page (Projects, About, Experience, Skills, Contact) —
// glass orbs with an icon, drawn as real links over the canvas. Hovering one lights its limb and
// sends a pulse from the roots. Light: a cool key from the top left that follows the pointer, a rim
// light, fresnel + refraction against a procedural environment, a mirrored reflection in the water
// with a slow ripple, faint light shafts, an orbit ring and a few motes. Calm, not a light show.
//
// WebGL2, no dependencies. The geometry is deterministic (fixed seed) and importable in Node, so
// the SVG poster drawn at build time (src/components/hologram.js) matches the live view.

import { camera as baseCamera, project, rotateY, createOrbit, claimContext, releaseContext, parseColor } from './holo-engine.js';

export { project, rotateY };

/** Resting camera. Negative yaw turns the tree's front slightly to the right. */
export const POSE = { yaw: -10, pitch: -5, fov: 30, dist: 16.4, targetY: 2.7 };
export const camera = ({ yaw = POSE.yaw, pitch = POSE.pitch, aspect = 1 } = {}) => baseCamera(POSE, { yaw, pitch, aspect });

/** Section order of the five section limbs (= site.heroWindows order). */
export const SECTIONS = ['projects', 'about', 'experience', 'skills', 'contact'];

/* ── Geometry ─────────────────────────────────────────────────────────────────────── */

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [0, 1, 2].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
}
function rng(seed) { // mulberry32
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// rotate v around unit axis k by angle a (Rodrigues)
const rotAxis = (v, k, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(mulS(v, c), mulS(cross(k, v), s)), mulS(k, dot(k, v) * (1 - c)));
};

/** Height of the rock island at (x, z): a low faceted mound, ~2.7 wide, sitting just above the water. */
export const ISLAND_R = 2.75;
function islandH(x, z) {
  const r = Math.hypot(x, z) / ISLAND_R;
  if (r >= 1) return -0.06;
  const a = Math.atan2(z, x);
  const lumps = 0.06 * Math.sin(a * 5 + 1.3) + 0.045 * Math.sin(a * 9 - 0.4) + 0.03 * Math.sin(a * 14 + r * 9);
  return -0.08 + (0.62 + lumps * 1.6) * Math.pow(1 - r * r, 0.7);
}

// The five sections ARE five strands of the braided trunk: each strand twists up with the others,
// then peels away at its own height and grows into a main limb, which forks into its own part of
// the crown and ends in a glass bud (the section's node). `u` = where it leaves the braid (0..1).
const SECTION_LIMBS = [
  { u: 1.0, dir: [-0.6, 0.76, 0.25], L: 2.6 },   // projects: upper left
  { u: 0.80, dir: [-0.93, 0.32, 0.22], L: 2.45 }, // about: middle left
  { u: 0.88, dir: [0.93, 0.33, 0.25], L: 2.5 },   // experience: middle right
  { u: 0.97, dir: [0.64, 0.72, 0.24], L: 2.6 },   // skills: upper right
  { u: 0.62, dir: [0.96, 0.0, 0.3], L: 2.35 },    // contact: low right
];

const GEO = {};
/**
 * Build the scene once. Returns
 *  tubes:  [{pts, r0, r1, kind (0 glass, 1 metal, 2 section limb), branch (0-4 section, 5 other), g0, g1}]
 *  tips:   [{id, pos, g, branch}] (the five section nodes)
 *  leaves: [{pos, g, branch, size, shade}]
 *  rock:   Float32Array (pos3 n3 kind) flat-shaded triangles — island, shore boulders, far shards
 *  mesh:   {verts (pos3 n3 g branch r kind), index Uint32Array, glass:[start,count], metal, metalCoarse}
 *  silhouette: island outline points (for the poster)
 * g is the growth parameter: path length from the roots, 0..1.
 */
export function geometry(lod = 1) {   // lod < 1: fewer sides around each tube (phones); the shape is identical
  if (GEO[lod]) return GEO[lod];
  const R = rng(20261210);
  const tubes = [], leaves = [], tips = [], clouds = [];
  const curve = (p0, p1, p2, p3, n) => Array.from({ length: n + 1 }, (_, i) => bezier(p0, p1, p2, p3, i / n));
  const pathLen = (pts) => pts.reduce((s, p, i) => (i ? s + len(sub(p, pts[i - 1])) : 0), 0);

  // ── the trunk: an S-curved axis, four glass strands braided around it ──
  const base = [0, islandH(0, 0) - 0.12, 0];
  const AX = { p0: base, p1: [0.62, 1.2, 0.1], p2: [-0.7, 2.1, -0.1], p3: [0.08, 3.1, 0] };
  const axis = curve(AX.p0, AX.p1, AX.p2, AX.p3, 36);
  const axisAt = (u) => bezier(AX.p0, AX.p1, AX.p2, AX.p3, Math.min(1, u));
  // a twist-free frame along the axis
  const frames = []; { let N = [1, 0, 0];
    axis.forEach((p, i) => {
      const T = norm(sub(axis[Math.min(axis.length - 1, i + 1)], axis[Math.max(0, i - 1)]));
      N = norm(sub(N, mulS(T, dot(N, T)))); frames.push({ T, N, B: cross(T, N) });
    }); }
  const STRANDS = 5, TWIST = 2.9;
  const strandPts = [];
  const braidAt = (k, i) => {
    const u = i / (axis.length - 1);
    const a = (k / STRANDS) * Math.PI * 2 + u * TWIST;
    const rho = 0.08 + 0.22 * Math.pow(1 - u, 1.2) + 0.2 * Math.exp(-u * 6);
    const f = frames[i], p = axis[i];
    return add(p, add(mulS(f.N, Math.cos(a) * rho), mulS(f.B, Math.sin(a) * rho)));
  };
  for (let k = 0; k < STRANDS; k++) strandPts.push(axis.map((_, i) => braidAt(k, i)));
  // a polished metal core, seen through the braid
  tubes.push({ pts: axis, r0: 0.06, r1: 0.03, kind: 1, branch: 5, g0: 0, len: pathLen(axis), sides: 8 });

  // ── roots: from each strand's foot, over the rock and down into the water ──
  for (let k = 0; k < STRANDS * 2; k++) {
    const s = strandPts[k % STRANDS];
    const foot = s[1];
    const a = Math.atan2(foot[2], foot[0]) + (k < STRANDS ? -0.25 : 0.35) + (R() - 0.5) * 0.2;
    const d = [Math.cos(a), 0, Math.sin(a)];
    const L = 1.25 + R() * 1.1;
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const reach = Math.hypot(foot[0], foot[2]) + t * L;
      const wob = Math.sin(t * 5 + k) * 0.12 * t;
      const x = d[0] * reach - d[2] * wob, z = d[2] * reach + d[0] * wob;
      const y = Math.max(islandH(x, z) + 0.03 - t * 0.04, -0.12);
      pts.push(i === 0 ? foot : [x, Math.min(y, foot[1]), z]);
    }
    tubes.push({ pts, r0: k < STRANDS ? 0.12 : 0.085, r1: 0.012, kind: 0, branch: 5, g0: 0.005, len: pathLen(pts), sides: 9 });
  }

  // ── limbs and their forks ──
  const crownC = [0, 4.0, 0];
  const terminals = [];
  const fork = (start, dir, L, r, depth, branch, gAbs, maxD, section) => {
    // a gently curving limb: up and out, tips droop a touch (an umbrella crown)
    const up = [0, 1, 0];
    let end = add(start, mulS(norm(add(dir, [(R() - 0.5) * 0.18, 0.12 - depth * 0.05, (R() - 0.5) * 0.18])), L));
    // keep twigs inside a broad dome
    const rel = sub(end, crownC), dome = Math.hypot(rel[0] / 3.6, rel[1] / 1.75, rel[2] / 2.9);
    if (dome > 1 && depth > 0) end = add(crownC, mulS(rel, 1 / dome));
    // organic bends: each limb wanders a little sideways and up before reaching its end
    let sd = norm(cross(dir, up)); if (!isFinite(sd[0]) || len(sd) < 0.1) sd = [1, 0, 0];
    const p1 = add(add(start, mulS(dir, L * 0.36)), add(mulS(sd, (R() - 0.5) * 0.45 * L), [0, (R() - 0.3) * 0.18 * L, 0]));
    const p2 = add(end, add(add(mulS(norm(sub(end, start)), -L * 0.32), mulS(sd, (R() - 0.5) * 0.35 * L)), mulS(up, depth > 1 ? 0.08 * L : -0.06 * L)));
    const segs = [16, 11, 8, 6, 4][depth] || 4;
    const pts = curve(start, p1, p2, end, segs);
    const r1 = r * 0.56;
    const kind = section && depth === 0 ? 2 : depth <= 1 ? 0 : 1;
    const sides = [12, 10, 7, 5, 4][depth] || 4;
    const tl = pathLen(pts);
    tubes.push({ pts, r0: r, r1, kind, branch, g0: gAbs, len: tl, sides, fine: depth >= 4, depth });
    if (depth >= maxD) { terminals.push({ pos: end, dir: norm(sub(end, start)), branch, g: gAbs + tl }); return pts; }
    const n = depth === 0 ? 3 : depth === 1 ? 3 : 2 + (R() > 0.7 ? 1 : 0);
    for (let c = 0; c < n; c++) {
      const leader = c === n - 1;
      const t = leader ? 1 : 0.35 + (c / n) * 0.55 + R() * 0.08;
      const i = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
      const at = pts[i];
      const tan = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
      let side = norm(cross(tan, up)); if (!isFinite(side[0]) || len(side) < 0.1) side = [1, 0, 0];
      const ang = leader ? (R() - 0.5) * 0.35 : (0.45 + R() * 0.45) * (c % 2 ? 1 : -1);
      let cd = rotAxis(tan, side, -0.15 - R() * 0.2);           // lift a little
      cd = rotAxis(cd, tan, 0);
      cd = norm(add(rotAxis(cd, up, ang), [0, 0.18, 0]));
      const rr = leader ? r1 : r1 * (0.7 + R() * 0.15);
      const cl = L * (leader ? 0.72 : 0.58 + R() * 0.12);
      fork(at, cd, cl, rr, depth + 1, branch, gAbs + pathLen(pts.slice(0, i + 1)), maxD, false);
    }
    return pts;
  };

  SECTION_LIMBS.forEach((def, b) => {
    const iPeel = Math.round(def.u * (axis.length - 1));
    const braid = strandPts[b].slice(0, iPeel + 1);
    const at = braid[braid.length - 1];
    const tan = norm(sub(braid[braid.length - 1], braid[braid.length - 2]));
    const dir = norm(def.dir);
    // the limb leaves the braid along the strand's own direction and bends out towards its section
    const L = def.L;
    let sd = norm(cross(dir, [0, 1, 0])); if (!isFinite(sd[0])) sd = [1, 0, 0];
    const end = add(at, mulS(norm(add(dir, [0, 0.08, 0])), L));
    const limb = curve(at, add(at, mulS(norm(add(mulS(tan, 0.8), mulS(dir, 0.6))), L * 0.34)),
      add(end, add(mulS(dir, -L * 0.34), add(mulS(sd, (R() - 0.5) * 0.3 * L), [0, -0.08 * L, 0]))), end, 18).slice(1);
    // the bud: the limb narrows, then swells into a small glass teardrop
    const bt = norm(sub(limb[limb.length - 1], limb[limb.length - 3]));
    const BUD = 0.62;
    const bud = Array.from({ length: 12 }, (_, i) => add(end, mulS(bt, ((i + 1) / 12) * BUD)));
    const pts = [...braid, ...limb, ...bud];
    const nB = braid.length, nL = limb.length;
    const radii = pts.map((_, i) => {
      if (i < nB) { const u = i / (axis.length - 1); return 0.21 + (0.115 - 0.21) * Math.pow(u, 0.8) + 0.09 * Math.exp(-u * 10); }
      const rPeel = 0.21 + (0.115 - 0.21) * Math.pow(def.u, 0.8);
      if (i < nB + nL) { const t = (i - nB + 1) / nL; return rPeel + (0.034 - rPeel) * Math.pow(t, 0.7); }
      const t = (i - nB - nL + 1) / 12;                     // 0..1 along the bud
      return Math.max(0.004, 0.034 + 0.24 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.85) * (1 - 0.28 * t) - 0.034 * t);
    });
    const tl = pathLen(pts);
    tubes.push({ pts, radii, kind: 2, branch: b, g0: 0, len: tl, sides: 16, section: true });
    tubes.push({ pts: pts.slice(0, nB + nL), r0: 0.045, r1: 0.012, kind: 1, branch: b, g0: 0, len: pathLen(pts.slice(0, nB + nL)), sides: 6 }); // metal core
    const budC = add(end, mulS(bt, BUD * 0.48));
    tips.push({ id: SECTIONS[b], pos: budC, gAbs: tl, branch: b, stem: limb[Math.max(0, nL - 5)] });
    // the limb forks into its own part of the crown (all carrying the section's branch id)
    const limbPts = [at, ...limb];
    const gLimb = pathLen(braid);
    const n = 5;
    for (let c = 0; c < n; c++) {
      const t = 0.18 + (c / n) * 0.62 + R() * 0.06;
      const i = Math.min(limbPts.length - 2, Math.round(t * (limbPts.length - 1)));
      const ct = norm(sub(limbPts[i + 1], limbPts[Math.max(0, i - 1)]));
      let side = norm(cross(ct, [0, 1, 0])); if (!isFinite(side[0]) || len(side) < 0.1) side = [1, 0, 0];
      const ang = (0.5 + R() * 0.5) * (c % 2 ? 1 : -1);
      const cd = norm(add(rotAxis(ct, [0, 1, 0], ang), [0, 0.35 + R() * 0.25, (R() - 0.5) * 0.5]));
      const rr = Math.max(0.05, radii[nB + i] * 0.62);
      fork(limbPts[i], cd, L * (0.5 + R() * 0.16), rr, 1, b, gLimb + pathLen(limbPts.slice(0, i + 1)), 3, false);
    }
  });

  // ── leaves: soft clouds at the twig ends — flattened, denser on top, a few gaps ──
  terminals.forEach((t, ti) => {
    if (tips.some((tp) => len(sub(tp.pos, t.pos)) < 0.42)) return;     // keep the orbs clear
    const n = 26 + Math.floor(R() * 14);
    const c = add(t.pos, [0, 0.12, 0]);
    const rad = 0.42 + R() * 0.2;
    clouds.push({ pos: add(c, [0, rad * 0.08, 0]), rad, g: t.g, branch: t.branch });
    for (let k = 0; k < n; k++) {
      // points in a flattened ellipsoid, biased upward
      const u = R() * 2 - 1, th = R() * Math.PI * 2, rr = Math.cbrt(R());
      const s = Math.sqrt(1 - u * u);
      const q = [s * Math.cos(th) * rr * rad, (u * 0.5 + 0.12) * rr * rad, s * Math.sin(th) * rr * rad];
      const pos = add(c, q);
      leaves.push({ pos, g: t.g + R() * 0.03, branch: t.branch, size: 0.05 + R() * 0.04, shade: Math.max(-1, Math.min(1, q[1] / (rad * 0.5))) * 0.8 + (rr - 0.5) * 0.4, seed: (ti * 31 + k * 7) % 97 / 97 });
    }
  });

  // normalise growth to 0..1 by the longest path
  const maxG = Math.max(...tubes.map((t) => t.g0 + t.len), ...tips.map((t) => t.gAbs));
  tubes.forEach((t) => { t.g0 /= maxG; t.g1 = t.g0 + t.len / maxG; });
  tips.forEach((t) => { t.g = Math.min(1, t.gAbs / maxG); });
  leaves.forEach((l) => { l.g = Math.min(1, l.g / maxG); });
  clouds.forEach((c) => { c.g = Math.min(1, c.g / maxG); });

  // ── tube mesh: glass first (strands, roots, section limbs, thick limbs), then metal ──
  const verts = [], index = [];
  const build = (tb) => {
    const sides = Math.max(4, Math.round((tb.sides || 6) * lod));
    const n = tb.pts.length;
    const b0 = verts.length / 10;
    let prevN = null;
    for (let i = 0; i < n; i++) {
      const p = tb.pts[i];
      const T = norm(sub(tb.pts[Math.min(n - 1, i + 1)], tb.pts[Math.max(0, i - 1)]));
      let N = prevN ? norm(sub(prevN, mulS(T, dot(prevN, T)))) : norm(cross(T, Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      prevN = N;
      const B = cross(T, N);
      const u = i / (n - 1);
      const r = tb.radii ? tb.radii[i] : tb.r0 + (tb.r1 - tb.r0) * Math.pow(u, 0.75) + (tb.flare || 0) * Math.exp(-u * 10);
      const g = tb.g0 + (tb.g1 - tb.g0) * u;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const nn = add(mulS(N, Math.cos(a)), mulS(B, Math.sin(a)));
        const q = add(p, mulS(nn, r));
        verts.push(q[0], q[1], q[2], nn[0], nn[1], nn[2], g, tb.branch, r, tb.kind);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
      const a = b0 + i * sides + s, b2 = b0 + i * sides + ((s + 1) % sides), c = a + sides, d = b2 + sides;
      index.push(a, c, b2, b2, c, d);
    }
  };
  const glass = tubes.filter((t) => t.kind !== 1);
  // metal: thicker twigs first; phones stop before the depth-3+ twigs (the leaf clouds cover them there)
  const metal = tubes.filter((t) => t.kind === 1 && !((t.depth ?? 0) >= 3)), fine = tubes.filter((t) => t.kind === 1 && (t.depth ?? 0) >= 3);
  glass.forEach(build); const glassEnd = index.length;
  metal.forEach(build); const coarseEnd = index.length;
  fine.forEach(build);
  const mesh = { verts: new Float32Array(verts), index: new Uint32Array(index),
    glass: [0, glassEnd], metal: [glassEnd, index.length - glassEnd], metalCoarse: [glassEnd, coarseEnd - glassEnd] };

  // ── rock: the island (flat-shaded rings), boulders on the shore, two far shards ──
  const rock = [];
  const face = (a, b, c, kind) => {
    const n = norm(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) rock.push(p[0], p[1], p[2], n[0], n[1], n[2], kind);
  };
  const RINGS = 7, SEG = 34;
  const ring = [];
  for (let i = 0; i <= RINGS; i++) {
    const row = [];
    const rr = ISLAND_R * Math.pow(i / RINGS, 0.85) * (i === RINGS ? 1.02 : 1);
    for (let s = 0; s < SEG; s++) {
      const a = (s / SEG) * Math.PI * 2 + (i % 2) * (Math.PI / SEG) + (R() - 0.5) * 0.08;
      const jr = rr * (1 + (R() - 0.5) * 0.12 * (i / RINGS));
      const x = Math.cos(a) * jr, z = Math.sin(a) * jr * 0.9;
      const y = i === RINGS ? -0.16 : islandH(x, z) + (R() - 0.5) * 0.05;
      row.push([x, y, z]);
    }
    ring.push(row);
  }
  for (let i = 0; i < RINGS; i++) for (let s = 0; s < SEG; s++) {
    const a = ring[i][s], b = ring[i][(s + 1) % SEG], c = ring[i + 1][s], d = ring[i + 1][(s + 1) % SEG];
    if (i === 0) { face([0, islandH(0, 0) + 0.02, 0], b, a, 0); }
    face(a, b, d, 0); face(a, d, c, 0);
  }
  // an irregular icosahedron
  const icoV = (() => { const t = (1 + Math.sqrt(5)) / 2;
    return [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm); })();
  const icoF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const boulder = (c, s, squash, kind) => {
    const vs = icoV.map((v) => [c[0] + v[0] * s * (0.8 + R() * 0.45), c[1] + v[1] * s * squash * (0.75 + R() * 0.4), c[2] + v[2] * s * (0.8 + R() * 0.45)]);
    icoF.forEach(([a, b, d]) => face(vs[a], vs[d], vs[b], kind));
  };
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + R() * 0.5, rr = ISLAND_R * (0.92 + R() * 0.3);
    boulder([Math.cos(a) * rr, 0.0, Math.sin(a) * rr * 0.9], 0.18 + R() * 0.22, 0.85, 1);
  }
  boulder([-1.4, 0.22, 1.25], 0.3, 0.6, 1); boulder([1.55, 0.2, 1.1], 0.26, 0.55, 1);
  boulder([-6.2, 4.6, -3.5], 0.22, 0.8, 2); boulder([6.4, 2.2, -3.0], 0.16, 0.9, 2);
  const silhouette = ring[RINGS - 1].map((p) => [p[0], Math.max(0, p[1]), p[2]]);

  GEO[lod] = { tubes, tips, leaves, clouds, mesh, rock: new Float32Array(rock), silhouette, base };
  return GEO[lod];
}

/* ── Shaders ──────────────────────────────────────────────────────────────────────── */

const HEAD = `#version 300 es
precision highp float;
uniform mat4 u_viewProj; uniform mat4 u_model; uniform vec3 u_camPos; uniform float u_time;
`;
const PAL = `
uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3; uniform vec3 u_steel; uniform vec3 u_bg; uniform float u_isLight;
uniform vec3 u_light;
vec3 film(float t){ t = clamp(t, 0.0, 1.0); return mix(mix(u_c1, u_c2, smoothstep(0.0, 0.55, t)), u_c3, smoothstep(0.5, 1.0, t)); }
// a procedural environment: dark water below, a steel sky, a soft key light that follows the pointer,
// a cool rim from behind and a faint horizon band
vec3 env(vec3 r){
  float up = r.y * 0.5 + 0.5;
  vec3 floorC = u_isLight > 0.5 ? u_steel * 0.55 : u_bg * 0.7;
  vec3 skyC = u_isLight > 0.5 ? vec3(0.96) : u_steel * 0.34;
  vec3 c = mix(floorC, skyC, smoothstep(0.3, 0.9, up));
  float key = exp(-pow((dot(r, normalize(u_light)) - 0.94) * 8.0, 2.0));
  float rim = exp(-pow((dot(r, normalize(vec3(0.3, 0.25, -1.0))) - 0.9) * 6.0, 2.0)) * 0.35;
  float hz = exp(-pow((r.y - 0.06) * 9.0, 2.0)) * 0.22;
  return c + (vec3(key * 0.75) + u_c1 * (rim + hz)) * (u_isLight > 0.5 ? 0.35 : 1.0);
}
`;

// mirror: reflect in the water plane (y = 0) with a slow ripple
const MIRROR = `
vec3 mirrorP(vec3 p, float on){
  if (on < 0.5) return p;
  float d = max(p.y, 0.0);
  p.x += sin(p.y * 7.0 + u_time * 1.1) * 0.03 * d + sin(p.z * 5.0 + u_time * 0.7) * 0.012 * d;
  p.y = -p.y;
  return p;
}`;

const TUBE_VS = HEAD + MIRROR + `
in vec3 a_pos; in vec3 a_n; in vec4 a_meta;
uniform float u_mirror; uniform float u_sway;
out vec3 v_w; out vec3 v_n; out vec4 v_meta; out float v_y;
void main(){
  vec3 p = a_pos;
  float h = smoothstep(2.2, 5.5, p.y);
  float s = sin(u_time * 0.5 + a_meta.y * 1.9 + p.y * 0.6) * 0.035 * h * u_sway;
  p.x += s; p.z += s * 0.5;
  v_y = p.y;
  vec3 n = a_n;
  if (u_mirror > 0.5) n.y = -n.y;
  p = mirrorP(p, u_mirror);
  vec4 w = u_model * vec4(p, 1.0);
  v_w = w.xyz; v_n = mat3(u_model) * n; v_meta = a_meta;
  gl_Position = u_viewProj * w;
}`;

const TUBE_FS = HEAD + PAL + `
uniform float u_grow; uniform float u_mirror; uniform float u_alpha; uniform float u_kind;
uniform float u_hl; uniform float u_hlK; uniform float u_hlT; uniform float u_pulses; uniform float u_cheap;
in vec3 v_w; in vec3 v_n; in vec4 v_meta; in float v_y;
out vec4 o;
void main(){
  float g = v_meta.x, br = v_meta.y;
  if (g > u_grow) discard;
  vec3 N = normalize(v_n), V = normalize(u_camPos - v_w);
  float ndv = dot(N, V);
  if (ndv < 0.0) { N = -N; ndv = -ndv; }
  vec3 R = reflect(-V, N), L = normalize(u_light);
  float fres = pow(1.0 - ndv, 2.6);
  float spec = pow(max(dot(R, L), 0.0), u_kind > 0.5 ? 30.0 : 70.0);
  vec3 col; float a;
  if (u_kind < 0.5) {
    // glass: a dark body that shows the bent environment, an iridescent rim, a sharp highlight
    float main = step(1.5, v_meta.w);
    float thick = smoothstep(0.03, 0.18, v_meta.z);
    vec3 tf = film(fres * 1.2 + v_w.y * 0.05);
    vec3 body = u_isLight > 0.5 ? mix(u_steel, vec3(1.0), 0.25) : vec3(0.5, 0.68, 0.92) * 0.06;
    vec3 T = refract(-V, N, 0.67);
    vec3 refr = u_cheap > 0.5 ? (u_isLight > 0.5 ? u_steel * 0.12 : u_steel * 0.06) * (1.0 - fres) : env(T) * (u_isLight > 0.5 ? 0.16 : 0.24) * (1.0 - fres);   // phones: no second environment lookup
    float band = pow(max(0.0, 1.0 - abs(ndv - 0.42) * 2.4), 7.0) * thick;     // the inner caustic line
    float diff = max(dot(N, L), 0.0);
    vec3 envR = u_cheap > 0.5 ? mix(u_bg, u_steel * 0.4, R.y * 0.5 + 0.5) + vec3(spec) * 0.3 : env(R);
    col = body + refr * (0.6 + thick) + envR * 0.2 + tf * fres * (u_isLight > 0.5 ? 0.9 : 1.15)
        + vec3(spec) * 0.9 + u_c1 * band * 0.28 + u_c3 * diff * thick * 0.035;
    a = (u_isLight > 0.5 ? 0.22 : 0.16) + 0.14 * thick + (u_isLight > 0.5 ? 0.72 : 0.62) * fres + spec * 0.75 + band * 0.12;
    col += mix(u_c1, u_c2, 0.3) * main * (0.1 + 0.07 * (1.0 - ndv)); a += main * 0.06;
  } else {
    // metal twigs: polished silver, the same environment in the reflection
    vec3 tint = u_isLight > 0.5 ? vec3(0.36, 0.44, 0.56) : vec3(0.8, 0.86, 0.95);
    float diff = max(dot(N, L), 0.0) * 0.5 + 0.5;
    col = tint * env(R) * (0.6 + 0.45 * diff) + vec3(spec) * 0.8 + u_c3 * fres * 0.25;
    if (u_isLight > 0.5) col = mix(col, u_steel * 0.8, 0.45);
    a = u_isLight > 0.5 ? 0.88 : 0.82;
  }
  // light travelling up the limbs: a slow ambient pulse, and the hovered section's run from the roots
  float on = step(abs(br - u_hl), 0.1) + step(4.5, br) * step(v_w.y, 3.3);
  float hp = u_hlK * min(on, 1.0) * (exp(-pow((g - u_hlT) * 10.0, 2.0)) * 1.5 + smoothstep(u_hlT, u_hlT - 0.35, g) * 0.25);
  float glow = u_hlK * step(abs(br - u_hl), 0.1) * (0.32 + 0.35 * step(1.5, v_meta.w));   // the whole limb lights up, trunk to bud
  float p1 = fract(u_time * 0.05 + br * 0.173) * 1.3 - 0.15;
  float pulse = u_pulses * exp(-pow((g - p1) * 26.0, 2.0)) * 0.38;
  float front = exp(-pow((u_grow - g) * 36.0, 2.0)) * step(u_grow, 1.02);
  vec3 em = u_c1 * (pulse + hp + glow + front * 0.9);
  col += em; a += (pulse + hp) * 0.35 + glow * 0.25 + front * 0.4;
  if (u_mirror > 0.5) a *= 0.24 * exp(-v_y * 0.42);
  a = clamp(a * u_alpha, 0.0, 1.0);
  o = vec4(col * a, a);
}`;

const LEAF_VS = HEAD + MIRROR + `
in vec3 a_pos; in vec4 a_d; // g, branch, size, shade
uniform float u_px; uniform float u_grow; uniform float u_mirror; uniform float u_sway;
out float v_on; out float v_shade; out float v_seed; out float v_y; out float v_br;
void main(){
  vec3 p = a_pos;
  float h = smoothstep(2.2, 5.5, p.y);
  float s = sin(u_time * 0.5 + a_d.y * 1.9 + p.y * 0.6) * 0.035 * h * u_sway;
  float flutter = sin(u_time * 1.7 + p.x * 9.0 + p.z * 7.0) * 0.008 * u_sway;
  p.x += s + flutter; p.z += s * 0.5;
  v_y = p.y;
  p = mirrorP(p, u_mirror);
  gl_Position = u_viewProj * u_model * vec4(p, 1.0);
  v_on = smoothstep(a_d.x - 0.03, a_d.x + 0.06, u_grow);
  v_shade = a_d.w; v_br = a_d.y;
  v_seed = fract(a_pos.x * 13.17 + a_pos.y * 7.71 + a_pos.z * 3.33);
  gl_PointSize = a_d.z * u_px / gl_Position.w * v_on;
}`;
const LEAF_FS = HEAD + PAL + `
uniform float u_mirror; uniform float u_twinkle; uniform float u_hl; uniform float u_hlK;
in float v_on; in float v_shade; in float v_seed; in float v_y; in float v_br;
out vec4 o;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  vec2 q = rot(v_seed * 6.2831) * p;
  float d = length(vec2(q.x * 2.2, q.y)) - 0.86;            // a small glass blade
  float body = 1.0 - smoothstep(-0.08, 0.03, d);
  if (body < 0.01) discard;
  float edge = (1.0 - smoothstep(0.0, 0.12, abs(d + 0.06))) * body;
  float rib = (1.0 - smoothstep(0.0, 0.07, abs(q.x))) * body * 0.4;
  float lit = 0.5 + 0.5 * v_shade;                             // the top of each cloud catches the light
  float spark = pow(max(0.0, sin(u_time * (0.4 + v_seed) + v_seed * 53.0)), 60.0) * u_twinkle * step(0.55, v_shade);
  vec3 c = film(v_seed * 0.8 + q.y * 0.2);
  vec3 silver = mix(u_steel * 0.55, vec3(0.86, 0.91, 1.0), lit);
  vec3 col = mix(silver, c, 0.28) * (0.3 + 0.5 * lit) + c * edge * 0.18 + vec3(rib * 0.06 + spark * 0.7);
  float a = body * (0.1 + 0.2 * lit) + edge * 0.1 + spark * body * 0.35;
  float hot = u_hlK * step(abs(v_br - u_hl), 0.1);
  col += u_c1 * hot * 0.25; a += hot * body * 0.06;
  if (u_isLight > 0.5) {
    vec3 ink = mix(u_steel * 0.75, mix(c, u_steel, 0.35), lit);
    col = ink; a = body * (0.32 + 0.18 * lit) + edge * 0.12;
  }
  a *= v_on;
  if (u_mirror > 0.5) a *= 0.12 * exp(-v_y * 0.35);
  o = vec4(col * a, clamp(a, 0.0, 1.0));
}`;

const ROCK_VS = HEAD + MIRROR + `
in vec3 a_pos; in vec3 a_n; in float a_k;
uniform float u_mirror;
out vec3 v_w; out vec3 v_n; out float v_y; out float v_k;
void main(){
  vec3 p = a_pos;
  if (a_k > 1.5) p.y += sin(u_time * 0.45 + p.x) * 0.12;       // the far shards drift
  v_y = p.y; v_k = a_k;
  vec3 n = a_n; if (u_mirror > 0.5) n.y = -n.y;
  p = mirrorP(p, u_mirror);
  vec4 w = u_model * vec4(p, 1.0);
  v_w = w.xyz; v_n = mat3(u_model) * n;
  gl_Position = u_viewProj * w;
}`;
const ROCK_FS = HEAD + PAL + `
uniform float u_mirror; uniform float u_grow;
in vec3 v_w; in vec3 v_n; in float v_y; in float v_k;
out vec4 o;
void main(){
  vec3 N = normalize(v_n), V = normalize(u_camPos - v_w), L = normalize(u_light);
  float ndv = max(dot(N, V), 0.0);
  float diff = max(dot(N, L), 0.0);
  vec3 stone = u_isLight > 0.5 ? u_steel * 0.6 : vec3(0.06, 0.07, 0.095);
  vec3 col = stone * (0.35 + 1.4 * diff) * (v_k > 0.5 && v_k < 1.5 ? 0.7 : 1.0);
  float glint = pow(max(dot(reflect(-V, N), L), 0.0), 36.0);
  col += vec3(0.75, 0.82, 0.95) * glint * (u_isLight > 0.5 ? 0.15 : 0.28);   // facets catch the key light
  col += u_c1 * pow(1.0 - ndv, 3.0) * (u_isLight > 0.5 ? 0.08 : 0.18);       // cool rim
  float wet = 1.0 - smoothstep(0.0, 0.14, abs(v_y));
  col += u_c1 * wet * 0.1;                                                   // the waterline
  col += u_c1 * exp(-length(v_w.xz) * 1.6) * 0.06 * u_grow;                  // light spilling from the trunk
  float a = 1.0;
  if (v_k > 1.5) a = 0.55;
  if (u_mirror > 0.5) a = 0.3 * exp(-v_y * 1.4);
  o = vec4(col * a, a);
}`;

const WATER_VS = HEAD + `
in vec2 a_xz; out vec2 v_xz; out vec3 v_w;
void main(){ v_xz = a_xz; vec4 w = u_model * vec4(a_xz.x, 0.0, a_xz.y, 1.0); v_w = w.xyz; gl_Position = u_viewProj * w; }`;
const WATER_FS = HEAD + PAL + `
uniform float u_grow; uniform vec4 u_shafts;
in vec2 v_xz; in vec3 v_w; out vec4 o;
void main(){
  float d = length(v_xz * vec2(1.0, 1.4)) / 11.0;
  if (d > 1.0) discard;
  vec3 V = normalize(u_camPos - v_w);
  float fres = pow(1.0 - abs(V.y), 4.0);
  vec3 deep = u_isLight > 0.5 ? mix(u_bg, u_steel, 0.14) : u_bg * 1.1 + u_steel * 0.02;
  vec3 mist = u_isLight > 0.5 ? mix(u_bg, vec3(1.0), 0.4) : u_steel * 0.12;
  vec3 col = mix(deep, mist, fres * 0.8);
  // slow ripples catch the key light as broken streaks
  float rip = sin(v_xz.y * 9.0 + sin(v_xz.x * 2.0 + u_time * 0.4) * 2.0 + u_time * 0.8) * 0.5 + 0.5;
  float streak = 0.0;
  for (int i = 0; i < 4; i++) streak += exp(-pow((v_xz.x - u_shafts[i]) * 5.0, 2.0)) * smoothstep(-6.0, 3.0, v_xz.y);
  col += u_c1 * streak * pow(rip, 6.0) * 0.08;
  col += u_c1 * exp(-d * d * 60.0) * 0.07 * u_grow;            // the tree's glow on the water
  float a = (u_isLight > 0.5 ? 0.85 : 0.92) * (1.0 - smoothstep(0.45, 1.0, d));
  o = vec4(col * a, a);
}`;

// billboards: vertical light shafts and the horizon mist band (model-space quads)
const QUAD_VS = HEAD + `
in vec3 a_pos; in vec3 a_uv; out vec3 v_uv;
void main(){ v_uv = a_uv; gl_Position = u_viewProj * u_model * vec4(a_pos, 1.0); }`;
const QUAD_FS = HEAD + PAL + `
in vec3 v_uv; out vec4 o;
void main(){
  float a;
  if (v_uv.z < 0.5) {   // shaft: soft across, fading up and down, a slow shimmer
    a = exp(-pow((v_uv.x - 0.5) * 4.0, 2.0)) * smoothstep(0.0, 0.25, v_uv.y) * (1.0 - smoothstep(0.55, 1.0, v_uv.y));
    a *= 0.05 + 0.02 * sin(u_time * 0.3 + v_uv.z * 9.0 + v_uv.x);
  } else {              // mist: a thin band above the water
    a = exp(-pow((v_uv.y - 0.3) * 5.0, 2.0)) * (1.0 - pow(abs(v_uv.x - 0.5) * 2.0, 3.0)) * 0.09;
  }
  if (u_isLight > 0.5) a *= 0.8;
  vec3 c = u_isLight > 0.5 ? mix(u_c1, vec3(1.0), 0.5) : mix(u_c1, u_c3, 0.4);
  o = vec4(c * a, a);
}`;

const LINE_VS = HEAD + `
in vec3 a_pos; out float v_front;
void main(){
  vec4 w = u_model * vec4(a_pos, 1.0);
  v_front = dot(normalize(w.xyz - vec3(0.0, w.y, 0.0)), normalize(vec3(u_camPos.x, 0.0, u_camPos.z)));
  gl_Position = u_viewProj * w;
}`;
const LINE_FS = HEAD + PAL + `
uniform float u_grow; in float v_front; out vec4 o;
void main(){
  float a = (0.03 + 0.06 * smoothstep(-0.2, 0.8, v_front)) * smoothstep(0.7, 1.1, u_grow);
  vec3 c = mix(u_c1, u_c3, 0.5);
  o = vec4(c * a, a);
}`;

const GLOW_VS = HEAD + `
in vec3 a_pos; in vec4 a_info; // kind (0 node, 1 mote), g, branch, size
uniform float u_px; uniform float u_grow; uniform float u_hl; uniform float u_hlK;
out float v_on; out float v_hl; out float v_kind; out float v_br; out float v_seed;
void main(){
  vec3 p = a_pos;
  v_kind = a_info.x; v_br = a_info.z; v_seed = fract(p.x * 7.3 + p.z * 3.1);
  if (v_kind > 1.5) {   // leaf clouds: a soft volume behind each cluster of leaves
    float h = smoothstep(2.2, 5.5, p.y);
    float s = sin(u_time * 0.5 + a_info.z * 1.9 + p.y * 0.6) * 0.035 * h;
    p.x += s; p.z += s * 0.5;
    v_on = smoothstep(a_info.y - 0.03, a_info.y + 0.08, u_grow);
  } else if (v_kind > 0.5) {   // motes rise slowly through the crown
    float t = u_time * (0.04 + v_seed * 0.05);
    p.y = 0.4 + mod(p.y + t, 6.2);
    p.x += sin(t * 3.0 + p.z) * 0.15; p.z += cos(t * 2.0 + p.x) * 0.15;
    v_on = smoothstep(0.4, 1.2, p.y) * (1.0 - smoothstep(5.2, 6.6, p.y));
  } else {
    float h = smoothstep(2.2, 5.5, p.y);
    float s = sin(u_time * 0.5 + a_info.z * 1.9 + p.y * 0.6) * 0.035 * h;
    p.x += s; p.z += s * 0.5;
    v_on = smoothstep(a_info.y - 0.02, a_info.y + 0.04, u_grow);
  }
  v_hl = u_hlK * step(abs(a_info.z - u_hl), 0.1) * step(v_kind, 0.5);
  gl_Position = u_viewProj * u_model * vec4(p, 1.0);
  gl_PointSize = a_info.w * u_px * (1.0 + 0.5 * v_hl) / gl_Position.w * max(v_on, 0.001);
}`;
const GLOW_FS = HEAD + PAL + `
uniform vec3 u_nodeCol[5];
in float v_on; in float v_hl; in float v_kind; in float v_br; in float v_seed;
out vec4 o;
void main(){
  float r = length(gl_PointCoord * 2.0 - 1.0);
  if (v_kind > 1.5) {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float m = exp(-dot(q * vec2(1.0, 1.35), q * vec2(1.0, 1.35)) * 2.2);
    float top = smoothstep(0.6, -0.8, q.y);                       // lit from above
    vec3 cc = u_isLight > 0.5 ? mix(u_steel * 0.8, u_steel, top) : mix(u_steel * 0.35, mix(u_c3, u_c1, 0.35) * 0.9, top);
    float a = m * (0.06 + 0.07 * top) * v_on;
    if (u_isLight > 0.5) a *= 0.9;
    o = vec4(cc * a, a); return;
  }
  if (v_kind > 0.5) {
    float a = (1.0 - smoothstep(0.0, 1.0, r)) * 0.5 * v_on * (0.6 + 0.4 * sin(u_time * (0.8 + v_seed) + v_seed * 20.0));
    if (u_isLight > 0.5) a *= 0.5;
    o = vec4(mix(u_c1, vec3(1.0), 0.3) * a, a); return;
  }
  vec3 c = u_nodeCol[int(v_br + 0.5)];
  // the soft light around each orb (the orb itself is a crisp HTML element over the canvas)
  float halo = exp(-r * r * 6.0) * (0.22 + 0.45 * v_hl);       // light inside the bud, brighter when its limb is lit
  float ring = 0.0;
  float a = clamp(halo + ring, 0.0, 1.0) * v_on;
  if (u_isLight > 0.5) a *= 0.7;
  o = vec4(c * a, a);
}`;

/* ── Live renderer ────────────────────────────────────────────────────────────────── */

const FALLBACK = { '--film-1': '#8FD8F2', '--film-2': '#A99CF0', '--film-3': '#D7E3F0', '--c-holo': '#B4C6DC', '--c-bg': '#07090D', '--c-blue': '#7C9CFF', '--c-accent': '#8FD8F2', '--c-silver': '#C9D1DC' };
const SHAFT_X = [-3.6, -1.7, 2.7, 4.1];

export function mountHologram(root) {
  const canvas = root.querySelector('.holo__canvas');
  const stage = root.querySelector('.holo__stage');
  const links = [...root.querySelectorAll('.tree__link')];
  const hint = root.querySelector('.holo__hint');
  if (!canvas || !stage) return;
  const reduceQ = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => reduceQ.matches;
  const touch = matchMedia('(hover: none)').matches;
  if (hint) hint.textContent = (reduce() ? hint.dataset.hintReduced : touch ? hint.dataset.hintTouch : hint.dataset.hint) || hint.textContent;
  if (navigator.connection?.saveData) return;

  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, depth: true });
  if (!gl) return;
  const user = { evictable: false, near: true, lastSeen: 0, release() {} };
  if (!claimContext(user)) return;

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; }
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  };
  const P = { tube: compile(TUBE_VS, TUBE_FS), leaf: compile(LEAF_VS, LEAF_FS), rock: compile(ROCK_VS, ROCK_FS), water: compile(WATER_VS, WATER_FS),
    quad: compile(QUAD_VS, QUAD_FS), line: compile(LINE_VS, LINE_FS), glow: compile(GLOW_VS, GLOW_FS) };
  if (Object.values(P).some((x) => !x)) { releaseContext(user); return; }

  const coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 720;
  const G = geometry(coarse ? 0.55 : 1);
  const vao = (fn) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fn(); gl.bindVertexArray(null); return v; };
  const buf = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
  const attr = (prog, name, size, stride, off) => {
    const loc = gl.getAttribLocation(prog.p, name); if (loc < 0) return;
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4);
  };
  const tubeVao = vao(() => {
    buf(G.mesh.verts); attr(P.tube, 'a_pos', 3, 10, 0); attr(P.tube, 'a_n', 3, 10, 3); attr(P.tube, 'a_meta', 4, 10, 6);
    buf(G.mesh.index, gl.ELEMENT_ARRAY_BUFFER);
  });
  // leaves: phones get a lighter canopy (about a third)
  const lv = [];
  G.leaves.forEach((l, i) => { if (coarse && i % 4) return; lv.push(...l.pos, l.g, l.branch, l.size * (coarse ? 1.45 : 1), l.shade); });
  const leafVao = vao(() => { buf(new Float32Array(lv)); attr(P.leaf, 'a_pos', 3, 7, 0); attr(P.leaf, 'a_d', 4, 7, 3); });
  const leafCount = lv.length / 7;
  const rockVao = vao(() => { buf(G.rock); attr(P.rock, 'a_pos', 3, 7, 0); attr(P.rock, 'a_n', 3, 7, 3); attr(P.rock, 'a_k', 1, 7, 6); });
  const rockCount = G.rock.length / 7;
  const waterVao = vao(() => { const s = 11; buf(new Float32Array([-s, -s, s, -s, s, s, -s, -s, s, s, -s, s])); attr(P.water, 'a_xz', 2, 2, 0); });
  // shafts + mist
  const q = [];
  const quad = (x0, x1, y0, y1, z, kind) => { const v = [[x0, y0, 0, 0], [x1, y0, 1, 0], [x1, y1, 1, 1], [x0, y0, 0, 0], [x1, y1, 1, 1], [x0, y1, 0, 1]];
    v.forEach(([x, y, u, w]) => q.push(x, y, z, u, w, kind)); };
  SHAFT_X.forEach((x, i) => quad(x - 0.35 - i * 0.05, x + 0.35 + i * 0.05, -0.2, 10, -2.2 - (i % 2) * 1.2, 0.1 + i * 0.1));
  quad(-12, 12, -0.4, 2.2, -4.5, 1);
  const quadVao = vao(() => { buf(new Float32Array(q)); attr(P.quad, 'a_pos', 3, 6, 0); attr(P.quad, 'a_uv', 3, 6, 3); });
  // the orbit ring: an ellipse around the crown, tilted a little
  const ring = []; for (let i = 0; i <= 180; i++) { const a = (i / 180) * Math.PI * 2; const x = Math.cos(a) * 4.0, z = Math.sin(a) * 3.1; ring.push(x, 3.0 + z * 0.16 + x * 0.05, z); }
  const ringVao = vao(() => { buf(new Float32Array(ring)); attr(P.line, 'a_pos', 3, 3, 0); });
  // node halos + motes
  const gv = [];
  G.tips.forEach((t) => gv.push(...t.pos, 0, t.g, t.branch, 0.8));
  const Rr = rng(7);
  for (let i = 0; i < (coarse ? 14 : 30); i++) { const a = Rr() * Math.PI * 2, r = 0.6 + Rr() * 3.4; gv.push(Math.cos(a) * r, Rr() * 6, Math.sin(a) * r * 0.8, 1, 0, 5, 0.035 + Rr() * 0.03); }
  const glowVao = vao(() => { buf(new Float32Array(gv)); attr(P.glow, 'a_pos', 3, 7, 0); attr(P.glow, 'a_info', 4, 7, 3); });
  const glowCount = gv.length / 7;
  // phones: every third cloud, a little smaller (big soft sprites are the costliest overdraw)
  const cv = []; G.clouds.forEach((c, i) => { if (coarse && i % 3) return; cv.push(...c.pos, 2, c.g, c.branch, c.rad * (coarse ? 3.2 : 2.6)); });
  const cloudVao = vao(() => { buf(new Float32Array(cv)); attr(P.glow, 'a_pos', 3, 7, 0); attr(P.glow, 'a_info', 4, 7, 3); });
  const cloudCount = cv.length / 7;

  // colours from CSS
  let C = {};
  const readColors = () => {
    const cs = getComputedStyle(root);
    const c = (n) => parseColor(cs.getPropertyValue(n), FALLBACK[n]);
    const light = document.documentElement.dataset.theme === 'light';
    C = { c1: c('--film-1'), c2: c('--film-2'), c3: c('--film-3'), steel: c('--c-holo'), bg: c('--c-bg'), light: light ? 1 : 0,
      nodes: [c('--film-1'), c('--c-silver'), c('--film-2'), c('--c-blue'), c('--c-accent')].flat() };
  };
  readColors();
  document.addEventListener('themechange', () => { readColors(); kick(); });

  // state
  const orbit = createOrbit(stage, { yawLimit: 35, pitchLimit: 6, classTarget: root, onInput: () => kick(), reduce });
  const st = { grow: reduce() ? 1.2 : 0, t0: performance.now(), hl: -1, hlK: 0, hlTarget: 0, hlStart: 0, light: [-0.55, 0.75, 0.45], lightT: [-0.55, 0.75, 0.45], scroll: 0 };
  let W = 0, H = 0, dpr = 1, visible = true, raf = 0, last = 0, lastDraw = 0, live = false;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, coarse ? 1 : 1.5);
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    kick();
  };
  new ResizeObserver(resize).observe(canvas);

  // hover / focus on the section links
  const setHl = (i) => {
    if (i === st.hl && st.hlTarget) return;
    if (i < 0) { st.hlTarget = 0; root.classList.remove('is-pointing'); }
    else { st.hl = i; st.hlTarget = 1; st.hlStart = performance.now(); root.classList.add('is-pointing'); }
    links.forEach((l, k) => l.classList.toggle('is-hot', k === i));
    kick();
  };
  links.forEach((l, i) => {
    l.addEventListener('pointerenter', () => setHl(i));
    l.addEventListener('pointerleave', () => setHl(-1));
    l.addEventListener('focus', () => setHl(i));
    l.addEventListener('blur', () => setHl(-1));
  });
  let screenTips = [];
  const nearest = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = touch ? 44 : 34;
    screenTips.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  stage.addEventListener('pointermove', (e) => {
    if (orbit.dragging) return;
    const i = nearest(e);
    stage.style.cursor = i >= 0 ? 'pointer' : '';
    if (i >= 0) setHl(i); else if (!links.some((l) => l.matches(':hover'))) setHl(-1);
  });
  stage.addEventListener('pointerleave', () => { stage.style.cursor = ''; setHl(-1); });
  stage.addEventListener('click', (e) => { const i = nearest(e); if (i >= 0 && links[i]) links[i].click(); });

  // pointer-led key light, anywhere over the hero (it stays on the upper left side, moving gently)
  const hero = root.closest('.hero') || root;
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    st.lightT = [-0.55 + nx * 0.5, 0.75 - ny * 0.35, 0.45];
    hero.style.setProperty('--mx', `${(((nx + 1) / 2) * 100).toFixed(1)}%`);
    hero.style.setProperty('--my', `${(((ny + 1) / 2) * 100).toFixed(1)}%`);
    kick();
  }, { passive: true });

  // scroll: the scene leans back and fades as the page moves on
  const onScroll = () => {
    const h = hero.offsetHeight || innerHeight;
    const s = Math.max(0, Math.min(1, scrollY / (h * 0.85)));
    if (Math.abs(s - st.scroll) > 0.001) { st.scroll = s; root.style.setProperty('--tree-s', s.toFixed(3)); hero.style.setProperty('--hero-s', s.toFixed(3)); kick(); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting && e.intersectionRatio > 0.25; user.near = visible; if (visible) kick(); }, { threshold: [0, 0.25, 0.5] }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

  const placeLinks = (mvp) => {
    const cw = W / dpr, ch = H / dpr;
    screenTips = G.tips.slice(0, links.length).map((t) => { const p = project(mvp, t.pos); return [p[0] * cw, p[1] * ch]; });
    if (innerWidth < 720) return; // phones: the links are a list under the scene
    links.forEach((l, i) => {
      const p = screenTips[i]; if (!p) return;
      l.style.transform = `translate3d(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px, 0)`;
      const st2 = project(mvp, G.tips[i].stem);
      let dx = p[0] - st2[0] * cw, dy = p[1] - st2[1] * ch; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      l.style.setProperty('--dx', dx.toFixed(3)); l.style.setProperty('--dy', dy.toFixed(3));
      l.classList.toggle('is-left', dx < -0.2); l.classList.toggle('is-right', dx >= -0.2);
    });
  };

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const animating = !reduce();
    if (st.grow < 1.2) st.grow = animating ? Math.min(1.2, (now - st.t0) / 2100) : 1.2;
    st.hlK += (st.hlTarget - st.hlK) * Math.min(1, dt * 7);
    if (st.hlTarget === 0 && st.hlK < 0.01) st.hlK = 0;
    for (let i = 0; i < 3; i++) st.light[i] += (st.lightT[i] - st.light[i]) * Math.min(1, dt * 3);
    const moving = orbit.step(dt);
    const busy = st.grow < 1.2 || moving || orbit.dragging || Math.abs(st.hlK - st.hlTarget) > 0.01 || st.hlTarget > 0
      || Math.abs(st.light[0] - st.lightT[0]) + Math.abs(st.light[1] - st.lightT[1]) > 0.01;
    // idle: 30 fps on desktop, 20 on phones
    if (!busy && animating && now - lastDraw < (coarse ? 48 : 32)) { raf = requestAnimationFrame(frame); return; }
    lastDraw = now;
    draw(now);
    if (!live) { live = true; root.classList.add('is-live'); }
    if (animating || busy) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  function draw(now) {
    const t = (now - st.t0) / 1000;
    const s = st.scroll;
    const cam = camera({ yaw: POSE.yaw + orbit.yaw + s * 22, pitch: POSE.pitch + orbit.pitch - s * 6, aspect: W / H });
    placeLinks(cam.mvp);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const premul = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    premul();
    const hlT = st.hlTarget ? ((now - st.hlStart) / 1000) * 0.85 : 2;
    const px = H * 0.5 / Math.tan((POSE.fov * Math.PI) / 360);
    const common = (prog) => {
      gl.useProgram(prog.p); const u = prog.u;
      gl.uniformMatrix4fv(u.u_viewProj, false, cam.viewProj); gl.uniformMatrix4fv(u.u_model, false, cam.model);
      if (u.u_camPos) gl.uniform3fv(u.u_camPos, cam.eye);
      if (u.u_time) gl.uniform1f(u.u_time, reduce() ? 0 : t);
      if (u.u_c1) { gl.uniform3fv(u.u_c1, C.c1); gl.uniform3fv(u.u_c2, C.c2); gl.uniform3fv(u.u_c3, C.c3); gl.uniform3fv(u.u_steel, C.steel); gl.uniform3fv(u.u_bg, C.bg); gl.uniform1f(u.u_isLight, C.light); gl.uniform3fv(u.u_light, st.light); }
      if (u.u_grow) gl.uniform1f(u.u_grow, st.grow);
      if (u.u_hl) { gl.uniform1f(u.u_hl, st.hl); gl.uniform1f(u.u_hlK, st.hlK); }
      return u;
    };
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    // 1. light shafts + horizon mist (behind everything)
    let u;
    if (!coarse) { u = common(P.quad); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, q.length / 6); }   // shafts + mist: desktop only
    // 2. water
    u = common(P.water); gl.uniform4fv(u.u_shafts, SHAFT_X);
    gl.bindVertexArray(waterVao); gl.drawArrays(gl.TRIANGLES, 0, 6);
    // 3. reflection (mirrored in the water; desktop gets the tree too, phones only the rock)
    const tubes = (mirror, kinds) => {
      u = common(P.tube);
      gl.uniform1f(u.u_mirror, mirror); gl.uniform1f(u.u_alpha, 1); gl.uniform1f(u.u_cheap, coarse ? 1 : 0);
      gl.uniform1f(u.u_sway, reduce() ? 0 : 1); gl.uniform1f(u.u_pulses, reduce() ? 0 : 1); gl.uniform1f(u.u_hlT, hlT);
      gl.bindVertexArray(tubeVao);
      if (kinds.metal) { const mr = coarse ? G.mesh.metalCoarse : G.mesh.metal; gl.uniform1f(u.u_kind, 1); gl.drawElements(gl.TRIANGLES, mr[1], gl.UNSIGNED_INT, mr[0] * 4); }
      if (kinds.glass) { gl.uniform1f(u.u_kind, 0); gl.drawElements(gl.TRIANGLES, G.mesh.glass[1], gl.UNSIGNED_INT, G.mesh.glass[0] * 4); }
    };
    const leavesDraw = (mirror) => {
      u = common(P.leaf); gl.uniform1f(u.u_px, px); gl.uniform1f(u.u_mirror, mirror);
      gl.uniform1f(u.u_sway, reduce() ? 0 : 1); gl.uniform1f(u.u_twinkle, reduce() ? 0 : 1);
      gl.bindVertexArray(leafVao); gl.drawArrays(gl.POINTS, 0, leafCount);
    };
    const rockDraw = (mirror) => { u = common(P.rock); gl.uniform1f(u.u_mirror, mirror); gl.bindVertexArray(rockVao); gl.drawArrays(gl.TRIANGLES, 0, rockCount); };
    if (!coarse) { rockDraw(1); tubes(1, { glass: true }); leavesDraw(1); }   // the reflection is a desktop luxury
    // 4. the rock (solid, writes depth so the roots dip into it)
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.disable(gl.BLEND); rockDraw(0); gl.enable(gl.BLEND); premul();
    gl.depthMask(false);
    // 5. the tree: metal twigs, glass strands and limbs, then the leaf clouds
    tubes(0, { metal: true, glass: true });
    u = common(P.glow); gl.uniform1f(u.u_px, px); gl.uniform3fv(u.u_nodeCol, C.nodes);
    gl.bindVertexArray(cloudVao); gl.drawArrays(gl.POINTS, 0, cloudCount);
    leavesDraw(0);
    gl.disable(gl.DEPTH_TEST);
    // 6. orbit ring, node halos, motes
    if (!coarse) { u = common(P.line); gl.bindVertexArray(ringVao); gl.drawArrays(gl.LINE_STRIP, 0, ring.length / 3); }
    u = common(P.glow); gl.uniform1f(u.u_px, px); gl.uniform3fv(u.u_nodeCol, C.nodes);
    gl.bindVertexArray(glowVao); gl.drawArrays(gl.POINTS, 0, reduce() ? G.tips.length : glowCount);
    gl.bindVertexArray(null);
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('is-live'); releaseContext(user); visible = false; });
  resize();
  kick();
}
