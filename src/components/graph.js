// Knowledge graph (Obsidian-style) for the Skills section.
// Nodes and edges are computed at build time from content/record.js + content/projects/*.js,
// so the graph updates by itself when content changes. src/scripts/graph.js draws it on a canvas.
// The <details> list below the canvas is the accessible source of truth (same data, as text).
//
// Nodes: centre (profile.shortName) → groups → skills (size = level) → projects / courses,
//        plus interests (small), linked to the centre and to projects whose categories match.
// A skill links to a project when the project's `tools` mention it:
//   'Lua / Luau' matches 'Luau', 'Web development, FastAPI' matches 'FastAPI'.
//   Add `match: ['Other name']` to a skill in record.js for anything the fuzzy match misses.

import { html, raw, clean, filled } from '../lib/html.js';

// Honest levels, weakest → strongest. Tier 1–4 sets node size and brightness.
const LEVELS = ['Explored', 'Currently learning', 'Basic knowledge', 'Use regularly'];
const MAX_NODES = 40;

const UI = {
  title: 'Skills graph',
  caption: 'Everything I work with, and where it is used. Bigger, brighter dots are tools I use more. Lines connect a tool to the projects and courses where I actually used it.',
  legendCentre: 'Me',
  legendSkill: 'Skill',
  legendProject: 'Project',
  legendGroup: 'Group',
  legendCourse: 'Course',
  legendInterest: 'Interest',
  hint: 'Hover a dot to trace it. Drag to move. Click the graph, then scroll to zoom.',
  hintTouch: 'Tap a dot to trace it. Drag to move. Pinch to zoom.',
  reset: 'Reset view',
  list: 'Read the graph as a list',
  connected: 'Connected to',
  kindCentre: 'Me',
  kindGroup: 'Group',
  kindSkill: 'Skill',
  kindProject: 'Project',
  kindCourse: 'Course',
  kindInterest: 'Interest',
  open: 'Press Enter to open the case study.',
};

const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); // Unicode-aware (Cyrillic, Georgian)
const parts = (s) => String(s).split(/[,/&+|]| and /i).map(norm).filter(Boolean);

/** True if a tool/term written in a project refers to this skill. */
function mentions(skill, term) {
  const t = norm(term);
  if (!t) return false;
  if ((skill.match || []).some((m) => norm(m) === t)) return true;
  const n = norm(skill.name);
  if (n === t || norm(skill.short || '') === t) return true;
  if (parts(skill.name).some((p) => p === t)) return true;
  if (parts(term).some((p) => p === n || parts(skill.name).includes(p))) return true;
  // Containment only for longer words, so 'ui' never matches 'luau'.
  const [a, b] = n.length < t.length ? [n, t] : [t, n];
  return a.length >= 5 && b.includes(a);
}

/** Loose match between an interest and a project category ('UI/UX design' ~ 'UI/UX'). */
function related(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  const [s, l] = x.length < y.length ? [x, y] : [y, x];
  return s.length >= 4 && l.includes(s);
}

export function graphData(site) {
  const nodes = [];
  const edges = [];
  const seen = new Set();
  const add = (n) => { nodes.push(n); return n; };
  const link = (a, b) => {
    if (!a || !b || a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([a, b]);
  };

  const centre = add({ id: 'me', kind: 'centre', label: site.profile?.shortName || site.profile?.name || 'Me', full: site.profile?.name || '' });

  const skills = [];
  // Ids are index-based so names in any script (e.g. Cyrillic) never collide.
  const levelName = (l) => site.ui?.levels?.[l] || l;
  (site.skills || []).forEach((g, gi) => {
    const gid = `g:${gi}`;
    add({ id: gid, kind: 'group', label: g.group });
    link(centre.id, gid);
    (g.items || []).forEach((s, si) => {
      const tier = Math.max(0, LEVELS.indexOf(s.level)) + 1;
      const node = add({
        id: `s:${gi}-${si}`, kind: 'skill', label: s.short || s.name, full: s.name,
        level: s.level, levelLabel: levelName(s.level), tier, note: clean(s.note || ''), group: g.group,
      });
      skills.push([s, node]);
      link(gid, node.id);
    });
  });

  const projects = (site.projects || []).filter((p) => !p.hidden);
  for (const p of projects) {
    const node = add({ id: `p:${p.slug}`, kind: 'project', label: clean(p.title), href: `${site.base || ''}/projects/${p.slug}/`, categories: p.categories || [] });
    const terms = [...(p.tools || [])];
    let hit = false;
    for (const [s, sn] of skills) if (terms.some((t) => mentions(s, t))) { link(sn.id, node.id); hit = true; }
    if (!hit) link(centre.id, node.id); // never leave a project floating
  }

  (site.courses || []).forEach((c, ci) => {
    const title = clean(c.title);
    const short = title.split(':')[0].trim() || title;
    const node = add({ id: `c:${ci}`, kind: 'course', label: short, full: `${c.provider ? `${c.provider}: ` : ''}${title}${c.result ? ` (${c.result})` : ''}` });
    const words = [...(c.skills || []), ...title.split(/[\s:,/()]+/)];
    let hit = false;
    for (const [s, sn] of skills) if (words.some((w) => mentions(s, w))) { link(sn.id, node.id); hit = true; }
    if (!hit) link(centre.id, node.id);
  });

  for (const [ii, i] of (site.interests || []).entries()) {
    if (nodes.length >= MAX_NODES) break;
    const node = add({ id: `i:${ii}`, kind: 'interest', label: i });
    link(centre.id, node.id);
    for (const p of projects) if ((p.categories || []).some((cat) => related(i, cat))) link(node.id, `p:${p.slug}`);
  }

  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: edges.filter(([a, b]) => ids.has(a) && ids.has(b)) };
}

const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

export function knowledgeGraph(site) {
  const ui = { ...UI, ...(site.ui?.graph || {}) };
  const data = graphData(site);
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const nb = new Map(data.nodes.map((n) => [n.id, []]));
  for (const [a, b] of data.edges) { nb.get(a).push(b); nb.get(b).push(a); }
  const kindName = { centre: ui.kindCentre, group: ui.kindGroup, skill: ui.kindSkill, project: ui.kindProject, course: ui.kindCourse, interest: ui.kindInterest };
  const strings = { connected: ui.connected, open: ui.open, kinds: kindName };
  const kinds = new Set(data.nodes.map((n) => n.kind));

  const legend = [
    ['skill', ui.legendSkill], ['project', ui.legendProject], ['group', ui.legendGroup],
    ['course', ui.legendCourse], ['interest', ui.legendInterest],
  ].filter(([k]) => kinds.has(k));

  return html`<figure class="kgraph" data-kgraph data-reveal tabindex="0" aria-label="${`${ui.title}. ${ui.hint}`}" aria-describedby="kgraph-caption">
    <div class="kgraph__stage">
      <canvas class="kgraph__canvas" aria-hidden="true"></canvas>
      <p class="kgraph__hint" aria-hidden="true"><span class="kgraph__hint-fine">${ui.hint}</span><span class="kgraph__hint-touch">${ui.hintTouch}</span></p>
      <button class="kgraph__reset" type="button" data-kgraph-reset hidden>${ui.reset}</button>
    </div>
    <p class="visually-hidden" aria-live="polite" data-kgraph-live></p>
    <figcaption class="kgraph__caption">
      <span class="kgraph__title">${ui.title}</span>
      <span id="kgraph-caption" class="kgraph__text">${ui.caption}</span>
      <ul class="kgraph__legend" role="list">
        ${legend.map(([k, label]) => html`<li><span class="kgraph__key kgraph__key--${k}" aria-hidden="true"></span>${label}</li>`)}
      </ul>
    </figcaption>
    <details class="kgraph__list">
      <summary>${ui.list}</summary>
      <ul>
        ${data.nodes.filter((n) => n.kind !== 'centre').map((n) => {
          const links = nb.get(n.id).map((id) => byId.get(id)).filter((m) => m.kind !== 'centre').map((m) => m.label);
          const label = n.href ? html`<a href="${n.href}">${n.full || n.label}</a>` : html`<strong>${n.full || n.label}</strong>`;
          return html`<li>${label}, ${kindName[n.kind].toLowerCase()}${n.levelLabel ? `, ${n.levelLabel}` : ''}${filled(n.note) ? html`. ${n.note}` : ''}${links.length ? `. ${ui.connected}: ${links.join(', ')}` : ''}.</li>`;
        })}
      </ul>
    </details>
    ${raw(`<script type="application/json" data-kgraph-data>${safeJson({ ...data, strings })}</script>`)}
  </figure>`;
}
