// No-Hello check (https://nohello.info), shared by the browser (src/scripts/contact.js)
// and the server (api/contact.js) so both apply exactly the same rules.
// Pure functions, no DOM. A greeting is welcome; a greeting *on its own* is what we catch.

const flat = (list) => list.map((p) => p.split(' '));

// Greetings in English, Russian and Georgian (Latin and Georgian script).
const GREETINGS = flat([
  'hi', 'hello', 'helo', 'hallo', 'hullo', 'hey', 'heya', 'hiya', 'hey there', 'hi there', 'hello there',
  'yo', 'sup', 'wassup', 'wazzup', 'whassup', 'whats up', 'what s up', 'wsup', 'howdy', 'greetings',
  'good morning', 'good afternoon', 'good evening', 'good day', 'morning', 'evening', 'gm',
  'hola', 'ciao', 'salut', 'bonjour', 'aloha', 'salam', 'salom', 'salaam', 'salam aleikum', 'salam alaikum',
  'привет', 'приветик', 'приветствую', 'здравствуй', 'здравствуйте', 'здрасте', 'здрасьте', 'здорово',
  'хай', 'хэй', 'хей', 'хелло', 'хеллоу', 'салам', 'салют', 'ку', 'куку', 'ку ку', 'йо', 'алло', 'добрый день',
  'добрый вечер', 'доброе утро', 'доброй ночи', 'доброго дня', 'доброго времени суток', 'всем привет',
  'gamarjoba', 'gamarjobat', 'gamarjobaa', 'gaumarjos', 'salami', 'dila mshvidobisa', 'saghamo mshvidobisa',
  'გამარჯობა', 'გამარჯობათ', 'სალამი', 'დილა მშვიდობისა', 'საღამო მშვიდობისა',
]);

// Small talk that, alone, still means "please answer before I say anything".
const SMALL_TALK = flat([
  'how are you', 'how are u', 'how r u', 'how r you', 'how you doing', 'how are you doing', 'how is it going',
  'how s it going', 'hows it going', 'how are things', 'are you there', 'you there', 'u there', 'r u there',
  'anyone there', 'are you free', 'are you busy', 'got a minute', 'do you have a minute', 'have a minute',
  'can i ask', 'can i ask you', 'can i ask a question', 'can i ask you a question', 'can i ask something',
  'can i ask you something', 'may i ask', 'i have a question', 'quick question', 'question',
  'как дела', 'как ты', 'как вы', 'как сам', 'как жизнь', 'ты тут', 'ты здесь', 'вы тут', 'вы здесь',
  'ты на связи', 'вы на связи', 'есть минутка', 'есть минута', 'есть секунда', 'можно вопрос', 'можно спросить',
  'есть вопрос', 'у меня вопрос', 'вопрос', 'можно тебя спросить', 'можно вас спросить', 'ты занят', 'вы заняты',
  'rogor xar', 'rogor khar', 'rogora xar', 'rogor xart', 'ra xdeba', 'ra khdeba', 'ra ambavia', 'xar', 'aq xar',
  'როგორ ხარ', 'რა ხდება', 'აქ ხარ',
]);

// Names, fillers and politeness that don't add a request.
const FILLER = flat([
  'davit', 'david', 'dato', 'gagnidze', 'давит', 'давид', 'дэвид', 'дато', 'დავით', 'დათო',
  'there', 'all', 'everyone', 'everybody', 'guys', 'bro', 'brother', 'man', 'dude', 'mate', 'friend', 'sir',
  'again', 'so', 'ok', 'okay', 'well', 'um', 'uh', 'umm', 'hmm', 'mm', 'eh', 'oh', 'ah', 'please', 'pls', 'plz',
  'and', 'i', 'just', 'wanted', 'to', 'say', 'a', 'the', 'you', 'u', 'dear', 'mr',
  'бро', 'брат', 'братан', 'друг', 'всем', 'ещё', 'еще', 'раз', 'ну', 'ой', 'эй', 'ок', 'окей', 'ладно',
  'и', 'а', 'я', 'просто', 'хотел', 'хотела', 'сказать', 'тебе', 'вам', 'пожалуйста', 'уважаемый', 'дорогой',
  'da', 'ki', 'kargi', 'ძმაო', 'და',
]);

// Elongated greetings: "hiiii", "heyyy", "приииивет", "хаааай".
const STRETCHED = [/^h+i+$/, /^he+y+a*$/, /^he+l+o+u*$/, /^y+o+$/, /^при+ве+т+и?к?$/, /^ха+й+$/, /^хе+й+$/, /^ку+$/];

const PHRASES = [...GREETINGS, ...SMALL_TALK, ...FILLER].sort((a, b) => b.length - a.length);

/** Lower-case words of a text: letters and digits only (emoji, punctuation, symbols dropped). */
export function words(textValue) {
  return String(textValue || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** Words left after removing greetings, small talk and filler. */
export function contentWords(textValue) {
  const w = words(textValue);
  const left = [];
  for (let i = 0; i < w.length;) {
    const hit = PHRASES.find((p) => p.every((part, k) => w[i + k] === part));
    if (hit) { i += hit.length; continue; }
    if (STRETCHED.some((re) => re.test(w[i]))) { i += 1; continue; }
    left.push(w[i]);
    i += 1;
  }
  return left;
}

/** True when the text is only a greeting / "are you there?" (or only emoji and punctuation). */
export function isOnlyGreeting(textValue) {
  const s = String(textValue || '').trim();
  if (!s) return false;
  return contentWords(s).join('').length < 3;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Telegram usernames: 5–32 characters, Latin letters, digits and _, starting with a letter.
export const TELEGRAM_RE = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;

/** "@name", "name", "t.me/name", "https://t.me/name" → "name" (or '' if not a handle). */
export function telegramHandle(value) {
  const v = String(value || '').trim().replace(/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me)\//i, '').replace(/^@/, '').replace(/\/$/, '');
  return TELEGRAM_RE.test(v) ? v : '';
}

export const MIN_MESSAGE = 15; // a real one-line question fits ("Can we work together?")
export const MAX_MESSAGE = 5000;
const MIN_TOPIC_FROM_MESSAGE = 1; // any real question already says what it is about

/** First line of the real content, used as the subject when the "About" field is empty. */
export function topicFromMessage(message) {
  const line = String(message || '').split(/\n|(?<=[.!?])\s/).map((l) => l.trim()).find((l) => !isOnlyGreeting(l) && l.length > 0) || '';
  return line.length > 70 ? `${line.slice(0, 67).trimEnd()}…` : line;
}

/**
 * The four checks. Input: { name, via: 'email'|'telegram', contact, subject, message }.
 * Returns { who, about, ask, reply, passed, count, reasons } where each check is true/false and
 * reasons explains failures in machine terms (the page turns them into kind words).
 */
export function noHelloCheck({ name = '', via = 'email', contact = '', subject = '', message = '' } = {}) {
  name = String(name).trim(); contact = String(contact).trim(); subject = String(subject).trim(); message = String(message).trim();
  const reasons = {};

  const who = name.length >= 2 && !isOnlyGreeting(name);
  if (!who) reasons.who = name ? 'too_short' : 'missing';

  const greetingOnly = isOnlyGreeting(message);
  const ask = !greetingOnly && message.length >= MIN_MESSAGE && message.length <= MAX_MESSAGE;
  if (!ask) reasons.ask = !message ? 'missing' : greetingOnly ? 'greeting_only' : message.length > MAX_MESSAGE ? 'too_long' : 'too_short';

  const subjectOk = subject.length >= 3 && !isOnlyGreeting(subject);
  const topic = !subject && ask && contentWords(message).join(' ').length >= MIN_TOPIC_FROM_MESSAGE ? topicFromMessage(message) : '';
  // "About" guides, it never gatekeeps: once the message itself is a real question, its first
  // line is the topic. Only an empty or greeting-only letter leaves this unticked.
  const about = subjectOk || Boolean(topic);
  if (!about) reasons.about = subject ? (isOnlyGreeting(subject) ? 'greeting_only' : 'too_short') : 'missing';

  let reply;
  if (via === 'telegram') {
    reply = Boolean(telegramHandle(contact));
    if (!reply) reasons.reply = contact ? (EMAIL_RE.test(contact) ? 'looks_like_email' : 'invalid_telegram') : 'missing';
  } else {
    reply = EMAIL_RE.test(contact);
    if (!reply) reasons.reply = contact ? (telegramHandle(contact) && !contact.includes('.') ? 'looks_like_telegram' : 'invalid_email') : 'missing';
  }

  const checks = { who, about, ask, reply };
  const count = Object.values(checks).filter(Boolean).length;
  return { ...checks, count, passed: count === 4, greetingOnly, topic, reasons };
}
