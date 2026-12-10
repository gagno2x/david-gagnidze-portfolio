// Knowledge graph (Obsidian-style) for the Skills section.
// Nodes and edges are computed at build time from content/record.js + content/projects/*.js,
// so the graph updates by itself when content changes. src/scripts/graph.js draws it on a canvas.
// The <details> list below the canvas is the accessible source of truth (same data, as text).
//
// Nodes: centre (profile.shortName) → groups → skills (size = level) → sub-skills (`parts`) / courses,
//        knowledge areas (content/record.js `knowledgeAreas`) between tools and projects:
//        tool → area (→ next area) → project, e.g. Python → Programming → Backend; Blender → 3D modelling →
//        Environment design → LanternRow. Plus an "Interests" branch, linked to projects whose categories match.
// A direct tool → project line is drawn only when no area already connects the two.
// Branches (groups, the interests branch, skills with `parts`) carry `branch` + `open` (initial state);
// src/scripts/graph.js lets visitors open and close them. The list below always shows every node.
// Skill ↔ skill links: `related: ['Other skill']` on a skill in record.js (plus RELATED below).
// A skill links to a project when the project's `tools` mention it:
//   'Lua / Luau' matches 'Luau', 'Web development, FastAPI' matches 'FastAPI'.
//   Add `match: ['Other name']` to a skill in record.js for anything the fuzzy match misses.

import { html, raw, clean, filled } from '../lib/html.js';

// Honest levels, weakest → strongest. Tier 1–4 sets node size and brightness.
const LEVELS = ['Explored', 'Currently learning', 'Basic knowledge', 'Use regularly'];
const MAX_NODES = 64;
// Known skill ↔ skill links (normalised skill name → terms). A skill can also list `related: [...]` in record.js.
const RELATED = { python: ['FastAPI'] };

const UI = {
  title: 'Skills graph',
  legendArea: 'Area',
  kindArea: 'Area of knowledge',
  search: 'Find a skill, area or project',
  searchLabel: 'Search the graph',
  noResults: 'Nothing found',
  filters: 'Show',
  filterTools: 'Tools',
  filterAreas: 'Areas',
  filterProjects: 'Projects',
  filterCourses: 'Courses',
  filterInterests: 'Interests',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  related: 'Related',
  leadsTo: 'Leads to',
  tools: 'Tools',
  areas: 'Areas',
  openCase: 'Open the case study',
  chain: 'Path',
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
  listIntro: 'The same map as text: each area of knowledge, the tools in it and where they lead.',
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

  // Knowledge areas (between tools and projects).
  const areaNodes = [];
  const partNodes = nodes.filter((n) => n.kind === 'part');
  (site.knowledgeAreas || []).forEach((ar, ai) => {
    if (!ar?.label) return;
    const node = add({ id: `a:${ar.id || ai}`, kind: 'area', label: clean(ar.label), rank: 1, members: [] });
    areaNodes.push([ar, node]);
    for (const [s, sn] of skills) if ((ar.tools || []).some((t) => norm(t) === norm(s.name) || mentions(s, t))) { link(sn.id, node.id); node.members.push(sn.id); }
    for (const pn of partNodes) if ((ar.parts || []).some((t) => norm(t) === norm(pn.label))) link(pn.id, node.id);
  });
  const areaById = new Map(areaNodes.map(([ar, n]) => [ar.id, n]));
  for (const [ar, n] of areaNodes) for (const nx of ar.next || []) {
    const m = areaById.get(nx);
    if (m) { link(n.id, m.id); m.rank = 2; }
  }

  const projects = (site.projects || []).filter((p) => !p.hidden);
  for (const p of projects) {
    const node = add({ id: `p:${p.slug}`, kind: 'project', label: clean(p.title), href: `${site.base || ''}/projects/${p.slug}/`, categories: p.categories || [], rank: 3, tools: [] });
    const terms = [...(p.tools || [])];
    // areas this project sits in: by category, or by an area's project tool
    const inAreas = new Set();
    for (const [ar, an] of areaNodes) {
      const byCat = (ar.projects || []).some((c) => (p.categories || []).some((pc) => norm(pc) === norm(c)));
      const byTool = (ar.projectTools || []).some((t) => terms.some((pt) => norm(pt) === norm(t)));
      if (byCat || byTool) { link(an.id, node.id); inAreas.add(an.id); }
    }
    let hit = inAreas.size > 0;
    for (const [s, sn] of skills) {
      if (!terms.some((t) => mentions(s, t))) continue;
      sn.usedIn = [...(sn.usedIn || []), node.id];
      node.tools.push(sn.id);
      hit = true;
      // Direct tool → project line only when no area of this tool already reaches the project.
      const viaArea = areaNodes.some(([, an]) => inAreas.has(an.id) && an.members.includes(sn.id))
        || areaNodes.some(([ar, an]) => an.members.includes(sn.id) && (ar.next || []).some((nx) => inAreas.has(areaById.get(nx)?.id)));
      if (!viaArea) link(sn.id, node.id);
    }
    if (!hit) link(centre.id, node.id); // never leave a project floating
  }
  // An area with no tool and no parent area hangs off the centre so it is never alone.
  for (const [, an] of areaNodes) if (!edges.some(([a, b]) => (a === an.id || b === an.id) && !String(a === an.id ? b : a).startsWith('p:'))) link(centre.id, an.id);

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

/** The graph as structured text: areas → their tools → where they lead; then tools by group, projects,
 *  courses and interests. Same facts as the canvas, readable without touching it (and by screen readers). */
function outline(data, byId, nb, ui) {
  const of = (id) => byId.get(id);
  const near = (id, kind) => (nb.get(id) || []).map(of).filter((m) => m && m.kind === kind);
  const name = (n) => n.full || n.label;
  const link = (n) => (n.href ? html`<a href="${n.href}">${name(n)}</a>` : name(n));
  const join = (arr) => arr.map((x, i) => html`${i ? ', ' : ''}${x}`);
  const level = (n) => (n.levelLabel ? html`<span class="kl__level kl__level--${n.tier || 0}">${n.levelLabel}</span>` : '');
  const parts = (n) => data.nodes.filter((m) => m.kind === 'part' && m.parent === n.id);
  const nodes = (k) => data.nodes.filter((n) => n.kind === k);
  const usedIn = (s) => (s.usedIn || []).map(of).filter(Boolean);
  const row = (label, items) => (items.length ? html`<div class="kl__row"><dt>${label}</dt><dd>${join(items)}</dd></div>` : '');

  const areas = nodes('area');
  const groups = nodes('group').filter((g) => !g.hub);
  const projects = nodes('project');
  const courses = nodes('course');
  const interests = nodes('interest');

  return html`<div class="kgraph__outline">
    ${ui.listIntro ? html`<p class="kl__intro">${ui.listIntro}</p>` : ''}
    ${areas.length ? html`<section class="kl__block" aria-labelledby="kl-areas">
      <h4 class="kl__h" id="kl-areas">${ui.filterAreas}</h4>
      <ol class="kl__cards">${areas.map((a) => {
        const tools = near(a.id, 'skill');
        const next = near(a.id, 'area').filter((m) => (m.rank || 0) > (a.rank || 0));
        const projs = near(a.id, 'project');
        return html`<li class="kl__card"><h5 class="kl__name">${a.label}</h5><dl>
          ${row(ui.tools, tools.map(name))}
          ${row(ui.leadsTo, next.map(name))}
          ${row(ui.filterProjects, projs.map(link))}
        </dl></li>`;
      })}</ol>
    </section>` : ''}
    <section class="kl__block" aria-labelledby="kl-tools">
      <h4 class="kl__h" id="kl-tools">${ui.filterTools}</h4>
      ${groups.map((g) => html`<div class="kl__group"><h5 class="kl__sub">${g.label}</h5><ul class="kl__tools">${nodes('skill').filter((s) => s.parent === g.id).map((s) => html`<li class="kl__tool">
        <span class="kl__tool-head"><strong>${name(s)}</strong>${level(s)}</span>
        <dl>
          ${row(ui.includes, parts(s).map((p) => p.label))}
          ${row(ui.usedIn, usedIn(s).map(link))}
          ${row(ui.learnedIn, near(s.id, 'course').map(name))}
          ${row(ui.related, near(s.id, 'skill').map(name))}
        </dl>${filled(s.note) ? html`<p class="kl__note">${s.note}</p>` : ''}
      </li>`)}</ul></div>`)}
    </section>
    ${projects.length ? html`<section class="kl__block" aria-labelledby="kl-projects">
      <h4 class="kl__h" id="kl-projects">${ui.filterProjects}</h4>
      <ul class="kl__cards">${projects.map((p) => html`<li class="kl__card"><h5 class="kl__name">${link(p)}</h5><dl>
        ${row(ui.tools, (p.tools || []).map(of).filter(Boolean).map(name))}
        ${row(ui.areas, near(p.id, 'area').map(name))}
      </dl></li>`)}</ul>
    </section>` : ''}
    ${courses.length || interests.length ? html`<section class="kl__block kl__block--pair">
      ${courses.length ? html`<div><h4 class="kl__h">${ui.filterCourses}</h4><ul class="kl__plain">${courses.map((c) => html`<li>${c.full || c.label}</li>`)}</ul></div>` : ''}
      ${interests.length ? html`<div><h4 class="kl__h">${ui.filterInterests}</h4><p class="kl__plain">${interests.map((x) => x.label).join(' · ')}</p></div>` : ''}
    </section>` : ''}
  </div>`;
}

export function knowledgeGraph(site) {
  const ui = { ...UI, ...(site.ui?.graph || {}) };
  const data = graphData(site, ui);
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const nb = new Map(data.nodes.map((n) => [n.id, []]));
  for (const [a, b] of data.edges) { nb.get(a).push(b); nb.get(b).push(a); }
  const kindName = { centre: ui.kindCentre, group: ui.kindGroup, skill: ui.kindSkill, part: ui.kindPart, project: ui.kindProject, course: ui.kindCourse, interest: ui.kindInterest, area: ui.kindArea };
  const pick = (...keys) => Object.fromEntries(keys.map((k) => [k, ui[k]]));
  const strings = {
    ...pick('connected', 'open', 'toggleOpen', 'toggleClose', 'tapOpen', 'tapClose', 'toggleKey', 'opened', 'closed', 'items',
      'usedIn', 'learnedIn', 'partOf', 'includes', 'noProjects', 'noResults', 'related', 'leadsTo', 'tools', 'areas', 'openCase', 'chain'),
    kinds: kindName, lang: site.lang || 'en',
  };
  const kinds = new Set(data.nodes.map((n) => n.kind));

  const legend = [
    ['skill', ui.legendSkill], ['part', ui.legendPart], ['area', ui.legendArea], ['project', ui.legendProject], ['group', ui.legendGroup],
    ['course', ui.legendCourse], ['interest', ui.legendInterest], ['branch', ui.legendBranch],
  ].filter(([k]) => kinds.has(k) || (k === 'branch' && data.nodes.some((n) => n.branch)));

  const filterKinds = [
    ['skill', ui.filterTools, kinds.has('skill')], ['area', ui.filterAreas, kinds.has('area')], ['project', ui.filterProjects, kinds.has('project')],
    ['course', ui.filterCourses, kinds.has('course')], ['interest', ui.filterInterests, kinds.has('interest')],
  ].filter(([, , has]) => has);
  const icon = (d) => raw(`<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`);

  return html`<figure class="kgraph" data-kgraph data-reveal tabindex="0" aria-label="${`${ui.title}. ${ui.hint}`}" aria-describedby="kgraph-caption">
    <div class="kgraph__body" data-kgraph-body>
    <div class="kgraph__bar" data-kgraph-bar hidden>
      <div class="kgraph__search" role="search">
        ${icon('M7 12.2A5.2 5.2 0 1 0 7 1.8a5.2 5.2 0 0 0 0 10.4ZM14.2 14.2l-3.5-3.5')}
        <input class="kgraph__q" type="search" id="kgraph-q" data-kgraph-q placeholder="${ui.search}" aria-label="${ui.searchLabel}" autocomplete="off" spellcheck="false"
          role="combobox" aria-expanded="false" aria-controls="kgraph-results" aria-autocomplete="list">
        <ul class="kgraph__results" id="kgraph-results" role="listbox" aria-label="${ui.searchLabel}" data-kgraph-results hidden></ul>
      </div>
      <div class="kgraph__filters" role="group" aria-label="${ui.filters}">
        ${filterKinds.map(([k, label]) => html`<button class="kgraph__filter" type="button" data-kgraph-filter="${k}" aria-pressed="true"><span class="kgraph__key kgraph__key--${k}" aria-hidden="true"></span>${label}</button>`)}
      </div>
      <div class="kgraph__zoom" role="group" aria-label="${`${ui.zoomIn} / ${ui.zoomOut}`}">
        <button type="button" data-kgraph-zoom="out" aria-label="${ui.zoomOut}">${icon('M3.5 8h9')}</button>
        <button type="button" data-kgraph-zoom="in" aria-label="${ui.zoomIn}">${icon('M3.5 8h9M8 3.5v9')}</button>
      </div>
    </div>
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
        <span class="kgraph__card-grip" aria-hidden="true"></span>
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
      ${outline(data, byId, nb, ui)}
    </details>
    </div>
    ${raw(`<script type="application/json" data-kgraph-data>${safeJson({ ...data, strings })}</script>`)}
  </figure>`;
}
