// Case-study page, generated for every project in content/projects/.
// Sections with no content are skipped automatically.

import { html, text, paragraphs, filled, clean, complete } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { figure } from '../components/figure.js';
import { statusTag, external, arrow } from '../components/glyphs.js';

const block = (id, title, content) => (content ? html`<section class="case__section" aria-labelledby="${id}">
  <h2 id="${id}" class="case__h2">${title}</h2>${content}</section>` : '');

const has = filled;

export function renderProject(site, project) {
  const list = site.projects.filter((p) => !p.hidden);
  const i = list.indexOf(project);
  const prev = list[i - 1];
  const next = list[i + 1];
  const date = project.date;

  const facts = html`<dl class="case__facts">
    <div><dt>Status</dt><dd>${statusTag(project.status)}</dd></div>
    ${complete(date) ? html`<div><dt>When</dt><dd>${text(date)}</dd></div>` : ''}
    ${has(project.categories) ? html`<div><dt>Type</dt><dd>${project.categories.join(', ')}</dd></div>` : ''}
    ${has(project.tools) ? html`<div><dt>Tools</dt><dd><ul class="case__tools">${project.tools.map((t) => html`<li class="tag">${t}</li>`)}</ul></dd></div>` : ''}
    ${has(project.platforms) ? html`<div><dt>Runs on</dt><dd>${project.platforms.join(', ')}</dd></div>` : ''}
    ${has(project.links) ? html`<div><dt>Links</dt><dd><ul class="case__links">${project.links.map((l) => html`<li><a href="${l.href}" rel="noopener" target="_blank">${l.type}${external()}</a></li>`)}</ul></dd></div>` : ''}
  </dl>`;

  const body = html`<article class="case">
    <div class="container">
      <nav class="case__crumbs" aria-label="Breadcrumb"><a href="/#projects"><span class="arrow arrow--back" aria-hidden="true">←</span><span>All projects</span></a></nav>
      <header class="case__header">
        <h1 class="case__title">${project.title}</h1>
        <p class="case__summary">${text(project.summary)}</p>
      </header>
      ${project.cover?.src ? html`<div class="case__cover">${figure(project.cover, { ratio: '16 / 9', eager: true, sizes: '(min-width: 1200px) 1100px, 100vw' })}</div>` : ''}
      <div class="case__grid">
        <aside class="case__rail"><div class="case__rail-inner">${facts}</div></aside>
        <div class="case__body prose">
          ${block('overview', 'Overview', has(project.overview) && paragraphs(project.overview))}
          ${block('role', 'What I did', has(project.role) && paragraphs(project.role))}
          ${block('decisions', 'Decisions', project.decisions?.some((d) => filled(d.title) && filled(d.body)) && html`<ol class="case__decisions">${project.decisions.filter((d) => filled(d.title) && filled(d.body)).map((d) => html`<li><h3>${text(d.title)}</h3><p>${text(d.body)}</p></li>`)}</ol>`)}
          ${block('challenges', 'What was hard', has(project.challenges) && paragraphs(project.challenges))}
          ${block('learned', 'What I learned', has(project.learned) && html`<ul class="case__learned">${project.learned.filter(filled).map((l) => html`<li>${text(l)}</li>`)}</ul>`)}
          ${has(project.gallery) ? block('gallery', 'More screenshots', html`<div class="case__gallery">${project.gallery.map((g) => figure(g))}</div>`) : ''}
        </div>
      </div>
      <nav class="case__pager" aria-label="More projects">
        ${prev ? html`<a class="case__pager-link" href="/projects/${prev.slug}/"><span class="case__pager-label">Previous project</span><span class="case__pager-title"><span class="arrow arrow--back" aria-hidden="true">←</span> ${prev.title}</span></a>` : html`<span></span>`}
        ${next ? html`<a class="case__pager-link case__pager-link--next" href="/projects/${next.slug}/"><span class="case__pager-label">Next project</span><span class="case__pager-title">${next.title}${arrow()}</span></a>` : html`<a class="case__pager-link case__pager-link--next" href="/#contact"><span class="case__pager-label">Questions about this?</span><span class="case__pager-title">Write to me${arrow()}</span></a>`}
      </nav>
    </div>
  </article>`;

  const description = clean(project.summary) || site.meta.description;
  return layout(site, { title: project.title, description, path: `/projects/${project.slug}/`, body });
}
