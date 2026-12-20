// ═══════════════════════════════════════════════════════════════════════
// Məscid könüllüləri lövhəsi — /volunteers
//
// • Ehtiyacı yalnız (a) rolu mosque_rep olan hesab — ÖZ məscidi üçün (mosque_id HƏMİŞƏ req.user.mosque_id,
//   sorğudan götürülmür), (b) saytın admini (rol admin / superadmin) — istənilən məscid üçün (mosqueId gövdədə)
//   yerləşdirir: başlıq, tarix + saat, lazım olan yer sayı (1–50), təsvir.
// • Girişli istifadəçi yazılır / yazılışı ləğv edir. Nümayəndə yalnız ÖZ məscidinin ehtiyaclarında yazılanların
//   adını və (könüllü SEÇİBSƏ — "e-poçtumu göstər" + razılıq) e-poçtunu görür. İctimai görünüş YALNIZ
//   "M yerdən N-i dolub" — ad yoxdur, reytinq / lövhə yoxdur.
// • Avtomatik arxiv: tarixi keçmiş ehtiyac siyahıdan çıxır və yazılış qəbul olunmur; 30 gün sonra silinir.
// • Admin paneli (editor+): bütün ehtiyacların siyahısı (yazılanların adı YOX, yalnız say) + silmək.
//
// Cədvəllər MİQRASİYASIZ (CREATE TABLE IF NOT EXISTS); users(id) ON DELETE CASCADE.
//
// Endpoint-lər:
//   GET    /api/volunteers?mosque=            (girişsiz; girişli olanda "signedUp" işarəsi) → { items, mosques }
//   GET    /api/volunteers/mine               (girişli) → { items } — mənim yazılışlarım
//   GET    /api/volunteers/manage             (mosque_rep / admin) → { items (yazılanlarla), mosqueId, canPickMosque, limits }
//   POST   /api/volunteers                    (mosque_rep / admin) → 201 { item }
//   DELETE /api/volunteers/:id                (mosque_rep — öz məscidi / admin) → { ok }
//   POST   /api/volunteers/:id/signup         (girişli + TƏSDİQLİ e-poçt; yoxsa 403 { code:'verify_email' })
//                                             { name?, shareEmail?, consent? } → { item }
//   DELETE /api/volunteers/:id/signup         (girişli; təsdiq tələb olunmur — öz yazılışını həmişə silə bilər) → { item }
//   GET    /api/admin/volunteers              (panel, editor+) → { items }
//   DELETE /api/admin/volunteers/:id          (panel, editor+) → { ok }
//   PUT    /api/volunteers/:id/reminder       (girişli, YAZILMIŞ) { email, push, lead, tz, lang, consent? } → { reminder }
//   DELETE /api/volunteers/:id/reminder       (girişli) → { ok }
//   GET/POST /api/volunteers/reminder/unsubscribe?t=  (girişsiz, HMAC keçid — məktubdakı "dayandır")
//
// Növbə xatırlatması (könüllü, RAZILIQLA): yazılmış könüllü növbədən 1 saat / 3 saat / 1 gün əvvəl e-poçt
// (yalnız TƏSDİQLİ ünvana; Resend — server/mailer.js "volunteerShift") və/və ya push (hesaba bağlı abunəliklər —
// personal_push_links) seçir. Saxlanan: kanal seçimi, saat qurşağı, dil, razılıq vaxtı, göndəriş vəziyyəti
// (volunteer_reminders — yazılış silinəndə CASCADE; ehtiyac 30 gün sonra silinəndə də). Saat qurşağı olmadan
// "17:00" heç nə demir — brauzerin saat qurşağı (Intl) göndərilir. Saatsız ehtiyac üçün növbə 09:00 sayılır.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const kit = require('./communityKit')
const { validTz } = require('./personal')

const MOSQUE_RE = /^[A-Za-z0-9_-]{1,64}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u
const MAX_TITLE = 100
const MAX_DESC = 600
const MAX_MOSQUE_NAME = 80
const MAX_VOL_NAME = 40
const MAX_SLOTS = 50
const MAX_DAYS_AHEAD = 90
const MAX_OPEN_PER_MOSQUE = 20
const MAX_PER_DAY = 10
const MAX_SIGNUPS = 10
const KEEP_DAYS = 30
const DAY = 86400000
const ADMIN_ROLES = ['admin', 'superadmin']
const REMIND_LEADS = [60, 180, 1440]      // dəqiqə: 1 saat, 3 saat, 1 gün əvvəl
const REMIND_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const REMIND_MAX_ATTEMPTS = 3
const REMIND_STALE_MS = 15 * 60e3
const DEFAULT_SHIFT_TIME = '09:00'

const REMINDER_SCHEMA = `
CREATE TABLE IF NOT EXISTS volunteer_reminders (
  need_id    INTEGER NOT NULL,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  by_email   INTEGER NOT NULL DEFAULT 0,
  by_push    INTEGER NOT NULL DEFAULT 0,
  lead_min   INTEGER NOT NULL,
  tz         TEXT NOT NULL,
  lang       TEXT NOT NULL,
  due_at     INTEGER NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed','skipped')),
  attempts   INTEGER NOT NULL DEFAULT 0,
  consent_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (need_id, user_id),
  FOREIGN KEY (need_id, user_id) REFERENCES volunteer_signups(need_id, user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS volunteer_reminders_due ON volunteer_reminders(status, due_at);
CREATE INDEX IF NOT EXISTS volunteer_reminders_by_user ON volunteer_reminders(user_id);
`

/** ms anında tz-in UTC-dən fərqi (ms) */
function tzOffset(ms, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second)) - Math.floor(ms / 1000) * 1000
}
/** 'YYYY-MM-DD' + 'HH:MM' (tz-də yerli vaxt) → UTC ms (yay vaxtı keçidində də düzgün) */
function zonedToUtc(dateKey, hhmm, tz) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const [h, mi] = (hhmm || DEFAULT_SHIFT_TIME).split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, h, mi)
  const o1 = tzOffset(guess, tz)
  const t = guess - o1
  const o2 = tzOffset(t, tz)
  return o2 === o1 ? t : guess - o2
}

/** Xatırlatma seçimi → { email, push, lead, tz, lang } | { error } */
function validReminder(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { error: 'bad_request' }
  if (typeof b.email !== 'boolean' || typeof b.push !== 'boolean') return { error: 'bad_request' }
  if (!b.email && !b.push) return { error: 'no_channel' }
  if (!REMIND_LEADS.includes(b.lead)) return { error: 'bad_lead' }
  if (!validTz(b.tz)) return { error: 'bad_tz' }
  const lang = REMIND_LANGS.includes(b.lang) ? b.lang : 'en'
  if (b.consent != null && typeof b.consent !== 'boolean') return { error: 'bad_request' }
  return { email: b.email, push: b.push, lead: b.lead, tz: b.tz, lang }
}

function remindToken(secret, needId, userId, consentAt) {
  const sig = crypto.createHmac('sha256', secret).update(`muslims.cc/vol-remind:${needId}:${userId}:${consentAt}`).digest('base64url').slice(0, 32)
  return `${needId}.${userId}.${sig}`
}

// Push mətni (5 dil) — məktub mailer.js-də
const PUSH_T = {
  az: { title: '⏰ Könüllü növbəniz yaxınlaşır', at: 'Vaxt' },
  en: { title: '⏰ Your volunteer shift is coming up', at: 'Time' },
  ru: { title: '⏰ Скоро ваша волонтёрская смена', at: 'Время' },
  tr: { title: '⏰ Gönüllü göreviniz yaklaşıyor', at: 'Saat' },
  ar: { title: '⏰ اقترب موعد مشاركتك التطوعية', at: 'الموعد' },
}
const langPrefix = (l) => (l === 'az' ? '' : `/${REMIND_LANGS.includes(l) ? l : 'en'}`)
function longDate(key, lang) {
  try { return new Intl.DateTimeFormat(lang === 'az' ? 'az-Latn-AZ' : lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(key + 'T12:00:00Z')) } catch { return key }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS volunteer_needs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  mosque_id   TEXT NOT NULL,
  mosque_name TEXT NOT NULL,
  author_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  need_date   TEXT NOT NULL,
  need_time   TEXT NOT NULL DEFAULT '',
  slots       INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS volunteer_needs_by_date ON volunteer_needs(need_date);
CREATE INDEX IF NOT EXISTS volunteer_needs_by_mosque ON volunteer_needs(mosque_id, need_date);
CREATE INDEX IF NOT EXISTS volunteer_needs_by_author ON volunteer_needs(author_id, created_at);
CREATE TABLE IF NOT EXISTS volunteer_signups (
  need_id     INTEGER NOT NULL REFERENCES volunteer_needs(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  share_email INTEGER NOT NULL DEFAULT 0,
  consent_at  INTEGER,
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (need_id, user_id)
);
CREATE INDEX IF NOT EXISTS volunteer_signups_by_user ON volunteer_signups(user_id, created_at);
`

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10)
const addDays = (key, n) => isoDay(Date.parse(key + 'T12:00:00Z') + n * DAY)
const validDate = (s) => typeof s === 'string' && DATE_RE.test(s) && isoDay(Date.parse(s + 'T12:00:00Z')) === s

/** Ehtiyacın yoxlanması → { title, description, date, time, slots, mosqueName } | { error } */
function validNeed(b, today) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { error: 'bad_request' }
  const title = kit.cleanLine(b.title, MAX_TITLE, { required: true })
  const description = kit.cleanText(b.description, MAX_DESC)
  const mosqueName = kit.cleanLine(b.mosqueName, MAX_MOSQUE_NAME, { required: true })
  if (!title || title.length < 3 || description == null || !mosqueName) return { error: 'bad_request' }
  // Bir gün geriyə dözümlü: brauzerin yerli "bu gün"ü UTC-dən geri ola bilər (Amerika)
  if (!validDate(b.date) || b.date < addDays(today, -1) || b.date > addDays(today, MAX_DAYS_AHEAD)) return { error: 'bad_date' }
  const time = b.time == null || b.time === '' ? '' : (typeof b.time === 'string' && TIME_RE.test(b.time) ? b.time : null)
  if (time == null) return { error: 'bad_time' }
  if (!Number.isInteger(b.slots) || b.slots < 1 || b.slots > MAX_SLOTS) return { error: 'bad_slots' }
  const all = `${title} ${description} ${mosqueName}`
  if (kit.hasLink(all)) return { error: 'links_not_allowed' }
  if (kit.hasPhone(all)) return { error: 'personal_info' }
  return { title, description, date: b.date, time, slots: b.slots, mosqueName }
}

function createVolunteersRouter({
  db, requireUser, requireEditor = null, optionalUser = () => null, now = () => Date.now(),
  mailer = null, pushSend = null, pushSubsOf = () => [], secret = null, publicOrigin = 'https://muslims.cc', log = console,
}) {
  const raw = db.raw || db
  raw.exec(SCHEMA + REMINDER_SCHEMA)
  const secretOf = typeof secret === 'function' ? secret : () => secret
  const tx = db.tx || ((fn) => fn())
  const p = (sql) => raw.prepare(sql)
  const FILLED = '(SELECT COUNT(*) FROM volunteer_signups s JOIN users su ON su.id = s.user_id AND su.disabled = 0 WHERE s.need_id = n.id)'
  const st = {
    // Bloklanmış müəllifin ehtiyacı siyahıda görünmür
    pub: p(`SELECT n.*, ${FILLED} AS filled FROM volunteer_needs n JOIN users u ON u.id = n.author_id AND u.disabled = 0
      WHERE n.need_date >= ? AND (? = '' OR n.mosque_id = ?) ORDER BY n.need_date, n.need_time, n.id LIMIT 200`),
    mosques: p(`SELECT n.mosque_id, n.mosque_name, COUNT(*) AS c FROM volunteer_needs n JOIN users u ON u.id = n.author_id AND u.disabled = 0
      WHERE n.need_date >= ? GROUP BY n.mosque_id ORDER BY n.mosque_name LIMIT 200`),
    get: p(`SELECT n.*, ${FILLED} AS filled FROM volunteer_needs n WHERE n.id = ?`),
    author: p('SELECT disabled FROM users WHERE id = ?'),
    byMosque: p(`SELECT n.*, ${FILLED} AS filled FROM volunteer_needs n WHERE n.mosque_id = ? ORDER BY n.need_date DESC, n.id DESC LIMIT 100`),
    byAuthor: p(`SELECT n.*, ${FILLED} AS filled FROM volunteer_needs n WHERE n.author_id = ? ORDER BY n.need_date DESC, n.id DESC LIMIT 100`),
    all: p(`SELECT n.*, ${FILLED} AS filled FROM volunteer_needs n ORDER BY n.need_date DESC, n.id DESC LIMIT 300`),
    openOf: p('SELECT COUNT(*) AS n FROM volunteer_needs WHERE mosque_id = ? AND need_date >= ?'),
    todayBy: p('SELECT COUNT(*) AS n FROM volunteer_needs WHERE author_id = ? AND created_at > ?'),
    add: p(`INSERT INTO volunteer_needs (mosque_id, mosque_name, author_id, title, description, need_date, need_time, slots, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    del: p('DELETE FROM volunteer_needs WHERE id = ?'),
    signupsOf: p(`SELECT s.name, s.share_email, s.created_at, u.email FROM volunteer_signups s JOIN users u ON u.id = s.user_id AND u.disabled = 0
      WHERE s.need_id = ? ORDER BY s.created_at`),
    mySignup: p('SELECT 1 FROM volunteer_signups WHERE need_id = ? AND user_id = ?'),
    mySignupIds: p('SELECT need_id FROM volunteer_signups WHERE user_id = ?'),
    myActive: p(`SELECT COUNT(*) AS n FROM volunteer_signups s JOIN volunteer_needs n ON n.id = s.need_id WHERE s.user_id = ? AND n.need_date >= ?`),
    signup: p('INSERT OR IGNORE INTO volunteer_signups (need_id, user_id, name, share_email, consent_at, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
    cancel: p('DELETE FROM volunteer_signups WHERE need_id = ? AND user_id = ?'),
    mine: p(`SELECT n.*, ${FILLED} AS filled, s.name AS my_name, s.share_email AS my_share, s.created_at AS signed_at FROM volunteer_signups s
      JOIN volunteer_needs n ON n.id = s.need_id WHERE s.user_id = ? ORDER BY n.need_date DESC LIMIT 100`),
    purge: p('DELETE FROM volunteer_needs WHERE need_date < ?'),
    needsBy: p('SELECT id, mosque_id, mosque_name, title, need_date, created_at FROM volunteer_needs WHERE author_id = ? ORDER BY created_at DESC'),
    // ── Növbə xatırlatmaları ──
    rem: p('SELECT * FROM volunteer_reminders WHERE need_id = ? AND user_id = ?'),
    remOfUser: p('SELECT * FROM volunteer_reminders WHERE user_id = ?'),
    remUpsert: p(`INSERT INTO volunteer_reminders (need_id, user_id, by_email, by_push, lead_min, tz, lang, due_at, status, attempts, consent_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?, ?)
      ON CONFLICT(need_id, user_id) DO UPDATE SET by_email = excluded.by_email, by_push = excluded.by_push, lead_min = excluded.lead_min,
      tz = excluded.tz, lang = excluded.lang, due_at = excluded.due_at, status = 'pending', attempts = 0, consent_at = excluded.consent_at, updated_at = excluded.updated_at`),
    remDel: p('DELETE FROM volunteer_reminders WHERE need_id = ? AND user_id = ?'),
    remDue: p(`SELECT r.*, n.title, n.mosque_name, n.need_date, n.need_time, u.email, u.email_verified, u.disabled
      FROM volunteer_reminders r JOIN volunteer_needs n ON n.id = r.need_id JOIN users u ON u.id = r.user_id
      WHERE r.status = 'pending' AND r.due_at <= ? ORDER BY r.due_at LIMIT 200`),
    remClaim: p("UPDATE volunteer_reminders SET status = 'sending', updated_at = ? WHERE need_id = ? AND user_id = ? AND status = 'pending'"),
    remMark: p('UPDATE volunteer_reminders SET status = ?, attempts = ?, due_at = ?, updated_at = ? WHERE need_id = ? AND user_id = ?'),
    remStale: p("UPDATE volunteer_reminders SET status = 'sent' WHERE status = 'sending' AND updated_at <= ?"),
  }

  const router = express.Router()
  const json = express.json({ limit: '4kb' })
  const auth = requireUser()
  const manager = requireUser('mosque_rep')
  const err = (res, status, code, error = 'Request failed') => res.status(status).json({ error, code })
  const idOf = (req) => (/^\d{1,12}$/.test(req.params.id || '') ? Number(req.params.id) : 0)
  const today = () => isoDay(now())

  // İctimai: yalnız say ("M yerdən N-i dolub"), heç bir ad yoxdur
  const pubOut = (n, t = today()) => ({
    id: n.id, mosqueId: n.mosque_id, mosqueName: n.mosque_name, title: n.title, description: n.description,
    date: n.need_date, time: n.need_time, slots: n.slots, filled: Math.min(n.filled, n.slots), archived: n.need_date < t,
  })

  /** Kim idarə edir: nümayəndə → yalnız öz məscidi; admin → hamısı; editor və s. → 403 */
  const managerOf = (req, res) => {
    const u = req.user
    if (ADMIN_ROLES.includes(u.role)) return { admin: true, mosqueId: null }
    if (u.role === 'mosque_rep' && u.mosque_id && MOSQUE_RE.test(u.mosque_id)) return { admin: false, mosqueId: u.mosque_id }
    err(res, 403, 'no_mosque', 'No mosque is linked to this account')
    return null
  }
  const mayManage = (m, n) => m.admin || n.mosque_id === m.mosqueId

  router.get('/volunteers', (req, res) => {
    const t = today()
    const mosque = typeof req.query.mosque === 'string' && MOSQUE_RE.test(req.query.mosque) ? req.query.mosque : ''
    const user = optionalUser(req)
    const mineIds = user ? new Set(st.mySignupIds.all(user.id).map((r) => r.need_id)) : null
    res.set({ 'Cache-Control': user ? 'private, no-store' : 'public, max-age=30', 'X-Robots-Tag': 'noindex' })
    res.json({
      items: st.pub.all(t, mosque, mosque).map((n) => ({ ...pubOut(n, t), ...(mineIds ? { signedUp: mineIds.has(n.id) } : {}) })),
      mosques: st.mosques.all(t).map((m) => ({ id: m.mosque_id, name: m.mosque_name, open: m.c })),
    })
  })

  const remOut = (r) => (r ? { email: r.by_email === 1, push: r.by_push === 1, lead: r.lead_min, tz: r.tz, dueAt: r.due_at, status: r.status } : null)
  router.get('/volunteers/mine', auth, (req, res) => {
    const t = today()
    const rems = new Map(st.remOfUser.all(req.user.id).map((r) => [r.need_id, r]))
    res.json({
      items: st.mine.all(req.user.id).map((n) => ({ ...pubOut(n, t), myName: n.my_name, shareEmail: n.my_share === 1, signedAt: n.signed_at, reminder: remOut(rems.get(n.id)) })),
      // Xatırlatma formu üçün: kanallar həqiqətən işləyirmi (e-poçt təsdiqli, bu hesaba bağlı push abunəliyi var)
      reminders: { leads: REMIND_LEADS, emailVerified: req.user.email_verified === 1, pushLinked: pushSubsOf(req.user.id).length > 0, mail: Boolean(mailer), push: Boolean(pushSend) },
    })
  })

  // ── Növbə xatırlatması (könüllü, razılıqla) ──
  // Məktubdakı "dayandır" keçidi — :id marşrutlarından ƏVVƏL (yoxsa 'reminder' id kimi tutulur)
  const remPage = (text, form = '') => '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex"><title>Muslims.cc</title></head>' +
    '<body style="margin:0;padding:24px;background:#f6f7f5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d2a24">' +
    '<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">' +
    `<p style="font-size:18px;font-weight:600;margin:0 0 16px">Muslims.cc</p><p style="font-size:15px;line-height:1.6">${text}</p>${form}</div></body></html>`
  const sendRemPage = (res, status, html) => res.status(status).set({
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
  }).send(html)
  const verifyRemToken = (tok) => {
    const m = /^(\d{1,12})\.(\d{1,12})\.([A-Za-z0-9_-]{32})$/.exec(String(tok || ''))
    const key = secretOf()
    if (!m || !key) return null
    const r = st.rem.get(Number(m[1]), Number(m[2]))
    if (!r) return null
    const want = Buffer.from(remindToken(key, r.need_id, r.user_id, r.consent_at).split('.')[2])
    const got = Buffer.from(m[3])
    return got.length === want.length && crypto.timingSafeEqual(got, want) ? r : null
  }
  router.get('/volunteers/reminder/unsubscribe', (req, res) => {
    const tok = String(req.query.t || '')
    if (!verifyRemToken(tok)) return sendRemPage(res, 400, remPage('This link is invalid or the reminder was already stopped.'))
    const esc = tok.replace(/[^A-Za-z0-9._-]/g, '')
    sendRemPage(res, 200, remPage('Stop the volunteer shift reminder?',
      `<form method="post" action="/api/volunteers/reminder/unsubscribe"><input type="hidden" name="t" value="${esc}">` +
      '<button type="submit" style="background:#0f6b4f;color:#fff;border:0;padding:12px 20px;border-radius:8px;font-weight:600;font-size:15px;cursor:pointer">Stop reminder</button></form>'))
  })
  const form = express.urlencoded({ extended: false, limit: '2kb' })
  router.post('/volunteers/reminder/unsubscribe', form, json, (req, res) => {
    const r = verifyRemToken((req.body && req.body.t) || req.query.t || '')
    if (!r) return sendRemPage(res, 400, remPage('This link is invalid or the reminder was already stopped.'))
    st.remDel.run(r.need_id, r.user_id)
    if (req.body && req.body['List-Unsubscribe'] === 'One-Click') return res.json({ ok: true })
    sendRemPage(res, 200, remPage('Done. The reminder for this shift is stopped. Your sign-up stays as it is.'))
  })

  router.put('/volunteers/:id/reminder', auth, json, (req, res) => {
    const id = idOf(req)
    const uid = req.user.id
    const n = id ? st.get.get(id) : null
    if (!n || !st.mySignup.get(id, uid)) return err(res, 404, 'not_found', 'Not found')
    const tday = today()
    if (n.need_date < tday) return err(res, 409, 'archived', 'Archived')
    const v = validReminder(req.body)
    if (v.error) return err(res, 400, v.error, 'Not accepted')
    const cur = st.rem.get(id, uid)
    // Razılıq: məlumat (kanal, saat qurşağı) serverdə ŞİFRƏSİZ saxlanır — ilk dəfə açıq razılıq
    if (!cur && req.body.consent !== true) return err(res, 400, 'consent_required', 'Consent required')
    if (v.email && (!mailer || req.user.email_verified !== 1)) return err(res, 400, 'verify_email', 'Verified email required')
    if (v.push && (!pushSend || pushSubsOf(uid).length === 0)) return err(res, 400, 'no_push', 'No notifications linked to this account')
    const t = now()
    const start = zonedToUtc(n.need_date, n.need_time, v.tz)
    if (start <= t) return err(res, 409, 'too_late', 'The shift has started')
    // Növbəyə "lead"-dən az qalıbsa — dərhal (növbəti dövrdə) göndərilir
    const due = Math.max(t, start - v.lead * 60e3)
    st.remUpsert.run(id, uid, v.email ? 1 : 0, v.push ? 1 : 0, v.lead, v.tz, v.lang, due, req.body.consent === true || !cur ? t : cur.consent_at, t, t)
    res.json({ reminder: remOut(st.rem.get(id, uid)) })
  })

  router.delete('/volunteers/:id/reminder', auth, (req, res) => {
    const id = idOf(req)
    if (!id || !st.remDel.run(id, req.user.id).changes) return err(res, 404, 'not_found', 'Not found')
    res.json({ ok: true })
  })

  router.get('/volunteers/manage', manager, (req, res) => {
    const m = managerOf(req, res); if (!m) return
    const t = today()
    const rows = m.admin ? st.byAuthor.all(req.user.id) : st.byMosque.all(m.mosqueId)
    res.json({
      mosqueId: m.mosqueId, canPickMosque: m.admin, today: t,
      items: rows.map((n) => ({
        ...pubOut(n, t), createdAt: n.created_at,
        // Ad həmişə; e-poçt YALNIZ könüllü seçibsə
        signups: st.signupsOf.all(n.id).map((s) => ({ name: s.name, email: s.share_email === 1 ? s.email : null, at: s.created_at })),
      })),
      limits: { title: MAX_TITLE, description: MAX_DESC, mosqueName: MAX_MOSQUE_NAME, slots: MAX_SLOTS, daysAhead: MAX_DAYS_AHEAD, open: MAX_OPEN_PER_MOSQUE },
    })
  })

  router.post('/volunteers', manager, json, (req, res) => {
    const m = managerOf(req, res); if (!m) return
    const b = req.body || {}
    let mosqueId = m.mosqueId
    if (m.admin) {
      if (typeof b.mosqueId !== 'string' || !MOSQUE_RE.test(b.mosqueId)) return err(res, 400, 'bad_mosque', 'Invalid mosque')
      mosqueId = b.mosqueId
    }
    const t = now()
    const v = validNeed(b, today())
    if (v.error) return err(res, 400, v.error, 'Not accepted')
    if (st.todayBy.get(req.user.id, t - DAY).n >= MAX_PER_DAY) return err(res, 429, 'daily_limit', 'Daily limit reached')
    if (st.openOf.get(mosqueId, today()).n >= MAX_OPEN_PER_MOSQUE) return err(res, 409, 'too_many', 'Too many open needs')
    const id = Number(st.add.run(mosqueId, v.mosqueName, req.user.id, v.title, v.description, v.date, v.time, v.slots, t).lastInsertRowid)
    res.status(201).json({ item: { ...pubOut(st.get.get(id)), signups: [] } })
  })

  router.delete('/volunteers/:id', manager, (req, res) => {
    const m = managerOf(req, res); if (!m) return
    const id = idOf(req)
    const n = id ? st.get.get(id) : null
    // Başqa məscidin ehtiyacı — 404 (mövcudluğu açılmır)
    if (!n || !mayManage(m, n)) return err(res, 404, 'not_found', 'Not found')
    st.del.run(id)
    res.json({ ok: true })
  })

  // Yazılış adı və (razılıqla) e-poçt nümayəndəyə görünür — təsdiqsiz (saxta / başqasının) e-poçtla
  // yerləri doldurmaq olmasın (janaza / prayer-rooms ilə eyni qayda: communityKit.requireVerified)
  router.post('/volunteers/:id/signup', auth, kit.requireVerified, json, (req, res) => {
    const id = idOf(req)
    const t = today()
    const b = req.body || {}
    const r = tx(() => {
      const n = id ? st.get.get(id) : null
      const a = n ? st.author.get(n.author_id) : null
      if (!n || !a || a.disabled) return { status: 404, code: 'not_found' }
      if (n.need_date < t) return { status: 409, code: 'archived' }
      if (st.mySignup.get(id, req.user.id)) return { ok: true, n }
      let name = kit.cleanLine(b.name, MAX_VOL_NAME)
      if (name == null) return { status: 400, code: 'bad_name' }
      if (!name) name = kit.cleanLine(req.user.display_name, MAX_VOL_NAME) || ''
      if (!name || !NAME_RE.test(name)) return { status: 400, code: 'bad_name' }
      if (b.shareEmail != null && typeof b.shareEmail !== 'boolean') return { status: 400, code: 'bad_request' }
      const share = b.shareEmail === true
      // E-poçtu nümayəndəyə göstərmək — açıq razılıq
      if (share && b.consent !== true) return { status: 400, code: 'consent_required' }
      if (n.filled >= n.slots) return { status: 409, code: 'full' }
      if (st.myActive.get(req.user.id, t).n >= MAX_SIGNUPS) return { status: 429, code: 'too_many' }
      st.signup.run(id, req.user.id, name, share ? 1 : 0, share ? now() : null, now())
      return { ok: true }
    })
    if (!r.ok) return err(res, r.status, r.code, 'Not accepted')
    res.json({ item: { ...pubOut(st.get.get(id), t), signedUp: true } })
  })

  router.delete('/volunteers/:id/signup', auth, (req, res) => {
    const id = idOf(req)
    const n = id ? st.get.get(id) : null
    if (!n || !st.cancel.run(id, req.user.id).changes) return err(res, 404, 'not_found', 'Not found')
    res.json({ item: { ...pubOut(st.get.get(id)), signedUp: false } })
  })

  // ── Admin paneli (editor+): siyahı (adlar YOX, yalnız say) + silmək ──
  if (requireEditor) {
    router.get('/admin/volunteers', ...requireEditor, (req, res) => {
      const t = today()
      res.json({ items: st.all.all().map((n) => ({ ...pubOut(n, t), createdAt: n.created_at })) })
    })
    router.delete('/admin/volunteers/:id', ...requireEditor, (req, res) => {
      const id = idOf(req)
      if (!id || !st.del.run(id).changes) return err(res, 404, 'not_found', 'Not found')
      res.json({ ok: true })
    })
  }

  // eslint-disable-next-line no-unused-vars
  router.use(['/volunteers', '/admin/volunteers'], (e, req, res, next) => {
    const status = e && (e.status || e.statusCode)
    if (status === 413) return err(res, 413, 'too_large', 'Payload too large')
    if (status === 400) return err(res, 400, 'bad_request', 'Invalid JSON')
    console.error('volunteers error:', e && e.message)
    err(res, 500, 'server_error', 'Server error')
  })

  // ── Xatırlatma planlayıcısı (server.js: dəqiqədə bir). Logda e-poçt / ad YOXDUR. ──
  let busy = false
  async function sendReminder(r, t) {
    if (!st.remClaim.run(t, r.need_id, r.user_id).changes) return null
    const start = zonedToUtc(r.need_date, r.need_time, r.tz)
    // Növbə artıq başlayıb (server dayanmışdı) və ya hesab bloklanıb — göndərilmir
    if (start <= t || r.disabled) { st.remMark.run('skipped', r.attempts, r.due_at, t, r.need_id, r.user_id); return 'skipped' }
    const lang = REMIND_LANGS.includes(r.lang) ? r.lang : 'en'
    const date = longDate(r.need_date, lang)
    const time = r.need_time || ''
    const url = `${publicOrigin}${langPrefix(lang)}/volunteers`
    let ok = false
    if (r.by_email === 1 && mailer && r.email && r.email_verified === 1) {
      try {
        const key = secretOf()
        const m = await mailer.sendTemplate('volunteerShift', lang, r.email, {
          name: r.title, place: r.mosque_name, date, time, url,
          ...(key ? { unsubUrl: `${publicOrigin}/api/volunteers/reminder/unsubscribe?t=${remindToken(key, r.need_id, r.user_id, r.consent_at)}` } : {}),
        })
        ok = Boolean(m && m.ok) || ok
      } catch (e) { log.error('volunteer reminder mail:', e && e.name) }
    }
    if (r.by_push === 1 && pushSend) {
      const subs = pushSubsOf(r.user_id)
      if (subs.length) {
        const T = PUSH_T[lang]
        const tag = `volunteer-${r.need_id}`
        try {
          const out = await pushSend(subs, {
            notification: { title: T.title, body: `${r.title} · ${r.mosque_name} · ${date}${time ? ` ${time}` : ''}`.slice(0, 300) },
            data: { url, tag },
            webpush: { headers: { TTL: String(6 * 3600) }, notification: { tag }, link: url },
          }, 'volunteer reminder')
          ok = Boolean(out && out.successCount > 0) || ok
        } catch (e) { log.error('volunteer reminder push:', e && e.message) }
      }
    }
    if (ok) { st.remMark.run('sent', r.attempts, r.due_at, t, r.need_id, r.user_id); return 'sent' }
    const attempts = r.attempts + 1
    if (attempts >= REMIND_MAX_ATTEMPTS) { st.remMark.run('failed', attempts, r.due_at, t, r.need_id, r.user_id); return 'failed' }
    st.remMark.run('pending', attempts, t + 5 * 60e3 * attempts, t, r.need_id, r.user_id)
    return 'retry'
  }
  router.tick = async (t = now()) => {
    if (busy) return false
    busy = true
    try {
      st.remStale.run(t - REMIND_STALE_MS)
      for (const r of st.remDue.all(t)) {
        try { await sendReminder(r, t) } catch (e) { log.error('volunteer reminder tick:', e && e.message) }
      }
      return true
    } finally { busy = false }
  }

  /** Tarixi 30 gündən çox keçmiş ehtiyaclar (yazılışlar CASCADE ilə) */
  router.purge = () => st.purge.run(addDays(today(), -KEEP_DAYS)).changes
  router.exportUser = (uid) => ({
    signups: st.mine.all(uid).map((n) => ({ needId: n.id, mosqueName: n.mosque_name, title: n.title, date: n.need_date, name: n.my_name, shareEmail: n.my_share === 1, at: n.signed_at })),
    reminders: st.remOfUser.all(uid).map((r) => ({ needId: r.need_id, ...remOut(r), lang: r.lang, consentAt: r.consent_at })),
    needsPosted: st.needsBy.all(uid).map((n) => ({ id: n.id, mosqueId: n.mosque_id, mosqueName: n.mosque_name, title: n.title, date: n.need_date, createdAt: n.created_at })),
  })
  router.summaryUser = (uid) => ({ signups: st.mine.all(uid).length, needsPosted: st.needsBy.all(uid).length, reminders: st.remOfUser.all(uid).length })
  return router
}

module.exports = { createVolunteersRouter, validNeed, validReminder, zonedToUtc, remindToken, REMIND_LEADS, MAX_SLOTS, MAX_SIGNUPS, MAX_OPEN_PER_MOSQUE, KEEP_DAYS }
