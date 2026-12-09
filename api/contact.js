// Vercel Serverless Function: POST /api/contact
// Sends contact-form messages by email through Resend (https://resend.com) using its REST API.
//
// Required environment variables (set them in Vercel → Project → Settings → Environment Variables,
// never in this file or in client code):
//   RESEND_API_KEY      – secret API key from Resend
//   CONTACT_TO_EMAIL    – where messages are delivered (e.g. your inbox)
//   CONTACT_FROM_EMAIL  – verified sender, e.g. "Portfolio <contact@your-domain.com>"
//                         (for testing, Resend allows "onboarding@resend.dev")
//
// Until RESEND_API_KEY is set, the endpoint answers 503 "not_configured" and the
// site shows the email fallback instead of pretending the message was sent.

const LIMITS = { name: 100, email: 200, subject: 150, message: 5000 };
const MIN_FILL_MS = 2500;            // humans take longer than this to fill the form
const WINDOW_MS = 10 * 60 * 1000;    // best-effort rate limit: 5 messages / 10 min / IP
const recent = new Map();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

export default async function handler(req, res) {
  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = process.env;
  const configured = Boolean(RESEND_API_KEY && CONTACT_TO_EMAIL && CONTACT_FROM_EMAIL);

  // GET lets the page check, without sending anything, whether the form is connected.
  if (req.method === 'GET') return json(res, 200, { ok: true, configured });

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return json(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  if (!configured) {
    return json(res, 503, { ok: false, error: 'not_configured' });
  }

  let body;
  try { body = await readBody(req); } catch { return json(res, 400, { ok: false, error: 'bad_request' }); }

  // Spam protection: hidden honeypot field + minimum fill time. Bots get a quiet "ok".
  const elapsed = Date.now() - Number(body.startedAt || 0);
  if (body.website || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return json(res, 200, { ok: true });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= 5) return json(res, 429, { ok: false, error: 'rate_limited' });
  recent.set(ip, [...hits, now]);

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const subject = clean(body.subject, LIMITS.subject);
  const message = clean(body.message, LIMITS.message);

  const fields = {};
  if (!name) fields.name = 'required';
  if (!EMAIL_RE.test(email)) fields.email = 'invalid';
  if (!subject) fields.subject = 'required';
  if (message.length < 20) fields.message = 'too_short';
  if (Object.keys(fields).length) return json(res, 422, { ok: false, error: 'validation', fields });

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to: [CONTACT_TO_EMAIL],
        reply_to: email,
        subject: `[Portfolio] ${subject}`,
        text: `From: ${name} <${email}>\n\n${message}`,
        html: `<p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
      }),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return json(res, 502, { ok: false, error: 'send_failed' });
    }
    return json(res, 200, { ok: true });
  } catch (err) {
    console.error('Contact send failed', err);
    return json(res, 502, { ok: false, error: 'send_failed' });
  }
}
