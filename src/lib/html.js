// Tiny templating helpers. No dependencies.
// `html` is a tagged template: interpolated values are escaped unless wrapped with raw().
// Arrays are joined, null/undefined/false render as nothing.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escape(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESC[c]);
}

class Raw {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

/** Mark a string as trusted HTML so it is not escaped. */
export const raw = (value) => new Raw(String(value ?? ''));

function render(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof Raw) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return escape(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => { out += render(v) + strings[i + 1]; });
  return new Raw(out);
}

/** True when a content string contains a placeholder like "[[TODO: ...]]". */
export const isTodo = (value) => typeof value === 'string' && value.includes('[[TODO');

// [[TODO]] placeholders are shown as highlighted "To add:" marks only in local preview
// (npm run dev sets SHOW_TODOS=1). The public build removes them, and anything left
// empty is skipped, so visitors never see unfinished notes.
export const SHOW_TODOS = process.env.SHOW_TODOS === '1';
const TODO_RE = /\s*\[\[TODO:?[^\]]*\]\]/g;

/** The value as visitors will see it: TODOs removed in public builds. */
export const clean = (value) => (typeof value === 'string' && !SHOW_TODOS ? value.replace(TODO_RE, '').trim() : value);

/** For short facts like dates: shown publicly only when fully known (no TODO left in them). */
export const complete = (value) => (SHOW_TODOS ? filled(value) : filled(value) && !isTodo(value));

/** True if the value has something to show (after TODO removal). Works for strings and arrays. */
export const filled = (value) => {
  if (Array.isArray(value)) return value.some(filled);
  if (value && typeof value === 'object') return true;
  return Boolean(clean(value));
};

/**
 * Render inline text from content files.
 * Supports **bold**, *italic*, [link](url) and [[TODO: ...]] placeholders,
 * which are shown as visible, styled "missing content" marks.
 */
export function text(value) {
  if (value === null || value === undefined) return raw('');
  let s = escape(clean(value));
  s = s.replace(/\[\[TODO:?\s*([^\]]*)\]\]/g, (_, note) =>
    `<mark class="todo" title="Content still needed">${note.trim() || 'to be added'}</mark>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+|mailto:[^)\s]+|\/[^)\s]*)\)/g,
    (_, label, href) => `<a href="${href}"${href.startsWith('http') ? ' rel="noopener" target="_blank"' : ''}>${label}</a>`);
  return raw(s);
}

/** Render one or more paragraphs from a string or array of strings. */
export const paragraphs = (value) =>
  [].concat(value ?? []).filter(filled).map((p) => html`<p>${text(p)}</p>`);
