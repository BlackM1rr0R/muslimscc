// ═══════════════════════════════════════════════════════════════════════
// YouTube Shorts — günün 3 videosunu (Instagram / TikTok ilə EYNİ MP4) sahibin öz kanalına yükləyir (docs/YOUTUBE.md)
//
// • YouTube Data API v3, videos.insert, resumable upload (sənəd 2026-12-21): scope YALNIZ youtube.upload. Şaquli, ≤ 3 dəq video
//   özü Shorts sayılır. Yoxlanmamış (unverified) layihədən yükləmə 2026-11-02-dən məcburi "private" DEYİL.
// • TAM SÖNÜLÜ: YOUTUBE_ENABLED=1 + YOUTUBE_CLIENT_ID + YOUTUBE_CLIENT_SECRET yoxdursa — şəbəkə sorğusu yoxdur, /api/youtube/* → 404.
//   Açarlar olsa da baş admin hesabı qoşmayınca və görünməni seçməyincə heç nə yüklənmir.
// • YouTube Developer Policies / Required Minimum Functionality: başlıq, təsvir və görünmə istifadəçi tərəfindən seçilir, yükləmə
//   onun açıq razılığı ilədir. İki yol: "Yüklə" (bir video) və ya "Hər gün avtomatik" açarı (görünmə seçilərək; hər an söndürülür).
// • Bir gündə yuva üzrə bir dəfə: social_posts (network, day, slot) UNIQUE — kəsintisiz deploydakı iki proses təkrar yükləmir.
//   Baytlar göndəriləndən sonra nəticə bilinmirsə (şəbəkə qırıldı, proses öldü) → 'unknown', avtomatik təkrar YOXDUR.
// • Video faylları və mətn server/tiktok.js-dən (mediaInfo, captionFor) — yalnız oxunur, Instagram cədvəlinə toxunmur.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const express = require('express')
const { nowAt } = require('./telegramBot')
const { parseCookies } = require('./auth')
const { parseTimes, SLOT_KEYS } = require('./tiktok')
const { SocialError, redirectUriOf, openStore, createOauth, adminGuards, callbackRoute, connectRoute } = require('./socialOauth')
const FILMS = require('./films')

const TZ = 'Asia/Baku'
const NS = 'youtube'
const UPLOAD_URL = 'https://www.googleapis.com/upload/youtube/v3/videos'
const SCOPES = ['https://www.googleapis.com/auth/youtube.upload']
const PRIVACY = ['public', 'unlisted', 'private']
const DEFAULT_TIMES = '10:00,15:00,20:00'      // hədis, dua / ad, Quran passajı (Asia/Baku)
const TIMES_RE = /^\s*(off|([01]?\d|2[0-3]):[0-5]\d)\s*(,\s*(off|([01]?\d|2[0-3]):[0-5]\d)\s*){2}$/i
// HİBRİD günlük filmlər (SOCIAL_DAILY_FILMS=1): 3 film Shorts kimi; IG-dən bir az sonra (eyni MP4 eyni dəqiqədə iki yerə getməsin)
const DEFAULT_FILM_TIMES = ['09:30', '14:30', '19:30']
function parseFilmTimes(raw, def = DEFAULT_FILM_TIMES) {
  const out = []
  for (const s of String(raw || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(s)
    if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return def.slice()
    out.push(`${m[1].padStart(2, '0')}:${m[2]}`)
  }
  return out.length === 3 ? out : def.slice()
}
// GÜNLÜK UZUN FİLM (SOCIAL_DAILY_LONGFILM=1): gündə 1 adi (Shorts DEYİL, 16:9, 2–3+ dəq) video — server/longfilm-queue.js
const DEFAULT_LONG_TIME = '20:00'
const parseLongTime = (raw) => { const m = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(String(raw || '')); return m && Number(m[1]) <= 23 && Number(m[2]) <= 59 ? `${m[1].padStart(2, '0')}:${m[2]}` : DEFAULT_LONG_TIME }
const LONG_MAX_BYTES = 100 * 1024 * 1024
const SMALL_MAX_BYTES = 16 * 1024 * 1024     // bundan böyük fayl hissə-hissə (diskdən) göndərilir — api konteyneri 320 MB-dır
const CHUNK_BYTES = 8 * 1024 * 1024          // 256 KiB-ın misli (YouTube resumable upload tələbi)
const TITLE_MAX = 100
const DESC_MAX_BYTES = 5000
const CATCHUP_MIN = 240
const STALE_MS = 30 * 60e3   // ən uzun yükləmə (~22 dəq) bitmədən "unknown" sayılmasın
const BACKOFF_MIN = [5, 15, 45]
const PUT_TRIES = 4
const ID_RE = /^[A-Za-z0-9_-]{5,32}$/
const CTRL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
const LIMIT = new Set(['uploadLimitExceeded', 'quotaExceeded', 'dailyLimitExceeded'])
const CONFIG = new Set(['youtubeSignupRequired', 'accessNotConfigured', 'forbidden', 'insufficientPermissions', 'channelClosed', 'channelSuspended'])
const TRANSIENT = new Set(['rateLimitExceeded', 'userRateLimitExceeded', 'backendError'])

function parseConfig(env = {}, origin = 'https://muslims.cc') {
  const clientId = String(env.YOUTUBE_CLIENT_ID || '').trim()
  const clientSecret = String(env.YOUTUBE_CLIENT_SECRET || '').trim()
  let reason = null
  if (env.YOUTUBE_ENABLED !== '1') reason = 'disabled'
  else if (!clientId || !clientSecret) reason = 'missing_credentials'
  else if (!/^[A-Za-z0-9_-]{8,120}\.apps\.googleusercontent\.com$/.test(clientId) || !/^[\x21-\x7e]{16,256}$/.test(clientSecret)) reason = 'bad_format'
  const times = String(env.YOUTUBE_TIMES || '')
  return {
    enabled: !reason, reason, clientId, clientSecret,
    slots: parseTimes(TIMES_RE.test(times) ? times : DEFAULT_TIMES),
    dailyFilms: String(env.SOCIAL_DAILY_FILMS || '') === '1', filmTimes: parseFilmTimes(env.YOUTUBE_FILM_TIMES),
    dailyLong: String(env.SOCIAL_DAILY_LONGFILM || '') === '1', longTime: String(env.YOUTUBE_LONG_TIME || '').trim().toLowerCase() === 'off' ? null : parseLongTime(env.YOUTUBE_LONG_TIME),
    redirectUri: redirectUriOf(env.YOUTUBE_REDIRECT_URI, origin, NS),
  }
}

const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
/** Başlıq: 1–100 simvol, "<" ">" yox (YouTube qaydası), bir sətir. → string | null */
function validTitle(v) {
  if (typeof v !== 'string') return null
  const s = v.replace(/\s+/g, ' ').trim()
  return s && s.length <= TITLE_MAX && !/[<>]/.test(s) && !CTRL_RE.test(s) ? s : null
}
/** Təsvir: ≤ 5000 BAYT (UTF-8), "<" ">" yox. → string | null */
function validDescription(v) {
  if (typeof v !== 'string') return null
  const s = v.replace(/\r\n?/g, '\n').trim()
  return Buffer.byteLength(s, 'utf8') <= DESC_MAX_BYTES && !/[<>]/.test(s) && !CTRL_RE.test(s) ? s : null
}
/** Hazır caption → { title, description }. Dini mətn KƏSİLMİR: sığmırsa mətn abzasları bütöv çıxarılır (mətn videodadır). */
function textFrom(caption) {
  const parts = String(caption || '').split('\n\n').filter(Boolean)
  const first = parts[0] || ''
  const title = validTitle(first) || validTitle(first.split(':')[0]) || 'muslims.cc'
  const description = validDescription(parts.join('\n\n'))
    ?? validDescription([first, ...parts.slice(1).slice(-3)].join('\n\n'))
    ?? 'https://muslims.cc'
  return { title, description }
}

/** opts: { db, media: { mediaInfo, captionFor, cardDir }, env?, publicOrigin?, adminPath?, fetchImpl?, now?, sleep?, log? } */
function createYouTube(opts = {}) {
  const {
    db, media, env = process.env, publicOrigin = 'https://muslims.cc', fetchImpl = (...a) => fetch(...a), now = () => Date.now(),
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = console,
  } = opts
  const cfg = parseConfig(env, String(publicOrigin).replace(/\/+$/, ''))
  const adminPath = typeof opts.adminPath === 'string' && /^\/[a-z0-9/-]{2,60}$/.test(opts.adminPath) ? opts.adminPath : '/account/panel'
  const store = openStore(db.raw || db, NS)
  const oauth = createOauth({
    ns: NS, label: 'YouTube', store, clientId: cfg.clientId, clientSecret: cfg.clientSecret, redirectUri: cfg.redirectUri, scopes: SCOPES,
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth', authorizeParams: { access_type: 'offline', prompt: 'consent' },
    tokenUrl: 'https://oauth2.googleapis.com/token', revokeUrl: 'https://oauth2.googleapis.com/revoke', fetchImpl, now, sleep, log,
  })
  // Film rejimində (server/films.js) — faylı hazır olan ən son filmin günü: kanal sonra qoşulsa da film bir dəfə yüklənir
  const mediaDay = (d) => (typeof media.mediaDay === 'function' ? media.mediaDay(d) : d)
  const today = () => mediaDay(nowAt(TZ, now()).dateKey)
  const jsonState = (k) => { try { const r = store.get(k); return r ? JSON.parse(r.v) : null } catch { return null } }
  const auto = () => { const a = jsonState('auto'); return a && PRIVACY.includes(a.privacy) ? a : null }

  async function failOf(r) {
    let j = null
    try { j = await r.json() } catch { /* */ }
    const e = j && j.error && typeof j.error === 'object' ? j.error : {}
    const code = (Array.isArray(e.errors) && e.errors[0] && e.errors[0].reason) || e.status || `http_${r.status}`
    if (r.status === 401) return new SocialError('auth', code, 401)
    if (LIMIT.has(code)) return new SocialError('limit', code, r.status)
    if (r.status === 429 || r.status >= 500 || TRANSIENT.has(code)) return new SocialError('transient', code, r.status)
    return new SocialError(CONFIG.has(code) ? 'config' : 'fatal', code, r.status)
  }
  const sessionOk = (u) => {
    try { const x = new URL(String(u)); return x.protocol === 'https:' && /(^|\.)googleapis\.com$/.test(x.hostname) && String(u).length <= 4096 } catch { return false }
  }

  /** 1) Sessiya: hələ heç bir video baytı getmir — xəta təhlükəsiz təkrarlana bilər. → { url, token } */
  const openSession = (total, meta) => oauth.authed(async (token) => {
    let r
    try {
      r = await fetchImpl(`${UPLOAD_URL}?uploadType=resumable&part=snippet,status`, {
        method: 'POST', signal: AbortSignal.timeout(30000),
        headers: {
          Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Length': String(total), 'X-Upload-Content-Type': 'video/mp4',
        },
        body: JSON.stringify({
          snippet: { title: meta.title, description: meta.description, categoryId: '27', defaultLanguage: 'en' },     // 27 — Education
          // Filmlərdə diktor sintetik səsdir → containsSyntheticMedia=true (YouTube açıqlama qaydası)
          status: { privacyStatus: meta.privacy, selfDeclaredMadeForKids: false, containsSyntheticMedia: Boolean(meta.synthetic) },
        }),
      })
    } catch { throw new SocialError('transient', 'network', 0) }
    if (!r.ok) throw await failOf(r)
    const url = r.headers.get('location')
    if (!sessionOk(url)) throw new SocialError('transient', 'bad_session', r.status)
    return { url, token }
  })
  /**
   * 2) Baytlar: şəbəkə / 5xx-də sessiyanın vəziyyəti soruşulur (Content-Range: bytes *\/N) və qaldığı yerdən davam edir.
   * Bundan sonrakı qeyri-müəyyənlik 'unknown'-dur — ikinci nüsxə yaranmasın. → video resursu
   */
  async function sendBytes({ url, token }, buf) {
    const total = buf.length
    const auth = { Authorization: `Bearer ${token}` }
    let from = 0
    for (let n = 0; n < PUT_TRIES; n++) {
      if (n) await sleep(2000 * 2 ** (n - 1))
      let r = null
      try {
        if (n) {
          r = await fetchImpl(url, { method: 'PUT', headers: { ...auth, 'Content-Length': '0', 'Content-Range': `bytes */${total}` }, signal: AbortSignal.timeout(30000) })
          if (r.status === 308) {
            const m = /^bytes=0-(\d+)$/.exec(r.headers.get('range') || '')
            from = m ? Math.min(Number(m[1]) + 1, total - 1) : 0
            r = null
          }
        }
        if (!r) {
          const part = from ? buf.subarray(from) : buf
          r = await fetchImpl(url, {
            method: 'PUT', body: part, signal: AbortSignal.timeout(300000),
            headers: { ...auth, 'Content-Type': 'video/mp4', 'Content-Length': String(part.length), ...(from ? { 'Content-Range': `bytes ${from}-${total - 1}/${total}` } : {}) },
          })
        }
      } catch { continue }
      if (r.ok) {
        let v = null
        try { v = await r.json() } catch { /* */ }
        if (!v || !ID_RE.test(String(v.id || ''))) throw new SocialError('unknown', 'bad_upload_response', r.status)
        return v
      }
      if (r.status === 308 || r.status >= 500) continue
      const e = await failOf(r)
      if (r.status === 404 || r.status === 410 || e.kind === 'transient' || e.kind === 'auth') throw new SocialError('unknown', e.code, r.status)
      throw e
    }
    throw new SocialError('unknown', 'upload_interrupted')
  }

  const doneOf = async (r) => {
    let v = null
    try { v = await r.json() } catch { /* */ }
    if (!v || !ID_RE.test(String(v.id || ''))) throw new SocialError('unknown', 'bad_upload_response', r.status)
    return v
  }
  /**
   * Böyük fayl (uzun film): diskdən 8 MiB hissələrlə (Content-Range). Hər 308 cavabında server qəbul etdiyi son baytı
   * deyir (Range) — oradan davam. Şəbəkə / 5xx-də sessiya soruşulur; PUT_TRIES ardıcıl uğursuzluqdan sonra 'unknown'.
   */
  async function sendChunked({ url, token }, file, total) {
    const auth = { Authorization: `Bearer ${token}` }
    const range = (r) => { const m = /^bytes=0-(\d+)$/.exec(r.headers.get('range') || ''); return m ? Math.min(Number(m[1]) + 1, total) : 0 }
    const fh = await fs.promises.open(file, 'r')
    try {
      let from = 0, fails = 0
      for (;;) {
        if (fails) {
          if (fails > PUT_TRIES) throw new SocialError('unknown', 'upload_interrupted')
          await sleep(2000 * 2 ** (fails - 1))
          let q
          try { q = await fetchImpl(url, { method: 'PUT', headers: { ...auth, 'Content-Length': '0', 'Content-Range': `bytes */${total}` }, signal: AbortSignal.timeout(30000) }) } catch { fails++; continue }
          if (q.ok) return doneOf(q)
          if (q.status === 308) from = range(q)
          else if (q.status >= 500) { fails++; continue }
          else { const e = await failOf(q); throw new SocialError('unknown', e.code, q.status) }
        }
        const len = Math.min(CHUNK_BYTES, total - from)
        const part = Buffer.alloc(len)
        const { bytesRead } = await fh.read(part, 0, len, from)
        if (bytesRead !== len) throw new SocialError('fatal', 'file_changed')
        let r
        try {
          r = await fetchImpl(url, {
            method: 'PUT', body: part, signal: AbortSignal.timeout(300000),
            headers: { ...auth, 'Content-Type': 'video/mp4', 'Content-Length': String(len), 'Content-Range': `bytes ${from}-${from + len - 1}/${total}` },
          })
        } catch { fails++; continue }
        if (r.ok) return doneOf(r)
        if (r.status === 308) { const nx = range(r); if (nx > from) { from = nx; fails = 0 } else fails++; continue }
        if (r.status >= 500) { fails++; continue }
        const e = await failOf(r)
        if (r.status === 404 || r.status === 410 || e.kind === 'transient' || e.kind === 'auth') throw new SocialError('unknown', e.code, r.status)
        throw e
      }
    } finally { await fh.close().catch(() => {}) }
  }

  // ── Uzun film faylları: /data/ig-cards/<gün>-long-<id>.{mp4,json} (ci-gate longfilm / longfilm-meta) ──
  function longInfo(day, id) {
    if (!/^20\d\d-\d\d-\d\d$/.test(String(day || '')) || !/^[a-z][a-z0-9-]{1,23}$/.test(String(id || '')) || !media || !media.cardDir) return null
    const base = FILMS.longFileBase(day, id)
    let st, meta
    try { st = fs.statSync(path.join(media.cardDir, `${base}.mp4`)) } catch { return null }
    if (!st.isFile() || st.size < 10240 || st.size > LONG_MAX_BYTES) return null
    try { meta = FILMS.parseLongMeta(fs.readFileSync(path.join(media.cardDir, `${base}.json`), 'utf8')) } catch { return null }
    if (!meta || meta.id !== id) return null
    return { kind: 'long', id, file: `${base}.mp4`, size: st.size, durationMs: meta.durationS * 1000, meta }
  }
  /** Başlıq + təsvir YALNIZ yan-fayldan (yoxlanmış mətn). Shorts DEYİL: #Shorts yoxdur, video 16:9-dur. → { title, description } | null */
  function longText(meta) {
    const title = validTitle(meta.title)
    if (!title) return null
    const description = FILMS.longDescriptions(meta, String(publicOrigin).replace(/\/+$/, '')).map(validDescription).find((d) => d != null)
    return description ? { title, description } : null
  }

  async function run(row, info, meta, isAuto) {
    try {
      const file = path.join(media.cardDir, info.file)
      const size = info.size || (await fs.promises.stat(file)).size
      const v = size > SMALL_MAX_BYTES
        ? await sendChunked(await openSession(size, meta), file, size)
        : await (async () => { const buf = await fs.promises.readFile(file); return sendBytes(await openSession(buf.length, meta), buf) })()
      const privacy = v.status && PRIVACY.includes(v.status.privacyStatus) ? v.status.privacyStatus : meta.privacy
      store.post.finish.run('published', v.id, privacy, null, null, now(), row.id)
      if (v.snippet && typeof v.snippet.channelTitle === 'string') store.set('account', JSON.stringify({ name: v.snippet.channelTitle.slice(0, 100) }), now())
      log.log(`YouTube: ${row.day} ${row.slot} yükləndi (${privacy})`)
      return true
    } catch (e) {
      const kind = (e && e.kind) || 'fatal'
      const code = String((e && e.code) || 'error').slice(0, 80)
      const retry = isAuto && kind === 'transient' && row.attempts <= BACKOFF_MIN.length
      const next = retry ? now() + BACKOFF_MIN[row.attempts - 1] * 60e3 : null
      store.post.finish.run(retry ? 'retry' : kind === 'unknown' ? 'unknown' : 'failed', null, null, code, next, now(), row.id)
      log.warn(`YouTube: ${row.day} ${row.slot} — ${kind} (${code})`)
      return false
    }
  }
  /** Sətri "tut" (atom): yeni — INSERT; mövcud — planlayıcı yalnız "retry", sahib isə "failed" / "unknown"-u da. */
  function claim(day, slot, kind, privacy, isAuto) {
    const t = now()
    if (store.post.claim.run(day, slot, kind, privacy, t, t).changes === 1) return store.post.get.get(day, slot)
    const row = store.post.get.get(day, slot)
    if (!row) return null
    const took = isAuto ? store.post.retakeAuto.run(privacy, t, row.id, t) : store.post.retakeManual.run(privacy, t, row.id)
    return took.changes === 1 ? store.post.get.get(day, slot) : null
  }

  let busy = false
  async function tick() {
    if (!cfg.enabled || busy) return 0
    store.post.stale.run(now(), now() - STALE_MS)
    const a = auto()
    if (!a || !oauth.connected() || oauth.authError()) return 0
    busy = true
    let n = 0
    try {
      const t = nowAt(TZ, now())
      const cur = toMin(t.hhmm)
      for (const { key: slot, time } of cfg.slots) {
        if (!time || oauth.authError()) continue
        const sm = toMin(time)
        if (cur < sm || cur > sm + CATCHUP_MIN) continue
        const day = mediaDay(t.dateKey)
        const done = store.post.get.get(day, slot)
        if (done && !(done.status === 'retry' && done.next_at <= now())) continue
        const info = media.mediaInfo(day, slot)
        if (!info) {
          if (media.filmsOnly) continue
          if (store.claim(`missing:${t.dateKey}:${slot}`, '1', now())) log.warn(`YouTube: ${t.dateKey} ${slot} videosu yoxdur — atlandı (.github/workflows/ig-reel.yml)`)
          continue
        }
        let text
        try { text = textFrom((await media.captionFor(day, info)).caption) } catch { continue }   // mətn mənbəyi cavab vermir — növbəti dövrədə
        const row = claim(day, slot, info.kind, a.privacy, true)
        if (row && await run(row, info, { ...text, privacy: a.privacy }, true)) n++
      }
      // HİBRİD: günün 3 filmi Shorts kimi (eyni gün; media = server/tiktok.js film oxuyucuları)
      if (cfg.dailyFilms && typeof media.filmForDay === 'function' && !oauth.authError()) {
        const films = media.filmForDay(t.dateKey)
        for (let i = 0; i < films.length && i < cfg.filmTimes.length; i++) {
          if (oauth.authError()) break
          const time = cfg.filmTimes[i]; if (!time) continue
          const sm = toMin(time)
          if (cur < sm || cur > sm + CATCHUP_MIN) continue
          const slot = `film-${i}`
          const done = store.post.get.get(t.dateKey, slot)
          if (done && !(done.status === 'retry' && done.next_at <= now())) continue
          const info = media.filmInfo(t.dateKey, films[i].id)
          if (!info) {
            if (store.claim(`missing:${t.dateKey}:${slot}`, '1', now())) log.warn(`YouTube: ${t.dateKey} ${slot} (${films[i].id}) film faylı yoxdur — atlandı (.github/workflows/film.yml)`)
            continue
          }
          let text
          try { text = textFrom(media.captionForFilm(t.dateKey, films[i].id).caption) } catch { continue }
          const row = claim(t.dateKey, slot, 'film', a.privacy, true)
          if (row && await run(row, info, { ...text, privacy: a.privacy, synthetic: true }, true)) n++
        }
      }
      // GÜNLÜK UZUN FİLM: 1 adi video (16:9, Shorts deyil) — YOUTUBE_LONG_TIME (20:00)
      if (cfg.dailyLong && cfg.longTime && !oauth.authError()) {
        const L = FILMS.longForDay(t.dateKey), sm = toMin(cfg.longTime)
        if (L && cur >= sm && cur <= sm + CATCHUP_MIN) {
          const done = store.post.get.get(t.dateKey, 'long')
          if (!done || (done.status === 'retry' && done.next_at <= now())) {
            const info = longInfo(t.dateKey, L.id)
            const text = info && longText(info.meta)
            if (!info || !text) {
              if (store.claim(`missing:${t.dateKey}:long`, '1', now())) log.warn(`YouTube: ${t.dateKey} uzun film (${L.id}) faylı yoxdur və ya yararsızdır — atlandı (.github/workflows/longfilm.yml)`)
            } else {
              const row = claim(t.dateKey, 'long', 'long', a.privacy, true)
              if (row && await run(row, info, { ...text, privacy: a.privacy, synthetic: true }, true)) n++
            }
          }
        }
      }
    } catch (e) {
      log.error('YouTube tick:', e && (e.code || e.message))
    } finally { busy = false }
    return n
  }

  function precheck() {
    if (!cfg.enabled) return 'disabled'
    if (!oauth.connected()) return 'not_connected'
    return oauth.authError() ? 'auth_error' : null
  }
  /** Əl ilə: sahibin seçdiyi başlıq, təsvir və görünmə ilə. → { ok, run() } | { error } */
  function uploadNow({ slot, title, description, privacy } = {}) {
    if (typeof slot !== 'string' || !SLOT_KEYS.includes(slot)) return { error: 'bad_slot' }
    if (!PRIVACY.includes(privacy)) return { error: 'privacy_required' }
    const t = validTitle(title), d = validDescription(description)
    if (t == null) return { error: 'bad_title' }
    if (d == null) return { error: 'bad_description' }
    const pre = precheck()
    if (pre) return { error: pre }
    const day = today()
    const info = media.mediaInfo(day, slot)
    if (!info) return { error: 'video_missing' }
    const row = claim(day, slot, info.kind, privacy, false)
    if (!row) return { error: 'already' }
    return { ok: true, run: () => run(row, info, { title: t, description: d, privacy }, false) }
  }
  /** "Hər gün avtomatik": sahibin açıq razılığı (görünmə ilə). */
  function setAuto({ on, privacy, adminId } = {}) {
    if (typeof on !== 'boolean') return { error: 'bad_param' }
    if (!on) { store.del('auto'); return { ok: true, auto: null } }
    if (!PRIVACY.includes(privacy)) return { error: 'privacy_required' }
    const pre = precheck()
    if (pre) return { error: pre }
    store.set('auto', JSON.stringify({ privacy, by: String(adminId || '').slice(0, 40), at: now() }), now())
    return { ok: true, auto: { privacy } }
  }

  async function status() {
    const day = today()
    const items = !cfg.enabled ? [] : await Promise.all(cfg.slots.map(async ({ key: slot, time }) => {
      const info = media.mediaInfo(day, slot)
      const row = store.post.get.get(day, slot)
      let text = { title: '', description: '' }
      if (info) { try { text = textFrom((await media.captionFor(day, info)).caption) } catch { /* sahib özü yaza bilər */ } }
      return {
        slot, time, kind: info ? info.kind : null, file: info ? info.file : null, durationMs: info ? info.durationMs : null, ...text,
        post: row ? { status: row.status, privacy: row.privacy, error: row.error, url: row.ref ? `https://www.youtube.com/shorts/${row.ref}` : null } : null,
      }
    }))
    const dayNow = nowAt(TZ, now()).dateKey
    const films = cfg.enabled && cfg.dailyFilms && typeof media.filmForDay === 'function'
      ? media.filmForDay(dayNow).map((f, i) => {
        const info = media.filmInfo(dayNow, f.id)
        const row = store.post.get.get(dayNow, `film-${i}`)
        let text = { title: '', description: '' }
        if (info) { try { text = textFrom(media.captionForFilm(dayNow, f.id).caption) } catch { /* */ } }
        return {
          slot: `film-${i}`, time: cfg.filmTimes[i] || null, id: f.id, ref: f.ref, file: info ? info.file : null, durationMs: info ? info.durationMs : null, ...text,
          post: row ? { status: row.status, privacy: row.privacy, error: row.error, url: row.ref ? `https://www.youtube.com/shorts/${row.ref}` : null } : null,
        }
      }) : []
    let long = null
    if (cfg.enabled && cfg.dailyLong) {
      const L = FILMS.longForDay(dayNow)
      const info = L ? longInfo(dayNow, L.id) : null
      const row = store.post.get.get(dayNow, 'long')
      const text = info ? longText(info.meta) : null
      long = {
        slot: 'long', time: cfg.longTime, id: L ? L.id : null, ref: L ? L.ref : null, file: info ? info.file : null, size: info ? info.size : null,
        durationMs: info ? info.durationMs : null, title: text ? text.title : (L ? L.title : ''), description: text ? text.description : '',
        post: row ? { status: row.status, privacy: row.privacy, error: row.error, url: row.ref ? `https://www.youtube.com/watch?v=${row.ref}` : null } : null,
      }
    }
    const a = auto()
    return {
      long, enabled: cfg.enabled, reason: cfg.reason, connected: cfg.enabled && oauth.connected(), account: jsonState('account'), authError: oauth.authError(),
      token: cfg.enabled ? oauth.tokenStatus() : null, redirectUri: cfg.enabled ? cfg.redirectUri : null, day, timezone: TZ, privacyOptions: PRIVACY,
      auto: a ? { privacy: a.privacy, at: a.at } : null, items, films, posts: store.post.recent.all(21),
    }
  }

  const router = express.Router()
  callbackRoute({ router, ns: NS, enabled: cfg.enabled, oauth, adminPath, log, parseCookies })
  function adminRouter({ requireAdmin, adminRoleOf }) {
    const r = express.Router()
    const guards = adminGuards({ adminRoleOf, now })
    const { err, adminOnly, superOnly, allow, bodyOf } = guards
    const json = express.json({ limit: '16kb' })
    const CONFLICT = ['disabled', 'not_connected', 'auth_error', 'already', 'video_missing']
    const fail = (res, code) => err(res, CONFLICT.includes(code) ? 409 : 400, code)
    connectRoute({ router: r, ns: NS, enabled: cfg.enabled, oauth, requireAdmin, guards })
    r.get('/admin/youtube', requireAdmin, adminOnly, async (req, res) => {
      if (!allow(`s:${req.adminUser.id}`, 600)) return err(res, 429, 'rate_limited')
      try { return res.json(await status()) } catch (e) {
        log.error('YouTube status:', e && e.message)
        return err(res, 500, 'error')
      }
    })
    r.post('/admin/youtube/upload', requireAdmin, adminOnly, superOnly, json, (req, res) => {
      const b = bodyOf(req)
      if (b.confirm !== true) return err(res, 400, 'confirm_required')
      if (!allow(`u:${req.adminUser.id}`, 12)) return err(res, 429, 'rate_limited')
      const out = uploadNow(b)
      if (out.error) return fail(res, out.error)
      out.run().catch((e) => log.error('YouTube upload:', e && e.message))        // arxa planda; nəticə statusda görünür
      return res.status(202).json({ ok: true })
    })
    r.post('/admin/youtube/auto', requireAdmin, adminOnly, superOnly, json, (req, res) => {
      const b = bodyOf(req)
      if (b.confirm !== true) return err(res, 400, 'confirm_required')
      if (!allow(`a:${req.adminUser.id}`, 30)) return err(res, 429, 'rate_limited')
      const out = setAuto({ on: b.on, privacy: b.privacy, adminId: req.adminUser.id })
      return out.error ? fail(res, out.error) : res.json(out)
    })
    r.post('/admin/youtube/disconnect', requireAdmin, adminOnly, superOnly, json, async (req, res) => {
      if (bodyOf(req).confirm !== true) return err(res, 400, 'confirm_required')
      if (!cfg.enabled) return err(res, 409, 'disabled')
      if (!allow(`d:${req.adminUser.id}`, 6)) return err(res, 429, 'rate_limited')
      await oauth.disconnect()
      return res.json({ ok: true })
    })
    return r
  }

  return {
    enabled: cfg.enabled, config: cfg, router, adminRouter, tick, status, uploadNow, setAuto, purge: () => store.purge(now()), longInfo,
    keepAlive: () => (cfg.enabled ? oauth.keepAlive() : Promise.resolve(false)), _oauth: oauth, _store: store,
  }
}

module.exports = { createYouTube, parseConfig, textFrom, validTitle, validDescription, SCOPES, PRIVACY, DEFAULT_TIMES, DEFAULT_LONG_TIME, LONG_MAX_BYTES }
