// Projects (v2.4): each project reads like the opening of a case study — a large framed preview
// (real artwork, or the project's 3D model) beside an editorial column: index and status, the
// name set as a title (a two-part name gets a metal rule instead of a bare "|"), the summary, a
// short spec list (what it is, where it runs, what it's built with) and the way in. Every project
// has its own tint ([data-project] in sections.css) and the same language. The preview carries a
// view-transition name, so opening the case study morphs the picture into the page's cover.
// Every project in content/projects/index.js appears automatically (the featured one first).

import { html, text, complete, clean } from '../lib/html.js';
import { statusTag } from './glyphs.js';
import { projectModel } from './project-art.js';
import { websitesFolder } from './websites.js';

/** The preview inside the frame: the real cover image, or the live 3D model. */
export function media(project, { size = 'card' } = {}) {
  const c = project.cover;
  if (c?.src) {
    const img = html`<img class="pmedia__img" src="${c.src}" alt="${c.alt || ''}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" data-parallax>`;
    // external images can disappear: keep the 3D model underneath as a fallback
    return c.fallbackModel ? html`${projectModel(project.slug, { size })}${img}` : img;
  }
  return projectModel(project.slug, { size });
}

// "GAGNEX | AVATAR SHOP" → "GAGNEX" as the name, a short metal rule, "AVATAR SHOP" as its
// subtitle on its own line. Screen readers still hear the original title with its bar.
export const titleParts = (t) => {
  const [a, b] = t.split(' | ');
  return b
    ? html`<span class="ptitle__a">${a}</span><span class="visually-hidden"> | </span><span class="ptitle__b"><span class="ptitle__rule" aria-hidden="true"></span>${b}</span>`
    : html`<span class="ptitle__a">${t}</span>`;
};

/** The view-transition name shared by a project's preview and its case-study cover. */
export const vtName = (slug) => `p-${String(slug).replace(/[^a-z0-9-]/gi, '')}`;

/** A short spec list for the case-study feel: kind, where it runs, what it's built with. */
export const specList = (project, u) => {
  const rows = [
    [u.specKind, (project.categories || []).filter(Boolean).join(' · ')],
    [u.specPlatforms, (project.platforms || []).filter(Boolean).join(' · ')],
    [u.specTools, (project.tools || []).map(clean).filter(Boolean).join(' · ')],
  ].filter(([k, v]) => k && v);
  return rows.length ? html`<dl class="pspec">${rows.map(([k, v]) => html`<div class="pspec__row"><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : '';
};

/** Small metal chips for the tools a project was built with. */
export const toolChips = (tools = []) => {
  const list = tools.map(clean).filter(Boolean);
  return list.length ? html`<ul class="mchips">${list.map((t) => html`<li class="mchip">${t}</li>`)}</ul>` : '';
};

export function projectRow(project, i, site) {
  const u = site.ui;
  const href = `${site.base}/projects/${project.slug}/`;
  const date = complete(project.date) ? clean(project.date) : '';
  const isModel = !project.cover?.src;
  const live = (project.links || []).filter((l) => l.href);
  return html`<article class="prow pshow${i % 2 ? ' pshow--flip' : ''}${isModel ? ' pshow--model' : ''}" data-project="${project.slug}" data-reveal>
    <div class="pshow__frame">
      <a class="pmedia pshow__media" href="${href}" tabindex="-1" aria-hidden="true" data-light style="${`view-transition-name: ${vtName(project.slug)}`}">
        ${media(project)}
        <span class="pshow__glare" aria-hidden="true"></span>
      </a>
      ${isModel && u.dragModel ? html`<span class="pshow__hint" aria-hidden="true"><i></i>${u.dragModel}</span>` : ''}
    </div>
    <div class="pshow__panel">
      <div class="pshow__top">
        <span class="pshow__index" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        ${statusTag(project.status, u.status)}${date ? html`<span class="data">${date}</span>` : ''}
      </div>
      <h3 class="pshow__title"><a href="${href}">${titleParts(project.title)}</a></h3>
      <p class="pshow__summary">${text(project.summary)}</p>
      ${specList(project, u)}
      <div class="pshow__actions">
        <a class="pshow__cta" href="${href}"><span>${u.readCase}</span><span class="visually-hidden">: ${project.title}</span><span class="pshow__cta-arrow" aria-hidden="true">→</span></a>
        ${live.slice(0, 1).map((l) => html`<a class="pshow__live" href="${l.href}" rel="noopener" target="_blank">${l.type}<span aria-hidden="true">↗</span></a>`)}
      </div>
    </div>
  </article>`;
}

export function projectsBody(site) {
  const visible = site.projects.filter((p) => !p.hidden);
  const featured = visible.find((p) => p.featured) || visible[0];
  const ordered = [featured, ...visible.filter((p) => p !== featured)].filter(Boolean);
  return html`<div class="projects showcase">
    ${ordered.map((p, i) => projectRow(p, i, site))}
  </div>
  ${websitesFolder(site)}
  <script type="module" src="/assets/showcase.js"></script>`;
}

// Kept for other pages that may want a compact card.
export const projectCard = projectRow;
