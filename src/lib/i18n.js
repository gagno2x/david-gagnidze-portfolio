// Locale overlays: content/locales/<lang>.js holds only the translated strings,
// shaped like the English content. They are merged on top of the English site.
//  - plain objects merge key by key
//  - arrays merge item by item (same order as in English)
//  - `projects` in an overlay is keyed by slug: { 'lanternrow': { summary: '…' } }
// Anything not translated falls back to English, so the site never breaks.

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function merge(base, over) {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base) && Array.isArray(over)) return base.map((b, i) => merge(b, over[i]));
  if (Array.isArray(base) && isObj(over)) return base.map((b, i) => merge(b, over[i] ?? over[b?.slug]));
  if (isObj(base) && isObj(over)) {
    const out = { ...base };
    for (const k of Object.keys(over)) out[k] = k in base ? merge(base[k], over[k]) : over[k];
    return out;
  }
  return over;
}

export const LOCALES = [
  { lang: 'en', base: '', label: 'English' },
  { lang: 'ru', base: '/ru', label: 'Русский' },
];
