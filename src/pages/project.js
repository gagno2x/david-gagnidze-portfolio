// Case-study page (v2), generated for every project in content/projects/.
// Layout: crumbs → editorial header (index, title, summary) → spec bar (status, when, type,
// tools as metal chips, platforms, live links) → visual stage (gallery / single image / 3D model)
// → numbered sections with a sticky rail → pager. Sections with no real content are skipped;
// [[TODO]] parts never show publicly.

import { html, text, paragraphs, filled, clean, complete } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { statusTag } from '../components/glyphs.js';
import { projectModel } from '../components/project-art.js';
import { titleParts, toolChips, vtName } from '../components/projects.js';

const has = filled;

/** All real images for a project: the cover first, then gallery entries. */
const imagesOf = (project) => [project.cover, ...(project.gallery || [])].filter((g) => g && g.src);

/** The visual stage: an interactive gallery for 2+ images, a framed image for one, the 3D model for none. */
function stage(project, site) {
  const c = site.ui.case;
  const imgs = imagesOf(project);
  if (!imgs.length) {
    return html`<div class="cstage cstage--model" data-reveal>
      <div class="cstage__frame pmedia pmedia--model" style="${`view-transition-name: ${vtName(project.slug)}`}">${projectModel(project.slug, { size: 'large' })}</div>
      ${site.ui.dragModel ? html`<p class="cstage__hint"><i aria-hidden="true"></i>${site.ui.dragModel}</p>` : ''}
    </div>`;
  }
  if (imgs.length === 1) {
    const g = imgs[0];
    return html`<figure class="cstage cstage--single" data-reveal>
      <div class="cstage__frame pmedia" style="${`view-transition-name: ${vtName(project.slug)}`}">
        ${g === project.cover && project.cover.fallbackModel ? projectModel(project.slug, { size: 'large' }) : ''}
        <img class="pmedia__img" src="${g.src}" alt="${g.alt || ''}" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
      </div>
      ${filled(g.caption) ? html`<figcaption class="cstage__cap">${text(g.caption)}</figcaption>` : ''}
    </figure>`;
  }
  // 2+ images: one stage, thumbnails, prev/next, counter. Works without JS as a plain list of figures.
  return html`<div class="cstage cstage--gallery gal" data-gallery data-reveal role="region" aria-roledescription="${c.galleryRole || 'gallery'}" aria-label="${project.title}">
    <ol class="gal__track">
      ${imgs.map((g, i) => html`<li class="gal__slide${i === 0 ? ' is-current' : ''}" aria-hidden="${i === 0 ? 'false' : 'true'}">
        <figure class="cstage__frame pmedia"><img src="${g.src}" alt="${g.alt || ''}" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async">
        ${filled(g.caption) ? html`<figcaption class="cstage__cap">${text(g.caption)}</figcaption>` : ''}</figure>
      </li>`)}
    </ol>
    <div class="gal__bar">
      <button class="gal__nav" type="button" data-gal="prev" aria-label="${c.prevImage || 'Previous image'}">←</button>
      <span class="gal__count data" aria-live="polite"><b data-gal-i>1</b> / ${imgs.length}</span>
      <button class="gal__nav" type="button" data-gal="next" aria-label="${c.nextImage || 'Next image'}">→</button>
      <ul class="gal__thumbs">${imgs.map((g, i) => html`<li><button type="button" class="gal__thumb${i === 0 ? ' is-current' : ''}" data-gal-to="${i}" aria-label="${`${i + 1} / ${imgs.length}`}"><img src="${g.src}" alt="" loading="lazy" decoding="async"></button></li>`)}</ul>
    </div>
  </div>`;
}

export function renderProject(site, project) {
  const c = site.ui.case;
  const B = site.base;
  const list = site.projects.filter((p) => !p.hidden);
  const i = list.indexOf(project);
  const prev = list[i - 1];
  const next = list[i + 1];
  const date = project.date;
  const live = (project.links || []).filter((l) => l.href);

  const spec = html`<dl class="cspec" data-reveal>
    <div class="cspec__item"><dt>${c.status}</dt><dd>${statusTag(project.status, site.ui.status)}</dd></div>
    ${complete(date) ? html`<div class="cspec__item"><dt>${c.when}</dt><dd class="data">${text(date)}</dd></div>` : ''}
    ${has(project.categories) ? html`<div class="cspec__item"><dt>${c.type}</dt><dd>${project.categories.join(', ')}</dd></div>` : ''}
    ${has(project.platforms) ? html`<div class="cspec__item"><dt>${c.runsOn}</dt><dd>${project.platforms.join(', ')}</dd></div>` : ''}
    ${has(project.tools) ? html`<div class="cspec__item cspec__item--tools"><dt>${c.tools}</dt><dd>${toolChips(project.tools)}</dd></div>` : ''}
  </dl>`;

  const decisions = (project.decisions || []).filter((d) => filled(d.title) && filled(d.body));
  const sections = [
    ['overview', c.overview, has(project.overview) && paragraphs(project.overview)],
    ['role', c.role, has(project.role) && html`<div class="case__role">${paragraphs(project.role)}</div>`],
    ['decisions', c.decisions, decisions.length && html`<ol class="case__decisions">${decisions.map((d, n) => html`<li data-tilt style="${`--n:${n}`}"><span class="case__dnum data" aria-hidden="true">${String(n + 1).padStart(2, '0')}</span><h3>${text(d.title)}</h3><p>${text(d.body)}</p></li>`)}</ol>`],
    ['challenges', c.challenges, has(project.challenges) && html`<div class="case__challenge">${paragraphs(project.challenges)}</div>`],
    ['learned', c.learned, has(project.learned) && html`<ul class="case__learned">${project.learned.filter(filled).map((l) => html`<li>${text(l)}</li>`)}</ul>`],
  ].filter(([, , x]) => x);

  const body = html`<article class="case" data-project="${project.slug}">
    <div class="case__glow" aria-hidden="true"></div>
    <div class="container">
      <nav class="case__crumbs" aria-label="${site.ui.breadcrumb}"><a href="${B}/#projects"><span class="arrow arrow--back" aria-hidden="true">←</span><span>${c.allProjects}</span></a></nav>
      <header class="case__header">
        <p class="case__index data" aria-hidden="true">${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}</p>
        <h1 class="case__title" data-reveal>${titleParts(project.title)}</h1>
        <p class="case__summary voice" data-reveal>${text(project.summary)}</p>
        ${live.length ? html`<p class="case__live" data-reveal>${live.map((l) => html`<a class="pshow__live" href="${l.href}" rel="noopener" target="_blank">${l.type}<span aria-hidden="true">↗</span></a>`)}</p>` : ''}
      </header>
      ${spec}
      ${stage(project, site)}
      <div class="case__grid">
        <div class="case__body prose">
          ${sections.map(([id, title, content], n) => html`<section class="case__section" aria-labelledby="${id}" data-reveal>
            <h2 id="${id}" class="case__h2"><span class="case__num data" aria-hidden="true">${String(n + 1).padStart(2, '0')}</span>${title}</h2>${content}</section>`)}
        </div>
        ${sections.length >= 3 ? html`<aside class="case__rail" aria-label="${c.onThisPage}"><div class="case__rail-inner">
          <p class="case__toc-title">${c.onThisPage}</p>
          <ul class="case__toc" data-toc>${sections.map(([id, title], n) => html`<li><a href="#${id}"><span class="data" aria-hidden="true">${String(n + 1).padStart(2, '0')}</span>${title}</a></li>`)}</ul>
        </div></aside>` : ''}
      </div>
      <nav class="case__pager" aria-label="${site.ui.moreProjects}">
        ${prev ? html`<a class="case__pager-link" href="${B}/projects/${prev.slug}/"><span class="case__pager-label">${c.previous}</span><span class="case__pager-title"><span class="arrow arrow--back" aria-hidden="true">←</span> ${prev.title}</span></a>` : html`<span></span>`}
        ${next ? html`<a class="case__pager-link case__pager-link--next" href="${B}/projects/${next.slug}/"><span class="case__pager-label">${c.next}</span><span class="case__pager-title">${next.title}<span class="arrow" aria-hidden="true">→</span></span></a>` : html`<a class="case__pager-link case__pager-link--next" href="${B}/#contact"><span class="case__pager-label">${c.questions}</span><span class="case__pager-title">${c.writeToMe}<span class="arrow" aria-hidden="true">→</span></span></a>`}
      </nav>
    </div>
  </article>
  <script type="module" src="/assets/showcase.js"></script>`;

  const description = clean(project.summary) || site.meta.description;
  return layout(site, { title: project.title, description, path: `${B}/projects/${project.slug}/`, body });
}
