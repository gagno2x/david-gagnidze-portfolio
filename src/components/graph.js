// Knowledge graph (Obsidian-style) for the Skills section.
// Nodes and edges are computed at build time from content/record.js + content/projects/*.js,
// so the graph updates by itself when content changes. src/scripts/graph.js draws it on a canvas.
// The <details> list below the canvas is the accessible source of truth (same data, as text).
//
// Nodes: centre (profile.shortName) → groups → skills (size = level) → sub-skills (`parts`) / projects / courses,
//        plus an "Interests" branch with the interests (small), linked to projects whose categories match.
// Branches (groups, the interests branch, skills with `parts`) carry `branch` + `open` (initial state);
// src/scripts/graph.js lets visitors open and close them. The list below always shows every node.
// Skill ↔ skill links: `related: ['Other skill']` on a skill in record.js (plus RELATED below).
// A skill links to a project when the project's `tools` mention it:
//   'Lua / Luau' matches 'Luau', 'Web development, FastAPI' matches 'FastAPI'.
//   Add `match: ['Other name']` to a skill in record.js for anything the fuzzy match misses.

import { html, raw, clean, filled } from '../lib/html.js';

// Honest levels, weakest → strongest. Tier 1–4 sets node size and brightness.
const LEVELS = ['Explored', 'Currently learning', 'Basic knowledge', 'Use regularly'];
const MAX_NODES = 56;
// Known skill ↔ skill links (normalised skill name → terms). A skill can also list `related: [...]` in record.js.
const RELATED = { python: ['FastAPI'] };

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
  // Branches (open / close) and the detail card. Real strings live in ui.graph (content/site.js).
  legendPart: 'Sub-skill',
  legendBranch: 'Branch: click to open or close',
  kindPart: 'Sub-skill',
  interests: 'Interests',
  toggleOpen: 'Click to open',
  toggleClose: 'Click to close',
  tapOpen: 'Tap to open',
  tapClose: 'Tap to close',
  toggleKey: 'Press Enter to open or close.',
  opened: 'opened',
  closed: 'closed',
  items: { one: '{n} item', other: '{n} items' },
  close: 'Close',
  usedIn: 'Used in',
  learnedIn: 'Learned in',
  partOf: 'Part of',
  includes: 'Includes',
  noProjects: 'Not linked to a project yet.',
  // Full-screen ("enter the graph") mode.
  enter: 'Open full screen',
  exit: 'Close full screen',
  escHint: 'Esc to close',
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

export function graphData(site, ui = UI) {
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
    add({ id: gid, kind: 'group', label: g.group, parent: centre.id, branch: true, open: true });
    link(centre.id, gid);
    (g.items || []).forEach((s, si) => {
      const tier = Math.max(0, LEVELS.indexOf(s.level)) + 1;
      const id = `s:${gi}-${si}`;
      const subs = (s.parts || []).filter(Boolean);
      const node = add({
        id, kind: 'skill', label: s.short || s.name, full: s.name, parent: gid,
        level: s.level, levelLabel: levelName(s.level), tier, note: filled(s.note) ? clean(s.note) : '', group: g.group,
        ...(subs.length ? { branch: true, open: false } : {}),
      });
      skills.push([s, node]);
      link(gid, node.id);
      // Sub-skills: small dots around their skill, folded away at first.
      subs.forEach((p, pi) => {
        add({ id: `${id}.${pi}`, kind: 'part', label: p, term: p, parent: id, of: node.label });
        link(id, `${id}.${pi}`);
      });
    });
  });

  // Skill ↔ skill: `related: [...]` in record.js, plus a few known pairs (RELATED).
  for (const [s, sn] of skills) {
    const wants = [...(s.related || []), ...(RELATED[norm(s.name)] || [])];
    for (const [o, on] of skills) if (on !== sn && wants.some((w) => mentions(o, w))) link(sn.id, on.id);
  }
  // Sub-skill ↔ another skill it names ('Luau scripting' → Lua / Luau, 'Game UI' → UI / GUI / UX).
  for (const n of nodes.filter((x) => x.kind === 'part')) {
    const words = String(n.term).split(/\s+/);
    for (const [s, sn] of skills) if (sn.id !== n.parent && words.some((w) => mentions(s, w))) link(n.id, sn.id);
  }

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
    const short = c.short || title.split(':')[0].trim() || title; // `short` in record.js when two courses share a name
    const node = add({ id: `c:${ci}`, kind: 'course', label: short, full: `${c.provider ? `${c.provider}: ` : ''}${title}${c.result ? ` (${c.result})` : ''}` });
    const words = [...(c.skills || []), ...title.split(/[\s:,/()]+/)];
    let hit = false;
    for (const [s, sn] of skills) if (words.some((w) => mentions(s, w))) { link(sn.id, node.id); hit = true; }
    if (!hit) link(centre.id, node.id);
  });

  // Interests: their own small cluster under one branch, folded away at first.
  const interests = (site.interests || []).filter(Boolean);
  if (interests.length) {
    const hub = add({ id: 'g:interests', kind: 'group', label: ui.interests, parent: centre.id, branch: true, open: false, hub: true });
    link(centre.id, hub.id);
    for (const [ii, i] of interests.entries()) {
      if (nodes.length >= MAX_NODES) break;
      const node = add({ id: `i:${ii}`, kind: 'interest', label: i, parent: hub.id });
      link(hub.id, node.id);
      for (const p of projects) if ((p.categories || []).some((cat) => related(i, cat))) link(node.id, `p:${p.slug}`);
    }
  }

  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: edges.filter(([a, b]) => ids.has(a) && ids.has(b)) };
}

const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

export function knowledgeGraph(site) {
  const ui = { ...UI, ...(site.ui?.graph || {}) };
  const data = graphData(site, ui);
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const nb = new Map(data.nodes.map((n) => [n.id, []]));
  for (const [a, b] of data.edges) { nb.get(a).push(b); nb.get(b).push(a); }
  const kindName = { centre: ui.kindCentre, group: ui.kindGroup, skill: ui.kindSkill, part: ui.kindPart, project: ui.kindProject, course: ui.kindCourse, interest: ui.kindInterest };
  const pick = (...keys) => Object.fromEntries(keys.map((k) => [k, ui[k]]));
  const strings = {
    ...pick('connected', 'open', 'toggleOpen', 'toggleClose', 'tapOpen', 'tapClose', 'toggleKey', 'opened', 'closed', 'items',
      'usedIn', 'learnedIn', 'partOf', 'includes', 'noProjects'),
    kinds: kindName, lang: site.lang || 'en',
  };
  const kinds = new Set(data.nodes.map((n) => n.kind));

  const legend = [
    ['skill', ui.legendSkill], ['part', ui.legendPart], ['project', ui.legendProject], ['group', ui.legendGroup],
    ['course', ui.legendCourse], ['interest', ui.legendInterest], ['branch', ui.legendBranch],
  ].filter(([k]) => kinds.has(k) || (k === 'branch' && data.nodes.some((n) => n.branch)));

  return html`<figure class="kgraph" data-kgraph data-reveal tabindex="0" aria-label="${`${ui.title}. ${ui.hint}`}" aria-describedby="kgraph-caption">
    <div class="kgraph__body" data-kgraph-body>
    <div class="kgraph__stage">
      <span class="kgraph__frame" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <canvas class="kgraph__canvas" aria-hidden="true"></canvas>
      <p class="kgraph__hint" aria-hidden="true"><span class="kgraph__hint-fine">${ui.hint}</span><span class="kgraph__hint-touch">${ui.hintTouch}</span></p>
      <button class="kgraph__reset" type="button" data-kgraph-reset hidden>${ui.reset}</button>
      <button class="kgraph__enter" type="button" data-kgraph-enter aria-expanded="false" data-label-enter="${ui.enter}" data-label-exit="${ui.exit}" hidden>
        <svg class="kgraph__enter-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path class="kgraph__enter-in" d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path class="kgraph__enter-out" d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="kgraph__enter-label" data-kgraph-enter-label>${ui.enter}</span>
        <kbd class="kgraph__esc" aria-hidden="true">${ui.escHint}</kbd>
      </button>
      <div class="kgraph__card" data-kgraph-card role="group" aria-labelledby="kgraph-card-title" hidden>
        <button class="kgraph__card-close" type="button" data-kgraph-close aria-label="${ui.close}"><span aria-hidden="true">×</span></button>
        <p class="kgraph__card-kind" data-kgraph-card-kind></p>
        <p class="kgraph__card-title" id="kgraph-card-title" data-kgraph-card-title></p>
        <p class="kgraph__card-note" data-kgraph-card-note></p>
        <div class="kgraph__card-links" data-kgraph-card-links></div>
      </div>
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
          const links = nb.get(n.id).map((id) => byId.get(id)).filter((m) => m.kind !== 'centre' && m.id !== n.parent).map((m) => m.label);
          const parent = n.parent && byId.get(n.parent);
          const label = n.href ? html`<a href="${n.href}">${n.full || n.label}</a>` : html`<strong>${n.full || n.label}</strong>`;
          return html`<li>${label}, ${kindName[n.kind].toLowerCase()}${n.levelLabel ? `, ${n.levelLabel}` : ''}${parent && n.kind === 'part' ? `, ${ui.partOf.toLowerCase()} ${parent.full || parent.label}` : ''}${filled(n.note) ? html`. ${n.note}` : ''}${links.length ? `. ${ui.connected}: ${links.join(', ')}` : ''}.</li>`;
        })}
      </ul>
    </details>
    </div>
    ${raw(`<script type="application/json" data-kgraph-data>${safeJson({ ...data, strings })}</script>`)}
  </figure>`;
}
