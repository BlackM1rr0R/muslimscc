// ═══════════════════════════════════════════════════════════════════════
// Admin paneli — "Diqqət tələb edir" xülasəsi və menyu nişanları (bir sorğu)
//
//   GET /api/admin/summary → {
//     generatedAt,
//     today:   { visitors, views } | null            — bu günün (UTC) ziyarəti (analytics_days)
//     users:   { today, week, total } | null         — yeni qeydiyyat; yalnız admin / superadmin
//     badges:  { moderation, boards, feedback, i18nSuggest?, errors }  — gözləyən işlər (rəqəm | null)
//     lastCampaign: { id, subject, status, createdAt, recipientCount, sent, failed } | null — yalnız superadmin
//   }
//
// Rol: panelin hər rolu (editor+) — sahələr rola görə süzülür (users bölməsi admin+, məktub və tərcümə təklifləri superadmin).
// Mənbə cədvəli yoxdursa (modul hələ açılmayıb) və ya sorğu alınmasa — həmin sahə null (rəqəm uydurulmur).
// Heç bir şəxsi məlumat, ünvan, IP qaytarılmır — yalnız saylar və son kampaniyanın mövzusu.
// Limit: server.js-dəki ümumi /api/admin limiti (dəqiqədə 30); klient 2 dəqiqədə bir soruşur.
// Cədvəl yaratmır (yalnız oxuyur).
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const express = require('express')

const DAY = 86400e3
const RANK = { editor: 1, admin: 2, superadmin: 3 }

/**
 * opts: { db, requireAdmin, adminRoleOf, now?, sources?: { errors?: () => number } }
 */
function createAdminSummaryRouter({ db, requireAdmin, adminRoleOf, now = () => Date.now(), sources = {} } = {}) {
  if (!db || !requireAdmin) throw new Error('adminSummary: db və requireAdmin lazımdır')
  const raw = db.raw || db
  const cache = new Map()
  // Cədvəl yoxdursa prepare atır — null qaytarılır (sonrakı sorğuda yenidən cəhd olunur)
  const one = (sql, ...args) => {
    try {
      if (!cache.has(sql)) cache.set(sql, raw.prepare(sql))
      return cache.get(sql).get(...args) || null
    } catch { cache.delete(sql); return null }
  }
  const num = (sql, ...args) => { const r = one(sql, ...args); return r && r.n != null ? Number(r.n) : null }
  const sum = (...xs) => (xs.every((x) => x == null) ? null : xs.reduce((a, x) => a + (x || 0), 0))
  const utcDay = (t) => new Date(t).toISOString().slice(0, 10)
  const dayStart = (t) => Date.parse(utcDay(t) + 'T00:00:00Z')

  function feedbackOpen() {
    try {
      if (typeof db.listDocs !== 'function') return null
      return db.listDocs('feedback').filter((d) => d && d.status !== 'done').length
    } catch { return null }
  }
  function errorsCount() {
    try { return typeof sources.errors === 'function' ? Number(sources.errors()) || 0 : null } catch { return null }
  }

  function summary(role, t = now()) {
    const r = RANK[role] || 1
    const out = {
      generatedAt: t,
      today: null,
      users: null,
      badges: {
        // Dua divarı növbəsi + şikayət olunmuş açıq profillər (CommunityModeration)
        moderation: sum(
          num("SELECT COUNT(*) AS n FROM dua_wall WHERE status = 'pending'"),
          num('SELECT COUNT(DISTINCT profile_user_id) AS n FROM public_profile_reports'),
        ),
        // Namaz otaqları + məscid təklifləri + ictimai cənazə elanları (CommunityBoardsModeration)
        boards: sum(
          num("SELECT COUNT(*) AS n FROM prayer_rooms WHERE status = 'pending'"),
          num("SELECT COUNT(*) AS n FROM mosque_suggestions WHERE status = 'pending'"),
          num("SELECT COUNT(*) AS n FROM janaza_notices WHERE public_status = 'pending'"),
        ),
        feedback: feedbackOpen(),
        errors: errorsCount(),
      },
      lastCampaign: null,
    }
    const day = one('SELECT views, visitors FROM analytics_days WHERE day = ?', utcDay(t))
    out.today = day ? { visitors: day.visitors || 0, views: day.views || 0 } : (num('SELECT COUNT(*) AS n FROM analytics_days') == null ? null : { visitors: 0, views: 0 })
    if (r >= RANK.admin) {
      const u = one('SELECT COUNT(*) AS total, SUM(created_at >= ?) AS today, SUM(created_at >= ?) AS week FROM users', dayStart(t), t - 7 * DAY)
      out.users = u ? { today: u.today || 0, week: u.week || 0, total: u.total || 0 } : null
    }
    if (r >= RANK.superadmin) {
      out.badges.i18nSuggest = num("SELECT COUNT(*) AS n FROM i18n_suggestions WHERE status = 'pending'")
      const c = one('SELECT id, subject, status, created_at, recipient_count, sent, failed FROM campaigns ORDER BY id DESC LIMIT 1')
      out.lastCampaign = c ? { id: c.id, subject: c.subject, status: c.status, createdAt: c.created_at, recipientCount: c.recipient_count, sent: c.sent, failed: c.failed } : null
    }
    return out
  }

  const router = express.Router()
  router.get('/admin/summary', requireAdmin, (req, res) => {
    res.set('Cache-Control', 'no-store')
    if (!req.adminUser) return res.status(401).json({ error: 'Unauthorized' })
    let role = null
    try { role = adminRoleOf ? adminRoleOf(req.adminUser.id) : null } catch { role = null }
    res.json(summary(RANK[role] ? role : 'editor'))
  })
  router.summary = summary
  return router
}

module.exports = { createAdminSummaryRouter }
