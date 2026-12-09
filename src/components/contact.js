// Contact form. Works in three layers:
//  1. Without JS: a native form that opens the visitor's email app (mailto).
//  2. With JS: inline validation, sends to /api/contact (see api/contact.js).
//  3. If the server says the form isn't connected yet, it says so honestly and
//     offers the email app with the message already filled in.

import { html, text } from '../lib/html.js';
import { socialCards } from './links.js';

const field = (name, f, { type = 'text', textarea = false, required = true, extra = {}, req = '(required)' } = {}) => {
  const id = `cf-${name}`;
  const hintId = f.hint ? `${id}-hint` : '';
  const describedby = [hintId, `${id}-error`].filter(Boolean).join(' ');
  const attrs = html` id="${id}" name="${name}" ${required ? 'required' : ''} aria-describedby="${describedby}" placeholder="${f.placeholder || ''}"${f.autocomplete ? html` autocomplete="${f.autocomplete}"` : ''}${extra.minlength ? html` minlength="${extra.minlength}"` : ''}${extra.maxlength ? html` maxlength="${extra.maxlength}"` : ''}`;
  return html`<div class="field${textarea ? ' field--wide' : ''}">
    <label for="${id}">${f.label}${required ? html` <span class="field__req">${req}</span>` : ''}</label>
    ${textarea && f.hint ? html`<p class="field__hint" id="${hintId}">${f.hint}</p>` : ''}
    ${textarea ? html`<textarea${attrs} rows="7"></textarea>` : html`<input type="${type}"${attrs}>`}
    ${!textarea && f.hint ? html`<p class="field__hint field__hint--after" id="${hintId}">${f.hint}</p>` : ''}
    <p class="field__error" id="${id}-error" aria-live="polite"></p>
  </div>`;
};

export function contactBody(site) {
  const c = site.contact;
  const f = c.fields;
  const p = site.profile;
  return html`<div class="contact__aside" data-reveal>
    <p class="contact__nohello voice">${text(site.sections.contact.noHello)}</p>
    ${p.showEmailPublicly ? html`<div class="contact__email">
      <a class="contact__address" href="mailto:${p.email}">${p.email}</a>
      <button class="copy" type="button" data-copy="${p.email}" aria-label="${site.ui.copyEmail}" hidden data-copied="${site.ui.copied}" data-selected="${site.ui.selected}">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" class="copy__icon"><rect x="6.5" y="6.5" width="10" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 13.5V4.5a2 2 0 0 1 2-2h7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" class="copy__done"><path d="M4 10.5 8 14.5 16 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="copy__label" aria-live="polite"></span>
      </button>
    </div>` : ''}
    ${socialCards(site, { className: 'contact__links' })}
  </div>
  <div class="contact__formwrap" data-reveal>
    <form class="contact-form" action="mailto:${p.email}" method="post" enctype="text/plain" novalidate
      data-contact-form data-endpoint="${c.endpoint}" data-email="${p.email}"
      data-messages="${JSON.stringify({ ...c.validation, ...c.states, sending: c.buttons.sending, submit: c.buttons.submit, mailto: c.buttons.mailto })}">
      <p class="contact-form__notice" data-form-notice hidden>${c.notConnectedNote}</p>
      <noscript><p class="contact-form__notice">${site.ui.noscriptForm}</p></noscript>
      ${field('name', f.name, { req: site.ui.required })}
      ${field('email', f.email, { type: 'email', req: site.ui.required })}
      ${field('subject', f.subject, { extra: { maxlength: 150 }, req: site.ui.required })}
      ${field('message', f.message, { textarea: true, extra: { minlength: f.message.minLength, maxlength: f.message.maxLength }, req: site.ui.required })}
      <div class="field field--trap" aria-hidden="true">
        <label for="cf-website">${site.ui.trapLabel}</label>
        <input id="cf-website" name="website" type="text" tabindex="-1" autocomplete="off">
      </div>
      <div class="contact-form__footer">
        <button class="button button--primary" type="submit">${c.buttons.submit}</button>
        <p class="contact-form__privacy">${c.privacy}</p>
      </div>
      <div class="contact-form__status" role="status" aria-live="polite" tabindex="-1" hidden></div>
    </form>
  </div>`;
}
