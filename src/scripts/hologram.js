// Hero model: a minimal, detailed model of the LanternRow panel block — frosted faces, a fine
// outline, and the real details drawn thin: cornices, panel joints, sills, balconies with
// balusters, a drainpipe, the entrance canopy and steps, the lift room and vents on the roof.
// Hovering a section's window brings up that whole floor.
// WebGL2, no dependencies, no textures, no framebuffers.
//
//  - The geometry and camera below are also imported at build time by
//    src/components/hologram.js to draw the SVG poster, so the poster and the live model
//    always share the same pose (yaw -22°, pitch -12°).
//  - The three lit link windows are real <a> elements in the markup. JS only moves them
//    (transform) to follow the projected windows; without JS they sit at the static pose.
//  - Degrades to the poster when: no WebGL2, shader failure, saveData, context loss.
//  - prefers-reduced-motion: no sweep, sway, drift, flicker or tilt; renders on demand.
//  - Pauses offscreen and in background tabs. 30fps when idle, 60fps while interacting.

import { createOrbit, claimContext, windowShimmer } from './holo-engine.js';

/* ── Geometry (model units: 1 bay = 1.0, origin at the plate centre, +z faces the camera) ── */

export const BLOCK = { w: 4, d: 2, base: 0.35, floors: 5, floorH: 1, parapet: 0.4 };
export const WIN = { w: 0.42, h: 0.56 };
export const POSE = { yaw: -22, pitch: -12, fov: 28, dist: 17, targetY: 2.9 };
// Link windows: front face, right bay (bay 3), floors counted from the bottom (0..4).
export const LINK_SLOTS = [4, 3, 2, 1, 0]; // one floor per section, top → bottom
// Softly lit windows (v1's list, plus two on the visible side face): [face, bay, floor].
const AMBIENT = [['front', 0, 3], ['front', 1, 1], ['front', 2, 2], ['front', 1, 4], ['left', 0, 1], ['left', 1, 3]];
export const MISSING = ['front', 2, 2]; // the dark window on the 404 poster
const SWEEP_TOP = 6.6;

export function geometry() {
  const { w, d, base, floors, floorH, parapet } = BLOCK;
  const X = w / 2, Z = d / 2, top = base + floors * floorH + parapet;
  const lines = []; // per vertex: x y z  nx ny nz  kind   (0 outline, 1 ground, 2 lamp, 3 detail)
  const S = Math.SQRT1_2;
  const seg = (a, b, n, kind = 0) => { lines.push(...a, ...n, kind, ...b, ...n, kind); };
  const F = [0, 0, 1], B = [0, 0, -1], L = [-1, 0, 0], R = [1, 0, 0], U = [0, 1, 0];

  // 12 box edges (horizontal ones take their side face's normal; verticals average two faces)
  for (const y of [base, top]) {
    seg([-X, y, Z], [X, y, Z], F); seg([-X, y, -Z], [X, y, -Z], B);
    seg([-X, y, -Z], [-X, y, Z], L); seg([X, y, -Z], [X, y, Z], R);
  }
  seg([-X, base, Z], [-X, top, Z], [-S, 0, S]); seg([X, base, Z], [X, top, Z], [S, 0, S]);
  seg([-X, base, -Z], [-X, top, -Z], [-S, 0, -S]); seg([X, base, -Z], [X, top, -Z], [S, 0, -S]);
  const roofY = base + floors * floorH;
  // plinth band and ground line on the visible faces
  seg([-X, base + 0.14, Z], [X, base + 0.14, Z], F, 3); seg([-X, base + 0.14, -Z], [-X, base + 0.14, Z], L, 3); seg([X, base + 0.14, -Z], [X, base + 0.14, Z], R, 3);
  // floor slabs: a thin cornice on every floor (front + both sides)
  for (let f = 1; f <= floors; f++) {
    const y = base + f * floorH;
    seg([-X, y, Z], [X, y, Z], F, f === floors ? 0 : 3);
    seg([-X, y, -Z], [-X, y, Z], L, 3); seg([X, y, -Z], [X, y, Z], R, 3);
  }
  // panel joints: bays on the front, one joint on each side
  for (const x of [-1, 0, 1]) seg([x, base, Z], [x, roofY, Z], F, 3);
  seg([-X, base, 0], [-X, roofY, 0], L, 3); seg([X, base, 0], [X, roofY, 0], R, 3);
  // parapet: inner roof edge and a coping line
  seg([-X + 0.08, top, Z - 0.08], [X - 0.08, top, Z - 0.08], U, 3); seg([-X + 0.08, top, -Z + 0.08], [-X + 0.08, top, Z - 0.08], U, 3);
  seg([-X, top - 0.08, Z], [X, top - 0.08, Z], F, 3);
  // balconies on bay 0, floors 1..4: slab, rail and balusters
  for (let f = 1; f <= 4; f++) {
    const y0 = base + f * floorH, y1 = y0 + 0.32, x0 = -X + 0.08, x1 = -X + 0.92, z1 = Z + 0.3;
    seg([x0, y0, z1], [x1, y0, z1], F, 0); seg([x0, y0, Z], [x0, y0, z1], L, 3); seg([x1, y0, Z], [x1, y0, z1], R, 3);
    seg([x0, y1, z1], [x1, y1, z1], F, 3); seg([x0, y1, Z], [x0, y1, z1], L, 3); seg([x1, y1, Z], [x1, y1, z1], R, 3);
    for (let k = 0; k <= 6; k++) { const x = x0 + (k / 6) * (x1 - x0); seg([x, y0, z1], [x, y1, z1], F, 3); }
  }
  // drainpipe at the front-right corner, with brackets
  const dp = [X - 0.07, Z + 0.07];
  seg([dp[0], 0.05, dp[1]], [dp[0], top - 0.05, dp[1]], F, 3);
  for (let f = 0; f <= floors; f++) { const y = base + f * floorH + 0.5; if (y < top) seg([dp[0] - 0.06, y, dp[1]], [dp[0] + 0.06, y, dp[1]], F, 3); }
  // roof: lift room, two vent stacks, an antenna
  const box = (x0, x1, z0, z1, y0, y1, kind = 3) => {
    for (const y of [y0, y1]) { seg([x0, y, z1], [x1, y, z1], F, kind); seg([x0, y, z0], [x1, y, z0], B, kind); seg([x0, y, z0], [x0, y, z1], L, kind); seg([x1, y, z0], [x1, y, z1], R, kind); }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) seg([x, y0, z], [x, y1, z], F, kind);
  };
  box(0.35, 1.25, -0.6, 0.25, top, top + 0.42);
  box(-1.6, -1.42, -0.5, -0.32, top, top + 0.26); box(-0.5, -0.32, -0.5, -0.32, top, top + 0.26);
  seg([-1.1, top, 0.3], [-1.1, top + 0.62, 0.3], F, 3);
  seg([-1.3, top + 0.52, 0.3], [-0.9, top + 0.52, 0.3], F, 3); seg([-1.22, top + 0.4, 0.3], [-0.98, top + 0.4, 0.3], F, 3);
  // entrance: door, canopy (a small slab), two steps
  const dx0 = -0.74, dx1 = -0.26, dy1 = base + 0.8;
  seg([dx0, base, Z], [dx0, dy1, Z], F); seg([dx1, base, Z], [dx1, dy1, Z], F); seg([dx0, dy1, Z], [dx1, dy1, Z], F);
  seg([-0.5, base, Z], [-0.5, dy1, Z], F, 3);
  box(-0.9, -0.1, Z, Z + 0.32, base + 0.9, base + 0.96);
  box(-0.86, -0.14, Z, Z + 0.36, 0.0, base * 0.5); box(-0.8, -0.2, Z, Z + 0.22, base * 0.5, base);
  // the ground: a pavement rectangle around the block (no plate, no rings)
  const gx = X + 0.9, gz0 = -Z - 0.7, gz1 = Z + 1.3;
  seg([-gx, 0, gz1], [gx, 0, gz1], U, 1); seg([-gx, 0, gz0], [gx, 0, gz0], U, 1);
  seg([-gx, 0, gz0], [-gx, 0, gz1], U, 1); seg([gx, 0, gz0], [gx, 0, gz1], U, 1);
  seg([-X - 0.25, 0, Z + 0.25], [X + 0.25, 0, Z + 0.25], U, 3); // kerb along the facade
  // lamp post (a real object in the map), with a short arm
  const lp = [-2.75, 0, 1.0];
  seg(lp, [lp[0], 3.2, lp[2]], F, 2);
  seg([lp[0], 3.2, lp[2]], [lp[0] + 0.34, 3.3, lp[2]], F, 2);
  seg([lp[0] + 0.34, 3.3, lp[2]], [lp[0] + 0.42, 3.2, lp[2]], F, 2);
  const lamp = [lp[0] + 0.42, 3.14, lp[2]];

  // windows (instances)
  const windows = [];
  const faces = { front: [0, 0, 1], left: [-1, 0, 0], right: [1, 0, 0] };
  const add = (face, bay, floor) => {
    const n = faces[face];
    const y = base + floor * floorH + 0.52;
    const c = face === 'front' ? [-X + bay + 0.5, y, Z + 0.005] : [n[0] * (X + 0.005), y, face === 'left' ? -Z + bay + 0.5 : Z - bay - 0.5];
    const amb = AMBIENT.some(([f, b, fl]) => f === face && b === bay && fl === floor);
    const slot = face === 'front' && bay === 3 ? LINK_SLOTS.indexOf(floor) : -1;
    windows.push({ c, n, face, bay, floor, state: slot >= 0 ? 2 : amb ? 1 : 0, slot,
      missing: face === MISSING[0] && bay === MISSING[1] && floor === MISSING[2] });
  };
  for (let f = 0; f < floors; f++) for (let b = 0; b < 4; b++) if (!(f === 0 && b === 1)) add('front', b, f);
  for (const face of ['left', 'right']) for (let f = 0; f < floors; f++) for (let b = 0; b < 2; b++) add(face, b, f);

  // ── solids (x y z  nx ny nz  kind): 0 frosted wall, 1 roof plane ──
  const solids = [];
  const tri = (a, b, c, n, kind) => solids.push(...a, ...n, kind, ...b, ...n, kind, ...c, ...n, kind);
  const quad = (a, b, c, d, n, kind) => { tri(a, b, c, n, kind); tri(a, c, d, n, kind); };
  quad([-X, base, Z], [X, base, Z], [X, top, Z], [-X, top, Z], F, 0);
  quad([X, base, -Z], [-X, base, -Z], [-X, top, -Z], [X, top, -Z], B, 0);
  quad([-X, base, -Z], [-X, base, Z], [-X, top, Z], [-X, top, -Z], L, 0);
  quad([X, base, Z], [X, base, -Z], [X, top, -Z], [X, top, Z], R, 0);
  quad([-X, top, Z], [X, top, Z], [X, top, -Z], [-X, top, -Z], U, 1);
  // window sills: a short ledge under every window
  for (const w of windows) {
    const t = [w.n[2], 0, -w.n[0]], y = w.c[1] - WIN.h / 2 - 0.04, o = 0.05, h = WIN.w / 2 + 0.06;
    const c = [w.c[0] + w.n[0] * o, y, w.c[2] + w.n[2] * o];
    seg([c[0] - t[0] * h, y, c[2] - t[2] * h], [c[0] + t[0] * h, y, c[2] + t[2] * h], w.n, 3);
  }
  return { lines: new Float32Array(lines), windows, solids: new Float32Array(solids), lamp };
}

/* ── Matrices (column-major, like GL) ───────────────────────────────────────────────── */

const rad = (deg) => (deg * Math.PI) / 180;
function mul(a, b) {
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
  let xx = zz, xy = 0, xz = -zx; // up = (0,1,0)
  l = Math.hypot(xx, xy, xz); xx /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}
function rotY(deg) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}

/** Camera for a pose. Negative yaw turns the front face toward the right (left side visible). */
export function camera({ yaw = POSE.yaw, pitch = POSE.pitch, aspect = 1 } = {}) {
  const p = rad(-pitch);
  const eye = [0, POSE.targetY + POSE.dist * Math.sin(p), POSE.dist * Math.cos(p)];
  const viewProj = mul(perspective(POSE.fov, aspect, 1, 60), lookAt(eye, [0, POSE.targetY, 0]));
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

/** Model-space rotation only (for normals). */
export const rotateY = (deg, v) => {
  const c = Math.cos(rad(-deg)), s = Math.sin(rad(-deg));
  return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
};

/* ── Shaders ───────────────────────────────────────────────────────────────────────── */

const HEAD = `#version 300 es
precision highp float;
uniform mat4 u_viewProj; uniform mat4 u_model; uniform float u_time; uniform float u_scanT;
uniform float u_sweepY; uniform vec3 u_camPos; uniform vec3 u_lineCol;
`;
const SCAN = `float scanAt(float y){ return smoothstep(0.35, 0.5, fract((y - u_scanT * 0.15) * 4.0)); }
float bandAt(float y){ return smoothstep(0.08, 0.0, abs(y - u_sweepY)); }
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
uniform float u_flick; uniform float u_alpha; uniform vec3 u_snow; uniform vec2 u_floor; uniform vec3 u_amber;
in vec3 v_world; in vec3 v_model; in vec3 v_n; in float v_kind;
out vec4 o;
vec3 thinFilm(float cosT){
  float ph = fract(0.35 + 0.9 * (1.0 - cosT) + 0.04 * u_time);
  vec3 c = ph < 0.5 ? mix(u_filmA, u_filmB, ph * 2.0) : mix(u_filmB, u_filmC, (ph - 0.5) * 2.0);
  return mix(u_lineCol, c, 0.28);
}
void main(){
  bool plate = v_kind > 0.5 && v_kind < 1.5;
  if (!plate && v_model.y > u_sweepY) discard;
  vec3 V = normalize(u_camPos - v_world);
  vec3 N = normalize(v_n);
  float a;
  vec3 col;
  if (plate) {
    col = u_lineCol;
    a = 0.16;
  } else {
    col = thinFilm(abs(dot(N, V)));
    float depth = clamp(dot(V, N) * 0.5 + 0.5, 0.35, 1.0);
    bool detail = v_kind > 2.5;
    a = (detail ? 0.2 : 0.5) * depth;
    a += bandAt(v_model.y) * (detail ? 0.6 : 1.2);
    // the hovered section's floor comes forward
    float onFloor = u_floor.y * (1.0 - smoothstep(0.42, 0.6, abs(v_model.y - u_floor.x)));
    a *= 1.0 + 1.6 * onFloor; col = mix(col, u_amber, 0.45 * onFloor);
  }
  a = min(a * u_flick * u_alpha, 1.0);
  o = vec4(col * a, a);
}`;
const SOLID_VS = HEAD + `
in vec3 a_pos; in vec4 a_n;
out vec3 v_world; out vec3 v_model; out vec3 v_n; out float v_kind;
void main(){
  vec4 w = u_model * vec4(a_pos, 1.0);
  v_world = w.xyz; v_model = a_pos; v_n = mat3(u_model) * a_n.xyz; v_kind = a_n.w;
  gl_Position = u_viewProj * w;
}`;
const SOLID_FS = HEAD + SCAN + `
uniform vec3 u_snow; uniform vec3 u_amber; uniform float u_light; uniform vec2 u_floor;
in vec3 v_world; in vec3 v_model; in vec3 v_n; in float v_kind;
out vec4 o;
void main(){
  if (v_model.y > u_sweepY) discard;
  vec3 V = normalize(u_camPos - v_world);
  vec3 N = normalize(v_n);
  float facing = dot(N, V);
  if (facing < 0.0) discard;
  vec3 col; float a;
  if (v_kind < 0.5) {                                   // frosted wall: soft, brighter at the rim and towards the top
    float fres = pow(1.0 - facing, 2.0);
    float up = clamp(v_model.y / 6.0, 0.0, 1.0);
    col = mix(u_lineCol, u_snow, 0.2 + 0.3 * up);
    a = (0.05 + 0.12 * fres + 0.04 * up) * u_light;
    float onFloor = u_floor.y * (1.0 - smoothstep(0.45, 0.55, abs(v_model.y - u_floor.x)));
    col = mix(col, u_amber, 0.6 * onFloor); a += 0.07 * onFloor;
  } else {                                              // roof plane
    col = mix(u_lineCol, u_snow, 0.5); a = 0.10 * u_light;
  }
  o = vec4(col * a, a);
}`;
const WIN_VS = HEAD + `
in vec2 a_corner; in vec3 a_center; in vec3 a_normal; in float a_state; in vec3 a_dyn;
out vec2 v_uv; out float v_lit; out float v_ambient; out float v_isLink; out float v_y; out float v_hover; out float v_face; out vec3 v_seed;
void main(){
  v_seed = a_center;
  vec3 t = vec3(a_normal.z, 0.0, -a_normal.x);
  vec3 p = a_center + t * a_corner.x * ${WIN.w.toFixed(2)} + vec3(0.0, a_corner.y * ${WIN.h.toFixed(2)}, 0.0);
  vec4 w = u_model * vec4(p, 1.0);
  v_uv = a_corner + 0.5; v_y = p.y;
  v_lit = a_dyn.x; v_hover = a_dyn.y;
  v_ambient = a_state > 0.5 && a_state < 1.5 ? a_dyn.z : 0.0;
  v_isLink = a_state > 1.5 ? a_dyn.z : 0.0;
  vec3 N = mat3(u_model) * a_normal;
  v_face = dot(N, normalize(u_camPos - w.xyz));
  gl_Position = u_viewProj * w;
}`;
const WIN_FS = HEAD + SCAN + windowShimmer + `
uniform vec3 u_amber; uniform vec3 u_ice;
in vec2 v_uv; in float v_lit; in float v_ambient; in float v_isLink; in float v_y; in float v_hover; in float v_face; in vec3 v_seed;
out vec4 o;
void main(){
  if (v_y > u_sweepY) discard;
  vec2 px = fwidth(v_uv);
  vec2 e = min(v_uv, 1.0 - v_uv) / max(px, vec2(1e-4));
  float frame = 1.0 - smoothstep(0.6, 1.4, min(e.x, e.y));
  float mw = max(0.03, px.x * 0.9);
  float mull = max((1.0 - smoothstep(mw * 0.6, mw, abs(v_uv.x - 0.5))) * step(0.38, v_uv.y),
                   1.0 - smoothstep(mw * 0.6 * 0.75, mw * 0.75, abs(v_uv.y - 0.38)));
  float full = max(v_lit, v_isLink);
  float on = max(full, v_ambient);
  float k = mix(0.5, 1.0, full / max(on, 1e-3));            // ambient = dim warm, lit = full amber
  vec3 lit = shimmer(u_amber, v_seed) * k * (0.74 + 0.26 * v_uv.y) * (1.0 + 0.12 * v_hover);
  vec3 col = mix(u_ice, lit, smoothstep(0.0, 0.2, on));      // a fading lamp dims, it doesn't turn grey
  float back = v_face < 0.0 ? 0.35 : 1.0;
  float a = mix((0.06 + frame * 0.13) * back, mix(0.8, 0.94, full / max(on, 1e-3)) * mix(back, 1.0, on), on);
  a *= 1.0 - mull * on * 0.8;
  a += bandAt(v_y) * 0.25 * (1.0 - on);
  o = vec4(col * a, a);
}`;
const LAMP_VS = HEAD + `
uniform float u_size; in vec3 a_pos; out float v_y;
void main(){ v_y = a_pos.y; gl_Position = u_viewProj * u_model * vec4(a_pos, 1.0); gl_PointSize = u_size / gl_Position.w; }`;
const LAMP_FS = HEAD + SCAN + `
uniform vec3 u_amber; in float v_y; out vec4 o;
void main(){
  if (v_y > u_sweepY) discard;
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.26, 0.34, r);
  float halo = (1.0 - smoothstep(0.3, 1.0, r)) * 0.22;
  float a = core * 0.95 + halo * (1.0 - core);
  o = vec4(u_amber * a, a);
}`;

/* ── Runtime ───────────────────────────────────────────────────────────────────────── */

const FALLBACK = {
  '--holo-line': '#A9D6DF', '--holo-film-a': '#9FC9E8', '--holo-film-b': '#C9B8E6', '--holo-film-c': '#E9D3A8',
  '--holo-window-lit': '#F2B661', '--holo-window-off': '#1E2839', '--c-accent': '#F2B661',
  '--holo-window-film-a': '#F4A988', '--holo-window-film-b': '#E8BFA6', '--holo-snow': '#E4ECF5',
};
function parseColor(str, fallback) {
  const s = (str || '').trim() || fallback;
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) {
    let h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  }
  m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  return m ? [m[1], m[2], m[3]].map((v) => Number(v) / 255) : parseColor(fallback, '#ffffff');
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export function mountHologram(root) {
  if (!root || root.__holo || typeof window === 'undefined') return;
  root.__holo = true;
  const canvas = root.querySelector('canvas');
  const stage = root.querySelector('.holo__stage') || root;
  const hint = root.querySelector('.holo__hint');
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const touchMQ = matchMedia('(hover: none)');
  const deskMQ = matchMedia('(min-width: 720px)');
  const setHint = () => {
    if (!hint) return;
    const key = reduceMQ.matches ? 'hintReduced' : touchMQ.matches ? 'hintTouch' : 'hint';
    hint.textContent = hint.dataset[key] || hint.textContent;
  };
  if (!canvas || navigator.connection?.saveData) return; // poster only
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1));
  requestAnimationFrame(() => idle(() => start(), { timeout: 600 }));

  function start() {
    let gl;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'low-power' });
    } catch { gl = null; }
    if (!gl) return;
    claimContext({ evictable: false, near: true, lastSeen: 0 });

    const compile = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn('[hologram]', gl.getProgramInfoLog(p));
        return null;
      }
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p, u, a: (name) => gl.getAttribLocation(p, name) };
    };
    const P = { lines: compile(LINES_VS, LINES_FS), solid: compile(SOLID_VS, SOLID_FS), win: compile(WIN_VS, WIN_FS), lamp: compile(LAMP_VS, LAMP_FS) };
    if (!P.lines || !P.solid || !P.win || !P.lamp) return;

    const G = geometry();
    const buf = (data, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
    const attr = (prog, name, size, stride, offset, divisor = 0) => {
      const loc = prog.a(name); if (loc < 0) return;
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
      if (divisor) gl.vertexAttribDivisor(loc, divisor);
    };
    // VAOs
    const vaoLines = gl.createVertexArray(); gl.bindVertexArray(vaoLines);
    buf(G.lines); attr(P.lines, 'a_pos', 3, 7, 0); attr(P.lines, 'a_n', 4, 7, 3);
    const lineCount = G.lines.length / 7;
    const vaoSolid = gl.createVertexArray(); gl.bindVertexArray(vaoSolid);
    buf(G.solids); attr(P.solid, 'a_pos', 3, 7, 0); attr(P.solid, 'a_n', 4, 7, 3);
    const solidCount = G.solids.length / 7;
    const N = G.windows.length;
    const vaoWin = gl.createVertexArray(); gl.bindVertexArray(vaoWin);
    buf(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5])); attr(P.win, 'a_corner', 2, 2, 0);
    const inst = new Float32Array(N * 7);
    G.windows.forEach((w, i) => inst.set([...w.c, ...w.n, w.state], i * 7));
    buf(inst); attr(P.win, 'a_center', 3, 7, 0, 1); attr(P.win, 'a_normal', 3, 7, 3, 1); attr(P.win, 'a_state', 1, 7, 6, 1);
    const dyn = new Float32Array(N * 3);
    const dynBuf = buf(dyn, gl.DYNAMIC_DRAW); attr(P.win, 'a_dyn', 3, 3, 0, 1);
    const vaoLamp = gl.createVertexArray(); gl.bindVertexArray(vaoLamp);
    buf(new Float32Array(G.lamp)); attr(P.lamp, 'a_pos', 3, 3, 0);
    gl.bindVertexArray(null);

    // colours from CSS custom properties
    const cs = getComputedStyle(root);
    const col = (name) => parseColor(cs.getPropertyValue(name), FALLBACK[name]);
    const C = {
      snow: col('--holo-snow'), light: parseFloat(cs.getPropertyValue('--holo-solid')) || 1,
      line: col('--holo-line'), a: col('--holo-film-a'), b: col('--holo-film-b'), c: col('--holo-film-c'),
      amber: parseColor(cs.getPropertyValue('--holo-window-lit') || cs.getPropertyValue('--c-accent'), FALLBACK['--holo-window-lit']),
      wfA: parseColor(cs.getPropertyValue('--holo-window-film-a'), FALLBACK['--holo-window-film-a']),
      wfB: parseColor(cs.getPropertyValue('--holo-window-film-b'), FALLBACK['--holo-window-film-b']),
    };
    // Re-read colours when the site theme changes (light/dark toggle).
    document.addEventListener('themechange', () => {
      const cs2 = getComputedStyle(root);
      const c2 = (name) => parseColor(cs2.getPropertyValue(name), FALLBACK[name]);
      Object.assign(C, { snow: c2('--holo-snow'), light: parseFloat(cs2.getPropertyValue('--holo-solid')) || 1, line: c2('--holo-line'), a: c2('--holo-film-a'), b: c2('--holo-film-b'), c: c2('--holo-film-c'),
        amber: parseColor(cs2.getPropertyValue('--holo-window-lit') || cs2.getPropertyValue('--c-accent'), FALLBACK['--holo-window-lit']),
        wfA: parseColor(cs2.getPropertyValue('--holo-window-film-a'), FALLBACK['--holo-window-film-a']),
        wfB: parseColor(cs2.getPropertyValue('--holo-window-film-b'), FALLBACK['--holo-window-film-b']) });
      try { kick(); } catch {}
    });

    // links ↔ windows
    const links = [...root.querySelectorAll('.holo__link')];
    const linkWin = links.map((_, i) => G.windows.findIndex((w) => w.slot === i));
    const hoverT = new Float32Array(N), hover = new Float32Array(N), lit = new Float32Array(N);
    const build = new Float32Array(N), passAt = new Float64Array(N).fill(-1);
    const visited = new Set();
    links.forEach((a, i) => {
      const wi = linkWin[i]; if (wi < 0) return;
      const on = () => { hoverT[wi] = 1; kick(); }, off = () => { hoverT[wi] = visited.has(wi) ? 0.5 : 0; kick(); };
      a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off);
      a.addEventListener('focus', on); a.addEventListener('blur', off);
      a.addEventListener('click', () => { visited.add(wi); });
    });

    // state
    let reduce = reduceMQ.matches;
    let W = 0, H = 0, dpr = 1, lost = false, live = false;
    let visible = true, pageVisible = !document.hidden, raf = 0, frameNo = 0, lastNow = 0, lastPointer = -1e9;
    let slowCount = 0, degraded = false, nextDip = 9000 + Math.random() * 5000, dipUntil = 0;
    let sweepStart = -1, scanT = 0, clock = 0;
    const spring = { yaw: 0, vy: 0, pitch: 0, vp: 0 };
    let ptr = null, tapUntil = 0, tapPt = null, tilt = { x: 0, y: 0 }, swayT = 0;
    // Drag to turn the building (yaw ±60° with a soft rubber band, pitch ±10°); springs back on release.
    const orbit = createOrbit(stage, { classTarget: root, reduce: () => reduce, onInput: () => { lastPointer = performance.now(); kick(); } });
    let mvp = null, centres = new Float32Array(N * 2);
    const stats = { frames: 0, jsMs: 0, maxJsMs: 0 };
    root.__holoStats = stats;

    const resize = () => {
      const r = stage.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.25 : 1.5);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      kick();
    };
    new ResizeObserver(resize).observe(stage);

    // pointer over the hero (not only the canvas)
    const area = root.closest('.hero') || root.parentElement || root;
    area.addEventListener('pointermove', (e) => {
      const sr = canvas.getBoundingClientRect();
      ptr = { x: e.clientX - sr.left, y: e.clientY - sr.top };
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        const ar = area.getBoundingClientRect();
        tilt.x = Math.max(-1, Math.min(1, ((e.clientX - ar.left) / ar.width) * 2 - 1));
        tilt.y = Math.max(-1, Math.min(1, ((e.clientY - ar.top) / ar.height) * 2 - 1));
      } else ptr = null;
      lastPointer = performance.now(); kick();
    }, { passive: true });
    area.addEventListener('pointerleave', () => { ptr = null; tilt.x = tilt.y = 0; lastPointer = performance.now(); kick(); });
    // tap / click on the stage: link windows behave as links; elsewhere lights windows near the tap
    stage.addEventListener('click', (e) => {
      if (!mvp) return;
      const sr = canvas.getBoundingClientRect(), x = e.clientX - sr.left, y = e.clientY - sr.top;
      const half = (W / 9) * WIN.w * 0.5 + 8;
      for (let i = 0; i < links.length; i++) {
        const wi = linkWin[i]; if (wi < 0) continue;
        if (Math.abs(centres[wi * 2] - x) < half && Math.abs(centres[wi * 2 + 1] - y) < half * 1.33) { links[i].click(); return; }
      }
      tapPt = { x, y }; tapUntil = performance.now() + 1200; lastPointer = performance.now(); kick();
    });

    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }, { threshold: 0 }).observe(root);
    document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; if (pageVisible) kick(); });
    reduceMQ.addEventListener?.('change', () => { reduce = reduceMQ.matches; if (live) setHint(); kick(); });
    touchMQ.addEventListener?.('change', () => { if (live) setHint(); });
    addEventListener('scroll', () => { if (!reduce) kick(); }, { passive: true });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0;
      root.classList.remove('is-live'); links.forEach((a) => { a.style.transform = ''; });
      if (hint) hint.textContent = hint.dataset.hintReduced || hint.textContent;
    });

    function kick() {
      if (raf || lost || sweepStart < 0 || !visible || !pageVisible || !W) return;
      lastNow = 0;
      raf = requestAnimationFrame(frame);
    }

    function frame(now) {
      raf = 0;
      if (lost || !visible || !pageVisible) return;
      const sweeping = !reduce && sweepStart >= 0 && now - sweepStart < 2400;
      const fast = !degraded && (sweeping || orbit.dragging || orbit.settling || now - lastPointer < 1500);
      const loop = !reduce || sweeping;
      frameNo++;
      if (loop && !fast && frameNo & 1 && lastNow) { raf = requestAnimationFrame(frame); return; } // idle: 30fps
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 1 / 60;
      if (fast && lastNow && !sweeping) { slowCount = now - lastNow > 24 ? slowCount + 1 : 0; if (slowCount >= 30) degraded = true; }
      lastNow = now;
      const t0 = performance.now();
      update(now, dt);
      draw();
      const ms = performance.now() - t0;
      stats.frames++; stats.jsMs += (ms - stats.jsMs) * 0.05; stats.maxJsMs = Math.max(stats.maxJsMs, ms); stats.degraded = degraded;
      if (!live) { live = true; root.classList.add('is-live'); setHint(); }
      if (loop || windowsAnimating || orbit.dragging || orbit.settling) raf = requestAnimationFrame(frame);
    }

    let windowsAnimating = false;
    function update(now, dt) {
      clock += dt;
      const motion = !reduce;
      // build sweep
      let sweepY = 99;
      if (sweepStart >= 0 && motion) {
        const p = Math.min(1, (now - sweepStart) / 2200);
        sweepY = p < 1 ? -0.05 + easeOut(p) * (SWEEP_TOP + 0.05) : 99;
      } else if (sweepStart < 0) sweepY = -1;
      if (motion && !degraded) scanT += dt;
      // pose
      let tx = 0, ty = 0;
      if (motion && !orbit.dragging) { tx = 12 * tilt.x; ty = 5 * tilt.y; }
      orbit.step(dt);
      if (motion && !orbit.dragging) swayT += dt;
      const k = 60, c = 2 * Math.sqrt(60);
      spring.vy += (k * (tx - spring.yaw) - c * spring.vy) * dt; spring.yaw += spring.vy * dt;
      spring.vp += (k * (ty - spring.pitch) - c * spring.vp) * dt; spring.pitch += spring.vp * dt;
      if (!motion) { spring.yaw = spring.pitch = spring.vy = spring.vp = 0; }
      let yaw = POSE.yaw + spring.yaw - orbit.yaw;
      if (motion) {
        yaw += 9 * Math.sin((swayT * Math.PI * 2) / 26);
        const hr = (root.closest('.hero') || root).getBoundingClientRect();
        yaw += Math.min(1, Math.max(0, -hr.top / Math.max(1, hr.height))) * 10;
      }
      const cam = camera({ yaw, pitch: POSE.pitch - spring.pitch - orbit.pitch, aspect: W / H });
      mvp = cam.mvp;
      // flicker (lines only)
      let flick = 1;
      if (motion) {
        const h = Math.sin(Math.floor(clock * 7) * 12.9898) * 43758.5453;
        flick = 1 - 0.03 * (h - Math.floor(h));
        if (now > nextDip) { dipUntil = now + 60; nextDip = now + 9000 + Math.random() * 5000; }
        if (now < dipUntil) flick *= 0.85;
      }
      // windows: project centres, pointer light (timer switch), hover, build-in
      const p = tapUntil > now ? tapPt : ptr;
      windowsAnimating = false;
      for (let i = 0; i < N; i++) {
        const w = G.windows[i];
        const s = project(mvp, w.c);
        const x = s[0] * W, y = s[1] * H;
        centres[i * 2] = x; centres[i * 2 + 1] = y;
        const target = p ? smooth(140, 40, Math.hypot(x - p.x, y - p.y)) : 0;
        if (!motion) lit[i] = target > 0.5 ? 1 : 0;
        else if (target > lit[i]) lit[i] = Math.min(target, lit[i] + dt / 0.18);
        else if (target < lit[i]) lit[i] = Math.max(target, lit[i] - dt / 0.9);
        hover[i] += (hoverT[i] - hover[i]) * Math.min(1, dt * 14);
        if (!motion) hover[i] = hoverT[i];
        const sill = w.c[1] - WIN.h / 2;
        if (passAt[i] < 0 && sweepY >= sill) passAt[i] = now;
        build[i] = passAt[i] < 0 ? 0 : !motion ? 1 : Math.min(1, (now - passAt[i]) / (w.state === 2 ? 180 : 300));
        if (Math.abs(lit[i] - target) > 1e-3 || Math.abs(hover[i] - hoverT[i]) > 1e-3 || build[i] < 1) windowsAnimating = true;
        dyn[i * 3] = lit[i]; dyn[i * 3 + 1] = hover[i]; dyn[i * 3 + 2] = build[i];
      }
      if (p === tapPt && tapUntil > now) windowsAnimating = true;
      // DOM link labels follow their windows (desktop layout only)
      if (deskMQ.matches) links.forEach((a, i) => {
        const wi = linkWin[i]; if (wi < 0) return;
        a.style.transform = `translate3d(${centres[wi * 2].toFixed(1)}px, ${centres[wi * 2 + 1].toFixed(1)}px, 0) translateY(-50%)`;
      });
      else links.forEach((a) => { a.style.transform = ''; });
      // which section floor is hovered (the strongest hovered link window)
      let floorY = 0, floorK = 0;
      links.forEach((_, li) => { const wi = linkWin[li]; if (wi >= 0 && hover[wi] > floorK) { floorK = hover[wi]; floorY = G.windows[wi].c[1] - 0.02; } });
      U = { cam, sweepY, flick, floorY, floorK: Math.min(1, floorK) };
    }

    let U = null;
    const setCommon = (prog) => {
      const u = prog.u;
      gl.useProgram(prog.p);
      gl.uniformMatrix4fv(u.u_viewProj, false, U.cam.viewProj);
      gl.uniformMatrix4fv(u.u_model, false, U.cam.model);
      if (u.u_time) gl.uniform1f(u.u_time, reduce ? 0 : clock);
      if (u.u_scanT) gl.uniform1f(u.u_scanT, scanT);
      gl.uniform1f(u.u_sweepY, U.sweepY);
      if (u.u_camPos) gl.uniform3fv(u.u_camPos, U.cam.eye);
      if (u.u_lineCol) gl.uniform3fv(u.u_lineCol, C.line);
      return u;
    };
    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      // 1. frosted faces (soft, premultiplied)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      let su = setCommon(P.solid);
      gl.uniform3fv(su.u_snow, C.snow); gl.uniform3fv(su.u_amber, C.amber);
      gl.uniform1f(su.u_light, C.light); gl.uniform2f(su.u_floor, U.floorY, U.floorK);
      gl.bindVertexArray(vaoSolid); gl.drawArrays(gl.TRIANGLES, 0, solidCount);
      gl.blendFunc(gl.ONE, gl.ONE);
      // 2. lines (+ a half-pixel offset pass at low DPR for density)
      let u = setCommon(P.lines);
      gl.uniform3fv(u.u_filmA, C.a); gl.uniform3fv(u.u_filmB, C.b); gl.uniform3fv(u.u_filmC, C.c);
      gl.uniform1f(u.u_flick, U.flick); gl.uniform3fv(u.u_snow, C.snow);
      gl.uniform2f(u.u_floor, U.floorY, U.floorK); gl.uniform3fv(u.u_amber, C.amber);
      gl.bindVertexArray(vaoLines);
      gl.uniform2f(u.u_offset, 0, 0); gl.uniform1f(u.u_alpha, 1);
      gl.drawArrays(gl.LINES, 0, lineCount);
      if (dpr < 1.5) {
        gl.uniform2f(u.u_offset, 1 / canvas.width, 1 / canvas.height); gl.uniform1f(u.u_alpha, 0.4);
        gl.drawArrays(gl.LINES, 0, lineCount);
      }
      // 3. lamp sprite
      u = setCommon(P.lamp);
      gl.uniform3fv(u.u_amber, C.amber);
      gl.uniform1f(u.u_size, 0.12 * 3 * (canvas.height / 2) / Math.tan((POSE.fov * Math.PI) / 360));
      gl.bindVertexArray(vaoLamp); gl.drawArrays(gl.POINTS, 0, 1);
      // 4. windows: solid, normal blending, depth-tested
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      u = setCommon(P.win);
      gl.uniform3fv(u.u_amber, C.amber); gl.uniform3fv(u.u_ice, C.line);
      gl.uniform3fv(u.u_wfA, C.wfA); gl.uniform3fv(u.u_wfB, C.wfB); gl.uniform1f(u.u_shimmer, reduce ? 0 : 1);
      gl.bindVertexArray(vaoWin);
      gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      gl.bindVertexArray(null);
    }

    // First frame after fonts (so headline and hologram arrive together), then the sweep.
    const fonts = document.fonts?.ready || Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      resize();
      sweepStart = performance.now();
      if (reduce) sweepStart = 0;
      kick();
    });
  }
}
