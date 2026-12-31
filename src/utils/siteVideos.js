// ═══════════════════════════════════════════════════════
// Öz YouTube videolarımız ↔ sayt səhifələri: GET /api/videos/map (server/youtube-videos.js)
// Bir sorğu bütün komponentlərə çatır; xəta olsa — video sadəcə göstərilmir (növbəti açılışda yenidən cəhd).
// ═══════════════════════════════════════════════════════
import { apiFetch } from '../api/http'

let cached = null, pending = null

/** Artıq yüklənmiş siyahı (və ya null) */
export const siteVideosNow = () => cached

export function loadSiteVideos() {
  if (cached) return Promise.resolve(cached)
  if (!pending) {
    pending = apiFetch('/api/videos/map')
      .then((d) => { cached = d && Array.isArray(d.videos) ? d.videos.filter(validVideo) : []; return cached })
      .catch(() => [])
      .finally(() => { pending = null })
  }
  return pending
}

const validVideo = (v) => Boolean(v) && /^[A-Za-z0-9_-]{11}$/.test(String(v.id)) && ['short', 'long'].includes(v.kind) && typeof v.title === 'string' && v.title !== ''

/** Hadisə və ya surə üçün: ən yeni qısa video + ən yeni uzun video (hərəsindən ən çox bir). */
export function pickVideos(list, { eventId, surah } = {}) {
  const mine = (list || []).filter((v) => (eventId ? v.eventId === eventId : surah ? v.surah === surah : false))
  const newest = (kind) => mine.filter((v) => v.kind === kind).sort((a, b) => String(b.day).localeCompare(String(a.day)))[0]
  return [newest('short'), newest('long')].filter(Boolean)
}

export const FILM_TOPICS = ['seerah', 'prophets', 'themes', 'ayah']
/** Filmin mövzusu: siyər hadisəsinə bağlı → seerah; başqa animasiyalı xəritə → prophets; uzun toplu → themes; qalan → ayah */
export function filmTopic(v) {
  if (v.eventId) return 'seerah'
  if (/\bAnimated\b/i.test(v.title)) return 'prophets'
  return v.kind === 'long' ? 'themes' : 'ayah'
}

/** VideoObject — yalnız göstərilən video üçün, yalnız bildiyimiz dəyərlərlə; məcburi sahə (ad, şəkil, tarix) yoxdursa null. */
export function videoJsonLd(v, { thumbnail, embed }) {
  if (!v || !v.title || !thumbnail || !/^20\d\d-\d\d-\d\d$/.test(String(v.day))) return null
  return { '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, thumbnailUrl: thumbnail, uploadDate: v.day, embedUrl: embed, inLanguage: 'en' }
}
