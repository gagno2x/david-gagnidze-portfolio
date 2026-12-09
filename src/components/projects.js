// Projects section on the home page: featured project large, others two-up,
// then an honest "next project" slot. Adds itself automatically for every
// project listed in content/projects/index.js.

import { html, text, complete, clean } from '../lib/html.js';
import { figure } from './figure.js';
import { statusTag, arrow } from './glyphs.js';

export function projectCard(project, { featured = false } = {}) {
  const href = `/projects/${project.slug}/`;
  const date = complete(project.date) ? clean(project.date) : '';
  return html`<article class="project-card${featured ? ' project-card--featured' : ''}">
    <a class="project-card__media" href="${href}" tabindex="-1" aria-hidden="true">${figure(project.cover, { ratio: '16 / 10' })}</a>
    <div class="project-card__body">
      <ul class="project-card__meta" aria-label="Project details">
        <li>${statusTag(project.status)}</li>
        <li class="project-card__cats">${project.categories.join(', ')}</li>
        ${date ? html`<li class="project-card__date tabular">${date}</li>` : ''}
      </ul>
      <h3 class="project-card__title"><a href="${href}">${project.title}</a></h3>
      <p class="project-card__summary">${text(project.summary)}</p>
      <p class="project-card__more"><a href="${href}">Read case study<span class="visually-hidden">: ${project.title}</span>${arrow()}</a></p>
    </div>
  </article>`;
}

export function projectsBody(site) {
  const visible = site.projects.filter((p) => !p.hidden);
  const featured = visible.find((p) => p.featured) || visible[0];
  const rest = visible.filter((p) => p !== featured);
  const next = site.sections.projects.next;

  return html`<div class="projects">
    ${featured ? projectCard(featured, { featured: true }) : ''}
    <div class="projects__grid">
      ${rest.map((p) => projectCard(p))}
      <aside class="project-next" aria-label="Next project">
        <div class="project-next__window" aria-hidden="true"></div>
        <h3 class="project-next__title">${next.heading}</h3>
        <p>${text(next.body)}</p>
      </aside>
    </div>
  </div>`;
}
