// Case-study page, generated for every project in content/projects/.
// Sections with no content are skipped automatically.

import { html, text, paragraphs, filled, clean, complete } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { figure } from '../components/figure.js';
import { statusTag, external } from '../components/glyphs.js';

const block = (id, title, content) => (content ? html`<section class="case__section" aria-labelledby="${id}">
  <h2 id="${id}" class="case__h2">${title}</h2>${content}</section>` : '');

const has = filled;

export function renderProject(site, project) {
  const list = site.projects.filter((p) => !p.hidden);
  const i = list.indexOf(project);
  const prev = list[i - 1];
  const next = list[i + 1];
  const date = project.date;

  const facts = html`<dl class="case__facts" data-reveal>
    <div><dt>Status</dt><dd>${statusTag(project.status)}</dd></div>
    ${complete(date) ? html`<div><dt>When</dt><dd class="data">${text(date)}</dd></div>` : ''}
    ${has(project.categories) ? html`<div><dt>Type</dt><dd>${project.categories.join(', ')}</dd></div>` : ''}
    ${has(project.tools) ? html`<div><dt>Tools</dt><dd>${project.tools.map(clean).filter(Boolean).join(', ')}</dd></div>` : ''}
    ${has(project.platforms) ? html`<div><dt>Runs on</dt><dd>${project.platforms.join(', ')}</dd></div>` : ''}
    ${has(project.links) ? html`<div><dt>Links</dt><dd><ul class="case__links">${project.links.map((l) => html`<li><a href="${l.href}" rel="noopener" target="_blank">${l.type}${external()}</a></li>`)}</ul></dd></div>` : ''}
  </dl>`;

  const decisions = (project.decisions || []).filter((d) => filled(d.title) && filled(d.body));
  const sections = [
    ['overview', 'Overview', has(project.overview) && paragraphs(project.overview)],
    ['role', 'What I did', has(project.role) && paragraphs(project.role)],
    ['decisions', 'Decisions', decisions.length && html`<ol class="case__decisions">${decisions.map((d) => html`<li data-tilt><h3>${text(d.title)}</h3><p>${text(d.body)}</p></li>`)}</ol>`],
    ['challenges', 'What was hard', has(project.challenges) && paragraphs(project.challenges)],
    ['learned', 'What I learned', has(project.learned) && html`<ul class="case__learned">${project.learned.filter(filled).map((l) => html`<li>${text(l)}</li>`)}</ul>`],
    ['gallery', 'More screenshots', has(project.gallery) && html`<div class="case__gallery">${project.gallery.map((g) => figure(g))}</div>`],
  ].filter(([, , c]) => c);

  const cover = project.cover?.src
    ? html`<img src="${project.cover.src}" alt="${project.cover.alt || ''}" decoding="async">`
    : html`<div class="pmedia__empty" aria-hidden="true"><span>${project.title}</span></div>`;

  const body = html`<article class="case">
    <div class="container">
      <nav class="case__crumbs" aria-label="Breadcrumb"><a href="/#projects"><span class="arrow arrow--back" aria-hidden="true">←</span><span>All projects</span></a></nav>
      <header class="case__header">
        <h1 class="case__title" data-reveal>${project.title}</h1>
        <p class="case__summary voice" data-reveal>${text(project.summary)}</p>
      </header>
      ${facts}
      ${project.cover?.src ? html`<div class="case__cover" data-reveal><div class="pmedia" data-light>${cover}</div></div>` : ''}
      <div class="case__grid">
        <div class="case__body prose">
          ${sections.map(([id, title, content]) => html`<section class="case__section" aria-labelledby="${id}" data-reveal><h2 id="${id}" class="case__h2">${title}</h2>${content}</section>`)}
        </div>
        ${sections.length >= 3 ? html`<aside class="case__rail" aria-label="On this page"><div class="case__rail-inner">
          <p class="case__toc-title">On this page</p>
          <ul class="case__toc" data-toc>${sections.map(([id, title]) => html`<li><a href="#${id}">${title}</a></li>`)}</ul>
        </div></aside>` : ''}
      </div>
      <nav class="case__pager" aria-label="More projects">
        ${prev ? html`<a class="case__pager-link" href="/projects/${prev.slug}/"><span class="case__pager-label">Previous project</span><span class="case__pager-title"><span class="arrow arrow--back" aria-hidden="true">←</span> ${prev.title}</span></a>` : html`<span></span>`}
        ${next ? html`<a class="case__pager-link case__pager-link--next" href="/projects/${next.slug}/"><span class="case__pager-label">Next project</span><span class="case__pager-title">${next.title}<span class="arrow" aria-hidden="true">→</span></span></a>` : html`<a class="case__pager-link case__pager-link--next" href="/#contact"><span class="case__pager-label">Questions about this?</span><span class="case__pager-title">Write to me<span class="arrow" aria-hidden="true">→</span></span></a>`}
      </nav>
    </div>
  </article>`;

  const description = clean(project.summary) || site.meta.description;
  return layout(site, { title: project.title, description, path: `/projects/${project.slug}/`, body });
}
