// Knowledge graph: a small force simulation drawn on a 2D canvas (Obsidian-style graph view).
// Data comes from <script type="application/json" data-kgraph-data>, built from content at build time.
// Branches (groups, the interests cluster, skills with `parts`) open and close: their children grow
// out of the parent and fold back into it. A click on a skill or sub-skill opens a small detail card.
// Zero dependencies. Pauses offscreen; respects prefers-reduced-motion; re-reads colours on theme change.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// Visual size per node (world units ≈ CSS px at zoom 1).
const RADIUS = { centre: 9, group: 9, project: 7.5, course: 5, interest: 2.6, part: 2.6, area: 7.5 };
const SKILL_R = [0, 3.4, 4.2, 5.2, 6.6]; // by tier: Explored → Use regularly
// Spring length: parent → child by the child's kind, other links by kind pair.
const CHILD_DIST = { group: 105, skill: 66, part: 46, interest: 50 };
const DIST = {
  'skill-project': 125, 'skill-course': 70, 'skill-skill': 82, 'skill-part': 96, 'interest-project': 150,
  'centre-project': 170, 'centre-course': 170, 'group-project': 175, 'group-course': 130,
  'skill-area': 92, 'part-area': 78, 'area-area': 96, 'area-project': 112, 'centre-area': 170, 'area-interest': 150,
};
// When labels show at rest: lower = earlier (by zoom).
const LABEL_AT = { centre: 0, group: 0, project: 0, course: 0.25, skill: 0, interest: 0.3, part: 0.25, area: 0 };
// Kind order for edge-type keys ("group-skill", not "skill-group").
const ORDER = { centre: 0, group: 1, skill: 2, part: 3, area: 4, interest: 5, project: 6, course: 7 };
// Position along a knowledge chain (tool → area → next area → project); used to trace a whole path.
const RANK = { part: 0, course: 0, interest: 0, skill: 0.5, project: 3 };
const FILTER_OF = { skill: 'skill', part: 'skill', area: 'area', project: 'project', course: 'course', interest: 'interest' };

function parseColour(ctx, value, fallback) {
  ctx.fillStyle = '#000';
  ctx.fillStyle = value || fallback;
  const v = ctx.fillStyle;
  if (v.startsWith('#')) {
    const n = parseInt(v.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = v.match(/[\d.]+/g);
  return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
}
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a, 0, 1).toFixed(3)})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const luminance = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

// Tiny seeded random so the first layout is the same on every load.
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function mountGraph(el) {
  if (!el || el.dataset.kgraphReady) return;
  const canvas = el.querySelector('canvas');
  const dataEl = el.querySelector('[data-kgraph-data]');
  if (!canvas || !dataEl || !canvas.getContext) return;
  let data;
  try { data = JSON.parse(dataEl.textContent); } catch { return; }
  el.dataset.kgraphReady = '1';

  const ctx = canvas.getContext('2d');
  const live = el.querySelector('[data-kgraph-live]');
  const resetBtn = el.querySelector('[data-kgraph-reset]');
  const card = el.querySelector('[data-kgraph-card]');
  const strings = data.strings || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const plural = (() => { try { return new Intl.PluralRules(strings.lang || 'en'); } catch { return { select: (n) => (n === 1 ? 'one' : 'other') }; } })();
  const itemsText = (count) => {
    const forms = strings.items || {};
    return String(forms[plural.select(count)] || forms.other || '{n}').replace('{n}', count);
  };

  /* ── Model ─────────────────────────────────────────────────── */
  const nodes = data.nodes.map((n, i) => ({
    ...n, i,
    r: n.kind === 'skill' ? SKILL_R[n.tier || 1] : RADIUS[n.kind] || 4,
    x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null,
    hl: 1, lab: 0, vis: 1, on: true, phase: i * 2.399,
    base: new Set(), nb: new Set(), children: [], up: null,
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const n of nodes) {
    n.up = n.parent ? byId.get(n.parent) || null : null;
    if (n.up) n.up.children.push(n);
  }
  const baseLinks = data.edges.map(([a, b]) => {
    const s = byId.get(a), t = byId.get(b);
    s.base.add(t); t.base.add(s);
    return { s, t };
  });
  const branches = nodes.filter((n) => n.branch);

  // Which nodes should be on screen: every ancestor open.
  const filters = { skill: true, area: true, project: true, course: true, interest: true };
  const passes = (n) => n.hub ? filters.interest : !FILTER_OF[n.kind] || filters[FILTER_OF[n.kind]];
  function computeOn() {
    for (const n of nodes) {
      let on = passes(n);
      for (let p = n.up; on && p; p = p.up) if ((p.branch && !p.open) || !passes(p)) { on = false; break; }
      n.on = on;
    }
  }
  computeOn();
  for (const n of nodes) n.vis = n.on ? 1 : 0;
  const present = (n) => n.on || n.vis > 0.02;

  // Links actually drawn and simulated. A link to a folded node moves to its nearest visible branch
  // (drawn dashed), so a closed group still shows which projects sit behind it. Sub-skills just hide.
  const edges = new Map();
  function rep(n) {
    if (present(n)) return n;
    if (n.kind === 'part' || !passes(n)) return null;
    let p = n.up;
    while (p && !present(p)) p = p.up;
    return p && p.kind !== 'centre' ? p : null;
  }
  function rebuildEdges() {
    for (const e of edges.values()) e.want = false;
    for (const n of nodes) n.nb.clear();
    for (const { s, t } of baseLinks) {
      const a = rep(s), b = rep(t);
      if (!a || !b || a === b) continue;
      const folded = a !== s || b !== t;
      const key = a.i < b.i ? `${a.i}|${b.i}` : `${b.i}|${a.i}`;
      let e = edges.get(key);
      if (!e) {
        const [x, y] = ORDER[a.kind] <= ORDER[b.kind] ? [a, b] : [b, a];
        const child = a.up === b ? a : b.up === a ? b : null;
        const d = child ? CHILD_DIST[child.kind] || 70 : DIST[`${x.kind}-${y.kind}`] || 110;
        e = { s: a, t: b, d, k: 1, a: folded ? 0 : 1, hl: 0, folded, child };
        edges.set(key, e);
      }
      if (!e.want) e.folded = folded; else e.folded = e.folded && folded;
      e.want = true;
      a.nb.add(b); b.nb.add(a);
    }
    for (const e of edges.values()) {
      if (e.want) e.k = 1 / Math.max(1, Math.min(e.s.nb.size, e.t.nb.size));
    }
  }
  rebuildEdges();

  // The whole path through a node: upwards (tool → area → next area → project) and downwards, along the
  // original links (so a folded branch still counts), skipping the centre and the group rings.
  const rankOf = (n) => (n.kind === 'area' ? n.rank || 1 : RANK[n.kind]);
  const chainCache = new Map();
  function chainOf(n) {
    if (!n) return null;
    if (chainCache.has(n)) return chainCache.get(n);
    const set = new Set([n]);
    const r0 = rankOf(n);
    if (r0 === undefined) { for (const m of n.base) set.add(m); chainCache.set(n, set); return set; }
    const walk = (m, dir) => {
      for (const x of m.base) {
        const rx = rankOf(x);
        if (rx === undefined || set.has(x)) continue;
        if (dir > 0 ? rx > rankOf(m) : rx < rankOf(m)) { set.add(x); walk(x, dir); }
      }
    };
    walk(n, 1); walk(n, -1);
    for (const x of n.base) if (rankOf(x) !== undefined) set.add(x); // direct neighbours always count
    // Honest ends: from a tool (or its sub-skill, or a course that taught it) light up only the projects
    // that tool was really used in — an area like Programming may lead on to Game scripting, but Python
    // was not used in GAGNEX.
    if (r0 < 1) {
      const tools = n.kind === 'skill' ? [n] : n.kind === 'part' ? [n.up] : [...n.base].filter((m) => m.kind === 'skill');
      const used = new Set(tools.flatMap((t) => (t?.usedIn || [])));
      if (n.kind !== 'interest') for (const x of [...set]) if (x.kind === 'project' && !used.has(x.id) && !n.base.has(x)) set.delete(x);
    }
    // …and the other way: a project lights up only the tools that were really used in it (an area such as
    // Game scripting also belongs to Programming, but that does not make Python a GAGNEX tool).
    if (n.kind === 'project') {
      const real = new Set(n.tools || []);
      const keepSkill = (m) => m && real.has(m.id);
      for (const x of [...set]) {
        if (x.kind === 'skill' && !keepSkill(x)) set.delete(x);
        else if (x.kind === 'part' && !keepSkill(x.up)) set.delete(x);
        else if (x.kind === 'course' && ![...x.base].some((m) => m.kind === 'skill' && keepSkill(m))) set.delete(x);
      }
    }
    chainCache.set(n, set);
    return set;
  }

  // First layout: groups on a ring, their skills around them, everything else further out.
  const rand = rng(7);
  const groups = nodes.filter((n) => n.kind === 'group');
  groups.forEach((g, gi) => {
    const a = -Math.PI / 2 + (gi / groups.length) * TAU;
    g.x = Math.cos(a) * 80; g.y = Math.sin(a) * 80;
  });
  for (const n of nodes) {
    if (n.kind === 'centre' || n.kind === 'group') continue;
    if (n.up && n.up.kind !== 'centre' && !n.on) { n.x = n.up.x; n.y = n.up.y; continue; }
    const anchor = n.up && n.up.kind === 'group' ? n.up : [...n.base].find((m) => m.kind === 'group') || [...n.base][0];
    const a = rand() * TAU, d = n.kind === 'interest' ? 60 : 40 + rand() * 40;
    const ax = anchor && anchor.kind !== 'centre' ? anchor.x * 1.6 : 0;
    const ay = anchor && anchor.kind !== 'centre' ? anchor.y * 1.6 : 0;
    n.x = ax + Math.cos(a) * d; n.y = ay + Math.sin(a) * d;
  }

  /* ── Simulation (velocity Verlet, alpha decay as in d3-force) ── */
  const sim = { alpha: 1, alphaMin: 0.002, alphaDecay: 1 - Math.pow(0.002, 1 / 300), alphaTarget: 0, velocityDecay: 0.42 };
  function tick() {
    sim.alpha += (sim.alphaTarget - sim.alpha) * sim.alphaDecay;
    const alpha = sim.alpha;
    const act = nodes.filter(present);
    // Springs
    for (const l of edges.values()) {
      if (!l.want) continue;
      let dx = l.t.x + l.t.vx - l.s.x - l.s.vx, dy = l.t.y + l.t.vy - l.s.y - l.s.vy;
      const len = Math.hypot(dx, dy) || 1e-6;
      const f = ((len - l.d) / len) * alpha * l.k * (l.folded ? 0.35 : 0.9);
      dx *= f; dy *= f;
      const ws = l.t.nb.size / (l.s.nb.size + l.t.nb.size || 1);
      l.t.vx -= dx * ws; l.t.vy -= dy * ws;
      l.s.vx += dx * (1 - ws); l.s.vy += dy * (1 - ws);
    }
    // Charge (n² is fine for ≤ 60 nodes) + soft collision
    for (let i = 0; i < act.length; i++) {
      const a = act[i];
      for (let j = i + 1; j < act.length; j++) {
        const b = act[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = (rand() - 0.5); dy = (rand() - 0.5); d2 = 1; }
        const small = (k) => k === 'interest' || k === 'part';
        const strength = -420 * (small(a.kind) || small(b.kind) ? 0.55 : 1);
        const f = (strength * alpha) / d2;
        a.vx += dx * f; a.vy += dy * f;
        b.vx -= dx * f; b.vy -= dy * f;
        const min = a.r + b.r + (small(a.kind) && small(b.kind) ? 22 : 30), d = Math.sqrt(d2);
        if (d < min) {
          const push = ((min - d) / d) * 0.35;
          a.vx -= dx * push; a.vy -= dy * push;
          b.vx += dx * push; b.vy += dy * push;
        }
        // Labels are wide and short: if two labels would overlap, ease the nodes apart, mostly sideways.
        if (a.lw && b.lw && a.lab > 0.3 && b.lab > 0.3) {
          const ox = (a.lw + b.lw) / 2 + 8 - Math.abs(dx), oy = 26 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            const sx = Math.sign(dx) || 1, sy = Math.sign(dy) || 1;
            if (ox / (a.lw + b.lw) < oy / 26) { a.vx -= sx * ox * 0.06; b.vx += sx * ox * 0.06; }
            else { a.vy -= sy * oy * 0.08; b.vy += sy * oy * 0.08; }
          }
        }
      }
    }
    // Gentle centring (stronger on the centre node so the graph stays put)
    // Pull harder vertically on wide stages, so the layout spreads to the card's shape.
    const aspect = W && H ? clamp(W / H, 0.45, 2.2) : 1; // tall phone stages pull the graph into a column
    for (const n of act) {
      const k = (n.kind === 'centre' ? 0.12 : 0.03) * alpha;
      // wide stages: let the map spread sideways and hold it a little tighter vertically
      n.vx -= (n.x * k) / Math.pow(aspect, aspect > 1.25 ? 2 : 1.5); n.vy -= n.y * k * Math.pow(aspect, aspect > 1.25 ? 1.05 : 0.75);
    }
    for (const n of nodes) {
      if (!present(n)) {
        // Folded nodes wait inside their parent, ready to grow out of it.
        const p = n.up || nodes[0];
        n.x = p.x; n.y = p.y; n.vx = n.vy = 0; continue;
      }
      if (n.fx != null) { n.x = n.fx; n.y = n.fy; n.vx = n.vy = 0; continue; }
      n.vx *= 1 - sim.velocityDecay; n.vy *= 1 - sim.velocityDecay;
      n.x += n.vx; n.y += n.vy;
    }
  }
  const heat = (a = 0.3) => { sim.alpha = Math.max(sim.alpha, a); wake(); };

  /* ── View ─────────────────────────────────────────────────── */
  let W = 0, H = 0, dpr = 1;
  // s = horizontal stretch: on wide stages the map is drawn wider than it is tall (positions only — dots
  // and labels keep their shape), so it fills the frame instead of sitting in a narrow column.
  const view = { x: 0, y: 0, k: 1, s: 1 };      // current
  const goal = { x: 0, y: 0, k: 1, s: 1 };      // eased towards
  let autoFit = true;                     // follow the layout until the visitor zooms/pans
  const toScreen = (n) => [W / 2 + view.x + n.x * view.k * view.s, H / 2 + view.y + n.y * view.k];
  const toWorld = (sx, sy) => [(sx - W / 2 - view.x) / (view.k * view.s), (sy - H / 2 - view.y) / view.k];

  // Zoom and centre that fit these nodes — labels included — into availW × availH screen px.
  // Labels keep their pixel size while dots move with the zoom, so solve it in a few steps.
  function frameOf(list, availW, availH, kMin, kMax, sx = 1) {
    let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
    for (const n of list) { y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); x0 = Math.min(x0, n.x * sx); x1 = Math.max(x1, n.x * sx); }
    let k = clamp(Math.min(availW / ((x1 - x0) || 1), availH / ((y1 - y0) || 1)), kMin, kMax);
    let lo = 0, hi = 0;
    for (let it = 0; it < 4; it++) {
      lo = Infinity; hi = -Infinity;
      for (const n of list) { const h = (n.lw || 40) / 2; lo = Math.min(lo, n.x * sx * k - h); hi = Math.max(hi, n.x * sx * k + h); }
      const kw = k * (availW / ((hi - lo) || 1));
      const next = clamp(Math.min(kw, availH / ((y1 - y0) || 1)), kMin, kMax);
      if (Math.abs(next - k) < 1e-3) break;
      k = next;
    }
    lo = Infinity; hi = -Infinity;
    for (const n of list) { const h = (n.lw || 40) / 2; lo = Math.min(lo, n.x * sx * k - h); hi = Math.max(hi, n.x * sx * k + h); }
    return { k, cx: (lo + hi) / 2, cy: ((y0 + y1) / 2) * k };
  }
  function fit(instant) {
    const on = nodes.filter((n) => n.on);
    if (!on.length) return;
    // Room at the top for the first label line, at the bottom for the hint.
    const m = W < 520 ? 12 : 24, padT = 34, padB = 64;
    const availW = W - m * 2, availH = H - padT - padB - 18;
    // how much wider than tall the frame is, compared with the map: stretch sideways up to 1.75×
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const n of on) { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); }
    const sx = W < 700 ? 1 : clamp((availW / availH) / (((x1 - x0) || 1) / ((y1 - y0) || 1)) * 0.82, 1, 1.75);
    const f = frameOf(on, availW, availH, W < 520 ? 0.28 : 0.4, 1.6, sx);
    goal.k = f.k; goal.s = sx; goal.x = -f.cx; goal.y = -f.cy + (padT - padB) / 2 - 6;
    if (instant) Object.assign(view, goal);
  }

  /* ── Colours and fonts (CSS custom properties, so the theme can flip them) ── */
  let C = {};
  let light = false;
  let font = 'system-ui, sans-serif';
  let labelScale = 1; // grows with the stage width (see resize)
  let mono = 'ui-monospace, monospace';
  // Label widths (screen px at zoom 1) — used to keep labels from colliding and inside the frame.
  function measureLabels() {
    for (const n of nodes) {
      const { size, weight } = labelStyle(n);
      ctx.font = `${weight} ${size}px ${font}`;
      n.lw = Math.ceil(ctx.measureText(n.label || '').width) + 6;
    }
  }
  function readColours() {
    const cs = getComputedStyle(el);
    const get = (name, fb) => parseColour(ctx, cs.getPropertyValue(name).trim(), fb);
    C = {
      bg: get('--c-bg', '#0A0E16'), text: get('--c-text', '#EEE8DC'), muted: get('--c-muted', '#ABB4C2'),
      faint: get('--c-faint', '#8A94A5'), holo: get('--c-holo', '#A9D6DF'), accent: get('--c-accent', '#F2B661'),
      line: get('--c-line', '#222D40'), surface: get('--c-surface', '#111826'),
      blue: get('--c-blue', '#7C9CFF'), silver: get('--c-silver', '#C9D1DC'),
    };
    light = luminance(C.bg) > 0.5;
    font = cs.getPropertyValue('--font-sans').trim() || font;
    mono = cs.getPropertyValue('--font-data').trim() || mono;
    measureLabels();
    // Skill tint by tier: faint → ice. Light theme leans on text colour for contrast.
    C.tiers = [null, mix(C.faint, C.holo, 0.25), mix(C.faint, C.holo, 0.55), mix(C.faint, C.holo, 0.8), C.holo];
    if (light) C.tiers = C.tiers.map((c) => c && mix(c, C.text, 0.35));
    C.part = light ? mix(C.holo, C.text, 0.2) : mix(C.holo, C.text, 0.15);
    C.edge = light ? mix(C.line, C.text, 0.32) : mix(C.line, C.holo, 0.5);
    C.label = mix(C.muted, C.text, light ? 0.45 : 0.35);
    for (const n of nodes) n.tw = 0;
    draw();
  }

  /* ── Interaction state ───────────────────────────────────── */
  let hover = null;          // node under the pointer
  let selected = null;       // tapped / keyboard-chosen node (sticks)
  let carded = null;         // node shown in the detail card
  let engaged = false;       // clicked/focused, so plain wheel may zoom
  let drag = null;           // { node, id, moved, sx, sy } or { pan: true, ... }
  const pointers = new Map();
  let pinch = null;
  const focusNode = () => hover || selected;
  const pos = new Map();     // drawn screen position per node (after growth and drift)

  function hit(sx, sy, pad = coarse.matches ? 14 : 7) {
    let best = null, bestD = Infinity;
    for (const n of nodes) {
      if (!n.on || n.vis < 0.5) continue;
      const [x, y] = pos.get(n) || toScreen(n);
      const d = Math.hypot(sx - x, sy - y) - (n.r * Math.sqrt(view.k) + (n.branch ? 5 : 0) + pad);
      if (d < 0 && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }
  // offsetX/Y are measured in the canvas's own (untransformed) space, so hit-testing stays exact while the
  // window is tilted in 3D. Fallback for events that target something else.
  const local = (e) => {
    if (e.target === canvas && typeof e.offsetX === 'number') return [e.offsetX, e.offsetY];
    const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (W / (r.width || W)), (e.clientY - r.top) * (H / (r.height || H))];
  };

  function setCursor(n) {
    canvas.style.cursor = drag ? 'grabbing' : n ? (n.href || n.branch || n.kind === 'skill' || n.kind === 'part' ? 'pointer' : 'grab') : 'default';
  }
  function showReset() { if (resetBtn) resetBtn.hidden = autoFit && !selected; }

  /* ── Branches: open / close ──────────────────────────────── */
  function toggle(n, say = true) {
    if (!n?.branch) return;
    n.open = !n.open;
    const before = new Set(nodes.filter((m) => m.on));
    computeOn();
    // Children that appear start just outside their parent, fanned away from the grandparent.
    const born = nodes.filter((m) => m.on && !before.has(m));
    const fan = new Map();
    for (const m of born) {
      const p = m.up || nodes[0];
      const g = p.up || { x: 0, y: 0 };
      if (!fan.has(p)) fan.set(p, born.filter((b) => b.up === p));
      const sibs = fan.get(p), idx = sibs.indexOf(m);
      let base = Math.atan2(p.y - g.y, p.x - g.x);
      if (!Number.isFinite(base) || (p.x === g.x && p.y === g.y)) base = -Math.PI / 2;
      const spread = Math.min(2.4, 0.55 * sibs.length);
      const a = base + (sibs.length > 1 ? (idx / (sibs.length - 1) - 0.5) * spread : 0);
      const d = (CHILD_DIST[m.kind] || 60) * 0.85;
      if (m.vis < 0.05) { m.x = p.x + Math.cos(a) * d; m.y = p.y + Math.sin(a) * d; m.vx = m.vy = 0; }
    }
    // Anything focused that just folded away lets go.
    if (selected && !selected.on) selected = n;
    if (hover && !hover.on) hover = null;
    if (carded && !carded.on) closeCard(false);
    if (reduce.matches) {
      for (const m of nodes) m.vis = m.on ? 1 : 0;
      rebuildEdges();
      sim.alpha = 0.6; settle();
      if (autoFit) fit(true);
    } else {
      rebuildEdges();
      heat(0.55);
    }
    if (say) announceToggle(n);
    wake();
  }
  function announceToggle(n) {
    if (!live) return;
    const count = n.children.length;
    live.textContent = `${n.full || n.label}: ${n.open ? strings.opened : strings.closed}, ${itemsText(count)}.`;
  }

  /* ── Detail card ─────────────────────────────────────────── */
  const cardEl = (sel) => card?.querySelector(sel);
  let cardTimer = 0;
  function openCard(n) {
    if (!card || !n || n.kind === 'centre' || n.kind === 'group') return;
    carded = n;
    const kind = strings.kinds?.[n.kind] || n.kind;
    const meta = n.kind === 'part' ? `${kind} · ${strings.partOf} ${n.of || n.up?.label || ''}` : `${kind}${n.levelLabel ? ` · ${n.levelLabel}` : ''}`;
    cardEl('[data-kgraph-card-kind]').textContent = meta;
    card.dataset.kind = n.kind;
    cardEl('[data-kgraph-card-title]').textContent = n.full || n.label;
    const note = cardEl('[data-kgraph-card-note]');
    note.textContent = n.note || '';
    note.hidden = !n.note;
    const box = cardEl('[data-kgraph-card-links]');
    box.textContent = '';
    const row = (label, items, make) => {
      if (!items.length) return;
      const p = document.createElement('div');
      p.className = 'kgraph__card-row';
      const head = document.createElement('span');
      head.className = 'kgraph__card-label';
      head.textContent = label;
      const list = document.createElement('span');
      list.className = 'kgraph__card-items';
      items.forEach((m) => list.append(make(m)));
      p.append(head, list);
      box.append(p);
    };
    // A chip that walks the graph: selecting it moves the camera and the panel to that node.
    const chip = (m) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `kgraph__card-chip kgraph__card-chip--${m.kind}`;
      b.textContent = m.full && m.kind === 'course' ? m.label : m.label;
      b.addEventListener('click', () => selectNode(m, { fromCard: true }));
      return b;
    };
    const link = (m) => { const a = document.createElement('a'); a.href = m.href; a.className = 'kgraph__card-link'; a.textContent = m.label; return a; };
    const of = (kind) => [...n.base].filter((m) => m.kind === kind);
    const projectsOf = (x) => {
      // Everything this node reaches along its chain, ending in projects.
      const ch = chainOf(x);
      return nodes.filter((m) => m.kind === 'project' && ch.has(m));
    };
    if (n.kind === 'skill') {
      row(strings.includes, n.children.filter((m) => m.kind === 'part'), chip);
      row(strings.areas, of('area'), chip);
      const used = (n.usedIn || []).map((id) => byId.get(id)).filter(Boolean);
      row(strings.usedIn, used, link);
      row(strings.learnedIn, of('course'), chip);
      if (!used.length) { const p = document.createElement('p'); p.className = 'kgraph__card-empty'; p.textContent = strings.noProjects || ''; box.append(p); }
    } else if (n.kind === 'part') {
      row(strings.areas, of('area'), chip);
      const rel = of('skill').filter((m) => m !== n.up);
      row(strings.related, [n.up, ...rel].filter(Boolean), chip);
    } else if (n.kind === 'area') {
      row(strings.tools, of('skill'), chip);
      row(strings.includes, of('part'), chip);
      row(strings.leadsTo, of('area').filter((m) => (m.rank || 1) > (n.rank || 1)), chip);
      row(strings.partOf, of('area').filter((m) => (m.rank || 1) < (n.rank || 1)), chip);
      const used = projectsOf(n);
      row(strings.usedIn, used, link);
      if (!used.length) { const p = document.createElement('p'); p.className = 'kgraph__card-empty'; p.textContent = strings.noProjects || ''; box.append(p); }
    } else if (n.kind === 'project') {
      row(strings.areas, of('area'), chip);
      row(strings.tools, nodes.filter((m) => m.kind === 'skill' && chainOf(n).has(m)), chip);
      row(strings.related, of('interest'), chip);
      const a = document.createElement('a');
      a.href = n.href; a.className = 'kgraph__card-open';
      a.innerHTML = `<span></span><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8h8.5M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      a.firstChild.textContent = strings.openCase || 'Open';
      box.append(a);
    } else if (n.kind === 'course') {
      row(strings.tools, of('skill'), chip);
    } else if (n.kind === 'interest') {
      row(strings.usedIn, of('project'), link);
    }
    clearTimeout(cardTimer);
    card.hidden = false;
    card.dataset.side = '';
    placeCard(true);
    requestAnimationFrame(() => { card.classList.add('is-open'); wake(); });
    wake();
  }
  function closeCard(refocus) {
    if (!card || !carded) return;
    carded = null;
    card.classList.remove('is-open');
    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => { if (!carded) card.hidden = true; }, reduce.matches ? 0 : 240);
    if (refocus) el.focus({ preventScroll: true });
    wake();
  }
  let cardSize = [0, 0];
  let cardBox = null;        // [left, top, width, height] in stage pixels, for the leader line
  function placeCard(measure) {
    if (!card || !carded) { cardBox = null; return; }
    if (measure || !cardSize[0]) cardSize = [card.offsetWidth, card.offsetHeight];
    if (W < 600) {
      // Phones: a bottom sheet over the lower part of the graph (positioned by CSS).
      card.dataset.docked = '1'; cardBox = null;
      card.style.transform = '';
      return;
    }
    card.dataset.docked = '';
    // Pinned to the top corner on the far side from the dot, so it never covers the branch it explains.
    const [x] = pos.get(carded) || toScreen(carded);
    const [cw, ch] = cardSize, m = 16;
    const side = card.dataset.side || (x < W / 2 ? 'right' : 'left');
    card.dataset.side = side;
    const left = side === 'right' ? W - cw - m : m;
    const top = enterBtn && !enterBtn.hidden ? 60 : m; // below the full-screen button
    cardBox = [left, top, cw, ch];
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) translateZ(var(--card-z, 0px))`;
  }
  card?.querySelector('[data-kgraph-close]')?.addEventListener('click', () => { closeCard(true); selected = null; showReset(); });
  card?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCard(true); }
  });

  /* ── Selection: open the way to a node, trace it, and ease the camera to it ── */
  function reveal(n) {
    let changed = false;
    const k = FILTER_OF[n.kind];
    if (k && !filters[k]) { filters[k] = true; syncFilters(); changed = true; }
    if (n.kind === 'interest' && !filters.interest) { filters.interest = true; syncFilters(); changed = true; }
    for (let p = n.up; p; p = p.up) if (p.branch && !p.open) { p.open = true; changed = true; }
    if (changed) {
      computeOn();
      for (const m of nodes) if (m.on && m.vis < 0.05 && m.up) { m.x = m.up.x + (rand() - 0.5) * 30; m.y = m.up.y + (rand() - 0.5) * 30; }
      rebuildEdges(); heat(0.5);
      if (reduce.matches) { for (const m of nodes) m.vis = m.on ? 1 : 0; rebuildEdges(); settle(); }
    }
  }
  function focusOn(n) {
    // Frame the whole traced path in the part of the stage the panel leaves free.
    const ch = [...(chainOf(n) || [n])].filter((m) => m.on);
    if (!ch.includes(n)) ch.push(n);
    const docked = W < 600 && carded;
    const side = W >= 600 && carded ? cardSize[0] + 32 : 0;
    // on phones the top 56px hold the Reset / full-screen buttons, so keep the path below them
    const freeW = W - side - 40, freeH = (docked ? H - Math.min(H * 0.58, cardSize[1]) - 16 - 48 : H) - (W < 760 ? 80 : 120);
    // a traced path is read, not surveyed: keep it close to true proportions so it fits beside the panel
    const sxPath = Math.min(goal.s, 1.15);
    const f = frameOf(ch, freeW, freeH, W < 600 ? 0.26 : 0.5, W < 600 ? 1.15 : 1.3, sxPath);
    const shiftX = side ? (card?.dataset.side === 'left' ? side / 2 : -side / 2) : 0;
    const shiftY = docked ? -(H - freeH - 70) / 2 + 38 : -10;
    goal.k = f.k; goal.s = sxPath; goal.x = -f.cx + shiftX; goal.y = -f.cy + shiftY;
    autoFit = false; showReset();
    if (reduce.matches) Object.assign(view, goal);
    wake();
  }
  function selectNode(n, opts = {}) {
    if (!n) return;
    reveal(n);
    selected = n; hover = null;
    if (n.kind === 'centre' || n.kind === 'group') closeCard(false); else openCard(n);
    announce(n);
    // Wait a frame for a freshly opened branch to place its children, then glide there.
    requestAnimationFrame(() => { placeCard(true); focusOn(n); });
    if (opts.fromCard) card?.querySelector('[data-kgraph-close]')?.focus({ preventScroll: true });
    wake();
  }

  /* ── Filters, zoom buttons, search ───────────────────────── */
  const bar = el.querySelector('[data-kgraph-bar]');
  const filterBtns = [...el.querySelectorAll('[data-kgraph-filter]')];
  function syncFilters() { filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(filters[b.dataset.kgraphFilter] !== false))); }
  filterBtns.forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.kgraphFilter;
    filters[k] = !filters[k];
    syncFilters();
    computeOn();
    if (selected && !selected.on) { selected = null; closeCard(false); }
    if (hover && !hover.on) hover = null;
    for (const m of nodes) if (m.on && m.vis < 0.05) { const a = [...m.base].find((x) => x.on) || m.up || nodes[0]; m.x = a.x + (rand() - 0.5) * 40; m.y = a.y + (rand() - 0.5) * 40; }
    rebuildEdges(); chainCache.clear();
    if (reduce.matches) { for (const m of nodes) m.vis = m.on ? 1 : 0; rebuildEdges(); settle(); }
    else heat(0.45);
    if (autoFit) fit(reduce.matches);
    wake();
  }));
  el.querySelectorAll('[data-kgraph-zoom]').forEach((b) => b.addEventListener('click', () => {
    zoomAt(W / 2, H / 2, goal.k * (b.dataset.kgraphZoom === 'in' ? 1.3 : 1 / 1.3));
  }));
  const q = el.querySelector('[data-kgraph-q]');
  const results = el.querySelector('[data-kgraph-results]');
  let hits = [], active = -1;
  const fold = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  function search(text) {
    const t = fold(text).trim();
    if (!t) return [];
    const scored = [];
    for (const n of nodes) {
      if (n.kind === 'centre') continue;
      const a = fold(n.label), b = fold(n.full);
      const s = a.startsWith(t) ? 0 : b.startsWith(t) ? 1 : a.includes(t) ? 2 : b.includes(t) ? 3 : a.split(/[\s,/·|-]+/).some((w) => w.startsWith(t)) ? 2.5 : -1;
      if (s >= 0) scored.push([s + (n.kind === 'part' || n.kind === 'interest' ? 0.4 : 0), n]);
    }
    return scored.sort((x, y) => x[0] - y[0]).slice(0, 7).map(([, n]) => n);
  }
  function renderResults() {
    results.textContent = '';
    const open = q.value.trim().length > 0;
    if (hits.length) hits.forEach((n, i) => {
      const li = document.createElement('li');
      li.id = `kgraph-r${i}`; li.setAttribute('role', 'option'); li.className = 'kgraph__result';
      li.setAttribute('aria-selected', String(i === active));
      const sw = document.createElement('span'); sw.className = `kgraph__key kgraph__key--${n.kind}`; sw.setAttribute('aria-hidden', 'true');
      const lab = document.createElement('span'); lab.className = 'kgraph__result-label'; lab.textContent = n.kind === 'course' || n.kind === 'area' ? n.label : n.full || n.label;
      const kd = document.createElement('span'); kd.className = 'kgraph__result-kind'; kd.textContent = strings.kinds?.[n.kind] || n.kind;
      li.append(sw, lab, kd);
      li.addEventListener('pointerdown', (e) => { e.preventDefault(); choose(n); });
      results.append(li);
    });
    else if (open) {
      const li = document.createElement('li'); li.className = 'kgraph__result kgraph__result--empty'; li.textContent = strings.noResults || '—';
      results.append(li);
    }
    results.hidden = !open;
    q.setAttribute('aria-expanded', String(open && hits.length > 0));
    if (active >= 0) q.setAttribute('aria-activedescendant', `kgraph-r${active}`); else q.removeAttribute('aria-activedescendant');
    // Preview: hovering the top result traces it on the graph.
    hover = hits[active >= 0 ? active : 0] && hits[active >= 0 ? active : 0].on ? hits[active >= 0 ? active : 0] : null;
    wake();
  }
  function choose(n) {
    q.value = ''; hits = []; active = -1; renderResults(); hover = null;
    selectNode(n);
  }
  if (q && results) {
    q.addEventListener('input', () => { hits = search(q.value); active = hits.length ? 0 : -1; renderResults(); });
    q.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!hits.length) return;
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
        renderResults();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (hits[active >= 0 ? active : 0]) choose(hits[active >= 0 ? active : 0]);
      } else if (e.key === 'Escape' && q.value) {
        e.preventDefault(); e.stopPropagation(); q.value = ''; hits = []; active = -1; renderResults();
      }
    });
    q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== q) { results.hidden = true; q.setAttribute('aria-expanded', 'false'); hover = null; wake(); } }, 120));
    q.addEventListener('focus', () => { if (q.value) { hits = search(q.value); renderResults(); } });
  }
  if (bar) bar.hidden = false;

  /* ── Pointer ─────────────────────────────────────────────── */
  canvas.addEventListener('pointerdown', (e) => {
    engaged = true;
    const [sx, sy] = local(e);
    pointers.set(e.pointerId, { sx, sy });
    if (pointers.size === 2) {
      // Pinch: drop any drag, zoom around the midpoint.
      if (drag?.node) { drag.node.fx = drag.node.fy = null; }
      drag = null;
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy), k: view.k, cx: (a.sx + b.sx) / 2, cy: (a.sy + b.sy) / 2, vx: view.x, vy: view.y };
      autoFit = false; showReset();
      return;
    }
    const n = hit(sx, sy);
    canvas.setPointerCapture?.(e.pointerId);
    drag = n ? { node: n, id: e.pointerId, moved: 0, sx, sy } : { pan: true, id: e.pointerId, moved: 0, sx, sy, vx: view.x, vy: view.y };
    if (n) { hover = n; wake(); }
    setCursor(n);
  });

  canvas.addEventListener('pointermove', (e) => {
    const [sx, sy] = local(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { sx, sy });
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
      zoomAt(pinch.cx, pinch.cy, clamp(pinch.k * (d / pinch.d), 0.35, 3.5), true);
      return;
    }
    if (drag && drag.id === e.pointerId) {
      drag.moved = Math.max(drag.moved, Math.hypot(sx - drag.sx, sy - drag.sy));
      if (drag.node && drag.moved > 3) {
        const [wx, wy] = toWorld(sx, sy);
        drag.node.fx = wx; drag.node.fy = wy;
        sim.alphaTarget = 0.25; heat(0.25);
      } else if (drag.pan && drag.moved > 3) {
        autoFit = false; showReset();
        goal.x = view.x = drag.vx + (sx - drag.sx);
        goal.y = view.y = drag.vy + (sy - drag.sy);
        wake();
      }
      setCursor(drag.node);
      return;
    }
    if (e.pointerType === 'mouse') {
      const n = hit(sx, sy);
      if (n !== hover) { hover = n; wake(); }
      setCursor(n);
    }
  });

  function clickNode(n, touch) {
    // Second click on a project (or its panel's link) opens the case study.
    if (n.href && selected === n && carded === n) { location.href = n.href; return; }
    if (n.branch) toggle(n);
    if (n.kind === 'centre' || n.kind === 'group') {
      selected = selected === n ? null : n; closeCard(false);
      if (selected) announce(selected);
      return;
    }
    if (carded === n && !n.branch) { closeCard(false); selected = null; return; }
    selected = n; openCard(n); announce(n);
    if (touch || W < 600) requestAnimationFrame(() => { placeCard(true); focusOn(n); });
  }

  const end = (e) => {
    pointers.delete(e.pointerId);
    if (pinch && pointers.size < 2) { pinch = null; drag = null; return; }
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (d.node) {
      d.node.fx = d.node.fy = null;
      sim.alphaTarget = 0;
      if (d.moved <= 4 && e.type === 'pointerup') { clickNode(d.node, e.pointerType !== 'mouse'); showReset(); }
      if (e.pointerType !== 'mouse') hover = null;
    } else if (d.moved <= 4 && e.type === 'pointerup') {
      selected = null; closeCard(false); showReset();
    }
    setCursor(e.pointerType === 'mouse' ? hit(...local(e)) : null);
    wake();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !drag) { hover = null; setCursor(null); wake(); }
  });

  // Touch: a finger on a dot (or two fingers) belongs to the graph; anything else scrolls the page.
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { e.preventDefault(); return; }
    const t = e.touches[0], r = canvas.getBoundingClientRect();
    if (hit(t.clientX - r.left, t.clientY - r.top)) e.preventDefault();
  }, { passive: false });

  function zoomAt(sx, sy, k, fromPinch) {
    const [wx, wy] = toWorld(sx, sy);
    k = clamp(k, 0.35, 3.5);
    if (fromPinch && pinch) {
      // Keep the world point under the pinch centre fixed.
      const [px, py] = [(pinch.cx - W / 2 - pinch.vx) / (pinch.k * view.s), (pinch.cy - H / 2 - pinch.vy) / pinch.k];
      view.k = goal.k = k;
      view.x = goal.x = pinch.cx - W / 2 - px * k * view.s;
      view.y = goal.y = pinch.cy - H / 2 - py * k;
    } else {
      goal.k = k;
      goal.x = sx - W / 2 - wx * k * goal.s;
      goal.y = sy - H / 2 - wy * k;
      if (reduce.matches) Object.assign(view, goal);
    }
    autoFit = false; showReset(); wake();
  }

  canvas.addEventListener('wheel', (e) => {
    // Never hijack page scroll: plain wheel zooms only after the graph was clicked/focused.
    if (!e.ctrlKey && !engaged) return;
    e.preventDefault();
    const [sx, sy] = local(e);
    const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(sx, sy, goal.k * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });

  el.addEventListener('focusin', () => { engaged = true; });
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) { engaged = false; wake(); } });
  document.addEventListener('pointerdown', (e) => { if (!el.contains(e.target)) engaged = false; });

  resetBtn?.addEventListener('click', () => {
    selected = null; hover = null; closeCard(false); autoFit = true; fit(reduce.matches); heat(0.15); showReset();
  });

  /* ── Keyboard: arrows cycle nodes, Enter/Space opens or toggles, Esc clears ── */
  function describe(n) {
    const kind = strings.kinds?.[n.kind] || n.kind;
    const conn = [...n.nb].filter((m) => m.on).map((m) => m.label).join(', ');
    const state = n.branch ? ` ${n.open ? strings.opened : strings.closed}, ${itemsText(n.children.length)}.` : '';
    const parent = n.kind === 'part' ? `, ${strings.partOf} ${n.of || ''}` : '';
    return `${n.full || n.label}. ${kind}${n.level ? `, ${n.levelLabel || n.level}` : ''}${parent}.${state} ${conn ? `${strings.connected || 'Connected to'}: ${conn}.` : ''}${n.href ? ` ${strings.open || ''}` : ''}${n.branch ? ` ${strings.toggleKey || ''}` : ''}`.trim();
  }
  function announce(n) { if (live) live.textContent = n ? describe(n) : ''; }

  el.addEventListener('keydown', (e) => {
    if (e.target !== el) return;
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    const list = nodes.filter((n) => n.on);
    if (keys.includes(e.key)) {
      e.preventDefault();
      const i = selected ? list.indexOf(selected) : -1;
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1
        : i < 0 ? (step < 0 ? list.length - 1 : 0) : (i + step + list.length) % list.length;
      selected = list[next];
      hover = null;
      if (carded && carded !== selected) closeCard(false);
      announce(selected); showReset();
      // Keep the chosen node in view.
      const [x, y] = toScreen(selected);
      if (x < 40 || x > W - 40 || y < 40 || y > H - 40) { goal.x -= x - W / 2; goal.y -= y - H / 2; autoFit = false; if (reduce.matches) Object.assign(view, goal); }
      wake();
    } else if ((e.key === 'Enter' || e.key === ' ') && selected) {
      e.preventDefault();
      if (selected.href) { if (e.key === 'Enter') location.href = selected.href; return; }
      if (selected.branch) toggle(selected);
      if (selected.kind !== 'centre' && selected.kind !== 'group') {
        if (carded === selected && !selected.branch) closeCard(false); else { openCard(selected); focusOn(selected); }
      }
    } else if (e.key === 'Escape' && (carded || selected)) {
      e.preventDefault(); // tells the full-screen handler this Esc was used up
      if (carded) closeCard(false); else { selected = null; announce(null); }
      showReset(); wake();
    } else if ((e.key === '+' || e.key === '=') || e.key === '-') {
      zoomAt(W / 2, H / 2, goal.k * (e.key === '-' ? 0.8 : 1.25));
    }
  });

  /* ── Drawing ─────────────────────────────────────────────── */
  let t0 = performance.now(), time = 0;

  // Sub-curve [0, t] of a quadratic Bézier (de Casteljau), so an edge can draw itself outward.
  function curve(x1, y1, x2, y2, t, fromEnd) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
    let p0 = [x1, y1], p1 = [mx - dy * 0.06, my + dx * 0.06], p2 = [x2, y2];
    if (fromEnd) [p0, p2] = [p2, p0];
    if (t < 1) {
      const q0 = [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)];
      const q1 = [lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t)];
      p2 = [lerp(q0[0], q1[0], t), lerp(q0[1], q1[1], t)];
      p1 = q0;
    }
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  }

  // Point at t on the same quadratic curve the edge uses (for the travelling pulse).
  function curvePoint(x1, y1, x2, y2, t) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
    const cx = mx - dy * 0.06, cy = my + dx * 0.06, u = 1 - t;
    return [u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2];
  }
  // Shapes per kind: tool = disc, area = hexagon, project = rounded diamond, course = ring, interest = dot.
  function shapePath(n, x, y, r) {
    ctx.beginPath();
    if (n.kind === 'area') {
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * TAU) / 6; const px = x + Math.cos(a) * r * 1.12, py = y + Math.sin(a) * r * 1.12; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath();
    } else if (n.kind === 'project') {
      const q = r * 1.25, c = r * 0.32;
      ctx.moveTo(x, y - q + c); ctx.quadraticCurveTo(x, y - q, x + c, y - q + c);
      ctx.lineTo(x + q - c, y - c); ctx.quadraticCurveTo(x + q, y, x + q - c, y + c);
      ctx.lineTo(x + c, y + q - c); ctx.quadraticCurveTo(x, y + q, x - c, y + q - c);
      ctx.lineTo(x - q + c, y + c); ctx.quadraticCurveTo(x - q, y, x - q + c, y - c);
      ctx.closePath();
    } else ctx.arc(x, y, r, 0, TAU);
  }

  function glyph(x, y, open, size, col) {
    ctx.beginPath();
    ctx.moveTo(x - size, y); ctx.lineTo(x + size, y);
    if (!open) { ctx.moveTo(x, y - size); ctx.lineTo(x, y + size); }
    ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.stroke();
  }

  let bg = null, bgEdges = [];
  function draw() {
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const f = focusNode();
    const drift = !reduce.matches;
    const k = view.k;
    const scale = clamp(Math.sqrt(k), 0.75, 1.5);
    pos.clear();
    for (const n of nodes) {
      let [x, y] = toScreen(n);
      if (drift && n !== drag?.node) {
        x += Math.sin(time * 0.00042 + n.phase) * 1.6;
        y += Math.cos(time * 0.00035 + n.phase * 1.3) * 1.6;
      }
      // Growing / folding nodes travel along the line from their parent.
      if (n.vis < 1 && n.up) {
        const [px, py] = pos.get(n.up) || toScreen(n.up);
        const g = easeOut(n.vis);
        x = lerp(px, x, g); y = lerp(py, y, g);
      }
      pos.set(n, [x, y]);
    }

    // Faint dot grid in world space (moves with pan/zoom), like graph paper under the projection.
    {
      const step = 32 * k;
      if (step > 12) {
        const ox = ((W / 2 + view.x) % step + step) % step, oy = ((H / 2 + view.y) % step + step) % step;
        ctx.fillStyle = rgba(light ? C.text : C.holo, light ? 0.09 : 0.08);
        for (let gx = ox; gx < W; gx += step) for (let gy = oy; gy < H; gy += step) ctx.fillRect(gx - 0.6, gy - 0.6, 1.2, 1.2);
      }
    }

    // Obsidian-style backdrop: a soft glow under the graph, wide faint rings around the centre and a
    // distant constellation of tiny unlabelled dots, so the space around the graph never feels empty.
    if (nodes[0]) {
      const [cx0, cy0] = pos.get(nodes[0]);
      const glowR = Math.max(W, H) * 0.55;
      const g = ctx.createRadialGradient(cx0, cy0, 0, cx0, cy0, glowR);
      g.addColorStop(0, rgba(C.holo, light ? 0.07 : 0.09)); g.addColorStop(0.5, rgba(C.accent, light ? 0.025 : 0.03)); g.addColorStop(1, rgba(C.holo, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.setLineDash([1.5, 7]);
      for (const rr of [150, 270, 400]) {
        ctx.strokeStyle = rgba(C.holo, light ? 0.11 : 0.08);
        ctx.beginPath(); ctx.arc(cx0, cy0, rr * k, 0, TAU); ctx.stroke();
      }
      ctx.setLineDash([]);
      if (!bg) {
        let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        bg = Array.from({ length: 46 }, () => { const a = rnd() * TAU, r = 120 + rnd() * 520; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.75, s: 0.6 + rnd() * 1.4, p: rnd() * TAU }; });
        bgEdges = []; bg.forEach((b, i) => { const j = bg.findIndex((c, jj) => jj !== i && Math.hypot(c.x - b.x, c.y - b.y) < 95); if (j > i) bgEdges.push([i, j]); });
      }
      const bp = bg.map((b) => [cx0 + (b.x + (drift ? Math.sin(time * 0.0002 + b.p) * 3 : 0)) * k, cy0 + b.y * k]);
      ctx.strokeStyle = rgba(C.holo, light ? 0.1 : 0.08);
      ctx.beginPath(); for (const [i, j] of bgEdges) { ctx.moveTo(bp[i][0], bp[i][1]); ctx.lineTo(bp[j][0], bp[j][1]); } ctx.stroke();
      ctx.fillStyle = rgba(C.holo, light ? 0.22 : 0.2);
      bg.forEach((b, i) => { ctx.beginPath(); ctx.arc(bp[i][0], bp[i][1], b.s * Math.min(1.4, Math.sqrt(k)), 0, TAU); ctx.fill(); });
    }

    // Orbit rings around the centre: quiet, like a projection's registration marks.
    const centre = nodes[0];
    if (centre) {
      const [cx, cy] = pos.get(centre);
      const r1 = (centre.r + 13) * scale, r2 = (centre.r + 30) * scale;
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(C.holo, (light ? 0.22 : 0.16) * centre.hl);
      ctx.beginPath(); ctx.arc(cx, cy, r1, 0, TAU); ctx.stroke();
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = rgba(C.holo, (light ? 0.2 : 0.14) * centre.hl);
      ctx.beginPath(); ctx.arc(cx, cy, r2, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      // Two tiny satellites on the rings.
      const a1 = (drift ? time * 0.00018 : 0) - 0.6, a2 = (drift ? -time * 0.00011 : 0) + 2.2;
      ctx.fillStyle = rgba(C.holo, 0.5 * centre.hl);
      ctx.beginPath(); ctx.arc(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, 1.6, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(C.accent, 0.55 * centre.hl);
      ctx.beginPath(); ctx.arc(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, 1.4, 0, TAU); ctx.fill();
    }

    // Edges: hairlines; the active node's edges brighten, the rest recede. New ones draw outward.
    ctx.lineCap = 'round';
    for (const l of edges.values()) {
      if (l.a < 0.01) continue;
      const vs = l.s.vis, vt = l.t.vis;
      const [x1, y1] = pos.get(l.s), [x2, y2] = pos.get(l.t);
      let grow = 1, fromEnd = false, fade = 1;
      if (l.child) {
        grow = easeOut(l.child.vis); fromEnd = l.child === l.s;
      } else fade = Math.min(vs, vt);
      if (grow < 0.01 || fade < 0.01) continue;
      const base = (light ? 0.72 : 0.62) * Math.min(l.s.hl, l.t.hl);
      const a = lerp(base, 0.85, l.hl) * l.a * fade * (l.folded ? 0.6 : 1);
      const warm = l.s.kind === 'project' || l.t.kind === 'project';
      const tint = warm ? C.accent : (l.s.kind === 'area' || l.t.kind === 'area') ? C.blue : C.holo;
      ctx.strokeStyle = l.hl > 0.01 ? rgba(mix(C.edge, tint, l.hl * 0.6), a) : rgba(mix(C.edge, tint, l.s.kind === 'area' || l.t.kind === 'area' ? 0.18 : 0), a);
      ctx.lineWidth = lerp(1.15, 1.7, l.hl);
      if (l.folded) ctx.setLineDash([3, 4]);
      curve(x1, y1, x2, y2, grow, fromEnd);
      ctx.stroke();
      if (l.folded) ctx.setLineDash([]);
      // Traced path: light flows along it towards the projects, with one bright pulse per link.
      if (l.hl > 0.05 && grow > 0.98) {
        const up = (rankOf(l.t) ?? 0) >= (rankOf(l.s) ?? 0);
        const [ax, ay, bx, by] = up ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
        const flowCol = l.s.kind === 'project' || l.t.kind === 'project' ? C.accent : l.s.kind === 'area' || l.t.kind === 'area' ? C.blue : C.holo;
        ctx.save();
        ctx.setLineDash([2, 7]);
        ctx.lineDashOffset = reduce.matches ? 0 : -time * 0.03;
        ctx.strokeStyle = rgba(mix(flowCol, C.text, light ? 0 : 0.25), 0.9 * l.hl * fade);
        ctx.lineWidth = 2;
        curve(ax, ay, bx, by, 1, false); ctx.stroke();
        ctx.restore();
        if (!reduce.matches) {
          const t = ((time * 0.00045 + (l.s.i * 0.37 + l.t.i * 0.21)) % 1);
          const [px, py] = curvePoint(ax, ay, bx, by, easeOut(t));
          const g = ctx.createRadialGradient(px, py, 0, px, py, 7);
          g.addColorStop(0, rgba(flowCol, 0.9 * l.hl * (1 - t * 0.6)));
          g.addColorStop(1, rgba(flowCol, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill();
        }
      }
    }

    // Nodes
    for (const n of nodes) {
      if (n.vis < 0.01) continue;
      const [x, y] = pos.get(n);
      const grow = n.vis < 1 ? clamp(easeBack(n.vis), 0, 1.2) : 1;
      const r = n.r * scale * grow;
      const a = n.hl * Math.min(1, n.vis * 1.4);
      const active = f === n;
      let fill, glow = 0;
      if (n.kind === 'project') { fill = C.accent; glow = 0.38; }
      else if (n.kind === 'area') { fill = C.blue; glow = 0.22; }
      else if (n.kind === 'centre') { fill = light ? C.text : mix(C.text, C.holo, 0.25); glow = 0.32; }
      else if (n.kind === 'skill') { fill = C.tiers[n.tier || 1]; glow = 0.06 + n.tier * 0.06; }
      else if (n.kind === 'part') { fill = C.part; glow = 0.1; }
      else if (n.kind === 'course') { fill = mix(C.holo, C.muted, 0.4); glow = 0.12; }
      else if (n.kind === 'interest') { fill = C.faint; glow = 0; }
      else fill = C.holo;
      if (light) glow *= 0.45;
      if (active) glow = Math.max(glow, 0.45);

      if (glow > 0 && a > 0.05) {
        const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * (active ? 5 : 3.6));
        g.addColorStop(0, rgba(n.kind === 'project' || (n.tier === 4) ? C.accent : fill, glow * a));
        g.addColorStop(1, rgba(fill, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r * (active ? 5 : 3.6), 0, TAU); ctx.fill();
      }
      shapePath(n, x, y, r);
      if (n.kind === 'area') {
        // Hexagon: a tinted glass cell with a crisp rim; a smaller inner hexagon for "leads on" areas.
        ctx.fillStyle = rgba(mix(C.bg, C.blue, light ? 0.12 : 0.22), 0.95 * a + 0.05); ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(mix(C.blue, C.text, light ? 0 : 0.2), 0.95 * a); ctx.stroke();
        shapePath(n, x, y, r * 0.42);
        ctx.fillStyle = rgba(C.blue, (n.rank === 2 ? 0.55 : 0.9) * a); ctx.fill();
      } else if (n.kind === 'project') {
        // Rounded diamond: a cut stone in the accent, with a light facet on top.
        const g = ctx.createLinearGradient(x, y - r * 1.25, x, y + r * 1.25);
        g.addColorStop(0, rgba(mix(C.accent, C.text, 0.55), a)); g.addColorStop(0.5, rgba(C.accent, a)); g.addColorStop(1, rgba(mix(C.accent, C.bg, 0.35), a));
        ctx.fillStyle = g; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = rgba(mix(C.accent, C.text, 0.5), 0.8 * a); ctx.stroke();
      } else if (n.kind === 'group') {
        // Groups: hollow rings with a quiet surface inside; dashed while folded, solid while open.
        ctx.fillStyle = rgba(C.bg, 0.9 * a + 0.1);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = rgba(C.holo, 0.85 * a + 0.05);
        if (!n.open) ctx.setLineDash([2.6, 2.4]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Faint dotted halo.
        ctx.lineWidth = 1.1;
        ctx.setLineDash([0.1, 4.2]);
        ctx.strokeStyle = rgba(C.holo, 0.45 * a);
        ctx.beginPath(); ctx.arc(x, y, r + 7 * scale, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
        glyph(x, y, n.open, 3.1 * scale, rgba(C.holo, 0.95 * a + 0.05));
      } else if (n.kind === 'course') {
        // Ring with a check mark inside.
        ctx.fillStyle = rgba(C.bg, a);
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = rgba(fill, a);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - r * 0.42, y + r * 0.02); ctx.lineTo(x - r * 0.1, y + r * 0.34); ctx.lineTo(x + r * 0.46, y - r * 0.32);
        ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      } else {
        ctx.fillStyle = rgba(fill, a * (n.kind === 'interest' ? 0.85 : 1));
        ctx.fill();
        if (n.kind === 'skill' && n.tier === 4) {
          // Daily tools: a warm core inside the ice.
          ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU);
          ctx.fillStyle = rgba(mix(C.accent, C.text, 0.3), a); ctx.fill();
        }
        if (n.kind === 'skill' && n.tier) {
          // Level arc: a quarter per step on the scale (Explored → Use regularly).
          const ar = r + (n.branch ? 8.5 : 4) * scale;
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = rgba(C.holo, (light ? 0.22 : 0.16) * a);
          ctx.beginPath(); ctx.arc(x, y, ar, 0, TAU); ctx.stroke();
          ctx.strokeStyle = rgba(n.tier === 4 ? C.accent : C.holo, (light ? 0.85 : 0.75) * a);
          ctx.beginPath(); ctx.arc(x, y, ar, Math.PI * 0.75, Math.PI * 0.75 + (TAU * n.tier) / 4 - (n.tier === 4 ? 0 : 0.0001)); ctx.stroke();
        }
        if (n.kind === 'centre') {
          ctx.lineWidth = 1;
          ctx.strokeStyle = rgba(C.holo, 0.35 * a);
          ctx.beginPath(); ctx.arc(x, y, r + 5 * scale, 0, TAU); ctx.stroke();
        }
        if (n.branch) {
          // Skills with sub-skills: an outer ring (dashed = folded) and a +/− badge on it.
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = rgba(C.holo, 0.7 * a);
          if (!n.open) ctx.setLineDash([2.2, 2.2]);
          ctx.beginPath(); ctx.arc(x, y, r + 4 * scale, 0, TAU); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (n.branch && n.vis > 0.5) {
        // Badge at the upper right: "−" when open, "+N" (children hidden) when folded.
        const ang = -Math.PI / 4;
        const ring = r + (n.kind === 'group' ? 7 : 4) * scale;
        const bx = x + Math.cos(ang) * ring, by = y + Math.sin(ang) * ring;
        if (n.open) {
          if (n.kind !== 'group') {
            ctx.beginPath(); ctx.arc(bx, by, 4.6, 0, TAU);
            ctx.fillStyle = rgba(C.bg, 0.95 * a + 0.05); ctx.fill();
            ctx.lineWidth = 1; ctx.strokeStyle = rgba(C.holo, 0.8 * a); ctx.stroke();
            glyph(bx, by, true, 2.2, rgba(C.holo, a));
          }
        } else {
          const label = `+${n.children.length}`;
          ctx.font = `500 10px ${mono}`;
          const tw = ctx.measureText(label).width;
          const ph = 14, pw = tw + 9, px0 = bx - 3, py0 = by - ph / 2 - 1;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(px0, py0, pw, ph, ph / 2) : ctx.rect(px0, py0, pw, ph);
          ctx.fillStyle = rgba(mix(C.bg, C.holo, light ? 0.1 : 0.14), 0.96 * a + 0.04); ctx.fill();
          ctx.lineWidth = 1; ctx.strokeStyle = rgba(C.holo, 0.75 * a); ctx.stroke();
          ctx.fillStyle = rgba(light ? C.text : C.holo, a);
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(label, px0 + 4.5, py0 + ph / 2 + 0.5);
        }
      }
      if (active && selected === n && document.activeElement === el) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = rgba(C.accent, 0.95);
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(x, y, r * (n.kind === 'project' || n.kind === 'area' ? 1.3 : 1) + (n.branch ? 9 : 6), 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Leader line from the carded dot to its card.
    if (carded && cardBox && card?.classList.contains('is-open')) {
      const [x, y] = pos.get(carded);
      const [l, t, w, h] = cardBox;
      const ex = card.dataset.side === 'right' ? l : l + w;
      const ey = clamp(y, t + 24, t + h - 24);
      const r = carded.r * clamp(Math.sqrt(view.k), 0.75, 1.5) + 7;
      const d = Math.hypot(ex - x, ey - y) || 1;
      ctx.setLineDash([2, 4]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = rgba(C.holo, 0.45);
      ctx.beginPath(); ctx.moveTo(x + ((ex - x) / d) * r, y + ((ey - y) / d) * r); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rgba(C.holo, 0.7);
      ctx.beginPath(); ctx.arc(ex, ey, 2, 0, TAU); ctx.fill();
    }

    // Labels (fade with zoom; always on for the active node and its neighbours)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const n of nodes) {
      if (n.lab < 0.02 || n.vis < 0.05) continue;
      const [x, y] = pos.get(n);
      const r = n.r * scale;
      const { size, weight } = labelStyle(n);
      ctx.font = `${weight} ${size}px ${font}`;
      const big = weight === 600;
      const col = n.kind === 'interest' ? mix(C.faint, C.muted, 0.5) : n.kind === 'area' ? mix(C.blue, C.text, light ? 0.35 : 0.55) : big || f === n ? C.text : n.kind === 'part' ? mix(C.label, C.holo, 0.3) : C.label;
      const ly = y + r * (n.kind === 'project' || n.kind === 'area' ? 1.25 : 1) + (n.kind === 'centre' ? 10 : n.kind === 'group' ? 11 : n.branch ? 8 : 6);
      const la = n.lab * Math.min(1, n.vis * 1.2);
      // Soft backing so labels stay readable over hairlines.
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = rgba(C.surface, 0.85 * la);
      ctx.strokeText(n.label, x, ly);
      ctx.fillStyle = rgba(col, la);
      ctx.fillText(n.label, x, ly);
      if (f === n && (n.level || n.href || n.branch)) {
        ctx.font = `450 10.5px ${font}`;
        const toggleText = n.branch
          ? (coarse.matches ? (n.open ? strings.tapClose : strings.tapOpen) : (n.open ? strings.toggleClose : strings.toggleOpen))
          : '';
        const sub = [n.levelLabel || n.level || (n.href ? (strings.kinds?.project || 'Project') : ''), toggleText].filter(Boolean).join(' · ');
        const half = ctx.measureText(sub).width / 2 + 6;
        const sx = half * 2 < W ? clamp(x, half, W - half) : x;
        ctx.strokeText(sub, sx, ly + size + 3);
        ctx.fillStyle = rgba(n.href ? C.accent : n.branch ? C.holo : C.faint, la);
        ctx.fillText(sub, sx, ly + size + 3);
      }
    }
  }

  function labelStyle(n) {
    const big = n.kind === 'centre' || n.kind === 'group' || n.kind === 'project' || n.kind === 'area';
    // labels grow a little with the stage, so a wide screen does not show a tiny map
    const base = n.kind === 'centre' ? 15 : big ? 13 : n.kind === 'interest' || n.kind === 'part' ? 11.5 : 12.5;
    return { size: Math.round(base * labelScale * 2) / 2, weight: n.kind === 'centre' ? 640 : big ? 600 : 470 };
  }

  /* ── Label culling: never let two labels overlap ─────────── */
  // Greedy by importance (active node and its neighbours first), like a map hiding minor place names.
  const PRIORITY = { centre: 0, group: 1, project: 2, area: 2, skill: 3, part: 4, course: 5, interest: 6 };
  const ranked = [...nodes].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind] || (b.tier || 0) - (a.tier || 0));
  function labelBox(n) {
    const { size, weight } = labelStyle(n);
    if (!n.tw || n.twFont !== font + labelScale) {
      ctx.font = `${weight} ${size}px ${font}`;
      n.tw = ctx.measureText(n.label).width; n.twFont = font + labelScale;
    }
    const [x, y] = toScreen(n);
    const r = n.r * clamp(Math.sqrt(view.k), 0.75, 1.5);
    const top = y + r * (n.kind === 'project' || n.kind === 'area' ? 1.25 : 1) + (n.kind === 'centre' ? 10 : n.kind === 'group' ? 11 : n.branch ? 8 : 6) - 2;
    return [x - n.tw / 2 - 4, top, x + n.tw / 2 + 4, top + size + 4, x, y, r];
  }
  function labelClashes(f) {
    const placed = [];
    const hidden = new Set();
    const shown = (n) => n.on;
    const order = (f ? [f, ...ranked.filter((n) => f.nb.has(n)), ...ranked.filter((n) => n !== f && !f.nb.has(n))] : ranked).filter(shown);
    const dotNodes = nodes.filter(shown);
    const dots = dotNodes.map(labelBox);
    for (const n of order) {
      const b = labelBox(n);
      // Clashes with an already placed label, or sits on top of another dot.
      const clash = placed.some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]) ||
        (PRIORITY[n.kind] > 3 && dots.some((d, i) => dotNodes[i] !== n && Math.abs(d[4] - clamp(d[4], b[0], b[2])) < d[6] && Math.abs(d[5] - clamp(d[5], b[1], b[3])) < d[6]));
      if (clash && n !== f) hidden.add(n); else placed.push(b);
    }
    return hidden;
  }

  /* ── Loop ────────────────────────────────────────────────── */
  let raf = 0, idleT = 0, visible = true, last = performance.now();
  function update(dt) {
    const f = focusNode();
    // ~300 ms fade (exponential, frame-rate independent); instant with reduced motion.
    const ease = reduce.matches ? 1 : 1 - Math.exp(-dt / 95);
    let busy = false;
    const step = (cur, target, e = ease) => { const v = lerp(cur, target, e); if (Math.abs(v - target) > 0.004) busy = true; else return target; return v; };
    // Branch growth: a little slower than highlight fades, so the unfolding reads.
    const grow = reduce.matches ? 1 : 1 - Math.exp(-dt / 150);
    let moved = false;
    for (const n of nodes) {
      const t = n.on ? 1 : 0;
      if (n.vis !== t) {
        const before = present(n);
        n.vis = step(n.vis, t, grow);
        if (before !== present(n)) moved = true;
      }
    }
    if (moved) rebuildEdges();
    for (const l of edges.values()) l.a = step(l.a, l.want ? 1 : 0);
    for (const [key, l] of edges) if (!l.want && l.a === 0) edges.delete(key);

    const hidden = labelClashes(f);
    const ch = chainOf(f);
    for (const n of nodes) {
      const on = !f || f === n || ch.has(n) || (f.kind === 'part' && f.up === n);
      n.hl = step(n.hl, on ? 1 : 0.16);
      const zoomShow = clamp((view.k * (n.kind === 'skill' ? 0.75 + n.tier * 0.12 : 1) - LABEL_AT[n.kind]) * 2.5, 0, 1);
      const labTarget = !n.on || hidden.has(n) ? 0 : f ? (on ? 1 : 0.12 * zoomShow) : zoomShow;
      n.lab = step(n.lab, labTarget);
    }
    for (const l of edges.values()) {
      const inChain = f && ((ch.has(l.s) && ch.has(l.t) && rankOf(l.s) !== undefined && rankOf(l.t) !== undefined) || l.s === f || l.t === f);
      l.hl = step(l.hl, inChain ? 1 : 0);
      if (l.hl > 0.01 && !reduce.matches) busy = true; // keep the flow moving along the traced path
    }
    // View easing
    const ve = reduce.matches ? 1 : 1 - Math.exp(-dt / 120);
    for (const key of ['x', 'y', 'k', 's']) {
      view[key] = lerp(view[key], goal[key], ve);
      if (Math.abs(view[key] - goal[key]) > (key === 'k' || key === 's' ? 0.0005 : 0.1)) busy = true; else view[key] = goal[key];
    }
    return busy;
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(64, now - last);
    last = now;
    time = now - t0;
    let busy = false;
    if (sim.alpha > sim.alphaMin || sim.alphaTarget > 0) {
      tick();
      busy = true;
      if (autoFit) fit(false);
    }
    busy = update(dt) || busy;
    draw();
    placeCard(false);
    // Keep going while something moves; idle drift keeps a calm loop when motion is allowed.
    if (visible && busy) raf = requestAnimationFrame(frame);
    else if (visible && !reduce.matches) { idleT = setTimeout(() => { idleT = 0; if (!raf && visible) raf = requestAnimationFrame(frame); }, 66); } // idle drift at ~15 fps: calm and cheap
  }
  function wake() {
    if (!visible) { draw(); return; }
    if (idleT) { clearTimeout(idleT); idleT = 0; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function settle() {
    // Run the simulation to rest synchronously (reduced motion, or a first paint with no animation).
    let guard = 0;
    while (sim.alpha > sim.alphaMin && guard++ < 600) tick();
    sim.alpha = 0;
  }

  /* ── Size, visibility, theme ─────────────────────────────── */
  function resize() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight; // layout size: ignores the 3D tilt
    if (!cw || !ch) return;
    W = cw; H = ch;
    const ls = clamp(W / 860, 0.92, 1.24);
    if (Math.abs(ls - labelScale) > 0.02) { labelScale = ls; measureLabels(); heat(0.2); }
    dpr = Math.min(window.innerWidth < 900 ? 1.5 : 1.75, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (autoFit) fit(true);
    draw(); placeCard(true); wake();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener('resize', resize);

  const setVisible = (v) => {
    const was = visible;
    visible = v && document.visibilityState !== 'hidden';
    if (visible && !was) wake();
    if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => setVisible(e.isIntersecting)), { rootMargin: '80px' }).observe(el);
  }
  document.addEventListener('visibilitychange', () => setVisible(document.visibilityState !== 'hidden'));

  document.addEventListener('themechange', readColours);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => requestAnimationFrame(readColours));
  reduce.addEventListener?.('change', () => { if (reduce.matches) { for (const n of nodes) n.vis = n.on ? 1 : 0; rebuildEdges(); settle(); } wake(); });
  document.fonts?.ready?.then(() => { readColours(); });

  /* ── 3D window: the graph panel is tilted like a projected plate and turns a little with the pointer ── */
  // Only with a fine pointer and motion allowed; flat on touch, with reduced motion and in full screen.
  // Hit-testing is unaffected (see local()). Calm: small angles, heavy damping, idle when settled.
  const body = el.querySelector('[data-kgraph-body]');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const REST = { x: 0, y: 0 };                 // flat at rest: text stays pin-sharp; it tilts only while the pointer is over it
  const tilt = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };
  const tiltOn = () => fine.matches && !reduce.matches && !el.classList.contains('is-expanded');
  function setTiltTarget(px, py) { // px, py in -1…1, from the panel centre
    if (!tiltOn()) { tilt.tx = tilt.ty = 0; } else { tilt.tx = REST.x - py * 2.2; tilt.ty = REST.y + px * 3; }
    if (!tilt.raf) tilt.raf = requestAnimationFrame(tiltStep);
  }
  function tiltStep() {
    tilt.raf = 0;
    if (drag) { tilt.raf = requestAnimationFrame(tiltStep); return; } // hold still while dragging a dot
    tilt.x = lerp(tilt.x, tilt.tx, 0.08); tilt.y = lerp(tilt.y, tilt.ty, 0.08);
    const done = Math.abs(tilt.x - tilt.tx) < 0.01 && Math.abs(tilt.y - tilt.ty) < 0.01;
    if (done) { tilt.x = tilt.tx; tilt.y = tilt.ty; }
    el.classList.toggle('is-flat', done && tilt.x === 0 && tilt.y === 0); // no 3D layers at rest = crisp text
    body?.style.setProperty('--rx', `${tilt.x.toFixed(3)}deg`);
    body?.style.setProperty('--ry', `${tilt.y.toFixed(3)}deg`);
    if (!done) tilt.raf = requestAnimationFrame(tiltStep);
  }
  const section = el.closest('section') || el;
  section.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !tiltOn()) return;
    const r = el.getBoundingClientRect();
    setTiltTarget(clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1));
  }, { passive: true });
  section.addEventListener('pointerleave', () => setTiltTarget(0, 0));
  const reTilt = () => setTiltTarget(0, 0);
  fine.addEventListener?.('change', reTilt);
  reduce.addEventListener?.('change', reTilt);
  el.classList.toggle('is-3d', true);
  reTilt();

  /* ── Full screen: "enter" the graph ──────────────────────── */
  // The figure moves to <body> (so no transformed ancestor traps position: fixed), a placeholder keeps the
  // page from jumping, focus is trapped inside, Esc / the button / a click on the backdrop closes it.
  const enterBtn = el.querySelector('[data-kgraph-enter]');
  const enterLabel = el.querySelector('[data-kgraph-enter-label]');
  let holder = null, scrim = null, returnFocus = null;
  const focusables = () => [...el.querySelectorAll('a[href], button:not([hidden]), input, summary, [tabindex="0"]')]
    .filter((x) => x === el || (x.offsetParent !== null && !x.closest('[hidden]')));
  let closing = 0;
  function setExpanded(on) {
    if (on === el.classList.contains('is-expanded') || closing) return;
    // Closing plays the opening in reverse (panel settles back, scrim fades), then the graph returns home.
    if (!on && !reduce.matches) {
      el.classList.remove('is-open'); scrim?.classList.remove('is-in');
      closing = setTimeout(() => { closing = 0; finishExpanded(false); }, 280);
      return;
    }
    finishExpanded(on);
  }
  function finishExpanded(on) {
    if (on) {
      returnFocus = document.activeElement;
      holder = document.createElement('div');
      holder.className = 'kgraph-holder';
      holder.style.height = `${el.offsetHeight}px`;
      el.before(holder);
      scrim = document.createElement('div');
      scrim.className = 'kgraph-scrim';
      scrim.addEventListener('click', () => setExpanded(false));
      document.body.append(scrim, el);
      document.documentElement.classList.add('kgraph-open');
      el.classList.add('is-expanded');
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      requestAnimationFrame(() => { scrim?.classList.add('is-in'); el.classList.add('is-open'); }); // not 'is-in': that is the scroll-reveal class
    } else {
      el.classList.remove('is-expanded', 'is-open'); el.classList.add('is-in'); // stay revealed
      el.removeAttribute('role'); el.removeAttribute('aria-modal');
      holder?.replaceWith(el); holder = null;
      scrim?.remove(); scrim = null;
      document.documentElement.classList.remove('kgraph-open');
    }
    enterBtn?.setAttribute('aria-expanded', String(on));
    if (enterLabel) enterLabel.textContent = enterBtn?.dataset[on ? 'labelExit' : 'labelEnter'] || '';
    enterBtn?.setAttribute('aria-label', enterLabel?.textContent || '');
    autoFit = true; selected = null; hover = null; closeCard(false);
    reTilt();
    requestAnimationFrame(() => { resize(); fit(true); heat(0.12); showReset(); });
    if (on) (enterBtn || el).focus({ preventScroll: true });
    else { (returnFocus && document.contains(returnFocus) ? returnFocus : enterBtn)?.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); }
  }
  if (enterBtn) {
    enterBtn.hidden = false;
    enterBtn.addEventListener('click', () => setExpanded(!el.classList.contains('is-expanded')));
  }
  document.addEventListener('keydown', (e) => {
    if (!el.classList.contains('is-expanded')) return;
    if (e.key === 'Escape') {
      if (e.defaultPrevented || carded) return; // the graph's own Esc clears a selection / card first
      e.preventDefault(); setExpanded(false);
    } else if (e.key === 'Tab') {
      const list = focusables();
      if (!list.length) return;
      const first = list[0], lastEl = list[list.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  /* ── Start ───────────────────────────────────────────────── */
  W = canvas.clientWidth; H = canvas.clientHeight; // layout shape before the first ticks
  if (reduce.matches) settle();
  else for (let i = 0; i < 40; i++) tick(); // a calm head start, the rest unfolds on screen
  el.classList.add('is-live');
  // Handle for tests and debugging: screen position and state of each node, and a branch toggle.
  el.kgraph = {
    nodes: () => nodes.map((n) => { const [x, y] = pos.get(n) || toScreen(n); return { id: n.id, kind: n.kind, label: n.label, x, y, on: n.on, vis: n.vis, open: n.open, branch: !!n.branch }; }),
    toggle: (id) => toggle(byId.get(id)),
  };
  readColours();
  resize();
  if (reduce.matches) for (const n of nodes) n.lab = n.on ? clamp((view.k - LABEL_AT[n.kind]) * 2.5, 0, 1) : 0;
  wake();
}
