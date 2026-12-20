// ═══════════════════════════════════════════════════════════════════════
// Müəllimin həftəlik sinif xülasəsi — e-poçt (server/classes.js sinifləri, server/weekly.js nümunəsi ilə)
//
// • KÖNÜLLÜ: müəllim öz sinfi üçün açır (açıq razılıq — seçim serverdə şifrəsiz saxlanır), həftə günü və saat
//   qurşağı seçir. Məktub həmin gün, müəllimin saat qurşağında 09:00-dan sonra, yalnız TƏSDİQLİ e-poçta gedir.
// • Məzmun: son 7 gündə hər şagirdin "etdim" işarələdiyi tapşırıq SAYI + cəmi (X / Y). Fərdi rəqəm YALNIZ
//   müəllimlə paylaşmağa razılıq verən şagird üçün (classes.js teacherView ilə eyni qayda); qalanlarının yalnız adı.
//   Şagirdlər ƏLİFBA sırası ilə — bala / rəqəmə görə SIRALAMA, "ən yaxşı", reytinq YOXDUR (riya).
// • Yalnız sinfin müəllimi görür / dəyişir (başqasının sinfi → 404, mövcudluğu açılmır). Şagird bu məktubu görmür.
// • Şagird yoxdursa göndərilmir ("skipped"). İkiqat göndəriş yoxdur: göndərişdən ƏVVƏL sətir atomik tutulur;
//   15 dəq ilişib qalan "sending" çatdırılmış sayılır. Xəta → 3 cəhd (5/15 dəq), sonra "failed".
// • Abunəlikdən çıxma: imzalı keçid (HMAC, personal.js sirri, ayrıca "class-weekly" sahəsi + razılıq vaxtı —
//   yenidən razılıq köhnə keçidi etibarsız edir), RFC 8058 List-Unsubscribe-Post.
//
// Cədvəllər MİQRASİYASIZ: class_weekly (classes(id) + users(id) ON DELETE CASCADE), class_weekly_sent (CASCADE).
//
// Endpoint-lər:
//   GET    /api/classes/:id/weekly                 (müəllim) → { prefs | null, emailVerified, mail, nextReport }
//   PUT    /api/classes/:id/weekly                 (müəllim) { enabled, weekday, tz, lang, consent? } → { prefs, nextReport }
//   DELETE /api/classes/:id/weekly                 (müəllim) → { ok }
//   GET/POST /api/class-weekly/unsubscribe?t=      (girişsiz)
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const { validTz, localNow, personLabel } = require('./personal')
const { stripLinks } = require('./communityKit')
const { nextReportDate, weekdayOf, SEND_HOUR } = require('./weekly')

const DAY = 86400000
const MAIL_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const MAX_ATTEMPTS = 3
const STALE_MS = 15 * 60 * 1000
const KEEP_SENT_DAYS = 120

const SCHEMA = `
CREATE TABLE IF NOT EXISTS class_weekly (
  class_id   INTEGER PRIMARY KEY REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enabled    INTEGER NOT NULL DEFAULT 0,
  weekday    INTEGER NOT NULL DEFAULT 5 CHECK (weekday BETWEEN 0 AND 6),
  tz         TEXT NOT NULL DEFAULT 'UTC',
  lang       TEXT NOT NULL DEFAULT 'en',
  consent_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS class_weekly_enabled ON class_weekly(enabled);
CREATE INDEX IF NOT EXISTS class_weekly_by_teacher ON class_weekly(teacher_id);
CREATE TABLE IF NOT EXISTS class_weekly_sent (
  class_id    INTEGER NOT NULL REFERENCES class_weekly(class_id) ON DELETE CASCADE,
  week_end    TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('sending','sent','skipped','retry','failed')),
  attempts    INTEGER NOT NULL DEFAULT 0,
  next_try_at INTEGER,
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (class_id, week_end)
);
`

// Məktubdakı sətirlər — bütöv ifadələr (cəm qaydası: say yer tutucuda deyil, ifadə özü)
const LINES = {
  az: { week: (n) => `bu həftə ${n} tapşırıq`, total: (d, all) => `cəmi ${d} / ${all}`, notSharing: 'rəqəmləri paylaşmır', none: 'Sinifdə hələ tapşırıq yoxdur.' },
  en: { week: (n) => (n === 1 ? '1 assignment this week' : `${n} assignments this week`), total: (d, all) => `${d} of ${all} in total`, notSharing: 'not sharing numbers', none: 'The class has no assignments yet.' },
  ru: { week: (n) => `за неделю заданий: ${n}`, total: (d, all) => `всего ${d} из ${all}`, notSharing: 'не делится цифрами', none: 'В классе пока нет заданий.' },
  tr: { week: (n) => `bu hafta ${n} ödev`, total: (d, all) => `toplam ${d} / ${all}`, notSharing: 'rakamlarını paylaşmıyor', none: 'Sınıfta henüz ödev yok.' },
  ar: { week: (n) => `واجبات هذا الأسبوع: ${n}`, total: (d, all) => `المجموع ${d} من ${all}`, notSharing: 'لا يشارك الأرقام', none: 'لا توجد واجبات في الفصل بعد.' },
}

const mailLang = (l) => (MAIL_LANGS.includes(l) ? l : 'en')
const langPrefix = (l) => (l === 'az' ? '' : `/${mailLang(l)}`)
const addDays = (key, n) => new Date(Date.parse(key + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10)
function longDate(key, lang) {
  try { return new Intl.DateTimeFormat(lang === 'az' ? 'az-Latn-AZ' : lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(key + 'T12:00:00Z')) } catch { return key }
}

/**
 * Şagird sətirləri → ƏLİFBA sırası ilə (dilin collator-u; rəqəmə görə sıralama YOXDUR).
 * students: [{ label, sharing, week, done }], total — tapşırıq sayı
 */
function summaryLines(students, total, lang) {
  const L = LINES[mailLang(lang)]
  let coll
  try { coll = new Intl.Collator(lang === 'az' ? 'az' : lang, { sensitivity: 'base', numeric: true }) } catch { coll = new Intl.Collator('en') }
  const list = [...students].sort((a, b) => coll.compare(a.label, b.label) || (a.id || 0) - (b.id || 0))
  const lines = list.map((s) => (s.sharing
    ? `• ${s.label} — ${L.week(s.week)}${total ? ` · ${L.total(s.done, total)}` : ''}`
    : `• ${s.label} — ${L.notSharing}`))
  if (!total) lines.push('', L.none)
  return lines.join('\n')
}

/**
 * Şagirdin məktubdakı adı. Ad Muslims.cc adından gedən məktuba düşür — içindəki keçidlər silinir (fişinq olmasın;
 * poçt proqramları "evil.com"-u özü keçidə çevirir). Keçid silinəndən sonra ad boş qalırsa — gizlədilmiş e-poçt.
 */
function mailLabel(m) {
  const name = stripLinks(String((m && m.display_name) || '')).replace(/\s+/g, ' ').trim().slice(0, 80)
  return name || personLabel({ email: m && m.email }) || '—'
}

function unsubToken(secret, classId, consentAt) {
  const sig = crypto.createHmac('sha256', secret).update(`muslims.cc/class-weekly-unsub:${classId}:${consentAt}`).digest('base64url').slice(0, 32)
  return `${classId}.cw.${sig}`
}

function createClassWeeklyRouter({ db, requireUser, mailer = null, secret, publicOrigin = 'https://muslims.cc', now = () => Date.now(), log = console }) {
  const raw = db.raw || db
  raw.exec(SCHEMA)
  const p = (sql) => raw.prepare(sql)
  const secretOf = typeof secret === 'function' ? secret : () => secret
  const st = {
    cls: p('SELECT * FROM classes WHERE id = ?'),
    prefs: p('SELECT * FROM class_weekly WHERE class_id = ?'),
    upsert: p(`INSERT INTO class_weekly (class_id, teacher_id, enabled, weekday, tz, lang, consent_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(class_id) DO UPDATE SET teacher_id = excluded.teacher_id, enabled = excluded.enabled, weekday = excluded.weekday, tz = excluded.tz,
      lang = excluded.lang, consent_at = excluded.consent_at, updated_at = excluded.updated_at`),
    disable: p('UPDATE class_weekly SET enabled = 0, updated_at = ? WHERE class_id = ?'),
    del: p('DELETE FROM class_weekly WHERE class_id = ?'),
    // Müəllim dəyişməyib (sinif başqasına keçməyib) — JOIN ilə yoxlanır
    enabled: p(`SELECT w.*, c.name, u.email, u.email_verified, u.disabled FROM class_weekly w
      JOIN classes c ON c.id = w.class_id AND c.teacher_id = w.teacher_id JOIN users u ON u.id = w.teacher_id WHERE w.enabled = 1`),
    members: p(`SELECT m.user_id, m.consent_at, u.email, u.display_name FROM class_members m JOIN users u ON u.id = m.user_id
      WHERE m.class_id = ? AND u.disabled = 0`),
    asgCount: p('SELECT COUNT(*) AS n FROM class_assignments WHERE class_id = ?'),
    doneAll: p('SELECT user_id, COUNT(*) AS n FROM class_done WHERE class_id = ? GROUP BY user_id'),
    doneSince: p('SELECT user_id, COUNT(*) AS n FROM class_done WHERE class_id = ? AND done_at >= ? AND done_at < ? GROUP BY user_id'),
    claim: p("INSERT OR IGNORE INTO class_weekly_sent (class_id, week_end, status, attempts, updated_at) VALUES (?, ?, 'sending', 0, ?)"),
    retryClaim: p("UPDATE class_weekly_sent SET status = 'sending', updated_at = ? WHERE class_id = ? AND week_end = ? AND status = 'retry' AND next_try_at <= ?"),
    sentGet: p('SELECT * FROM class_weekly_sent WHERE class_id = ? AND week_end = ?'),
    mark: p('UPDATE class_weekly_sent SET status = ?, attempts = ?, next_try_at = ?, updated_at = ? WHERE class_id = ? AND week_end = ?'),
    stale: p("UPDATE class_weekly_sent SET status = 'sent' WHERE status = 'sending' AND updated_at <= ?"),
    purgeSent: p('DELETE FROM class_weekly_sent WHERE updated_at <= ?'),
    byTeacher: p('SELECT w.*, c.name FROM class_weekly w JOIN classes c ON c.id = w.class_id WHERE w.teacher_id = ?'),
  }

  const router = express.Router()
  const json = express.json({ limit: '2kb' })
  const auth = requireUser()
  const err = (res, status, code, error = 'Request failed') => res.status(status).json({ error, code })
  const prefsOut = (r) => (r ? { enabled: r.enabled === 1, weekday: r.weekday, tz: r.tz, lang: r.lang, consentAt: r.consent_at } : null)

  /** Yalnız sinfin müəllimi; başqası (şagird də) → 404 (mövcudluğu açılmır) */
  const teacherClass = (req, res) => {
    const id = /^\d{1,12}$/.test(req.params.id || '') ? Number(req.params.id) : 0
    const c = id ? st.cls.get(id) : null
    if (!c || c.teacher_id !== req.user.id) { err(res, 404, 'not_found', 'Not found'); return null }
    return c
  }

  /** Həftənin xülasəsi (məktub və önbaxış eyni funksiyadan): weekEnd — hesabat günü, dövr [weekEnd-7, weekEnd) müəllimin tz-ində təxmini (UTC gün sərhədi) */
  function summaryOf(classId, weekEnd) {
    const total = st.asgCount.get(classId).n
    const from = Date.parse(addDays(weekEnd, -7) + 'T00:00:00Z'), to = Date.parse(weekEnd + 'T00:00:00Z')
    const all = new Map(st.doneAll.all(classId).map((r) => [r.user_id, r.n]))
    const week = new Map(st.doneSince.all(classId, from, to).map((r) => [r.user_id, r.n]))
    const students = st.members.all(classId).map((m) => {
      const sharing = m.consent_at != null
      return { id: m.user_id, label: mailLabel(m), sharing, ...(sharing ? { week: week.get(m.user_id) || 0, done: all.get(m.user_id) || 0 } : {}) }
    })
    return { total, students }
  }

  router.get('/classes/:id/weekly', auth, (req, res) => {
    res.set('Cache-Control', 'no-store')
    const c = teacherClass(req, res); if (!c) return
    const pr = st.prefs.get(c.id)
    res.json({
      prefs: prefsOut(pr), emailVerified: req.user.email_verified === 1, mail: Boolean(mailer),
      nextReport: pr && pr.enabled ? nextReportDate(now(), pr.tz, pr.weekday) : null,
    })
  })

  router.put('/classes/:id/weekly', auth, json, (req, res) => {
    res.set('Cache-Control', 'no-store')
    const c = teacherClass(req, res); if (!c) return
    const b = req.body
    if (!b || typeof b !== 'object' || Array.isArray(b)) return err(res, 400, 'bad_request', 'Bad request')
    const cur = st.prefs.get(c.id)
    if (b.consent != null && typeof b.consent !== 'boolean') return err(res, 400, 'bad_request', 'Bad request')
    if (!cur && b.consent !== true) return err(res, 400, 'consent_required', 'Consent required')
    if (typeof b.enabled !== 'boolean' || !Number.isInteger(b.weekday) || b.weekday < 0 || b.weekday > 6) return err(res, 400, 'bad_request', 'Bad request')
    if (b.enabled && req.user.email_verified !== 1) return err(res, 400, 'verify_email', 'Verified email required')
    const tz = b.tz == null ? (cur ? cur.tz : 'UTC') : (validTz(b.tz) ? b.tz : null)
    if (!tz) return err(res, 400, 'bad_tz', 'Invalid time zone')
    const lang = MAIL_LANGS.includes(b.lang) ? b.lang : (cur ? cur.lang : 'en')
    const t = now()
    // Yenidən razılıq və ya söndürülmüşdən yenidən açma → yeni consent_at (köhnə "dayandır" keçidi etibarsız)
    const renew = !cur || b.consent === true || (cur.enabled !== 1 && b.enabled)
    st.upsert.run(c.id, req.user.id, b.enabled ? 1 : 0, b.weekday, tz, lang, renew ? t : cur.consent_at, t)
    const pr = st.prefs.get(c.id)
    res.json({ prefs: prefsOut(pr), nextReport: pr.enabled ? nextReportDate(t, pr.tz, pr.weekday) : null })
  })

  router.delete('/classes/:id/weekly', auth, (req, res) => {
    res.set('Cache-Control', 'no-store')
    const c = teacherClass(req, res); if (!c) return
    st.del.run(c.id)
    res.json({ ok: true })
  })

  // ── Abunəlikdən çıxma (girişsiz; GET — təsdiq səhifəsi, POST — çıxış) ──
  const page = (text, form = '') => '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex"><title>Muslims.cc</title></head>' +
    '<body style="margin:0;padding:24px;background:#f6f7f5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d2a24">' +
    '<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">' +
    `<p style="font-size:18px;font-weight:600;margin:0 0 16px">Muslims.cc</p><p style="font-size:15px;line-height:1.6">${text}</p>${form}</div></body></html>`
  const sendPage = (res, status, html) => res.status(status).set({
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
  }).send(html)
  const verify = (tok) => {
    const m = /^(\d{1,12})\.cw\.([A-Za-z0-9_-]{32})$/.exec(String(tok || ''))
    const key = secretOf()
    if (!m || !key) return null
    const pr = st.prefs.get(Number(m[1]))
    if (!pr) return null
    const want = Buffer.from(unsubToken(key, pr.class_id, pr.consent_at).split('.')[2])
    const got = Buffer.from(m[2])
    return got.length === want.length && crypto.timingSafeEqual(got, want) ? pr : null
  }
  router.get('/class-weekly/unsubscribe', (req, res) => {
    const tok = String(req.query.t || '')
    if (!verify(tok)) return sendPage(res, 400, page('This link is invalid.'))
    const esc = tok.replace(/[^A-Za-z0-9._-]/g, '')
    sendPage(res, 200, page('Stop the weekly class email?',
      `<form method="post" action="/api/class-weekly/unsubscribe"><input type="hidden" name="t" value="${esc}">` +
      '<button type="submit" style="background:#0f6b4f;color:#fff;border:0;padding:12px 20px;border-radius:8px;font-weight:600;font-size:15px;cursor:pointer">Unsubscribe</button></form>'))
  })
  const form = express.urlencoded({ extended: false, limit: '2kb' })
  router.post('/class-weekly/unsubscribe', form, json, (req, res) => {
    const pr = verify((req.body && req.body.t) || req.query.t || '')
    if (!pr) return sendPage(res, 400, page('This link is invalid.'))
    st.disable.run(now(), pr.class_id)
    if (req.body && req.body['List-Unsubscribe'] === 'One-Click') return res.json({ ok: true })
    sendPage(res, 200, page('Done. You will not receive the weekly class email any more. You can turn it on again on the class page.'))
  })

  // eslint-disable-next-line no-unused-vars
  router.use(['/classes/:id/weekly', '/class-weekly'], (e, req, res, next) => {
    const status = e && (e.status || e.statusCode)
    if (status === 413) return err(res, 413, 'too_large', 'Payload too large')
    if (status === 400) return err(res, 400, 'bad_request', 'Invalid JSON')
    log.error('class weekly error:', e && e.message)
    err(res, 500, 'server_error', 'Server error')
  })

  // ── Planlayıcı (server.js: dəqiqədə bir). Logda e-poçt / ad YOXDUR. ──
  let busy = false
  const backoff = (a) => 5 * 60 * 1000 * 3 ** Math.max(0, a - 1)
  async function sendOne(row, weekEnd, t) {
    if (!st.claim.run(row.class_id, weekEnd, t).changes && !st.retryClaim.run(t, row.class_id, weekEnd, t).changes) return null
    const sum = summaryOf(row.class_id, weekEnd)
    if (!sum.students.length) { st.mark.run('skipped', 0, null, t, row.class_id, weekEnd); return 'skipped' }
    const lang = mailLang(row.lang)
    let ok = false
    try {
      const key = secretOf()
      const r = await mailer.sendTemplate('classWeekly', lang, row.email, {
        name: row.name, date: longDate(weekEnd, lang), body: summaryLines(sum.students, sum.total, lang),
        url: `${publicOrigin}${langPrefix(lang)}/together#k=${row.class_id}`,
        ...(key ? { unsubUrl: `${publicOrigin}/api/class-weekly/unsubscribe?t=${unsubToken(key, row.class_id, row.consent_at)}` } : {}),
      })
      if (r && r.skipped && !r.ok) { st.mark.run('skipped', 0, null, t, row.class_id, weekEnd); return 'skipped' }
      ok = Boolean(r && r.ok)
    } catch (e) { log.error('class weekly mail:', e && e.name) }
    if (ok) { st.mark.run('sent', 0, null, t, row.class_id, weekEnd); return 'sent' }
    const cur = st.sentGet.get(row.class_id, weekEnd)
    const attempts = (cur ? cur.attempts : 0) + 1
    st.mark.run(attempts >= MAX_ATTEMPTS ? 'failed' : 'retry', attempts, t + backoff(attempts), t, row.class_id, weekEnd)
    return 'retry'
  }
  async function tick(t = now()) {
    if (busy || !mailer) return false
    busy = true
    try {
      st.stale.run(t - STALE_MS)
      for (const row of st.enabled.all()) {
        if (row.disabled || row.email_verified !== 1 || !row.email) continue
        let l
        try { l = localNow(t, row.tz) } catch { continue }
        if (l.hour < SEND_HOUR || weekdayOf(l.date) !== row.weekday) continue
        try { await sendOne(row, l.date, t) } catch (e) { log.error('class weekly tick:', e && e.message) }
      }
      return true
    } finally { busy = false }
  }

  router.tick = tick
  router.summaryOf = summaryOf
  router.purge = () => st.purgeSent.run(now() - KEEP_SENT_DAYS * DAY).changes
  router.exportUser = (uid) => ({ classes: st.byTeacher.all(uid).map((r) => ({ classId: r.class_id, className: r.name, ...prefsOut(r) })) })
  router.summaryUser = (uid) => ({ classes: st.byTeacher.all(uid).filter((r) => r.enabled === 1).length })
  return router
}

module.exports = { createClassWeeklyRouter, summaryLines, unsubToken, mailLabel, LINES }
