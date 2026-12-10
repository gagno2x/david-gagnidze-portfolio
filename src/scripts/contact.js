// Contact composer: live No-Hello check, Reply via Email/Telegram, real sending, honest fallback.
// Loaded by main.js only when the page has a contact form. Words come from data-copy-text
// (built from content/site.js), rules from ./nohello.js (the same file the server uses).

import { noHelloCheck, telegramHandle, MAX_MESSAGE } from './nohello.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountContact(form) {
  const t = JSON.parse(form.dataset.copyText);
  const composer = form.closest('[data-composer]');
  const panel = $('[data-check]', form);
  const meter = $('[data-meter]', form);
  const statusEl = $('[data-check-status]', form);
  const live = $('[data-check-live]', form);
  const counter = $('[data-counter]', form);
  const send = $('.composer__send', form);
  const sendLabel = $('[data-send-label]', form);
  const routes = $('[data-routes]', form);
  const sent = $('[data-sent]', composer);
  const contactInput = form.elements.contact;
  const contactLabel = $('[data-contact-label]', form);
  const startedAt = Date.now();
  const DRAFT_KEY = 'contact-draft';
  const FIELDS = ['name', 'contact', 'subject', 'message'];
  const FIELD_OF = { who: 'name', about: 'subject', ask: 'message', reply: 'contact' };

  panel.hidden = false;
  composer.classList.add('is-enhanced');

  /* Is direct sending connected? GET answers { configured }. No /api (static preview) = not connected. */
  let configured = null;
  const notice = $('[data-form-notice]', form);
  const probe = fetch(form.dataset.endpoint, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : { configured: false }))
    .then((d) => Boolean(d && d.configured === true))
    .catch(() => false)
    .then((ok) => {
      configured = ok; notice.hidden = true; composer.dataset.link = ok ? 'on' : 'off'; // the line under the button says it instead
      // Say plainly what the button will do: send, or get the message ready for another app.
      if (!busy) sendLabel.textContent = ok ? t.buttons.submit : (t.buttons.prepare || t.buttons.submit);
      if (nextEl && t.next) nextEl.textContent = ok ? t.next.online : t.next.offline;
      return ok;
    });
  const nextEl = $('[data-next]', form);

  /* Values ------------------------------------------------------------------------------ */
  const via = () => (form.elements.via.value === 'telegram' ? 'telegram' : 'email');
  const values = () => ({
    name: form.elements.name.value.trim(),
    via: via(),
    contact: contactInput.value.trim(),
    subject: form.elements.subject.value.trim(),
    message: form.elements.message.value.trim(),
  });
  const contactShown = (v) => (v.via === 'telegram' ? `@${telegramHandle(v.contact)}` : v.contact);
  const viaWord = (v) => (v.via === 'telegram' ? t.sent.viaTelegram : t.sent.viaEmail);

  /* Reply via: switch the contact field's label, placeholder and keyboard ---------------- */
  const applyVia = () => {
    const f = t.fields.contact[via()];
    contactLabel.textContent = f.label;
    contactInput.placeholder = f.placeholder;
    contactInput.inputMode = via() === 'telegram' ? 'text' : 'email';
    contactInput.autocomplete = via() === 'telegram' ? 'off' : 'email';
    composer.dataset.via = via();
  };

  /* The check ---------------------------------------------------------------------------- */
  const tipFor = (key, r, v) => {
    const items = t.check.items;
    if (key === 'who') return items.who.missing;
    if (key === 'about') return r.about === 'greeting_only' ? items.about.greeting : items.about.missing;
    if (key === 'ask') return { greeting_only: items.ask.greeting, too_short: items.ask.short, too_long: items.ask.long }[r.ask] || items.ask.missing;
    const rp = items.reply;
    return {
      looks_like_telegram: rp.looksLikeTelegram, looks_like_email: rp.looksLikeEmail,
      invalid_email: rp.invalidEmail, invalid_telegram: rp.invalidTelegram,
    }[r.reply] || (v.via === 'telegram' ? rp.missingTelegram : rp.missingEmail);
  };

  let lastPassed = null;
  let result = noHelloCheck(values());
  const nudged = new Set();

  const render = ({ announce = true } = {}) => {
    const v = values();
    result = noHelloCheck(v);
    for (const key of Object.keys(FIELD_OF)) {
      const li = $(`[data-check-item="${key}"]`, panel);
      const ok = result[key];
      li.dataset.ok = String(ok);
      let tip = ok ? '' : tipFor(key, result.reasons, v);
      if (key === 'about' && ok && result.topic && !v.subject) tip = fill(t.check.items.about.topic, { topic: result.topic });
      $('[data-tip]', li).textContent = tip;
      if (ok) { li.classList.remove('is-nudged'); nudged.delete(key); }
      // A field that was flagged on Send clears its error as soon as it's fixed.
      if (nudged.has(key)) fieldError(FIELD_OF[key], tip); else fieldError(FIELD_OF[key], '');
    }
    $$('i', meter).forEach((seg, i) => seg.classList.toggle('is-lit', i < result.count));
    meter.setAttribute('aria-label', fill(t.check.meter, { n: result.count }));
    const s = t.check.status;
    const empty = !v.name && !v.contact && !v.subject && !v.message;
    const state = result.passed ? 'pass' : empty ? 'empty' : result.greetingOnly ? 'greeting' : 'partial';
    statusEl.textContent = s[state];
    panel.dataset.state = state;
    composer.dataset.verdict = result.passed ? 'pass' : 'fail';
    counter.textContent = fill(t.fields.counter, { n: form.elements.message.value.length });
    counter.classList.toggle('is-over', form.elements.message.value.length > MAX_MESSAGE);
    // Polite and not chatty: speak only when the overall verdict flips.
    if (announce && lastPassed !== null && lastPassed !== result.passed) live.textContent = result.passed ? s.pass : s.partial;
    lastPassed = result.passed;
  };

  const fieldError = (name, msg) => {
    const input = form.elements[name];
    const field = input.closest('.field');
    const err = $('.field__error', field);
    if (err.textContent !== msg) err.textContent = msg;
    field.classList.toggle('has-error', Boolean(msg));
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };

  /* Draft is kept for this browser tab, so a reload or a detour doesn't lose it ---------- */
  const saveDraft = () => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(values())); } catch { /* private mode */ }
  };
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
    if (d) {
      for (const n of FIELDS) if (d[n]) form.elements[n].value = d[n];
      if (d.via === 'telegram') form.elements.via.value = 'telegram';
    }
  } catch { /* ignore */ }

  applyVia();
  render({ announce: false });

  let raf = 0;
  form.addEventListener('input', (e) => {
    if (e.target.name === 'website') return;
    if (e.target.name === 'via') applyVia();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { render(); saveDraft(); });
    if (!routes.hidden && e.target.name !== 'via') hideRoutes();
  });
  form.addEventListener('change', (e) => { if (e.target.name === 'via') { applyVia(); render(); saveDraft(); } });

  // Clicking a check line jumps to the field it's about.
  for (const b of $$('[data-focus]', panel)) {
    b.addEventListener('click', () => form.elements[b.dataset.focus]?.focus());
  }

  /* The ready-to-send draft (for email app, clipboard, Telegram) --------------------------- */
  const subjectOf = (v) => v.subject || result.topic || '';
  const draftText = (v = values()) => [
    subjectOf(v), '', v.message, '', `— ${v.name}`,
    fill(t.draft.reply, { via: viaWord(v), contact: contactShown(v) }),
  ].join('\n').replace(/^\n+/, '');
  const mailtoHref = (v = values()) => {
    const body = [v.message, '', `— ${v.name}`, fill(t.draft.reply, { via: viaWord(v), contact: contactShown(v) })].join('\n');
    return `mailto:${form.dataset.email}?subject=${encodeURIComponent(subjectOf(v))}&body=${encodeURIComponent(body)}`;
  };

  /* Routes panel: honest "not sent" + working alternatives -------------------------------- */
  const copyLabel = $('[data-copy-label]', routes);
  const copyLive = $('[data-copy-live]', routes);
  const retryBtn = $('[data-route="retry"]', routes);
  const showRoutes = (kind) => {
    $('[data-routes-title]', routes).textContent = t.routes[kind];
    $('[data-route="mailto"]', routes).href = mailtoHref();
    retryBtn.hidden = kind === 'notConnected';
    routes.dataset.kind = kind;
    routes.hidden = false;
    requestAnimationFrame(() => routes.classList.add('is-in'));
    routes.focus({ preventScroll: true });
    routes.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  };
  const hideRoutes = () => { routes.classList.remove('is-in'); routes.hidden = true; };

  const copyText = async (value) => {
    try { await navigator.clipboard.writeText(value); return true; } catch { /* fall through */ }
    // Fallback for embedded previews where the async clipboard is blocked.
    const ta = document.createElement('textarea');
    ta.value = value; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  };
  let copyTimer;
  const doCopy = async () => {
    const ok = await copyText(draftText());
    const btn = $('[data-route="copy"]', routes);
    btn.classList.toggle('is-done', ok);
    copyLabel.textContent = ok ? t.routes.copied : t.routes.copy;
    copyLive.textContent = ok ? t.routes.copied : t.routes.copyFailed;
    if (!ok) { form.elements.message.focus(); form.elements.message.select(); }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { btn.classList.remove('is-done'); copyLabel.textContent = t.routes.copy; }, 2200);
    return ok;
  };
  $('[data-route="copy"]', routes).addEventListener('click', doCopy);
  // Telegram: copy first, then the link opens the chat (the default action still runs).
  $('[data-route="telegram"]', routes)?.addEventListener('click', () => { doCopy(); });
  $('[data-route="mailto"]', routes).addEventListener('click', (e) => { e.currentTarget.href = mailtoHref(); });
  retryBtn.addEventListener('click', () => form.requestSubmit());

  /* Send ------------------------------------------------------------------------------------ */
  let busy = false;
  const setBusy = (on) => {
    busy = on;
    send.setAttribute('aria-disabled', String(on));
    send.setAttribute('aria-busy', String(on));
    form.setAttribute('aria-busy', String(on));
    composer.classList.toggle('is-sending', on);
    sendLabel.textContent = on ? t.buttons.sending : (configured === false ? (t.buttons.prepare || t.buttons.submit) : t.buttons.submit);
  };

  const nudge = () => {
    for (const [key, name] of Object.entries(FIELD_OF)) {
      if (result[key]) continue;
      nudged.add(key);
      const li = $(`[data-check-item="${key}"]`, panel);
      li.classList.remove('is-nudged'); void li.offsetWidth; li.classList.add('is-nudged');
      // "About" is optional: a real question in the message already covers it. So while the message
      // itself is still missing, only the message is marked; the optional field never turns red.
      if (key === 'about' && !result.ask && !form.elements[name].value.trim()) continue;
      fieldError(name, $('[data-tip]', li).textContent);
    }
    statusEl.textContent = t.check.nudge;
    panel.dataset.state = 'nudge';
    const first = Object.keys(FIELD_OF).find((k) => !result[k]);
    form.elements[FIELD_OF[first]].focus();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    render({ announce: false });
    if (!result.passed) { nudge(); return; }

    setBusy(true);
    const ok = await probe;
    if (!ok) { setBusy(false); showRoutes('notConnected'); return; }

    const v = values();
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...v, subject: subjectOf(v), website: form.elements.website.value, startedAt }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) return showSent(v);
      if (res.status === 503 || res.status === 404 || data.error === 'not_configured') { configured = false; notice.hidden = false; showRoutes('notConnected'); }
      else if (res.status === 429) showRoutes('rateLimited');
      else if (res.status === 422 && data.fields) { render({ announce: false }); nudge(); }
      else showRoutes('error');
    } catch {
      showRoutes('error');
    } finally {
      setBusy(false);
    }
  });

  /* Success: the letter folds into an envelope ---------------------------------------------- */
  const swapHeight = (fromH, el) => {
    if (reduced()) return;
    const toH = composer.offsetHeight;
    composer.animate([{ height: `${fromH}px` }, { height: `${toH}px` }], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    void el;
  };

  const showSent = (v) => {
    $('[data-sent-body]', sent).textContent = fill(t.sent.body, { name: v.name, via: viaWord(v), contact: contactShown(v) });
    const fromH = composer.offsetHeight;
    const finish = () => {
      form.hidden = true;
      sent.hidden = false;
      composer.dataset.state = 'sent';
      swapHeight(fromH, sent);
      $('[data-sent-title]', sent).focus({ preventScroll: true });
    };
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    composer.dataset.state = 'folding';
    if (reduced()) { finish(); return; }
    let done = false;
    const once = () => { if (!done) { done = true; finish(); } };
    form.addEventListener('animationend', (ev) => { if (ev.target === form) once(); }, { once: true });
    setTimeout(once, 900);
  };

  $('[data-again]', sent).addEventListener('click', () => {
    const fromH = composer.offsetHeight;
    form.reset();
    nudged.clear();
    hideRoutes();
    applyVia();
    lastPassed = null;
    render({ announce: false });
    sent.hidden = true;
    form.hidden = false;
    composer.dataset.state = 'draft';
    swapHeight(fromH, form);
    form.elements.name.focus();
  });
}
