// Case-study page, generated for every project in content/projects/.
// Sections with no content are skipped automatically.

import { html, text, paragraphs, filled, clean, complete } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { figure } from '../components/figure.js';
import { statusTag, external } from '../components/glyphs.js';
import { projectModel } from '../components/project-art.js';

const block = (id, title, content) => (content ? html`<section class="case__section" aria-labelledby="${id}">
  <h2 id="${id}" class="case__h2">${title}</h2>${content}</section>` : '');

const has = filled;

export function renderProject(site, project) {
  const c = site.ui.case;
  const B = site.base;
  const list = site.projects.filter((p) => !p.hidden);
  const i = list.indexOf(project);
  const prev = list[i - 1];
  const next = list[i + 1];
  const date = project.date;

  const facts = html`<dl class="case__facts" data-reveal>
    <div><dt>${c.status}</dt><dd>${statusTag(project.status, site.ui.status)}</dd></div>
    ${complete(date) ? html`<div><dt>${c.when}</dt><dd class="data">${text(date)}</dd></div>` : ''}
    ${has(project.categories) ? html`<div><dt>${c.type}</dt><dd>${project.categories.join(', ')}</dd></div>` : ''}
    ${has(project.tools) ? html`<div><dt>${c.tools}</dt><dd>${project.tools.map(clean).filter(Boolean).join(', ')}</dd></div>` : ''}
    ${has(project.platforms) ? html`<div><dt>${c.runsOn}</dt><dd>${project.platforms.join(', ')}</dd></div>` : ''}
    ${has(project.links) ? html`<div><dt>${c.links}</dt><dd><ul class="case__links">${project.links.map((l) => html`<li><a href="${l.href}" rel="noopener" target="_blank">${l.type}${external()}</a></li>`)}</ul></dd></div>` : ''}
  </dl>`;

  const decisions = (project.decisions || []).filter((d) => filled(d.title) && filled(d.body));
  const sections = [
    ['overview', c.overview, has(project.overview) && paragraphs(project.overview)],
    ['role', c.role, has(project.role) && paragraphs(project.role)],
    ['decisions', c.decisions, decisions.length && html`<ol class="case__decisions">${decisions.map((d) => html`<li data-tilt><h3>${text(d.title)}</h3><p>${text(d.body)}</p></li>`)}</ol>`],
    ['challenges', c.challenges, has(project.challenges) && paragraphs(project.challenges)],
    ['learned', c.learned, has(project.learned) && html`<ul class="case__learned">${project.learned.filter(filled).map((l) => html`<li>${text(l)}</li>`)}</ul>`],
    ['gallery', c.gallery, has(project.gallery) && html`<div class="case__gallery">${project.gallery.map((g) => figure(g))}</div>`],
  ].filter(([, , c]) => c);

  // Real cover image if there is one; otherwise the project's hologram model, larger.
  const cover = project.cover?.src
    ? html`<div class="case__cover" data-reveal><div class="pmedia" data-light>${project.cover.fallbackModel ? projectModel(project.slug, { size: 'large' }) : ''}<img class="pmedia__img" src="${project.cover.src}" alt="${project.cover.alt || ''}" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()"></div></div>`
    : html`<div class="case__cover case__cover--model" data-reveal><div class="pmedia pmedia--model">${projectModel(project.slug, { size: 'large' })}</div></div>`;

  const body = html`<article class="case">
    <div class="container">
      <nav class="case__crumbs" aria-label="${site.ui.breadcrumb}"><a href="${B}/#projects"><span class="arrow arrow--back" aria-hidden="true">←</span><span>${c.allProjects}</span></a></nav>
      <header class="case__header">
        <h1 class="case__title" data-reveal>${project.title}</h1>
        <p class="case__summary voice" data-reveal>${text(project.summary)}</p>
      </header>
      ${facts}
      ${cover}
      <div class="case__grid">
        <div class="case__body prose">
          ${sections.map(([id, title, content]) => html`<section class="case__section" aria-labelledby="${id}" data-reveal><h2 id="${id}" class="case__h2">${title}</h2>${content}</section>`)}
        </div>
        ${sections.length >= 3 ? html`<aside class="case__rail" aria-label="${c.onThisPage}"><div class="case__rail-inner">
          <p class="case__toc-title">${c.onThisPage}</p>
          <ul class="case__toc" data-toc>${sections.map(([id, title]) => html`<li><a href="#${id}">${title}</a></li>`)}</ul>
        </div></aside>` : ''}
      </div>
      <nav class="case__pager" aria-label="${site.ui.moreProjects}">
        ${prev ? html`<a class="case__pager-link" href="${B}/projects/${prev.slug}/"><span class="case__pager-label">${c.previous}</span><span class="case__pager-title"><span class="arrow arrow--back" aria-hidden="true">←</span> ${prev.title}</span></a>` : html`<span></span>`}
        ${next ? html`<a class="case__pager-link case__pager-link--next" href="${B}/projects/${next.slug}/"><span class="case__pager-label">${c.next}</span><span class="case__pager-title">${next.title}<span class="arrow" aria-hidden="true">→</span></span></a>` : html`<a class="case__pager-link case__pager-link--next" href="${B}/#contact"><span class="case__pager-label">${c.questions}</span><span class="case__pager-title">${c.writeToMe}<span class="arrow" aria-hidden="true">→</span></span></a>`}
      </nav>
    </div>
  </article>`;

  const description = clean(project.summary) || site.meta.description;
  return layout(site, { title: project.title, description, path: `${B}/projects/${project.slug}/`, body });
}
