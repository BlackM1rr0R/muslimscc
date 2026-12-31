// ═══════════════════════════════════════════════════════════════════════
// Məscid təklifi — /mosques: xəritədə olmayan məscidi istifadəçi təklif edir, redaktor yoxlayır
//
// • prayerRooms.js ilə eyni qaydalar: girişli + e-poçtu təsdiqli; keçid, e-poçt, telefon → rədd; gündə 5, eyni anda
//   ≤ 10 gözləyən; təklif edənin adı / e-poçtu heç yerdə qaytarılmır. Təsdiqlənməyən yer HEÇ VAXT ictimai cavabda yoxdur.
// • Təkrar: ≤ DUP_M metrdə təsdiqlənmiş yer və ya öz gözləyən təklifim varsa — 409 duplicate. Başqasının gözləyən
//   təklifi haqqında istifadəçiyə heç nə deyilmir; moderator onu "yaxındakılar" sətrində görür.
// • OpenStreetMap-dəki məscidlərlə müqayisə klientdədir (components/mosque/SuggestMosque) — server xarici sorğu göndərmir.
// • Moderasiya — ADMIN PANELİ (editor+): təsdiq / rədd (səbəb şablonu) / sil; jurnal mosque_suggestion_log və admin_audit.
// • Ömür: rədd edilən 30 gün, gözləyən 90 gün sonra silinir; jurnal 90 gün.
//
// Cədvəllər MİQRASİYASIZ (CREATE TABLE IF NOT EXISTS); users(id) ON DELETE CASCADE.
//
// Endpoint-lər:
//   GET    /api/mosque-suggestions              (girişsiz) → { items } — yalnız təsdiqlənmiş; yer soruşulmur, məsafə klientdə
//   GET    /api/mosque-suggestions/mine         (girişli) → { items }
//   POST   /api/mosque-suggestions              (girişli + təsdiqli) → 201 { item }
//   DELETE /api/mosque-suggestions/:id          (girişli, öz) → { ok }
//   GET    /api/admin/mosque-suggestions?status= (panel, editor+) → { items, counts, reasons }
//   POST   /api/admin/mosque-suggestions/:id    { action: approve|reject|delete, reason? } → { ok, counts }
// tests/unit/server-mosque-suggest.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const express = require('express')
const kit = require('./communityKit')

const REJECT_REASONS = ['not_found', 'duplicate', 'not_mosque', 'incomplete', 'inappropriate', 'other']
const MAX_NAME = 80
const MAX_ADDRESS = 160
const MAX_NOTES = 300
const PER_DAY = 5
const MAX_PENDING = 10
const MAX_PUBLIC = 2000
const DUP_M = 75
const DAY = 86400000
const REJECTED_TTL = 30 * DAY
const PENDING_TTL = 90 * DAY

const SCHEMA = `
CREATE TABLE IF NOT EXISTS mosque_suggestions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  address    TEXT NOT NULL DEFAULT '',
  lat        REAL NOT NULL,
  lng        REAL NOT NULL,
  notes      TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reason     TEXT,
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS mosque_suggestions_by_status ON mosque_suggestions(status, lat);
CREATE INDEX IF NOT EXISTS mosque_suggestions_by_user ON mosque_suggestions(user_id, created_at);
CREATE TABLE IF NOT EXISTS mosque_suggestion_log (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  suggestion_id INTEGER NOT NULL,
  admin_id      INTEGER,
  action        TEXT NOT NULL,
  reason        TEXT,
  at            INTEGER NOT NULL
);
`

const coord = (v, max) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max ? Math.round(v * 1e5) / 1e5 : null)

/** İki nöqtə arası metr (haversine) */
function metres(aLat, aLng, bLat, bLng) {
  const r = Math.PI / 180
  const s = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(s)))
}

/** Gövdə → { name, address, lat, lng, notes } | { error } */
function validSuggestion(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { error: 'bad_request' }
  const name = kit.cleanLine(b.name, MAX_NAME, { required: true })
  const address = kit.cleanLine(b.address, MAX_ADDRESS)
  const notes = kit.cleanText(b.notes, MAX_NOTES)
  if (!name || [...name].length < 2 || address == null || notes == null) return { error: 'bad_request' }
  const lat = coord(b.lat, 85), lng = coord(b.lng, 180)
  if (lat == null || lng == null || (lat === 0 && lng === 0)) return { error: 'bad_location' }
  const all = `${name} ${address} ${notes}`
  if (kit.hasLink(all)) return { error: 'links_not_allowed' }
  if (kit.hasPhone(all)) return { error: 'personal_info' }
  return { name, address, lat, lng, notes }
}

function createMosqueSuggestRouter({ db, requireUser, requireEditor = null, now = () => Date.now(), log = console }) {
  const raw = db.raw || db
  raw.exec(SCHEMA)
  const tx = db.tx || ((fn) => fn())
  const p = (sql) => raw.prepare(sql)
  const st = {
    // Bloklanmış (disabled) müəllifin təklifi göstərilmir
    pub: p(`SELECT s.* FROM mosque_suggestions s JOIN users u ON u.id = s.user_id AND u.disabled = 0
      WHERE s.status = 'approved' ORDER BY s.decided_at DESC LIMIT ?`),
    get: p('SELECT * FROM mosque_suggestions WHERE id = ?'),
    mine: p('SELECT * FROM mosque_suggestions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'),
    allMine: p('SELECT * FROM mosque_suggestions WHERE user_id = ? ORDER BY created_at DESC'),   // ixrac — hədsiz
    countMine: p('SELECT COUNT(*) AS n FROM mosque_suggestions WHERE user_id = ?'),
    today: p('SELECT COUNT(*) AS n FROM mosque_suggestions WHERE user_id = ? AND created_at > ?'),
    pending: p("SELECT COUNT(*) AS n FROM mosque_suggestions WHERE user_id = ? AND status = 'pending'"),
    near: p("SELECT * FROM mosque_suggestions WHERE status IN ('approved','pending') AND lat BETWEEN ? AND ?"),
    add: p("INSERT INTO mosque_suggestions (user_id, name, address, lat, lng, notes, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)"),
    delOwn: p('DELETE FROM mosque_suggestions WHERE id = ? AND user_id = ?'),
    del: p('DELETE FROM mosque_suggestions WHERE id = ?'),
    queue: p('SELECT * FROM mosque_suggestions WHERE status = ? ORDER BY created_at ASC LIMIT 50 OFFSET ?'),
    count: p('SELECT status, COUNT(*) AS n FROM mosque_suggestions GROUP BY status'),
    approve: p("UPDATE mosque_suggestions SET status = 'approved', reason = NULL, decided_at = ? WHERE id = ?"),
    reject: p("UPDATE mosque_suggestions SET status = 'rejected', reason = ?, decided_at = ? WHERE id = ?"),
    log: p('INSERT INTO mosque_suggestion_log (suggestion_id, admin_id, action, reason, at) VALUES (?, ?, ?, ?, ?)'),
    purgeRejected: p("DELETE FROM mosque_suggestions WHERE status = 'rejected' AND decided_at <= ?"),
    purgePending: p("DELETE FROM mosque_suggestions WHERE status = 'pending' AND created_at <= ?"),
    purgeLog: p('DELETE FROM mosque_suggestion_log WHERE at <= ?'),
  }
  const router = express.Router()
  const json = express.json({ limit: '4kb' })
  const auth = requireUser()
  const err = (res, status, code, error = 'Request failed') => res.status(status).json({ error, code })
  const idOf = (req) => (/^\d{1,12}$/.test(req.params.id || '') ? Number(req.params.id) : 0)

  /** ≤ DUP_M metrdəki təsdiqlənmiş / gözləyən təkliflər (özündən başqa) */
  const nearby = (lat, lng, exceptId = 0) => {
    const d = (DUP_M * 1.1) / 111000
    return st.near.all(lat - d, lat + d).filter((s) => s.id !== exceptId && metres(lat, lng, s.lat, s.lng) <= DUP_M)
  }
  const pubOut = (s) => ({ id: s.id, name: s.name, address: s.address, lat: s.lat, lng: s.lng, notes: s.notes })
  const mineOut = (s) => ({ ...pubOut(s), status: s.status, reason: s.status === 'rejected' ? s.reason : null, createdAt: s.created_at })

  router.get('/mosque-suggestions', (req, res) => {
    res.set({ 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex' })
    res.json({ items: st.pub.all(MAX_PUBLIC).map(pubOut) })
  })

  router.get('/mosque-suggestions/mine', auth, (req, res) => {
    res.set('Cache-Control', 'no-store')
    res.json({ items: st.mine.all(req.user.id).map(mineOut) })
  })

  router.post('/mosque-suggestions', auth, kit.requireVerified, json, (req, res) => {
    const uid = req.user.id
    const t = now()
    const v = validSuggestion(req.body)
    if (v.error) return err(res, 400, v.error, 'Not accepted')
    // Limitlər və təkrar yoxlaması yazı ilə bir tranzaksiyada — yanaşı iki sorğu limiti keçməsin
    const r = tx(() => {
      if (st.today.get(uid, t - DAY).n >= PER_DAY) return { status: 429, code: 'daily_limit' }
      if (st.pending.get(uid).n >= MAX_PENDING) return { status: 409, code: 'too_many' }
      if (nearby(v.lat, v.lng).some((s) => s.status === 'approved' || s.user_id === uid)) return { status: 409, code: 'duplicate' }
      return { id: Number(st.add.run(uid, v.name, v.address, v.lat, v.lng, v.notes, t).lastInsertRowid) }
    })
    if (!r.id) return err(res, r.status, r.code, 'Not accepted')
    res.status(201).json({ item: mineOut(st.get.get(r.id)) })
  })

  router.delete('/mosque-suggestions/:id', auth, (req, res) => {
    const id = idOf(req)
    if (!id || !st.delOwn.run(id, req.user.id).changes) return err(res, 404, 'not_found', 'Not found')
    res.json({ ok: true })
  })

  // ── Moderasiya (admin paneli, editor+) — təklif edənin e-poçtu / hesab id-si GÖSTƏRİLMİR ──
  if (requireEditor) {
    const counts = () => {
      const out = { pending: 0, approved: 0, rejected: 0 }
      for (const c of st.count.all()) out[c.status] = c.n
      return out
    }
    router.get('/admin/mosque-suggestions', ...requireEditor, (req, res) => {
      const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending'
      const page = Math.max(1, Math.min(1000, Math.floor(Number(req.query.page)) || 1))
      res.json({
        items: st.queue.all(status, (page - 1) * 50).map((s) => ({
          ...mineOut(s), decidedAt: s.decided_at || null,
          near: nearby(s.lat, s.lng, s.id).map((x) => ({ id: x.id, name: x.name, status: x.status, m: Math.round(metres(s.lat, s.lng, x.lat, x.lng)) })),
        })),
        status, page, counts: counts(), reasons: REJECT_REASONS,
      })
    })
    router.post('/admin/mosque-suggestions/:id', ...requireEditor, json, (req, res) => {
      const id = idOf(req)
      if (!id || !st.get.get(id)) return err(res, 404, 'not_found', 'Not found')
      const { action, reason } = req.body || {}
      if (!['approve', 'reject', 'delete'].includes(action)) return err(res, 400, 'bad_request', 'Unknown action')
      if (action === 'reject' && !REJECT_REASONS.includes(reason)) return err(res, 400, 'bad_reason', 'Unknown reason')
      const t = now()
      tx(() => {
        if (action === 'approve') st.approve.run(t, id)
        else if (action === 'reject') st.reject.run(reason, t, id)
        else st.del.run(id)
        st.log.run(id, req.adminUser ? req.adminUser.id : null, action, action === 'reject' ? reason : null, t)
      })
      res.json({ ok: true, counts: counts() })
    })
  }

  // eslint-disable-next-line no-unused-vars
  router.use(['/mosque-suggestions', '/admin/mosque-suggestions'], (e, req, res, next) => {
    const status = e && (e.status || e.statusCode)
    if (status === 413) return err(res, 413, 'too_large', 'Payload too large')
    if (status === 400) return err(res, 400, 'bad_request', 'Invalid JSON')
    log.error('mosque suggestions error:', e && e.message)
    err(res, 500, 'server_error', 'Server error')
  })

  router.purge = () => {
    const t = now()
    return st.purgeRejected.run(t - REJECTED_TTL).changes + st.purgePending.run(t - PENDING_TTL).changes + st.purgeLog.run(t - 90 * DAY).changes
  }
  router.exportUser = (uid) => ({ suggestions: st.allMine.all(uid).map(mineOut) })
  router.summaryUser = (uid) => ({ suggestions: st.countMine.get(uid).n })
  return router
}

module.exports = { createMosqueSuggestRouter, validSuggestion, metres, REJECT_REASONS, PER_DAY, MAX_PENDING, DUP_M }
