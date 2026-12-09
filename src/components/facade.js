// The signature illustration: an apartment-block façade at dusk.
// Lit windows in the right-hand column are real links (set in content/site.js → heroWindows).
// Pure SVG + CSS. Works without JavaScript; the "lights switching on" animation is CSS-only
// and is skipped for people who prefer reduced motion.

import { html, raw } from '../lib/html.js';

const FLOORS = 5;
const COLS = 4;
const B = { x: 90, y: 92, w: 288, h: 438 };           // building body
const FLOOR_H = B.h / FLOORS;
const COL_W = B.w / COLS;
const WIN = { w: 30, h: 40 };                          // 3:4 window
const GROUND = B.y + B.h;

const winPos = (floor, col) => ({                     // floor 0 = top
  x: B.x + COL_W * col + (COL_W - WIN.w) / 2,
  y: B.y + FLOOR_H * floor + (FLOOR_H - WIN.h) / 2 - 4,
});

/**
 * @param {object} o
 * @param {{href:string,label:string}[]} o.links   up to 3 lit, clickable windows (top → bottom)
 * @param {'hero'|'footer'|'dark'} [o.variant]
 */
export function facade({ links = [], variant = 'hero', title = 'Apartment block at dusk' } = {}) {
  const linkFloors = [0, 2, 3];                         // which floors the link windows sit on (column 4)
  const ambient = [[1, 0], [3, 1], [2, 2], [0, 1]]; // softly lit, decorative
  const linkSlots = links.slice(0, 3).map((l, i) => ({ ...l, floor: linkFloors[i], col: COLS - 1 }));
  // 404 variant: the whole block is lit except one dark window (the missing page).
  const missing = variant === 'dark' ? { floor: 2, col: 2 } : null;

  const windows = [];
  for (let f = 0; f < FLOORS; f++) {
    for (let c = 0; c < COLS; c++) {
      if (f === FLOORS - 1 && c === 1) continue;        // entrance
      if (linkSlots.some((s) => s.floor === f && s.col === c)) continue;
      const p = winPos(f, c);
      const amb = ambient.findIndex(([af, ac]) => af === f && ac === c);
      const isMissing = missing && missing.floor === f && missing.col === c;
      const lit = variant === 'dark' && !isMissing && amb < 0;
      windows.push(raw(`<rect class="facade__win${amb >= 0 ? ' facade__win--ambient' : ''}${lit ? ' facade__win--lit' : ''}${isMissing ? ' facade__win--missing' : ''}" style="--i:${amb}" x="${p.x}" y="${p.y}" width="${WIN.w}" height="${WIN.h}" rx="1.5"/>` +
        `<line class="facade__mullion" x1="${p.x + WIN.w / 2}" y1="${p.y}" x2="${p.x + WIN.w / 2}" y2="${p.y + WIN.h * 0.62}"/>` +
        `<line class="facade__mullion" x1="${p.x}" y1="${p.y + WIN.h * 0.62}" x2="${p.x + WIN.w}" y2="${p.y + WIN.h * 0.62}"/>`));
    }
  }

  // Balconies on columns 1 and 4, floors 1–3 (not on link windows' column, to keep labels clear).
  const balconies = [];
  for (const f of [1, 2, 3]) {
    const p = winPos(f, 0);
    const bx = p.x - 8, by = p.y + WIN.h + 2, bw = WIN.w + 16, bh = 14;
    let bars = '';
    for (let x = bx + 4; x < bx + bw; x += 5) bars += `<line x1="${x}" y1="${by}" x2="${x}" y2="${by + bh}"/>`;
    balconies.push(raw(`<g class="facade__balcony"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/>${bars}</g>`));
  }

  // Panel seams.
  let seams = '';
  for (let f = 1; f < FLOORS; f++) seams += `<line x1="${B.x}" y1="${B.y + FLOOR_H * f}" x2="${B.x + B.w}" y2="${B.y + FLOOR_H * f}"/>`;
  for (let c = 1; c < COLS; c++) seams += `<line x1="${B.x + COL_W * c}" y1="${B.y}" x2="${B.x + COL_W * c}" y2="${GROUND}"/>`;

  const door = winPos(FLOORS - 1, 1);
  const labelX = B.x + B.w + 22;

  const linkWindows = linkSlots.map((s, i) => {
    const p = winPos(s.floor, s.col);
    const cy = p.y + WIN.h / 2;
    return html`<a class="facade__link" href="${s.href}" style="${`--i:${i}`}">
      <rect class="facade__hit" x="${p.x - 10}" y="${p.y - 14}" width="${labelX + 124 - p.x}" height="${WIN.h + 28}" rx="4"/>
      <rect class="facade__win facade__win--link" x="${p.x}" y="${p.y}" width="${WIN.w}" height="${WIN.h}" rx="1.5"/>
      <line class="facade__mullion facade__mullion--lit" x1="${p.x + WIN.w / 2}" y1="${p.y}" x2="${p.x + WIN.w / 2}" y2="${p.y + WIN.h * 0.62}"/>
      <line class="facade__mullion facade__mullion--lit" x1="${p.x}" y1="${p.y + WIN.h * 0.62}" x2="${p.x + WIN.w}" y2="${p.y + WIN.h * 0.62}"/>
      <line class="facade__leader" x1="${p.x + WIN.w + 6}" y1="${cy}" x2="${labelX - 8}" y2="${cy}"/>
      <text class="facade__label" x="${labelX}" y="${cy + 6}">${s.label}</text>
    </a>`;
  });

  const showLabels = linkSlots.length > 0;
  const vbW = showLabels ? 520 : 410;

  return html`<svg class="facade facade--${variant}" viewBox="0 0 ${vbW} 560" role="${links.length ? 'group' : 'img'}" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="lamp-pool-${variant}" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#F0B45E" stop-opacity="0.32"/>
        <stop offset="1" stop-color="#F0B45E" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${variant !== 'dark' ? raw(`<ellipse cx="44" cy="${GROUND + 6}" rx="70" ry="16" fill="url(#lamp-pool-${variant})"/>`) : ''}
    <g class="facade__roof">
      <rect x="${B.x - 4}" y="${B.y - 14}" width="${B.w + 8}" height="14"/>
      <path d="M ${B.x + 60} ${B.y - 14} v -46 M ${B.x + 46} ${B.y - 48} h 28 M ${B.x + 50} ${B.y - 38} h 20 M ${B.x + 214} ${B.y - 14} v -28 M ${B.x + 204} ${B.y - 34} h 20"/>
    </g>
    <rect class="facade__body" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/>
    <g class="facade__seams">${raw(seams)}</g>
    <g class="facade__windows">${windows}</g>
    ${balconies}
    <g class="facade__entrance">
      <rect x="${door.x - 2}" y="${door.y + 2}" width="${WIN.w + 4}" height="${GROUND - door.y - 2}"/>
      <path d="M ${door.x - 14} ${door.y - 4} h ${WIN.w + 28}"/>
    </g>
    ${linkWindows}
    <g class="facade__lamp">
      <path d="M 44 ${GROUND} V 336 q 0 -14 14 -14 h 6"/>
      <rect x="58" y="320" width="16" height="7" rx="2" class="facade__lamp-head"/>
    </g>
    <line class="facade__ground" x1="0" y1="${GROUND}" x2="${vbW}" y2="${GROUND}"/>
  </svg>`;
}
