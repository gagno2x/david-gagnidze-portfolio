// Projects: each project is a wide row (media + text), alternating sides,
// then an honest "next window" row. Every project in content/projects/index.js
// appears automatically, in that order.

import { html, text, complete, clean } from '../lib/html.js';
import { statusTag } from './glyphs.js';
import { projectModel } from './project-art.js';

function media(project) {
  const c = project.cover;
  if (c?.src) {
    const img = html`<img class="pmedia__img" src="${c.src}" alt="${c.alt || ''}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`;
    // external images can disappear: keep the 3D model underneath as a fallback
    return c.fallbackModel ? html`${projectModel(project.slug)}${img}` : img;
  }
  // No screenshot yet: a small interactive hologram model of the project (poster SVG + WebGL).
  return projectModel(project.slug);
}

// "GAGNEX | AVATAR SHOP" → keep the bar with the second half so a line never ends on "|".
const titleParts = (t) => {
  const [a, b] = t.split(' | ');
  return b ? html`${a} <span class="nobr">| ${b}</span>` : t;
};

export function projectRow(project, i, site) {
  const href = `${site.base}/projects/${project.slug}/`;
  const date = complete(project.date) ? clean(project.date) : '';
  return html`<article class="prow${i % 2 ? ' prow--flip' : ''}" data-reveal>
    <a class="pmedia" href="${href}" tabindex="-1" aria-hidden="true" data-light data-tilt>
      ${media(project)}
      ${project.cover?.caption && project.cover?.src ? html`<span class="pmedia__cap">${clean(project.cover.caption)}</span>` : ''}
    </a>
    <div class="prow__text">
      <div class="prow__meta">${statusTag(project.status, site.ui.status)}${date ? html`<span class="data">${date}</span>` : ''}</div>
      <h3 class="prow__title"><a href="${href}">${titleParts(project.title)}</a></h3>
      <p class="prow__summary">${text(project.summary)}</p>
      <p class="prow__cats">${project.categories.join(', ')}</p>
      <p class="prow__more"><a href="${href}">${site.ui.readCase}<span class="visually-hidden">: ${project.title}</span><span class="arrow" aria-hidden="true">→</span></a></p>
    </div>
  </article>`;
}

export function projectsBody(site) {
  const visible = site.projects.filter((p) => !p.hidden);
  const featured = visible.find((p) => p.featured) || visible[0];
  const ordered = [featured, ...visible.filter((p) => p !== featured)].filter(Boolean);
  return html`<div class="projects">
    ${ordered.map((p, i) => projectRow(p, i, site))}
  </div>`;
}

// Kept for other pages that may want a compact card.
export const projectCard = projectRow;
