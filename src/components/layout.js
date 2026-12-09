// Page shell: <head>, skip link, navigation, footer, scripts.
// Every page is rendered through this, so head/meta changes happen in one place.

import { html, raw } from '../lib/html.js';
import { nav, stairIndex } from './nav.js';
import { footer } from './footer.js';

export function layout(site, { title, description, path = '/', body, home = false, image, noAlt = false }) {
  const url = site.meta.url.replace(/\/$/, '') + path;
  const ogImage = site.meta.url.replace(/\/$/, '') + (image || site.meta.ogImage);
  const pageTitle = title ? `${title} · ${site.profile.name}` : site.meta.title;
  const desc = description || site.meta.description;
  // Same page in the other languages (for the switch and for search engines).
  const rest = path.slice((site.base || '').length) || '/';
  const alternates = noAlt ? [] : (site.locales || []).map((l) => ({ ...l, href: `${l.base}${rest}` }));

  return html`<html lang="${site.meta.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script>document.documentElement.classList.add('js');try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
  <title>${pageTitle}</title>
  <meta name="description" content="${desc}">
  <meta name="author" content="${site.profile.name}">
  <meta name="theme-color" content="#121925">
  <link rel="canonical" href="${url}">
  ${alternates.map((a) => html`<link rel="alternate" hreflang="${a.lang}" href="${site.meta.url.replace(/\/$/, '') + a.href}">`)}
  <meta property="og:type" content="${home ? 'profile' : 'article'}">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${site.profile.name}, ${site.ui.ogAlt} ${site.profile.location}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/favicon.png" type="image/png" sizes="64x64">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" href="/fonts/schibsted-grotesk-var.woff" as="font" type="font/woff" crossorigin>
  <link rel="stylesheet" href="/assets/site.css">
  ${home ? raw(`<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Person', name: site.profile.name, url: site.meta.url,
    address: { '@type': 'PostalAddress', addressLocality: 'Tbilisi', addressCountry: 'GE' },
    affiliation: { '@type': 'EducationalOrganization', name: 'St. George International School' },
    sameAs: site.profile.socials.filter((s) => /^https:\/\//.test(s.href)).map((s) => s.href),
  })}</script>`) : ''}
  <script type="module" src="/assets/main.js"></script>
</head>
<body class="${home ? 'page-home' : 'page-inner'}">
  <div class="ambient" aria-hidden="true"><div class="ambient__aurora"></div><canvas class="ambient__dust"></canvas></div>
  <a class="skip-link" href="#main">${site.ui.skip}</a>
  ${nav(site, { home, alternates })}
  ${home ? stairIndex(site) : ''}
  <main id="main" tabindex="-1">
    ${body}
  </main>
  ${footer(site)}
</body>
</html>`;
}
