// Line illustrations shown in a project's frame until real screenshots are added.
// They are drawn in the hologram style and labelled "Illustration", never passed off as screenshots.
// Add one for a new project by adding a function keyed by its slug; otherwise a quiet title frame is used.

import { raw } from '../lib/html.js';

const ICE = 'var(--c-holo)';
const AMBER = 'var(--c-accent)';

const ART = {
  // A clothes rail with hangers and a mannequin — the avatar shop.
  'gagnex-avatar-shop': () => {
    let hangers = '';
    const xs = [250, 300, 350, 400, 450, 520, 570];
    xs.forEach((x, i) => {
      const lit = i === 2 || i === 5;
      hangers += `<path d="M ${x} 118 q 0 -12 8 -12" fill="none" stroke="${ICE}" stroke-opacity=".7"/>` +
        `<path d="M ${x - 22} 138 L ${x} 118 L ${x + 22} 138 Z" fill="none" stroke="${ICE}" stroke-opacity=".7"/>` +
        `<path d="M ${x - 20} 140 h 40 l 6 ${70 + (i % 3) * 12} h -52 Z" fill="${lit ? AMBER : 'none'}" fill-opacity="${lit ? 0.85 : 0}" stroke="${lit ? AMBER : ICE}" stroke-opacity="${lit ? 1 : 0.5}"/>`;
    });
    return `<svg viewBox="0 0 800 450" class="part" aria-hidden="true">
      <ellipse cx="400" cy="392" rx="330" ry="26" fill="none" stroke="${ICE}" stroke-opacity=".25"/>
      <path d="M 210 100 H 600 M 230 100 V 380 M 590 100 V 380 M 200 380 H 620" stroke="${ICE}" stroke-opacity=".8" fill="none"/>
      ${hangers}
      <g stroke="${ICE}" fill="none" stroke-opacity=".9">
        <circle cx="690" cy="150" r="20"/>
        <path d="M 690 170 v 14 M 650 200 q 40 -22 80 0 l -8 90 h -64 Z M 690 290 v 70 M 660 380 h 60"/>
      </g>
      <path d="M 650 200 q 40 -22 80 0 l -8 90 h -64 Z" fill="${AMBER}" fill-opacity=".18"/>
    </svg>`;
  },
  // A snowy 1990s courtyard: blocks, a lamp, and snow as uneven relief lines.
  lanternrow: () => {
    let wins = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const lit = (r === 1 && c === 4) || (r === 2 && c === 1) || (r === 0 && c === 2);
      wins += `<rect x="${110 + c * 42}" y="${110 + r * 52}" width="20" height="27" rx="1.5" fill="${lit ? AMBER : 'none'}" stroke="${lit ? AMBER : ICE}" stroke-opacity="${lit ? 1 : 0.45}"/>`;
    }
    let wins2 = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const lit = r === 1 && c === 2;
      wins2 += `<rect x="${540 + c * 40}" y="${160 + r * 50}" width="18" height="25" rx="1.5" fill="${lit ? AMBER : 'none'}" stroke="${lit ? AMBER : ICE}" stroke-opacity="${lit ? 1 : 0.4}"/>`;
    }
    return `<svg viewBox="0 0 800 450" class="part" aria-hidden="true">
      <g fill="none" stroke="${ICE}" stroke-opacity=".75">
        <path d="M 90 330 V 92 H 360 V 330"/><path d="M 84 92 H 366 M 140 92 v -20 m -10 6 h 20"/>
        <path d="M 520 330 V 140 H 700 V 330"/><path d="M 514 140 H 706"/>
        <path d="M 430 330 V 200 q 0 -10 10 -10 h 14" stroke-opacity=".9"/>
      </g>
      <circle cx="458" cy="190" r="5" fill="${AMBER}"/>
      <ellipse cx="458" cy="332" rx="60" ry="9" fill="${AMBER}" fill-opacity=".12"/>
      ${wins}${wins2}
      <g fill="none" stroke="${ICE}">
        <path d="M 30 352 C 120 330, 170 346, 240 338 S 380 326, 440 344 S 600 330, 680 342 S 760 336, 790 346" stroke-opacity=".8"/>
        <path d="M 30 378 C 140 366, 210 384, 300 372 S 470 360, 560 380 S 720 366, 790 376" stroke-opacity=".5"/>
        <path d="M 30 404 C 160 398, 260 410, 380 400 S 600 396, 790 406" stroke-opacity=".3"/>
        <path d="M 250 338 q 30 -14 60 0 M 600 341 q 24 -12 48 0" stroke-opacity=".7"/>
      </g>
    </svg>`;
  },
};

export const projectArt = (slug) => (ART[slug] ? raw(ART[slug]()) : null);
