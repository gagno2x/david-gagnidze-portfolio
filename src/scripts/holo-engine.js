// Shared hologram engine: maths, a small shape builder, the line / quad / point shaders,
// the drag-to-orbit controller and a live-context budget. WebGL2, no dependencies.
//
//  - Importable in Node at build time (no DOM access at module top level), so the SVG posters
//    are drawn from the very same geometry and camera the live canvases use.
//  - Used by the project models (holo-models.js). The hero (hologram.js) keeps its own
//    geometry and shaders but uses createOrbit(), claimContext() and windowShimmer from here.

/* ── Maths (column-major, like GL) ─────────────────────────────────────────────────── */

export const rad = (deg) => (deg * Math.PI) / 180;
export function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function perspective(fovDeg, aspect, near, far) {
  const f = 1 / Math.tan(rad(fovDeg) / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(e, t) {
  let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx;
  l = Math.hypot(xx, xy, xz); xx /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}
function rotY(deg) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}

/** Camera for a pose {yaw, pitch, fov, dist, targetY}. Negative yaw turns the front face to the right. */
export function camera(pose, { yaw = pose.yaw, pitch = pose.pitch, aspect = 16 / 9 } = {}) {
  const p = rad(-pitch);
  const eye = [0, pose.targetY + pose.dist * Math.sin(p), pose.dist * Math.cos(p)];
  const viewProj = mul(perspective(pose.fov, aspect, 0.5, 80), lookAt(eye, [0, pose.targetY, 0]));
  const model = rotY(-yaw);
  return { viewProj, model, mvp: mul(viewProj, model), eye };
}

/** Project a model-space point to [0..1] screen coords (y down). Returns [x, y, w]. */
export function project(m, p) {
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
  const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [(x / w) * 0.5 + 0.5, 0.5 - (y / w) * 0.5, w];
}
/** Model → world rotation for a yaw (matches camera().model). */
export const rotateY = (deg, v) => {
  const c = Math.cos(rad(-deg)), s = Math.sin(rad(-deg));
  return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
};

/* ── Shape builder ─────────────────────────────────────────────────────────────────── */
// Line kinds: 0 structure (thin-film ice), 1 calibration plate, 2 amber detail, 3 snow relief.
// Quad states: 0 glass frame (ice outline), 1 ambient (dim amber), 2 lit (amber), 3 glow pool.

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** A local frame: position + yaw (degrees). p() maps local → model space, n() rotates a vector. */
export function frame(pos = [0, 0, 0], rot = 0) {
  const c = Math.cos(rad(rot)), s = Math.sin(rad(rot));
  const n = (v) => [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
  return { n, p: (v) => add3(n(v), pos) };
}

export class Shape {
  constructor() { this.L = []; this.Q = []; this.lamps = []; this.top = 0; }
  seg(a, b, n = [0, 0, 1], kind = 0) {
    this.L.push(a[0], a[1], a[2], n[0], n[1], n[2], kind, b[0], b[1], b[2], n[0], n[1], n[2], kind);
    if (kind !== 1) this.top = Math.max(this.top, a[1], b[1]);
    return this;
  }
  path(pts, n, kind = 0, closed = false) {
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], n, kind);
    if (closed) this.seg(pts[pts.length - 1], pts[0], n, kind);
    return this;
  }
  /** Axis-aligned box in a local frame F, from (x0,y0,z0) to (x1,y1,z1). */
  box(F, x0, y0, z0, x1, y1, z1, kind = 0) {
    const P = (x, y, z) => F.p([x, y, z]);
    const N = (x, y, z) => norm(F.n([x, y, z]));
    for (const [y, ny] of [[y0, -1], [y1, 1]]) {
      this.seg(P(x0, y, z1), P(x1, y, z1), N(0, ny, 1), kind); this.seg(P(x0, y, z0), P(x1, y, z0), N(0, ny, -1), kind);
      this.seg(P(x0, y, z0), P(x0, y, z1), N(-1, ny, 0), kind); this.seg(P(x1, y, z0), P(x1, y, z1), N(1, ny, 0), kind);
    }
    for (const [x, nx] of [[x0, -1], [x1, 1]]) for (const [z, nz] of [[z0, -1], [z1, 1]]) this.seg(P(x, y0, z), P(x, y1, z), N(nx, 0, nz), kind);
    return this;
  }
  ring(c, r, n = 48, kind = 1, y = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      this.seg([c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r], [c[0] + Math.cos(b) * r, y, c[2] + Math.sin(b) * r], [0, 1, 0], kind);
    }
    return this;
  }
  /** Emitter / calibration plate: two rings and 48 radial ticks (as on the hero). */
  plate(R) {
    const r0 = R * 0.85;
    this.ring([0, 0, 0], R, 72).ring([0, 0, 0], r0, 72);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r1 = r0 + (R - r0) * (i % 4 === 0 ? 0.8 : 0.45);
      this.seg([c * (r0 + 0.02), 0, s * (r0 + 0.02)], [c * r1, 0, s * r1], [0, 1, 0], 1);
    }
    this.plateR = R;
    return this;
  }
  /** Instanced quad: centre c, full-extent axes u (width) and v (height). */
  quad(c, u, v, state = 2, { mullion = 0, taper = 1 } = {}) {
    this.Q.push(c[0], c[1], c[2], u[0], u[1], u[2], v[0], v[1], v[2], state, mullion, taper);
    if (state !== 3) this.top = Math.max(this.top, c[1] + Math.abs(v[1]) / 2);
    return this;
  }
  lamp(p) { this.lamps.push(p[0], p[1], p[2]); return this; }
}

/** Faint projector cone from the plate (triangle strip). */
export function beamStrip(r0, r1, h) {
  const out = [], slope = (r1 - r0) / h;
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.hypot(1, slope);
    out.push(c * r0, 0, s * r0, c * k, -slope * k, s * k, 0, c * r1, h, s * r1, c * k, -slope * k, s * k, 1);
  }
  return new Float32Array(out);
}

/* ── Lit-window shimmer (GLSL, shared with the hero) ──────────────────────────────── */
// Warm amber slowly drifting amber → film-a → film-b → amber, 8–14 s per cycle, per-window phase.
// u_shimmer = 0 under reduced motion (static amber).
export const windowShimmer = `
uniform vec3 u_wfA; uniform vec3 u_wfB; uniform float u_shimmer;
vec3 shimmer(vec3 amber, vec3 seed){
  float h = fract(sin(dot(seed, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float period = 8.0 + 6.0 * h;
  float ph = fract(u_time / period + h);
  vec3 c = ph < 0.3333 ? mix(amber, u_wfA, smoothstep(0.0, 1.0, ph * 3.0))
         : ph < 0.6667 ? mix(u_wfA, u_wfB, smoothstep(0.0, 1.0, ph * 3.0 - 1.0))
         : mix(u_wfB, amber, smoothstep(0.0, 1.0, ph * 3.0 - 2.0));
  return mix(amber, c, 0.55 * u_shimmer);
}
`;

/* ── Shaders ───────────────────────────────────────────────────────────────────────── */

const HEAD = `#version 300 es
precision highp float;
uniform mat4 u_viewProj; uniform mat4 u_model; uniform float u_time; uniform float u_scanT;
uniform float u_sweepY; uniform vec3 u_camPos; uniform vec3 u_lineCol; uniform vec3 u_amber;
`;
const SCAN = `float scanAt(float y){ return smoothstep(0.35, 0.5, fract((y - u_scanT * 0.15) * 6.0)); }
float bandAt(float y){ return smoothstep(0.06, 0.0, abs(y - u_sweepY)); }
`;
const LINES_VS = HEAD + `
uniform vec2 u_offset;
in vec3 a_pos; in vec4 a_n;
out vec3 v_world; out vec3 v_model; out vec3 v_n; out float v_kind;
void main(){
  vec4 w = u_model * vec4(a_pos, 1.0);
  v_world = w.xyz; v_model = a_pos; v_n = mat3(u_model) * a_n.xyz; v_kind = a_n.w;
  gl_Position = u_viewProj * w;
  gl_Position.xy += u_offset * gl_Position.w;
}`;
const LINES_FS = HEAD + SCAN + `
uniform vec3 u_filmA; uniform vec3 u_filmB; uniform vec3 u_filmC;
uniform float u_flick; uniform float u_alpha;
in vec3 v_world; in vec3 v_model; in vec3 v_n; in float v_kind;
out vec4 o;
vec3 thinFilm(float cosT){
  float ph = fract(0.35 + 0.9 * (1.0 - cosT) + 0.04 * u_time);
  vec3 c = ph < 0.5 ? mix(u_filmA, u_filmB, ph * 2.0) : mix(u_filmB, u_filmC, (ph - 0.5) * 2.0);
  return mix(u_lineCol, c, 0.28);
}
void main(){
  int k = int(v_kind + 0.5);
  if (k != 1 && v_model.y > u_sweepY) discard;
  vec3 V = normalize(u_camPos - v_world);
  vec3 N = normalize(v_n);
  float depth = clamp(dot(V, N) * 0.5 + 0.5, 0.35, 1.0);
  float a; vec3 col;
  if (k == 1) {
    vec2 h = normalize(v_world.xz + 1e-4), c = normalize(u_camPos.xz);
    col = u_lineCol;
    a = 0.30 + 0.22 * smoothstep(0.80, 0.92, dot(h, c));
  } else if (k == 2) {
    col = u_amber;
    a = 0.75 * mix(0.6, 1.0, depth);
  } else {
    col = thinFilm(abs(dot(N, V)));
    a = 0.6 * (0.88 + 0.12 * scanAt(v_model.y)) * depth;
    if (k == 3) { col = u_lineCol; a = 0.34 * (0.9 + 0.1 * scanAt(v_model.y)); }
    a += bandAt(v_model.y) * 1.4;
  }
  a = min(a * u_flick * u_alpha, 1.0);
  o = vec4(col * a, a);
}`;
const BEAM_VS = HEAD + `
in vec3 a_pos; in vec4 a_n;
out vec3 v_world; out vec3 v_model; out vec3 v_n; out float v_h;
void main(){
  vec4 w = u_model * vec4(a_pos, 1.0);
  v_world = w.xyz; v_model = a_pos; v_n = mat3(u_model) * a_n.xyz; v_h = a_n.w;
  gl_Position = u_viewProj * w;
}`;
const BEAM_FS = HEAD + SCAN + `
uniform float u_beamA;
in vec3 v_world; in vec3 v_model; in vec3 v_n; in float v_h;
out vec4 o;
void main(){
  if (v_model.y > u_sweepY) discard;
  vec3 V = normalize(u_camPos - v_world);
  float fres = pow(1.0 - abs(dot(normalize(v_n), V)), 2.0);
  float a = u_beamA * (1.0 - v_h) * (0.35 + 0.65 * fres) * (0.85 + 0.15 * scanAt(v_model.y));
  a += bandAt(v_model.y) * 0.08 * (0.4 + 0.6 * fres);
  o = vec4(u_lineCol * a, a);
}`;
const QUAD_VS = HEAD + `
in vec2 a_corner; in vec3 a_c; in vec3 a_u; in vec3 a_v; in vec3 a_p;
out vec2 v_uv; out float v_state; out float v_mull; out float v_y; out float v_face; out vec3 v_seed;
void main(){
  float x = a_corner.x * mix(1.0, a_p.z, a_corner.y + 0.5);
  vec3 p = a_c + a_u * x + a_v * a_corner.y;
  vec4 w = u_model * vec4(p, 1.0);
  v_uv = a_corner + 0.5; v_y = a_p.x > 2.5 ? -1.0 : p.y; v_state = a_p.x; v_mull = a_p.y; v_seed = a_c;
  vec3 N = normalize(mat3(u_model) * cross(a_u, a_v));
  v_face = dot(N, normalize(u_camPos - w.xyz));
  gl_Position = u_viewProj * w;
}`;
const QUAD_FS = HEAD + SCAN + windowShimmer + `
in vec2 v_uv; in float v_state; in float v_mull; in float v_y; in float v_face; in vec3 v_seed;
out vec4 o;
void main(){
  if (v_y > u_sweepY) discard;
  int s = int(v_state + 0.5);
  if (s == 3) {
    float r = length(v_uv - 0.5) * 2.0;
    float g = 1.0 - smoothstep(0.0, 1.0, r);
    float a = g * g * 0.42;
    o = vec4(u_amber * a, a);
    return;
  }
  vec2 px = fwidth(v_uv);
  vec2 e = min(v_uv, 1.0 - v_uv) / max(px, vec2(1e-4));
  float frame = 1.0 - smoothstep(0.6, 1.4, min(e.x, e.y));
  float mw = max(0.03, px.x * 0.9);
  float mull = v_mull * max((1.0 - smoothstep(mw * 0.6, mw, abs(v_uv.x - 0.5))) * step(0.38, v_uv.y),
                   1.0 - smoothstep(mw * 0.45, mw * 0.75, abs(v_uv.y - 0.38)));
  float on = s == 2 ? 1.0 : s == 1 ? 0.55 : 0.0;
  float back = v_face < 0.0 ? 0.4 : 1.0;
  // dim (ambient) = more transparent, not darker, so it reads on light and dark grounds
  vec3 lit = shimmer(u_amber, v_seed) * (0.8 + 0.2 * v_uv.y);
  vec3 col = on > 0.0 ? lit : u_lineCol;
  float a = on > 0.0 ? mix(0.4, 0.92, (on - 0.55) / 0.45) * mix(back, 1.0, 0.6) : (0.05 + frame * 0.34) * back;
  a *= 1.0 - mull * 0.8;
  if (on == 0.0) a += bandAt(v_y) * 0.25;
  o = vec4(col * a, a);
}`;
const POINT_VS = HEAD + `
uniform float u_size; uniform float u_fall; uniform float u_top;
in vec4 a_pos; out float v_y; out float v_snow;
void main(){
  vec3 p = a_pos.xyz;
  v_snow = a_pos.w;
  if (a_pos.w > 0.5) {
    p.y = mod(p.y - u_fall * (0.12 + 0.05 * fract(p.x * 7.3)), u_top);
    p.x += 0.05 * sin(u_fall * 0.7 + p.z * 5.0);
  }
  v_y = a_pos.w > 0.5 ? -1.0 : p.y;
  gl_Position = u_viewProj * u_model * vec4(p, 1.0);
  gl_PointSize = (a_pos.w > 0.5 ? u_size * 0.22 : u_size) / gl_Position.w;
}`;
const POINT_FS = HEAD + `
in float v_y; in float v_snow; out vec4 o;
void main(){
  if (v_y > u_sweepY) discard;
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (v_snow > 0.5) {
    float a = (1.0 - smoothstep(0.2, 1.0, r)) * 0.55;
    o = vec4(u_lineCol * a, a);
    return;
  }
  float core = 1.0 - smoothstep(0.26, 0.34, r);
  float halo = (1.0 - smoothstep(0.3, 1.0, r)) * 0.24;
  float a = core * 0.95 + halo * (1.0 - core);
  o = vec4(u_amber * a, a);
}`;

/* ── Colours ───────────────────────────────────────────────────────────────────────── */

const FALLBACK = {
  '--holo-line': '#A9D6DF', '--holo-film-a': '#9FC9E8', '--holo-film-b': '#C9B8E6', '--holo-film-c': '#E9D3A8',
  '--holo-window-lit': '#F2B661', '--holo-window-film-a': '#F4A988', '--holo-window-film-b': '#E8BFA6',
};
export function parseColor(str, fallback) {
  const s = (str || '').trim() || fallback;
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) {
    let h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  }
  m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  return m ? [m[1], m[2], m[3]].map((v) => Number(v) / 255) : parseColor(fallback, '#ffffff');
}
/** Read the hologram palette from CSS custom properties on el. */
export function readColors(el) {
  const cs = getComputedStyle(el);
  const c = (name) => parseColor(cs.getPropertyValue(name), FALLBACK[name]);
  return { line: c('--holo-line'), a: c('--holo-film-a'), b: c('--holo-film-b'), c: c('--holo-film-c'),
    amber: c('--holo-window-lit'), wfA: c('--holo-window-film-a'), wfB: c('--holo-window-film-b') };
}

/* ── Live WebGL context budget (hero + two models by default) ─────────────────────── */

const CTX = globalThis.__holoCtx || (globalThis.__holoCtx = { max: 3, users: new Set(), waiting: new Set() });
/** Ask for a live context. Evicts the least recently seen offscreen, evictable user if needed. */
export function claimContext(user) {
  if (CTX.users.has(user)) return true;
  if (CTX.users.size >= CTX.max) {
    const victims = [...CTX.users].filter((u) => u.evictable && !u.near).sort((a, b) => a.lastSeen - b.lastSeen);
    if (!victims.length) { CTX.waiting.add(user); return false; }
    victims[0].release();
  }
  CTX.waiting.delete(user);
  CTX.users.add(user);
  return true;
}
export function releaseContext(user) {
  if (!CTX.users.delete(user)) return;
  for (const w of [...CTX.waiting]) if (w.near) { CTX.waiting.delete(w); w.retry?.(); break; }
}

/* ── Drag-to-orbit controller ─────────────────────────────────────────────────────── */
// Pointer drag (mouse, pen, touch) rotates: yaw freely within ±yawLimit (soft rubber band
// beyond), pitch a little. A press that moves < 6 px stays a click; after a drag the click
// that follows is swallowed so links don't navigate. On release the offset springs back
// slowly toward the idle pose (reduced motion: it stays where it was left).

const band = (x, L, c) => {
  const a = Math.abs(x);
  return a <= L ? x : Math.sign(x) * (L + (c * (a - L)) / (a - L + c));
};
const unband = (y, L, c) => {
  const a = Math.abs(y);
  if (a <= L) return y;
  const e = Math.min(a - L, c * 0.999);
  return Math.sign(y) * (L + (c * e) / (c - e));
};

let swallowUntil = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => {
    if (performance.now() < swallowUntil) { e.preventDefault(); e.stopPropagation(); swallowUntil = 0; }
  }, true);
}

export function createOrbit(el, { yawLimit = 60, pitchLimit = 10, classTarget = el, onInput = () => {}, reduce = () => false } = {}) {
  const o = { yaw: 0, pitch: 0, vy: 0, vp: 0, dragging: false, settling: false, step };
  let id = null, sx = 0, sy = 0, rawY0 = 0, rawP0 = 0, moved = false, kind = '';
  let lx = 0, ly = 0, lt = 0;
  const k = () => Math.min(0.6, Math.max(0.22, 200 / Math.max(1, el.getBoundingClientRect().width)));

  el.addEventListener('dragstart', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    if (id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    id = e.pointerId; kind = e.pointerType; moved = false;
    sx = lx = e.clientX; sy = ly = e.clientY; lt = performance.now();
    rawY0 = unband(o.yaw, yawLimit, 22); rawP0 = unband(o.pitch, pitchLimit, 5);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved) {
      if (Math.hypot(dx, dy) < 6) return;
      if (kind === 'touch' && Math.abs(dy) > Math.abs(dx)) { id = null; return; } // a scroll, not a turn
      moved = true; o.dragging = true; o.settling = false; o.vy = o.vp = 0;
      try { el.setPointerCapture(id); } catch {}
      classTarget.classList.add('is-dragging');
      sx = e.clientX; sy = e.clientY; // no jump at the 6px threshold
    }
    const kk = k();
    o.yaw = band(rawY0 + (e.clientX - sx) * kk, yawLimit, 22);
    o.pitch = band(rawP0 + (e.clientY - sy) * kk * (kind === 'touch' ? 0.25 : 0.5), pitchLimit, 5);
    const now = performance.now(), dt = Math.max(1, now - lt);
    o.vy = o.vy * 0.6 + (((e.clientX - lx) * kk) / dt) * 1000 * 0.4;
    o.vp = 0; lx = e.clientX; ly = e.clientY; lt = now;
    onInput();
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!moved) return;
    if (e.type === 'pointerup') swallowUntil = performance.now() + 400;
    try { el.releasePointerCapture(e.pointerId); } catch {}
    classTarget.classList.remove('is-dragging');
    o.dragging = false;
    if (performance.now() - lt > 80) o.vy = 0;
    o.vy = Math.max(-120, Math.min(120, o.vy));
    o.settling = !reduce();
    if (!o.settling) o.vy = o.vp = 0;
    onInput();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // (touch moves implicit capture from the child to el: only el's own loss ends the drag)
  el.addEventListener('lostpointercapture', (e) => { if (e.target === el && e.pointerId === id && moved) end({ type: 'pointercancel', pointerId: e.pointerId }); });

  /** Advance the release spring. Returns true while still moving. */
  function step(dt) {
    if (o.dragging || !o.settling) return o.dragging;
    if (reduce()) { o.settling = false; return false; }
    const K = 6, C = 2 * Math.sqrt(K) * 1.05; // slow, critically damped
    o.vy += (-K * o.yaw - C * o.vy) * dt; o.yaw += o.vy * dt;
    o.vp += (-K * o.pitch - C * o.vp) * dt; o.pitch += o.vp * dt;
    if (Math.abs(o.yaw) < 0.02 && Math.abs(o.vy) < 0.05 && Math.abs(o.pitch) < 0.02 && Math.abs(o.vp) < 0.05) {
      o.yaw = o.pitch = o.vy = o.vp = 0; o.settling = false;
    }
    return o.settling;
  }
  return o;
}

/* ── Live model renderer ──────────────────────────────────────────────────────────── */
// root: element holding the poster <svg> and a <canvas>. def: a built model (see holo-models.js).
// Pauses offscreen and in background tabs; 30 fps idle, 60 fps while dragging / settling;
// reduced motion = static pose rendered on demand. Falls back to the poster when WebGL2 is
// missing, a shader fails, on saveData, or on context loss.

export function mountModel(root, def) {
  if (!root || root.__pmodel || typeof window === 'undefined') return;
  root.__pmodel = true;
  if (navigator.connection?.saveData) return;
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = reduceMQ.matches;
  const area = root.closest('.pmedia') || root;
  const user = { evictable: true, near: false, lastSeen: 0, release, retry: () => acquire() };
  let gl = null, canvas = root.querySelector('canvas'), dead = false, evicting = false;
  let visible = false, pageVisible = !document.hidden, raf = 0, lastNow = 0, frameNo = 0, lastInput = -1e9;
  let W = 0, H = 0, dpr = 1, live = false, clock = 0, swayT = 0, scanT = 0, sweepStart = -1;
  let R = null, C = readColors(root);
  const orbit = createOrbit(area, { classTarget: root, reduce: () => reduce, onInput: () => { lastInput = performance.now(); kick(); } });

  new IntersectionObserver(([en]) => {
    user.near = en.isIntersecting;
    if (user.near && !gl && !dead) acquire();
  }, { rootMargin: '300px 0px' }).observe(root);
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible) { user.lastSeen = performance.now(); kick(); }
  }, { threshold: 0 }).observe(root);
  document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; if (pageVisible) kick(); });
  reduceMQ.addEventListener?.('change', () => { reduce = reduceMQ.matches; kick(); });
  document.addEventListener('themechange', () => { C = readColors(root); kick(); });
  new ResizeObserver(() => resize()).observe(root);

  function resize() {
    const r = root.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.5 : 1.75);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    if (canvas) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    kick();
  }

  function acquire() {
    if (gl || dead || !claimContext(user)) return;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'low-power' });
    } catch { gl = null; }
    if (!gl) { dead = true; releaseContext(user); return; }
    canvas.addEventListener('webglcontextlost', onLost);
    R = setup(gl, def);
    if (!R) { dead = true; gl = null; releaseContext(user); return; }
    resize();
  }
  function onLost(e) {
    e.preventDefault();
    cancelAnimationFrame(raf); raf = 0;
    root.classList.remove('is-live'); live = false;
    if (!evicting) { dead = true; gl = null; releaseContext(user); }
  }
  function release() {
    cancelAnimationFrame(raf); raf = 0;
    evicting = true;
    try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
    evicting = false;
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh); canvas = fresh;
    gl = null; R = null; live = false;
    root.classList.remove('is-live');
    CTX.users.delete(user);
  }

  function kick() {
    if (raf || !gl || !visible || !pageVisible || !W) return;
    lastNow = 0;
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (!gl || !visible || !pageVisible) return;
    if (sweepStart < 0) sweepStart = now;
    const sweeping = !reduce && now - sweepStart < 1700;
    const fast = sweeping || orbit.dragging || orbit.settling || now - lastInput < 1200;
    frameNo++;
    if (!reduce && !fast && frameNo & 1 && lastNow) { raf = requestAnimationFrame(frame); return; } // idle: 30fps
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 1 / 60;
    lastNow = now;
    user.lastSeen = now;
    const settling = orbit.step(dt);
    clock += dt;
    if (!reduce) { scanT += dt; if (!orbit.dragging) swayT += dt; }
    const motion = !reduce;
    const top = def.top + 0.2;
    const sweepY = sweeping ? -0.05 + (1 - Math.pow(1 - (now - sweepStart) / 1500, 3)) * (top + 0.05) : 99;
    const sway = motion ? def.sway * Math.sin((swayT * Math.PI * 2) / 24) : 0;
    const bob = motion ? 1.2 * Math.sin((swayT * Math.PI * 2) / 31) : 0;
    const cam = camera(def.pose, { yaw: def.pose.yaw + sway - orbit.yaw, pitch: def.pose.pitch + bob - orbit.pitch, aspect: W / H });
    let flick = 1;
    if (motion) { const h = Math.sin(Math.floor(clock * 7) * 12.9898) * 43758.5453; flick = 1 - 0.03 * (h - Math.floor(h)); }
    draw(gl, R, { cam, sweepY, flick, time: motion ? clock : 0, scanT, fall: motion ? clock : 0, shimmer: motion ? 1 : 0, C, dpr, canvas, def });
    if (!live) { live = true; root.classList.add('is-live'); }
    if (!reduce || settling || orbit.dragging) raf = requestAnimationFrame(frame);
  }
}

function setup(gl, def) {
  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('[holo-engine]', gl.getProgramInfoLog(p)); return null; }
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u, a: (name) => gl.getAttribLocation(p, name) };
  };
  const P = { lines: compile(LINES_VS, LINES_FS), beam: compile(BEAM_VS, BEAM_FS), quad: compile(QUAD_VS, QUAD_FS), pts: compile(POINT_VS, POINT_FS) };
  if (!P.lines || !P.beam || !P.quad || !P.pts) return null;
  const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const attr = (prog, name, size, stride, offset, divisor = 0) => {
    const loc = prog.a(name); if (loc < 0) return;
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    if (divisor) gl.vertexAttribDivisor(loc, divisor);
  };
  const vao = {};
  vao.lines = gl.createVertexArray(); gl.bindVertexArray(vao.lines);
  buf(def.lines); attr(P.lines, 'a_pos', 3, 7, 0); attr(P.lines, 'a_n', 4, 7, 3);
  vao.beam = gl.createVertexArray(); gl.bindVertexArray(vao.beam);
  buf(def.beam); attr(P.beam, 'a_pos', 3, 7, 0); attr(P.beam, 'a_n', 4, 7, 3);
  vao.quad = gl.createVertexArray(); gl.bindVertexArray(vao.quad);
  buf(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5])); attr(P.quad, 'a_corner', 2, 2, 0);
  buf(def.quads.length ? def.quads : new Float32Array(12));
  attr(P.quad, 'a_c', 3, 12, 0, 1); attr(P.quad, 'a_u', 3, 12, 3, 1); attr(P.quad, 'a_v', 3, 12, 6, 1); attr(P.quad, 'a_p', 3, 12, 9, 1);
  vao.pts = gl.createVertexArray(); gl.bindVertexArray(vao.pts);
  buf(def.points.length ? def.points : new Float32Array(4)); attr(P.pts, 'a_pos', 4, 4, 0);
  gl.bindVertexArray(null);
  return { P, vao, nLines: def.lines.length / 7, nBeam: def.beam.length / 7, nQuads: def.quads.length / 12, nPts: def.points.length / 4 };
}

function draw(gl, R, S) {
  const { P, vao } = R, { cam, C, canvas, def } = S;
  const common = (prog) => {
    const u = prog.u;
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(u.u_viewProj, false, cam.viewProj);
    gl.uniformMatrix4fv(u.u_model, false, cam.model);
    if (u.u_time) gl.uniform1f(u.u_time, S.time);
    if (u.u_scanT) gl.uniform1f(u.u_scanT, S.scanT);
    if (u.u_sweepY) gl.uniform1f(u.u_sweepY, S.sweepY);
    if (u.u_camPos) gl.uniform3fv(u.u_camPos, cam.eye);
    if (u.u_lineCol) gl.uniform3fv(u.u_lineCol, C.line);
    if (u.u_amber) gl.uniform3fv(u.u_amber, C.amber);
    return u;
  };
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
  let u = common(P.beam);
  gl.uniform1f(u.u_beamA, def.beamA);
  gl.bindVertexArray(vao.beam); gl.drawArrays(gl.TRIANGLE_STRIP, 0, R.nBeam);
  u = common(P.lines);
  gl.uniform3fv(u.u_filmA, C.a); gl.uniform3fv(u.u_filmB, C.b); gl.uniform3fv(u.u_filmC, C.c);
  gl.uniform1f(u.u_flick, S.flick);
  gl.bindVertexArray(vao.lines);
  gl.uniform2f(u.u_offset, 0, 0); gl.uniform1f(u.u_alpha, 1);
  gl.drawArrays(gl.LINES, 0, R.nLines);
  if (S.dpr < 1.5) {
    gl.uniform2f(u.u_offset, 1 / canvas.width, 1 / canvas.height); gl.uniform1f(u.u_alpha, 0.4);
    gl.drawArrays(gl.LINES, 0, R.nLines);
  }
  if (R.nPts) {
    u = common(P.pts);
    gl.uniform1f(u.u_size, def.lampSize * (canvas.height / 2) / Math.tan(rad(def.pose.fov) / 2));
    gl.uniform1f(u.u_fall, S.fall); gl.uniform1f(u.u_top, def.snowTop || 3);
    gl.bindVertexArray(vao.pts); gl.drawArrays(gl.POINTS, 0, R.nPts);
  }
  if (R.nQuads) {
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    u = common(P.quad);
    gl.uniform3fv(u.u_wfA, C.wfA); gl.uniform3fv(u.u_wfB, C.wfB); gl.uniform1f(u.u_shimmer, S.shimmer);
    gl.bindVertexArray(vao.quad); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, R.nQuads);
  }
  gl.bindVertexArray(null);
}
