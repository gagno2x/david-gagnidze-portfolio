# David Gagnidze — Portfolio

Personal portfolio of David Gagnidze, a Grade 12 student in Tbilisi, Georgia.
Static site, built with plain Node.js (no frameworks, no packages to install), deployed on Vercel.

- **Version:** see `CHANGELOG.md`
- **Full guide for editing, previewing, publishing and restoring:** [`docs/MAINTENANCE.md`](docs/MAINTENANCE.md)
- **Rules for AI assistants working on this repo:** [`CLAUDE.md`](CLAUDE.md)

## Run it locally

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
npm run dev      # preview at http://localhost:3000, rebuilds when you save a file
npm run build    # build the public site into dist/
npm run check    # build + check links/headings/alt text + list content still missing
```

There is nothing to `npm install`.

In `npm run dev`, missing content (`[[TODO: ...]]` in the content files) is shown as a dashed
**To add:** mark so you can find it. The public build hides those marks and skips anything left empty.
To preview exactly what visitors will see: `SHOW_TODOS=0 npm run dev`
(Windows PowerShell: `$env:SHOW_TODOS=0; npm run dev`).

## Project structure

```
content/                 ← all text and facts (edit these most often)
  profile.js             hero, bio, email, social links, CV
  record.js              skills, experience, education, awards, courses, languages, interests
  site.js                nav, section headings, contact-form text, footer, 404, site URL
  projects/
    index.js             list + order of projects
    _template.js         copy this to add a project
    gagnex-avatar-shop.js
    lanternrow.js
src/
  components/            HTML building blocks (hero, nav, project card, timeline, form, footer…)
  pages/                 home.js (section order), project.js (case studies), not-found.js
  styles/
    tokens.css           ← colours, fonts, sizes, spacing, motion: change the look here
    fonts.css, base.css, layout.css
    components/          one CSS file per area (included automatically)
  scripts/main.js        menu, current-section highlight, local time, contact form
  lib/html.js            tiny templating helpers
public/                  copied as-is to the site
  fonts/                 self-hosted fonts (OFL licence files included)
  images/projects/<slug>/   project screenshots
  images/achievements/   award photos
  images/certificates/   certificate images
  docs/                  downloadable files (e.g. CV PDF)
  favicon.svg, og-image.png …
api/contact.js           Vercel serverless function that emails form messages (Resend)
build.js                 the build script
scripts/                 dev server, checks, screenshot helper
vercel.json              Vercel settings (build command, output folder, headers)
```

## Contact form

The form posts to `/api/contact` (`api/contact.js`), which sends an email through
[Resend](https://resend.com). It needs three environment variables in Vercel
(Project → Settings → Environment Variables): `RESEND_API_KEY`, `CONTACT_TO_EMAIL`,
`CONTACT_FROM_EMAIL`. See `.env.example` and `docs/MAINTENANCE.md` § "Connect the contact form".

Until those are set, the form tells visitors it isn't connected yet and offers to open the
message in their email app. It never pretends a message was sent. Keys are never stored in the code.

Spam protection: a hidden honeypot field, a minimum fill time, and a per-IP rate limit.

## Add a project (short version)

1. Copy `content/projects/_template.js` → `content/projects/my-project.js` and fill it in.
2. Add it to `content/projects/index.js`.
3. Put screenshots in `public/images/projects/my-project/` and reference them in `cover` / `gallery`.
4. `npm run check`, then commit and push. A case-study page is created automatically.

## Licence

Code: © David Gagnidze. Fonts: SIL Open Font License (see `public/fonts/`).
