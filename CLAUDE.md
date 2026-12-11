# Working on this repository (instructions for Claude and other AI assistants)

This is Davit Gagnidze's personal portfolio. It is a long-term project: v1.0 was the first release,
and it will keep growing. Read this file before changing anything.

## Ground rules
1. **Change only what was asked.** Do not redesign, reword or reorganise unrelated sections.
2. **Never delete content** (projects, awards, text) unless Davit explicitly asks.
3. **Preserve the visual identity** (v2 "Midnight glass": midnight charcoal, silver type, cyan/blue/iridescent light,
   the glass tree in the hero, Geist / Literata Italic / Geist Mono; see notes/design-system-v2.md)
   unless a redesign is requested.
   If a requested change would affect other parts of the site, explain why before making it.
4. **Never invent facts** — dates, results, skills, responsibilities, stats. Missing facts are written
   as `[[TODO: ...]]` in content files; they show on the site as a highlighted "To add:" mark.
5. **Do not publish the phone number.** It is deliberately not stored anywhere in the repo.
6. **No secrets in the repo.** The contact form key lives only in Vercel environment variables.
7. **No new dependencies** without a clear reason. The build is plain Node (≥18) with zero packages.
8. After any change: `npm run check` (must pass), then look at the rendered pages at desktop and
   mobile widths before calling it done. Add a line to `CHANGELOG.md`.

## Where things live
| What | Where |
|---|---|
| Bio, hero text, email, social links, communities, CV link | `content/profile.js` |
| Link/community cards + line icons | `src/components/links.js` + `links.css` |
| Ambient background (flow lines + dust) | `src/scripts/ambient.js` + `ambient.css` |
| Projects (one file each) + their order | `content/projects/*.js`, `content/projects/index.js` |
| New project template | `content/projects/_template.js` |
| Skills, experience, education, awards, courses, languages, interests | `content/record.js` |
| Courses learning path (seals, current-course orbit, typed line) | `src/components/about.js`, `courses.css`, start/typing in `src/scripts/main.js` |
| Websites folder in Projects (published sites, screenshots) | `content/websites.js`, `public/images/websites/<id>.jpg`, `src/components/websites.js`, `websites.css`, motion in `src/scripts/showcase.js` |
| Nav items, section headings/intros, contact-form copy, footer, 404 text, site URL | `content/site.js` |
| Colours, fonts, sizes, spacing, radii, motion | `src/styles/tokens.css` (single source of truth) |
| Fonts | `public/fonts/` + `src/styles/fonts.css` |
| Page background | `body` in `src/styles/base.css` (uses tokens) |
| Components (HTML templates) | `src/components/*.js` |
| Component styles | `src/styles/components/*.css` |
| Pages | `src/pages/home.js` (section order), `project.js` (case studies), `not-found.js` |
| Browser JS (menu, form, current section, clock, copy) | `src/scripts/main.js` |
| Motion layer (reveals, glass buttons, tilt, page light) | `src/scripts/interactions.js` + `src/styles/components/interactions.css` |
| Hero glass tree (WebGL2) + poster fallback | `src/scripts/hologram.js`, `src/components/hologram.js`, `src/styles/components/hologram.css` |
| Cursor (system cursor images: glass arrow, link variant, light theme), easter eggs, project gallery | `cursor.css` + `public/cursors/*.png`, `src/scripts/eggs.js`, `src/scripts/showcase.js` |
| Skills graph (Obsidian-style, built from content) | `src/components/graph.js`, `src/scripts/graph.js`, `graph.css` |
| Translations (Russian) | `content/locales/ru.js` (only translated strings; English is the fallback) |
| Interface text (buttons, labels) | `ui` in `content/site.js` |
| Light / dark theme colours | `src/styles/tokens.css` (`:root[data-theme="light"]`) |
| Contact-form backend | `api/contact.js` (Vercel function: Resend email and/or Telegram bot; keys only in Vercel env vars) |
| Contact composer + No-Hello check (browser) | `src/scripts/contact.js`, `src/scripts/nohello.js` (shared rules with the server), `src/components/contact.js`, `contact.css` |
| 3D engine and project models | `src/scripts/holo-engine.js`, `src/scripts/holo-models.js`, `src/components/project-art.js`, `pmodel.css` |
| About traits (flip cards) | `traits` in `content/profile.js`, `src/components/about.js` |
| Experience panels (court / community) | `src/components/experience.js`, `worlds.css` |
| Hover wave on buttons / sea behind models and icons | `src/styles/components/wave.css` (layer added in `interactions.js`), `sea.css` |
| Link-preview image + tab icons | `public/og-davit-v2.png` (rename when changing it, so cached previews refresh), `favicon.png`, `apple-touch-icon.png` (made from `assets-src/avatar.jpg`, which is not published) |
| Images | `public/images/projects/<slug>/`, `public/images/achievements/`, `public/images/certificates/` |
| Documents (CV PDF) | `public/docs/` |

## Languages
English is built at `/`, Russian at `/ru/`. When you change any English text, update the same key in
`content/locales/ru.js` (missing keys simply fall back to English). New interface text goes into `ui` in
`content/site.js` and its translation into `ui` in `ru.js` — never hard-code words in `src/`.

## Conventions
- Templates use the `html` tagged template from `src/lib/html.js` (auto-escapes). Content strings go
  through `text()` which supports `**bold**`, `*italic*`, `[link](url)` and `[[TODO: ...]]`.
- CSS: always use tokens (`var(--c-…)`, `var(--s-…)`, `var(--fs-…)`); no raw hex outside tokens.css
  except the few lamp-light tints already in facade/controls.
- New home-page section = a component in `src/components/`, a CSS file in `src/styles/components/`
  (auto-included alphabetically), one line in `src/pages/home.js`, one nav item in `content/site.js`.
- New standalone page = a renderer in `src/pages/`, registered in `build.js` (pages list + sitemap).
- Images: WebP/AVIF or optimised JPEG, ≤ 1600px wide, ≤ 300 KB; always give meaningful `alt`.
- Accessibility: visible focus, labels on inputs, tap targets ≥ 44px, `prefers-reduced-motion` respected.

## Commands
- `npm run dev` — local preview at http://localhost:3000 with auto-rebuild
- `npm run build` — build into `dist/`
- `npm run check` — build + check links, headings, alt text; lists remaining TODOs
