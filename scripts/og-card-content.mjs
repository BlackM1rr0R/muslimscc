// ═══════════════════════════════════════════════════════
// Hədis və surə paylaşma kartlarının MƏZMUNU (og:image, 2026-12-22) — render YOX, yalnız mətn + həş.
//   scripts/gen-og-cards.mjs — kartı çəkir (sharp + pango/HarfBuzz, server/instagramCard.js-in qatları);
//   scripts/prerender.mjs     — səhifənin og:image-ini seçir: kart faylı VAR və manifestdəki həş indiki
//                               məzmunun həşinə BƏRABƏRDİRSƏ (köhnəlmiş kart — dəyişmiş mətn — heç vaxt göstərilmir);
//   tests/unit/og-cards.test.js.
//
// Dildən asılı deyil: bir hədisə / surəyə bir kart (ərəb mətni + istinad + muslims.cc), bütün dillər üçün.
// Mətn saytın datasından HƏRFİ-HƏRFİNƏ: hədis — hadiths.js-in ərəb mətninin matn hissəsi (isnadsız, saytdakı
// splitHadithAr + dropMatnMarkers — statik səhifə ilə eyni); surə — seo-data/quran/quran-uthmani.json
// (saytın Quran nəşri), utils/quranText.js → displayAyah. Kartda sığmırsa söz sərhədində "…" ilə kəsilir (generator).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { splitHadithAr, dropMatnMarkers } from '../src/utils/hadithMatn.js'
import { localizeSource } from '../src/utils/sourceNames.js'
import { displayAyah } from '../src/utils/quranText.js'
import { SURAH_TABLE } from '../src/data/mushafIndex.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Dizayn / qayda dəyişəndə artır — bütün kartlar yenidən çəkilir. */
export const OG_CARD_VERSION = 1
/** Kartların qovluğu (public/og/ daxilində) və manifest (repoda, dist-ə düşmür). */
export const OG_CARD_DIR = 'c'
export const OG_CARD_MANIFEST = path.join(ROOT, 'scripts', 'og-cards.manifest.json')
/** Surə kartında ayələr bu uzunluğa çatanadək birləşdirilir (tam ayələr; sonra generator sığdırır). */
export const SURAH_JOIN_CHARS = 150

const clean = (s) => String(s == null ? '' : s).replace(/[\u200e\u200f\u061c\ufeff]/g, '').replace(/\s+/g, ' ').trim()
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
/** 12 → "١٢" (ayə sonu işarəsi ﴿١٢﴾ üçün — mushafdakı kimi). */
export const arabicDigits = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[d])

/** Kart faylının public/og/-ə nisbi yolu: hadith → c/h<id>.jpg, quran → c/s<n>.jpg. */
export const cardFile = (kind, param) => `${OG_CARD_DIR}/${kind === 'hadith' ? 'h' : 's'}${param}.jpg`

/**
 * Hədis kartının məzmunu. h — detailData.hadithInfo(id, 'en') nəticəsi ({ id, arText, m, source }).
 * → { kind, param, ar, refAr, refEn, label } | null (ərəb mətni yoxdur)
 */
export function hadithCardContent(h) {
  if (!h || !h.arText) return null
  const p = splitHadithAr(h.arText, h.m, h.id)
  const ar = clean(dropMatnMarkers(p.matn)) || clean(dropMatnMarkers(h.arText))
  if (!ar) return null
  // İstinad: mənbə sətrinin ilk toplusu (saytın yazılışı — localizeSource), məs. "البخاري 6018" / "Bukhari 6018"
  const first = String(h.source || '').split(/\s*;\s*/)[0].trim()
  return {
    kind: 'hadith', param: String(h.id), ar,
    refAr: clean(localizeSource(first, 'ar')), refEn: clean(localizeSource(first, 'en')),
    label: 'الحديث النبوي',
  }
}

let uthmani = null
const quranText = () => (uthmani ||= JSON.parse(fs.readFileSync(path.join(ROOT, 'seo-data', 'quran', 'quran-uthmani.json'), 'utf8')))

/**
 * Surə kartının məzmunu: 1-ci ayədən başlayaraq TAM ayələr (SURAH_JOIN_CHARS-a qədər), aralarında ayə sonu
 * işarəsi ﴿n﴾. → { kind, param, ar, segments: [{ a, text }], refAr, refEn, label } | null
 */
export function surahCardContent(n) {
  const row = SURAH_TABLE[n - 1]
  const ayahs = quranText().ayahs?.[n - 1]
  if (!row || !Array.isArray(ayahs) || !ayahs.length) return null
  const [, , count, , nameAr, nameEn] = row
  const segments = []
  let len = 0
  for (let i = 0; i < ayahs.length; i++) {
    const text = clean(displayAyah(ayahs[i], n, i))
    if (!text) continue
    if (segments.length && len + text.length > SURAH_JOIN_CHARS) break
    segments.push({ a: i + 1, text })
    len += text.length + 4
  }
  if (!segments.length) return null
  return {
    kind: 'quran', param: String(n), segments,
    ar: joinSegments(segments, segments.length, true),
    refAr: `سورة ${clean(nameAr).replace(/^سورة\s+/, '')}`,
    refEn: `${clean(nameEn)} · ${n}:${segments[0].a}${segments.length > 1 ? `–${segments[segments.length - 1].a}` : ''}`,
    count,
    label: 'القرآن الكريم',
  }
}

/** Surə seqmentlərinin ilk k-sı ﴿n﴾ işarələri ilə (sonuncunun işarəsi — yalnız ayə tam göstərilirsə). */
export function joinSegments(segments, k, lastMark = true) {
  return segments.slice(0, k).map((s, i) => (i < k - 1 || lastMark ? `${s.text}\u00a0﴿${arabicDigits(s.a)}﴾` : s.text)).join(' ')
}

/** Məzmunun həşi (kart faylı bu həşlə manifestdə qeyd olunur). */
export function cardHash(c) {
  const src = JSON.stringify([OG_CARD_VERSION, c.kind, c.param, c.ar, c.refAr, c.refEn, c.label])
  return crypto.createHash('sha256').update(src).digest('hex').slice(0, 16)
}

/** Manifest: { v, cards: { "c/h123.jpg": "<həş>" } } (yoxdursa boş). */
export function readCardManifest(file = OG_CARD_MANIFEST) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return { v: OG_CARD_VERSION, cards: {} } }
}

/**
 * Səhifənin hazır və TƏZƏ kartı (public/og/-ə nisbi yol) və ya null.
 * content — hadithCardContent / surahCardContent nəticəsi; manifest — readCardManifest(); exists — fayl yoxlaması.
 */
export function freshCardFile(content, manifest, exists) {
  if (!content) return null
  const f = cardFile(content.kind, content.param)
  return manifest?.cards?.[f] === cardHash(content) && exists(f) ? f : null
}
