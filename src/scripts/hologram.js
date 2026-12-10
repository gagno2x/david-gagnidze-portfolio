// Hero centerpiece: a sculptural tree of translucent glass with fine metal branches.
// Five main limbs end in lit nodes — Projects, About, Experience, Skills, Contact — so the tree
// is also the map of this page. Glass: fresnel rim, thin-film iridescence (cyan → violet →
// silver), a procedural studio environment and a soft specular that follows the pointer.
// Metal twigs reflect the same environment. Pulses of light travel up the limbs; hovering a
// section sends one from the roots to its node. The tree grows in once per load, mirrors softly
// in the floor, turns with a drag and leans back as you scroll into the page.
//
// WebGL2, no dependencies. The geometry is deterministic (fixed seed) and importable in Node, so
// the SVG poster drawn at build time (src/components/hologram.js) matches the live view exactly.

import { camera as baseCamera, project, rotateY, createOrbit, claimContext, releaseContext, parseColor } from './holo-engine.js';

export { project, rotateY };

/** Resting camera. Negative yaw turns the tree's front slightly to the right. */
export const POSE = { yaw: -12, pitch: -7, fov: 30, dist: 13.2, targetY: 2.45 };
export const camera = ({ yaw = POSE.yaw, pitch = POSE.pitch, aspect = 1 } = {}) => baseCamera(POSE, { yaw, pitch, aspect });

/** Section order of the five main limbs (= site.heroWindows order). */
export const SECTIONS = ['projects', 'about', 'experience', 'skills', 'contact'];
/** Node shapes: 0 diamond, 1 ring, 2 hexagon, 3 four-point star, 4 signal (dot + rings). */
export const SHAPES = [0, 1, 2, 3, 4];

/* ── Geometry ─────────────────────────────────────────────────────────────────────── */

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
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

// Where each section's node sits (model space). Spread so labels never collide on screen.
const TIPS = [
  { at: 2.05, tip: [1.85, 4.35, 0.35] },    // projects: upper right
  { at: 1.75, tip: [-2.05, 3.95, 0.25] },   // about: upper left
  { at: 1.25, tip: [-2.2, 2.4, 0.75] },    // experience: lower left
  { at: 1.45, tip: [2.3, 2.75, 0.3] },      // skills: lower right
  { at: 2.55, tip: [-0.35, 5.05, -0.35] },  // contact: crown
];

let GEO = null;
/**
 * Build the tree once. Returns
 *  tubes: [{pts, r0, r1, kind (0 glass, 1 metal), branch (0-4 limb, 5 trunk/roots), g0, g1}]
 *  tips:  [{id, pos, g, branch}] (the five section nodes) and twigs: [{pos, g, branch}]
 *  mesh:  {verts Float32Array (pos3 n3 g branch r kind), index Uint16Array, glass:[start,count], metal:[start,count]}
 * g is the growth parameter: path length from the roots, 0..1.
 */
export function geometry() {
  if (GEO) return GEO;
  const R = rng(20261210);
  const tubes = [];
  // the crown: a broad, slightly flattened dome every branch reaches towards, so the tree reads as one
  // clear canopy instead of a scatter of twigs
  const CROWN = { c: [0, 3.9, -0.05], r: [2.35, 1.4, 2.0] };
  const crownPoint = (dir, k = 1) => [CROWN.c[0] + dir[0] * CROWN.r[0] * k, CROWN.c[1] + dir[1] * CROWN.r[1] * k, CROWN.c[2] + dir[2] * CROWN.r[2] * k];
  const outward = (p) => norm([(p[0] - CROWN.c[0]) / CROWN.r[0], (p[1] - CROWN.c[1] + 0.6) / CROWN.r[1], (p[2] - CROWN.c[2]) / CROWN.r[2]]);
  const trunk = { p0: [0, 0, 0], p1: [0.14, 1.0, 0.05], p2: [-0.12, 1.9, -0.02], p3: [0, 2.7, 0] };
  const trunkAt = (h) => bezier(trunk.p0, trunk.p1, trunk.p2, trunk.p3, Math.min(1, h / 2.7));
  const curve = (p0, p1, p2, p3, n) => Array.from({ length: n + 1 }, (_, i) => bezier(p0, p1, p2, p3, i / n));
  const pathLen = (pts) => pts.reduce((s, p, i) => (i ? s + len(sub(p, pts[i - 1])) : 0), 0);
  const tipsAvoid = TIPS.map((t) => t.tip);
  const nearTip = (p, d) => tipsAvoid.some((t) => len(sub(t, p)) < d);

  // trunk: thick glass with a clear taper and a flared foot
  const tPts = curve(trunk.p0, trunk.p1, trunk.p2, trunk.p3, 24);
  const trunkR = (u) => 0.34 + (0.14 - 0.34) * Math.pow(u, 0.8) + 0.24 * Math.exp(-u * 14);
  tubes.push({ pts: tPts, r0: 0.34, r1: 0.14, flare: 0.24, kind: 0, branch: 5, g0: 0, len: pathLen(tPts), sides: 14 });
  // polished metal core inside the glass trunk, seen through it
  tubes.push({ pts: tPts.map((p) => [p[0] + 0.02, p[1], p[2] - 0.02]), r0: 0.05, r1: 0.024, kind: 1, branch: 5, g0: 0, len: pathLen(tPts) });
  // bark: thin glass ridges spiralling up the trunk surface — facets that catch the light
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * Math.PI * 2 + 0.3, twist = 1.1 + R() * 0.4;
    const pts = tPts.map((p, i) => {
      const u = i / (tPts.length - 1), a = a0 + u * twist, rr = trunkR(u) * 0.97;
      return [p[0] + Math.cos(a) * rr, p[1], p[2] + Math.sin(a) * rr];
    }).slice(1, -2);
    tubes.push({ pts, r0: 0.03, r1: 0.012, kind: 0, branch: 5, g0: 0.01, len: pathLen(pts), sides: 5 });
  }

  // roots: a few glass roots from the flare, finer metal roots fanning over the floor
  for (let i = 0; i < 12; i++) {
    const glass = i < 5;
    const a = (i / 12) * Math.PI * 2 + 0.25 + (R() - 0.5) * 0.4, L = glass ? 0.9 + R() * 0.5 : 0.8 + R() * 0.8;
    const d = [Math.cos(a), 0, Math.sin(a)], s2 = [-d[2], 0, d[0]], bend = (R() - 0.5) * 0.7;
    const p0 = [d[0] * 0.16, glass ? 0.32 : 0.2, d[2] * 0.16];
    const p3 = add([d[0] * L * 0.85, -0.02, d[2] * L * 0.85], mulS(s2, bend * L * 0.5));
    const pts = curve(p0, add(p0, [d[0] * 0.22, -0.22, d[2] * 0.22]), add(mulS(p3, 0.55), mulS(s2, bend * 0.6)), p3, glass ? 12 : 9);
    tubes.push({ pts, r0: glass ? 0.12 : 0.05, r1: glass ? 0.012 : 0.004, kind: glass ? 0 : 1, branch: 5, g0: 0.02, len: pathLen(pts), sides: glass ? 8 : 5 });
  }

  const tips = [], twigs = [], leaves = [];
  // leaves: small glass blades in clusters at twig tips, forming the translucent canopy
  const leafCluster = (p, dir, branch, g, n, spread) => {
    for (let k = 0; k < n; k++) {
      const q = add(p, [(R() - 0.5) * spread, (R() - 0.3) * spread * 0.8, (R() - 0.5) * spread]);
      if (nearTip(q, 0.55)) continue;       // keep the section nodes clean
      leaves.push({ pos: add(q, mulS(dir, R() * 0.05)), g: g + R() * 0.02, branch, size: 0.09 + R() * 0.07 });
    }
  };
  const branchOut = (pts, r, branch, g0, depth) => {
    // side twigs curl up and out towards the crown dome
    const count = depth === 0 ? 6 : depth === 1 ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const t = depth === 0 ? 0.22 + k * 0.12 + R() * 0.05 : depth === 1 ? 0.3 + k * 0.22 + R() * 0.08 : 0.55 + k * 0.2 + R() * 0.1;
      const i = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
      const base = pts[i];
      const tan = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
      let side = norm(cross(tan, [0, 1, 0]));
      if (!isFinite(side[0]) || len(side) < 0.1) side = [1, 0, 0];
      const s = (k + depth) % 2 ? 1 : -1;
      let dir = norm(add(add(mulS(side, s * (0.75 + R() * 0.4)), mulS(tan, 0.7)), [0, 0.5 + R() * 0.3, (R() - 0.5) * 0.8]));
      dir = norm(add(mulS(dir, 0.55), mulS(outward(base), 0.45)));
      const L = depth === 0 ? 0.48 + R() * 0.42 : depth === 1 ? 0.26 + R() * 0.18 : 0.14 + R() * 0.1;
      const p3 = add(base, mulS(dir, L));
      const p1 = add(base, mulS(add(tan, dir), L * 0.25));
      const p2 = add(p3, mulS([0, -0.22, 0], L));
      const tw = curve(base, p1, p2, p3, depth === 0 ? 8 : depth === 1 ? 5 : 3);
      const gBase = g0 + pathLen(pts.slice(0, i + 1));
      tubes.push({ pts: tw, r0: r * (depth === 0 ? 0.45 : 0.62), r1: 0.004, kind: 1, branch, g0: gBase, len: pathLen(tw), sides: depth === 0 ? 5 : 4, fine: depth > 0 });
      const gTip = gBase + pathLen(tw);
      twigs.push({ pos: p3, gAbs: gTip, branch, bud: 1, dir });
      if (depth === 0) twigs.push({ pos: tw[Math.round(tw.length * 0.55)], gAbs: gBase + pathLen(tw) * 0.55, branch, bud: 0 });
      leafCluster(p3, dir, branch, gTip, depth === 0 ? 4 : depth === 1 ? 5 : 6, depth === 0 ? 0.34 : 0.28);
      if (depth >= 1) leafCluster(tw[Math.floor(tw.length / 2)], dir, branch, gBase + pathLen(tw) * 0.5, 2, 0.2);
      if (depth === 0 && R() > 0.1) branchOut(tw, r * 0.45, branch, gBase, 1);
      else if (depth === 1 && R() > 0.3) branchOut(tw, r * 0.62, branch, gBase, 2);
    }
  };

  TIPS.forEach((def, b) => {
    const start = trunkAt(def.at);
    const gStart = pathLen(tPts.slice(0, Math.round((def.at / 2.7) * 24) + 1));
    const tip = def.tip;
    const out = norm([tip[0] - start[0], 0, tip[2] - start[2]]);
    const p1 = add(start, add(mulS(out, 0.55), [0, 0.35, 0]));
    const p2 = add(tip, add(mulS(out, -0.35), [0, -0.75, 0]));
    const pts = curve(start, p1, p2, tip, 24);
    // kind 2 = a section limb: glass, drawn with the glass, but carries a faint inner light along its length
    tubes.push({ pts, r0: b === 4 ? 0.15 : 0.14, r1: 0.035, kind: 2, branch: b, g0: gStart, len: pathLen(pts), sides: 10 });
    tubes.push({ pts, r0: 0.024, r1: 0.008, kind: 1, branch: b, g0: gStart, len: pathLen(pts) }); // metal core
    tips.push({ id: SECTIONS[b], pos: tip, gAbs: gStart + pathLen(pts), branch: b });
    branchOut(pts, 0.09, b, gStart, 0);
  });

  // unlabelled limbs all round the trunk fill the dome
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + 0.35 + (R() - 0.5) * 0.3;
    const up = 0.15 + R() * 0.7;
    const dir = norm([Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up)]);
    const tip = crownPoint(dir, 0.78 + R() * 0.12);
    if (nearTip(tip, 0.6)) tip[1] -= 0.45;
    const at = 1.3 + R() * 1.25;
    const start = trunkAt(at);
    const gStart = pathLen(tPts.slice(0, Math.round((at / 2.7) * 24) + 1));
    const out = norm([tip[0] - start[0], 0, tip[2] - start[2]]);
    const pts = curve(start, add(start, add(mulS(out, 0.7), [0, 0.18, 0])), add(tip, add(mulS(out, -0.2), [0, -0.65, 0])), tip, 14);
    const b = [0, 1, 3, 2, 4, 1, 4, 3, 0, 2, 1, 3][k];
    tubes.push({ pts, r0: 0.08, r1: 0.02, kind: 0, branch: b, g0: gStart, len: pathLen(pts), sides: 8 });
    twigs.push({ pos: tip, gAbs: gStart + pathLen(pts), branch: b, bud: 1, dir: out });
    leafCluster(tip, dir, b, gStart + pathLen(pts), 5, 0.36);
    branchOut(pts, 0.065, b, gStart, k % 3 === 2 ? 1 : 0);
  }

  // normalise growth to 0..1 by the longest path
  const maxG = Math.max(...tubes.map((t) => t.g0 + t.len), ...tips.map((t) => t.gAbs));
  tubes.forEach((t) => { t.g0 /= maxG; t.g1 = t.g0 + t.len / maxG; });
  tips.forEach((t) => { t.g = t.gAbs / maxG; });
  twigs.forEach((t) => { t.g = t.gAbs / maxG; });
  leaves.forEach((l) => { l.g = Math.min(1, l.g / maxG); });

  // mesh: glass tubes first (incl. section limbs), then metal (two draw ranges)
  const verts = [], index = [];
  const ranges = { glass: [0, 0], metal: [0, 0] };
  const build = (tb) => {
    const sides = tb.sides || (tb.kind === 1 ? 6 : 9);
    const n = tb.pts.length;
    const base = verts.length / 10;
    let prevN = null;
    for (let i = 0; i < n; i++) {
      const p = tb.pts[i];
      const T = norm(sub(tb.pts[Math.min(n - 1, i + 1)], tb.pts[Math.max(0, i - 1)]));
      // parallel transport for a twist-free frame
      let N = prevN ? norm(sub(prevN, mulS(T, dot(prevN, T)))) : norm(cross(T, Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      prevN = N;
      const B = cross(T, N);
      const u = i / (n - 1);
      const r = tb.r0 + (tb.r1 - tb.r0) * Math.pow(u, 0.8) + (tb.flare || 0) * Math.exp(-u * 14);
      const g = tb.g0 + (tb.g1 - tb.g0) * u;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const nn = add(mulS(N, Math.cos(a)), mulS(B, Math.sin(a)));
        const q = add(p, mulS(nn, r));
        verts.push(q[0], q[1], q[2], nn[0], nn[1], nn[2], g, tb.branch, r, tb.kind);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
      const a = base + i * sides + s, b2 = base + i * sides + ((s + 1) % sides), c = a + sides, d = b2 + sides;
      index.push(a, c, b2, b2, c, d);
    }
  };
  // metal: the main twigs first, the finest twigs last, so phones can draw just the first part
  const glass = tubes.filter((t) => t.kind !== 1), metal = tubes.filter((t) => t.kind === 1 && !t.fine), fine = tubes.filter((t) => t.kind === 1 && t.fine);
  glass.forEach(build); ranges.glass = [0, index.length];
  metal.forEach(build); const coarseEnd = index.length;
  fine.forEach(build); ranges.metal = [ranges.glass[1], index.length - ranges.glass[1]];
  ranges.metalCoarse = [ranges.glass[1], coarseEnd - ranges.glass[1]];

  if (verts.length / 10 > 65535) throw new Error('tree mesh too large for 16-bit indices');
  GEO = { tubes, tips, twigs, leaves, mesh: { verts: new Float32Array(verts), index: new Uint16Array(index), ...ranges } };
  return GEO;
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
// a procedural studio: dark floor, steel sky, one soft-box that follows the pointer
vec3 env(vec3 r){
  float up = r.y * 0.5 + 0.5;
  vec3 floorC = u_isLight > 0.5 ? u_steel * 0.55 : u_bg * 0.6;
  vec3 skyC = u_isLight > 0.5 ? vec3(0.97) : u_steel * 0.42;
  vec3 c = mix(floorC, skyC, smoothstep(0.25, 0.9, up));
  float box = exp(-pow((dot(r, normalize(u_light)) - 0.93) * 9.0, 2.0));
  float rim = exp(-pow((r.y - 0.15) * 7.0, 2.0)) * 0.25;
  return c + vec3(box * 0.9 + rim) * (u_isLight > 0.5 ? 0.35 : 1.0);
}
`;

const TUBE_VS = HEAD + `
in vec3 a_pos; in vec3 a_n; in vec4 a_meta;
uniform float u_mirror; uniform float u_sway;
out vec3 v_w; out vec3 v_n; out vec4 v_meta; out float v_y;
void main(){
  vec3 p = a_pos;
  float h = smoothstep(1.2, 5.0, p.y);
  float s = sin(u_time * 0.55 + a_meta.y * 1.9 + p.y * 0.6) * 0.03 * h * u_sway;
  p.x += s; p.z += s * 0.5;
  v_y = p.y;
  vec3 n = a_n;
  if (u_mirror > 0.5) { p.y = -p.y; n.y = -n.y; }
  vec4 w = u_model * vec4(p, 1.0);
  v_w = w.xyz; v_n = mat3(u_model) * n; v_meta = a_meta;
  gl_Position = u_viewProj * w;
}`;

const TUBE_FS = HEAD + PAL + `
uniform float u_grow; uniform float u_mirror; uniform float u_alpha; uniform float u_kind;
uniform float u_hl; uniform float u_hlK; uniform float u_hlT; uniform float u_pulses;
in vec3 v_w; in vec3 v_n; in vec4 v_meta; in float v_y;
out vec4 o;
void main(){
  float g = v_meta.x, br = v_meta.y;
  if (g > u_grow) discard;
  vec3 N = normalize(v_n), V = normalize(u_camPos - v_w);
  float ndv = dot(N, V);
  if (ndv < 0.0) { N = -N; ndv = -ndv; }
  vec3 R = reflect(-V, N), L = normalize(u_light);
  float fres = pow(1.0 - ndv, 2.4);
  float spec = pow(max(dot(R, L), 0.0), u_kind > 0.5 ? 26.0 : 60.0);
  vec3 col; float a;
  if (u_kind < 0.5) {
    // glass: iridescent rim, faint body, reflected studio, sharp highlight
    float main = step(1.5, v_meta.w);                           // a section limb
    vec3 tf = film(fres * 1.25 + v_w.y * 0.06);
    vec3 body = u_isLight > 0.5 ? mix(u_steel, vec3(1.0), 0.18) : vec3(0.55, 0.75, 0.95) * 0.09;
    vec3 T = refract(-V, N, 0.66);                             // what the glass bends from behind
    vec3 refr = env(T) * (u_isLight > 0.5 ? 0.18 : 0.3) * (1.0 - fres);
    float thick = smoothstep(0.03, 0.3, v_meta.z);             // thicker glass shows more of it
    float band = pow(1.0 - abs(ndv - 0.45) * 2.2, 6.0) * thick; // an inner caustic line
    // facets: the glass is not perfectly round — a soft ridge pattern around and along it
    float facet = 0.5 + 0.5 * sin(atan(N.z, N.x) * 7.0 + v_w.y * 3.0);
    col = body + refr * (0.5 + thick) + env(R) * 0.26 + tf * fres * (u_isLight > 0.5 ? 1.0 : 1.7) + vec3(spec) * 1.2 + u_c1 * band * 0.35;
    col += u_c3 * facet * thick * (u_isLight > 0.5 ? 0.04 : 0.06);
    a = (u_isLight > 0.5 ? 0.2 : 0.14) + 0.12 * thick + (u_isLight > 0.5 ? 0.8 : 0.82) * fres + spec * 0.9 + band * 0.16 + facet * thick * 0.05;
    // the section limbs carry a faint inner light from the trunk to their node
    col += mix(u_c1, u_c2, 0.3) * main * (0.16 + 0.1 * (1.0 - ndv)); a += main * 0.1;
  } else {
    // metal: polished silver, the same studio in its reflection
    vec3 tint = u_isLight > 0.5 ? vec3(0.42, 0.5, 0.62) : vec3(0.88, 0.93, 1.0);
    float diff = max(dot(N, L), 0.0) * 0.5 + 0.5;
    col = tint * env(R) * (0.75 + 0.5 * diff) + vec3(spec) * 1.2 + u_c3 * fres * 0.35;
    if (u_isLight > 0.5) col = mix(col, u_steel, 0.45);
    a = u_isLight > 0.5 ? 0.9 : 0.95;
  }
  // light travelling up the limbs
  float on = step(abs(br - u_hl), 0.1) + step(4.5, br);           // the hovered limb (and the trunk)
  float hp = u_hlK * min(on, 1.0) * exp(-pow((g - u_hlT) * 16.0, 2.0)) * 1.7;
  float glow = u_hlK * step(abs(br - u_hl), 0.1) * 0.35;
  float p1 = fract(u_time * 0.055 + br * 0.173) * 1.3 - 0.15;
  float pulse = u_pulses * exp(-pow((g - p1) * 26.0, 2.0)) * 0.6;
  float front = exp(-pow((u_grow - g) * 36.0, 2.0)) * step(u_grow, 1.02);  // the growing tip
  vec3 em = u_c1 * (pulse + hp + glow + front * 1.2);
  col += em; a += (pulse + hp) * 0.45 + glow * 0.35 + front * 0.5;
  if (u_mirror > 0.5) a *= 0.2 * exp(-v_y * 0.8);
  a = clamp(a * u_alpha, 0.0, 1.0);
  o = vec4(col * a, a);
}`;

const NODE_VS = HEAD + `
in vec3 a_pos; in vec4 a_info; // shape (5 = twig), growth g, branch, size
uniform float u_px; uniform float u_grow; uniform float u_hl; uniform float u_hlK; uniform float u_mirror;
out float v_shape; out float v_on; out float v_hl; out float v_br; out float v_seed;
void main(){
  vec3 p = a_pos;
  float h = smoothstep(1.2, 5.0, p.y);
  float s = sin(u_time * 0.55 + a_info.z * 1.9 + p.y * 0.6) * 0.03 * h;
  p.x += s; p.z += s * 0.5;
  if (u_mirror > 0.5) p.y = -p.y;
  gl_Position = u_viewProj * u_model * vec4(p, 1.0);
  v_shape = a_info.x; v_br = a_info.z; v_seed = fract(p.x * 13.1 + p.y * 7.7);
  v_on = smoothstep(a_info.y - 0.02, a_info.y + 0.04, u_grow);
  v_hl = u_hlK * step(abs(a_info.z - u_hl), 0.1) * step(a_info.x, 4.5);
  gl_PointSize = a_info.w * u_px * (1.0 + 0.45 * v_hl) / gl_Position.w * v_on;
}`;

const NODE_FS = HEAD + PAL + `
uniform vec3 u_nodeCol[5]; uniform float u_mirror; uniform float u_twinkle;
in float v_shape; in float v_on; in float v_hl; in float v_br; in float v_seed;
out vec4 o;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  float a, core;
  vec3 c;
  if (v_shape > 7.5) {            // leaf: a slim glass blade with a lit edge and a midrib, film-coloured
    vec2 q = rot(v_seed * 6.2831 + v_br * 0.7) * p;
    float d = length(vec2(q.x * 2.6, q.y)) - 0.88;        // slim ellipse
    float body = 1.0 - smoothstep(-0.06, 0.04, d);
    float edge = (1.0 - smoothstep(0.0, 0.1, abs(d + 0.05))) * body;
    float rib = (1.0 - smoothstep(0.0, 0.06, abs(q.x))) * body * 0.5;
    float lit = 0.55 + 0.45 * sin(v_seed * 20.0 + u_time * 0.4);
    float spark = pow(max(0.0, sin(u_time * (0.5 + v_seed) + v_seed * 47.0)), 24.0) * u_twinkle;
    c = film(v_seed + q.y * 0.3 + u_time * 0.02);
    vec3 col = c * (0.42 + 0.3 * lit) + c * edge * 0.35 + vec3(rib * 0.12 + spark * body * 0.9);
    a = body * (0.22 + 0.14 * lit) + edge * 0.22 + rib * 0.08 + spark * body * 0.5;
    if (u_isLight > 0.5) { col = mix(c * 0.7, mix(c, u_steel, 0.4), lit) ; a = body * (0.3 + 0.14 * lit) + edge * 0.22; }
    a *= v_on; if (u_mirror > 0.5) a *= 0.1;
    o = vec4(col * a, clamp(a, 0.0, 1.0)); return;
  }
  if (v_shape > 6.5) {            // crown light: a wide, very soft glow inside the canopy
    float g = exp(-r * r * 3.2) * (u_isLight > 0.5 ? 0.07 : 0.11) * v_on;
    if (u_mirror > 0.5) g = 0.0;
    vec3 cc = mix(u_c1, u_c2, 0.35);
    o = vec4(cc * g, g); return;
  }
  if (v_shape > 5.5) {            // crystalline bud: a small faceted leaf of glass catching the film colours
    vec2 q = rot(v_seed * 6.2831 + v_br) * p * 1.15;
    float d = abs(q.x) * 2.3 + abs(q.y) - 0.92;          // slim rhombus
    float body = 1.0 - smoothstep(-0.05, 0.03, d);
    float edge = (1.0 - smoothstep(0.0, 0.07, abs(d + 0.04))) * body;
    float facet = q.x > 0.0 ? 1.0 : 0.55;                 // two facets, lit differently
    float spark = pow(max(0.0, sin(u_time * (0.6 + v_seed) + v_seed * 31.0)), 18.0) * u_twinkle;
    c = film(v_seed * 0.9 + q.y * 0.25 + u_time * 0.03);
    vec3 col = c * (0.35 + 0.45 * facet) + vec3(edge * 0.8 + spark * body * 0.9);
    a = body * (0.42 + 0.26 * facet) + edge * 0.6 + spark * body * 0.5;
    a += exp(-r * r * 6.0) * 0.12;                          // faint glow
    a *= v_on; if (u_mirror > 0.5) a *= 0.12;
    if (u_isLight > 0.5) { col = mix(c * 0.8, mix(c, vec3(1.0), 0.25), facet) + vec3(edge * 0.15); a = body * (0.38 + 0.2 * facet) + edge * 0.25; a *= v_on; }
    o = vec4(col * a, clamp(a, 0.0, 1.0)); return;
  }
  if (v_shape > 4.5) {            // twig light
    float tw = 0.6 + 0.4 * sin(u_time * (1.2 + v_seed) + v_seed * 40.0) * u_twinkle;
    a = (1.0 - smoothstep(0.0, 1.0, r)) * 0.9 * tw; c = mix(u_c1, u_c3, v_seed);
    a *= v_on; if (u_mirror > 0.5) a *= 0.15;
    o = vec4(c * a, a); return;
  }
  int id = int(v_shape + 0.5);
  c = u_nodeCol[id];
  vec2 q = p * 2.2;                // shape lives in the inner ~45% of the sprite; the rest is halo
  float t = u_time * (0.25 + 0.2 * v_hl);
  float d;
  if (id == 0) { q = rot(0.785398) * q; d = max(abs(q.x), abs(q.y)) - 0.62; }                       // diamond
  else if (id == 1) { d = abs(length(q) - 0.62) - 0.14; }                                              // ring
  else if (id == 2) { q = rot(t * 0.5) * q; vec2 k = abs(q); d = max(k.x * 0.866 + k.y * 0.5, k.y) - 0.66; } // hexagon
  else if (id == 3) { q = rot(t) * q; vec2 k = abs(q); d = min(max(k.x * 3.2, k.y), max(k.y * 3.2, k.x)) - 0.82; } // star
  else { float w = fract(u_time * 0.45); d = min(length(q) - 0.36, abs(length(q) - (0.45 + w * 0.9)) - 0.05 + w * 0.12); } // signal
  core = 1.0 - smoothstep(-0.02, 0.06, d);
  float halo = exp(-r * r * 4.5) * (0.55 + 0.45 * v_hl);
  float inner = (1.0 - smoothstep(0.0, 0.35, length(q))) * 0.6;   // a hot centre
  a = clamp(core * 0.95 + halo, 0.0, 1.0) * v_on;
  vec3 col = mix(c, vec3(1.0), inner * core) ;
  if (u_isLight > 0.5) { col = mix(c * 0.85, c, core); a = clamp(core * 0.95 + halo * 0.7, 0.0, 1.0) * v_on; }
  if (u_mirror > 0.5) a *= 0.12;
  o = vec4(col * a, a);
}`;

const DUST_VS = HEAD + `
in vec4 a_seed; uniform float u_px;
out float v_a;
out float v_fly;
void main(){
  float t = u_time * (0.05 + a_seed.w * 0.06);
  vec3 p; float sz;
  v_fly = step(0.72, a_seed.w);
  if (v_fly > 0.5) {
    // fireflies: slow loops through the crown
    float k = u_time * (0.12 + a_seed.w * 0.08) + a_seed.x * 3.0;
    p = vec3(a_seed.x * 0.8 + sin(k) * 0.9, 3.3 + mod(a_seed.y, 1.6) + sin(k * 1.3) * 0.35, a_seed.z * 0.7 + cos(k * 0.8) * 0.8);
    sz = 3.4; v_a = 0.55 + 0.45 * sin(u_time * (1.1 + a_seed.w) + a_seed.x * 9.0);
  } else {
    float y = mod(a_seed.y + t, 5.6);
    p = vec3(a_seed.x + sin(t * 3.0 + a_seed.z) * 0.12, y, a_seed.z + cos(t * 2.0 + a_seed.x) * 0.12);
    sz = 1.2 + a_seed.w * 1.6; v_a = smoothstep(0.0, 0.8, y) * (1.0 - smoothstep(4.2, 5.6, y));
  }
  gl_Position = u_viewProj * u_model * vec4(p, 1.0);
  gl_PointSize = sz * u_px * 0.01 / gl_Position.w;
}`;
const DUST_FS = HEAD + PAL + `
in float v_a; in float v_fly; out vec4 o;
void main(){
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float a = v_fly > 0.5 ? (exp(-r * r * 9.0) * 0.9 + exp(-r * r * 2.5) * 0.25) * v_a : (1.0 - smoothstep(0.1, 1.0, r)) * 0.55 * v_a;
  vec3 c = v_fly > 0.5 ? mix(u_c1, vec3(1.0), exp(-r * r * 20.0) * 0.6) : u_c1;
  if (u_isLight > 0.5) a *= 0.6;
  o = vec4(c * a, a);
}`;

const FLOOR_VS = HEAD + `
in vec2 a_xz; out vec2 v_xz;
void main(){ v_xz = a_xz; gl_Position = u_viewProj * u_model * vec4(a_xz.x, 0.0, a_xz.y, 1.0); }`;
const FLOOR_FS = HEAD + PAL + `
uniform float u_grow; in vec2 v_xz; out vec4 o;
void main(){
  float d = length(v_xz) / 3.4;
  if (d > 1.0) discard;
  float shadow = exp(-d * d * 9.0) * 0.55;
  float pool = exp(-d * d * 3.0) * 0.14 * u_grow;
  float ring = (1.0 - smoothstep(0.0, 0.004, abs(d - 0.74))) * 0.035;
  float fade = 1.0 - smoothstep(0.6, 1.0, d);
  vec3 c = u_c1 * (pool + ring * fade);
  float a = (u_isLight > 0.5 ? shadow * 0.35 : shadow) * fade + (pool + ring) * fade;
  vec3 shade = u_isLight > 0.5 ? u_steel * 0.3 : vec3(0.0);
  o = vec4(mix(shade, c / max(a, 1e-3), clamp((pool + ring) / max(a, 1e-3), 0.0, 1.0)) * a, a);
}`;

/* ── Live renderer ────────────────────────────────────────────────────────────────── */

const FALLBACK = { '--film-1': '#8FD8F2', '--film-2': '#A99CF0', '--film-3': '#D7E3F0', '--c-holo': '#B4C6DC', '--c-bg': '#07090D', '--c-blue': '#7C9CFF', '--c-accent': '#8FD8F2', '--c-silver': '#C9D1DC' };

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

  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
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
  const P = { tube: compile(TUBE_VS, TUBE_FS), node: compile(NODE_VS, NODE_FS), dust: compile(DUST_VS, DUST_FS), floor: compile(FLOOR_VS, FLOOR_FS) };
  if (Object.values(P).some((x) => !x)) { releaseContext(user); return; }

  const G = geometry();
  const coarseP = matchMedia('(pointer: coarse)').matches;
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
  // tube a_meta = (g, branch, r, kind)
  const nodes = [];
  // draw order: leaves (behind), twig lights and buds, then the five section nodes on top
  const leafList = coarseP ? G.leaves.filter((_, i) => i % 5 < 2) : G.leaves;     // phones: a lighter canopy (40%)
  leafList.forEach((l) => nodes.push(...l.pos, 8, l.g, l.branch, l.size));
  G.twigs.forEach((t) => nodes.push(...t.pos, t.bud ? 6 : 5, t.g, t.branch, t.bud ? 0.17 : 0.05));
  G.tips.forEach((t) => nodes.push(...t.pos, t.branch, t.g, t.branch, t.branch === 4 ? 0.74 : 0.68));
  const nodeVao = vao(() => { buf(new Float32Array(nodes)); attr(P.node, 'a_pos', 3, 7, 0); attr(P.node, 'a_info', 4, 7, 3); });
  const nodeCount = nodes.length / 7;
  const dust = []; const Rr = rng(7);
  for (let i = 0; i < (coarseP ? 36 : 64); i++) { const a = Rr() * Math.PI * 2, r = 0.4 + Rr() * 3.0; dust.push(Math.cos(a) * r, Rr() * 5.6, Math.sin(a) * r, Rr()); }
  const dustVao = vao(() => { buf(new Float32Array(dust)); attr(P.dust, 'a_seed', 4, 4, 0); });
  const floorVao = vao(() => { buf(new Float32Array([-3.4, -3.4, 3.4, -3.4, 3.4, 3.4, -3.4, -3.4, 3.4, 3.4, -3.4, 3.4])); attr(P.floor, 'a_xz', 2, 2, 0); });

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
  const orbit = createOrbit(stage, { yawLimit: 40, pitchLimit: 8, classTarget: root, onInput: () => kick(), reduce });
  const st = { grow: reduce() ? 1.2 : 0, t0: performance.now(), hl: -1, hlK: 0, hlTarget: 0, hlStart: 0, light: [0.45, 0.7, 0.55], lightT: [0.45, 0.7, 0.55], scroll: 0 };
  const coarse = matchMedia('(pointer: coarse)').matches;
  let W = 0, H = 0, dpr = 1, visible = true, raf = 0, last = 0, lastDraw = 0, live = false;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    // phones: 1x is plenty for a soft glass object and halves the fragment work
    dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches || innerWidth < 900 ? 1 : 1.5);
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
  // hovering / tapping a node on the canvas itself
  let screenTips = [];
  const nearest = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = touch ? 44 : 30;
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

  // pointer-led light, anywhere over the hero
  const hero = root.closest('.hero') || root;
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    st.lightT = [nx * 0.9, 0.75 - ny * 0.55, 0.65];
    hero.style.setProperty('--mx', `${(((nx + 1) / 2) * 100).toFixed(1)}%`);
    hero.style.setProperty('--my', `${(((ny + 1) / 2) * 100).toFixed(1)}%`);
    kick();
  }, { passive: true });

  // scroll: the tree leans back and fades as the page moves on
  const onScroll = () => {
    const h = hero.offsetHeight || innerHeight;
    const s = Math.max(0, Math.min(1, scrollY / (h * 0.85)));
    if (Math.abs(s - st.scroll) > 0.001) { st.scroll = s; root.style.setProperty('--tree-s', s.toFixed(3)); hero.style.setProperty('--hero-s', s.toFixed(3)); kick(); }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // stop once most of the tree has scrolled away (it is faded out by then anyway)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting && e.intersectionRatio > 0.25; user.near = visible; if (visible) kick(); }, { threshold: [0, 0.25, 0.5] }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

  const placeLinks = (mvp) => {
    if (innerWidth < 720) return; // phones: links are a list under the tree
    const cw = W / dpr, ch = H / dpr;
    // only the labelled tips need screen positions (not all ~230 buds)
    screenTips = G.tips.slice(0, links.length).map((t) => { const p = project(mvp, t.pos); return [p[0] * cw, p[1] * ch]; });
    links.forEach((l, i) => {
      const p = screenTips[i]; if (!p) return;
      l.style.transform = `translate3d(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px, 0)`;
    });
  };

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const animating = !reduce();
    // growth
    if (st.grow < 1.2) st.grow = animating ? Math.min(1.2, (now - st.t0) / 1700) : 1.2;
    // highlight ease
    st.hlK += (st.hlTarget - st.hlK) * Math.min(1, dt * 7);
    if (st.hlTarget === 0 && st.hlK < 0.01) { st.hlK = 0; }
    // light ease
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
    const cam = camera({ yaw: POSE.yaw + orbit.yaw + s * 26, pitch: POSE.pitch + orbit.pitch - s * 7, aspect: W / H });
    placeLinks(cam.mvp);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    const hlT = st.hlTarget ? ((now - st.hlStart) / 1000) * 0.95 : 2;
    const common = (prog) => {
      gl.useProgram(prog.p); const u = prog.u;
      gl.uniformMatrix4fv(u.u_viewProj, false, cam.viewProj); gl.uniformMatrix4fv(u.u_model, false, cam.model);
      if (u.u_camPos) gl.uniform3fv(u.u_camPos, cam.eye);
      if (u.u_time) gl.uniform1f(u.u_time, reduce() ? 0 : t);
      if (u.u_c1) { gl.uniform3fv(u.u_c1, C.c1); gl.uniform3fv(u.u_c2, C.c2); gl.uniform3fv(u.u_c3, C.c3); gl.uniform3fv(u.u_steel, C.steel); gl.uniform3fv(u.u_bg, C.bg); gl.uniform1f(u.u_isLight, C.light); gl.uniform3fv(u.u_light, st.light); }
      return u;
    };
    // floor
    let u = common(P.floor); gl.uniform1f(u.u_grow, Math.min(1, st.grow));
    gl.bindVertexArray(floorVao); gl.drawArrays(gl.TRIANGLES, 0, 6);
    // tubes: reflection first, then metal, then glass
    const tubes = (mirror) => {
      u = common(P.tube);
      gl.uniform1f(u.u_grow, st.grow); gl.uniform1f(u.u_mirror, mirror); gl.uniform1f(u.u_alpha, 1);
      gl.uniform1f(u.u_sway, reduce() ? 0 : 1); gl.uniform1f(u.u_pulses, reduce() ? 0 : 1);
      gl.uniform1f(u.u_hl, st.hl); gl.uniform1f(u.u_hlK, st.hlK); gl.uniform1f(u.u_hlT, hlT);
      gl.bindVertexArray(tubeVao);
      // the reflection only needs the glass limbs; the fine metal twigs would cost a lot for almost nothing
      // phones skip the finest twigs (the leaves already fill the crown there)
      const mr = coarseP ? G.mesh.metalCoarse : G.mesh.metal;
      if (!mirror) { gl.uniform1f(u.u_kind, 1); gl.drawElements(gl.TRIANGLES, mr[1], gl.UNSIGNED_SHORT, mr[0] * 2); }
      gl.uniform1f(u.u_kind, 0); gl.drawElements(gl.TRIANGLES, G.mesh.glass[1], gl.UNSIGNED_SHORT, G.mesh.glass[0] * 2);
    };
    const nodesDraw = (mirror) => {
      u = common(P.node);
      gl.uniform1f(u.u_px, H * 0.5 / Math.tan((POSE.fov * Math.PI) / 360) * 0.62);
      gl.uniform1f(u.u_grow, st.grow); gl.uniform1f(u.u_hl, st.hl); gl.uniform1f(u.u_hlK, st.hlK);
      gl.uniform1f(u.u_mirror, mirror); gl.uniform1f(u.u_twinkle, reduce() ? 0 : 1);
      gl.uniform3fv(u.u_nodeCol, C.nodes);
      gl.bindVertexArray(nodeVao); gl.drawArrays(gl.POINTS, 0, nodeCount);
    };
    if (!coarseP) tubes(1);   // the floor reflection is a desktop luxury: it doubles the glass work
    tubes(0);
    if (!reduce()) { u = common(P.dust); gl.uniform1f(u.u_px, H); gl.bindVertexArray(dustVao); gl.drawArrays(gl.POINTS, 0, dust.length / 4); }
    nodesDraw(0);
    gl.bindVertexArray(null);
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('is-live'); releaseContext(user); visible = false; });
  resize();
  kick();
}
