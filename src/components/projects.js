// Projects: each project is a wide row (media + text), alternating sides,
// then an honest "next window" row. Every project in content/projects/index.js
// appears automatically, in that order.

import { html, text, complete, clean } from '../lib/html.js';
import { statusTag } from './glyphs.js';
import { projectArt } from './project-art.js';

function media(project) {
  const c = project.cover;
  if (c?.src) {
    return html`<img src="${c.src}" alt="${c.alt || ''}" loading="lazy" decoding="async">`;
  }
  // No screenshot yet: a labelled line illustration, or a quiet title frame — never a fake screenshot.
  const art = projectArt(project.slug);
  if (art) return html`<div class="pmedia__art">${art}<span class="pmedia__cap">Illustration · screenshots coming soon</span></div>`;
  return html`<div class="pmedia__empty" aria-hidden="true"><span>${project.title}</span></div>`;
}

// "GAGNEX | AVATAR SHOP" → keep the bar with the second half so a line never ends on "|".
const titleParts = (t) => {
  const [a, b] = t.split(' | ');
  return b ? html`${a} <span class="nobr">| ${b}</span>` : t;
};

export function projectRow(project, i) {
  const href = `/projects/${project.slug}/`;
  const date = complete(project.date) ? clean(project.date) : '';
  return html`<article class="prow${i % 2 ? ' prow--flip' : ''}" data-reveal>
    <a class="pmedia" href="${href}" tabindex="-1" aria-hidden="true" data-light data-tilt>
      ${media(project)}
      ${project.cover?.caption && project.cover?.src ? html`<span class="pmedia__cap">${clean(project.cover.caption)}</span>` : ''}
    </a>
    <div class="prow__text">
      <div class="prow__meta">${statusTag(project.status)}${date ? html`<span class="data">${date}</span>` : ''}</div>
      <h3 class="prow__title"><a href="${href}">${titleParts(project.title)}</a></h3>
      <p class="prow__summary">${text(project.summary)}</p>
      <p class="prow__cats">${project.categories.join(', ')}</p>
      <p class="prow__more"><a href="${href}">Read case study<span class="visually-hidden">: ${project.title}</span><span class="arrow" aria-hidden="true">→</span></a></p>
    </div>
  </article>`;
}

export function projectsBody(site) {
  const visible = site.projects.filter((p) => !p.hidden);
  const featured = visible.find((p) => p.featured) || visible[0];
  const ordered = [featured, ...visible.filter((p) => p !== featured)].filter(Boolean);
  const next = site.sections.projects.next;
  return html`<div class="projects">
    ${ordered.map((p, i) => projectRow(p, i))}
    <aside class="pnext" aria-label="Next project" data-reveal>
      <span class="pnext__window" aria-hidden="true"></span>
      <div><h3 class="pnext__title">${next.heading}</h3><p>${text(next.body)}</p></div>
    </aside>
  </div>`;
}

// Kept for other pages that may want a compact card.
export const projectCard = projectRow;
