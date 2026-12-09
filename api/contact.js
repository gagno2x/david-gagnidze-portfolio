// Vercel Serverless Function: GET/POST /api/contact
// Delivers contact-form messages to Davit through whichever providers are configured
// (both, if both are set). Secrets live only in environment variables — never in this file.
//
// Email via Resend (https://resend.com), REST API:
//   RESEND_API_KEY      – secret API key from Resend
//   CONTACT_TO_EMAIL    – where messages are delivered (e.g. your inbox)
//   CONTACT_FROM_EMAIL  – verified sender, e.g. "Portfolio <contact@your-domain.com>"
//                         (for testing, Resend allows "Portfolio <onboarding@resend.dev>")
//
// Telegram via a bot (https://core.telegram.org/bots/api#sendmessage):
//   TELEGRAM_BOT_TOKEN  – token from @BotFather
//   TELEGRAM_CHAT_ID    – your chat id with the bot (from @userinfobot or getUpdates)
//
// GET answers { ok, configured } so the page can be honest before anyone types.
// Until at least one provider is set, POST answers 503 "not_configured" and the page offers the
// email app / copy / Telegram instead of pretending the message was sent.

import { noHelloCheck, telegramHandle } from '../src/scripts/nohello.js';

const LIMITS = { name: 100, contact: 200, subject: 150, message: 5000 };
const MIN_FILL_MS = 2500;            // humans take longer than this to fill the form
const WINDOW_MS = 10 * 60 * 1000;    // best-effort rate limit: 5 messages / 10 min / IP
const MAX_PER_WINDOW = 5;
const TG_CHUNK = 3900;               // Telegram allows 4096 characters per message
const recent = new Map();

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 20000) throw new Error('too_large');
  }
  return data ? JSON.parse(data) : {};
}

const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function providers(env = process.env) {
  return {
    email: Boolean(env.RESEND_API_KEY && env.CONTACT_TO_EMAIL && env.CONTACT_FROM_EMAIL),
    telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
  };
}

async function sendEmail(env, m) {
  const replyLine = m.via === 'telegram' ? `Reply via Telegram: @${m.handle} (https://t.me/${m.handle})` : `Reply via email: ${m.contact}`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL,
      to: [env.CONTACT_TO_EMAIL],
      ...(m.via === 'email' ? { reply_to: m.contact } : {}),
      subject: `[Portfolio] ${m.subject}`,
      text: `From: ${m.name}\n${replyLine}\n\n${m.message}`,
      html: `<p><strong>From:</strong> ${escapeHtml(m.name)}<br>${escapeHtml(replyLine)}</p><p>${escapeHtml(m.message).replace(/\n/g, '<br>')}</p>`,
    }),
  });
  if (!r.ok) throw new Error(`resend ${r.status}: ${await r.text().catch(() => '')}`);
}

async function sendTelegram(env, m) {
  // Plain text (no parse_mode), so nothing in the visitor's message needs escaping.
  const reply = m.via === 'telegram' ? `Telegram: @${m.handle} → https://t.me/${m.handle}` : `Email: ${m.contact}`;
  const full = `✉️ Portfolio message\nFrom: ${m.name}\nReply via ${reply}\nAbout: ${m.subject}\n\n${m.message}`;
  const parts = [];
  for (let i = 0; i < full.length; i += TG_CHUNK) parts.push(full.slice(i, i + TG_CHUNK));
  for (const [i, text] of parts.entries()) {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: parts.length > 1 ? `${text}\n\n(${i + 1}/${parts.length})` : text,
        disable_web_page_preview: true,
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.ok === false) throw new Error(`telegram ${r.status}: ${data.description || ''}`);
  }
}

export default async function handler(req, res) {
  const env = process.env;
  const on = providers(env);
  const configured = on.email || on.telegram;

  // GET lets the page check, without sending anything, whether the form is connected.
  if (req.method === 'GET') return json(res, 200, { ok: true, configured });

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return json(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  if (!configured) return json(res, 503, { ok: false, error: 'not_configured' });

  let body;
  try { body = await readBody(req); } catch { return json(res, 400, { ok: false, error: 'bad_request' }); }
  if (!body || typeof body !== 'object') return json(res, 400, { ok: false, error: 'bad_request' });

  // Spam protection: hidden honeypot field + minimum fill time. Bots get a quiet "ok".
  const elapsed = Date.now() - Number(body.startedAt || 0);
  if (body.website || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return json(res, 200, { ok: true });
  }

  const ip = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) return json(res, 429, { ok: false, error: 'rate_limited' });
  recent.set(ip, [...hits, now]);

  const via = body.via === 'telegram' ? 'telegram' : 'email';
  const m = {
    name: clean(body.name, LIMITS.name),
    via,
    // `email` is accepted too, for pages cached from before Reply-via existed.
    contact: clean(body.contact || body.email, LIMITS.contact),
    subject: clean(body.subject, LIMITS.subject),
    message: clean(body.message, LIMITS.message),
  };

  // Same No-Hello rules as the page (src/scripts/nohello.js).
  const check = noHelloCheck(m);
  if (!check.passed) {
    const fields = {};
    if (!check.who) fields.name = check.reasons.who;
    if (!check.reply) fields.contact = check.reasons.reply;
    if (!check.about) fields.subject = check.reasons.about;
    if (!check.ask) fields.message = check.reasons.ask;
    return json(res, 422, { ok: false, error: 'validation', fields });
  }
  if (!m.subject) m.subject = check.topic;
  if (via === 'telegram') m.handle = telegramHandle(m.contact);

  const jobs = [];
  if (on.email) jobs.push(['email', sendEmail(env, m)]);
  if (on.telegram) jobs.push(['telegram', sendTelegram(env, m)]);
  const results = await Promise.allSettled(jobs.map(([, p]) => p));
  const delivered = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') delivered.push(jobs[i][0]);
    else console.error(`Contact: ${jobs[i][0]} failed`, r.reason?.message || r.reason);
  });

  if (!delivered.length) return json(res, 502, { ok: false, error: 'send_failed' });
  return json(res, 200, { ok: true, delivered });
}
