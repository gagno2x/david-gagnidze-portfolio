// Knowledge graph: a small force simulation drawn on a 2D canvas (Obsidian-style graph view).
// Data comes from <script type="application/json" data-kgraph-data>, built from content at build time.
// Zero dependencies. Pauses offscreen; respects prefers-reduced-motion; re-reads colours on theme change.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Visual size per node (world units ≈ CSS px at zoom 1).
const RADIUS = { centre: 9, group: 7.5, project: 7, course: 4.6, interest: 2.8 };
const SKILL_R = [0, 3.4, 4.2, 5.2, 6.6]; // by tier: Explored → Use regularly
// Spring length per edge type.
const DIST = { 'centre-group': 105, 'group-skill': 66, 'skill-project': 125, 'skill-course': 70, 'centre-interest': 185, 'interest-project': 150, 'centre-project': 170, 'centre-course': 170 };
// When labels show at rest: lower = earlier (by zoom).
const LABEL_AT = { centre: 0, group: 0, project: 0, course: 0.4, skill: 0.5, interest: 0.55 };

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
  const strings = data.strings || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');

  /* ── Model ─────────────────────────────────────────────────── */
  const nodes = data.nodes.map((n, i) => ({
    ...n, i,
    r: n.kind === 'skill' ? SKILL_R[n.tier || 1] : RADIUS[n.kind] || 4,
    x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null,
    hl: 1, lab: 0, phase: i * 2.399, neighbours: new Set(),
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const links = data.edges.map(([a, b]) => {
    const s = byId.get(a), t = byId.get(b);
    s.neighbours.add(t); t.neighbours.add(s);
    const key = [s.kind, t.kind].sort((x, y) => ORDER[x] - ORDER[y]).join('-');
    return { s, t, d: DIST[key] || 90, hl: 0 };
  });
  for (const l of links) {
    // Weaker springs for busy nodes, like d3-force's default.
    l.k = 1 / Math.min(l.s.neighbours.size, l.t.neighbours.size);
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
    const anchor = [...n.neighbours].find((m) => m.kind === 'group') || [...n.neighbours][0];
    const a = rand() * TAU, d = n.kind === 'interest' ? 170 : 40 + rand() * 40;
    const ax = anchor && anchor.kind !== 'centre' ? anchor.x * 1.6 : 0;
    const ay = anchor && anchor.kind !== 'centre' ? anchor.y * 1.6 : 0;
    n.x = ax + Math.cos(a) * d; n.y = ay + Math.sin(a) * d;
  }

  /* ── Simulation (velocity Verlet, alpha decay as in d3-force) ── */
  const sim = { alpha: 1, alphaMin: 0.002, alphaDecay: 1 - Math.pow(0.002, 1 / 300), alphaTarget: 0, velocityDecay: 0.42 };
  function tick() {
    sim.alpha += (sim.alphaTarget - sim.alpha) * sim.alphaDecay;
    const alpha = sim.alpha;
    // Springs
    for (const l of links) {
      let dx = l.t.x + l.t.vx - l.s.x - l.s.vx, dy = l.t.y + l.t.vy - l.s.y - l.s.vy;
      const len = Math.hypot(dx, dy) || 1e-6;
      const f = ((len - l.d) / len) * alpha * l.k * 0.9;
      dx *= f; dy *= f;
      const ws = l.t.neighbours.size / (l.s.neighbours.size + l.t.neighbours.size);
      l.t.vx -= dx * ws; l.t.vy -= dy * ws;
      l.s.vx += dx * (1 - ws); l.s.vy += dy * (1 - ws);
    }
    // Charge (n² is fine for ≤ 40 nodes) + soft collision
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = (rand() - 0.5); dy = (rand() - 0.5); d2 = 1; }
        const strength = -420 * (a.kind === 'interest' || b.kind === 'interest' ? 0.7 : 1);
        const f = (strength * alpha) / d2;
        a.vx += dx * f; a.vy += dy * f;
        b.vx -= dx * f; b.vy -= dy * f;
        const min = a.r + b.r + 30, d = Math.sqrt(d2);
        if (d < min) {
          const push = ((min - d) / d) * 0.35;
          a.vx -= dx * push; a.vy -= dy * push;
          b.vx += dx * push; b.vy += dy * push;
        }
      }
    }
    // Gentle centring (stronger on the centre node so the graph stays put)
    // Pull harder vertically on wide stages, so the layout spreads to the card's shape.
    const aspect = W && H ? clamp(W / H, 0.7, 2.2) : 1;
    for (const n of nodes) {
      const k = (n.kind === 'centre' ? 0.12 : 0.03) * alpha;
      n.vx -= (n.x * k) / Math.pow(aspect, 1.5); n.vy -= n.y * k * Math.pow(aspect, 0.75);
    }
    for (const n of nodes) {
      if (n.fx != null) { n.x = n.fx; n.y = n.fy; n.vx = n.vy = 0; continue; }
      n.vx *= 1 - sim.velocityDecay; n.vy *= 1 - sim.velocityDecay;
      n.x += n.vx; n.y += n.vy;
    }
  }
  const heat = (a = 0.3) => { sim.alpha = Math.max(sim.alpha, a); wake(); };

  /* ── View ─────────────────────────────────────────────────── */
  let W = 0, H = 0, dpr = 1;
  const view = { x: 0, y: 0, k: 1 };      // current
  const goal = { x: 0, y: 0, k: 1 };      // eased towards
  let autoFit = true;                     // follow the layout until the visitor zooms/pans
  const toScreen = (n) => [W / 2 + view.x + n.x * view.k, H / 2 + view.y + n.y * view.k];
  const toWorld = (sx, sy) => [(sx - W / 2 - view.x) / view.k, (sy - H / 2 - view.y) / view.k];

  function fit(instant) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of nodes) { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x); y1 = Math.max(y1, n.y); }
    // Room for labels on the sides and the hint line at the bottom.
    const padX = W < 520 ? 44 : 90, padT = 36, padB = W < 700 ? 40 : 64;
    const k = clamp(Math.min((W - padX * 2) / (x1 - x0 || 1), (H - padT - padB) / (y1 - y0 || 1)), 0.45, 1.6);
    goal.k = k; goal.x = -((x0 + x1) / 2) * k; goal.y = -((y0 + y1) / 2) * k + (padT - padB) / 2;
    if (instant) Object.assign(view, goal);
  }

  /* ── Colours (CSS custom properties, so the theme can flip them) ── */
  let C = {};
  let light = false;
  let font = 'system-ui, sans-serif';
  function readColours() {
    const cs = getComputedStyle(el);
    const get = (name, fb) => parseColour(ctx, cs.getPropertyValue(name).trim(), fb);
    C = {
      bg: get('--c-bg', '#0A0E16'), text: get('--c-text', '#EEE8DC'), muted: get('--c-muted', '#ABB4C2'),
      faint: get('--c-faint', '#8A94A5'), holo: get('--c-holo', '#A9D6DF'), accent: get('--c-accent', '#F2B661'),
      line: get('--c-line', '#222D40'), surface: get('--c-surface', '#111826'),
    };
    light = luminance(C.bg) > 0.5;
    font = cs.getPropertyValue('--font-sans').trim() || font;
    // Skill tint by tier: faint → ice. Light theme leans on text colour for contrast.
    C.tiers = [null, mix(C.faint, C.holo, 0.25), mix(C.faint, C.holo, 0.55), mix(C.faint, C.holo, 0.8), C.holo];
    if (light) C.tiers = C.tiers.map((c) => c && mix(c, C.text, 0.35));
    C.edge = mix(C.line, C.holo, light ? 0.25 : 0.35);
    draw();
  }

  /* ── Interaction state ───────────────────────────────────── */
  let hover = null;          // node under the pointer
  let selected = null;       // tapped / keyboard-chosen node (sticks)
  let engaged = false;       // clicked/focused, so plain wheel may zoom
  let drag = null;           // { node, id, moved, sx, sy } or { pan: true, ... }
  const pointers = new Map();
  let pinch = null;
  const focusNode = () => hover || selected;

  function hit(sx, sy, pad = coarse.matches ? 14 : 7) {
    let best = null, bestD = Infinity;
    for (const n of nodes) {
      const [x, y] = toScreen(n);
      const d = Math.hypot(sx - x, sy - y) - (n.r * Math.sqrt(view.k) + pad);
      if (d < 0 && d < bestD) { best = n; bestD = d; }
    }
    return best;
  }
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  function setCursor(n) {
    canvas.style.cursor = drag ? 'grabbing' : n ? (n.href ? 'pointer' : 'grab') : 'default';
  }
  function showReset() { if (resetBtn) resetBtn.hidden = autoFit && !selected; }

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

  const end = (e) => {
    pointers.delete(e.pointerId);
    if (pinch && pointers.size < 2) { pinch = null; drag = null; return; }
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (d.node) {
      d.node.fx = d.node.fy = null;
      sim.alphaTarget = 0;
      if (d.moved <= 4 && e.type === 'pointerup') {
        // A click/tap: projects open, anything else toggles a sticky highlight.
        if (d.node.href && (e.pointerType === 'mouse' || selected === d.node)) { location.href = d.node.href; return; }
        selected = selected === d.node ? null : d.node;
        if (selected) announce(selected);
        showReset();
      }
      if (e.pointerType !== 'mouse') hover = null;
    } else if (d.moved <= 4 && e.type === 'pointerup') {
      selected = null; showReset();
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
      const [px, py] = [(pinch.cx - W / 2 - pinch.vx) / pinch.k, (pinch.cy - H / 2 - pinch.vy) / pinch.k];
      view.k = goal.k = k;
      view.x = goal.x = pinch.cx - W / 2 - px * k;
      view.y = goal.y = pinch.cy - H / 2 - py * k;
    } else {
      goal.k = k;
      goal.x = sx - W / 2 - wx * k;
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
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) { engaged = false; } });
  document.addEventListener('pointerdown', (e) => { if (!el.contains(e.target)) engaged = false; });

  resetBtn?.addEventListener('click', () => {
    selected = null; hover = null; autoFit = true; fit(reduce.matches); heat(0.15); showReset();
  });

  /* ── Keyboard: arrows cycle nodes, Enter opens projects, Esc clears ── */
  function describe(n) {
    const kind = strings.kinds?.[n.kind] || n.kind;
    const conn = [...n.neighbours].map((m) => m.label).join(', ');
    return `${n.full || n.label}. ${kind}${n.level ? `, ${n.levelLabel || n.level}` : ''}. ${conn ? `${strings.connected || 'Connected to'}: ${conn}.` : ''}${n.href ? ` ${strings.open || ''}` : ''}`.trim();
  }
  function announce(n) { if (live) live.textContent = n ? describe(n) : ''; }

  el.addEventListener('keydown', (e) => {
    if (e.target !== el) return;
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (keys.includes(e.key)) {
      e.preventDefault();
      const i = selected ? selected.i : -1;
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? nodes.length - 1 : (i + step + nodes.length) % nodes.length;
      selected = nodes[i < 0 && step < 0 ? nodes.length - 1 : next];
      hover = null;
      announce(selected); showReset();
      // Keep the chosen node in view.
      const [x, y] = toScreen(selected);
      if (x < 40 || x > W - 40 || y < 40 || y > H - 40) { goal.x -= x - W / 2; goal.y -= y - H / 2; autoFit = false; if (reduce.matches) Object.assign(view, goal); }
      wake();
    } else if (e.key === 'Enter' && selected?.href) {
      location.href = selected.href;
    } else if (e.key === 'Escape' && selected) {
      selected = null; announce(null); showReset(); wake();
    } else if ((e.key === '+' || e.key === '=') || e.key === '-') {
      zoomAt(W / 2, H / 2, goal.k * (e.key === '-' ? 0.8 : 1.25));
    }
  });

  /* ── Drawing ─────────────────────────────────────────────── */
  let t0 = performance.now(), time = 0;

  function draw() {
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const f = focusNode();
    const drift = !reduce.matches;
    const k = view.k;
    const pos = new Map();
    for (const n of nodes) {
      let [x, y] = toScreen(n);
      if (drift && n !== drag?.node) {
        x += Math.sin(time * 0.00042 + n.phase) * 1.6;
        y += Math.cos(time * 0.00035 + n.phase * 1.3) * 1.6;
      }
      pos.set(n, [x, y]);
    }

    // Edges: hairlines; the active node's edges brighten, the rest recede.
    ctx.lineCap = 'round';
    for (const l of links) {
      const [x1, y1] = pos.get(l.s), [x2, y2] = pos.get(l.t);
      const base = 0.5 * Math.min(l.s.hl, l.t.hl);
      const a = lerp(base, 0.85, l.hl);
      const warm = l.s.kind === 'project' || l.t.kind === 'project';
      ctx.strokeStyle = l.hl > 0.01 ? rgba(mix(C.edge, warm ? C.accent : C.holo, l.hl * 0.85), a) : rgba(C.edge, a);
      ctx.lineWidth = lerp(1, 1.4, l.hl);
      // Slight curve: reads as Obsidian-soft without looking like a circuit diagram.
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx - dy * 0.06, my + dx * 0.06, x2, y2);
      ctx.stroke();
    }

    // Nodes
    const scale = clamp(Math.sqrt(k), 0.75, 1.5);
    for (const n of nodes) {
      const [x, y] = pos.get(n);
      const r = n.r * scale;
      const a = n.hl;
      const active = f === n;
      let fill, glow = 0;
      if (n.kind === 'project') { fill = C.accent; glow = 0.38; }
      else if (n.kind === 'centre') { fill = light ? C.text : mix(C.text, C.holo, 0.25); glow = 0.32; }
      else if (n.kind === 'skill') { fill = C.tiers[n.tier || 1]; glow = 0.06 + n.tier * 0.06; }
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
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
      if (n.kind === 'group') {
        // Groups: hollow rings with a quiet surface inside.
        ctx.fillStyle = rgba(C.bg, 0.9 * a + 0.1);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = rgba(C.holo, 0.85 * a + 0.05);
        ctx.stroke();
      } else if (n.kind === 'course') {
        ctx.fillStyle = rgba(C.bg, a);
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = rgba(fill, a);
        ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, TAU);
        ctx.fillStyle = rgba(fill, a); ctx.fill();
      } else {
        ctx.fillStyle = rgba(fill, a * (n.kind === 'interest' ? 0.85 : 1));
        ctx.fill();
        if (n.kind === 'skill' && n.tier === 4) {
          // Daily tools: a warm core inside the ice.
          ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU);
          ctx.fillStyle = rgba(C.accent, a); ctx.fill();
        }
        if (n.kind === 'centre') {
          ctx.lineWidth = 1;
          ctx.strokeStyle = rgba(C.holo, 0.35 * a);
          ctx.beginPath(); ctx.arc(x, y, r + 5 * scale, 0, TAU); ctx.stroke();
        }
      }
      if (active && selected === n && document.activeElement === el) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = rgba(C.accent, 0.9);
        ctx.beginPath(); ctx.arc(x, y, r + 6, 0, TAU); ctx.stroke();
      }
    }

    // Labels (fade with zoom; always on for the active node and its neighbours)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const n of nodes) {
      if (n.lab < 0.02) continue;
      const [x, y] = pos.get(n);
      const r = n.r * scale;
      const big = n.kind === 'centre' || n.kind === 'group' || n.kind === 'project';
      const size = (n.kind === 'centre' ? 14 : big ? 12.5 : n.kind === 'interest' ? 11 : 12);
      ctx.font = `${big ? 600 : 450} ${size}px ${font}`;
      const col = n.kind === 'interest' ? C.faint : big || f === n ? C.text : C.muted;
      const ly = y + r + (n.kind === 'centre' ? 10 : 6);
      // Soft backing so labels stay readable over hairlines.
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = rgba(C.surface, 0.85 * n.lab);
      ctx.strokeText(n.label, x, ly);
      ctx.fillStyle = rgba(col, n.lab);
      ctx.fillText(n.label, x, ly);
      if (f === n && (n.level || n.href)) {
        ctx.font = `450 10.5px ${font}`;
        const sub = n.levelLabel || n.level || (strings.kinds?.project || 'Project');
        ctx.strokeText(sub, x, ly + size + 3);
        ctx.fillStyle = rgba(n.href ? C.accent : C.faint, n.lab);
        ctx.fillText(sub, x, ly + size + 3);
      }
    }
  }

  /* ── Label culling: never let two labels overlap ─────────── */
  // Greedy by importance (active node and its neighbours first), like a map hiding minor place names.
  const PRIORITY = { project: 0, centre: 1, group: 2, skill: 3, course: 4, interest: 5 };
  const ranked = [...nodes].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind] || (b.tier || 0) - (a.tier || 0));
  function labelBox(n) {
    const big = n.kind === 'centre' || n.kind === 'group' || n.kind === 'project';
    const size = n.kind === 'centre' ? 14 : big ? 12.5 : n.kind === 'interest' ? 11 : 12;
    if (!n.tw || n.twFont !== font) {
      ctx.font = `${big ? 600 : 450} ${size}px ${font}`;
      n.tw = ctx.measureText(n.label).width; n.twFont = font;
    }
    const [x, y] = toScreen(n);
    const r = n.r * clamp(Math.sqrt(view.k), 0.75, 1.5);
    const top = y + r + (n.kind === 'centre' ? 10 : 6) - 2;
    return [x - n.tw / 2 - 4, top, x + n.tw / 2 + 4, top + size + 4, x, y, r];
  }
  function labelClashes(f) {
    const placed = [];
    const hidden = new Set();
    const order = f ? [f, ...ranked.filter((n) => f.neighbours.has(n)), ...ranked.filter((n) => n !== f && !f.neighbours.has(n))] : ranked;
    const dots = nodes.map(labelBox);
    for (const n of order) {
      const b = labelBox(n);
      // Clashes with an already placed label, or sits on top of another dot.
      const clash = placed.some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]) ||
        (PRIORITY[n.kind] > 2 && dots.some((d, i) => nodes[i] !== n && Math.abs(d[4] - clamp(d[4], b[0], b[2])) < d[6] && Math.abs(d[5] - clamp(d[5], b[1], b[3])) < d[6]));
      if (clash && n !== f) hidden.add(n); else placed.push(b);
    }
    return hidden;
  }

  /* ── Loop ────────────────────────────────────────────────── */
  let raf = 0, visible = true, last = performance.now();
  function update(dt) {
    const f = focusNode();
    // ~300 ms fade (exponential, frame-rate independent); instant with reduced motion.
    const ease = reduce.matches ? 1 : 1 - Math.exp(-dt / 95);
    let busy = false;
    const step = (cur, target) => { const v = lerp(cur, target, ease); if (Math.abs(v - target) > 0.004) busy = true; else return target; return v; };
    const hidden = labelClashes(f);
    for (const n of nodes) {
      const on = !f || f === n || f.neighbours.has(n);
      n.hl = step(n.hl, on ? 1 : 0.16);
      const zoomShow = clamp((view.k * (n.kind === 'skill' ? 0.75 + n.tier * 0.12 : 1) - LABEL_AT[n.kind]) * 2.5, 0, 1);
      const labTarget = hidden.has(n) ? 0 : f ? (on ? 1 : 0.12 * zoomShow) : zoomShow;
      n.lab = step(n.lab, labTarget);
    }
    for (const l of links) l.hl = step(l.hl, f && (l.s === f || l.t === f) ? 1 : 0);
    // View easing
    const ve = reduce.matches ? 1 : 1 - Math.exp(-dt / 120);
    for (const key of ['x', 'y', 'k']) {
      view[key] = lerp(view[key], goal[key], ve);
      if (Math.abs(view[key] - goal[key]) > (key === 'k' ? 0.0005 : 0.1)) busy = true; else view[key] = goal[key];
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
    // Keep going while something moves; idle drift keeps a calm loop when motion is allowed.
    if (visible && (busy || !reduce.matches)) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!visible) { draw(); return; }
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
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (autoFit) fit(true);
    draw(); wake();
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
  reduce.addEventListener?.('change', () => { if (reduce.matches) settle(); wake(); });
  document.fonts?.ready?.then(() => { readColours(); });

  /* ── Start ───────────────────────────────────────────────── */
  { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; } // layout shape before the first ticks
  if (reduce.matches) settle();
  else for (let i = 0; i < 40; i++) tick(); // a calm head start, the rest unfolds on screen
  el.classList.add('is-live');
  // Read-only handle for tests and debugging: screen position of each node.
  el.kgraph = { nodes: () => nodes.map((n) => { const [x, y] = toScreen(n); return { id: n.id, kind: n.kind, label: n.label, x, y }; }) };
  readColours();
  resize();
  if (reduce.matches) for (const n of nodes) n.lab = clamp((view.k - LABEL_AT[n.kind]) * 2.5, 0, 1);
  wake();
}

// Kind order for edge-type keys ("group-skill", not "skill-group").
const ORDER = { centre: 0, group: 1, skill: 2, interest: 3, project: 4, course: 5 };
