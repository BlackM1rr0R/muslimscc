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
const crypto = require('node:crypto')
const path = require('node:path')
const express = require('express')
const { nowAt } = require('./telegramBot')
const { parseCookies } = require('./auth')
const { parseTimes, SLOT_KEYS } = require('./tiktok')
const { SocialError, redirectUriOf, openStore, createOauth, adminGuards, callbackRoute, connectRoute } = require('./socialOauth')
const FILMS = require('./films')
const SEO = require('./youtube-seo')
const { createVideos } = require('./youtube-videos')

const TZ = 'Asia/Baku'
const NS = 'youtube'
const UPLOAD_URL = 'https://www.googleapis.com/upload/youtube/v3/videos'
const SCOPES = ['https://www.googleapis.com/auth/youtube.upload']
// ƏLAVƏ (istəyə bağlı) icazə: youtube.force-ssl — pleylistlər (playlists / playlistItems), altyazı (captions.insert) və
// köhnə videoların SEO yenilənməsi (videos.update). Qoşulmada istənir, amma yükləmə YALNIZ youtube.upload ilə də işləyir
// (scopeOk dəyişməyib) — köhnə token-lə bu addımlar sadəcə atlanır. Əvvəlki optional scope (youtube) pleylist / videos.update
// üçün də qəbul olunur, amma captions.insert YALNIZ force-ssl ilə işləyir (2026-12-30).
const MANAGE_SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl'
const LEGACY_MANAGE_SCOPE = 'https://www.googleapis.com/auth/youtube'
const PLAYLIST_SCOPE = MANAGE_SCOPE
const CAPTION_URL = 'https://www.googleapis.com/upload/youtube/v3/captions'
// Köhnə videoların SEO yenilənməsi (sahib panelden açır): videos.update = 50 vahid (+ videos.list 1). Gündəlik kvota 10 000:
// 4 altyazı × 400 + pleylist / şəkil ≈ 1 850 (videos.insert 2026-dan ayrıca kvotadadır) → geri doldurmaya gündə ≤ 20 video (≈ 1 020 vahid) qalır.
const BACKFILL_PER_DAY = 20
const API = 'https://www.googleapis.com/youtube/v3'
const THUMB_URL = 'https://www.googleapis.com/upload/youtube/v3/thumbnails/set'
const THUMB_MAX_BYTES = 2 * 1024 * 1024
// Kanal pleylistləri (ingiliscə, neytral təsvir). Açar → hansı yükləmələr düşür: story = uzun hekayə filmi, collection = uzun
// mövzu filmi, shorts = qısa ayə filmləri / reel-lər.
const PLAYLISTS = {
  surah: { title: 'Full Surahs with English Translation', description: 'Complete surahs of the Quran recited by Mishary Rashid Alafasy, with the Arabic text and the Saheeh International translation on screen. More: https://muslims.cc' },
  story: { title: 'Seerah & Battle Maps', description: 'Animated maps of events from the life of the Prophet and early Islamic history, with the Quran verses revealed about them, Tafsir Ibn Kathir and authentic hadith. More: https://muslims.cc' },
  collection: { title: 'Quran Themes', description: 'Several Quran verses on one theme, recited by Mishary Rashid Alafasy, with the Saheeh International translation and Tafsir Ibn Kathir. More: https://muslims.cc' },
  shorts: { title: 'Daily Ayah Shorts', description: 'Short Quran recitations every day: Arabic text with the Saheeh International translation. More: https://muslims.cc' },
}
const longKey = (type) => (type === 'surah' || type === 'collection' ? type : 'story')
const PRIVACY = ['public', 'unlisted', 'private']
const DEFAULT_TIMES = '10:00,15:00,20:00'      // hədis, dua / ad, Quran passajı (Asia/Baku)
const TIMES_RE = /^\s*(off|([01]?\d|2[0-3]):[0-5]\d)\s*(,\s*(off|([01]?\d|2[0-3]):[0-5]\d)\s*){2}$/i
// HİBRİD günlük filmlər (SOCIAL_DAILY_FILMS=1): 3 film Shorts kimi; IG-dən bir az sonra (eyni MP4 eyni dəqiqədə iki yerə getməsin)
// Content ID iddialı səsi olan Short 60 s-dən uzundursa YouTube onu bloklayır → film Short-ları üçün hədd (+0.5 s kodlaşdırma payı)
const SHORT_MAX_MS = 60500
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
const LONG_MAX_BYTES = 150 * 1024 * 1024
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
    optionalScopes: [MANAGE_SCOPE],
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
      r = await fetchImpl(`${UPLOAD_URL}?uploadType=resumable&part=snippet,status${meta.localizations ? ',localizations' : ''}`, {
        method: 'POST', signal: AbortSignal.timeout(30000),
        headers: {
          Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Length': String(total), 'X-Upload-Content-Type': 'video/mp4',
        },
        body: JSON.stringify({
          snippet: {
            title: meta.title, description: meta.description, categoryId: '27', defaultLanguage: 'en',     // 27 — Education
            // Avtomatik film yükləmələri (server/youtube-seo.js): etiketlər + səs dili; əl ilə yükləmədə yoxdur
            ...(Array.isArray(meta.tags) && meta.tags.length ? { tags: meta.tags } : {}), ...(meta.audioLang ? { defaultAudioLanguage: meta.audioLang } : {}),
          },
          ...(meta.localizations ? { localizations: meta.localizations } : {}),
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
    // Kadr şəkli (ci-gate longfilm-thumb): istəyə bağlı — yoxdursa video yenə yüklənir
    let thumb = null
    try { const ts = fs.statSync(path.join(media.cardDir, `${base}.jpg`)); if (ts.isFile() && ts.size >= 1024 && ts.size <= THUMB_MAX_BYTES) thumb = `${base}.jpg` } catch { /* */ }
    return { kind: 'long', id, file: `${base}.mp4`, size: st.size, durationMs: meta.durationS * 1000, meta, thumb }
  }
  const ORIGIN = String(publicOrigin).replace(/\/+$/, '')
  const playlistUrl = (key) => { const id = plState().ids[key]; return /^[A-Za-z0-9_-]{10,64}$/.test(String(id || '')) ? `https://www.youtube.com/playlist?list=${id}` : null }
  const plKeyOf = (meta) => (meta && meta.kind === 'long' ? longKey(meta.type) : 'shorts')
  /**
   * SEO şablonları (server/youtube-seo.js): başlıq, təsvir (qarmaq → mətn → mənbələr → keçidlər → heşteqlər), etiketlər,
   * lokallaşdırılmış başlıqlar, altyazı cues. Yararsızdırsa → null (çağıran köhnə formula qayıdır).
   */
  function seoText(meta) {
    let o = null
    try { o = SEO.seoFor(meta, { origin: ORIGIN, playlistUrl: playlistUrl(plKeyOf(meta)), chapters: meta.kind === 'long' ? FILMS.chapterLines(meta) : null }) } catch { o = null }
    if (!o) return null
    const title = validTitle(o.title), description = validDescription(o.description)
    if (!title || description == null) return null
    const loc = o.localizations ? Object.fromEntries(Object.entries(o.localizations).filter(([, v]) => validTitle(v.title) && validDescription(v.description) != null)) : null
    return { title, description, tags: o.tags, audioLang: o.audioLang, localizations: loc && Object.keys(loc).length ? loc : null, cues: o.cues }
  }
  /** Günlük film (Short) mətni: yan-fayl meta varsa SEO şablonu, yoxdursa köhnə caption → { title, description, … } */
  function filmText(day, id, info) {
    const seo = info && info.meta ? seoText(info.meta) : null
    return seo || textFrom(media.captionForFilm(day, id).caption)
  }
  /** Başlıq + təsvir YALNIZ yan-fayldan (yoxlanmış mətn). Shorts DEYİL: #Shorts yoxdur, video 16:9-dur. → { title, description, … } | null */
  function longText(meta) {
    const seo = seoText(meta)
    if (seo) return seo
    const title = validTitle(meta.title)
    if (!title) return null
    // Fəsillər (chapters) varsa — başlıq abzasından sonra "0:00 Introduction" sətirləri; sığmırsa fəsilsiz variantlar
    const variants = FILMS.longDescriptions(meta, String(publicOrigin).replace(/\/+$/, ''))
    const ch = FILMS.chapterLines(meta)
    const withCh = ch ? variants.map((d) => { const i = d.indexOf('\n\n'); return i < 0 ? `${d}\n\n${ch}` : `${d.slice(0, i)}\n\n${ch}${d.slice(i)}` }) : []
    const description = [...withCh, ...variants].map(validDescription).find((d) => d != null)
    return description ? { title, description } : null
  }

  // ── Yükləmədən SONRAKI addımlar (kadr şəkli, pleylist) — heç biri yükləməni uğursuz saymır ──
  const once = (key) => store.claim(`once:${key}`, '1', now())     // gündə bir log (purge 3 gündən sonra silir)
  async function apiCall(method, url, body, headers = {}) {
    return oauth.authed(async (token) => {
      let r
      try {
        r = await fetchImpl(url, {
          method, signal: AbortSignal.timeout(60000), body,
          headers: { Authorization: `Bearer ${token}`, ...(body && !headers['Content-Type'] ? { 'Content-Type': 'application/json; charset=UTF-8' } : {}), ...headers },
        })
      } catch { throw new SocialError('transient', 'network', 0) }
      if (!r.ok) throw await failOf(r)
      try { return await r.json() } catch { return {} }
    })
  }
  /** Uzun filmin kadr şəkli (thumbnails.set). 403 (kanal təsdiqlənməyib və s.) — yükləmə yenə uğurludur; statusda görünür. */
  async function setThumb(day, videoId, info) {
    if (!info || !info.thumb) return false
    try {
      const buf = await fs.promises.readFile(path.join(media.cardDir, info.thumb))
      if (buf.length < 1024 || buf.length > THUMB_MAX_BYTES || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) throw new SocialError('fatal', 'bad_thumb')
      await apiCall('POST', `${THUMB_URL}?videoId=${encodeURIComponent(videoId)}`, buf, { 'Content-Type': 'image/jpeg', 'Content-Length': String(buf.length) })
      store.set('thumbs', JSON.stringify({ lastError: null, day, at: now() }), now())
      return true
    } catch (e) {
      const code = String((e && e.code) || 'error').slice(0, 80)
      store.set('thumbs', JSON.stringify({ lastError: code, day, at: now() }), now())
      if (once(`thumb:${day}`)) log.warn(`YouTube: ${day} kadr şəkli qoyulmadı (${code}) — video yükləndi; xüsusi şəkil üçün kanal telefonla təsdiqlənməlidir`)
      return false
    }
  }

  const manageOk = () => cfg.enabled && (oauth.hasScope(MANAGE_SCOPE) || oauth.hasScope(LEGACY_MANAGE_SCOPE))
  const playlistsOk = manageOk
  const captionsOk = () => cfg.enabled && oauth.hasScope(MANAGE_SCOPE)
  /**
   * İngiliscə altyazı (captions.insert, multipart; 400 vahid): yan-faylın cues-larından SRT. Scope yoxdursa — atlanır;
   * xəta yükləməni uğursuz saymır (statusda captions.lastError).
   */
  async function uploadCaptions(day, videoId, cues) {
    if (!captionsOk() || !Array.isArray(cues) || !cues.length) return false
    try {
      const srt = SEO.toSrt(cues)
      if (!srt) return false
      const b = `mcc${crypto.randomBytes(12).toString('hex')}`
      const head = JSON.stringify({ snippet: { videoId, language: 'en', name: 'English', isDraft: false } })
      const body = Buffer.from(`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${head}\r\n--${b}\r\nContent-Type: application/octet-stream\r\n\r\n${srt}\r\n--${b}--\r\n`, 'utf8')
      await apiCall('POST', `${CAPTION_URL}?uploadType=multipart&part=snippet`, body, { 'Content-Type': `multipart/related; boundary=${b}`, 'Content-Length': String(body.length) })
      store.set('captions', JSON.stringify({ lastError: null, day, at: now() }), now())
      return true
    } catch (e) {
      const code = String((e && e.code) || 'error').slice(0, 80)
      store.set('captions', JSON.stringify({ lastError: code, day, at: now() }), now())
      if (once(`captions:${day}`)) log.warn(`YouTube: ${day} altyazı yüklənmədi (${code}) — video yükləndi`)
      return false
    }
  }
  const plState = () => { const p = jsonState('playlists'); return p && typeof p === 'object' && p.ids && typeof p.ids === 'object' ? p : { channelId: null, ids: {} } }
  const plError = (code) => store.set('playlists_err', JSON.stringify({ code: code ? String(code).slice(0, 80) : null, at: now() }), now())
  /** Pleylist id-si: saxlanmış → kanalda eyni adlı (təkrar yaranmasın) → yenisi (playlists.insert, public). */
  async function ensurePlaylist(key, channelId) {
    let st = plState()
    if (channelId && st.channelId && st.channelId !== channelId) st = { channelId, ids: {} }   // başqa kanal qoşulub
    if (channelId) st.channelId = channelId
    const PL_ID = /^[A-Za-z0-9_-]{10,64}$/
    if (PL_ID.test(String(st.ids[key] || ''))) return st.ids[key]
    const want = PLAYLISTS[key]
    const list = await apiCall('GET', `${API}/playlists?part=snippet&mine=true&maxResults=50`)
    const found = Array.isArray(list.items) && list.items.find((x) => x && x.snippet && x.snippet.title === want.title && PL_ID.test(String(x.id || '')))
    let id = found ? found.id : null
    if (!id) {
      const made = await apiCall('POST', `${API}/playlists?part=snippet,status`, JSON.stringify({
        snippet: { title: want.title, description: want.description, defaultLanguage: 'en' }, status: { privacyStatus: 'public' },
      }))
      id = PL_ID.test(String(made.id || '')) ? made.id : null
      if (!id) throw new SocialError('fatal', 'bad_playlist_response')
      log.log(`YouTube: pleylist yaradıldı — ${want.title}`)
    }
    st.ids[key] = id
    store.set('playlists', JSON.stringify(st), now())
    return id
  }
  async function addToPlaylist(key, videoId, channelId) {
    if (!playlistsOk() || !PLAYLISTS[key]) return false
    store.delOld('pl_lock', now() - 120e3)
    if (!store.claim('pl_lock', '1', now())) return false            // digər proses yaradır / əlavə edir
    try {
      for (const key2 of Object.keys(PLAYLISTS)) await ensurePlaylist(key2, channelId)   // hamısı bir dəfə
      for (let n = 0; n < 2; n++) {
        const playlistId = await ensurePlaylist(key, channelId)
        try {
          await apiCall('POST', `${API}/playlistItems?part=snippet`, JSON.stringify({ snippet: { playlistId, resourceId: { kind: 'youtube#video', videoId } } }))
          plError(null)
          return true
        } catch (e) {
          // Saxlanmış pleylist silinib → id unudulur və yenidən yaradılır (bir dəfə)
          if (n === 0 && e && (e.status === 404 || e.code === 'playlistNotFound')) { const st = plState(); delete st.ids[key]; store.set('playlists', JSON.stringify(st), now()); continue }
          throw e
        }
      }
      return false
    } catch (e) {
      const code = String((e && e.code) || 'error').slice(0, 80)
      plError(code)
      if (once(`playlist:${nowAt(TZ, now()).dateKey}`)) log.warn(`YouTube: pleylistə əlavə olunmadı (${code}) — video yükləndi`)
      return false
    } finally { store.del('pl_lock') }
  }
  /** Yükləmə uğurlu olandan sonra (xəta udulur). */
  async function afterUpload(row, info, v) {
    const channelId = v.snippet && typeof v.snippet.channelId === 'string' && /^[A-Za-z0-9_-]{10,40}$/.test(v.snippet.channelId) ? v.snippet.channelId : null
    try {
      if (row.slot === 'long') await setThumb(row.day, v.id, info)
      const key = row.slot === 'long' ? longKey(info && info.meta && info.meta.type) : 'shorts'
      await addToPlaylist(key, v.id, channelId)
      await uploadCaptions(row.day, v.id, info && info.meta ? info.meta.cues : null)
      if (info && info.meta) store.set(`seo:${row.id}`, 'new', now())          // yeni şablonla yükləndi → geri doldurma atlayır
    } catch (e) { log.warn('YouTube: yükləmədən sonrakı addım —', e && (e.code || e.message)) }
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
      videos.record(row, v.id, { title: meta.title, privacy, meta: info.meta })   // hansı film idi — sonradan hesablanmır (youtube-videos.js)
      await afterUpload(row, info, v)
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

  // ── Köhnə videoların SEO yenilənməsi (geri doldurma, sahib paneldən açır): yalnız yan-faylı hələ diskdə olan və başlığı
  //    köhnə formulaya (və ya artıq yenisinə) uyğun gələn videolar — sahibin YouTube-da əl ilə dəyişdiyi başlıqlara toxunulmur. ──
  const DB = db.raw || db
  const bfRows = DB.prepare(`SELECT id, day, slot, ref FROM social_posts WHERE network = '${NS}' AND status = 'published' AND ref IS NOT NULL AND (slot = 'long' OR slot LIKE 'film-%') ORDER BY day DESC, id DESC LIMIT 500`)
  const bfState = () => { const b = jsonState('seo_backfill'); return b && typeof b === 'object' ? b : null }
  const bfSave = (b) => store.set('seo_backfill', JSON.stringify(b), now())
  const BF_RUN = 5, BF_EVERY_MS = 10 * 60e3
  /** Bu sətrin günündə diskdə qalan yan-fayllar (parse olunmuş). */
  function metasFor(row) {
    if (!/^20\d\d-\d\d-\d\d$/.test(String(row.day)) || !media || !media.cardDir) return []
    const long = row.slot === 'long'
    const re = new RegExp(`^${row.day}-${long ? 'long' : 'film'}-([a-z][a-z0-9-]{1,23})\\.json$`)
    let names = []
    try { names = fs.readdirSync(media.cardDir) } catch { return [] }
    const out = []
    for (const n of names) {
      const m = re.exec(n); if (!m) continue
      let meta = null
      try { const raw = fs.readFileSync(path.join(media.cardDir, n), 'utf8'); meta = long ? FILMS.parseLongMeta(raw) : FILMS.parseFilmMeta(raw) } catch { meta = null }
      if (meta && meta.id === m[1]) out.push(meta)
    }
    return out
  }
  /** Yan-fayllardan YouTube-dakı başlığa (köhnə və ya yeni formula) uyğun gələnlər → [{ m, seo }]; birmənalıdırsa uzunluq 1-dir. */
  const candsOf = (metas, title) => metas.map((m) => ({ m, seo: seoText(m) })).filter((x) => x.seo && (title === SEO.legacyTitle(x.m) || title === x.seo.title))
  const sameTags = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || [])
  async function seoBackfill() {
    const st = bfState()
    if (!cfg.enabled || !st || !st.on || st.done || !manageOk() || !oauth.connected() || oauth.authError()) return 0
    const day = nowAt(TZ, now()).dateKey
    if (st.pausedDay === day) return 0
    const used = st.day === day ? Number(st.count) || 0 : 0
    if (used >= BACKFILL_PER_DAY) return 0
    store.delOld('bf_lock', now() - BF_EVERY_MS)
    if (!store.claim('bf_lock', '1', now())) return 0                      // ən çox 10 dəqiqədə bir dəfə (və bir proses)
    const b = { ...st, day, count: used, updated: Number(st.updated) || 0, skipped: Number(st.skipped) || 0 }
    const mark = (row, v) => { store.set(`seo:${row.id}`, v, now()); if (v !== 'ok') b.skipped++ }
    let n = 0
    try {
      const rows = bfRows.all().filter((r) => ID_RE.test(String(r.ref)) && !store.get(`seo:${r.id}`))
      if (!rows.length) { b.done = true; b.lastError = null; return 0 }
      const batch = rows.slice(0, Math.min(BF_RUN, BACKFILL_PER_DAY - used))
      const list = await apiCall('GET', `${API}/videos?part=snippet&id=${batch.map((r) => r.ref).join(',')}&maxResults=50`)   // 1 vahid
      const found = new Map((Array.isArray(list.items) ? list.items : []).filter((x) => x && x.snippet && typeof x.id === 'string').map((x) => [x.id, x.snippet]))
      for (const row of batch) {
        const cur = found.get(row.ref)
        if (!cur) { mark(row, 'skip:gone'); continue }
        const metas = metasFor(row)
        const cands = candsOf(metas, cur.title)
        if (cands.length !== 1) { mark(row, metas.length ? 'skip:title_changed' : 'skip:no_sidecar'); continue }
        const { seo } = cands[0]
        if (cur.title === seo.title && cur.description === seo.description && sameTags(cur.tags, seo.tags)) { mark(row, 'ok'); continue }
        const body = {
          id: row.ref,
          snippet: { title: seo.title, description: seo.description, tags: seo.tags, categoryId: /^\d{1,3}$/.test(String(cur.categoryId || '')) ? cur.categoryId : '27', defaultLanguage: 'en', defaultAudioLanguage: seo.audioLang },
          ...(seo.localizations ? { localizations: seo.localizations } : {}),
        }
        await apiCall('PUT', `${API}/videos?part=snippet${seo.localizations ? ',localizations' : ''}`, JSON.stringify(body))   // 50 vahid
        mark(row, 'ok'); b.count++; b.updated++; n++
        if (b.count >= BACKFILL_PER_DAY) break
      }
      b.lastError = null
    } catch (e) {
      const code = String((e && e.code) || 'error').slice(0, 80)
      b.lastError = code
      if (e && e.kind === 'limit') b.pausedDay = day                         // kvota bitdi → sabaha qədər
      if (once(`seo_bf:${day}:${code}`)) log.warn(`YouTube: SEO yenilənməsi dayandı (${code})`)
    } finally { bfSave(b) }
    if (n) log.log(`YouTube: ${n} köhnə video yeni başlıq / təsvirlə yeniləndi`)
    return n
  }
  /** Sahibin açarı: geri doldurmanı aç / söndür. */
  function setSeoBackfill({ on, adminId } = {}) {
    if (typeof on !== 'boolean') return { error: 'bad_param' }
    if (!on) { const b = bfState(); if (b) bfSave({ ...b, on: false }); return { ok: true } }
    const pre = precheck()
    if (pre) return { error: pre }
    if (!manageOk()) return { error: 'scope_missing' }
    const b = bfState() || {}
    bfSave({ ...b, on: true, done: false, pausedDay: null, by: String(adminId || '').slice(0, 40), at: now() })
    return { ok: true }
  }

  // ── Videoların saytda göstərilməsi və statistika (server/youtube-videos.js) ──
  /** Yalnız oxuyan sorğu: 401 burada avtorizasiyanı BLOKLAMIR (block() yükləmələri də dayandırardı) — sadəcə sonra təkrar. */
  const listVideos = (ids) => oauth.authed(async (token) => {
    let r
    try {
      r = await fetchImpl(`${API}/videos?part=snippet,status,contentDetails,statistics&id=${ids.join(',')}&maxResults=50`, { method: 'GET', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${token}` } })
    } catch { throw new SocialError('transient', 'network', 0) }
    if (r.status === 401) throw new SocialError('transient', 'http_401', 401)
    if (!r.ok) throw await failOf(r)
    return r.json()
  })
  const videos = createVideos({
    raw: DB, store, now, log, dateKeyAt: (ms) => nowAt(TZ, ms).dateKey, list: listVideos,
    ready: () => cfg.enabled && oauth.connected() && !oauth.authError(), canRead: manageOk,       // videos.list youtube.upload ilə işləmir
    resolve: (row, title) => { const c = row.slot === 'long' || /^film-\d$/.test(row.slot) ? candsOf(metasFor(row), title) : []; return c.length === 1 ? c[0].m : null },
  })
  function videoStats(connected) {
    try {
      const slots = [...(cfg.dailyFilms ? cfg.filmTimes.map((time, i) => ({ slot: `film-${i}`, time })) : []), ...(cfg.dailyLong ? [{ slot: 'long', time: cfg.longTime }] : [])]
      return { available: connected && manageOk(), ...videos.summary(slots) }
    } catch (e) { log.error('YouTube stats:', e && e.message); return null }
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
          // YouTube 60 s-dən uzun Short-u, içində müəllif hüququ iddiası olan səs (məs. Alafasy tilavəti, Content ID) varsa,
          // BÜTÜN DÜNYADA bloklayır (2026-12-30: 17:1, 72 s). Ona görə YouTube-a yalnız ≤ 60 s Short gedir; IG / TikTok dəyişmir.
          if (!(info.durationMs > 0) || info.durationMs > SHORT_MAX_MS) {
            if (store.claim(`toolong:${t.dateKey}:${slot}`, '1', now())) log.warn(`YouTube: ${t.dateKey} ${slot} (${films[i].id}) ${Math.round(info.durationMs / 1000)} s > 60 s — Short bloklanmasın deyə atlandı`)
            continue
          }
          let text
          try { text = filmText(t.dateKey, films[i].id, info) } catch { continue }
          const row = claim(t.dateKey, slot, 'film', a.privacy, true)
          if (row && await run(row, info, { ...text, privacy: a.privacy, synthetic: !(info.meta && info.meta.quran) }, true)) n++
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
              if (row && await run(row, info, { ...text, privacy: a.privacy, synthetic: !(info.meta && info.meta.quran) }, true)) n++
            }
          }
        }
      }
      // Köhnə videoların SEO yenilənməsi — yükləmələrdən SONRA, kvota həddi ilə (yükləmə sayına daxil deyil)
      if (!oauth.authError()) await seoBackfill()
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
        if (info) { try { const x = filmText(dayNow, f.id, info); text = { title: x.title, description: x.description } } catch { /* */ } }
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
    const th = jsonState('thumbs'), pe = jsonState('playlists_err'), cp = jsonState('captions'), bf = bfState()
    const connected = cfg.enabled && oauth.connected()
    const bfToday = bf && bf.day === dayNow ? Number(bf.count) || 0 : 0
    return {
      thumbs: { lastError: th ? th.lastError || null : null, day: th ? th.day || null : null },
      playlists: { ok: connected && playlistsOk(), needsReconnect: connected && !playlistsOk(), lastError: pe ? pe.code || null : null },
      captions: { ok: connected && captionsOk(), needsReconnect: connected && !captionsOk(), lastError: cp ? cp.lastError || null : null, day: cp ? cp.day || null : null },
      seoBackfill: {
        on: Boolean(bf && bf.on), done: Boolean(bf && bf.done), today: bfToday, perDay: BACKFILL_PER_DAY,
        updated: bf ? Number(bf.updated) || 0 : 0, skipped: bf ? Number(bf.skipped) || 0 : 0, lastError: bf ? bf.lastError || null : null,
        needsReconnect: connected && !manageOk(),
      },
      videoStats: videoStats(connected),
      long, enabled: cfg.enabled, reason: cfg.reason, connected: cfg.enabled && oauth.connected(), account: jsonState('account'), authError: oauth.authError(),
      token: cfg.enabled ? oauth.tokenStatus() : null, redirectUri: cfg.enabled ? cfg.redirectUri : null, day, timezone: TZ, privacyOptions: PRIVACY,
      auto: a ? { privacy: a.privacy, at: a.at } : null, items, films, posts: store.post.recent.all(21),
    }
  }

  const router = express.Router()
  // Açıq, yalnız oxunan: saytda göstərilən videolar (id, başlıq, gün, surə / ayə, hadisə). Token, vəziyyət və xəta mətni yoxdur.
  router.get('/videos/map', (req, res) => {
    try {
      const list = videos.publicMap()
      return res.set('Cache-Control', 'public, max-age=600').json({ videos: list })
    } catch (e) {
      log.error('YouTube map:', e && e.message)
      return res.status(503).set('Cache-Control', 'no-store').json({ error: 'Unavailable' })
    }
  })
  callbackRoute({ router, ns: NS, enabled: cfg.enabled, oauth, adminPath, log, parseCookies })
  function adminRouter({ requireAdmin, adminRoleOf }) {
    const r = express.Router()
    const guards = adminGuards({ adminRoleOf, now })
    const { err, adminOnly, superOnly, allow, bodyOf } = guards
    const json = express.json({ limit: '16kb' })
    const CONFLICT = ['disabled', 'not_connected', 'auth_error', 'already', 'video_missing', 'scope_missing']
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
    // Köhnə videoların SEO yenilənməsi (videos.update, gündə ≤ 20) — baş admin, açıq təsdiqlə
    r.post('/admin/youtube/seo-backfill', requireAdmin, adminOnly, superOnly, json, (req, res) => {
      const b = bodyOf(req)
      if (b.confirm !== true) return err(res, 400, 'confirm_required')
      if (!allow(`b:${req.adminUser.id}`, 12)) return err(res, 429, 'rate_limited')
      const out = setSeoBackfill({ on: b.on, adminId: req.adminUser.id })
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
    enabled: cfg.enabled, config: cfg, router, adminRouter, tick, status, uploadNow, setAuto, setSeoBackfill, seoBackfill, syncVideos: videos.sync, purge: () => store.purge(now()) + videos.purge(), longInfo,
    keepAlive: () => (cfg.enabled ? oauth.keepAlive() : Promise.resolve(false)), _oauth: oauth, _store: store,
  }
}

module.exports = { createYouTube, parseConfig, textFrom, validTitle, validDescription, SCOPES, PLAYLIST_SCOPE, MANAGE_SCOPE, LEGACY_MANAGE_SCOPE, BACKFILL_PER_DAY, PLAYLISTS, PRIVACY, DEFAULT_TIMES, DEFAULT_LONG_TIME, LONG_MAX_BYTES }
