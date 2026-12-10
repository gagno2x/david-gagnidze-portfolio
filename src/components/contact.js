// Contact: "Write to me". A letter composer addressed to Davit with a live No-Hello check.
// Works in three layers:
//  1. Without JS: a native form that opens the visitor's email app (mailto).
//  2. With JS (src/scripts/contact.js): the No-Hello check runs as you type (rules shared with the
//     server in src/scripts/nohello.js), Reply via Email / Telegram, sends to /api/contact.
//  3. If direct sending isn't connected (no env vars, or no /api at all), it says so honestly and
//     offers working routes with the draft filled in: email app, copy, Telegram.
// All words come from `contact` in content/site.js (and content/locales/ru.js).

import { html, text } from '../lib/html.js';
import { socialCards, icon } from './links.js';

const CHECKS = ['who', 'about', 'ask', 'reply'];
const FIELD_OF = { who: 'name', about: 'subject', ask: 'message', reply: 'contact' };

const arrow = html`<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3.5 10h12M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const row = (name, f, { autocomplete, maxlength, required = true } = {}) => html`<div class="crow field" data-field="${name}">
  <label class="crow__label" for="cf-${name}">${f.label}<span class="visually-hidden">: ${f.hint}</span></label>
  <input class="crow__input" id="cf-${name}" name="${name}" type="text" ${required ? 'required' : ''} placeholder="${f.placeholder}"
    aria-describedby="cf-${name}-error"${autocomplete ? html` autocomplete="${autocomplete}"` : ''}${maxlength ? html` maxlength="${maxlength}"` : ''}>
  <p class="field__error crow__error" id="cf-${name}-error"></p>
</div>`;

export function contactBody(site) {
  const c = site.contact;
  const f = c.fields;
  const p = site.profile;
  const tg = (p.socials || []).find((s) => s.kind === 'telegram');
  const tgHandle = tg ? (tg.handle || '').replace(/^@/, '') : '';

  // Everything the browser script needs, in the current language.
  const copy = {
    check: c.check, fields: { via: f.via, contact: f.contact, counter: f.counter }, buttons: c.buttons, next: c.next,
    routes: c.routes, sent: c.sent, draft: c.draft,
  };

  return html`<div class="contact__aside" data-reveal>
    <p class="contact__nohello voice">${text(site.sections.contact.noHello)}</p>
    ${p.showEmailPublicly ? html`<div class="contact__email">
      <a class="contact__address" href="mailto:${p.email}">${p.email}</a>
      <button class="copy" type="button" data-copy="${p.email}" aria-label="${site.ui.copyEmail}" hidden data-copied="${site.ui.copied}" data-copied-tip="${site.ui.copiedEmail}" data-selected="${site.ui.selected}" data-tooltip="${site.ui.copyEmail}">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" class="copy__icon"><rect x="6.5" y="6.5" width="10" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 13.5V4.5a2 2 0 0 1 2-2h7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" class="copy__done"><path d="M4 10.5 8 14.5 16 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="copy__label" aria-live="polite"></span>
      </button>
    </div>` : ''}
    ${socialCards(site, { className: 'contact__links' })}
  </div>
  <div class="contact__formwrap" data-reveal>
    <div class="composer" data-composer data-state="draft">
      <form class="composer__sheet" action="mailto:${p.email}" method="post" enctype="text/plain" novalidate
        data-contact-form data-endpoint="${c.endpoint}" data-email="${p.email}" data-telegram="${tgHandle}"
        data-copy-text="${JSON.stringify(copy)}">
        <div class="composer__bar" aria-hidden="true">
          <span class="composer__dots"><i></i><i></i><i></i></span>
          <span class="composer__title">${c.windowTitle}</span>
          <span class="composer__stamp" data-stamp></span>
        </div>

        <p class="composer__notice" data-form-notice hidden>${c.notConnectedNote}</p>
        <noscript><p class="composer__notice">${site.ui.noscriptForm}</p></noscript>

        <div class="composer__head">
          <div class="crow crow--static">
            <span class="crow__label">${c.to}</span>
            <span class="crow__to"><span class="crow__avatar" aria-hidden="true">DG</span>${c.toValue}</span>
          </div>
          ${row('name', f.name, { autocomplete: f.name.autocomplete, maxlength: 100 })}
          <div class="crow crow--via field" data-field="contact">
            <fieldset class="seg" data-via>
              <legend class="crow__label">${f.via.label}<span class="visually-hidden">: ${f.via.legend}</span></legend>
              <span class="seg__track">
                <input class="seg__input" type="radio" name="via" id="cf-via-email" value="email" checked>
                <label class="seg__opt" for="cf-via-email">${icon('mail', 'seg__ico')}${f.via.email}</label>
                <input class="seg__input" type="radio" name="via" id="cf-via-telegram" value="telegram">
                <label class="seg__opt" for="cf-via-telegram">${icon('telegram', 'seg__ico')}${f.via.telegram}</label>
                <span class="seg__thumb" aria-hidden="true"></span>
              </span>
            </fieldset>
            <label class="visually-hidden" for="cf-contact" data-contact-label>${f.contact.noscript.label}</label>
            <input class="crow__input" id="cf-contact" name="contact" type="text" required maxlength="200"
              placeholder="${f.contact.noscript.placeholder}" autocomplete="email" aria-describedby="cf-contact-error">
            <p class="field__error crow__error" id="cf-contact-error"></p>
          </div>
          ${row('subject', f.subject, { maxlength: 150, required: false })}
        </div>

        <div class="composer__body field" data-field="message">
          <label class="visually-hidden" for="cf-message">${f.message.label}</label>
          <textarea class="composer__text" id="cf-message" name="message" rows="5" required
            minlength="${f.message.minLength}" maxlength="${f.message.maxLength}"
            placeholder="${f.message.placeholder}" aria-describedby="cf-message-error"></textarea>
          <div class="composer__meta"><span class="composer__count" data-counter aria-hidden="true"></span></div>
          <p class="field__error composer__error" id="cf-message-error"></p>
        </div>

        <div class="field field--trap" aria-hidden="true">
          <label for="cf-website">${site.ui.trapLabel}</label>
          <input id="cf-website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>

        <section class="nohello" data-check aria-labelledby="nh-title" hidden>
          <div class="nohello__head">
            <h3 class="nohello__title" id="nh-title">${c.check.title}</h3>
            <span class="nohello__meter" role="img" data-meter aria-label="${c.check.meter.replace('{n}', '0')}">
              ${CHECKS.map(() => html`<i></i>`)}
            </span>
          </div>
          <ul class="nohello__list">
            ${CHECKS.map((k) => html`<li class="nohello__item" data-check-item="${k}" data-ok="false">
              <button class="nohello__go" type="button" tabindex="-1" data-focus="${FIELD_OF[k]}">
                <span class="nohello__mark" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                <span class="nohello__text"><span class="nohello__label">${c.check.items[k].label}</span><span class="nohello__tip" data-tip></span></span>
              </button>
            </li>`)}
          </ul>
          <p class="nohello__status" data-check-status>${c.check.status.empty}</p>
          <p class="nohello__why">${text(c.check.why)}</p>
          <p class="visually-hidden" aria-live="polite" data-check-live></p>
        </section>

        <div class="composer__footer">
          <button class="button button--primary composer__send" type="submit" data-magnetic><span class="spin" aria-hidden="true"></span><span data-send-label>${c.buttons.submit}</span>${arrow}</button>
          <div class="composer__after">
            <p class="composer__next" data-next aria-live="polite">${c.next ? c.next.checking : ''}</p>
            <p class="composer__privacy">${c.privacy}</p>
          </div>
        </div>

        <div class="composer__routes" data-routes hidden tabindex="-1" role="status">
          <p class="composer__routes-title" data-routes-title></p>
          <p class="composer__routes-body">${c.routes.body}</p>
          <div class="composer__routes-actions">
            <a class="button button--primary" data-route="mailto" href="mailto:${p.email}">${icon('mail')}${c.routes.mailto}</a>
            <button class="button button--glass" type="button" data-route="copy"><span data-copy-label>${c.routes.copy}</span></button>
            ${tg ? html`<a class="button button--glass" data-route="telegram" href="${tg.href}" target="_blank" rel="noopener">${icon('telegram')}${c.routes.telegram}</a>` : ''}
            <button class="button button--glass" type="button" data-route="retry" hidden>${c.routes.retry}</button>
          </div>
          ${tg ? html`<p class="composer__routes-hint">${c.routes.telegramHint.replace('{handle}', tg.handle)}</p>` : ''}
          <p class="composer__routes-live visually-hidden" aria-live="polite" data-copy-live></p>
        </div>
      </form>

      <div class="composer__sent" data-sent hidden>
        <svg class="envelope" viewBox="0 0 120 88" width="120" height="88" aria-hidden="true" focusable="false">
          <rect class="envelope__back" x="6" y="18" width="108" height="64" rx="8"/>
          <rect class="envelope__letter" x="18" y="8" width="84" height="56" rx="4"/>
          <path class="envelope__lines" d="M30 22h44M30 32h60M30 42h36"/>
          <path class="envelope__front" d="M6 30 60 62 114 30V74a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z"/>
          <path class="envelope__flap" d="M6 26a8 8 0 0 1 8-8h92a8 8 0 0 1 8 8L60 58Z"/>
          <circle class="envelope__seal" cx="60" cy="58" r="11"/>
          <path class="envelope__tick" d="M54.5 58.5 58.5 62.5 65.5 54.5"/>
        </svg>
        <h3 class="composer__sent-title" tabindex="-1" data-sent-title>${c.sent.title}</h3>
        <p class="composer__sent-body" data-sent-body></p>
        <button class="button button--glass" type="button" data-again>${c.buttons.again}</button>
      </div>
    </div>
  </div>`;
}
