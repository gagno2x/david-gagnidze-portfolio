// Two honest skill diagrams, generated from content/record.js + content/projects/*.js.
// No percentages: position only encodes the four named levels and real usage.
//  1. Orbit — rings are levels (closer to centre = used more), sectors are groups.
//  2. Map — lines connect each tool to the projects/courses where it was actually used.
// Both are SVG with text labels; the list below them stays the accessible source of truth.

import { html, raw, escape, clean } from '../lib/html.js';

const LEVELS = ['Use regularly', 'Basic knowledge', 'Currently learning', 'Explored'];
const RING = { 'Use regularly': 112, 'Basic knowledge': 182, 'Currently learning': 236, Explored: 276 };
const GLYPH = { 'Use regularly': 'lit', 'Basic knowledge': 'half', 'Currently learning': 'quarter', Explored: 'unlit' };
// Where each sector sits (clockwise from 12 o'clock), used in the caption.
const SECTOR_NAMES = { 2: ['right', 'left'], 3: ['upper right', 'bottom', 'upper left'], 4: ['upper right', 'lower right', 'lower left', 'upper left'] };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function win(x, y, state, size = 1) {
  const w = 11 * size, h = 15 * size;
  const fill = state === 'lit' ? 'var(--c-accent)' : 'var(--c-window)';
  let s = `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="1.5" fill="${fill}" stroke="${state === 'lit' ? '#F7C985' : 'var(--c-line-strong)'}"/>`;
  if (state === 'half') s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h / 2}" fill="var(--c-accent)"/>`;
  if (state === 'quarter') s += `<rect x="${x - w / 2}" y="${y + h / 4}" width="${w}" height="${h / 4}" fill="var(--c-accent)"/>`;
  return s;
}

export function skillOrbit(site) {
  const groups = site.skills;
  const present = LEVELS.filter((l) => groups.some((g) => g.items.some((i) => i.level === l)));
  const cx = 320, cy = 320;
  const span = 360 / groups.length;
  let out = '';      // decorative: rings, dividers, group names, centre
  let nodes = '';    // the skills (list items)

  // Rings + level labels (labels sit on the top-left diagonal, clear of nodes)
  for (const lvl of LEVELS) {
    if (!groups.some((g) => g.items.some((i) => i.level === lvl))) continue;
    const r = RING[lvl];
    out += `<circle class="orbit__ring orbit__ring--${slug(lvl)}" cx="${cx}" cy="${cy}" r="${r}"/>`;
  }
  // Sector dividers + group names
  groups.forEach((g, gi) => {
    const a0 = (-90 + gi * span) * Math.PI / 180;
    out += `<line class="orbit__divider" x1="${cx + Math.cos(a0) * 60}" y1="${cy + Math.sin(a0) * 60}" x2="${cx + Math.cos(a0) * 300}" y2="${cy + Math.sin(a0) * 300}"/>`;
  });
  // Nodes
  groups.forEach((g, gi) => {
    const byLevel = {};
    g.items.forEach((it) => (byLevel[it.level] ||= []).push(it));
    for (const [lvl, items] of Object.entries(byLevel)) {
      items.forEach((it, k) => {
        const deg = -90 + gi * span + span * ((k + 1) / (items.length + 1));
        const a = deg * Math.PI / 180, r = RING[lvl] || 276;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const right = Math.cos(a) >= -0.15;
        nodes += `<g class="orbit__node" data-skill="${slug(it.name)}" tabindex="0" role="listitem" aria-label="${escape(`${it.name}: ${it.level}, ${g.group}`)}">` +
          `<circle class="orbit__halo" cx="${x}" cy="${y}" r="24"/>${win(x, y, GLYPH[lvl] || 'unlit', 1.25)}` +
          `<text class="orbit__label" x="${x + (right ? 20 : -20)}" y="${y + 1}" text-anchor="${right ? 'start' : 'end'}" dominant-baseline="middle">${escape(it.short || it.name)}</text></g>`;
      });
    }
  });
  // Centre
  out += `<circle class="orbit__core" cx="${cx}" cy="${cy}" r="46"/>` +
    `<text class="orbit__core-label" x="${cx}" y="${cy - 6}" text-anchor="middle">Daily</text>` +
    `<text class="orbit__core-sub" x="${cx}" y="${cy + 14}" text-anchor="middle">tools</text>`;

  return html`<figure class="diagram diagram--orbit" data-reveal data-tilt>
    <div class="diagram__canvas">${raw(`<svg viewBox="-150 -10 940 660" role="group" aria-label="Skill orbit: rings show how often I use each tool"><g aria-hidden="true">${out}</g><g role="list">${nodes}</g></svg>`)}</div>
    <figcaption class="diagram__caption">
      <span class="diagram__title">Skill orbit</span>
      <span>Closer to the centre means I use it more. Rings: ${present.map((l, i) => html`${i ? ', ' : ''}<span class="diagram__key">${l.toLowerCase()}</span>`)}.</span>
      <span>Sectors: ${groups.map((g, gi) => html`${gi ? ', ' : ''}<span class="diagram__key">${g.group}</span> (${SECTOR_NAMES[groups.length]?.[gi] || ''})`)}.</span>
    </figcaption>
  </figure>`;
}

export function skillMap(site) {
  // Left: tools that appear in projects/courses. Right: projects + courses.
  const targets = [
    ...site.projects.filter((p) => !p.hidden).map((p) => ({ id: p.slug, label: p.title, href: `/projects/${p.slug}/`, tools: p.tools || [], kind: 'Project' })),
    ...site.courses.map((c) => ({ id: slug(c.provider + '-' + c.title), label: `${c.provider}: Python course`, href: '', tools: ['Python'], kind: 'Course' })),
  ];
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
  const allSkills = site.skills.flatMap((g) => g.items);
  const uses = (skill, tool) => {
    const n = norm(skill.name), t = norm(tool);
    return n === t || n.includes(t) || t.includes(n) || (skill.match || []).some((m) => norm(m) === t);
  };
  const tools = allSkills.filter((s) => targets.some((t) => t.tools.some((tool) => uses(s, tool))));
  if (!tools.length) return '';

  const rowH = 78, top = 20;
  const h = Math.max(tools.length, targets.length) * rowH + top * 2;
  const lx = 250, rx = 520;
  const ly = (i) => top + (h - top * 2 - tools.length * rowH) / 2 + i * rowH + rowH / 2;
  const ry = (i) => top + (h - top * 2 - targets.length * rowH) / 2 + i * rowH + rowH / 2;
  const WIDTH = { 'Use regularly': 9, 'Basic knowledge': 5, 'Currently learning': 3, Explored: 2 };
  let paths = '', left = '', right = '';

  tools.forEach((s, i) => {
    const y = ly(i);
    left += `<g class="map__tool" data-skill="${slug(s.name)}" tabindex="0" role="listitem" aria-label="${escape(s.name)}, ${escape(s.level)}">` +
      `<text x="${lx - 26}" y="${y}" text-anchor="end" dominant-baseline="middle">${escape(s.short || s.name)}</text>${win(lx - 8, y, GLYPH[s.level] || 'unlit', 1.1)}</g>`;
    targets.forEach((t, j) => {
      if (!t.tools.some((tool) => uses(s, tool))) return;
      const y2 = ry(j);
      const w = WIDTH[s.level] || 3;
      paths += `<path class="map__link" data-skill="${slug(s.name)}" data-target="${t.id}" stroke-width="${w}" d="M ${lx + 4} ${y} C ${(lx + rx) / 2} ${y}, ${(lx + rx) / 2} ${y2}, ${rx - 12} ${y2}"/>`;
    });
  });
  targets.forEach((t, j) => {
    const y = ry(j);
    const label = `<rect class="map__plate" x="${rx - 12}" y="${y - 26}" width="12" height="52" rx="3"/><text x="${rx + 14}" y="${y - 9}" class="map__target" dominant-baseline="middle">${escape(clean(t.label))}</text><text x="${rx + 14}" y="${y + 17}" class="map__kind" dominant-baseline="middle">${t.kind}</text>`;
    right += `<g class="map__node" data-target="${t.id}">${t.href ? `<a href="${t.href}" aria-label="${escape(clean(t.label))}, ${t.kind.toLowerCase()}">${label}</a>` : `<g aria-hidden="true">${label}</g>`}</g>`;
  });
  const defs = `<defs><linearGradient id="ribbon" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--c-holo)" stop-opacity="0.15"/><stop offset="0.5" stop-color="var(--c-holo)" stop-opacity="0.55"/><stop offset="1" stop-color="var(--c-accent)" stop-opacity="0.8"/></linearGradient></defs>`;

  return html`<figure class="diagram diagram--map" data-reveal data-tilt>
    <div class="diagram__canvas">${raw(`<svg viewBox="0 0 860 ${h}" role="group" aria-label="Which tools I used in which projects">${defs}<g aria-hidden="true">${paths}</g><g role="list">${left}</g>${right}</svg>`)}</div>
    <figcaption class="diagram__caption"><span class="diagram__title">Where I used it</span><span>Each ribbon is a real project or course; thicker means I use the tool more. Hover a tool to trace it.</span></figcaption>
  </figure>`;
}
