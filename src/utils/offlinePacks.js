// ═══════════════════════════════════════════════════════
// Oflayn paketlərin URL siyahıları (components/OfflinePack.jsx; React-sız — tests/unit/offline-pack.test.js)
// ═══════════════════════════════════════════════════════
import { OFFLINE_AUDIO_CACHE, offlineUrl } from './quranAudio'

// public/sw.js → CACHE_NAME (səhifə keşi)
export const PAGE_CACHE = 'muslims-cc-v6'
// public/sw.js → PACK_CACHE ilə EYNİ olmalıdır (activate onu silməsin)
export const PACK_CACHE = 'muslims-cc-pack-v1'

/** Saf: Quran paketi — hansı URL-lər yüklənməlidir */
export function packUrls(lang, surahUrl) {
  return [...Array.from({ length: 114 }, (_, i) => surahUrl(i + 1)), `/data/hisn/${lang}.json`]
}

// PrayerGuidePage.jsx → EDITIONS ilə EYNİ (mənanın sorğu URL-i keşdəkinə uyğun gəlməlidir)
export const MEANING_EDITIONS = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
// Transliterasiya açarının səsli hərfləri (components/prayer/TranslitKey.jsx → GROUPS[].audio;
// tests/unit/offline-pack.test.js mənbədən yoxlayır ki, siyahı geri qalmasın)
export const TL_LETTERS = ['ha', 'ha2', 'sad', 'sin', 'dad', 'za2', 'dhal', 'zay', 'ta2', 'ta', 'tha', 'ayn', 'qaf', 'kaf', 'ghayn', 'kha']
// Səhifənin tənbəl hissələri — import() chunk-ı (və asılılıqlarını) yükləyir; paket onları aşağıda
// öz keşinə yazır. PrayerGuidePage.jsx-in hər lazy(() => import(...)) sətri burada da olmalıdır
// (tests/unit/offline-pack.test.js yoxlayır).
const PRAYER_MODULES = () => [
  import('../pages/PrayerGuidePage'),
  import('../components/prayer/SahwGuide'),
  import('../components/prayer/RakatCounter'),
  import('../components/MuddWater'),
  import('../components/prayer/FatihaWords'),
  import('../components/prayer/PrayerMemorize'),
]

/**
 * Saf: namaz paketinin URL-ləri (tests/unit/offline-pack.test.js)
 * @param {Record<string, any>} zikr  data/prayerGuide.js → ZIKR
 * @returns {{ url: string, cache: string }[]}
 */
export function prayerPackUrls(zikr, lang, pagePath) {
  const out = []
  const seen = new Set()
  const add = (url, cache) => { if (url && !seen.has(url)) { seen.add(url); out.push({ url, cache }) } }
  add(pagePath, PACK_CACHE)
  const edition = MEANING_EDITIONS[lang]
  for (const z of Object.values(zikr || {})) {
    if (z?.audio?.file) add(z.audio.file, PACK_CACHE)
    if (z?.quran && z?.audio?.quran) {
      const { s, ayahs } = z.quran
      // Qiraət: PrayerAudio əl-Əfasini əvvəl islamic.network-dən istəyir; oflayn o alınmayanda
      // növbəti mənbə verses.quran.com-dur — SW onu qm-audio-v1 keşindən verir
      ayahs.forEach(a => add(offlineUrl('alafasy', s, a), OFFLINE_AUDIO_CACHE))
      if (edition) add(`https://api.alquran.cloud/v1/surah/${s}/${edition}`, PACK_CACHE)
    }
  }
  TL_LETTERS.forEach(id => add(`/audio/arabic/${id}.wav`, PACK_CACHE))
  return out
}

/** Saf: sənəddəki və yüklənmiş /assets/ faylları (öz origin-imiz) — oflayn səhifənin JS/CSS/şriftləri */
export function assetUrls(doc, entries, origin) {
  const set = new Set()
  const add = (u) => {
    if (!u) return
    try {
      const x = new URL(u, origin)
      if (x.origin === origin && x.pathname.startsWith('/assets/')) set.add(x.pathname)
    } catch { /* pozuq URL */ }
  }
  doc.querySelectorAll('script[src], link[href]').forEach(el => add(el.getAttribute('src') || el.getAttribute('href')))
  for (const e of entries || []) add(e.name)
  return [...set]
}

/** Paket keşində bu yükləmədə olmayan /assets/ fayllarını sil (köhnə deploy-un hash-ləri) */
export async function prunePack(jobs) {
  try {
    const keep = new Set(jobs.filter(j => j.cache === PACK_CACHE).map(j => new URL(j.url, window.location.origin).href))
    const c = await caches.open(PACK_CACHE)
    for (const req of await c.keys()) {
      if (new URL(req.url).pathname.startsWith('/assets/') && !keep.has(req.url)) await c.delete(req)
    }
  } catch { /* keş əlçatmazdır */ }
}

export async function prayerJobs(lang) {
  // Vite import() asılılıqlarını <link rel="modulepreload"> / stylesheet kimi <head>-ə yazır —
  // assetUrls onları oradan götürür (resource timing buferi 250 qeyddə dolur; şriftlər ondadır)
  await Promise.allSettled(PRAYER_MODULES())
  const { ZIKR } = await import('../data/prayerGuide')
  const page = window.location.pathname.replace(/\/+$/, '') || '/'
  const assets = assetUrls(document, performance.getEntriesByType?.('resource'), window.location.origin)
  return [...prayerPackUrls(ZIKR, lang, page), ...assets.map(url => ({ url, cache: PACK_CACHE }))]
}
