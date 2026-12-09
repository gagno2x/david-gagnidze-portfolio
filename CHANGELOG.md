# Changelog

All notable changes to the portfolio. Newest first.

## 1.4.1 — December 2026
- Performance: glass blur kept only on the nav (blur over an animated background was re-rendered every frame); background dust at 30 fps, lower canvas resolution on phones, no background rebuild when the phone's address bar hides while scrolling; lighter scroll reveals. About 2× smoother scrolling on a slow phone.

## 1.4.0 — December 2026
- Name corrected to Davit everywhere (EN and RU).
- Achievements in About became traits — "Original thinker", "Competitive", "Played abroad", "Maths enjoyer" — 3D cards that turn over to show the real fact behind each one. Only concrete facts stay in the fact list.
- Skills graph: each tool now has branches (Python → OOP, functions, data structures, FastAPI…); ringed dots open and close their branch with an animation and a clear +/− state; smoother edges.
- Background: a quiet contour map with fine dust, abstract and unobtrusive in both themes.
- Hero building and project models can be dragged to turn; iridescent window film tuned for each theme; a subtle 3D relief on display headings only.
- Every section has its own detail: wipe-in projects, flip trait cards, court/community panels in Experience, the graph in Skills, the letter composer in Contact. Clicking a nav link makes the arriving heading catch the light once.
- No "coming soon" placeholders on the public site; the empty "next project" slot was removed.
- "Write to me" redesigned as a letter composer with a live No-Hello check (name, topic, real request — a lone "hi"/"привет"/"gamarjoba" doesn't pass — and a way to reply), Reply via Email or Telegram, honest "not connected" routes (email app / copy / Telegram) and a fold-into-envelope success state. `api/contact.js` now delivers via Resend and/or a Telegram bot, with the same No-Hello rules on the server (`src/scripts/nohello.js`).

## 1.3.0 — December 2026
- 3D: the hero building can be dragged to turn (springs back); project cards and case studies show small draggable hologram models (avatar shop, LanternRow courtyard) instead of flat line illustrations; lit windows shimmer softly. Shared engine in src/scripts/holo-engine.js, models in holo-models.js.
- Russian version at /ru/ with a language switch; all interface text moved to `ui` in content/site.js.
- Light theme (warm white) with a toggle; remembers the choice.
- Obsidian-style skills graph (drag, hover to trace, zoom) built from the content; replaces orbit/map.
- Hero copy made general; volleyball and coaching now in the past tense.
- "School & awards" section removed; school, languages, achievements, courses and interests moved into About as quick facts.
- UI squares replaced by dots; calmer, smoother button hovers; distant courtyard skyline in the background.

## 1.2.0 — December 2026
- Links: Telegram, Discord profile; community cards for GagneXx (Roblox), GagneXx and GeoTown (Discord).
- Skill levels shown as a 4-stop track (Explored → Use regularly) with an animated fill and a scale legend.
- Ambient background: slow projector-light aurora + drifting dust that parts around the pointer.
- Smoother, more transparent glass buttons (eased pointer light, soft press), gliding nav pill, link cards.
- Detail pass: status pills, section hairlines, row hovers.

## 1.1.0 — December 2026
- New direction "Courtyard, projected": WebGL2 hologram of the LanternRow block in the hero
  (pointer tilt, windows light near the cursor, lit windows are links; SVG poster fallback).
- Typography: Schibsted Grotesk (display/body), Newsreader Italic (voice), Geist Mono (data).
- Deeper night palette; projects as wide alternating rows; experience as "floors"; ledger for
  education and awards; big contact heading with copy-email; footer wordmark + live Tbilisi clock.
- Skill diagrams: skill orbit and a tool → project map (no percentages).
- Motion: scroll reveals, glass/3D buttons with pointer light, tilt cards, page transitions,
  sticky "stairwell" section index. All respect reduced motion.
- Copy rewrite for a sharper voice (facts unchanged).

## 1.0.0 — December 2026
- First release: home page (hero, projects, about, experience & leadership, skills,
  education & achievements, contact), case-study pages for GAGNEX | AVATAR SHOP and LanternRow, 404 page.
- "Courtyard at Dusk" visual identity: lit-window motif, Newsreader + Hanken Grotesk, design tokens.
- Contact form with validation, spam protection and an honest "not connected" state with email fallback;
  Vercel function ready for Resend.
- SEO: metadata, Open Graph image, sitemap, robots.txt, structured data.
