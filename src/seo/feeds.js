// ═══════════════════════════════════════════════════════
// Atom axınları — <link rel="alternate" type="application/atom+xml"> yalnız iki səhifədə:
//   • /whats-new      → /feeds/whats-new-<dil>.xml   (build zamanı: scripts/feeds.mjs, src/data/whatsNew.js-dən)
//   • /announcements  → /api/feed/announcements.xml?lang=<dil>  (server/content.js — admin elanları)
// prerender.mjs (headFor) və seoApply.js (SPA keçidi) eyni funksiyanı çağırır — head-lər üst-üstə düşür.
// Hər səhifənin <head>-inə DEYİL: index.html qabığının baytları ~45k səhifəyə vurulur.
// Əlavə dillərdə (44) axın ingiliscədir.
// ═══════════════════════════════════════════════════════
import { SITE } from './routes.js'

export const FEED_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const feedLang = (lang) => (FEED_LANGS.includes(lang) ? lang : 'en')

const TITLES = {
  whatsnew: { az: 'Muslims.cc — Yeniliklər', en: 'Muslims.cc — What’s new', ru: 'Muslims.cc — Что нового', tr: 'Muslims.cc — Yenilikler', ar: 'Muslims.cc — الجديد' },
  announcements: { az: 'Muslims.cc — Elanlar', en: 'Muslims.cc — Announcements', ru: 'Muslims.cc — Объявления', tr: 'Muslims.cc — Duyurular', ar: 'Muslims.cc — الإعلانات' },
}

export const whatsNewFeedPath = (lang) => `/feeds/whats-new-${feedLang(lang)}.xml`
export const announcementsFeedPath = (lang) => `/api/feed/announcements.xml?lang=${feedLang(lang)}`

/** Səhifə açarı + dil → [{ rel, type, title, href }] (axını olmayan səhifədə boş) */
export function feedLinksFor(key, lang) {
  const l = feedLang(lang)
  if (key === 'whatsnew') return [{ rel: 'alternate', type: 'application/atom+xml', title: TITLES.whatsnew[l], href: SITE + whatsNewFeedPath(l) }]
  if (key === 'announcements') return [{ rel: 'alternate', type: 'application/atom+xml', title: TITLES.announcements[l], href: SITE + announcementsFeedPath(l) }]
  return []
}
