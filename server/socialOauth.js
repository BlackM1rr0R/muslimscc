// ═══════════════════════════════════════════════════════════════════════
// Sosial şəbəkə inteqrasiyalarının ortaq hissəsi (server/youtube.js, server/pinterest.js) — server/tiktok.js-dəki nümunə ilə eyni:
//
// • OAuth 2.0 (authorization code): baş admin bir dəfə qoşur. state = <nonce>.<bitmə ms>.<admin id>.<HMAC> — imzalı, 10 dəq,
//   nonce bazada BİR DƏFƏLİK + SameSite=Lax kuki ilə brauzerə bağlı (login CSRF yoxdur; admin kukisi Strict-dir, callback-də gəlmir).
// • Token bazada AES-256-GCM ilə (açar client secret-dən törəmə, şəbəkə üzrə ayrı). Token, kod, secret heç vaxt loglanmır və
//   brauzerə göndərilmir.
// • Yeniləmə: bazada kilid (kəsintisiz deploydakı iki proses eyni refresh_token-i eyni anda işlətməsin). Cavabda yeni refresh_token
//   yoxdursa (Google) köhnəsi saxlanır.
// • Avtorizasiya xətası bazada qeyd olunur, bir dəfə loglanır — yenidən qoşulana qədər heç nə göndərilmir.
// • social_posts (network, day, slot) UNIQUE — bir video / kart bir gündə yalnız bir dəfə (INSERT OR IGNORE).
// Cədvəllər users-ə bağlı deyil, istifadəçi məlumatı yoxdur (ixraca / xülasəyə düşmür).
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const crypto = require('node:crypto')

const STATE_TTL_MS = 10 * 60e3
const REFRESH_BEFORE_MS = 5 * 60e3
const KEEPALIVE_MS = 7 * 864e5
const LOCK_MS = 60e3
const ROW_TTL_MS = 180 * 864e5
const NS_RE = /^[a-z]{3,20}$/
const TOKEN_RE = /^[\x21-\x7e]{10,4096}$/
const CODE_RE = /^[\x21-\x7e]{4,2048}$/
const STATE_RE = /^([A-Za-z0-9_-]{22})\.(\d{13})\.([A-Za-z0-9_-]{1,40})\.([A-Za-z0-9_-]{43})$/

/** kind: auth | limit | config | transient | unknown (göndərildi, nəticə bilinmir) | fatal */
class SocialError extends Error {
  constructor(kind, code, status) {
    super(`${kind} (${code || '-'}, status ${status || '-'})`)
    this.kind = kind; this.code = code ? String(code).slice(0, 80) : null; this.status = status || null
  }
}

const keyOf = (ns, purpose, secret) => crypto.createHash('sha256').update(`mcc-${ns}-${purpose}-v1|${secret}`).digest()
function seal(ns, secret, obj) {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', keyOf(ns, 'token', secret), iv)
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url')
}
function unseal(ns, secret, sealed) {
  try {
    const b = Buffer.from(String(sealed || ''), 'base64url')
    if (b.length < 29) return null
    const d = crypto.createDecipheriv('aes-256-gcm', keyOf(ns, 'token', secret), b.subarray(0, 12))
    d.setAuthTag(b.subarray(12, 28))
    const o = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'))
    return o && typeof o.a === 'string' && TOKEN_RE.test(o.a) && typeof o.r === 'string' && TOKEN_RE.test(o.r) ? o : null
  } catch { return null }
}
function signState(ns, secret, nonce, exp, adminId) {
  const payload = `${nonce}.${exp}.${adminId}`
  return `${payload}.${crypto.createHmac('sha256', keyOf(ns, 'state', secret)).update(payload).digest('base64url')}`
}
function verifyState(ns, secret, state, now = Date.now()) {
  const m = STATE_RE.exec(String(state || ''))
  if (!m) return null
  const want = crypto.createHmac('sha256', keyOf(ns, 'state', secret)).update(`${m[1]}.${m[2]}.${m[3]}`).digest()
  const got = Buffer.from(m[4], 'base64url')
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null
  const exp = Number(m[2])
  if (!(exp > now) || exp - now > STATE_TTL_MS) return null
  return { nonce: m[1], exp, adminId: m[3] }
}
const sameStr = (a, b) => {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''))
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y)
}
const nonceKey = (nonce) => `oauth:${crypto.createHash('sha256').update(nonce).digest('base64url')}`

/** Redirect URI: env-dəki dəyər (yalnız https və ya localhost), yoxdursa <origin>/api/<ns>/callback. */
function redirectUriOf(rawValue, origin, ns) {
  const ru = String(rawValue || '').trim()
  return /^https:\/\/[a-z0-9.-]+(:\d+)?\/[\x21-\x7e]{0,200}$/i.test(ru) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/[\x21-\x7e]{0,200}$/.test(ru)
    ? ru : `${origin}/api/${ns}/callback`
}

/** Cədvəllər + hazır sorğular (yalnız əlavə — mövcud sxem dəyişmir). ns koddakı sabitdir (SQL-ə yalnız o düşür). */
function openStore(raw, ns) {
  if (!NS_RE.test(ns)) throw new Error('bad namespace')
  raw.exec('CREATE TABLE IF NOT EXISTS social_state (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID')
  raw.exec(`CREATE TABLE IF NOT EXISTS social_posts (
    id INTEGER PRIMARY KEY,
    network TEXT NOT NULL,
    day TEXT NOT NULL,
    slot TEXT NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    privacy TEXT,
    ref TEXT,
    error TEXT,
    next_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (network, day, slot)
  )`)
  const p = {
    get: raw.prepare('SELECT v, at FROM social_state WHERE k = ?'),
    set: raw.prepare('INSERT INTO social_state (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at'),
    claim: raw.prepare('INSERT OR IGNORE INTO social_state (k, v, at) VALUES (?, ?, ?)'),
    del: raw.prepare('DELETE FROM social_state WHERE k = ?'),
    delOld: raw.prepare('DELETE FROM social_state WHERE k = ? AND at < ?'),
    purge: raw.prepare('DELETE FROM social_state WHERE at < ? AND (k LIKE ? OR k LIKE ? OR k LIKE ?)'),
  }
  const k = (x) => `${ns}:${x}`
  const post = {
    claim: raw.prepare(`INSERT OR IGNORE INTO social_posts (network, day, slot, kind, status, attempts, privacy, created_at, updated_at) VALUES ('${ns}', ?, ?, ?, 'claimed', 1, ?, ?, ?)`),
    get: raw.prepare(`SELECT * FROM social_posts WHERE network = '${ns}' AND day = ? AND slot = ?`),
    // Planlayıcı: yalnız "retry" və vaxtı çatıb. Əl ilə: "failed" / "unknown" / "retry" — sahibin açıq təsdiqi ilə.
    retakeAuto: raw.prepare(`UPDATE social_posts SET status = 'claimed', attempts = attempts + 1, privacy = ?, error = NULL, updated_at = ? WHERE id = ? AND status = 'retry' AND next_at <= ?`),
    retakeManual: raw.prepare(`UPDATE social_posts SET status = 'claimed', attempts = attempts + 1, privacy = ?, error = NULL, updated_at = ? WHERE id = ? AND status IN ('retry', 'failed', 'unknown')`),
    finish: raw.prepare('UPDATE social_posts SET status = ?, ref = ?, privacy = COALESCE(?, privacy), error = ?, next_at = ?, updated_at = ? WHERE id = ?'),
    // Proses göndəriş ortasında ölübsə nəticə məlum deyil — avtomatik TƏKRAR YOX (ikinci nüsxə getməsin)
    stale: raw.prepare(`UPDATE social_posts SET status = 'unknown', error = 'interrupted', updated_at = ? WHERE network = '${ns}' AND status = 'claimed' AND updated_at < ?`),
    recent: raw.prepare(`SELECT day, slot, kind, status, privacy, error, updated_at FROM social_posts WHERE network = '${ns}' ORDER BY day DESC, id DESC LIMIT ?`),
    purge: raw.prepare(`DELETE FROM social_posts WHERE network = '${ns}' AND created_at < ?`),
  }
  return {
    get: (x) => p.get.get(k(x)),
    set: (x, v, at) => p.set.run(k(x), v, at),
    claim: (x, v, at) => p.claim.run(k(x), v, at).changes === 1,
    del: (x) => p.del.run(k(x)),
    delOld: (x, at) => p.delOld.run(k(x), at),
    post,
    purge: (t) => post.purge.run(t - ROW_TTL_MS).changes + p.purge.run(t - 3 * 864e5, `${ns}:oauth:%`, `${ns}:missing:%`, `${ns}:once:%`).changes,
  }
}

/**
 * OAuth müştərisi. o: { ns, label, store, clientId, clientSecret, redirectUri, scopes: string[], optionalScopes?: string[], scopeSep?, authorizeUrl, authorizeParams?,
 *   tokenUrl, tokenExtra?, basicAuth? (client_id:secret Basic başlıqda), revokeUrl?, fetchImpl, now, sleep, log }
 * optionalScopes: qoşulmada ƏLAVƏ istənir, amma scopeOk YALNIZ `scopes`-u yoxlayır (köhnə token-lər işləməyə davam edir);
 * əlavə imkan hasScope(s) ilə yoxlanır.
 */
function createOauth(o) {
  const { ns, label, store, clientId, clientSecret, scopes, fetchImpl, now, sleep, log } = o
  const cookie = `__Host-mcc_${ns}`
  const record = () => { const r = store.get('token'); return r ? unseal(ns, clientSecret, r.v) : null }

  let logged = false
  function block(where, code) {
    store.set('auth_error', JSON.stringify({ code: String(code || '').slice(0, 60) }), now())
    if (!logged) { logged = true; log.error(`${label}: avtorizasiya xətası (${where}${code ? `, ${code}` : ''}) — dayandı; admin panelində yenidən qoşun`) }
  }
  function authError() {
    const r = store.get('auth_error')
    if (!r) return null
    try { return JSON.parse(r.v).code || 'auth_error' } catch { return 'auth_error' }
  }

  async function tokenRequest(form) {
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }
    const body = new URLSearchParams(form)
    if (o.basicAuth) headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
    else { body.set('client_id', clientId); body.set('client_secret', clientSecret) }
    let r
    try {
      r = await fetchImpl(o.tokenUrl, { method: 'POST', headers, body: body.toString(), signal: AbortSignal.timeout(20000) })
    } catch { throw new SocialError('transient', 'network', 0) }
    let j = null
    try { j = await r.json() } catch { /* */ }
    if (r.ok && j) return j
    const code = j && (typeof j.error === 'string' ? j.error : j.code != null ? `code_${j.code}` : null)
    // invalid_grant / 4xx → yenidən qoşulmaq lazımdır; 429, 5xx və boş cavab müvəqqətidir
    throw new SocialError(r.ok || r.status === 429 || r.status >= 500 ? 'transient' : 'auth', code || `http_${r.status}`, r.status)
  }
  function save(j, old = null) {
    const t = now()
    const a = String(j.access_token || ''), r = String(j.refresh_token || (old && old.r) || '')
    if (!TOKEN_RE.test(a) || !TOKEN_RE.test(r)) return null
    const life = Number(j.refresh_token_expires_in)
    const rec = {
      a, r,
      aExp: t + Math.max(60, Number(j.expires_in) || 3600) * 1000,
      rExp: life > 0 ? t + life * 1000 : (old && !j.refresh_token && old.rExp) || null,
      scope: String(j.scope || (old && old.scope) || '').slice(0, 600),
      at: t,
    }
    store.set('token', seal(ns, clientSecret, rec), t)
    return rec
  }
  const granted = (rec) => String((rec && rec.scope) || '').split(/[\s,]+/)
  const scopeOk = (rec) => Boolean(rec) && scopes.every((s) => granted(rec).includes(s))
  const optional = Array.isArray(o.optionalScopes) ? o.optionalScopes.filter((s) => typeof s === 'string' && s && !scopes.includes(s)) : []

  async function refresh(force = false) {
    const rec = record()
    if (!rec) throw new SocialError('auth', 'not_connected')
    if (!force && rec.aExp - now() > REFRESH_BEFORE_MS) return rec
    store.delOld('refresh_lock', now() - LOCK_MS)
    if (!store.claim('refresh_lock', '1', now())) {
      // Digər proses yeniləyir — qısa gözlə və onun yazdığını götür
      for (let i = 0; i < 10; i++) {
        await sleep(1000)
        const r2 = record()
        if (r2 && r2.at > rec.at && r2.aExp > now()) return r2
        if (!store.get('refresh_lock')) break
      }
      const r3 = record()
      if (r3 && r3.at > rec.at && r3.aExp > now()) return r3
      throw new SocialError('transient', 'refresh_busy')
    }
    try {
      const cur = record() || rec
      if (cur.at > rec.at && cur.aExp - now() > REFRESH_BEFORE_MS) return cur
      let j
      try { j = await tokenRequest({ grant_type: 'refresh_token', refresh_token: cur.r }) } catch (e) {
        if (e.kind === 'auth') block('refresh', e.code)
        throw e
      }
      const saved = save(j, cur)
      if (!saved) throw new SocialError('transient', 'bad_token_response')
      return saved
    } finally { store.del('refresh_lock') }
  }
  /** fn(token): 401 → bir dəfə məcburi yeniləmə və təkrar; yenə 401 → blok (yenidən qoşulana qədər). */
  async function authed(fn) {
    const first = (await refresh()).a
    try { return await fn(first) } catch (e) { if (!(e && e.kind === 'auth')) throw e }
    const second = (await refresh(true)).a
    try { return await fn(second) } catch (e) {
      if (e && e.kind === 'auth') block('api', e.code)
      throw e
    }
  }

  function connectUrl(adminId) {
    const nonce = crypto.randomBytes(16).toString('base64url')
    const id = String(adminId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || '0'
    store.set(nonceKey(nonce), id, now())
    const u = new URL(o.authorizeUrl)
    const q = {
      client_id: clientId, redirect_uri: o.redirectUri, response_type: 'code', scope: [...scopes, ...optional].join(o.scopeSep || ' '),
      state: signState(ns, clientSecret, nonce, now() + STATE_TTL_MS, id), ...(o.authorizeParams || {}),
    }
    for (const [key, v] of Object.entries(q)) u.searchParams.set(key, v)
    return { url: u.toString(), nonce }
  }
  /** → 'connected' | 'scope_missing' | 'denied' | 'bad_state' | 'bad_request' | 'exchange_failed' */
  async function handleCallback({ code, state, error, cookieNonce }) {
    const st = verifyState(ns, clientSecret, state, now())
    if (!st) return 'bad_state'
    const key = nonceKey(st.nonce)
    const row = store.get(key)
    store.del(key)                                 // ilk cəhddə silinir — təkrar işlətmək olmur
    if (!row || row.v !== st.adminId || now() - row.at > STATE_TTL_MS || !sameStr(cookieNonce, st.nonce)) return 'bad_state'
    if (error) return 'denied'
    if (typeof code !== 'string' || !CODE_RE.test(code)) return 'bad_request'
    let rec
    try {
      rec = save(await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: o.redirectUri, ...(o.tokenExtra || {}) }))
    } catch (e) {
      log.warn(`${label}: kod mübadiləsi alınmadı —`, e && (e.code || e.kind))
      return 'exchange_failed'
    }
    if (!rec) return 'exchange_failed'
    // Başqa hesab qoşula bilər — köhnə hesabın adı və avtomatik yükləmə razılığı ona keçməsin
    for (const x of ['auth_error', 'account', 'auto']) store.del(x)
    logged = false
    log.log(`${label}: hesab qoşuldu`)
    return scopeOk(rec) ? 'connected' : 'scope_missing'
  }
  async function disconnect() {
    const rec = record()
    if (rec && o.revokeUrl) {
      try {
        await fetchImpl(o.revokeUrl, {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ token: rec.r }).toString(), signal: AbortSignal.timeout(15000),
        })
      } catch { /* yerli silmə yenə də */ }
    }
    for (const x of ['token', 'auth_error', 'refresh_lock', 'account', 'auto']) store.del(x)
    log.log(`${label}: hesab ayrıldı`)
  }
  /** Saatda bir çağırılır; həftədə bir yeniləyir (Pinterest refresh token-i 60 gün, Google-unku 6 ay işlənməsə ölür). */
  async function keepAlive() {
    const rec = record()
    if (!rec || authError() || now() - rec.at < KEEPALIVE_MS) return false
    try { await refresh(true); return true } catch (e) {
      if (!(e && e.kind === 'auth')) log.warn(`${label}: token yenilənmədi —`, e && (e.code || e.kind))
      return false
    }
  }
  function tokenStatus() {
    const rec = record()
    return rec ? { scopeOk: scopeOk(rec), refreshedAt: rec.at, refreshExpiresAt: rec.rExp } : null
  }
  /** Token-də bu icazə varmı (məs. əlavə youtube scope-u — pleylistlər üçün) */
  const hasScope = (s) => { const rec = record(); return Boolean(rec) && granted(rec).includes(s) }
  return { cookie, record, connected: () => Boolean(record()), authError, authed, connectUrl, handleCallback, disconnect, keepAlive, tokenStatus, hasScope }
}

/** Admin marşrutları üçün ortaq yoxlamalar (instagram.js / tiktok.js ilə eyni qayda). */
function adminGuards({ adminRoleOf, now }) {
  const err = (res, st, code) => res.status(st).json({ error: 'Request failed', code })
  const role = (req) => (adminRoleOf && req.adminUser ? adminRoleOf(req.adminUser.id) : null)
  const adminOnly = (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!req.adminUser || req.adminUser.via !== 'session') return err(res, 403, 'session_required')
    if (!['admin', 'superadmin'].includes(role(req))) return err(res, 403, 'admin_required')
    next()
  }
  const superOnly = (req, res, next) => (role(req) === 'superadmin' ? next() : err(res, 403, 'superadmin_required'))
  const buckets = new Map()
  const allow = (k, max) => {
    const t = now(), b = buckets.get(k)
    if (buckets.size > 200) buckets.clear()
    if (!b || t - b.start >= 3600e3) { buckets.set(k, { start: t, n: 1 }); return true }
    if (b.n >= max) return false
    b.n++
    return true
  }
  const bodyOf = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {})
  return { err, adminOnly, superOnly, allow, bodyOf }
}

const notFound = (res) => res.status(404).set('Cache-Control', 'no-store').json({ error: 'Not found' })

/** GET /<ns>/callback — şəbəkədən qayıdış (admin kukisi gəlmir; yoxlama state + kuki + nonce ilədir). */
function callbackRoute({ router, ns, enabled, oauth, adminPath, log, parseCookies }) {
  router.get(`/${ns}/callback`, async (req, res) => {
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' })
    if (!enabled) return notFound(res)
    const qy = req.query || {}
    const str = (v, max) => (typeof v === 'string' && v.length <= max ? v : '')
    let result
    try {
      result = await oauth.handleCallback({
        code: str(qy.code, 2048), state: str(qy.state, 200), error: str(qy.error, 100), cookieNonce: parseCookies(req.headers.cookie)[oauth.cookie] || '',
      })
    } catch (e) {
      log.error(`${ns} callback:`, e && (e.code || e.message))
      result = 'error'
    }
    res.append('Set-Cookie', `${oauth.cookie}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`)
    return res.redirect(303, `${adminPath}?social=${ns}.${encodeURIComponent(result)}`)
  })
}
/** GET /<ns>/connect — yalnız baş admin, başqa saytdan keçid rədd edilir → razılıq səhifəsinə 302. */
function connectRoute({ router, ns, enabled, oauth, requireAdmin, guards }) {
  const { err, adminOnly, superOnly, allow } = guards
  const live = (req, res, next) => (enabled ? next() : notFound(res))
  router.get(`/${ns}/connect`, live, requireAdmin, adminOnly, superOnly, (req, res) => {
    if (String(req.headers['sec-fetch-site'] || '') === 'cross-site') return err(res, 403, 'cross_site')
    if (!allow(`c:${req.adminUser.id}`, 10)) return err(res, 429, 'rate_limited')
    const { url, nonce } = oauth.connectUrl(req.adminUser.id)
    res.append('Set-Cookie', `${oauth.cookie}=${nonce}; Path=/; Max-Age=${Math.floor(STATE_TTL_MS / 1000)}; HttpOnly; Secure; SameSite=Lax`)
    res.set('Referrer-Policy', 'no-referrer')
    return res.redirect(302, url)
  })
}

module.exports = { SocialError, seal, unseal, signState, verifyState, redirectUriOf, openStore, createOauth, adminGuards, callbackRoute, connectRoute, STATE_TTL_MS }
