// ═══════════════════════════════════════════════════════════════════════
// İstifadəçi hesabları + rollar — admin panelindən AYRI (docs/USER-ACCOUNTS.md)
//
// • Giriş yolları: e-poçt + şifrə (scrypt, server/auth.js), passkey (WebAuthn,
//   @simplewebauthn/server), Google ("Sign in with Google" ID tokeni — SDK-sız,
//   JWKS + node:crypto ilə yoxlanır).
// • Sessiya: təsadüfi 32 bayt → cookie __Host-mcc_user (HttpOnly; Secure;
//   SameSite=Strict); DB-də yalnız SHA-256. 30 gün, sürüşən (gündə bir uzadılır).
// • CSRF: auth.js-dəki kimi — vəziyyət dəyişən hər sorğuda Origin (varsa)
//   icazəli olmalı VƏ X-Requested-With başlığı olmalıdır.
// • Məxfilik: IP saxlanmır (rate-limit yaddaşda, duzlu heşlə); user-agent yox,
//   yalnız kobud etiket ("Chrome · Android"). Giriş və şifrə bərpası e-poçtun bazada
//   olub-olmadığını açmır (forgot həmişə 200, login eyni 401 + saxta heş). QEYDİYYAT
//   isə AÇIR — qəbul edilmiş risk (sahibin qərarı D2, 2026-11-18): yeni e-poçt → 201 +
//   sessiya cookie-si, mövcud e-poçt → 202 { checkEmail } cookie-siz (+ sahibinə
//   xəbərdarlıq məktubu). Bunu gizlətmək yalnız "əvvəl e-poçt, sonra sessiya" qeydiyyatı
//   ilə mümkündür; sui-istifadəni register limiti (IP üzrə saatda 10) məhdudlaşdırır.
// • Rollar: user < mosque_rep < editor < admin < superadmin.
//   superadmin HTTP ilə HEÇ VAXT verilmir/alınmır — yalnız server skripti
//   (scripts/admin-user.js). admin-i yalnız superadmin verir/alır. Öz rolunu
//   heç kim dəyişə bilməz. Hər dəyişiklik role_audit-ə yazılır.
// • Admin paneli hesabları (admins) ayrıdır; onların rolu admin_roles-dadır
//   (sətir yoxdursa 'admin'). İstifadəçi idarəsi yalnız admin/superadmin üçün.
// • Cədvəllər MİQRASİYASIZ (CREATE TABLE IF NOT EXISTS, user_version artmır):
//   köhnə kod bu cədvəllərə toxunmur — geri qaytarma pozulmur (2026-11-04 dərsi).
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')
const express = require('express')
const auth = require('./auth')
const { ipPrefix } = require('./ipKey')
// Admin siyahısı üçün sayt dili / xoş gəldin / imtina cədvəlləri — eyni sxem mənbəyi (miqrasiyasız)
const { SCHEMA: WELCOME_SCHEMA } = require('./welcome')
// Admin siyahısında "göndərilən məktublar" (campaign_sends) — cədvəllər mailCampaigns.js ilə eyni mənbədən (CREATE TABLE IF NOT EXISTS)
const { OPTOUT_SCHEMA, SCHEMA: MAIL_SCHEMA } = require('./mailCampaigns')

const USER_COOKIE = '__Host-mcc_user'
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000
const RENEW_EVERY_MS = 24 * 3600 * 1000
const MIN_PASSWORD = 10
const MAX_PASSWORD = auth.MAX_PASSWORD
const VERIFY_TTL_MS = 24 * 3600 * 1000
const RESET_TTL_MS = 3600 * 1000
const CHALLENGE_TTL_MS = 5 * 60 * 1000
const FRESH_SESSION_MS = 10 * 60 * 1000   // şifrəsiz hesab: passkey əlavə etmək üçün təzə giriş
const MAX_PASSKEYS = 20
const MAX_SESSIONS = 50
const MAX_NAME = 60
const PAGE_SIZE = 50
// Admin istifadəçi siyahısı — sıralama sütunları (allowlist; SQL-ə yalnız bunlar düşür)
const ADMIN_SORT = {
  id: 'u.id', created: 'u.created_at', lastLogin: 'COALESCE(u.last_login_at, 0)', email: 'u.email COLLATE NOCASE',
  name: 'u.display_name COLLATE NOCASE', lang: "COALESCE(up.lang, '')", mails: 'mail_count',
}
// Adminin bu istifadəçiyə göndərdiyi (poçt xidmətinin qəbul etdiyi) məktubların sayı — campaign_sends (server/mailCampaigns.js)
const MAIL_COUNT = `(SELECT COUNT(*) FROM campaign_sends cs WHERE cs.user_id = u.id AND cs.status = 'sent')`
const ADMIN_COLS = `u.id, u.email, u.email_verified, u.display_name, u.role, u.mosque_id, u.disabled, u.created_at, u.last_login_at,
  up.lang AS site_lang, ws.sent_at AS welcome_at, o.at AS optout_at, ${MAIL_COUNT} AS mail_count`
// Admin siyahısının dövr filtrləri (gün) — allowlist
const ADMIN_PERIODS = { '1': 1, '7': 7, '30': 30, '90': 90, '365': 365 }
const DAY_MS = 86400e3
const ADMIN_FROM = `FROM users u LEFT JOIN user_prefs up ON up.user_id = u.id LEFT JOIN welcome_sent ws ON ws.user_id = u.id
  LEFT JOIN email_optout o ON o.user_id = u.id`

/**
 * Admin siyahısının süzgəcləri → { where, args, key }. Hər dəyər allowlist-dən keçir; SQL-ə yalnız sabit
 * fraqmentlər düşür, istifadəçi mətni HƏMİŞƏ parametrdir. key — hazırlanmış sorğunun keşi üçün.
 *   q (e-poçt/ad) · verified '1'|'0' · lang (sayt dili | 'none') · role (ROLES) · joined / active (ADMIN_PERIODS gün;
 *   active 'never' — heç daxil olmayıb, 'idle' — 90 gündən çox girməyib) · status 'blocked'|'optout'|'mailable' · mailed '1'|'0'
 */
function adminFilter({ q = '', verified = '', lang = '', role = '', joined = '', active = '', status = '', mailed = '' } = {}, now = Date.now()) {
  const w = [], args = [], key = []
  const term = typeof q === 'string' ? q.trim().slice(0, 100) : ''
  if (term) {
    const like = '%' + term.replace(/[\\%_]/g, (c) => '\\' + c) + '%'
    w.push("(u.email LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\')"); args.push(like, like); key.push('q')
  }
  const ver = verified === '1' || verified === 1 || verified === true ? 1 : verified === '0' || verified === 0 || verified === false ? 0 : null
  if (ver != null) { w.push('u.email_verified = ?'); args.push(ver); key.push('v') }
  if (lang === 'none') { w.push('up.lang IS NULL'); key.push('ln') } else if (typeof lang === 'string' && /^[a-z]{2,3}$/.test(lang)) { w.push('up.lang = ?'); args.push(lang); key.push('l') }
  if (typeof role === 'string' && ROLES.includes(role)) { w.push('u.role = ?'); args.push(role); key.push('r') }
  if (Object.hasOwn(ADMIN_PERIODS, joined)) { w.push('u.created_at >= ?'); args.push(now - ADMIN_PERIODS[joined] * DAY_MS); key.push('j') }
  if (active === 'never') { w.push('u.last_login_at IS NULL'); key.push('an') } else if (active === 'idle') { w.push('(u.last_login_at IS NULL OR u.last_login_at < ?)'); args.push(now - 90 * DAY_MS); key.push('ai') } else if (Object.hasOwn(ADMIN_PERIODS, active)) { w.push('u.last_login_at >= ?'); args.push(now - ADMIN_PERIODS[active] * DAY_MS); key.push('a') }
  if (status === 'blocked') { w.push('u.disabled = 1'); key.push('sb') } else if (status === 'optout') { w.push('o.user_id IS NOT NULL'); key.push('so') } else if (status === 'mailable') {
    // mailCampaigns.js-in ELIGIBLE qaydası ilə eyni
    w.push("u.email_verified = 1 AND u.disabled = 0 AND u.email IS NOT NULL AND u.email <> '' AND o.user_id IS NULL"); key.push('sm')
  }
  if (mailed === '1') { w.push(`${MAIL_COUNT} > 0`); key.push('m1') } else if (mailed === '0') { w.push(`${MAIL_COUNT} = 0`); key.push('m0') }
  return { where: w.length ? `WHERE ${w.join(' AND ')}` : '', args, key: key.join(',') }
}
/** Admin siyahısının bir sətri (ADMIN_COLS) → cavab obyekti */
const adminRowOut = (u) => ({
  id: u.id, email: u.email, emailVerified: u.email_verified === 1, displayName: u.display_name,
  role: u.role, mosqueId: u.mosque_id || null, disabled: u.disabled === 1,
  createdAt: u.created_at, lastLoginAt: u.last_login_at ?? null,
  siteLang: u.site_lang || null, welcomeSentAt: u.welcome_at ?? null, emailOptOut: u.optout_at != null,
  mailCount: u.mail_count || 0,
})

const ROLES = ['user', 'mosque_rep', 'editor', 'admin', 'superadmin']
const ADMIN_PANEL_ROLES = ['editor', 'admin', 'superadmin']
const rank = (r) => ROLES.indexOf(r)
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/
const B64U_RE = /^[A-Za-z0-9_-]+$/
const MOSQUE_RE = /^[A-Za-z0-9_-]{1,64}$/
const MAIL_LANGS = ['az', 'en', 'ru', 'tr', 'ar']

// Ən çox yayılmış şifrələr (kiçik hərflə). Sonundakı rəqəm/simvollar atılıb da yoxlanır
// ("password123!" → "password"), ona görə qısa kökləri də saxlayırıq.
const COMMON_PASSWORDS = new Set([
  'password', 'passw0rd', 'p@ssword', 'p@ssw0rd', 'qwerty', 'qwertyuiop', 'qwertyuiop[]', 'asdfghjkl', 'zxcvbnm', 'azerty',
  'abc', 'abcdef', 'abcdefgh', 'abcdefghij', 'abcd', 'iloveyou', 'letmein', 'welcome', 'admin', 'administrator', 'monkey',
  'dragon', 'football', 'baseball', 'superman', 'batman', 'starwars', 'sunshine', 'princess', 'shadow', 'master', 'trustno',
  'whatever', 'freedom', 'michael', 'jennifer', 'charlie', 'login', 'hello', 'secret', 'changeme', 'default', 'computer',
  'internet', 'google', 'facebook', 'instagram', 'samsung', 'iphone', 'muslims', 'muslimscc', 'muslims.cc', 'muslim',
  'islam', 'allah', 'allahuakbar', 'bismillah', 'mashallah', 'inshallah', 'alhamdulillah', 'subhanallah', 'mohammed',
  'muhammad', 'mehemmed', 'azerbaijan', 'azerbaycan', 'baku', 'baki', 'turkiye', 'istanbul', 'parol', 'sifre', 'şifre',
  'şifrə', 'пароль', 'йцукен', 'qwerty123', '1q2w3e4r', '1q2w3e4r5t', '1qaz2wsx', 'zaq12wsx', 'q1w2e3r4', 'a1b2c3d4',
  '123qwe', 'qweasdzxc', 'asdasd', 'aaaaaa', 'qazwsx', 'passport', 'test', 'testtest', 'guest', 'user', 'love', 'lovely',
])
function weakPassword(pw, email = '') {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD || pw.length > MAX_PASSWORD) return true
  const low = pw.normalize('NFKC').toLowerCase()
  if (COMMON_PASSWORDS.has(low)) return true
  const stem = low.replace(/[\d\W_]+$/u, '').replace(/^[\d\W_]+/u, '')
  if (!stem || COMMON_PASSWORDS.has(stem)) return true                     // yalnız rəqəm/simvol və ya ümumi kök
  if (/^(.)\1+$/u.test(low)) return true                                     // aaaaaaaaaa
  if ('01234567890123456789'.includes(low) || '98765432109876543210'.includes(low)) return true
  if ('qwertyuiopasdfghjklzxcvbnm'.includes(low)) return true
  if (new Set(low).size < 4) return true                                     // abababababab
  const e = auth.normEmail(email)
  if (e && (low === e || low === e.split('@')[0])) return true
  return false
}

const cleanName = (v) => {
  if (v == null) return ''
  if (typeof v !== 'string') return null
  const s = v.normalize('NFC').replace(/[\p{Cc}‪-‮⁦-⁩]/gu, '').replace(/\s+/g, ' ').trim()
  return [...s].length <= MAX_NAME ? s : null
}
const mailLang = (l) => (MAIL_LANGS.includes(l) ? l : (l == null ? 'az' : 'en'))

/** Tam user-agent saxlanmır — yalnız "Brauzer · Sistem" etiketi. */
function uaLabel(ua) {
  if (typeof ua !== 'string' || !ua) return ''
  const b = /Edg(e|A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const o = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /CrOS/.test(ua) ? 'ChromeOS'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : ''
  return o ? `${b} · ${o}` : b
}

// ─── Sxem (miqrasiyasız, yalnız əlavə) ────────────────────────────────
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  email          TEXT UNIQUE COLLATE NOCASE,
  email_verified INTEGER NOT NULL DEFAULT 0,
  pass_hash      TEXT,
  display_name   TEXT NOT NULL DEFAULT '',
  role           TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','mosque_rep','editor','admin','superadmin')),
  mosque_id      TEXT,
  disabled       INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  last_login_at  INTEGER
);
CREATE TABLE IF NOT EXISTS user_sessions (
  id_hash    TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  ua         TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS user_sessions_by_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS user_sessions_by_expiry ON user_sessions(expires_at);
CREATE TABLE IF NOT EXISTS user_passkeys (
  id           TEXT PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key   BLOB NOT NULL,
  counter      INTEGER NOT NULL DEFAULT 0,
  transports   TEXT NOT NULL DEFAULT '[]',
  name         TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL,
  last_used_at INTEGER
);
CREATE INDEX IF NOT EXISTS user_passkeys_by_user ON user_passkeys(user_id);
CREATE TABLE IF NOT EXISTS user_oauth (
  provider   TEXT NOT NULL,
  subject    TEXT NOT NULL,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (provider, subject)
);
CREATE INDEX IF NOT EXISTS user_oauth_by_user ON user_oauth(user_id);
CREATE TABLE IF NOT EXISTS user_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('verify','reset')),
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS user_tokens_by_user ON user_tokens(user_id);
CREATE TABLE IF NOT EXISTS role_audit (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_kind     TEXT NOT NULL CHECK (actor_kind IN ('admin','script')),
  actor_id       INTEGER,
  target_kind    TEXT NOT NULL DEFAULT 'user' CHECK (target_kind IN ('user','admin')),
  target_user_id INTEGER NOT NULL,
  action         TEXT NOT NULL DEFAULT 'role' CHECK (action IN ('role','disable','enable')),
  old_role       TEXT,
  new_role       TEXT,
  at             INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS role_audit_by_at ON role_audit(at DESC);
CREATE TABLE IF NOT EXISTS admin_roles (
  admin_id INTEGER PRIMARY KEY REFERENCES admins(id) ON DELETE CASCADE,
  role     TEXT NOT NULL CHECK (role IN ('superadmin','admin','editor'))
);
`

/** WebAuthn "user handle" — PII deyil, istifadəçiyə sabit 16 bayt. */
const userHandle = (userId) => crypto.createHash('sha256').update(`muslims.cc/webauthn-user/${userId}`).digest().subarray(0, 16)

// ─── DB əməliyyatları ─────────────────────────────────────────────────
function createUsersStore(db) {
  const raw = db.raw || db
  raw.exec(SCHEMA)
  raw.exec(WELCOME_SCHEMA)
  raw.exec(OPTOUT_SCHEMA)
  raw.exec(MAIL_SCHEMA)
  // Kampaniyanın növü (bir nəfərə / seçilmişlərə / hamıya) campaign_audit-dədir — istifadəçi kartı üçün indeks (əlavə, miqrasiyasız)
  raw.exec('CREATE INDEX IF NOT EXISTS campaign_audit_by_campaign ON campaign_audit(campaign_id, action);')
  const tx = db.tx || ((fn) => fn())
  const p = (sql) => raw.prepare(sql)
  const st = {
    byEmail: p('SELECT * FROM users WHERE email = ?'),
    byId: p('SELECT * FROM users WHERE id = ?'),
    insert: p(`INSERT INTO users (email, email_verified, pass_hash, display_name, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'user', ?, ?)`),
    setPass: p('UPDATE users SET pass_hash = ?, updated_at = ? WHERE id = ?'),
    setVerified: p('UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?'),
    setName: p('UPDATE users SET display_name = ?, updated_at = ? WHERE id = ?'),
    setRole: p('UPDATE users SET role = ?, mosque_id = ?, updated_at = ? WHERE id = ?'),
    setDisabled: p('UPDATE users SET disabled = ?, updated_at = ? WHERE id = ?'),
    touchLogin: p('UPDATE users SET last_login_at = ? WHERE id = ?'),
    del: p('DELETE FROM users WHERE id = ?'),

    newSession: p('INSERT INTO user_sessions (id_hash, user_id, expires_at, created_at, ua) VALUES (?, ?, ?, ?, ?)'),
    session: p(`SELECT s.id_hash, s.user_id, s.expires_at, u.* FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?`),
    renew: p('UPDATE user_sessions SET expires_at = ? WHERE id_hash = ?'),
    delSession: p('DELETE FROM user_sessions WHERE id_hash = ?'),
    delSessionsOf: p('DELETE FROM user_sessions WHERE user_id = ?'),
    delOtherSessions: p('DELETE FROM user_sessions WHERE user_id = ? AND id_hash <> ?'),
    sessionsOf: p('SELECT id_hash, expires_at, created_at, ua FROM user_sessions WHERE user_id = ? AND expires_at > ? ORDER BY expires_at DESC'),
    trimSessions: p(`DELETE FROM user_sessions WHERE user_id = ? AND id_hash NOT IN
      (SELECT id_hash FROM user_sessions WHERE user_id = ? ORDER BY expires_at DESC LIMIT ?)`),
    purgeSessions: p('DELETE FROM user_sessions WHERE expires_at <= ?'),

    newToken: p('INSERT INTO user_tokens (token_hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)'),
    token: p('SELECT user_id, kind, expires_at FROM user_tokens WHERE token_hash = ?'),
    delToken: p('DELETE FROM user_tokens WHERE token_hash = ?'),
    delTokensOf: p('DELETE FROM user_tokens WHERE user_id = ? AND kind = ?'),
    purgeTokens: p('DELETE FROM user_tokens WHERE expires_at <= ?'),

    passkeysOf: p('SELECT id, name, transports, created_at, last_used_at FROM user_passkeys WHERE user_id = ? ORDER BY created_at'),
    passkey: p('SELECT * FROM user_passkeys WHERE id = ?'),
    addPasskey: p(`INSERT INTO user_passkeys (id, user_id, public_key, counter, transports, name, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`),
    usePasskey: p('UPDATE user_passkeys SET counter = ?, last_used_at = ? WHERE id = ?'),
    delPasskey: p('DELETE FROM user_passkeys WHERE id = ? AND user_id = ?'),
    delPasskeysOf: p('DELETE FROM user_passkeys WHERE user_id = ?'),
    delOauthOf: p('DELETE FROM user_oauth WHERE user_id = ?'),
    countPasskeys: p('SELECT COUNT(*) AS n FROM user_passkeys WHERE user_id = ?'),

    oauth: p('SELECT user_id FROM user_oauth WHERE provider = ? AND subject = ?'),
    addOauth: p('INSERT INTO user_oauth (provider, subject, user_id, created_at) VALUES (?, ?, ?, ?)'),
    providersOf: p('SELECT DISTINCT provider FROM user_oauth WHERE user_id = ? ORDER BY provider'),

    audit: p(`INSERT INTO role_audit (actor_kind, actor_id, target_kind, target_user_id, action, old_role, new_role, at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`),
    auditList: p(`SELECT r.id, r.actor_kind, r.actor_id, a.email AS actor_email, r.target_kind, r.target_user_id,
      CASE r.target_kind WHEN 'user' THEN u.email ELSE ta.email END AS target_email,
      r.action, r.old_role, r.new_role, r.at
      FROM role_audit r
      LEFT JOIN admins a ON r.actor_kind = 'admin' AND a.id = r.actor_id
      LEFT JOIN users u ON r.target_kind = 'user' AND u.id = r.target_user_id
      LEFT JOIN admins ta ON r.target_kind = 'admin' AND ta.id = r.target_user_id
      ORDER BY r.id DESC LIMIT ? OFFSET ?`),

    adminRole: p('SELECT role FROM admin_roles WHERE admin_id = ?'),
    setAdminRole: p('INSERT INTO admin_roles (admin_id, role) VALUES (?, ?) ON CONFLICT(admin_id) DO UPDATE SET role = excluded.role'),
    adminByEmail: p('SELECT id, email FROM admins WHERE email = ?'),
    extras: p(`SELECT up.lang AS site_lang, ws.sent_at AS welcome_at, o.at AS optout_at, ${MAIL_COUNT} AS mail_count ${ADMIN_FROM} WHERE u.id = ?`),
    adminRow: p(`SELECT ${ADMIN_COLS} ${ADMIN_FROM} WHERE u.id = ?`),
    // İstifadəçiyə göndərilən admin məktubları (kampaniya sətirləri 180 gün saxlanır — mailCampaigns.js purge).
    // Növ (bir nəfər / seçilmişlər / hamı / sistem) — kampaniyanın "create" audit sətrindən
    mailsOf: p(`SELECT s.campaign_id, s.status, s.lang, s.attempts, s.updated_at, c.subject, c.content, c.created_at, c.recipient_count, c.status AS campaign_status,
      (SELECT a.detail FROM campaign_audit a WHERE a.campaign_id = s.campaign_id AND a.action = 'create' ORDER BY a.id LIMIT 1) AS detail
      FROM campaign_sends s JOIN campaigns c ON c.id = s.campaign_id WHERE s.user_id = ? ORDER BY s.campaign_id DESC LIMIT 100`),
    sessionCount: p('SELECT COUNT(*) AS n FROM user_sessions WHERE user_id = ? AND expires_at > ?'),
    passkeyCount: p('SELECT COUNT(*) AS n FROM user_passkeys WHERE user_id = ?'),
    facets: p(`SELECT COUNT(*) AS users, SUM(u.email_verified = 1) AS verified, COUNT(o.user_id) AS opted_out
      FROM users u LEFT JOIN email_optout o ON o.user_id = u.id`),
    langFacets: p(`SELECT up.lang AS lang, COUNT(*) AS n FROM users u LEFT JOIN user_prefs up ON up.user_id = u.id
      GROUP BY up.lang ORDER BY n DESC, lang LIMIT 60`),
  }
  const listCache = new Map()
  const sha = auth.sha256
  const newRandom = () => crypto.randomBytes(32).toString('base64url')
  const audit = (actorKind, actorId, targetKind, targetId, action, oldRole, newRole, now) =>
    st.audit.run(actorKind, actorId ?? null, targetKind, targetId, action, oldRole ?? null, newRole ?? null, now)

  return {
    ROLES,
    findByEmail: (email) => st.byEmail.get(auth.normEmail(email)) || null,
    byId: (id) => st.byId.get(id) || null,

    /** → user id. Mövcud e-poçtda Error('exists'). passHash — artıq hash-lənmiş (və ya null). */
    createUser({ email, passHash = null, displayName = '', emailVerified = false }, now = Date.now()) {
      const e = email == null ? null : auth.normEmail(email)
      if (e !== null && !auth.validEmail(e)) throw new Error('bad email')
      try {
        return Number(st.insert.run(e, emailVerified ? 1 : 0, passHash, displayName || '', now, now).lastInsertRowid)
      } catch (err) {
        if (/UNIQUE/i.test(String(err && err.message))) throw new Error('exists')
        throw err
      }
    },
    setPasswordHash: (id, hash, now = Date.now()) => st.setPass.run(hash, now, id).changes > 0,
    markVerified: (id, now = Date.now()) => st.setVerified.run(now, id).changes > 0,
    setDisplayName: (id, name, now = Date.now()) => st.setName.run(name, now, id).changes > 0,
    touchLogin: (id, now = Date.now()) => st.touchLogin.run(now, id),
    deleteUser: (id) => st.del.run(id).changes > 0,   // sessiyalar, passkey-lər, oauth, tokenlər — CASCADE

    // ── Sessiyalar ──
    createSession(userId, ua = '', now = Date.now()) {
      const token = newRandom()
      tx(() => {
        st.newSession.run(sha(token), userId, now + SESSION_TTL_MS, now, String(ua || '').slice(0, 60))
        st.trimSessions.run(userId, userId, MAX_SESSIONS)
      })
      return token
    },
    /** token → { user, renewed } | null. Vaxtı keçmiş və ya bloklanmış — null. Gündə bir uzadılır. */
    sessionUser(token, now = Date.now()) {
      if (typeof token !== 'string' || !TOKEN_RE.test(token)) return null
      const h = sha(token)
      const row = st.session.get(h)
      if (!row) return null
      if (row.expires_at <= now || row.disabled) { st.delSession.run(h); return null }
      let renewed = false
      if (row.expires_at - now < SESSION_TTL_MS - RENEW_EVERY_MS) { st.renew.run(now + SESSION_TTL_MS, h); renewed = true }
      const user = { ...row }
      delete user.id_hash; delete user.user_id; delete user.expires_at
      return { user, sessionHash: h, renewed }
    },
    destroySession: (token) => (typeof token === 'string' ? st.delSession.run(sha(token)).changes > 0 : false),
    revokeAllSessions: (userId) => st.delSessionsOf.run(userId).changes,
    revokeOtherSessions: (userId, keepHash) => st.delOtherSessions.run(userId, keepHash || '').changes,
    /** Sessiya siyahısı: id — id_hash-in ilk 16 simvolu (token deyil, tokenin heşinin hissəsi). */
    listSessions: (userId, currentHash, now = Date.now()) => st.sessionsOf.all(userId, now).map((s) => ({
      id: s.id_hash.slice(0, 16), label: s.ua || '', createdAt: s.created_at,
      lastSeenAt: s.expires_at - SESSION_TTL_MS, current: s.id_hash === currentHash,
    })),
    revokeSessionById(userId, id, now = Date.now()) {
      if (typeof id !== 'string' || !/^[0-9a-f]{16}$/.test(id)) return false
      const s = st.sessionsOf.all(userId, now).find((x) => x.id_hash.slice(0, 16) === id)
      return s ? st.delSession.run(s.id_hash).changes > 0 : false
    },
    purgeExpired: (now = Date.now()) => st.purgeSessions.run(now).changes + st.purgeTokens.run(now).changes,

    // ── Birdəfəlik tokenlər (verify | reset) ──
    createToken(userId, kind, now = Date.now()) {
      const token = newRandom()
      tx(() => {
        st.delTokensOf.run(userId, kind)                      // köhnə keçidlər etibarsız olsun
        st.newToken.run(sha(token), userId, kind, now + (kind === 'reset' ? RESET_TTL_MS : VERIFY_TTL_MS))
      })
      return token
    },
    /** Tokeni İSTİFADƏ ET (silinir). → user_id | null. */
    consumeToken(token, kind, now = Date.now()) {
      if (typeof token !== 'string' || !TOKEN_RE.test(token)) return null
      const h = sha(token)
      return tx(() => {
        const row = st.token.get(h)
        if (!row || row.kind !== kind) return null
        st.delToken.run(h)
        return row.expires_at > now ? row.user_id : null
      })
    },
    deleteTokensOf: (userId, kind) => st.delTokensOf.run(userId, kind).changes,

    // ── Passkey-lər ──
    listPasskeys: (userId) => st.passkeysOf.all(userId).map((k) => ({ id: k.id, name: k.name, createdAt: k.created_at, lastUsedAt: k.last_used_at ?? null })),
    passkeyRows: (userId) => st.passkeysOf.all(userId),
    getPasskey: (id) => st.passkey.get(id) || null,
    countPasskeys: (userId) => st.countPasskeys.get(userId).n,
    addPasskey({ id, userId, publicKey, counter = 0, transports = [], name = '' }, now = Date.now()) {
      st.addPasskey.run(id, userId, Buffer.from(publicKey), counter, JSON.stringify(transports || []), name, now)
    },
    usePasskey: (id, counter, now = Date.now()) => st.usePasskey.run(counter, now, id),
    /** Şifrədən başqa bütün giriş yolları (passkey, Google bağlantısı) — təsdiqlənməmiş hesabın bərpası */
    clearExtraLogins(userId) { st.delPasskeysOf.run(userId); st.delOauthOf.run(userId) },
    removePasskey: (userId, id) => st.delPasskey.run(id, userId).changes > 0,

    // ── OAuth ──
    oauthUser: (provider, subject) => { const r = st.oauth.get(provider, subject); return r ? r.user_id : null },
    linkOauth: (provider, subject, userId, now = Date.now()) => st.addOauth.run(provider, subject, userId, now),
    /** Yeni istifadəçi (e-poçt provayder tərəfindən təsdiqlənib) + bağlantı — bir tranzaksiyada. */
    createOauthUser(provider, subject, { email, displayName = '' }, now = Date.now()) {
      return tx(() => {
        const id = Number(st.insert.run(auth.normEmail(email), 1, null, displayName, now, now).lastInsertRowid)
        st.addOauth.run(provider, subject, id, now)
        return id
      })
    },
    providersOf: (userId) => st.providersOf.all(userId).map((r) => r.provider),

    // ── Rollar ──
    /** İstifadəçi rolunu dəyiş + audit (yoxlamalar çağırandadır). */
    setUserRole(userId, role, mosqueId, actor, now = Date.now()) {
      if (!ROLES.includes(role)) throw new Error('bad role')
      return tx(() => {
        const u = st.byId.get(userId)
        if (!u) return null
        const mid = role === 'mosque_rep' ? (mosqueId || u.mosque_id || null) : null
        st.setRole.run(role, mid, now, userId)
        audit(actor.kind, actor.id, 'user', userId, 'role', u.role, role, now)
        return st.byId.get(userId)
      })
    },
    setDisabled(userId, disabled, actor, now = Date.now()) {
      return tx(() => {
        const u = st.byId.get(userId)
        if (!u) return null
        st.setDisabled.run(disabled ? 1 : 0, now, userId)
        if (disabled) st.delSessionsOf.run(userId)
        audit(actor.kind, actor.id, 'user', userId, disabled ? 'disable' : 'enable', u.role, u.role, now)
        return st.byId.get(userId)
      })
    },
    /** Admin paneli hesabının rolu; admin_roles-da sətir yoxdursa 'admin'. */
    adminRole: (adminId) => { const r = adminId == null ? null : st.adminRole.get(adminId); return r ? r.role : 'admin' },
    /** YALNIZ skript üçün (HTTP-də yoxdur). */
    setAdminRole(adminEmail, role, now = Date.now()) {
      if (!ADMIN_PANEL_ROLES.includes(role)) throw new Error('bad role')
      return tx(() => {
        const a = st.adminByEmail.get(auth.normEmail(adminEmail))
        if (!a) return null
        const old = st.adminRole.get(a.id)
        st.setAdminRole.run(a.id, role)
        audit('script', null, 'admin', a.id, 'role', old ? old.role : 'admin', role, now)
        return { id: a.id, email: a.email, role }
      })
    },
    /** "Mənim məlumatlarım" ixracı — SİRLƏRSİZ (şifrə heşi, token heşləri, passkey açarları, OAuth subject yoxdur) */
    exportUser(id, currentHash, now = Date.now()) {
      const u = st.byId.get(id)
      if (!u) return null
      return {
        id: u.id, email: u.email, emailVerified: u.email_verified === 1, displayName: u.display_name, role: u.role,
        mosqueId: u.mosque_id || null, hasPassword: Boolean(u.pass_hash), createdAt: u.created_at, updatedAt: u.updated_at,
        lastLoginAt: u.last_login_at ?? null, providers: st.providersOf.all(id).map((r) => r.provider),
        passkeys: st.passkeysOf.all(id).map((k) => ({ name: k.name, createdAt: k.created_at, lastUsedAt: k.last_used_at ?? null })),
        sessions: st.sessionsOf.all(id, now).map((x) => ({ label: x.ua || '', createdAt: x.created_at, lastSeenAt: x.expires_at - SESSION_TTL_MS, current: x.id_hash === currentHash })),
      }
    },
    /**
     * Admin siyahısı: q (e-poçt/ad), verified ('1'|'0'), lang (sayt dili | 'none'), sort (ADMIN_SORT), dir ('asc'|'desc').
     * Köhnə klient yalnız q + page göndərir — nəticə əvvəlki kimidir (id DESC), əlavə sahələr artıq gəlir.
     */
    listUsers({ q = '', page = 1, verified = '', lang = '', sort = '', dir = '', role = '', joined = '', active = '', status = '', mailed = '' } = {}, now = Date.now()) {
      const pg = Math.max(1, Math.min(10000, Math.floor(Number(page)) || 1))
      const col = Object.hasOwn(ADMIN_SORT, sort) ? sort : 'id'
      const d = dir === 'asc' ? 'ASC' : dir === 'desc' ? 'DESC' : (col === 'email' || col === 'name' || col === 'lang' ? 'ASC' : 'DESC')
      const f0 = adminFilter({ q, verified, lang, role, joined, active, status, mailed }, now)
      const key = `${col}:${d}|${f0.key}`
      // Süzgəc birləşmələri sonludur (allowlist), amma keş yenə də məhduddur
      if (listCache.size > 200) listCache.clear()
      if (!listCache.has(key)) {
        listCache.set(key, {
          rows: p(`SELECT ${ADMIN_COLS} ${ADMIN_FROM} ${f0.where} ORDER BY ${ADMIN_SORT[col]} ${d}, u.id ${d} LIMIT ? OFFSET ?`),
          count: p(`SELECT COUNT(*) AS n ${ADMIN_FROM} ${f0.where}`),
        })
      }
      const q2 = listCache.get(key)
      const rows = q2.rows.all(...f0.args, PAGE_SIZE, (pg - 1) * PAGE_SIZE)
      const f = st.facets.get() || {}
      return {
        page: pg, pageSize: PAGE_SIZE, total: q2.count.get(...f0.args).n,
        sort: col, dir: d.toLowerCase(),
        facets: {
          users: f.users || 0, verified: f.verified || 0, unverified: (f.users || 0) - (f.verified || 0), optedOut: f.opted_out || 0,
          langs: st.langFacets.all().map((r) => ({ lang: r.lang || 'none', n: r.n })),
        },
        users: rows.map(adminRowOut),
      }
    },
    /**
     * İstifadəçi kartı (admin paneli): siyahı sahələri + serverin onsuz da bildiyi faktlar.
     * SİRLƏR YOXDUR (şifrə heşi, token, passkey açarı, OAuth subject); E2E şifrəli şəxsi məlumata toxunulmur.
     */
    adminUserDetail(id, now = Date.now()) {
      const u = st.adminRow.get(id)
      if (!u) return null
      const full = st.byId.get(id) || {}
      return {
        ...adminRowOut(u),
        hasPassword: Boolean(full.pass_hash),
        providers: st.providersOf.all(id).map((r) => r.provider),
        passkeys: st.passkeyCount.get(id).n,
        activeSessions: st.sessionCount.get(id, now).n,
        updatedAt: full.updated_at ?? null,
      }
    },
    /**
     * Adminin bu istifadəçiyə göndərdiyi məktublar (yeni → köhnə, ≤ 100) + xoş gəldin məktubu.
     * kind: 'direct' (bir nəfərə) | 'selected' | 'all' | 'system' (avtomatik, məs. Ramazan xatırlatması) | 'welcome'
     * status: 'queued' | 'sent' | 'failed' | 'skipped' | 'cancelled'. "sent" — poçt xidməti (Resend) qəbul edib;
     * çatdırılma/açılma izlənmir (webhook yoxdur).
     */
    adminMailsOf(id) {
      const out = st.mailsOf.all(id).map((r) => {
        let detail = {}, content = null
        try { detail = JSON.parse(r.detail || '{}') || {} } catch { detail = {} }
        try { content = JSON.parse(r.content) } catch { content = null }
        const v = content && content.versions && (content.versions[r.lang] || content.versions[content.fallback])
        const kind = detail.auto ? 'system' : detail.mode === 'one' ? 'direct' : detail.mode === 'selected' ? 'selected' : detail.mode === 'all' ? 'all' : 'all'
        const status = r.status === 'pending' || r.status === 'sending' ? 'queued' : r.status
        return {
          campaignId: r.campaign_id, subject: (v && v.subject) || r.subject, lang: r.lang, kind, status,
          recipients: r.recipient_count, createdAt: r.created_at, at: r.updated_at,
        }
      })
      const w = st.extras.get(id)
      if (w && w.welcome_at) out.push({ campaignId: null, subject: null, lang: null, kind: 'welcome', status: 'sent', recipients: 1, createdAt: w.welcome_at, at: w.welcome_at })
      return out.sort((a, b) => b.at - a.at)
    },
    /** Rol/blok dəyişəndən sonra kartdakı əlavə sahələr itməsin */
    adminExtras(id) {
      const r = st.extras.get(id) || {}
      return { siteLang: r.site_lang || null, welcomeSentAt: r.welcome_at ?? null, emailOptOut: r.optout_at != null, mailCount: r.mail_count || 0 }
    },
    listAudit({ page = 1 } = {}) {
      const pg = Math.max(1, Math.min(10000, Math.floor(Number(page)) || 1))
      return {
        page: pg, pageSize: PAGE_SIZE,
        entries: st.auditList.all(PAGE_SIZE, (pg - 1) * PAGE_SIZE).map((r) => ({
          id: r.id, actorKind: r.actor_kind, actorId: r.actor_id ?? null, actorEmail: r.actor_email || null,
          targetKind: r.target_kind, targetId: r.target_user_id, targetEmail: r.target_email || null,
          action: r.action, oldRole: r.old_role, newRole: r.new_role, at: r.at,
        })),
      }
    },
  }
}

// ─── Rol qaydaları (saf funksiyalar — testlənir) ──────────────────────
/** → null (olar) | səbəb kodu. actorRole — admin panelinin rolu. */
function roleChangeError({ actorRole, actorEmail, target, newRole }) {
  if (!ROLES.includes(newRole)) return 'bad_role'
  if (rank(actorRole) < rank('admin')) return 'forbidden'
  if (actorEmail && target.email && auth.normEmail(actorEmail) === auth.normEmail(target.email)) return 'self'
  if (newRole === 'superadmin' || target.role === 'superadmin') return 'script_only'
  if ((newRole === 'admin' || target.role === 'admin') && actorRole !== 'superadmin') return 'superadmin_required'
  return null
}
function disableError({ actorRole, actorEmail, target }) {
  if (rank(actorRole) < rank('admin')) return 'forbidden'
  if (actorEmail && target.email && auth.normEmail(actorEmail) === auth.normEmail(target.email)) return 'self'
  if (target.role === 'superadmin') return 'script_only'
  if (target.role === 'admin' && actorRole !== 'superadmin') return 'superadmin_required'
  return null
}

// ─── Google ID tokeni (GIS "credential") — SDK-sız yoxlama ─────────────
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const GOOGLE_ISS = ['accounts.google.com', 'https://accounts.google.com']

function createGoogleVerifier({ clientId, fetchImpl = (...a) => fetch(...a), now = () => Date.now(), jwksUrl = GOOGLE_JWKS_URL }) {
  let keys = new Map(), expiresAt = 0, lastFetch = 0, inflight = null
  async function load(force) {
    const t = now()
    if (!force && keys.size && t < expiresAt) return
    if (force && t - lastFetch < 60 * 1000) return                    // naməlum kid ilə JWKS-i döymək olmaz
    if (inflight) return inflight
    inflight = (async () => {
      lastFetch = t
      const r = await fetchImpl(jwksUrl, { signal: AbortSignal.timeout(5000) })
      if (!r.ok) throw new Error('jwks ' + r.status)
      const j = await r.json()
      const m = new Map()
      for (const k of (j && Array.isArray(j.keys) ? j.keys : [])) {
        if (k && k.kty === 'RSA' && typeof k.kid === 'string' && (!k.alg || k.alg === 'RS256')) {
          try { m.set(k.kid, crypto.createPublicKey({ key: { kty: 'RSA', n: k.n, e: k.e }, format: 'jwk' })) } catch { /* pozuq açar */ }
        }
      }
      const cc = /max-age=(\d+)/.exec((r.headers && r.headers.get && r.headers.get('cache-control')) || '')
      const ttl = Math.min(24 * 3600, Math.max(300, cc ? Number(cc[1]) : 3600)) * 1000
      if (m.size) { keys = m; expiresAt = now() + ttl }
    })().finally(() => { inflight = null })
    return inflight
  }
  /** → payload | null (heç vaxt atmır, şəbəkə xətası istisna — o 'unavailable' üçün atır). */
  return async function verify(jwt) {
    if (!clientId) return null
    if (typeof jwt !== 'string' || jwt.length > 4096) return null
    const parts = jwt.split('.')
    if (parts.length !== 3 || !parts.every((x) => B64U_RE.test(x))) return null
    let header, payload
    try {
      header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'))
      payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    } catch { return null }
    if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string') return null
    await load(false)
    let key = keys.get(header.kid)
    if (!key) { await load(true); key = keys.get(header.kid) }
    if (!key) return null
    const ok = crypto.verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), key, Buffer.from(parts[2], 'base64url'))
    if (!ok || !payload || typeof payload !== 'object') return null
    const t = Math.floor(now() / 1000)
    const SKEW = 60
    if (!GOOGLE_ISS.includes(payload.iss)) return null
    if (payload.aud !== clientId) return null
    if (typeof payload.exp !== 'number' || payload.exp + SKEW < t) return null
    if (typeof payload.iat === 'number' && payload.iat - SKEW > t) return null
    if (typeof payload.nbf === 'number' && payload.nbf - SKEW > t) return null
    if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 255) return null
    if (payload.email_verified !== true && payload.email_verified !== 'true') return null
    if (typeof payload.email !== 'string' || !auth.validEmail(auth.normEmail(payload.email))) return null
    return payload
  }
}

// ─── Router ───────────────────────────────────────────────────────────
/**
 * opts:
 *  db, store?           — createUsersStore(db) (verilməyibsə yaradılır)
 *  requireAdmin         — server/auth.js createRequireAdmin (admin endpoint-ləri üçün)
 *  allowedOrigins       — CSRF/CORS siyahısı
 *  mailer               — server/mailer.js createMailer()
 *  publicOrigin         — məktub keçidləri və WebAuthn origin (susmaya görə https://muslims.cc)
 *  rpId, expectedOrigins — WebAuthn (susmaya görə publicOrigin-in hostu)
 *  googleClientId       — yoxdursa /auth/google → 503 google_disabled
 *  webauthn             — @simplewebauthn/server (testlərdə saxta; verilməyibsə require)
 *  googleVerify, fetchImpl, limits, now
 *  security             — server/security.js createSecurity(): yeni cihaz xəbərdarlığı, hadisələr, TOTP 2FA,
 *                         "security hold" (verilməyibsə hamısı sönülüdür — köhnə davranış)
 *  hooks                — { beforeDeleteUser(id), passkeyRemoved(userId, credId), passwordReset(userId),
 *                           emailVerified(userId, lang?), seenLang(userId, lang) — xoş gəldin məktubu (server/welcome.js) }:
 *                         hesaba bağlı sinxronizasiya (server/syncKeys.js) — blok və açar qabları təmizlənsin
 */
function createUsersRouter(opts) {
  const {
    db, requireAdmin, allowedOrigins = [], mailer = null, limits = {}, now = () => Date.now(),
    publicOrigin = 'https://muslims.cc', googleClientId = '',
  } = opts
  const store = opts.store || createUsersStore(db)
  const hooks = opts.hooks || {}
  const sec = opts.security || null
  // Qarmaq xətası əsas əməliyyatı dayandırmır (məs. köhnə bazada cədvəl yoxdur)
  const hook = (name, ...args) => { try { if (typeof hooks[name] === 'function') hooks[name](...args) } catch (e) { console.error(`users hook ${name}:`, e && e.message) } }
  const rpId = opts.rpId || new URL(publicOrigin).hostname
  const expectedOrigins = opts.expectedOrigins || [...new Set([publicOrigin, ...allowedOrigins.filter((o) => {
    try { const h = new URL(o).hostname; return h === rpId || h.endsWith('.' + rpId) } catch { return false }
  })])]
  const webauthn = opts.webauthn || require('@simplewebauthn/server')
  const googleVerify = opts.googleVerify || createGoogleVerifier({ clientId: googleClientId, fetchImpl: opts.fetchImpl, now })

  // Limitlər (yaddaşda; açar — duzlu heş, IP saxlanmır)
  const W15 = 15 * 60 * 1000, H1 = 3600 * 1000
  const L = (name, max, windowMs) => auth.createFailureLimiter({ max: limits[name] || max, windowMs: limits.windowMs || windowMs })
  const lim = {
    loginIp: L('loginIp', 20, W15), loginEmail: L('loginEmail', 5, W15),
    register: L('register', 10, H1), forgotIp: L('forgotIp', 10, H1), forgotEmail: L('forgotEmail', 3, H1),
    token: L('token', 20, W15), google: L('google', 20, W15), passkeyOpts: L('passkeyOpts', 60, W15),
    passkeyFail: L('passkeyFail', 20, W15), userAction: L('userAction', 5, W15), resend: L('resend', 3, H1),
  }
  const salt = crypto.randomBytes(16)
  const ipKey = (req) => crypto.createHmac('sha256', salt).update(ipPrefix(req.ip)).digest('base64url').slice(0, 22)   // IPv6 → /64
  const emKey = (e) => crypto.createHmac('sha256', salt).update(e).digest('base64url').slice(0, 22)
  const tooMany = (res, ...pairs) => {
    for (const [l, k] of pairs) {
      if (l.blocked(k)) { res.set('Retry-After', String(l.retryAfterSec(k))); res.status(429).json({ error: 'Too many attempts', code: 'rate_limited' }); return true }
    }
    return false
  }

  const err = (res, status, code, error = 'Request failed') => res.status(status).json({ error, code })
  const setCookie = (res, token, maxAgeMs) =>
    res.append('Set-Cookie', `${USER_COOKIE}=${token}; Path=/; Max-Age=${Math.floor(maxAgeMs / 1000)}; HttpOnly; Secure; SameSite=Strict`)
  // method verilibsə — GİRİŞ (yeni cihaz yoxlanır, hadisə yazılır); qeydiyyatda verilmir
  const startSession = (req, res, user, method, lang) => {
    const token = store.createSession(user.id, uaLabel(req.headers['user-agent']), now())
    store.touchLogin(user.id, now())
    setCookie(res, token, SESSION_TTL_MS)
    if (sec && method) sec.afterUserLogin(req, res, user, { method, lang })
    return token
  }
  const meOf = (u) => ({
    id: u.id, email: u.email, emailVerified: u.email_verified === 1, displayName: u.display_name,
    role: u.role, mosqueId: u.mosque_id || null, hasPassword: Boolean(u.pass_hash),
    // J3: hesabın ildönümü kartı (src/components/account/AccountJSections) — yaradılma anı (ms)
    createdAt: Number(u.created_at) || null,
    passkeys: store.listPasskeys(u.id), providers: store.providersOf(u.id),
    ...(sec ? sec.meExtra(u.id) : {}),
  })
  const langOf = (b) => (b && typeof b.lang === 'string' && b.lang.length <= 8 ? b.lang : undefined)
  // Köhnə (keşlənmiş) klient təsdiq sorğusunda dil göndərmir — öz saytımızın Referer yolundan götür
  // (/en/account/verify → en; prefikssiz → az). Başqa origin → yox.
  const refLang = (req) => {
    try {
      const u = new URL(String(req.headers.referer || ''))
      if (u.origin !== publicOrigin && !allowedOrigins.includes(u.origin)) return undefined
      const m = /^\/([a-z]{2,3})(?:\/|$)/.exec(u.pathname)
      return m ? m[1] : 'az'
    } catch { return undefined }
  }
  const secEvent = (req, user, kind, lang) => { if (sec) sec.userEvent(req, user, kind, { lang }) }
  /**
   * Şifrə / Google yoxlanandan sonra: hold → 403; 2FA açıqdırsa sessiya YOX, bilet → { twoFactor, ticket }.
   * true — cavab artıq göndərilib.
   */
  const gate = (req, res, u, method) => {
    if (!sec) return false
    if (sec.onHold(u.id)) { err(res, 403, 'security_hold', 'Account is on security hold — reset your password'); return true }
    if (sec.twoFactorEnabled('user', u.id)) {
      res.json({ ok: true, twoFactor: true, ticket: sec.issueTicket('user', u.id, { method, lang: langOf(req.body) }) })
      return true
    }
    return false
  }
  const sendMail = (kind, lang, to, path, token) => {
    if (!mailer || !to) return
    const ml = mailLang(lang)
    const p = (ml === 'az' ? '' : '/' + ml) + path                       // keçid məktubun dilində açılsın
    const url = token ? `${publicOrigin}${p}#token=${token}` : `${publicOrigin}${p}`
    Promise.resolve(mailer.sendTemplate(kind, ml, to, { url })).catch(() => {})   // gözləmirik — cavab vaxtı fərqlənməsin
  }

  const requireUser = createRequireUser({ store, allowedOrigins, now, setCookie })

  const router = express.Router()
  const json = express.json({ limit: '4kb' })
  const bigJson = express.json({ limit: '64kb' })   // WebAuthn cavabları
  router.use('/auth', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (auth.csrfRejected(req, allowedOrigins)) return err(res, 403, 'forbidden', 'Forbidden')
    next()
  })

  // ── Qeydiyyat ──
  router.post('/auth/register', json, async (req, res) => {
    const b = req.body || {}
    const email = auth.normEmail(b.email)
    const name = cleanName(b.displayName)
    if (!auth.validEmail(email) || typeof b.password !== 'string' || name === null) return err(res, 400, 'bad_request', 'Bad request')
    if (weakPassword(b.password, email)) return err(res, 400, 'weak_password', 'Weak password')
    const ik = 'r:' + ipKey(req)
    if (tooMany(res, [lim.register, ik])) return
    lim.register.fail(ik)
    try {
      const hash = await auth.hashPassword(b.password, { min: MIN_PASSWORD })   // mövcud e-poçtda da (vaxt eyni olsun)
      const existing = store.findByEmail(email)
      if (existing) {
        // Mövcud e-poçt: sessiya YOX, "poçtu yoxlayın" + sahibinə xəbərdarlıq (201-dən fərqlənir — qəbul edilmiş risk, başlıq D2)
        if (!existing.disabled) sendMail('exists', b.lang, existing.email, '/account', null)
        return res.status(202).json({ ok: true, checkEmail: true })
      }
      let id
      try { id = store.createUser({ email, passHash: hash, displayName: name }, now()) } catch (e) {
        if (e.message === 'exists') return res.status(202).json({ ok: true, checkEmail: true })
        throw e
      }
      const user = store.byId(id)
      startSession(req, res, user)
      if (sec) sec.afterRegister(req, res, user)
      if (mailer) sendMail('verify', b.lang, email, '/account/verify', store.createToken(id, 'verify', now()))
      return res.status(201).json({ ok: true, user: meOf(user), verificationSent: Boolean(mailer && mailer.enabled) })
    } catch (e) {
      console.error('register error:', e && e.message)
      return err(res, 500, 'server_error', 'Server error')
    }
  })

  // ── Giriş / çıxış ──
  router.post('/auth/login', json, async (req, res) => {
    const b = req.body || {}
    const email = auth.normEmail(b.email)
    if (!auth.validEmail(email) || typeof b.password !== 'string' || !b.password || b.password.length > MAX_PASSWORD) {
      return err(res, 400, 'bad_request', 'Bad request')
    }
    const ik = 'l:' + ipKey(req), ek = 'l:' + emKey(email)
    // Uğursuz giriş jurnalı (server/adminSecurity.js): IP yox — yalnız duzlu heşin ilk 8 simvolu
    const failed = (u, reason) => hook('loginFailed', req, { userId: u ? u.id : null, email, ipTag: ipKey(req).slice(0, 8), emailKey: ek, method: 'password', reason })
    if (tooMany(res, [lim.loginIp, ik], [lim.loginEmail, ek])) { failed(store.findByEmail(email), 'blocked'); return }
    lim.loginIp.fail(ik); lim.loginEmail.fail(ek)   // yoxlamadan ƏVVƏL — paralel cəhdlər limiti keçməsin
    try {
      const u = store.findByEmail(email)
      const ok = await auth.verifyPassword(b.password, u && u.pass_hash ? u.pass_hash : await auth.dummyHash())
      if (!u || !u.pass_hash || !ok || u.disabled) {
        failed(u, u && u.disabled ? 'disabled' : 'invalid')
        return err(res, 401, 'invalid_credentials', 'Invalid credentials')
      }
      lim.loginEmail.reset(ek); lim.loginIp.undo(ik)
      if (gate(req, res, u, 'password')) return
      startSession(req, res, u, 'password', langOf(b))
      return res.json({ ok: true, user: meOf(store.byId(u.id)) })
    } catch (e) {
      console.error('login error:', e && e.message)
      return err(res, 500, 'server_error', 'Server error')
    }
  })

  router.post('/auth/logout', (req, res) => {
    const token = auth.parseCookies(req.headers.cookie)[USER_COOKIE]
    if (token) store.destroySession(token)
    setCookie(res, '', 0)
    res.json({ ok: true })
  })

  router.get('/auth/me', requireUser(), (req, res) => {
    // ?lang=<sayt dili> — klientin aktiv dili (server/welcome.js saxlayır, yalnız dəyişəndə yazır)
    const ql = req.query && req.query.lang
    if (typeof ql === 'string' && ql.length <= 8) hook('seenLang', req.user.id, ql)
    res.json(meOf(req.user))
  })

  // ── İki addımlı yoxlama: girişin ikinci addımı (bilet + TOTP kodu və ya ehtiyat kodu) ──
  router.post('/auth/2fa', json, (req, res) => {
    if (!sec) return err(res, 404, 'not_found', 'Not found')
    const r = sec.secondFactor('user', req.body || {})
    if (!r.ok) {
      if (r.uid) hook('loginFailed', req, { userId: r.uid, ipTag: ipKey(req).slice(0, 8), method: '2fa', reason: r.code === 'rate_limited' ? 'blocked' : 'code' })
      if (r.retryAfter) res.set('Retry-After', String(r.retryAfter))
      return res.status(r.status).json({ error: 'Two-step verification failed', code: r.code, ...(r.attemptsLeft ? { attemptsLeft: r.attemptsLeft } : {}) })
    }
    const u = store.byId(r.id)
    if (!u || u.disabled) return err(res, 401, 'invalid_ticket', 'Two-step verification failed')
    if (sec.onHold(u.id)) return err(res, 403, 'security_hold', 'Account is on security hold — reset your password')
    const lang = r.meta.lang || langOf(req.body)
    startSession(req, res, u, `${r.meta.method || ''}+${r.via === 'backup' ? 'backup' : '2fa'}`, lang)
    if (r.via === 'backup') secEvent(req, u, 'backup_code_used', lang)
    res.json({ ok: true, user: meOf(store.byId(u.id)) })
  })

  // ── E-poçt təsdiqi ──
  router.post('/auth/verify', json, (req, res) => {
    const ik = 't:' + ipKey(req)
    if (tooMany(res, [lim.token, ik])) return
    const uid = store.consumeToken(req.body && req.body.token, 'verify', now())
    if (!uid) { lim.token.fail(ik); return err(res, 400, 'invalid_token', 'Invalid or expired link') }
    store.markVerified(uid, now())
    hook('emailVerified', uid, langOf(req.body) || refLang(req))   // xoş gəldin məktubu (server/welcome.js) — gözlənmir
    res.json({ ok: true })
  })
  router.post('/auth/verify/resend', requireUser(), json, (req, res) => {
    const u = req.user
    if (u.email_verified === 1 || !u.email) return res.json({ ok: true })
    const k = 'v:' + u.id
    if (tooMany(res, [lim.resend, k])) return
    lim.resend.fail(k)
    sendMail('verify', req.body && req.body.lang, u.email, '/account/verify', store.createToken(u.id, 'verify', now()))
    res.json({ ok: true })
  })

  // ── Şifrə bərpası ──
  router.post('/auth/forgot', json, (req, res) => {
    const b = req.body || {}
    const email = auth.normEmail(b.email)
    if (!auth.validEmail(email)) return err(res, 400, 'bad_request', 'Bad request')
    const ik = 'f:' + ipKey(req), ek = 'f:' + emKey(email)
    if (tooMany(res, [lim.forgotIp, ik])) return
    lim.forgotIp.fail(ik)
    // e-poçt limiti dolubsa da 200 (səssizcə göndərmirik) — cavab eyni qalsın
    if (!lim.forgotEmail.blocked(ek)) {
      lim.forgotEmail.fail(ek)
      const u = store.findByEmail(email)
      if (u && !u.disabled && u.email) sendMail('reset', b.lang, u.email, '/account/reset', store.createToken(u.id, 'reset', now()))
    }
    res.json({ ok: true })
  })

  router.post('/auth/reset', json, async (req, res) => {
    const b = req.body || {}
    const ik = 't:' + ipKey(req)
    if (tooMany(res, [lim.token, ik])) return
    if (typeof b.password !== 'string' || b.password.length > MAX_PASSWORD) return err(res, 400, 'bad_request', 'Bad request')
    if (typeof b.token !== 'string' || !TOKEN_RE.test(b.token)) { lim.token.fail(ik); return err(res, 400, 'invalid_token', 'Invalid or expired link') }
    if (weakPassword(b.password)) return err(res, 400, 'weak_password', 'Weak password')   // token hələ istifadə olunmayıb
    try {
      const hash = await auth.hashPassword(b.password, { min: MIN_PASSWORD })
      const uid = store.consumeToken(b.token, 'reset', now())
      const u = uid && store.byId(uid)
      if (!u || u.disabled) { lim.token.fail(ik); return err(res, 400, 'invalid_token', 'Invalid or expired link') }
      store.setPasswordHash(uid, hash, now())
      // Təsdiqlənməmiş hesabı kim açdığı məlum deyil: onun əlavə etdiyi passkey / 2FA / Google bağlantısı silinir —
      // yoxsa başqasının e-poçtu ilə əvvəlcədən hesab açan şəxs bərpadan sonra da daxil ola bilərdi
      if (u.email_verified !== 1) {
        store.clearExtraLogins(uid)
        if (sec) sec.store.totpDisable('user', uid)
      }
      store.markVerified(uid, now())          // poçta çıxışı sübut olundu
      if (u.email_verified !== 1) hook('emailVerified', uid, langOf(b) || refLang(req))
      store.revokeAllSessions(uid)
      hook('passwordReset', uid)              // köhnə şifrə ilə şifrələnmiş sinxronizasiya açarı artıq açılmır
      if (sec) { sec.clearHold(uid); secEvent(req, u, 'password_reset', langOf(b)) }   // "Bu mən deyildim" hold-u bərpa ilə açılır
      res.json({ ok: true })
    } catch (e) {
      console.error('reset error:', e && e.message)
      return err(res, 500, 'server_error', 'Server error')
    }
  })

  // ── Hesab idarəsi (daxil olmuş istifadəçi) ──
  router.post('/auth/password', requireUser(), json, async (req, res) => {
    const b = req.body || {}
    const u = req.user
    if (typeof b.next !== 'string' || (b.current != null && typeof b.current !== 'string')) return err(res, 400, 'bad_request', 'Bad request')
    if (weakPassword(b.next, u.email)) return err(res, 400, 'weak_password', 'Weak password')
    const k = 'a:' + u.id
    if (tooMany(res, [lim.userAction, k])) return
    try {
      if (u.pass_hash) {
        lim.userAction.fail(k)
        if (!(await auth.verifyPassword(b.current || '', u.pass_hash))) return err(res, 400, 'wrong_password', 'Wrong password')
        lim.userAction.undo(k)
        if (await auth.verifyPassword(b.next, u.pass_hash)) return err(res, 400, 'same_password', 'Same password')
      }
      const hash = await auth.hashPassword(b.next, { min: MIN_PASSWORD })
      store.setPasswordHash(u.id, hash, now())
      store.revokeOtherSessions(u.id, req.userSessionHash)
      lim.userAction.reset(k)
      secEvent(req, u, 'password_changed', langOf(b))
      res.json({ ok: true })
    } catch (e) {
      console.error('password error:', e && e.message)
      return err(res, 500, 'server_error', 'Server error')
    }
  })

  router.patch('/auth/profile', requireUser(), json, (req, res) => {
    const name = cleanName(req.body && req.body.displayName)
    if (name === null || !req.body || req.body.displayName === undefined) return err(res, 400, 'bad_request', 'Bad request')
    store.setDisplayName(req.user.id, name, now())
    res.json(meOf(store.byId(req.user.id)))
  })

  router.get('/auth/sessions', requireUser(), (req, res) => {
    res.json({ sessions: store.listSessions(req.user.id, req.userSessionHash, now()) })
  })
  router.post('/auth/sessions/revoke', requireUser(), json, (req, res) => {
    const b = req.body || {}
    if (b.all === true) {
      const n = store.revokeOtherSessions(req.user.id, req.userSessionHash)   // cari qalır (çıxış — /logout)
      return res.json({ ok: true, revoked: n })
    }
    if (typeof b.id !== 'string') return err(res, 400, 'bad_request', 'Bad request')
    const ok = store.revokeSessionById(req.user.id, b.id, now())
    if (!ok) return err(res, 404, 'not_found', 'Not found')
    if (b.id === req.userSessionHash.slice(0, 16)) setCookie(res, '', 0)
    res.json({ ok: true, revoked: 1 })
  })

  router.post('/auth/delete', requireUser(), json, async (req, res) => {
    const b = req.body || {}
    const u = req.user
    const k = 'a:' + u.id
    if (tooMany(res, [lim.userAction, k])) return
    if (u.pass_hash) {
      lim.userAction.fail(k)
      if (typeof b.password !== 'string' || b.password.length > MAX_PASSWORD || !(await auth.verifyPassword(b.password, u.pass_hash))) {
        return err(res, 400, 'wrong_password', 'Wrong password')
      }
    } else if (b.confirm !== 'DELETE') {
      return err(res, 400, 'confirm_required', 'Confirmation required')
    }
    hook('beforeDeleteUser', u.id)           // hesaba bağlı şifrəli sinxronizasiya bloku da silinsin
    store.deleteUser(u.id)
    setCookie(res, '', 0)
    res.json({ ok: true })
  })

  // ── Passkey (WebAuthn) ──
  const challenges = new Map()   // challengeId → { challenge, kind, userId, exp }
  const putChallenge = (kind, challenge, userId) => {
    const t = now()
    if (challenges.size > 5000) for (const [k, v] of challenges) if (v.exp <= t) challenges.delete(k)
    if (challenges.size > 10000) challenges.delete(challenges.keys().next().value)
    const id = crypto.randomBytes(18).toString('base64url')
    challenges.set(id, { challenge, kind, userId, exp: t + CHALLENGE_TTL_MS })
    return id
  }
  const takeChallenge = (id, kind) => {
    if (typeof id !== 'string' || id.length !== 24) return null
    const c = challenges.get(id)
    if (!c) return null
    challenges.delete(id)                                   // birdəfəlik
    return c.kind === kind && c.exp > now() ? c : null
  }
  const validCred = (r) => r && typeof r === 'object' && typeof r.id === 'string' && r.id.length <= 1400 && B64U_RE.test(r.id) &&
    r.type === 'public-key' && r.response && typeof r.response === 'object'
  const passkeyLimited = (req, res) => {
    const ik = 'p:' + ipKey(req)
    if (tooMany(res, [lim.passkeyOpts, ik], [lim.passkeyFail, 'pf:' + ik])) return true
    lim.passkeyOpts.fail(ik)
    return false
  }
  const passkeyFail = (req) => lim.passkeyFail.fail('pf:p:' + ipKey(req))

  // Yeni passkey = yeni daimi giriş yolu (2FA-nı da keçir) → sahibliyi yenidən təsdiqlə. "verify" yalnız burada verilən
  // birdəfəlik challenge ilə işləyir, ona görə yoxlama bir yerdə kifayətdir.
  //   2FA açıqdır → kod / ehtiyat kodu; şifrə var → cari şifrə; heç biri (Google) → sessiya ≤ 10 dəq
  async function passkeyReauth(req, res) {
    const b = req.body || {}
    const u = req.user
    if (sec && sec.twoFactorEnabled('user', u.id)) {
      if (b.code == null && b.backupCode == null) { err(res, 400, 'code_required', 'Code required'); return false }
      const r = sec.checkCode('user', u.id, { code: b.code, backupCode: b.backupCode })
      if (r === 'ok') return true
      err(res, r === 'rate_limited' ? 429 : 400, r, 'Invalid code')
      return false
    }
    if (u.pass_hash) {
      const k = 'a:' + u.id
      if (tooMany(res, [lim.userAction, k])) return false
      lim.userAction.fail(k)
      if (typeof b.password !== 'string' || b.password.length > MAX_PASSWORD || !(await auth.verifyPassword(b.password, u.pass_hash))) {
        err(res, 400, 'wrong_password', 'Wrong password')
        return false
      }
      lim.userAction.undo(k)
      return true
    }
    const cur = store.listSessions(u.id, req.userSessionHash, now()).find((s) => s.current)
    if (cur && now() - cur.createdAt <= FRESH_SESSION_MS) return true
    err(res, 403, 'reauth_required', 'Sign in again first')
    return false
  }

  router.post('/auth/passkey/register/options', requireUser(), json, async (req, res) => {
    if (passkeyLimited(req, res)) return
    const u = req.user
    if (store.countPasskeys(u.id) >= MAX_PASSKEYS) return err(res, 400, 'too_many_passkeys', 'Too many passkeys')
    try {
      if (!(await passkeyReauth(req, res))) return
      const options = await webauthn.generateRegistrationOptions({
        rpName: 'Muslims.cc', rpID: rpId,
        userName: u.email || `user-${u.id}`, userDisplayName: u.display_name || u.email || '',
        userID: new Uint8Array(userHandle(u.id)),
        attestationType: 'none',
        excludeCredentials: store.passkeyRows(u.id).map((k) => ({ id: k.id, transports: safeJson(k.transports, []) })),
        authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        timeout: CHALLENGE_TTL_MS,
      })
      res.json({ challengeId: putChallenge('reg', options.challenge, u.id), options })
    } catch (e) {
      console.error('passkey reg options error:', e && e.message)
      err(res, 500, 'server_error', 'Server error')
    }
  })

  router.post('/auth/passkey/register/verify', requireUser(), bigJson, async (req, res) => {
    const b = req.body || {}
    const u = req.user
    const c = takeChallenge(b.challengeId, 'reg')
    if (!c || c.userId !== u.id || !validCred(b.response)) { passkeyFail(req); return err(res, 400, 'passkey_failed', 'Passkey verification failed') }
    const name = cleanName(b.name)
    if (name === null) return err(res, 400, 'bad_request', 'Bad request')
    if (store.countPasskeys(u.id) >= MAX_PASSKEYS) return err(res, 400, 'too_many_passkeys', 'Too many passkeys')
    try {
      const v = await webauthn.verifyRegistrationResponse({
        response: b.response, expectedChallenge: c.challenge, expectedOrigin: expectedOrigins, expectedRPID: rpId,
        requireUserVerification: true,
      })
      const cred = v && v.verified && v.registrationInfo && v.registrationInfo.credential
      if (!cred || typeof cred.id !== 'string' || !B64U_RE.test(cred.id)) { passkeyFail(req); return err(res, 400, 'passkey_failed', 'Passkey verification failed') }
      if (store.getPasskey(cred.id)) return err(res, 409, 'passkey_exists', 'Passkey already registered')
      store.addPasskey({
        id: cred.id, userId: u.id, publicKey: cred.publicKey, counter: cred.counter || 0,
        transports: Array.isArray(cred.transports) ? cred.transports.filter((x) => typeof x === 'string').slice(0, 8) : [],
        name: name || uaLabel(req.headers['user-agent']) || 'Passkey',
      }, now())
      secEvent(req, u, 'passkey_added', langOf(b))
      res.json({ ok: true, passkeys: store.listPasskeys(u.id) })
    } catch (e) {
      passkeyFail(req)
      console.error('passkey reg verify:', e && e.message)
      err(res, 400, 'passkey_failed', 'Passkey verification failed')
    }
  })

  router.post('/auth/passkey/login/options', async (req, res) => {
    if (passkeyLimited(req, res)) return
    try {
      // Usernameless: allowCredentials boşdur — brauzer saytın passkey-lərini özü təklif edir
      const options = await webauthn.generateAuthenticationOptions({ rpID: rpId, userVerification: 'required', timeout: CHALLENGE_TTL_MS })
      res.json({ challengeId: putChallenge('auth', options.challenge, null), options })
    } catch (e) {
      console.error('passkey auth options error:', e && e.message)
      err(res, 500, 'server_error', 'Server error')
    }
  })

  router.post('/auth/passkey/login/verify', bigJson, async (req, res) => {
    const b = req.body || {}
    const ik = 'pf:p:' + ipKey(req)
    if (tooMany(res, [lim.passkeyFail, ik])) return
    const c = takeChallenge(b.challengeId, 'auth')
    const fail = () => { lim.passkeyFail.fail(ik); return err(res, 401, 'passkey_failed', 'Passkey verification failed') }
    if (!c || !validCred(b.response)) return fail()
    const pk = store.getPasskey(b.response.id)
    const u = pk && store.byId(pk.user_id)
    if (!pk || !u || u.disabled) return fail()
    const uh = b.response.response.userHandle
    if (uh != null && (typeof uh !== 'string' || uh !== Buffer.from(userHandle(u.id)).toString('base64url'))) return fail()
    try {
      const v = await webauthn.verifyAuthenticationResponse({
        response: b.response, expectedChallenge: c.challenge, expectedOrigin: expectedOrigins, expectedRPID: rpId,
        credential: { id: pk.id, publicKey: new Uint8Array(pk.public_key), counter: pk.counter, transports: safeJson(pk.transports, []) },
        requireUserVerification: true,
      })
      if (!v || !v.verified) return fail()
      store.usePasskey(pk.id, Number(v.authenticationInfo && v.authenticationInfo.newCounter) || 0, now())
      // Passkey TOTP-ni keçir (özü iki faktorludur) və "security hold" zamanı da açıqdır (docs/ACCOUNT-SECURITY.md)
      startSession(req, res, u, 'passkey', langOf(b))
      res.json({ ok: true, user: meOf(store.byId(u.id)) })
    } catch (e) {
      console.error('passkey auth verify:', e && e.message)
      return fail()
    }
  })

  router.post('/auth/passkey/remove', requireUser(), json, (req, res) => {
    const id = req.body && req.body.id
    const u = req.user
    if (typeof id !== 'string' || id.length > 1400) return err(res, 400, 'bad_request', 'Bad request')
    const mine = store.passkeyRows(u.id)
    if (!mine.some((k) => k.id === id)) return err(res, 404, 'not_found', 'Not found')
    // Son giriş yolunu silmək olmaz (şifrə yox, Google yox, son passkey)
    if (!u.pass_hash && !store.providersOf(u.id).length && mine.length <= 1) return err(res, 400, 'last_method', 'Cannot remove the last sign-in method')
    store.removePasskey(u.id, id)
    hook('passkeyRemoved', u.id, id)
    secEvent(req, u, 'passkey_removed', langOf(req.body))
    res.json({ ok: true, passkeys: store.listPasskeys(u.id) })
  })

  // ── Google ──
  router.post('/auth/google', json, async (req, res) => {
    if (!googleClientId) return err(res, 503, 'google_disabled', 'Google sign-in is not configured')
    const ik = 'g:' + ipKey(req)
    if (tooMany(res, [lim.google, ik])) return
    let p
    try { p = await googleVerify(req.body && req.body.credential) } catch (e) {
      console.error('google jwks:', e && e.message)
      return err(res, 503, 'google_unavailable', 'Google sign-in is temporarily unavailable')
    }
    if (!p) { lim.google.fail(ik); return err(res, 401, 'google_invalid', 'Invalid Google credential') }
    try {
      const email = auth.normEmail(p.email)
      let uid = store.oauthUser('google', p.sub)
      let created = false
      if (!uid) {
        const existing = store.findByEmail(email)
        if (existing) {
          if (existing.disabled) { lim.google.fail(ik); return err(res, 401, 'google_invalid', 'Invalid Google credential') }
          // Əvvəlcədən ələ keçirmə hücumu: kimsə qurbanın e-poçtu ilə TƏSDİQSİZ hesab açıb.
          // Belə hesaba Google-u avtomatik bağlamırıq.
          if (existing.email_verified !== 1) return err(res, 409, 'link_requires_verification', 'Verify your email or reset your password first, then sign in with Google')
          store.linkOauth('google', p.sub, existing.id, now())
          uid = existing.id
        } else {
          const name = cleanName(typeof p.name === 'string' ? [...p.name].slice(0, MAX_NAME).join('') : '') || ''
          uid = store.createOauthUser('google', p.sub, { email, displayName: name }, now())
          created = true
        }
      }
      const u = store.byId(uid)
      if (!u || u.disabled) { lim.google.fail(ik); return err(res, 401, 'google_invalid', 'Invalid Google credential') }
      if (!created && gate(req, res, u, 'google')) return
      if (created) { startSession(req, res, u); if (sec) sec.afterRegister(req, res, u); hook('emailVerified', uid, langOf(req.body)) } else startSession(req, res, u, 'google', langOf(req.body))
      res.status(created ? 201 : 200).json({ ok: true, created, user: meOf(store.byId(uid)) })
    } catch (e) {
      console.error('google login error:', e && e.message)
      err(res, 500, 'server_error', 'Server error')
    }
  })

  // ── Admin: istifadəçi idarəsi (admin paneli sessiyası + admin_roles) ──
  if (requireAdmin) {
    const adminRole = (min) => (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      if (!req.adminUser || req.adminUser.via !== 'session') return err(res, 403, 'session_required', 'Session required')
      const role = store.adminRole(req.adminUser.id)
      if (rank(role) < rank(min)) return err(res, 403, 'forbidden', 'Forbidden')
      req.adminRole = role
      next()
    }
    const userIdParam = (req) => { const n = Number(req.params.id); return Number.isSafeInteger(n) && n > 0 ? n : null }
    const adminView = (u) => ({
      id: u.id, email: u.email, emailVerified: u.email_verified === 1, displayName: u.display_name, role: u.role,
      mosqueId: u.mosque_id || null, disabled: u.disabled === 1, createdAt: u.created_at, lastLoginAt: u.last_login_at ?? null,
      ...store.adminExtras(u.id),
    })

    // Məktub tarixçəsi və sayı — yalnız baş admin (məktub göndərmək də yalnız onundur; server/mailCampaigns.js)
    const stripMail = (u) => { const { mailCount: _m, ...rest } = u; return rest }
    router.get('/admin/users', requireAdmin, adminRole('admin'), (req, res) => {
      const qs = req.query
      const str = (v) => (typeof v === 'string' ? v : '')
      const sup = req.adminRole === 'superadmin'
      const sort = str(qs.sort)
      const out = store.listUsers({
        q: str(qs.q), page: qs.page, verified: str(qs.verified), lang: str(qs.lang), sort: sup || sort !== 'mails' ? sort : '', dir: str(qs.dir),
        role: str(qs.role), joined: str(qs.joined), active: str(qs.active), status: str(qs.status), mailed: sup ? str(qs.mailed) : '',
      }, now())
      if (!sup) out.users = out.users.map(stripMail)
      res.json(out)
    })
    router.get('/admin/users/:id', requireAdmin, adminRole('admin'), (req, res) => {
      const id = userIdParam(req)
      const user = id && store.adminUserDetail(id, now())
      if (!user) return err(res, 404, 'not_found', 'Not found')
      const sup = req.adminRole === 'superadmin'
      res.json({ user: sup ? user : stripMail(user), mails: sup ? store.adminMailsOf(id) : null })
    })
    router.post('/admin/users/:id/role', requireAdmin, adminRole('admin'), json, (req, res) => {
      const id = userIdParam(req)
      const b = req.body || {}
      const target = id && store.byId(id)
      if (!target) return err(res, 404, 'not_found', 'Not found')
      if (b.mosqueId != null && (typeof b.mosqueId !== 'string' || !MOSQUE_RE.test(b.mosqueId))) return err(res, 400, 'bad_request', 'Bad request')
      const why = roleChangeError({ actorRole: req.adminRole, actorEmail: req.adminUser.email, target, newRole: b.role })
      if (why) return err(res, why === 'bad_role' ? 400 : 403, why, 'Forbidden')
      const u = store.setUserRole(id, b.role, b.mosqueId || null, { kind: 'admin', id: req.adminUser.id }, now())
      res.json({ ok: true, user: req.adminRole === 'superadmin' ? adminView(u) : stripMail(adminView(u)) })
    })
    router.post('/admin/users/:id/disable', requireAdmin, adminRole('admin'), json, (req, res) => {
      const id = userIdParam(req)
      const b = req.body || {}
      const target = id && store.byId(id)
      if (!target) return err(res, 404, 'not_found', 'Not found')
      if (typeof b.disabled !== 'boolean') return err(res, 400, 'bad_request', 'Bad request')
      const why = disableError({ actorRole: req.adminRole, actorEmail: req.adminUser.email, target })
      if (why) return err(res, 403, why, 'Forbidden')
      const u = store.setDisabled(id, b.disabled, { kind: 'admin', id: req.adminUser.id }, now())
      res.json({ ok: true, user: req.adminRole === 'superadmin' ? adminView(u) : stripMail(adminView(u)) })
    })
    router.get('/admin/role-audit', requireAdmin, adminRole('admin'), (req, res) => {
      res.json(store.listAudit({ page: req.query.page }))
    })
  }

  router.requireUser = requireUser
  router.store = store
  // Yaddaşdaxili limitlər — admin panelində yalnız-oxu görüntü + "bloku aç" (server/adminSecurity.js)
  router.limiters = lim
  return router
}

function safeJson(s, fallback) { try { const v = JSON.parse(s); return Array.isArray(v) ? v : fallback } catch { return fallback } }

/**
 * requireUser(minRole = 'user') — gələcək xüsusiyyətlər üçün middleware.
 * Uğurlu: req.user (users sətri, pass_hash daxil — cavaba QOYMAYIN), req.userSessionHash.
 * 401 { code:'unauthenticated' } | 403 { code:'forbidden' } (CSRF və ya rol).
 */
function createRequireUser({ store, allowedOrigins = [], now = () => Date.now(), setCookie = null }) {
  const set = setCookie || ((res, token, ms) => res.append('Set-Cookie',
    `${USER_COOKIE}=${token}; Path=/; Max-Age=${Math.floor(ms / 1000)}; HttpOnly; Secure; SameSite=Strict`))
  return function requireUser(minRole = 'user') {
    if (!ROLES.includes(minRole)) throw new Error('unknown role: ' + minRole)
    return function requireUserMw(req, res, next) {
      res.set('Cache-Control', 'no-store')
      const token = auth.parseCookies(req.headers.cookie)[USER_COOKIE]
      const s = token ? store.sessionUser(token, now()) : null
      if (!s) return res.status(401).json({ error: 'Unauthorized', code: 'unauthenticated' })
      if (auth.csrfRejected(req, allowedOrigins)) return res.status(403).json({ error: 'Forbidden', code: 'forbidden' })
      if (rank(s.user.role) < rank(minRole)) return res.status(403).json({ error: 'Forbidden', code: 'forbidden' })
      if (s.renewed) set(res, token, SESSION_TTL_MS)
      req.user = s.user
      req.userSessionHash = s.sessionHash
      next()
    }
  }
}

module.exports = {
  USER_COOKIE, SESSION_TTL_MS, MIN_PASSWORD, ROLES, ADMIN_PANEL_ROLES,
  createUsersStore, createUsersRouter, createRequireUser, createGoogleVerifier,
  roleChangeError, disableError, weakPassword, uaLabel, userHandle,
}
