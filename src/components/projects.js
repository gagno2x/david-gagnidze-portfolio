// Projects (v2): each project is a "product stage" — a large framed preview (real artwork, or
// the project's interactive 3D model) with a stone info panel overlapping it. Every project has
// its own tint (see sections.css, [data-project]) but the same language. Every project in
// content/projects/index.js appears automatically, in that order (the featured one first).

import { html, text, complete, clean } from '../lib/html.js';
import { statusTag } from './glyphs.js';
import { projectModel } from './project-art.js';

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

// "GAGNEX | AVATAR SHOP" → keep the bar with the second half so a line never ends on "|".
export const titleParts = (t) => {
  const [a, b] = t.split(' | ');
  return b ? html`${a} <span class="nobr">| ${b}</span>` : t;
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
  const meta = [...(project.categories || []), ...(project.platforms || [])].filter(Boolean);
  return html`<article class="prow pshow${i % 2 ? ' pshow--flip' : ''}${isModel ? ' pshow--model' : ''}" data-project="${project.slug}" data-reveal>
    <div class="pshow__frame">
      <a class="pmedia pshow__media" href="${href}" tabindex="-1" aria-hidden="true" data-light>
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
      ${toolChips(project.tools)}
      ${meta.length ? html`<p class="pshow__cats">${meta.join(' · ')}</p>` : ''}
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
  <script type="module" src="/assets/showcase.js"></script>`;
}

// Kept for other pages that may want a compact card.
export const projectCard = projectRow;
