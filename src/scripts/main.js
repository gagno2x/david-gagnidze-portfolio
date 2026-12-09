// Progressive enhancement only — every page works without this file.
// 1. Mobile menu  2. Current-section highlighting  3. Tbilisi time  4. Contact form

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* 1. Navigation ------------------------------------------------------ */
const navRoot = $('[data-nav-root]');
if (navRoot) {
  const toggle = $('.site-nav__toggle', navRoot);
  const list = $('.site-nav__list', navRoot);
  toggle.hidden = false;

  const setOpen = (open) => {
    navRoot.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.site-nav__toggle-label', toggle).textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  list.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  navRoot.addEventListener('focusout', (e) => { if (navRoot.classList.contains('is-open') && !navRoot.contains(e.relatedTarget)) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navRoot.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (navRoot.classList.contains('is-open') && !navRoot.contains(e.target)) setOpen(false);
  });

  const onScroll = () => navRoot.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* 2. Current section: lights the section's window marker + nav link -- */
const sections = $$('[data-section]');
if (sections.length && 'IntersectionObserver' in window) {
  const links = new Map($$('[data-nav]').map((a) => [a.dataset.nav, a]));
  const visible = new Map();
  const update = () => {
    let best = null;
    for (const [el, ratio] of visible) if (!best || ratio > visible.get(best)) best = el;
    for (const s of sections) {
      const on = s === best;
      s.classList.toggle('is-current', on);
      const link = links.get(s.id);
      if (link) on ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current');
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.set(e.target, e.intersectionRatio) : visible.delete(e.target);
    update();
  }, { rootMargin: '-35% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
  sections.forEach((s) => io.observe(s));
}

/* 3. Local time in Tbilisi (footer) ----------------------------------- */
for (const el of $$('[data-local-time]')) {
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.tz });
  const tick = () => { el.textContent = `${fmt.format(new Date())} local time`; };
  tick();
  setInterval(tick, 30_000);
}

/* 4. Contact form ------------------------------------------------------ */
const form = $('[data-contact-form]');
if (form) {
  const msg = JSON.parse(form.dataset.messages);
  const status = $('.contact-form__status', form);
  const submit = $('button[type="submit"]', form);
  const startedAt = Date.now();
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Tell visitors up front if the form isn't connected yet (no email service configured).
  const notice = $('[data-form-notice]', form);
  fetch(form.dataset.endpoint, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : { configured: false }))
    .then((d) => { if (!d.configured) notice.hidden = false; })
    .catch(() => { notice.hidden = false; });

  const rules = {
    name: (v) => (!v ? msg.nameMissing : ''),
    email: (v) => (!v ? msg.emailMissing : !EMAIL_RE.test(v) ? msg.emailInvalid : ''),
    subject: (v) => (!v ? msg.subjectMissing : ''),
    message: (v) => (!v ? msg.messageMissing : v.length < 20 ? msg.messageTooShort : v.length > 5000 ? msg.messageTooLong : ''),
  };

  const showError = (name, text) => {
    const input = form.elements[name];
    const field = input.closest('.field');
    $('.field__error', field).textContent = text;
    field.classList.toggle('has-error', Boolean(text));
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
  };
  const check = (name) => {
    const text = rules[name](form.elements[name].value.trim());
    showError(name, text);
    return !text;
  };

  // Validate on blur; clear an error as soon as it's fixed.
  for (const name of Object.keys(rules)) {
    const input = form.elements[name];
    input.addEventListener('blur', () => { if (input.value.trim()) check(name); });
    input.addEventListener('input', () => { if (input.closest('.field').classList.contains('has-error')) check(name); });
  }

  const values = () => Object.fromEntries(['name', 'email', 'subject', 'message'].map((n) => [n, form.elements[n].value.trim()]));

  const mailtoHref = () => {
    const v = values();
    const body = `${v.message}\n\n— ${v.name}${v.email ? ` (${v.email})` : ''}`;
    return `mailto:${form.dataset.email}?subject=${encodeURIComponent(v.subject)}&body=${encodeURIComponent(body)}`;
  };

  const showStatus = (state, text, withMailto) => {
    status.hidden = false;
    status.dataset.state = state;
    status.innerHTML = '';
    const p = document.createElement('p');
    p.textContent = text;
    status.append(p);
    if (withMailto) {
      const a = document.createElement('a');
      a.className = 'button button--primary';
      a.href = mailtoHref();
      a.textContent = 'Open in my email app';
      status.append(a);
    }
    status.focus();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) {
      const first = $('.field.has-error input, .field.has-error textarea', form);
      first?.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = msg.sending;
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values(), website: form.elements.website.value, startedAt }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showStatus('success', msg.success.replace('{email}', values().email));
        form.reset();
      } else if (res.status === 503 || data.error === 'not_configured' || res.status === 404) {
        showStatus('not-connected', msg.notConnected, true);
      } else if (res.status === 429) {
        showStatus('error', msg.rateLimited, true);
      } else if (res.status === 422 && data.fields) {
        Object.keys(data.fields).forEach(check);
        status.hidden = true;
      } else {
        showStatus('error', msg.error, true);
      }
    } catch {
      // Offline, or the site is served without the API (e.g. opened as a plain file).
      showStatus('not-connected', msg.notConnected, true);
    } finally {
      submit.disabled = false;
      submit.textContent = msg.submit;
    }
  });
}
