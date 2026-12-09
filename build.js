// Static site builder. Zero dependencies — needs only Node 18+.
//   node build.js          → builds the site into ./dist
// Vercel runs this automatically on every push (see vercel.json).

import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');

// Fresh import every build so the dev server picks up edits.
const load = async (rel) => (await import(pathToFileURL(join(ROOT, rel)).href + `?t=${Date.now()}`));

export async function build({ quiet = false } = {}) {
  const started = Date.now();
  const { default: baseSite } = await load('content/site.js');
  const { merge, LOCALES } = await load('src/lib/i18n.js');
  const { renderHome } = await load('src/pages/home.js');
  const { renderProject } = await load('src/pages/project.js');
  const { renderNotFound } = await load('src/pages/not-found.js');

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  // 1. Static assets (fonts, images, documents, favicon) are copied as-is.
  await cp(join(ROOT, 'public'), DIST, { recursive: true });

  // 2. CSS: tokens → base → layout → components (alphabetical). One file, one request.
  const styleDir = join(ROOT, 'src/styles');
  const order = ['tokens.css', 'fonts.css', 'base.css', 'layout.css'];
  const rest = (await readdir(join(styleDir, 'components'))).filter((f) => f.endsWith('.css')).sort();
  const css = [];
  for (const f of order) if (existsSync(join(styleDir, f))) css.push(`/* ${f} */\n` + await readFile(join(styleDir, f), 'utf8'));
  for (const f of rest) css.push(`/* components/${f} */\n` + await readFile(join(styleDir, 'components', f), 'utf8'));
  await mkdir(join(DIST, 'assets'), { recursive: true });
  await writeFile(join(DIST, 'assets/site.css'), css.join('\n\n'));

  // 3. Browser JavaScript (small, progressive enhancement only).
  await cp(join(ROOT, 'src/scripts'), join(DIST, 'assets'), { recursive: true });

  // 4. Pages — once per language. English at /, others under /<lang>/.
  const pages = [];
  const sites = [];
  for (const loc of LOCALES) {
    let overlay = {};
    if (loc.lang !== 'en') {
      try { overlay = (await load(`content/locales/${loc.lang}.js`)).default; } catch { continue; }
    }
    const site = merge(baseSite, overlay);
    site.lang = loc.lang;
    site.base = loc.base;
    site.meta = { ...site.meta, lang: loc.lang };
    site.locales = LOCALES.map((l) => ({ ...l, current: l.lang === loc.lang }));
    sites.push(site);
    const prefix = loc.base.replace(/^\//, '');
    const at = (f) => (prefix ? `${prefix}/${f}` : f);
    pages.push([at('index.html'), renderHome(site)]);
    if (loc.lang === 'en') pages.push(['404.html', renderNotFound(site)]);
    for (const project of site.projects) {
      if (project.hidden) continue;
      pages.push([at(`projects/${project.slug}/index.html`), renderProject(site, project)]);
    }
  }
  const site = sites[0];
  for (const [file, markup] of pages) {
    const out = join(DIST, file);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, '<!doctype html>\n' + String(markup));
  }

  // 5. SEO helpers.
  const base = site.meta.url.replace(/\/$/, '');
  const urls = sites.flatMap((st) => [`${st.base}/`, ...st.projects.filter((p) => !p.hidden).map((p) => `${st.base}/projects/${p.slug}/`)]);
  await writeFile(join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n') + `\n</urlset>\n`);
  await writeFile(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);

  if (!quiet) console.log(`✓ Built ${pages.length} pages into dist/ in ${Date.now() - started} ms`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build().catch((err) => { console.error(err); process.exit(1); });
}
