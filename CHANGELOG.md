# Changelog

All notable changes to the portfolio. Newest first.

## 2.9.0 — December 2026
- Fix: the soft light behind each project was cut off in a hard-edged rectangle (wider than its own box; a leftover reveal clip-path also cut it). The light now fades out before its edges, and project rows keep no clip-path after they appear.
- Cursor no longer lags: the glass arrow is now a real system cursor image (`public/cursors/`, 1x and 2x, dark and light theme, tilted and glowing over links), drawn by the operating system instead of JavaScript. `src/scripts/cursor.js` removed.
- Smoother pointer moves: the page light that follows the mouse is one fixed element moved with transform; it used to set CSS variables on `<html>`, which restyled the whole page on every mouse move.

## 2.8.0 — December 2026
- Courses are now a learning path. Each finished course lands as a glass seal: it stamps down, its ring draws, a tick is written, and its result runs round the rim (slowly turning), then the line grows on to the next step. The current course (OOP) is a small object being built (three orbits round an "OOP" core) with a typed line of Python and a live build line. Both Python courses are now marked "with distinction" (bio and Python skill note updated). Old course styles moved out of sections.css into courses.css.

## 2.7.0 — December 2026
- Courses: the advanced «Python Generation» course is now completed (100%); a new active course, OOP, shows the typed `class Davit(Student): ...` line. Bio and the Python skill note mention both. The OOP course's exact name and platform are still to add.
- Projects: a new "Websites" glass folder at the end of the section with five public sites from GitHub (Algorithm Atlas, Clark, Sonya, KaZzak, danilxaker). It opens with the flap tipping forward and the site cards flying out of it; closing sends them back in. Escape closes it; reduced motion skips the flight; without JS the cards are simply shown. Data in `content/websites.js`, screenshots in `public/images/websites/`.

## 2.6.1 — December 2026
- Cursor: only the glass arrow — the halo circle and click ripple are gone (hover tilt and press dip stay).

## 2.6.0 — December 2026
- Cursor is now its own shape: a small glass shard arrow (white-to-cyan glass with an iridescent cyan→violet edge and a highlight; ink glass in the light theme), tip exactly at the hotspot. Over links and buttons it tilts and a cyan halo blooms around the tip; pressing dips the arrow and tightens the halo, releasing sends a ripple; draggable areas show a dashed halo; text fields keep the I-beam.

## 2.5.0 — December 2026
- Fixed doubled buttons in the nav: an old hover pill was still drawn alongside the new highlight; removed. Round controls and the language knob now have a single rim (no ring inside a ring).
- New custom cursor: a precise dot at the pointer and a thin ring that follows smoothly (frame-rate independent); over links and buttons the ring opens and lights cyan, pressing tightens it and releasing sends a small ripple; draggable areas stretch the ring; text fields keep the native I-beam. Desktop only.

## 2.4.1 — December 2026
- Smoother scrolling on phones: looping CSS animations now pause while their part of the page is off screen; on touch devices the loops that repaint every frame (drifting seas, colour films, glints) are off; the course "learning now" track and the live dots animate opacity only. Style recalculation while scrolling dropped about 3×.

## 2.4.0 — December 2026 — refinement pass
- Large screens: the design scales up from ~1600px (root size up to 18px), wider container and gutters; the hero tree takes more of the composition. Orchestrated entrance (nav → headline words → lede → buttons → tree).
- Nav: glass capsule with a gliding lit pill under the current section; fixed the top nav never highlighting the current section (side index shared its ids).
- Section titles solid silver (iridescence only on the hero accent); one motion language: headings rise from a mask, text fades up staggered, media wipes open, section hairlines draw.
- Projects as case studies: "GAGNEX" over a muted "— AVATAR SHOP" line, a spec list (what it is / runs on / built with), larger preview at 1920, hover zoom, preview morphs into the case cover.
- About: traits as numbered columns with their real award under each (no empty flip cards); facts as an index without boxes.
- Experience: two chapters side by side — On the court (silver, player then coach) and In communities (cyan) — each with a lede, three stats and an always-open timeline drawn in sequence.
- Skills graph fills wide frames, larger labels, smoother full screen open/close, and a structured list version (areas, tools with levels, projects, courses, interests).
- Contact: the Send button and a line under it always say what happens (connected or not), shorter form, compact No-Hello checklist, honest result panel; Russian complete for all contact/footer/dynamic text.
- Cursor: a small, crisp system-style arrow (CSS cursor, no follower) whose tip lights over links and buttons; native grab hands for draggable things.

## 2.3.0 — December 2026
- Controls restyled as "lit glass" after Davit's reference (uikit.css): glass pills with a bright rim and light streaks along the edges, glass-bead icons inside buttons, round glass icon buttons, the language toggle and reply-via switch as glass tracks with a glass knob, fields whose underline lights up on focus. Both themes.
- The course in progress: a tiny Python prompt types `python.learn(level="advanced")`, the caret blinks, light runs through a segmented track — "learning now" without a made-up percentage; finished → current courses read as a path.
- Link preview image moved to a new address (og-davit-v2.png) so Telegram/Discord stop showing the cached old picture.

## 2.2.0 — December 2026
- Hero tree rebuilt as one 3D glass plant after Davit's reference (calmer than the reference): a trunk of five braided glass strands that peel off as the five section limbs, each tapering into a glass bud with its icon faintly inside and its own leafy crown — the sections are the tree's own branches, nothing hung on. Roots grip a dark faceted rock island over rippled reflective water with horizon mist; cool key and rim light, glass reflections, faint light shafts, a dim orbit ring, floating specks. Hover lights a limb from trunk to bud. 32-bit indices; lighter version on phones (simpler mesh and glass, fewer leaves, no reflection/shafts/ring). Poster fallback matches; fixed fallback links stacking at the top.

## 2.1.0 — December 2026
- Typography: Geist (headings, UI, body) + Literata Italic (editorial accents) + Geist Mono (data) — all with Cyrillic, so Russian now sets in the same type as English (Schibsted/Newsreader had no Cyrillic). One fluid type scale, calm semibold headings, tracking that tightens with size, comfortable line heights, balanced/pretty wrapping, no shouting caps in labels, lighter heading relief.
- Hero tree: much more detailed and clearer — a defined crown dome of ~3,900 small glass leaves, ~670 twig tips, a thicker tapered trunk with spiral glass ridges, roots, fireflies, brighter rim; section limbs lit from inside; lighter on phones.
- Custom cursor fully replaces the arrow on desktop (glass bead + ring); native I-beam over text fields.
- LanternRow: a minimalist render-style emblem (glass street lantern over snow) in the site's colours.
- Project picture and text sit side by side with a gutter — nothing overlaps.
- Background: fine flow lines (like wind through grass) instead of contour lines, lit locally by the cursor.

## 2.0.0 — December 2026 — "Midnight glass" redesign
- New identity: midnight charcoal, silver-white type, cyan/blue light with an iridescent edge; materials used on purpose (glass, polished metal, soft light, stone). Light theme: morning silver. Design notes: notes/design-system-v2.md.
- Hero: a sculptural WebGL glass tree replaces the building — glass trunk with a metal core, fine branches, iridescent buds, pulses running to the hovered branch. Five branches are the five sections, each with its own node; hover/focus lights the branch, click goes there. Cursor-led light, drag to turn, the tree leans back and fades as you scroll. Static poster fallback; paused once scrolled away; lighter on phones.
- Editorial hero typography with a staggered entrance; refined nav with numbered phone menu.
- Skills: a knowledge network — areas between tools and projects (e.g. Python → Programming → Backend), search, filters, zoom, chains that follow only real data, info panel, phone bottom sheet.
- Projects as product presentations with a gallery on case pages; About as an editorial page; Experience as an interactive timeline.
- Interaction layer: metal/light primary buttons with cursor highlight and magnetic pull, loading/disabled states, a restrained custom cursor (desktop only), section-aware ambient light, tooltips, copy confirmation, two small easter eggs. Contact form with clear validation and honest sending.
- Performance: no blur layers on phones, per-frame work trimmed, idle rates lowered.

## 1.8.0 — December 2026
- Sharper detail: the skills graph lies flat at rest (it tilts only while the pointer is over it), and course tiles and corner badges lift in 3D only on hover, so their text is never blurred by a 3D layer. Fact labels use the same mono label style as the contact form; the in-progress course shows a pulsing dot instead of "…".
- Hover is different per kind of control: primary buttons rise with a left→right wave and the arrow slides on; glass buttons lean right with a wave rising from below; link cards slide left with a diagonal sweep; the copy button tips; the sun turns; the language pill dips; graph buttons sweep from the opposite corner. Chips lift, course cards turn the opposite way from the traits, language rows and roles slide right, a role's dot lights amber.

## 1.7.2 — December 2026
- Side section index comes alive: it opens into a panel when the pointer nears the right edge, labels cascade in with numbers, dots swell like a dock as the pointer passes, a light glides to the hovered row, and the rail fills with your reading progress.

## 1.7.1 — December 2026
- Fixed: the skills graph vanished after closing full screen (the full-screen animation removed the scroll-reveal class). Reveals now have a safety net, so no section stays an empty gap after a menu jump or a fast scroll.
- Skills graph: all tool and project names always shown; Obsidian-style backdrop (soft glow, faint rings, a distant constellation); idle animation at ~15 fps instead of 60 (less lag).
- GAGNEX cover: the real game artwork. GagneXx Discord card uses the Discord server's own avatar.

## 1.7.0 — December 2026
- Hero: back to a clean building — no snow, firs or island. Minimal frosted faces with fine architectural detail: cornices, panel joints, window sills, balconies with balusters, drainpipe, entrance canopy and steps, lift room, vents and an antenna on the roof, a simple pavement outline. Hovering a section's window lights up that whole floor.
- Projects: removed the wrong GAGNEX thumbnail and the LanternRow illustration; the 3D models show until real screenshots arrive.

## 1.6.0 — December 2026
- Hero: the house is now a small frosted-glass miniature on a snowy island — snow on the roof, firs, falling snow, the lamp lighting the snow — instead of a wireframe with a calibration plate and projector cone. Same site-map windows and labels.
- Icons: Telegram, Discord and Roblox are glossy 3D app-style tiles; GagneXx and GeoTown show their real server avatars on the same tiles with their own drifting sea; communities show their own mark (GX monogram, a grass block for GeoTown) with a small platform badge.

## 1.5.0 — December 2026
- Skills graph: clearer lines and labels, level arcs, a tilted 3D plate with floating panels, and a full-screen mode (Esc to close).
- Every button: a slow wave of the theme's colours while hovered (wave.css); section headings catch the light every time you arrive, as an overlay, so nothing switches off abruptly.
- About: "Maths enjoyer" moved out of traits into Interests ("I solve maths problems for fun"); languages with a 5-dot meter (English: conversational, improving); courses as cards with progress rings — Python Generation for beginners 100% with distinction, the advanced course in progress.
- Projects: GAGNEX shows the real game thumbnail from Roblox (3D model as fallback); LanternRow shows an illustration of a 1990s Soviet courtyard in winter (marked as an illustration).
- 3D models sit on a drifting "sea" in the theme's colours; link icons are bevelled 3D tiles with their own small sea.
- Experience: stat tiles, Past/Online tags, a sea under each drawing, timeline dots.
- Theme switch: the new theme spreads in a circle from the button; no more half-switched colours; fixed a dark band behind Projects in the light theme.
- Link preview image and tab icon use Davit's avatar (source in assets-src/, not shown on the page).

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
