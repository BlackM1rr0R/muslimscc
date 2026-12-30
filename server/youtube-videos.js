// ═══════════════════════════════════════════════════════════════════════
// Yüklənmiş YouTube videolarımız: hansı film idi (saytda uyğun səhifədə göstərmək üçün) və gündəlik statistika.
// server/youtube.js işlədir (docs/YOUTUBE.md → "Videolar saytda və statistika").
//
// • youtube_videos — film id-si / növü / surə / ayə / hadisə YÜKLƏMƏ ANINDA yazılır. Növbənin rotasiyası (film-queue.js) zamanla
//   dəyişir, ona görə keçmiş gün üçün yuva → film HESABLANMIR. Əvvəl yüklənmişlər: gündəlik yoxlamada yan-fayl + YouTube
//   başlığı ilə tapılır; birmənalı deyilsə film_id NULL qalır və video saytda göstərilmir (statistikaya yenə düşür).
// • youtube_video_stats — gündə bir kəsik (baxış, bəyənmə, şərh), STATS_KEEP_MS sonra silinir.
// • Gündə bir dəfə videos.list (50 id = 1 vahid): görünmə, yerləşdirmə, region bloku, statistika — bir sorğuda.
// • Cədvəllər yalnız əlavədir (CREATE TABLE IF NOT EXISTS), istifadəçi məlumatı yoxdur. Buradakı heç bir xəta yükləməyə təsir etmir.
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const SEO = require('./youtube-seo')

const DAY_MS = 864e5
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/
const REF_RE = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/
// Heç vaxt göstərilməyənlər: -8w4BljmQys — müəllif hüququ iddiası ilə bütün dünyada bloklanıb (2026-12-30, 17:1, 72 s)
const EXCLUDED = new Set(['-8w4BljmQys'])
const TRACK_MAX = 1000                    // ən yeni 1000 video = gündə ≤ 20 vahid
const BATCH = 50
const STATS_KEEP_MS = 30 * DAY_MS
// Gündəlik dövr 21:00-da (Bakı) başlayır: günün son yükləməsindən (20:00) sonra — yeni videolar elə həmin axşam yoxlanır
const SYNC_SHIFT_MS = 21 * 3600e3
const RETRY_MS = 55 * 60e3
const AGE_DAYS = 7
const BRACKET_MS = 2 * DAY_MS             // 7 günlük yaşın iki tərəfindəki kəsiklər ən çox bu qədər uzaq ola bilər
const MIN_SAMPLES = 5

/** YouTube cavabına görə video saytda göstərilə bilməz → səbəb | null */
function hiddenReason(it) {
  const s = it && it.status, c = (it && it.contentDetails) || {}
  if (!s) return 'no_status'
  if (s.privacyStatus !== 'public') return 'not_public'
  if (s.embeddable === false) return 'not_embeddable'
  if (['rejected', 'failed', 'deleted'].includes(s.uploadStatus)) return 'rejected'
  const rr = c.regionRestriction
  // allowed: [] — heç yerdə açılmır; allowed dolu və ya blocked dolu — ziyarətçilərin bir hissəsində boş pleyer olardı
  if (rr && (Array.isArray(rr.allowed) || (Array.isArray(rr.blocked) && rr.blocked.length))) return 'region'
  if (c.contentRating && c.contentRating.ytRating === 'ytAgeRestricted') return 'age_restricted'
  return null
}

/** Yan-fayl meta → bazaya yazılan sahələr (mövzu filmində surə / ayə — İLK elementinki, qalan istinadlar refs-dədir) */
function filmFields(meta) {
  const c = SEO.classify(meta)
  const m = c && REF_RE.exec(c.ref)
  if (!m || !SEO.surahName(Number(m[1]))) return null
  return { filmId: meta.id, type: c.type, surah: Number(m[1]), from: Number(m[2]), to: Number(m[3] || m[2]), refs: c.refs.join(','), eventId: c.eventId || null }
}

/** Kəsiklər [{ at, views }] (vaxta görə artan) → dəqiq `age` yaşındakı baxış (iki kəsik arasında xətti) | null */
function viewsAtAge(snaps, publishedAt, age) {
  const target = publishedAt + age
  let a = null, b = null
  for (const s of snaps) {
    if (s.views == null) continue
    if (s.at <= target) a = s
    if (s.at >= target) { b = s; break }
  }
  if (!a || !b || target - a.at > BRACKET_MS || b.at - target > BRACKET_MS) return null
  return a.at === b.at ? a.views : a.views + (b.views - a.views) * ((target - a.at) / (b.at - a.at))
}
function median(xs) {
  if (!xs.length) return null
  const s = xs.slice().sort((x, y) => x - y), h = s.length >> 1
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2
}
const count = (v) => { const n = v == null || v === '' ? NaN : Number(v); return Number.isSafeInteger(n) && n >= 0 ? n : null }

/**
 * o: { raw (node:sqlite), store (socialOauth openStore), now, dateKeyAt(ms) → 'YYYY-MM-DD' (Bakı), log,
 *      list(ids) → videos.list cavabı, canRead() → oxumaq icazəsi, ready() → qoşulub, xəta yoxdur,
 *      resolve(row, title) → yan-fayl meta | null }
 */
function createVideos(o) {
  const { raw, store, now, dateKeyAt, log } = o
  raw.exec(`CREATE TABLE IF NOT EXISTS youtube_videos (
    video_id TEXT PRIMARY KEY,
    day TEXT NOT NULL,
    slot TEXT NOT NULL,
    kind TEXT NOT NULL,
    film_id TEXT,
    film_type TEXT,
    surah INTEGER,
    ayah_from INTEGER,
    ayah_to INTEGER,
    refs TEXT,
    event_id TEXT,
    title TEXT,
    privacy TEXT,
    hidden TEXT,
    published_at INTEGER NOT NULL,
    checked_at INTEGER
  ) WITHOUT ROWID`)
  raw.exec(`CREATE TABLE IF NOT EXISTS youtube_video_stats (
    video_id TEXT NOT NULL,
    day TEXT NOT NULL,
    at INTEGER NOT NULL,
    views INTEGER,
    likes INTEGER,
    comments INTEGER,
    PRIMARY KEY (video_id, day)
  ) WITHOUT ROWID`)
  const q = {
    insert: raw.prepare(`INSERT INTO youtube_videos (video_id, day, slot, kind, film_id, film_type, surah, ayah_from, ayah_to, refs, event_id, title, privacy, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(video_id) DO NOTHING`),
    check: raw.prepare('UPDATE youtube_videos SET hidden = ?, privacy = COALESCE(?, privacy), title = COALESCE(?, title), published_at = COALESCE(?, published_at), checked_at = ? WHERE video_id = ?'),
    tracked: raw.prepare('SELECT video_id AS id FROM youtube_videos ORDER BY published_at DESC LIMIT ?'),
    pending: raw.prepare(`SELECT p.id, p.day, p.slot, p.ref, p.privacy, p.updated_at FROM social_posts p LEFT JOIN youtube_videos v ON v.video_id = p.ref
      WHERE p.network = 'youtube' AND p.status = 'published' AND p.ref IS NOT NULL AND v.video_id IS NULL ORDER BY p.day DESC, p.id DESC LIMIT ?`),
    map: raw.prepare(`SELECT video_id, kind, title, day, surah, ayah_from, ayah_to, event_id FROM youtube_videos
      WHERE film_id IS NOT NULL AND title IS NOT NULL AND privacy = 'public' AND hidden IS NULL ORDER BY day DESC, published_at DESC LIMIT ?`),
    stat: raw.prepare(`INSERT INTO youtube_video_stats (video_id, day, at, views, likes, comments) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(video_id, day) DO UPDATE SET at = excluded.at, views = excluded.views, likes = excluded.likes, comments = excluded.comments`),
    purge: raw.prepare('DELETE FROM youtube_video_stats WHERE at < ?'),
    snaps: raw.prepare(`SELECT v.video_id AS id, v.slot, v.published_at AS pub, s.at, s.views FROM youtube_videos v JOIN youtube_video_stats s ON s.video_id = v.video_id
      WHERE v.privacy = 'public' AND v.hidden IS NULL AND v.published_at > ? ORDER BY v.video_id, s.at`),
    counts: raw.prepare('SELECT COUNT(*) AS n, COUNT(hidden) AS hidden FROM youtube_videos'),
  }
  const kindOf = (slot) => (slot === 'long' ? 'long' : 'short')
  function insert({ id, day, slot, title, privacy, at }, meta) {
    const f = meta ? filmFields(meta) : null
    return q.insert.run(id, day, slot, kindOf(slot), f ? f.filmId : null, f ? f.type : null, f ? f.surah : null, f ? f.from : null, f ? f.to : null, f ? f.refs : null, f ? f.eventId : null, title || null, privacy || null, at).changes
  }
  /** Yükləmə uğurlu olan kimi (xəta udulur — video artıq YouTube-dadır, gündəlik yoxlama başlıqla tapar). */
  function record(row, videoId, { title, privacy, meta }) {
    try { insert({ id: videoId, day: row.day, slot: row.slot, title, privacy, at: now() }, meta) } catch (e) { log.warn('YouTube: video qeydi yazılmadı —', e && e.message) }
  }

  // ── Gündəlik yoxlama ──
  const state = () => { try { return JSON.parse((store.get('videos_sync') || {}).v || 'null') || {} } catch { return {} } }
  const cleanTitle = (v) => { const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''; return s && s.length <= 200 ? s : null }
  /** → yoxlanan video sayı (0 — vaxtı deyil / icazə yoxdur / alınmadı) */
  async function sync() {
    if (!o.ready() || !o.canRead()) return 0
    const day = dateKeyAt(now() - SYNC_SHIFT_MS)
    if (state().day === day) return 0
    store.delOld('vs_lock', now() - RETRY_MS)
    if (!store.claim('vs_lock', '1', now())) return 0            // digər proses, və ya bu saat artıq cəhd olunub
    let n = 0
    try {
      const pending = new Map(q.pending.all(TRACK_MAX).filter((r) => VIDEO_ID_RE.test(String(r.ref))).map((r) => [r.ref, r]))
      const ids = [...new Set([...pending.keys(), ...q.tracked.all(TRACK_MAX).map((r) => r.id)])].slice(0, TRACK_MAX)
      for (let i = 0; i < ids.length; i += BATCH) {
        const part = ids.slice(i, i + BATCH)
        const res = await o.list(part)
        const items = new Map((res && Array.isArray(res.items) ? res.items : []).filter((x) => x && typeof x.id === 'string').map((x) => [x.id, x]))
        // Bir neçə videodan heç biri qayıtmayıbsa cavaba etibar yoxdur — hamısını "silinib" saymaqdansa sonra təkrar
        if (!items.size && part.length > 1) throw Object.assign(new Error('empty'), { code: 'empty_response' })
        for (const id of part) {
          const it = items.get(id), sn = (it && it.snippet) || {}, row = pending.get(id)
          const title = cleanTitle(sn.title), at = Date.parse(sn.publishedAt || '') || null
          const privacy = it && it.status && typeof it.status.privacyStatus === 'string' ? it.status.privacyStatus : null
          if (row) insert({ id, day: row.day, slot: row.slot, title, privacy: privacy || row.privacy, at: at || row.updated_at }, title ? o.resolve(row, title) : null)
          q.check.run(it ? hiddenReason(it) : 'gone', privacy, title, at, now(), id)
          const s = it && it.statistics
          if (s) q.stat.run(id, day, now(), count(s.viewCount), count(s.likeCount), count(s.commentCount))
          n++
        }
      }
      store.set('videos_sync', JSON.stringify({ day, at: now(), lastError: null }), now())
    } catch (e) {
      const code = String((e && e.code) || 'error').slice(0, 80)
      try { store.set('videos_sync', JSON.stringify({ ...state(), lastError: code }), now()) } catch { /* */ }
      if (store.claim(`once:videos:${day}`, '1', now())) log.warn(`YouTube: videoların gündəlik yoxlaması alınmadı (${code}) — bir saatdan sonra təkrar; yükləməyə təsiri yoxdur`)
      return 0
    }
    return n
  }

  /** Saytın xəritəsi: hər hadisə və hər surə üzrə ən yeni qısa və ən yeni uzun video (cavab kiçik qalsın). */
  function publicMap() {
    const seen = new Set(), out = []
    for (const r of q.map.all(TRACK_MAX)) {
      if (EXCLUDED.has(r.video_id) || !VIDEO_ID_RE.test(r.video_id)) continue
      const keys = [`${r.kind}|s${r.surah}`, ...(r.event_id ? [`${r.kind}|e${r.event_id}`] : [])]
      if (keys.every((k) => seen.has(k))) continue
      keys.forEach((k) => seen.add(k))
      out.push({ id: r.video_id, kind: r.kind, title: r.title, day: r.day, surah: r.surah, ayahFrom: r.ayah_from, ayahTo: r.ayah_to, eventId: r.event_id })
    }
    return out
  }

  /** Panel üçün: yuva üzrə AGE_DAYS günlük yaşda baxışların medianı. slots: [{ slot, time }] — indiki cədvəl. */
  function summary(slots) {
    const byVideo = new Map()
    for (const r of q.snaps.all(now() - STATS_KEEP_MS - (AGE_DAYS + 2) * DAY_MS)) {
      if (EXCLUDED.has(r.id)) continue
      if (!byVideo.has(r.id)) byVideo.set(r.id, { slot: r.slot, pub: r.pub, snaps: [] })
      byVideo.get(r.id).snaps.push({ at: r.at, views: r.views })
    }
    const bySlot = new Map(slots.map((s) => [s.slot, []]))
    for (const v of byVideo.values()) {
      const views = viewsAtAge(v.snaps, v.pub, AGE_DAYS * DAY_MS)
      if (views == null) continue
      if (!bySlot.has(v.slot)) bySlot.set(v.slot, [])
      bySlot.get(v.slot).push(views)
    }
    const st = state(), c = q.counts.get()
    return {
      ageDays: AGE_DAYS, minSamples: MIN_SAMPLES, tracked: c.n, hidden: c.hidden, checkedAt: st.at || null, lastError: st.lastError || null,
      slots: [...bySlot].map(([slot, xs]) => ({
        slot, time: (slots.find((s) => s.slot === slot) || {}).time || null, n: xs.length, medianViews: xs.length >= MIN_SAMPLES ? Math.round(median(xs)) : null,
      })),
    }
  }
  return { record, sync, publicMap, summary, purge: () => q.purge.run(now() - STATS_KEEP_MS).changes }
}

module.exports = { createVideos, hiddenReason, filmFields, viewsAtAge, median, EXCLUDED, MIN_SAMPLES, AGE_DAYS, STATS_KEEP_MS }
