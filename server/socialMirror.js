// ═══════════════════════════════════════════════════════════════════════
// Güzgü: Instagram-a gedən post (kart, video, karusel) Telegram KANALINA, Facebook SƏHİFƏSİNƏ və Threads-ə də gedir
// (docs/SOCIAL-MIRROR.md). Məzmunu özü SEÇMİR və yazmır: server/instagram.js → onPublished nə verirsə, o (eyni fayl, eyni caption).
//
// • Hər kanal öz env açarları olmadan TAM SÖNÜLÜDÜR (növbəyə yazmır, şəbəkə sorğusu yoxdur, loga heç nə düşmür):
//     Telegram  TELEGRAM_BOT_TOKEN (botun tokeni) + TELEGRAM_CHANNEL (@ad və ya -100…; bot kanalda admin olmalıdır)
//     Facebook  FB_PAGE_ID + FB_PAGE_TOKEN  (istəyə bağlı FB_API_VERSION, susmaya görə v27.0)
//     Threads   THREADS_USER_ID + THREADS_TOKEN (60 günlük; həftədə bir özü yenilənir)
//   Instagram avtoposteri sönülüdürsə güzgüyə heç nə düşmür.
// • Bir dəfə: social_mirror (network, day, item) UNIQUE + atom "claim" (UPDATE … WHERE status) — kəsintisiz deploy zamanı
//   yanaşı işləyən iki proses eyni postu iki dəfə göndərmir. Son addımdan (postu görünən edən sorğu) ƏVVƏL sətir 'sending' olur:
//   ondan sonra nəticə bilinmirsə (şəbəkə qırıldı, 5xx, proses öldü) → 'unknown', avtomatik təkrar YOXDUR. İstisna Threads:
//   eyni creation_id ilə təkrar threads_publish ikinci post yaratmır (rəsmi sənəd: threads/troubleshooting), ona görə təkrarlanır.
// • Təkrar: 2 / 5 / 15 / 30 dəq (≤ 5 cəhd); avtorizasiya / icazə xətasında kanal 1 saat dayanır, loga BİR dəfə yazılır. 12 saatdan
//   köhnə post göndərilmir (gün keçib).
// • Mətn KƏSİLMİR: caption kanalın həddinə sığmırsa (Telegram 1024, Threads 500) dini mətnsiz qısa variant (başlıq, istinad,
//   keçid) gedir — mətn kartın / videonun özündədir.
// • Token yalnız sorğunun özündədir: xəta kimi yalnız öz kodumuz saxlanır / loglanır (Telegram-da token URL-dədir — fetch
//   xətasının mətni də yazılmır). İstifadəçi məlumatı yoxdur.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const express = require('express')
const { openStore, adminGuards } = require('./socialOauth')
const { classifyError, sealToken, openToken } = require('./instagram')

const NETWORKS = ['telegram', 'facebook', 'threads']
const TG_API = 'https://api.telegram.org'
const FB_API = 'https://graph.facebook.com'
const TH_API = 'https://graph.threads.com'
const TG_CAPTION_MAX = 1024          // sendPhoto / sendVideo caption (core.telegram.org/bots/api)
const TH_TEXT_MAX = 500              // developers.facebook.com/docs/threads/posts
const BACKOFF_MIN = [2, 5, 15, 30]
const MAX_ATTEMPTS = BACKOFF_MIN.length + 1
const MAX_POLLS = 8                  // Threads konteyneri: 30 san, sonra dəqiqədə bir
const STALE_MS = 15 * 60e3           // ən uzun göndəriş (15 MB) bundan qat-qat qısadır
const MAX_AGE_MS = 12 * 3600e3
const PAUSE_MS = 3600e3
const ROW_TTL_MS = 90 * 864e5
const REFRESH_EVERY_MS = 7 * 864e5
const REFRESH_MIN_AGE_MS = 2 * 864e5 // token ən azı 24 saatlıq olmalıdır
const FILE_MAX_BYTES = 50 * 1024 * 1024
const TOKEN_RE = /^[A-Za-z0-9._|-]{20,2048}$/
const ID_RE = /^\d{5,30}$/
const FILE_RE = /^20\d\d-\d\d-\d\d-[a-z0-9-]{1,40}\.(?:jpg|mp4)$/
// Sorğu serverə ÇATMAYIB — təkrar təhlükəsizdir (qalan şəbəkə xətaları qeyri-müəyyəndir)
const NOT_SENT = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT'])

/** kind: auth | rate | transient | ambiguous | fatal | lost.
 * Mesaj — yalnız öz kodumuz (cavabın mətni, URL və token yoxdur). */
class MirrorError extends Error {
  constructor(kind, code, retryMs = 0) { super(code); this.kind = kind; this.code = code; this.retryMs = retryMs }
}

function parseConfig(env = {}) {
  const v = (k) => String(env[k] == null ? '' : env[k]).trim()
  const net = (present, ok) => ({ enabled: present && ok, reason: !present ? 'missing' : ok ? null : 'bad_format' })
  const tg = { token: v('TELEGRAM_BOT_TOKEN'), channel: v('TELEGRAM_CHANNEL') }
  const fb = { id: v('FB_PAGE_ID'), token: v('FB_PAGE_TOKEN'), version: /^v\d{1,3}\.\d{1,2}$/.test(v('FB_API_VERSION')) ? v('FB_API_VERSION') : 'v27.0' }
  const th = { id: v('THREADS_USER_ID'), token: v('THREADS_TOKEN') }
  return {
    telegram: { ...tg, ...net(Boolean(tg.token && tg.channel), /^\d{5,16}:[A-Za-z0-9_-]{20,100}$/.test(tg.token) && /^(?:@[A-Za-z][A-Za-z0-9_]{3,31}|-100\d{5,15})$/.test(tg.channel)) },
    facebook: { ...fb, ...net(Boolean(fb.id && fb.token), ID_RE.test(fb.id) && TOKEN_RE.test(fb.token)) },
    threads: { ...th, ...net(Boolean(th.id && th.token), ID_RE.test(th.id) && TOKEN_RE.test(th.token)) },
  }
}

// ── Mətn ──
const TAGS_RE = /^#\S+(?:\s+#\S+)*$/
/** Threads sayımı: emoji — UTF-8 bayt sayı, qalanı 1 (rəsmi qayda). */
const threadsLength = (s) => [...String(s)].reduce((n, c) => n + (/\p{Extended_Pictographic}/u.test(c) ? Buffer.byteLength(c) : c.length), 0)
/** Tam caption sığırsa o, yoxsa dini mətnsiz qısa variant; o da sığmırsa yalnız 1-ci sətir. Heç biri kəsilmir. */
function fitText(full, short, max, len = (s) => s.length) {
  for (const s of [full, short, String(short || full || '').split('\n')[0]]) if (s && len(s) <= max) return s
  return ''
}
/** Threads: postda yalnız BİR mövzu teqi olur (topic_tag) — heşteq sətri mətndən çıxarılır, ilk mövzu teqi ayrıca verilir. */
function threadsText(full, short) {
  const strip = (s) => String(s || '').split('\n\n').filter((p) => !TAGS_RE.test(p.trim())).join('\n\n')
  const tags = (String(full || '').split('\n\n').map((p) => p.trim()).find((p) => TAGS_RE.test(p)) || '').split(/\s+/).map((t) => t.replace(/^#/, ''))
  const tag = tags.find((t) => t && t !== 'muslimscc' && t.length <= 50 && !/[.&]/.test(t)) || null
  return { text: fitText(strip(full), strip(short), TH_TEXT_MAX, threadsLength), tag }
}

/** opts: { db, cardDir, env?, publicOrigin?, sourceEnabled?, fetchImpl?, now?, log? } */
function createSocialMirror(opts = {}) {
  const { db, cardDir, env = process.env, publicOrigin = 'https://muslims.cc', sourceEnabled = true, fetchImpl = (...a) => fetch(...a), now = () => Date.now(), log = console } = opts
  const cfg = parseConfig(env)
  const origin = String(publicOrigin).replace(/\/+$/, '')
  const active = NETWORKS.filter((n) => cfg[n].enabled)
  for (const n of NETWORKS) if (cfg[n].reason === 'bad_format') log.warn(`Güzgü: ${n} açarlarının formatı yararsızdır — sönülüdür (docs/SOCIAL-MIRROR.md)`)

  const raw = db.raw || db
  raw.exec(`CREATE TABLE IF NOT EXISTS social_mirror (
    id INTEGER PRIMARY KEY,
    network TEXT NOT NULL,
    day TEXT NOT NULL,
    item TEXT NOT NULL,
    payload TEXT NOT NULL,
    state TEXT,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    polls INTEGER NOT NULL DEFAULT 0,
    ref TEXT,
    error TEXT,
    next_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (network, day, item)
  )`)
  const store = openStore(raw, 'mirror')
  const q = {
    add: raw.prepare(`INSERT OR IGNORE INTO social_mirror (network, day, item, payload, status, next_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'queued', ?, ?, ?)`),
    due: raw.prepare(`SELECT * FROM social_mirror WHERE network = ? AND status IN ('queued', 'retry', 'waiting') AND next_at <= ? ORDER BY id LIMIT 1`),
    claim: raw.prepare(`UPDATE social_mirror SET status = 'claimed', updated_at = ? WHERE id = ? AND status IN ('queued', 'retry', 'waiting') AND next_at <= ?`),
    sending: raw.prepare(`UPDATE social_mirror SET status = 'sending', updated_at = ? WHERE id = ? AND status = 'claimed'`),   // 0 sətir — claim köhnəlib, digər proses götürüb
    state: raw.prepare('UPDATE social_mirror SET state = ?, updated_at = ? WHERE id = ?'),
    wait: raw.prepare(`UPDATE social_mirror SET status = 'waiting', polls = polls + 1, next_at = ?, updated_at = ? WHERE id = ?`),
    done: raw.prepare(`UPDATE social_mirror SET status = 'published', ref = ?, error = NULL, updated_at = ? WHERE id = ?`),
    fail: raw.prepare('UPDATE social_mirror SET status = ?, attempts = attempts + 1, state = ?, polls = 0, error = ?, next_at = ?, updated_at = ? WHERE id = ?'),
    expire: raw.prepare(`UPDATE social_mirror SET status = 'failed', error = COALESCE(error, 'expired'), updated_at = ? WHERE status IN ('queued', 'retry', 'waiting') AND created_at < ?`),
    // Proses göndəriş ortasında ölüb: 'claimed' — heç nə görünən olmayıb, təkrar təhlükəsizdir; 'sending' — nəticə bilinmir (Threads istisna)
    staleClaim: raw.prepare(`UPDATE social_mirror SET status = CASE WHEN attempts + 1 >= ${MAX_ATTEMPTS} THEN 'failed' ELSE 'retry' END, attempts = attempts + 1, next_at = ?, updated_at = ? WHERE updated_at < ? AND (status = 'claimed' OR (status = 'sending' AND network = 'threads' AND state IS NOT NULL))`),
    staleSend: raw.prepare(`UPDATE social_mirror SET status = 'unknown', error = 'interrupted', updated_at = ? WHERE status = 'sending' AND updated_at < ?`),
    recent: raw.prepare('SELECT network, day, item, status, attempts, error, updated_at FROM social_mirror ORDER BY id DESC LIMIT ?'),
    purge: raw.prepare('DELETE FROM social_mirror WHERE created_at < ?'),
  }

  /** Instagram dərcindən sonra (server/instagram.js → onPublished). → növbəyə düşən kanal sayı */
  function enqueue(p) {
    if (!active.length || !p || !['image', 'video', 'album'].includes(p.type) || !Array.isArray(p.files) || !p.files.length || p.files.length > 10) return 0
    if (!/^20\d\d-\d\d-\d\d$/.test(String(p.day || '')) || !p.item || !p.files.every((f) => FILE_RE.test(f))) { log.error('Güzgü: yararsız element'); return 0 }
    const payload = JSON.stringify({
      type: p.type, files: p.files, caption: String(p.caption || ''), short: String(p.short || ''), alt: String(p.alt || '').slice(0, 1000),
      alts: Array.isArray(p.alts) ? p.alts.map((a) => String(a || '').slice(0, 1000)) : [], ai: Boolean(p.ai),
    })
    let n = 0
    for (const net of active) n += q.add.run(net, p.day, String(p.item).slice(0, 200), payload, now(), now(), now()).changes
    return n
  }

  // ── HTTP ──
  const fileOf = (name) => {
    if (!FILE_RE.test(name)) throw new MirrorError('fatal', 'bad_file')
    let buf
    try { buf = fs.readFileSync(path.join(cardDir, name)) } catch { throw new MirrorError('fatal', 'file_missing') }
    if (!buf.length || buf.length > FILE_MAX_BYTES) throw new MirrorError('fatal', 'file_size')
    return buf
  }
  const blobOf = (name) => new Blob([fileOf(name)], { type: name.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg' })
  async function request(url, init, timeout) {
    let r
    try { r = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeout) }) } catch (e) {
      const code = String((e && e.cause && e.cause.code) || (e && e.code) || '')
      throw new MirrorError(NOT_SENT.has(code) ? 'transient' : 'ambiguous', 'network')
    }
    let j = null
    try { j = await r.json() } catch { /* */ }
    return { r, j }
  }

  // ── Telegram kanalı: faylın özü yüklənir (multipart) ──
  async function telegram(p, ctx) {
    const c = cfg.telegram
    const caption = fitText(p.caption, p.short, TG_CAPTION_MAX)
    const form = new FormData()
    form.set('chat_id', c.channel)
    let method = 'sendPhoto'
    if (p.type === 'album') {
      method = 'sendMediaGroup'
      form.set('media', JSON.stringify(p.files.map((_, i) => ({ type: 'photo', media: `attach://f${i}`, ...(i === 0 && caption ? { caption } : {}) }))))
      p.files.forEach((f, i) => form.set(`f${i}`, blobOf(f), f))
    } else {
      if (p.type === 'video') { method = 'sendVideo'; form.set('supports_streaming', 'true') }
      if (caption) form.set('caption', caption)
      form.set(p.type === 'video' ? 'video' : 'photo', blobOf(p.files[0]), p.files[0])
    }
    ctx.sending()
    const { r, j } = await request(`${TG_API}/bot${c.token}/${method}`, { method: 'POST', body: form }, 180e3)
    if (j && j.ok) { const m = Array.isArray(j.result) ? j.result[0] : j.result; return { ref: m && Number.isInteger(m.message_id) ? String(m.message_id) : '' } }
    const code = Number(j && j.error_code) || r.status
    if (code === 429) throw new MirrorError('rate', 'tg_429', Math.min(3600, Number(j && j.parameters && j.parameters.retry_after) || 0) * 1000)
    const desc = String((j && j.description) || '')
    if (code === 401 || code === 403 || (code === 400 && /chat not found|administrator|not enough rights|have no rights/i.test(desc))) throw new MirrorError('auth', `tg_${code}`)
    throw new MirrorError(code >= 500 || r.ok ? 'ambiguous' : 'fatal', `tg_${code}`)
  }

  // ── Meta Graph (Facebook, Threads): token yalnız Authorization başlığında ──
  async function graph(base, method, pathname, params, token, { form = null, timeout = 60e3 } = {}) {
    const url = new URL(base + pathname)
    const headers = { Authorization: `Bearer ${token}` }
    let body
    if (form) body = form
    else if (method === 'GET') for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
    else { body = new URLSearchParams(params).toString(); headers['Content-Type'] = 'application/x-www-form-urlencoded' }
    const { r, j } = await request(url.toString(), { method, headers, body }, timeout)
    if (r.ok && j && !j.error) return j
    const e = (j && j.error) || {}
    const k = classifyError(e, r.status)
    const code = `graph_${Number(e.code) || r.status}${Number(e.error_subcode) ? `_${Number(e.error_subcode)}` : ''}`
    throw new MirrorError({ auth: 'auth', limit: 'rate', rate: 'rate', transient: 'ambiguous' }[k] || 'fatal', code)
  }
  const idOf = (v) => { const s = String(v || ''); if (!/^\d{1,40}(?:_\d{1,40})?$/.test(s)) throw new MirrorError('ambiguous', 'bad_response'); return s }

  // ── Facebook səhifəsi: şəkil — /photos, karusel — dərc olunmamış şəkillər + /feed, video — Reel (3 addım) ──
  async function facebook(p, ctx) {
    const c = cfg.facebook
    const api = (pathname, params, o) => graph(`${FB_API}/${c.version}`, 'POST', pathname, params, c.token, o)
    const photo = (f, extra) => {
      const form = new FormData()
      for (const [k, v] of Object.entries(extra)) if (v) form.set(k, v)
      form.set('source', blobOf(f), f)
      return api(`/${c.id}/photos`, null, { form, timeout: 120e3 })
    }
    if (p.type === 'image') {
      ctx.sending()
      const j = await photo(p.files[0], { caption: p.caption, alt_text_custom: p.alt, published: 'true' })
      return { ref: idOf(j.post_id || j.id) }
    }
    if (p.type === 'album') {
      const ids = []
      for (let i = 0; i < p.files.length; i++) ids.push(idOf((await photo(p.files[i], { published: 'false', alt_text_custom: p.alts[i] || '' })).id))
      ctx.sending()
      const j = await api(`/${c.id}/feed`, { message: p.caption, ...Object.fromEntries(ids.map((id, i) => [`attached_media[${i}]`, JSON.stringify({ media_fbid: id })])) })
      return { ref: idOf(j.id) }
    }
    const buf = fileOf(p.files[0])
    const vid = idOf((await api(`/${c.id}/video_reels`, { upload_phase: 'start' })).video_id)
    const up = await request(`https://rupload.facebook.com/video-upload/${c.version}/${vid}`, {
      method: 'POST', body: buf, headers: { Authorization: `OAuth ${c.token}`, offset: '0', file_size: String(buf.length), 'Content-Type': 'application/octet-stream' },
    }, 180e3)
    if (!up.r.ok || !up.j || up.j.success !== true) throw new MirrorError(up.r.status === 401 || up.r.status === 403 ? 'auth' : 'transient', `upload_${up.r.status}`)
    ctx.sending()
    const j = await api(`/${c.id}/video_reels`, { upload_phase: 'finish', video_id: vid, video_state: 'PUBLISHED', description: p.caption })
    if (j.success !== true) throw new MirrorError('ambiguous', 'bad_response')
    return { ref: vid }
  }

  // ── Threads: konteyner (faylı Threads özü /api/ig/card/-dan çəkir) → status → threads_publish. Gözləmə bazadadır (state =
  //    konteyner id-si): proses dəyişsə də davam edir, tick-i saxlamır. ──
  function threadsToken() { const r = store.get('threads_token'); return r ? openToken(cfg.threads.token, r.v) : null }
  const thToken = () => { const r = threadsToken(); return r ? r.t : cfg.threads.token }
  const thApi = (method, pathname, params) => graph(`${TH_API}/v1.0`, method, pathname, params, thToken())
  async function threads(p, ctx) {
    const id = cfg.threads.id
    let cid = ctx.row.state
    if (!cid) {
      const { text, tag } = threadsText(p.caption, p.short)
      const url = (f) => `${origin}/api/ig/card/${f}`
      const common = { text, ...(tag ? { topic_tag: tag } : {}), ...(p.ai ? { is_made_with_ai: 'true' } : {}) }
      const media = (f, alt) => ({ ...(f.endsWith('.mp4') ? { media_type: 'VIDEO', video_url: url(f) } : { media_type: 'IMAGE', image_url: url(f) }), ...(alt ? { alt_text: alt } : {}) })
      let params = { ...media(p.files[0], p.alt), ...common }
      if (p.type === 'album') {
        const kids = []
        for (let i = 0; i < p.files.length; i++) kids.push(idOf((await thApi('POST', `/${id}/threads`, { ...media(p.files[i], p.alts[i]), is_carousel_item: 'true' })).id))
        params = { media_type: 'CAROUSEL', children: kids.join(','), ...common }
      }
      cid = idOf((await thApi('POST', `/${id}/threads`, params)).id)
      ctx.setState(cid)
      return { waitMs: 30e3 }
    }
    const s = await thApi('GET', `/${cid}`, { fields: 'status,error_message' })
    if (s.status === 'IN_PROGRESS') return { waitMs: 60e3 }
    if (s.status === 'ERROR' || s.status === 'EXPIRED') { ctx.setState(null); throw new MirrorError('transient', `container_${String(s.status).toLowerCase()}`) }
    // FINISHED və ya PUBLISHED: eyni creation_id ilə təkrar sorğu ikinci post yaratmır, mövcud postun id-sini qaytarır
    ctx.sending()
    const j = await thApi('POST', `/${id}/threads_publish`, { creation_id: cid })
    return { ref: idOf(j.id) }
  }

  const SEND = { telegram, facebook, threads }
  const paused = new Map(), logged = new Set()

  async function step(net) {
    const t = now()
    if ((paused.get(net) || 0) > t) return 0
    const due = q.due.get(net, t)
    if (!due || q.claim.run(t, due.id, t).changes !== 1) return 0          // digər proses götürüb
    const row = { ...due }
    let sending = false
    const ctx = {
      row,
      setState: (s) => { row.state = s; q.state.run(s, now(), row.id) },
      sending: () => { if (q.sending.run(now(), row.id).changes !== 1) throw new MirrorError('lost', 'claim_lost'); sending = true },
    }
    try {
      const out = await SEND[net](JSON.parse(row.payload), ctx)
      if (out.waitMs) {
        if (row.polls + 1 > MAX_POLLS) { ctx.setState(null); throw new MirrorError('transient', 'container_timeout') }
        q.wait.run(now() + out.waitMs, now(), row.id)
        return 0
      }
      q.done.run(out.ref || null, now(), row.id)
      log.log(`Güzgü: ${net} — ${row.day} ${row.item}`)
      return 1
    } catch (e) {
      const known = e instanceof MirrorError
      if (known && e.kind === 'lost') return 0
      const kind = known ? e.kind : sending ? 'ambiguous' : 'fatal'
      const code = known ? e.code : 'internal'
      if (!known) log.error(`Güzgü: ${net} daxili xəta —`, e && e.name)
      const attempts = row.attempts + 1
      const unknown = kind === 'ambiguous' && sending && net !== 'threads'
      const retry = !unknown && kind !== 'fatal' && attempts < MAX_ATTEMPTS
      let wait = Math.max(BACKOFF_MIN[Math.min(attempts - 1, BACKOFF_MIN.length - 1)] * 60e3, (known && e.retryMs) || 0)
      if (kind === 'auth') {
        wait = PAUSE_MS
        paused.set(net, now() + PAUSE_MS)
        if (!logged.has(net)) { logged.add(net); log.error(`Güzgü: ${net} — icazə xətası (${code}); hər saat yenidən yoxlanır. Token / kanal icazələri: docs/SOCIAL-MIRROR.md`) }
      }
      q.fail.run(unknown ? 'unknown' : retry ? 'retry' : 'failed', row.state, code, now() + wait, now(), row.id)
      if (kind !== 'auth') log.warn(`Güzgü: ${net} ${row.day} ${row.item} — ${code}${unknown ? ', nəticə bilinmir (təkrar yoxdur)' : retry ? `, təkrar ${Math.round(wait / 60e3)} dəq sonra` : ', dayandı'}`)
      return 0
    }
  }

  /** Hər kanal üçün ən çox bir addım (server.js: 30 saniyədə bir). Ardıcıl: eyni vaxtda yaddaşda yalnız bir video olur (api — 320 MB). */
  let busy = false
  async function tick() {
    if (!active.length || busy) return 0
    busy = true
    let n = 0
    try {
      const t = now()
      q.staleClaim.run(t, t, t - STALE_MS)
      q.staleSend.run(t, t - STALE_MS)
      q.expire.run(t, t - MAX_AGE_MS)
      for (const net of active) n += await step(net)
    } finally { busy = false }
    return n
  }

  /** Threads tokeni: həftədə bir yenilənir (th_refresh_token), bazada AES-256-GCM ilə (açar env tokenindən — instagram.js ilə eyni). */
  async function refreshTick() {
    if (!cfg.threads.enabled) return false
    const t = now(), rec = threadsToken()
    let since = rec ? rec.refreshedAt : null
    if (!since) {
      const seen = `threads_seen:${crypto.createHash('sha256').update(cfg.threads.token).digest('base64url').slice(0, 16)}`
      store.claim(seen, '1', t)
      since = store.get(seen).at
    }
    if (t - since < (rec ? REFRESH_EVERY_MS : REFRESH_MIN_AGE_MS)) return false
    if (!store.claim(`once:threads_refresh:${new Date(t).toISOString().slice(0, 10)}`, '1', t)) return false      // gündə bir proses
    try {
      // Rəsmi sənəd tokeni access_token parametrində istəyir — bu URL heç yerdə loglanmır
      const j = await graph(TH_API, 'GET', '/refresh_access_token', { grant_type: 'th_refresh_token', access_token: thToken() }, thToken())
      const nt = String(j.access_token || '')
      if (!TOKEN_RE.test(nt)) throw new MirrorError('fatal', 'bad_response')
      store.set('threads_token', sealToken(cfg.threads.token, { t: nt, refreshedAt: t, expiresAt: Number(j.expires_in) > 0 ? t + Number(j.expires_in) * 1000 : null }), t)
      return true
    } catch (e) {
      log.warn(`Güzgü: Threads tokeni yenilənmədi (${e instanceof MirrorError ? e.code : 'internal'}) — sabah yenidən`)
      return false
    }
  }

  function status() {
    const rec = cfg.threads.enabled ? threadsToken() : null
    return {
      source: Boolean(sourceEnabled),
      networks: NETWORKS.map((n) => ({ id: n, enabled: cfg[n].enabled, reason: cfg[n].reason, paused: (paused.get(n) || 0) > now() })),
      threadsExpiresAt: rec ? rec.expiresAt || null : null,
      posts: q.recent.all(30).map((r) => ({ ...r })),
    }
  }

  function adminRouter({ requireAdmin, adminRoleOf }) {
    const r = express.Router()
    const { adminOnly, allow, err } = adminGuards({ adminRoleOf, now })
    r.get('/admin/social-mirror', requireAdmin, adminOnly, (req, res) => {
      if (!allow(`s:${req.adminUser.id}`, 600)) return err(res, 429, 'rate_limited')
      return res.json(status())
    })
    return r
  }

  return {
    enabled: active.length > 0, active, enqueue, tick, refreshTick, status, adminRouter,
    purge: (t = now()) => q.purge.run(t - ROW_TTL_MS).changes + store.purge(t),
  }
}

module.exports = { createSocialMirror, parseConfig, fitText, threadsText, threadsLength, NETWORKS, TG_CAPTION_MAX, TH_TEXT_MAX, MAX_ATTEMPTS }
