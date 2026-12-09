// Contact form. Works in three layers:
//  1. Without JS: a native form that opens the visitor's email app (mailto).
//  2. With JS: inline validation, sends to /api/contact (see api/contact.js).
//  3. If the server says the form isn't connected yet, it says so honestly and
//     offers the email app with the message already filled in.

import { html, text } from '../lib/html.js';

const field = (name, f, { type = 'text', textarea = false, required = true, extra = {} } = {}) => {
  const id = `cf-${name}`;
  const hintId = f.hint ? `${id}-hint` : '';
  const describedby = [hintId, `${id}-error`].filter(Boolean).join(' ');
  const attrs = html` id="${id}" name="${name}" ${required ? 'required' : ''} aria-describedby="${describedby}" placeholder="${f.placeholder || ''}"${f.autocomplete ? html` autocomplete="${f.autocomplete}"` : ''}${extra.minlength ? html` minlength="${extra.minlength}"` : ''}${extra.maxlength ? html` maxlength="${extra.maxlength}"` : ''}`;
  return html`<div class="field${textarea ? ' field--wide' : ''}">
    <label for="${id}">${f.label}${required ? html` <span class="field__req">(required)</span>` : ''}</label>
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
  return html`<div class="contact">
    <p class="contact__nohello">${text(site.sections.contact.noHello)}</p>
    <form class="contact-form" action="mailto:${p.email}" method="post" enctype="text/plain" novalidate
      data-contact-form data-endpoint="${c.endpoint}" data-email="${p.email}"
      data-messages="${JSON.stringify({ ...c.validation, ...c.states, sending: c.buttons.sending, submit: c.buttons.submit })}">
      <p class="contact-form__notice" data-form-notice hidden>${c.notConnectedNote}</p>
      ${field('name', f.name)}
      ${field('email', f.email, { type: 'email' })}
      ${field('subject', f.subject, { extra: { maxlength: 150 } })}
      ${field('message', f.message, { textarea: true, extra: { minlength: f.message.minLength, maxlength: f.message.maxLength } })}
      <div class="field field--trap" aria-hidden="true">
        <label for="cf-website">Leave this field empty</label>
        <input id="cf-website" name="website" type="text" tabindex="-1" autocomplete="off">
      </div>
      <div class="contact-form__footer">
        <button class="button button--primary" type="submit">${c.buttons.submit}</button>
        <p class="contact-form__privacy">${c.privacy}</p>
      </div>
      <div class="contact-form__status" role="status" aria-live="polite" tabindex="-1" hidden></div>
    </form>
    ${p.showEmailPublicly ? html`<p class="contact__direct">Prefer email? Write to <a href="mailto:${p.email}">${p.email}</a>.</p>` : ''}
  </div>`;
}
