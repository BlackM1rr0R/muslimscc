// ═══════════════════════════════════════════════════════════════════════
// Admin paneli → "Təhlükəsizlik": fəaliyyət jurnalı + giriş təhlükəsizliyi
//
// 1) Fəaliyyət jurnalı (admin_audit): MƏRKƏZİ qarmaq — server.js-də bütün marşrutlardan ƏVVƏL
//    app.use(adminSecurity.auditMiddleware). Vəziyyət dəyişən (POST/PUT/PATCH/DELETE) /api/* sorğusu
//    requireAdmin-dən keçibsə (req.adminUser) və cavab 2xx/3xx-dirsə, res.end anında bir sətir yazılır:
//    kim (kölgə admin id + sayt hesabı id + o anki panel rolu), nə (action, category), nəyə (target), qısa
//    xülasə, nə vaxt. Hər handler-ə toxunmaq lazım deyil — yeni admin marşrutları da avtomatik düşür.
//    • Xülasə YALNIZ icazəli siyahıdan (SAFE_KEYS — primitiv, qısa) + sahə ADLARI + saylar. Şifrə, token, kod,
//      məktub mətni, şəxsi mesaj YAZILMIR; məktubdan yalnız mövzu (subject). Handler res.locals.audit
//      ({ targetType, targetId, summary }) ilə xülasəni zənginləşdirə bilər.
//    • role_audit (server/users.js — rol/blok dəyişiklikləri, CLI daxil) eyni ekranda UNION ilə görünür;
//      həmin marşrutlar burada təkrar yazılmır (SKIP).
//    • Görünürlük: superadmin — hamını; admin — öz əməllərini + redaktorların əməllərini (aşağıya nəzarət),
//      başqa adminlərin və baş adminin (və CLI-nin) əməllərini görmür. Redaktor bölməni görmür.
//    • Saxlanma 180 gün (purge — server.js saatlıq). actor_id FK-sız (role_audit kimi): hesab silinəndə jurnal
//      itməsin; deleteUserData isə actor_user_id-ni sıfırlayır (kimliyə keçid qalmır, yalnız "#id").
// 2) Uğursuz girişlər (login_failures): users.js hooks.loginFailed — şifrə və 2FA səhvləri, limitə düşmüş
//    cəhdlər. Mövcud hesab → user_id (ON DELETE CASCADE); naməlum e-poçt → maskalı ("j***@g***.com").
//    IP SAXLANMIR: yalnız users.js-in yaddaşdakı duzlu HMAC-ının ilk 8 simvolu (ip_tag; server yenidən
//    başlayanda duz dəyişir — IP-yə qayıtmaq olmur). UA — yalnız "Brauzer · Sistem". Saxlanma 30 gün,
//    yazma dəqiqədə IP etiketi üzrə 30, cəmi 600 (sel bazanı doldurmasın) + ən çox 50 000 sətir.
// 3) Bloklananlar: users.js / security.js yaddaşdaxili limitlərinin (createFailureLimiter) YALNIZ-OXU
//    görüntüsü; "bloku aç" — yalnız superadmin.
// 4) Panel sessiyaları: panel rollu sayt hesablarının user_sessions sətirləri (SSO — panel yalnız sayt hesabı
//    ilə açılır). Son görülmə və IP etiketi yaddaşda (seen(), requireAdmin-in SSO qarmağından); sessiyanı
//    ləğv etmək sətri SİLİR — sessionUser() növbəti sorğuda null qaytarır (həqiqi server tərəfi ləğv).
//    admin — yalnız öz sessiyaları; superadmin — bütün panel hesablarının. Cari sessiya — confirmCurrent.
// Cədvəllər MİQRASİYASIZ (CREATE TABLE IF NOT EXISTS, user_version artmır).
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const auth = require('./auth')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS admin_audit (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  at            INTEGER NOT NULL,
  actor_id      INTEGER,
  actor_user_id INTEGER,
  actor_role    TEXT NOT NULL DEFAULT '',
  method        TEXT NOT NULL,
  action        TEXT NOT NULL,
  category      TEXT NOT NULL,
  target_type   TEXT NOT NULL DEFAULT '',
  target_id     TEXT NOT NULL DEFAULT '',
  summary       TEXT NOT NULL DEFAULT '',
  status        INTEGER NOT NULL DEFAULT 200
);
CREATE INDEX IF NOT EXISTS admin_audit_by_at ON admin_audit(at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_by_actor ON admin_audit(actor_id, at);
CREATE INDEX IF NOT EXISTS admin_audit_by_user ON admin_audit(actor_user_id);
CREATE TABLE IF NOT EXISTS login_failures (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  account TEXT NOT NULL DEFAULT '',
  ip_tag  TEXT NOT NULL DEFAULT '',
  ua      TEXT NOT NULL DEFAULT '',
  method  TEXT NOT NULL DEFAULT 'password',
  reason  TEXT NOT NULL DEFAULT 'invalid'
);
CREATE INDEX IF NOT EXISTS login_failures_by_at ON login_failures(at DESC);
CREATE INDEX IF NOT EXISTS login_failures_by_user ON login_failures(user_id);
`

const DAY = 24 * 3600 * 1000
const AUDIT_KEEP_MS = 180 * DAY
const FAILURE_KEEP_MS = 30 * DAY
const FAILURE_MAX_ROWS = 50000
const PAGE_SIZE = 50
const PANEL_RANK = { editor: 1, admin: 2, superadmin: 3 }
const PANEL_ROLES = Object.keys(PANEL_RANK)
const CATEGORIES = ['users', 'content', 'settings', 'mail', 'moderation', 'i18n', 'social', 'push', 'security', 'other']
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const FAIL_METHODS = new Set(['password', '2fa'])
const FAIL_REASONS = new Set(['invalid', 'disabled', 'blocked', 'code'])
// Xülasəyə düşə bilən açarlar (yalnız boolean / sonlu rəqəm / qısa "token-siz" sətir)
const SAFE_KEYS = ['action', 'status', 'role', 'disabled', 'enabled', 'lang', 'mode', 'kind', 'type', 'public', 'allowIndex', 'moderated', 'priority', 'all', 'confirmCount', 'source']
const SECRETISH = /pass|token|secret|code|otp|key|cookie|auth|ticket|hash|signature|credential/i
const SAFE_STR = /^[\p{L}\p{N} _.:/-]{1,40}$/u

// ── Marşrut → hərəkət (yolun /api/-dən sonrakı hissəsi) ──
// skip — burada yazılmır (role_audit artıq yazır və ya oxu əməliyyatıdır)
const SKIP = [
  /^admin\/(login|logout)$/, /^admin\/2fa$/,
  /^admin\/users\/\d+\/(role|disable)$/,
  /^admin\/mail\/(preview|audience)$/, /^admin\/instagram\/preview$/,
]
const g = (i) => (m) => m[i]
const RULES = [
  { re: /^admin\/content\/([a-z0-9_-]{1,40})\/batch$/i, a: 'content.batch', c: 'content', t: g(1) },
  { re: /^admin\/content\/([a-z0-9_-]{1,40})$/i, a: 'content.create', c: 'content', t: g(1) },
  { re: /^admin\/content\/([a-z0-9_-]{1,40})\/([^/]{1,80})$/i, a: (m, method) => (method === 'DELETE' ? 'content.delete' : 'content.update'), c: 'content', t: g(1), id: g(2) },
  { re: /^admin\/singletons\/([^/]{1,80})$/, a: 'settings.update', c: 'settings', t: () => 'singleton', id: g(1) },
  { re: /^admin\/mail\/test$/, a: 'mail.test', c: 'mail', t: () => 'campaign' },
  { re: /^admin\/mail\/campaigns$/, a: 'mail.campaign', c: 'mail', t: () => 'campaign' },
  { re: /^admin\/mail\/campaigns\/(\d+)\/cancel$/, a: 'mail.cancel', c: 'mail', t: () => 'campaign', id: g(1) },
  { re: /^admin\/i18n-suggestions\/applied$/, a: 'i18n.applied', c: 'i18n', t: () => 'suggestion' },
  { re: /^admin\/i18n-suggestions\/reject-pending$/, a: 'i18n.rejectLang', c: 'i18n', t: () => 'suggestion' },
  { re: /^admin\/i18n-suggestions\/(\d+)$/, a: 'i18n.decide', c: 'i18n', t: () => 'suggestion', id: g(1) },
  { re: /^admin\/instagram\/publish$/, a: 'social.instagram.publish', c: 'social', t: () => 'instagram' },
  { re: /^admin\/tiktok\/(publish|post|disconnect|manual)$/, a: (m) => `social.tiktok.${m[1]}`, c: 'social', t: () => 'tiktok' },
  { re: /^admin\/youtube\/(upload|auto|disconnect)$/, a: (m) => `social.youtube.${m[1]}`, c: 'social', t: () => 'youtube' },
  { re: /^admin\/pinterest\/(publish|disconnect)$/, a: (m) => `social.pinterest.${m[1]}`, c: 'social', t: () => 'pinterest' },
  { re: /^send-notification$/, a: 'push.send', c: 'push', t: () => 'push' },
  { re: /^admin\/feedback\/([^/]{1,80})$/, a: (m, method) => (method === 'DELETE' ? 'feedback.delete' : 'feedback.update'), c: 'moderation', t: () => 'feedback', id: g(1) },
  { re: /^admin\/dua-wall\/banned$/, a: 'moderation.bannedAdd', c: 'moderation', t: () => 'bannedWord' },
  { re: /^admin\/dua-wall\/banned\/([^/]{1,120})$/, a: 'moderation.bannedRemove', c: 'moderation', t: () => 'bannedWord' },
  { re: /^admin\/dua-wall\/([^/]{1,80})$/, a: 'moderation.duaWall', c: 'moderation', t: () => 'dua', id: g(1) },
  { re: /^admin\/moderation\/profiles\/([^/]{1,80})$/, a: 'moderation.profile', c: 'moderation', t: () => 'profile', id: g(1) },
  { re: /^admin\/janaza\/([^/]{1,80})$/, a: 'moderation.janaza', c: 'moderation', t: () => 'janaza', id: g(1) },
  { re: /^admin\/prayer-rooms\/([^/]{1,80})$/, a: 'moderation.prayerRoom', c: 'moderation', t: () => 'prayerRoom', id: g(1) },
  { re: /^admin\/mosque-suggestions\/([^/]{1,80})$/, a: 'moderation.mosqueSuggestion', c: 'moderation', t: () => 'mosqueSuggestion', id: g(1) },
  { re: /^admin\/volunteers\/([^/]{1,80})$/, a: 'moderation.volunteer', c: 'moderation', t: () => 'volunteer', id: g(1) },
  { re: /^admin\/mosques\/([^/]{1,80})\/announcements\/([^/]{1,80})$/, a: 'moderation.mosqueAnnouncement', c: 'moderation', t: () => 'announcement', id: g(2) },
  { re: /^admin\/mosques\/([^/]{1,80})$/, a: 'moderation.mosque', c: 'moderation', t: () => 'mosque', id: g(1) },
  { re: /^admin\/security\/unblock$/, a: 'security.unblock', c: 'security', t: () => 'block' },
  { re: /^admin\/security\/sessions\/revoke$/, a: 'security.revokeSession', c: 'security', t: () => 'session' },
  { re: /^admin\/security\/sessions\/revoke-others$/, a: 'security.revokeOtherSessions', c: 'security', t: () => 'session' },
  { re: /^admin\/password$/, a: 'security.adminPassword', c: 'security', t: () => 'admin' },
  { re: /^admin\/2fa\/(setup|enable|disable|backup-codes)$/, a: (m) => `security.admin2fa.${m[1]}`, c: 'security', t: () => 'admin' },
]
const idLike = (s) => /^\d{1,19}$/.test(s) || (s.length >= 12 && s.length <= 64 && /\d/.test(s) && /^[A-Za-z0-9_-]+$/.test(s))
const clip = (s, n) => { const a = [...String(s)]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : a.join('') }
const cleanText = (s) => String(s).replace(/[\p{Cc}‪-‮⁦-⁩]/gu, ' ').replace(/\s+/g, ' ').trim()
const safeDecode = (s) => { try { return decodeURIComponent(s) } catch { return s } }

/** method + yol (/api/... sorğu sətirsiz) → { action, category, targetType, targetId } | null (yazılmır) */
function classify(method, fullPath) {
  if (typeof fullPath !== 'string' || !fullPath.startsWith('/api/')) return null
  const p = fullPath.slice(5).replace(/\/+$/, '')
  if (SKIP.some((re) => re.test(p))) return null
  for (const r of RULES) {
    const m = r.re.exec(p)
    if (!m) continue
    return {
      action: typeof r.a === 'function' ? r.a(m, method) : r.a,
      category: r.c,
      targetType: r.t ? clip(r.t(m), 40) : '',
      targetId: r.id ? clip(safeDecode(r.id(m)), 80) : '',
    }
  }
  // Naməlum (məs. yeni) admin marşrutu: "post:admin/x/:id" — kateqoriya "other"
  const segs = p.split('/').slice(0, 8)
  let targetId = ''
  const norm = segs.map((s) => { if (idLike(s)) { if (!targetId) targetId = s; return ':id' } return /^[A-Za-z0-9_.-]{1,40}$/.test(s) ? s : '*' })
  return { action: clip(`${method.toLowerCase()}:${norm.join('/')}`, 120), category: 'other', targetType: '', targetId }
}

const firstString = (v) => {
  if (typeof v === 'string') return v
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const x of Object.values(v)) if (typeof x === 'string' && x.trim()) return x
  return ''
}

/** Sorğu gövdəsi + cavab → qısa, sirsiz xülasə (obyekt). Yalnız icazəli açarlar. */
function summarize(info, body, resBody) {
  const out = {}
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : null
  if (b) {
    for (const k of SAFE_KEYS) {
      const v = b[k]
      if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) out[k] = v
      else if (typeof v === 'string' && SAFE_STR.test(v)) out[k] = v
    }
    for (const k of ['items', 'ids']) if (Array.isArray(b[k])) out[k] = b[k].length
    if (info.category === 'content' || info.category === 'push' || info.category === 'settings') {
      const t = cleanText(firstString(b.title) || firstString(b.name))
      if (t) out.title = clip(t, 80)
      if (info.action === 'content.update' || info.action === 'settings.update') {
        const fields = Object.keys(b).filter((k) => /^[A-Za-z0-9_]{1,40}$/.test(k) && !SECRETISH.test(k)).slice(0, 12)
        if (fields.length) out.fields = fields
      }
    }
    if (info.category === 'mail' && b.content && typeof b.content === 'object') {
      // Məktubdan YALNIZ mövzu (mətni heç vaxt)
      const vs = b.content.versions && typeof b.content.versions === 'object' ? b.content.versions : {}
      const v = vs[b.content.fallback] || Object.values(vs)[0]
      if (v && typeof v.subject === 'string' && v.subject.trim()) out.subject = clip(cleanText(v.subject), 120)
      const langs = Object.keys(vs).filter((l) => /^[a-z]{2,3}$/.test(l))
      if (langs.length) out.langs = langs.slice(0, 8)
      if (b.recipients && typeof b.recipients.mode === 'string' && SAFE_STR.test(b.recipients.mode)) out.recipients = b.recipients.mode
    }
  }
  const r = resBody && typeof resBody === 'object' && !Array.isArray(resBody) ? resBody : null
  if (r) {
    for (const k of ['n', 'sent', 'revoked']) if (typeof r[k] === 'number' && Number.isFinite(r[k])) out[k] = r[k]
    if (r.campaign && typeof r.campaign.recipientCount === 'number') out.recipientsCount = r.campaign.recipientCount
  }
  return out
}

const responseId = (r) => {
  if (!r || typeof r !== 'object') return ''
  const v = r.id != null ? r.id : r.campaign && r.campaign.id
  return (typeof v === 'string' && v.length <= 80) || (typeof v === 'number' && Number.isSafeInteger(v)) ? String(v) : ''
}

function stringifySummary(obj) {
  let s = JSON.stringify(obj)
  if (s.length <= 600) return s === '{}' ? '' : s
  const o = { ...obj }
  delete o.fields
  s = JSON.stringify(o)
  return s.length <= 600 ? s : ''
}

/** "jo@gmail.com" → "j***@g***.com" (naməlum hesab — kimin yazdığı bilinməsin) */
function maskEmail(e) {
  if (typeof e !== 'string') return ''
  const s = e.trim().toLowerCase()
  const at = s.lastIndexOf('@')
  if (at < 1) return s ? '***' : ''
  const local = s.slice(0, at), dom = s.slice(at + 1)
  const dot = dom.lastIndexOf('.')
  const tld = dot > 0 ? clip(dom.slice(dot + 1), 10) : ''
  return `${[...local][0]}***@${dom ? [...dom][0] : ''}***${tld ? '.' + tld : ''}`
}

/**
 * opts: { db, usersStore, adminRoleOf, limiters?: () => ({ name: { limiter, kind } }), now?, log? }
 * Qaytarır: { auditMiddleware, router(opts), seen(req, r), recordFailure(...), purge(), listAudit(...),
 *            exportUser, summaryUser, deleteUserData, SCHEMA }
 */
function createAdminSecurity(opts) {
  const { db, usersStore, adminRoleOf, now = () => Date.now(), log = console } = opts
  const raw = db.raw || db
  raw.exec(SCHEMA)
  const p = (sql) => raw.prepare(sql)
  const st = {
    insAudit: p(`INSERT INTO admin_audit (at, actor_id, actor_user_id, actor_role, method, action, category, target_type, target_id, summary, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    purgeAudit: p('DELETE FROM admin_audit WHERE at < ?'),
    forgetActor: p('UPDATE admin_audit SET actor_user_id = NULL WHERE actor_user_id = ?'),
    auditOfUser: p('SELECT at, action, category, target_type, target_id FROM admin_audit WHERE actor_user_id = ? ORDER BY id DESC LIMIT 200'),
    auditCountOfUser: p('SELECT COUNT(*) AS n FROM admin_audit WHERE actor_user_id = ?'),
    insFail: p('INSERT INTO login_failures (at, user_id, account, ip_tag, ua, method, reason) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    purgeFail: p('DELETE FROM login_failures WHERE at < ?'),
    capFail: p(`DELETE FROM login_failures WHERE id <= (SELECT id FROM login_failures ORDER BY id DESC LIMIT 1 OFFSET ${FAILURE_MAX_ROWS})`),
    failOfUser: p('SELECT at, method, reason, ua FROM login_failures WHERE user_id = ? ORDER BY id DESC LIMIT 200'),
    failCountOfUser: p('SELECT COUNT(*) AS n FROM login_failures WHERE user_id = ?'),
    userEmail: p('SELECT email, role FROM users WHERE id = ?'),
    sessionsAll: p(`SELECT s.id_hash, s.user_id, s.created_at, s.expires_at, s.ua, u.email, u.role FROM user_sessions s
      JOIN users u ON u.id = s.user_id WHERE u.role IN ('editor','admin','superadmin') AND s.expires_at > ? ORDER BY s.expires_at DESC LIMIT 500`),
    sessionsOf: p(`SELECT s.id_hash, s.user_id, s.created_at, s.expires_at, s.ua, u.email, u.role FROM user_sessions s
      JOIN users u ON u.id = s.user_id WHERE s.user_id = ? AND s.expires_at > ? ORDER BY s.expires_at DESC LIMIT 100`),
    sessionByPrefix: p('SELECT id_hash FROM user_sessions WHERE user_id = ? AND substr(id_hash, 1, 16) = ? AND expires_at > ?'),
    delSession: p('DELETE FROM user_sessions WHERE id_hash = ?'),
  }
  const roleOf = (adminId) => { try { return adminRoleOf ? adminRoleOf(adminId) : 'admin' } catch { return '' } }

  // ── 1) Mərkəzi jurnal qarmağı ──
  function record(req, res) {
    const a = req.adminUser
    if (!a || a.id == null) return
    if (res.statusCode < 200 || res.statusCode >= 400) return
    const info = classify(req.method, String(req.originalUrl || req.url || '').split('?')[0])
    if (!info) return
    const extra = res.locals && res.locals.audit && typeof res.locals.audit === 'object' ? res.locals.audit : {}
    const summary = { ...summarize(info, req.body, res.locals && res.locals.__auditBody), ...(extra.summary || {}) }
    const targetId = clip(String(extra.targetId || info.targetId || responseId(res.locals && res.locals.__auditBody) || ''), 80)
    st.insAudit.run(now(), a.id, a.siteUserId ?? null, roleOf(a.id) || '', req.method, info.action, info.category,
      clip(String(extra.targetType || info.targetType || ''), 40), targetId, stringifySummary(summary), res.statusCode)
  }
  function auditMiddleware(req, res, next) {
    if (!MUTATING.has(req.method) || !String(req.originalUrl || req.url || '').startsWith('/api/')) return next()
    const origJson = res.json.bind(res)
    res.json = (body) => { res.locals.__auditBody = body; return origJson(body) }
    const origEnd = res.end
    let done = false
    res.end = function auditEnd(...args) {
      if (!done) {
        done = true
        try { record(req, res) } catch (e) { log.error('admin audit:', e && e.message) }
      }
      return origEnd.apply(this, args)
    }
    next()
  }

  // ── 4) Panel sessiyaları: son görülmə + IP etiketi (yaddaşda; IP özü yox) ──
  const seenMap = new Map()   // sessiya heşi → { at, ipTag }
  const salt = crypto.randomBytes(16)
  const ipTagOf = (req) => crypto.createHmac('sha256', salt).update(String((req && req.ip) || '')).digest('base64url').slice(0, 8)
  function seen(req, r) {
    if (!r || typeof r.sessionHash !== 'string') return
    req.adminSessionHash = r.sessionHash
    if (seenMap.size > 5000) seenMap.clear()
    seenMap.set(r.sessionHash, { at: now(), ipTag: ipTagOf(req) })
  }

  // ── 2) Uğursuz girişlər ──
  const labels = new Map()    // limiter açarı → { userId } | { mask }
  const writeLim = auth.createFailureLimiter({ max: 30, windowMs: 60000 })
  const globalLim = auth.createFailureLimiter({ max: 600, windowMs: 60000 })
  const uaLabel = (req) => { try { return require('./users').uaLabel(req.headers['user-agent']) } catch { return '' } }
  /** users.js hooks.loginFailed: { userId?, email?, ipTag?, emailKey?, method, reason } */
  function recordFailure(req, f = {}) {
    try {
      const method = FAIL_METHODS.has(f.method) ? f.method : 'password'
      const reason = FAIL_REASONS.has(f.reason) ? f.reason : 'invalid'
      const userId = Number.isSafeInteger(f.userId) && f.userId > 0 ? f.userId : null
      const mask = userId ? '' : maskEmail(f.email)
      if (typeof f.emailKey === 'string' && f.emailKey) {
        if (labels.size > 5000) labels.clear()
        labels.set(f.emailKey, userId ? { userId } : { mask })
      }
      const ipTag = typeof f.ipTag === 'string' && /^[A-Za-z0-9_-]{4,22}$/.test(f.ipTag) ? f.ipTag.slice(0, 8) : ipTagOf(req)
      const t = now()
      if (writeLim.blocked('w:' + ipTag, t) || globalLim.blocked('all', t)) return
      writeLim.fail('w:' + ipTag, t); globalLim.fail('all', t)
      st.insFail.run(t, userId, mask, ipTag, uaLabel(req).slice(0, 60), method, reason)
    } catch (e) { log.error('login failure log:', e && e.message) }
  }

  // ── 3) Bloklananlar (yaddaşdaxili limitlərin görüntüsü) ──
  const sourcesOf = () => { try { return (opts.limiters && opts.limiters()) || {} } catch { return {} } }
  function blockLabel(kind, key) {
    if (kind === 'ip') {
      const tail = key.slice(key.lastIndexOf(':') + 1)
      return { label: `IP #${tail.slice(0, 8)}`, ipTag: tail.slice(0, 8) }
    }
    let m = /^user:(\d+)$/.exec(key)
    if (m) { const u = st.userEmail.get(Number(m[1])); return { label: u && u.email ? u.email : `#${m[1]}`, userId: Number(m[1]) } }
    m = /^admin:(\d+)$/.exec(key)
    if (m) return { label: `admin #${m[1]}` }
    const l = labels.get(key)
    if (l && l.userId) { const u = st.userEmail.get(l.userId); return { label: u && u.email ? u.email : `#${l.userId}`, userId: l.userId } }
    if (l && l.mask) return { label: l.mask }
    return { label: '***' }
  }
  function listBlocks() {
    const t = now()
    const out = []
    for (const [source, s] of Object.entries(sourcesOf())) {
      if (!s || !s.limiter || typeof s.limiter.blockedEntries !== 'function') continue
      for (const e of s.limiter.blockedEntries(t)) {
        out.push({ source, kind: s.kind === 'ip' ? 'ip' : 'account', key: e.key, attempts: e.n, until: e.resetAt, ...blockLabel(s.kind, e.key) })
      }
    }
    return out.sort((a, b) => b.until - a.until).slice(0, 500)
  }

  // ── Jurnal siyahısı (admin_audit ∪ role_audit) ──
  const likeEsc = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c)
  const FROM = `FROM (
      SELECT 'a' AS src, x.id, x.at, 'admin' AS actor_kind, x.actor_id, x.actor_role, x.action, x.category,
        x.target_type, x.target_id, x.summary
      FROM admin_audit x
      UNION ALL
      SELECT 'r', r.id, r.at, r.actor_kind, r.actor_id,
        CASE WHEN r.actor_kind = 'script' THEN 'script' ELSE COALESCE((SELECT ar.role FROM admin_roles ar WHERE ar.admin_id = r.actor_id), 'admin') END,
        'users.' || r.action, 'users', r.target_kind, CAST(r.target_user_id AS TEXT),
        json_object('from', r.old_role, 'to', r.new_role)
      FROM role_audit r
    ) e
    LEFT JOIN admins a ON e.actor_kind = 'admin' AND a.id = e.actor_id
    LEFT JOIN admin_sso_links l ON e.actor_kind = 'admin' AND l.admin_id = e.actor_id
    LEFT JOIN users u ON u.id = l.user_id
    LEFT JOIN users tu ON e.target_type = 'user' AND tu.id = CAST(e.target_id AS INTEGER)`
  const shadowRe = /^site-user-\d+@sso\.invalid$/i
  const actorEmail = (r) => r.u_email || (r.a_email && !shadowRe.test(r.a_email) ? r.a_email : null)

  function parseDay(s, endOfDay) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
    const t = Date.parse(s + 'T00:00:00Z')
    return Number.isFinite(t) ? t + (endOfDay ? DAY : 0) : null
  }
  /** q: { page, actor, category, days, from, to, q }; viewer: { adminId, role } */
  function listAudit(q = {}, viewer = {}) {
    const where = []
    const args = []
    if (viewer.role !== 'superadmin') {
      where.push("(e.actor_kind = 'admin' AND (e.actor_id = ? OR e.actor_role = 'editor'))")
      args.push(viewer.adminId ?? -1)
    }
    const visWhere = where.slice(), visArgs = args.slice()
    if (q.actor === 'script') where.push("e.actor_kind = 'script'")
    else if (typeof q.actor === 'string' && /^\d{1,12}$/.test(q.actor)) { where.push("e.actor_kind = 'admin' AND e.actor_id = ?"); args.push(Number(q.actor)) }
    if (CATEGORIES.includes(q.category)) { where.push('e.category = ?'); args.push(q.category) }
    const days = Number(q.days)
    const from = parseDay(q.from, false), to = parseDay(q.to, true)
    if ([1, 7, 30, 90, 180].includes(days)) { where.push('e.at >= ?'); args.push(now() - days * DAY) }
    if (from != null) { where.push('e.at >= ?'); args.push(from) }
    if (to != null) { where.push('e.at < ?'); args.push(to) }
    const text = typeof q.q === 'string' ? cleanText(q.q).slice(0, 80) : ''
    if (text) {
      const like = '%' + likeEsc(text) + '%'
      where.push("(e.action LIKE ? ESCAPE '\\' OR e.target_id LIKE ? ESCAPE '\\' OR e.summary LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\' OR a.email LIKE ? ESCAPE '\\' OR tu.email LIKE ? ESCAPE '\\')")
      args.push(like, like, like, like, like, like)
    }
    const W = where.length ? 'WHERE ' + where.join(' AND ') : ''
    const page = Math.max(1, Math.min(10000, Math.floor(Number(q.page)) || 1))
    const total = raw.prepare(`SELECT COUNT(*) AS n ${FROM} ${W}`).get(...args).n
    const rows = raw.prepare(`SELECT e.*, u.email AS u_email, a.email AS a_email, l.user_id AS actor_user, tu.email AS target_email
      ${FROM} ${W} ORDER BY e.at DESC, e.src, e.id DESC LIMIT ? OFFSET ?`).all(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE)
    const VW = visWhere.length ? 'WHERE ' + visWhere.join(' AND ') : ''
    const actors = raw.prepare(`SELECT e.actor_kind, e.actor_id, MAX(e.actor_role) AS role, MAX(u.email) AS u_email, MAX(a.email) AS a_email, MAX(e.at) AS last
      ${FROM} ${VW} GROUP BY e.actor_kind, e.actor_id ORDER BY last DESC LIMIT 200`).all(...visArgs)
    const parse = (s) => { if (!s) return {}; try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : {} } catch { return {} } }
    return {
      page, pageSize: PAGE_SIZE, total,
      entries: rows.map((r) => ({
        id: `${r.src}${r.id}`, source: r.src === 'r' ? 'role' : 'audit', at: r.at,
        actorKind: r.actor_kind, actorId: r.actor_id ?? null, actorRole: r.actor_role || null, actorEmail: actorEmail(r),
        actorDeleted: r.actor_kind === 'admin' && r.actor_id != null && !r.u_email && !r.a_email,
        action: r.action, category: r.category, targetType: r.target_type || '', targetId: r.target_id || '',
        targetEmail: r.target_email || null, summary: parse(r.summary),
      })),
      actors: actors.map((r) => ({ id: r.actor_kind === 'script' ? 'script' : String(r.actor_id), kind: r.actor_kind, role: r.role || null, email: actorEmail(r) })),
      categories: CATEGORIES,
    }
  }

  function listFailures(q = {}) {
    const where = []
    const args = []
    const days = Number(q.days)
    where.push('f.at >= ?'); args.push(now() - ([1, 7, 30].includes(days) ? days : 30) * DAY)
    const text = typeof q.q === 'string' ? cleanText(q.q).slice(0, 80) : ''
    if (text) {
      const like = '%' + likeEsc(text) + '%'
      where.push("(u.email LIKE ? ESCAPE '\\' OR f.account LIKE ? ESCAPE '\\' OR f.ip_tag = ?)"); args.push(like, like, text)
    }
    if (q.known === '1') where.push('f.user_id IS NOT NULL')
    else if (q.known === '0') where.push('f.user_id IS NULL')
    const W = 'WHERE ' + where.join(' AND ')
    const page = Math.max(1, Math.min(10000, Math.floor(Number(q.page)) || 1))
    const base = 'FROM login_failures f LEFT JOIN users u ON u.id = f.user_id'
    const total = raw.prepare(`SELECT COUNT(*) AS n ${base} ${W}`).get(...args).n
    const rows = raw.prepare(`SELECT f.*, u.email AS email ${base} ${W} ORDER BY f.id DESC LIMIT ? OFFSET ?`).all(...args, PAGE_SIZE, (page - 1) * PAGE_SIZE)
    return {
      page, pageSize: PAGE_SIZE, total,
      entries: rows.map((r) => ({
        id: r.id, at: r.at, account: r.user_id ? (r.email || `#${r.user_id}`) : (r.account || '***'), known: r.user_id != null,
        ipTag: r.ip_tag, device: r.ua || '', method: r.method, reason: r.reason,
      })),
    }
  }

  function listSessions(viewer) {
    const t = now()
    const TTL = require('./users').SESSION_TTL_MS
    const rows = viewer.role === 'superadmin' ? st.sessionsAll.all(t) : (viewer.userId ? st.sessionsOf.all(viewer.userId, t) : [])
    return rows.filter((s) => PANEL_ROLES.includes(s.role)).map((s) => {
      const m = seenMap.get(s.id_hash)
      return {
        id: s.id_hash.slice(0, 16), userId: s.user_id, email: s.email, role: s.role, device: s.ua || '',
        createdAt: s.created_at, lastSeenAt: Math.max(m ? m.at : 0, s.expires_at - TTL), ipTag: m ? m.ipTag : null,
        current: s.id_hash === viewer.sessionHash,
      }
    })
  }

  function purge(t = now()) {
    try {
      st.purgeAudit.run(t - AUDIT_KEEP_MS)
      st.purgeFail.run(t - FAILURE_KEEP_MS)
      st.capFail.run()
    } catch (e) { log.error('admin security purge:', e && e.message) }
  }

  /** /api/admin/audit, /api/admin/security/* */
  function router({ requireAdmin }) {
    const r = express.Router()
    const json = express.json({ limit: '2kb' })
    const err = (res, status, code) => res.status(status).json({ error: code, code })
    const gate = (min) => (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      if (!req.adminUser || req.adminUser.via !== 'session') return err(res, 403, 'session_required')
      const role = roleOf(req.adminUser.id)
      if ((PANEL_RANK[role] || 0) < PANEL_RANK[min]) return err(res, 403, min === 'superadmin' ? 'superadmin_required' : 'forbidden')
      req.adminRole = role
      next()
    }
    const str = (v) => (typeof v === 'string' ? v.slice(0, 120) : '')
    const viewerOf = (req) => ({ adminId: req.adminUser.id, role: req.adminRole, userId: req.adminUser.siteUserId || null, sessionHash: req.adminSessionHash || null })

    r.get('/admin/audit', requireAdmin, gate('admin'), (req, res) => {
      const qs = req.query || {}
      res.json(listAudit({ page: qs.page, actor: str(qs.actor), category: str(qs.category), days: str(qs.days), from: str(qs.from), to: str(qs.to), q: str(qs.q) }, viewerOf(req)))
    })
    r.get('/admin/security/failures', requireAdmin, gate('admin'), (req, res) => {
      const qs = req.query || {}
      res.json(listFailures({ page: qs.page, days: str(qs.days), q: str(qs.q), known: str(qs.known) }))
    })
    r.get('/admin/security/blocks', requireAdmin, gate('admin'), (req, res) => {
      res.json({ blocks: listBlocks(), canUnblock: req.adminRole === 'superadmin' })
    })
    r.post('/admin/security/unblock', requireAdmin, gate('superadmin'), json, (req, res) => {
      const b = req.body && typeof req.body === 'object' ? req.body : {}
      const src = typeof b.source === 'string' ? sourcesOf()[b.source] : null
      if (!src || !Object.prototype.hasOwnProperty.call(sourcesOf(), b.source) || typeof b.key !== 'string' || !/^[A-Za-z0-9:_-]{1,100}$/.test(b.key)) return err(res, 400, 'bad_request')
      const e = src.limiter.blockedEntries(now()).find((x) => x.key === b.key)
      if (!e) return err(res, 404, 'not_blocked')
      src.limiter.reset(b.key)
      const lb = blockLabel(src.kind, b.key)
      res.locals.audit = { targetType: src.kind === 'ip' ? 'ip' : 'account', targetId: lb.userId ? `user:${lb.userId}` : (lb.ipTag ? `ip:${lb.ipTag}` : ''), summary: { source: b.source } }
      res.json({ ok: true })
    })
    r.get('/admin/security/sessions', requireAdmin, gate('admin'), (req, res) => {
      const v = viewerOf(req)
      res.json({ sessions: listSessions(v), scope: v.role === 'superadmin' ? 'all' : 'own', canRevokeOthers: v.role === 'superadmin', siteAccount: Boolean(v.userId) })
    })
    r.post('/admin/security/sessions/revoke', requireAdmin, gate('admin'), json, (req, res) => {
      const b = req.body && typeof req.body === 'object' ? req.body : {}
      const v = viewerOf(req)
      if (!Number.isSafeInteger(b.userId) || b.userId < 1 || typeof b.id !== 'string' || !/^[0-9a-f]{16}$/.test(b.id)) return err(res, 400, 'bad_request')
      if (v.role !== 'superadmin' && b.userId !== v.userId) return err(res, 403, 'superadmin_required')
      const target = st.userEmail.get(b.userId)
      if (!target || !PANEL_ROLES.includes(target.role)) return err(res, 404, 'not_found')
      const s = st.sessionByPrefix.get(b.userId, b.id, now())
      if (!s) return err(res, 404, 'not_found')
      const current = s.id_hash === v.sessionHash
      if (current && b.confirmCurrent !== true) return err(res, 409, 'confirm_current')
      st.delSession.run(s.id_hash)
      seenMap.delete(s.id_hash)
      if (current) res.append('Set-Cookie', `${require('./users').USER_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`)
      res.locals.audit = { targetType: 'session', targetId: `user:${b.userId}`, summary: { current } }
      res.json({ ok: true, current })
    })
    r.post('/admin/security/sessions/revoke-others', requireAdmin, gate('admin'), json, (req, res) => {
      const v = viewerOf(req)
      if (!v.userId || !v.sessionHash) return err(res, 403, 'site_account_required')
      const n = usersStore.revokeOtherSessions(v.userId, v.sessionHash)
      res.locals.audit = { targetType: 'session', targetId: `user:${v.userId}` }
      res.json({ ok: true, revoked: n })
    })
    return r
  }

  return {
    SCHEMA, auditMiddleware, router, seen, recordFailure, purge, listAudit, listFailures, listBlocks, listSessions,
    // "Mənim məlumatlarım" (server/security.js sources) — IP etiketi və başqasının məlumatı yoxdur
    exportUser(userId) {
      const fails = st.failOfUser.all(userId)
      const acts = st.auditOfUser.all(userId)
      if (!fails.length && !acts.length) return null
      return {
        failedSignIns: fails.map((f) => ({ at: new Date(f.at).toISOString(), method: f.method, reason: f.reason, device: f.ua })),
        adminActions: acts.map((x) => ({ at: new Date(x.at).toISOString(), action: x.action, category: x.category, targetType: x.target_type, targetId: x.target_id })),
      }
    },
    summaryUser(userId) {
      const f = st.failCountOfUser.get(userId).n, a = st.auditCountOfUser.get(userId).n
      return f || a ? { failedSignIns: f, adminActions: a } : null
    },
    /** Hesab silinir: uğursuz girişlər CASCADE; jurnalda kimliyə keçid (actor_user_id) silinir */
    deleteUserData(userId) { st.forgetActor.run(userId) },
  }
}

module.exports = { SCHEMA, CATEGORIES, AUDIT_KEEP_MS, FAILURE_KEEP_MS, classify, summarize, maskEmail, createAdminSecurity }
