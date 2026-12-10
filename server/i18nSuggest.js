// ═══════════════════════════════════════════════════════════════════════
// "Tərcüməni düzəlt" — 44 əlavə dilin interfeys lüğəti (src/i18n/<dil>.json) üçün ziyarətçi təklifləri
//
// Ziyarətçi əlavə dildə (/de, /id …) səhifədəki bir yazını seçir və daha yaxşı tərcümə təklif edir
// (src/components/I18nFix.jsx). Baş admin paneldə («Tərcümə təklifləri») təsdiq / rədd / düzəlt-təsdiq edir.
// Təsdiqlənənlər SAYTA ÖZBAŞINA DÜŞMÜR: panel onları JSON kimi ixrac edir, aparıcı
// `node scripts/apply-i18n-suggestions.mjs <fayl>` ilə lüğətə yazır, adi commit + CI ilə yayılır
// (prerender olunmuş 45k səhifə, lüğət chunk-ları, check-lang — hamısı eyni yoldan keçir).
//
// Endpoint-lər:
//   POST /api/i18n/suggest                       { lang, key, text } → 201 { ok } | 200 { ok, duplicate }
//        girişsiz; CSRF (X-Requested-With + icazəli Origin); IP heşi üzrə limit (yaddaşda, yoxlamadan ƏVVƏL —
//        yanlış sorğular da sayılır); gözləyən hədləri: cəmi 5000 / dil 300 → 503 full, (dil, açar) 10 → 409 key_full
//   GET  /api/admin/i18n-suggestions?status=&lang= → { items, counts, langs }
//   POST /api/admin/i18n-suggestions/:id         { action: 'approve'|'reject', text? } → { item }
//   GET  /api/admin/i18n-suggestions/export      → { format, exportedAt, items: [{ id, lang, key, text }] }
//   POST /api/admin/i18n-suggestions/applied     { ids: [int] } → { ok, n }
//   POST /api/admin/i18n-suggestions/reject-pending { lang } → { ok, n }  (dilin bütün gözləyənləri — spam)
//   (admin — panel sessiyası + YALNIZ superadmin + CSRF, server/auth.js requireAdmin)
//
// Yoxlama: dil — 44 lüğətdən biri; açar — HƏMİN dilin lüğətində olan ingiliscə yazı (server/i18nKeys.js,
// scripts/gen-i18n-keys.mjs: açarların SHA-256 heşi) — Quran/hədis/dua mətni lüğətdə yoxdur, ona görə
// təklif edilə bilməz; mətn qaydaları (yer tutucu, markdown linki/qalın, HTML, keçid, görünməz simvollar, ﷺ/ərəb,
// uzunluq) — server/i18nCheck.js (hüquqi səhifələr lüğət mətnini işarələmə kimi oxuyur — link inyeksiyası yox).
// Məxfilik: yalnız dil + açar + mətn + vaxt saxlanır. Hesab, IP, cookie, brauzer məlumatı YOXDUR
// (limit üçün IP-nin prosesə məxsus duzlu HMAC-ı yalnız yaddaşda — server/ipKey.js).
// İstifadəçiyə bağlı deyil → təhlükəsizlik ixracına / hesab silinməsinə aid deyil.
// Təmizləmə: rədd / tətbiq olunmuşlar 90 gündən, gözləyənlər 365 gündən sonra silinir (purge()).
// Cədvəl MİQRASİYASIZ (CREATE TABLE IF NOT EXISTS). tests/unit/server-i18n-suggest.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const { csrfRejected } = require('./auth')
const { createIpKeyer } = require('./ipKey')
const { checkText, keyAllowed } = require('./i18nCheck')

const DAY = 86400000
const MAX_KEY = 1200
const MAX_PENDING = 5000
const MAX_PENDING_LANG = 300     // bir dildə gözləyən
const MAX_PENDING_KEY = 10       // bir (dil, açar) üçün gözləyən
const MAX_HIT_KEYS = 20000       // limit yaddaşında IP heşi sayı (ən köhnəsi atılır)
const LIST_LIMIT = 500
const STATUSES = ['pending', 'approved', 'rejected', 'applied']
const LIMITS = [{ windowMs: 10 * 60e3, max: 10 }, { windowMs: DAY, max: 60 }]

const SCHEMA = `
CREATE TABLE IF NOT EXISTS i18n_suggestions (
  id         INTEGER PRIMARY KEY,
  lang       TEXT NOT NULL,
  source     TEXT NOT NULL,
  text       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','applied')),
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS i18n_sugg_status ON i18n_suggestions(status, lang, source);
CREATE UNIQUE INDEX IF NOT EXISTS i18n_sugg_pending_uniq ON i18n_suggestions(lang, source, text) WHERE status = 'pending';
`

// ── Açar indeksi (server/i18nKeys.js) ──
/** data → { langs:Set, has(lang, key) } */
function createKeyIndex(data) {
  const bytes = data.bytes
  const buf = Buffer.from(data.hashes, 'base64')
  const pos = new Map()
  for (let i = 0; i * bytes < buf.length; i++) pos.set(buf.subarray(i * bytes, (i + 1) * bytes).toString('hex'), i)
  const missing = {}
  for (const [lang, list] of Object.entries(data.missing || {})) missing[lang] = new Set(list)
  const langs = new Set(data.langs)
  return {
    langs,
    has(lang, key) {
      if (!langs.has(lang) || typeof key !== 'string') return false
      const i = pos.get(crypto.createHash('sha256').update(key, 'utf8').digest().subarray(0, bytes).toString('hex'))
      return i !== undefined && !(missing[lang] && missing[lang].has(i))
    },
  }
}

// ── Yoxlama — ortaq qaydalar: server/i18nCheck.js (brauzer surəti src/utils/i18nCheck.js) ──

/** POST gövdəsi → { lang, key, text } | { error } */
function validSuggestion(body, index) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'bad_request' }
  const { lang, key } = body
  if (typeof lang !== 'string' || !index.langs.has(lang)) return { error: 'bad_lang' }
  if (typeof key !== 'string' || !key || key.length > MAX_KEY) return { error: 'bad_key' }
  if (!keyAllowed(key) || !index.has(lang, key)) return { error: 'unknown_key' }
  const t = checkText(key, body.text)
  if (t.error) return t
  return { lang, key, text: t.text }
}

function createI18nSuggestRouter({ db, requireAdmin, adminRoleOf, allowedOrigins = [], keyData, now = () => Date.now(), limits = LIMITS, maxPending = MAX_PENDING, maxPendingLang = MAX_PENDING_LANG, maxPendingKey = MAX_PENDING_KEY, maxHitKeys = MAX_HIT_KEYS }) {
  const raw = db.raw || db
  raw.exec(SCHEMA)
  const index = createKeyIndex(keyData || require('./i18nKeys'))
  const p = (sql) => raw.prepare(sql)
  const st = {
    insert: p(`INSERT OR IGNORE INTO i18n_suggestions (lang, source, text, status, created_at) VALUES (?, ?, ?, 'pending', ?)`),
    pendingCount: p(`SELECT COUNT(*) AS n FROM i18n_suggestions WHERE status = 'pending'`),
    pendingLang: p(`SELECT COUNT(*) AS n FROM i18n_suggestions WHERE status = 'pending' AND lang = ?`),
    pendingKey: p(`SELECT COUNT(*) AS n FROM i18n_suggestions WHERE status = 'pending' AND lang = ? AND source = ?`),
    rejectLang: p(`UPDATE i18n_suggestions SET status = 'rejected', decided_at = ? WHERE status = 'pending' AND lang = ?`),
    byId: p('SELECT * FROM i18n_suggestions WHERE id = ?'),
    decide: p('UPDATE i18n_suggestions SET status = ?, text = ?, decided_at = ? WHERE id = ?'),
    supersede: p(`UPDATE i18n_suggestions SET status = 'rejected', decided_at = ? WHERE lang = ? AND source = ? AND status = 'approved' AND id <> ?`),
    counts: p('SELECT status, COUNT(*) AS n FROM i18n_suggestions GROUP BY status'),
    langs: p(`SELECT lang, COUNT(*) AS n FROM i18n_suggestions WHERE status = 'pending' GROUP BY lang ORDER BY lang`),
    list: p(`SELECT * FROM i18n_suggestions WHERE status = ? ORDER BY lang, source, created_at LIMIT ${LIST_LIMIT}`),
    listLang: p(`SELECT * FROM i18n_suggestions WHERE status = ? AND lang = ? ORDER BY source, created_at LIMIT ${LIST_LIMIT}`),
    approved: p(`SELECT id, lang, source, text FROM i18n_suggestions WHERE status = 'approved' ORDER BY lang, source, id`),
    applied: p(`UPDATE i18n_suggestions SET status = 'applied', decided_at = ? WHERE id = ? AND status = 'approved'`),
    purgeOld: p(`DELETE FROM i18n_suggestions WHERE (status IN ('rejected','applied') AND decided_at < ?) OR (status = 'pending' AND created_at < ?)`),
  }

  const router = express.Router()
  const json = express.json({ limit: '16kb' })
  const err = (res, status, code, extra = {}) => res.status(status).json({ error: 'Request failed', code, ...extra })

  // IP heşi üzrə limit — yalnız yaddaşda. HƏR sorğu sayılır (yanlış yoxlamalar da). Map daxiletmə sırası =
  // son fəaliyyət sırası; həddi keçəndə ən köhnə açarlar atılır (hamısını silmək limiti sıfırlayardı).
  const ipKey = createIpKeyer()
  const hits = new Map()
  const longest = Math.max(...limits.map((l) => l.windowMs))
  function limited(key) {
    const t = now()
    const list = (hits.get(key) || []).filter((x) => t - x < longest)
    const over = limits.some((l) => list.filter((x) => t - x < l.windowMs).length >= l.max)
    if (!over) list.push(t)
    hits.delete(key)
    hits.set(key, list)
    while (hits.size > maxHitKeys) hits.delete(hits.keys().next().value)
    return over
  }

  router.post('/i18n/suggest', json, (req, res) => {
    res.set('Cache-Control', 'no-store')
    if (csrfRejected(req, allowedOrigins)) return err(res, 403, 'forbidden')
    // Limit yoxlamadan ƏVVƏL — yanlış sorğularla açar siyahısını yoxlamaq (probe) da kvotanı yeyir
    if (limited(ipKey(req))) return err(res, 429, 'rate_limited')
    const v = validSuggestion(req.body, index)
    if (v.error) return err(res, 400, v.error)
    if (st.pendingCount.get().n >= maxPending || st.pendingLang.get(v.lang).n >= maxPendingLang) return err(res, 503, 'full')
    if (st.pendingKey.get(v.lang, v.key).n >= maxPendingKey) return err(res, 409, 'key_full')
    const r = st.insert.run(v.lang, v.key, v.text, now())
    if (!r.changes) return res.status(200).json({ ok: true, duplicate: true })
    res.status(201).json({ ok: true })
  })

  // ── Admin (yalnız superadmin) ──
  const superOnly = (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!req.adminUser || req.adminUser.via !== 'session') return err(res, 403, 'session_required')
    if (!adminRoleOf || adminRoleOf(req.adminUser.id) !== 'superadmin') return err(res, 403, 'superadmin_required')
    next()
  }
  const guard = [requireAdmin, superOnly]
  const out = (r) => ({ id: r.id, lang: r.lang, key: r.source, text: r.text, status: r.status, createdAt: r.created_at, decidedAt: r.decided_at || null })

  router.get('/admin/i18n-suggestions', guard, (req, res) => {
    const status = STATUSES.includes(req.query.status) ? req.query.status : 'pending'
    const lang = typeof req.query.lang === 'string' && index.langs.has(req.query.lang) ? req.query.lang : ''
    const rows = lang ? st.listLang.all(status, lang) : st.list.all(status)
    const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]))
    for (const r of st.counts.all()) counts[r.status] = r.n
    res.json({ items: rows.map(out), counts, langs: st.langs.all().map((r) => ({ lang: r.lang, n: r.n })), limit: LIST_LIMIT })
  })

  router.get('/admin/i18n-suggestions/export', guard, (req, res) => {
    res.json({
      format: 'muslims.cc/i18n-suggestions@1',
      exportedAt: new Date(now()).toISOString(),
      items: st.approved.all().map((r) => ({ id: r.id, lang: r.lang, key: r.source, text: r.text })),
    })
  })

  router.post('/admin/i18n-suggestions/applied', guard, json, (req, res) => {
    const ids = req.body && Array.isArray(req.body.ids) ? req.body.ids : null
    if (!ids || !ids.length || ids.length > 5000 || !ids.every((x) => Number.isSafeInteger(x) && x > 0)) return err(res, 400, 'bad_request')
    const t = now()
    let n = 0
    raw.exec('BEGIN')
    try {
      for (const id of new Set(ids)) n += st.applied.run(t, id).changes
      raw.exec('COMMIT')
    } catch (e) { raw.exec('ROLLBACK'); throw e }
    res.json({ ok: true, n })
  })

  // Bir dilin BÜTÜN gözləyən təkliflərini rədd et (spam dalğası)
  router.post('/admin/i18n-suggestions/reject-pending', guard, json, (req, res) => {
    const lang = req.body && req.body.lang
    if (typeof lang !== 'string' || !index.langs.has(lang)) return err(res, 400, 'bad_lang')
    res.json({ ok: true, n: st.rejectLang.run(now(), lang).changes })
  })

  router.post('/admin/i18n-suggestions/:id', guard, json, (req, res) => {
    const id = /^\d{1,12}$/.test(req.params.id) ? Number(req.params.id) : 0
    const b = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null
    if (!id || !b || !['approve', 'reject'].includes(b.action)) return err(res, 400, 'bad_request')
    const row = st.byId.get(id)
    if (!row) return err(res, 404, 'not_found')
    if (row.status === 'applied') return err(res, 409, 'already_applied')
    const t = now()
    if (b.action === 'reject') {
      st.decide.run('rejected', row.text, t, id)
    } else {
      let text = row.text
      if (b.text !== undefined) {
        const c = checkText(row.source, b.text)
        if (c.error) return err(res, 400, c.error)
        text = c.text
      }
      raw.exec('BEGIN')
      try {
        // Eyni açar üçün əvvəl təsdiqlənmiş (hələ tətbiq olunmamış) təklif əvəz olunur — ixracda bir açar bir dəfə
        st.supersede.run(t, row.lang, row.source, id)
        st.decide.run('approved', text, t, id)
        raw.exec('COMMIT')
      } catch (e) { raw.exec('ROLLBACK'); throw e }
    }
    res.json({ item: out(st.byId.get(id)) })
  })

  router.purge = () => {
    const t = now()
    return st.purgeOld.run(t - 90 * DAY, t - 365 * DAY).changes
  }
  return router
}

module.exports = { createI18nSuggestRouter, validSuggestion, checkText, createKeyIndex, LIMITS }
