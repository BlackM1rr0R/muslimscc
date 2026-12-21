// ═══════════════════════════════════════════════════════════════════════
// Pinterest — günün ayə / hədis / dua (ad) kartını sahibin lövhəsinə Pin kimi əlavə edir, keçid — muslims.cc-dəki səhifə (docs/PINTEREST.md)
//
// • Pinterest API v5 (sənəd 2026-12-21): POST /v5/pins (image_base64 — açıq şəkil ünvanı lazım deyil), GET /v5/boards, /v5/user_account.
// • PLANLAYICI YOXDUR (qəsdən). Pinterest Developer Guidelines: "the end user must choose each Pin to be published" — hər pini sahib
//   paneldə özü işarələyib "Paylaş" basır. Avtomatik dərc qaydaya ziddir.
// • "you may not store any information accessed through any Pinterest Materials" — lövhələr, hesab adı, pin id bazada SAXLANMIR, hər
//   dəfə canlı soruşulur. Bazada yalnız öz qeydimiz: gün, yuva, vəziyyət (təkrar pin olmasın).
// • TAM SÖNÜLÜ: PINTEREST_ENABLED=1 + PINTEREST_APP_ID + PINTEREST_APP_SECRET yoxdursa — şəbəkə yoxdur, /api/pinterest/* → 404.
// • Trial girişində pinləri yalnız yaradan görür; hamıya açıq pin üçün Standard giriş lazımdır. PINTEREST_SANDBOX=1 → api-sandbox.
// • Kartları server/instagram.js çəkir (prepare) — burada yalnız nəticə işlədilir, Instagram cədvəlinə toxunmur.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const express = require('express')
const IG = require('./instagram')
const { nowAt } = require('./telegramBot')
const { parseCookies } = require('./auth')
const { SocialError, redirectUriOf, openStore, createOauth, adminGuards, callbackRoute, connectRoute } = require('./socialOauth')

const TZ = 'Asia/Baku'
const NS = 'pinterest'
const SCOPES = ['boards:read', 'boards:write', 'pins:read', 'pins:write', 'user_accounts:read']
const SLOTS = ['ayah', 'hadith', 'extra']      // instagram.js yuva indeksləri: 0, 1, 2
const LANGS = ['en', 'az', 'ru', 'tr', 'ar']
const TITLE_MAX = 100
const DESC_MAX = 800
const STALE_MS = 15 * 60e3
const BOARD_RE = /^\d{1,30}$/
const CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/

function parseConfig(env = {}, origin = 'https://muslims.cc') {
  const clientId = String(env.PINTEREST_APP_ID || '').trim()
  const clientSecret = String(env.PINTEREST_APP_SECRET || '').trim()
  let reason = null
  if (env.PINTEREST_ENABLED !== '1') reason = 'disabled'
  else if (!clientId || !clientSecret) reason = 'missing_credentials'
  else if (!/^\d{4,30}$/.test(clientId) || !/^[\x21-\x7e]{16,256}$/.test(clientSecret)) reason = 'bad_format'
  const lang = String(env.PINTEREST_LANG || '').trim()
  const sandbox = String(env.PINTEREST_SANDBOX || '').trim() === '1'
  return {
    enabled: !reason, reason, clientId, clientSecret, lang: LANGS.includes(lang) ? lang : 'en', sandbox,
    api: sandbox ? 'https://api-sandbox.pinterest.com/v5' : 'https://api.pinterest.com/v5',
    redirectUri: redirectUriOf(env.PINTEREST_REDIRECT_URI, origin, NS),
  }
}
/** Sahibin redaktə etdiyi mətn → string | null */
function validText(v, max, required = false) {
  if (typeof v !== 'string') return null
  const s = v.replace(/\r\n?/g, '\n').trim()
  return (required && !s) || s.length > max || CTRL_RE.test(s) ? null : s
}
/** Pinin mətni: saytın öz məzmunu. Dini mətn KƏSİLMİR — 800 simvola sığmırsa yalnız başlıq və mənbə (mətn kartın özündədir). */
function pinText(c, lang) {
  const line = IG.firstLine(c)
  const full = [c.text || c.ar, `— ${c.ref}`].join('\n\n')
  const short = `${c.title} — ${c.ref}`
  return {
    title: line.length <= TITLE_MAX ? line : c.title,
    description: full.length <= DESC_MAX ? full : short.length <= DESC_MAX ? short : c.title,
    alt: IG.altTextFor(c, lang).slice(0, 500), link: c.link,
  }
}

/** opts: { db, cards: { prepare(day, slotIndex, { formats, lang }) }, env?, publicOrigin?, adminPath?, fetchImpl?, now?, sleep?, log? } */
function createPinterest(opts = {}) {
  const {
    db, cards, env = process.env, publicOrigin = 'https://muslims.cc', fetchImpl = (...a) => fetch(...a), now = () => Date.now(),
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = console,
  } = opts
  const cfg = parseConfig(env, String(publicOrigin).replace(/\/+$/, ''))
  const adminPath = typeof opts.adminPath === 'string' && /^\/[a-z0-9/-]{2,60}$/.test(opts.adminPath) ? opts.adminPath : '/account/panel'
  const store = openStore(db.raw || db, NS)
  const oauth = createOauth({
    ns: NS, label: 'Pinterest', store, clientId: cfg.clientId, clientSecret: cfg.clientSecret, redirectUri: cfg.redirectUri, scopes: SCOPES, scopeSep: ',',
    authorizeUrl: 'https://www.pinterest.com/oauth/', tokenUrl: `${cfg.api}/oauth/token`, tokenExtra: { continuous_refresh: 'true' }, basicAuth: true,
    fetchImpl, now, sleep, log,
  })
  const today = () => nowAt(TZ, now()).dateKey

  /** API çağırışı. POST-da şəbəkə xətası / 5xx → 'unknown': pin yaranmış ola bilər, avtomatik təkrar yoxdur. */
  async function api(method, p, token, body) {
    const lost = method === 'POST' ? 'unknown' : 'transient'
    let r
    try {
      r = await fetchImpl(`${cfg.api}${p}`, {
        method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000),
      })
    } catch { throw new SocialError(lost, 'network', 0) }
    let j = null
    try { j = await r.json() } catch { /* */ }
    if (r.ok) return j || {}
    const raw = JSON.stringify(j || {})
    const code = raw.includes('PINNER_DATA_ACCESS_DENIED') ? 'PINNER_DATA_ACCESS_DENIED'
      : /trial/i.test(raw) ? 'trial_access'
        : `http_${r.status}${j && /^\d{1,6}$/.test(String(j.code)) ? `_${j.code}` : ''}`
    if (r.status === 401) throw new SocialError('auth', code, 401)
    if (r.status === 429) throw new SocialError('limit', 'rate_limited', 429)
    throw new SocialError(r.status >= 500 ? lost : 'config', code, r.status)
  }

  // Günün kartları (yalnız bu prosesin yaddaşında, yalnız cari gün); eyni anda bir render — server 1 GB
  const cache = new Map()
  let chain = Promise.resolve()
  function card(day, i) {
    for (const x of cache.keys()) if (!x.startsWith(`${day}|`)) cache.delete(x)
    const k = `${day}|${i}`
    if (!cache.has(k)) {
      const p = chain
        .then(() => cards.prepare(day, i, { formats: ['feed'], lang: cfg.lang }))
        .then((r) => (r ? { jpeg: r.cards.feed, kind: r.content.kind, text: pinText(r.content, cfg.lang) } : null))
      chain = p.catch(() => {})
      p.then((r) => { if (!r) cache.delete(k) }, () => cache.delete(k))
      cache.set(k, p)
    }
    return cache.get(k)
  }

  function precheck() {
    if (!cfg.enabled) return 'disabled'
    if (!oauth.connected()) return 'not_connected'
    return oauth.authError() ? 'auth_error' : null
  }
  /** Canlı: hesab adı + lövhələr (bazada saxlanmır). */
  async function boards() {
    const acc = await oauth.authed((t) => api('GET', '/user_account', t))
    const list = []
    let bookmark = ''
    for (let i = 0; i < 4; i++) {
      const q = `/boards?page_size=100${bookmark ? `&bookmark=${encodeURIComponent(bookmark)}` : ''}`
      const j = await oauth.authed((t) => api('GET', q, t))
      for (const b of Array.isArray(j.items) ? j.items : []) {
        if (b && BOARD_RE.test(String(b.id))) list.push({ id: String(b.id), name: String(b.name || '').slice(0, 180), privacy: String(b.privacy || '').slice(0, 20) })
      }
      bookmark = typeof j.bookmark === 'string' ? j.bookmark : ''
      if (!bookmark) break
    }
    return { username: typeof acc.username === 'string' ? acc.username.slice(0, 80) : null, business: acc.account_type === 'BUSINESS', boards: list }
  }

  /** Sahibin işarələdiyi pinlər: { boardId, pins: [{ slot, title, description }] } → { ok, slots, run() } | { error } */
  function publish({ boardId, pins } = {}) {
    if (typeof boardId !== 'string' || !BOARD_RE.test(boardId)) return { error: 'board_required' }
    if (!Array.isArray(pins) || !pins.length || pins.length > SLOTS.length) return { error: 'bad_slot' }
    const jobs = []
    for (const p of pins) {
      if (!p || typeof p !== 'object' || !SLOTS.includes(p.slot) || jobs.some((x) => x.slot === p.slot)) return { error: 'bad_slot' }
      const title = validText(p.title, TITLE_MAX, true), description = validText(p.description, DESC_MAX)
      if (title == null || description == null) return { error: 'bad_text' }
      jobs.push({ slot: p.slot, title, description })
    }
    const pre = precheck()
    if (pre) return { error: pre }
    const day = today(), t = now(), taken = []
    store.post.stale.run(t, t - STALE_MS)
    for (const j of jobs) {
      const fresh = store.post.claim.run(day, j.slot, j.slot, null, t, t).changes === 1
      const row = store.post.get.get(day, j.slot)
      if (fresh || store.post.retakeManual.run(null, t, row.id).changes === 1) taken.push({ ...j, id: row.id })
    }
    if (!taken.length) return { error: 'already' }
    const run = async () => {
      let n = 0
      for (const x of taken) {
        try {
          const c = await card(day, SLOTS.indexOf(x.slot))
          if (!c) throw new SocialError('fatal', 'no_card')
          const body = {
            board_id: boardId, title: x.title, description: x.description, link: c.text.link, alt_text: c.text.alt,       // keçid həmişə serverdən
            media_source: { source_type: 'image_base64', content_type: 'image/jpeg', data: c.jpeg.toString('base64') },
          }
          await oauth.authed((tok) => api('POST', '/pins', tok, body))
          store.post.finish.run('published', null, null, null, null, now(), x.id)
          n++
        } catch (e) {
          const code = String((e && e.code) || 'error').slice(0, 80)
          store.post.finish.run(e && e.kind === 'unknown' ? 'unknown' : 'failed', null, null, code, null, now(), x.id)
          log.warn(`Pinterest: ${day} ${x.slot} — ${(e && e.kind) || 'fatal'} (${code})`)
        }
      }
      if (n) log.log(`Pinterest: ${day} — ${n} pin paylaşıldı`)
      return n
    }
    return { ok: true, slots: taken.map((x) => x.slot), run }
  }

  function status() {
    const day = today()
    if (cfg.enabled) store.post.stale.run(now(), now() - STALE_MS)
    return {
      enabled: cfg.enabled, reason: cfg.reason, sandbox: cfg.sandbox, lang: cfg.lang, connected: cfg.enabled && oauth.connected(), authError: oauth.authError(),
      token: cfg.enabled ? oauth.tokenStatus() : null, redirectUri: cfg.enabled ? cfg.redirectUri : null, day, timezone: TZ,
      items: SLOTS.map((slot) => { const r = store.post.get.get(day, slot); return { slot, post: r ? { status: r.status, error: r.error } : null } }),
      posts: store.post.recent.all(21),
    }
  }
  /** Bu günün 3 kartının mətni (kartlar burada çəkilir). */
  async function preview() {
    const day = today()
    const items = []
    for (let i = 0; i < SLOTS.length; i++) {
      let c = null
      try { c = await card(day, i) } catch (e) { log.warn('Pinterest: kart hazırlanmadı —', e && (e.kind || e.message)) }
      items.push({ slot: SLOTS[i], kind: c ? c.kind : null, ready: Boolean(c), ...(c ? c.text : { title: '', description: '', alt: '', link: null }) })
    }
    return { day, items }
  }

  const router = express.Router()
  callbackRoute({ router, ns: NS, enabled: cfg.enabled, oauth, adminPath, log, parseCookies })
  function adminRouter({ requireAdmin, adminRoleOf }) {
    const r = express.Router()
    const guards = adminGuards({ adminRoleOf, now })
    const { err, adminOnly, superOnly, allow, bodyOf } = guards
    const json = express.json({ limit: '16kb' })
    connectRoute({ router: r, ns: NS, enabled: cfg.enabled, oauth, requireAdmin, guards })
    r.get('/admin/pinterest', requireAdmin, adminOnly, (req, res) => res.json(status()))
    r.get('/admin/pinterest/boards', requireAdmin, adminOnly, superOnly, async (req, res) => {
      const pre = precheck()
      if (pre) return err(res, 409, pre)
      if (!allow(`b:${req.adminUser.id}`, 60)) return err(res, 429, 'rate_limited')
      try { return res.json(await boards()) } catch (e) { return err(res, 502, (e && e.code) || 'error') }
    })
    r.get('/admin/pinterest/cards', requireAdmin, adminOnly, superOnly, async (req, res) => {
      if (!cfg.enabled) return err(res, 409, 'disabled')
      if (!allow(`k:${req.adminUser.id}`, 60)) return err(res, 429, 'rate_limited')
      try { return res.json(await preview()) } catch { return err(res, 500, 'error') }
    })
    r.get('/admin/pinterest/card/:slot', requireAdmin, adminOnly, superOnly, async (req, res) => {
      const i = SLOTS.indexOf(String(req.params.slot))
      if (!cfg.enabled || i < 0) return err(res, 404, 'not_found')
      if (!allow(`i:${req.adminUser.id}`, 240)) return err(res, 429, 'rate_limited')
      try {
        const c = await card(today(), i)
        if (!c) return err(res, 404, 'not_found')
        res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' })
        return res.send(c.jpeg)
      } catch { return err(res, 502, 'render_failed') }
    })
    r.post('/admin/pinterest/publish', requireAdmin, adminOnly, superOnly, json, (req, res) => {
      const b = bodyOf(req)
      if (b.confirm !== true) return err(res, 400, 'confirm_required')
      if (!allow(`p:${req.adminUser.id}`, 12)) return err(res, 429, 'rate_limited')
      const out = publish(b)
      if (out.error) return err(res, ['disabled', 'not_connected', 'auth_error', 'already'].includes(out.error) ? 409 : 400, out.error)
      out.run().catch((e) => log.error('Pinterest publish:', e && e.message))
      return res.status(202).json({ ok: true, slots: out.slots })
    })
    r.post('/admin/pinterest/disconnect', requireAdmin, adminOnly, superOnly, json, async (req, res) => {
      if (bodyOf(req).confirm !== true) return err(res, 400, 'confirm_required')
      if (!cfg.enabled) return err(res, 409, 'disabled')
      if (!allow(`d:${req.adminUser.id}`, 6)) return err(res, 429, 'rate_limited')
      await oauth.disconnect()
      return res.json({ ok: true })
    })
    return r
  }

  return {
    enabled: cfg.enabled, config: cfg, router, adminRouter, status, boards, preview, publish, purge: () => store.purge(now()),
    keepAlive: () => (cfg.enabled ? oauth.keepAlive() : Promise.resolve(false)), _oauth: oauth, _store: store,
  }
}

module.exports = { createPinterest, parseConfig, pinText, SCOPES, SLOTS }
