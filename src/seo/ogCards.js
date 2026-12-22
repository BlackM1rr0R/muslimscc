// ═══════════════════════════════════════════════════════
// Səhifəyə xas paylaşma kartları (og:image) — public/og/ (scripts/gen-og-pages.mjs → gen-og-pages.py)
//   • Allahın adı: hər biri öz kartı (names-<n>.png, v5.9)
//   • 2026-12-22: hər hədis və hər surə — mətnli kart (scripts/gen-og-cards.mjs → public/og/c/h<id>.jpg, s<n>.jpg;
//     prerender onu scripts/og-card-content.mjs → freshCardFile ilə ÖNCƏ yoxlayır). Bu fayldakı hədis toplusu kartı
//     (hadith-<toplu>.png, 8 fayl) — ehtiyat: hədisin kartı yoxdursa / köhnəlibsə (məs. mətndə U+FFFD).
//     Köhnə surə kartları (quran-<n>.png) silinib.
// prerender (scripts/prerender.mjs) og:image-i buradan seçir; fayl yoxdursa saytın ümumi kartı qalır.
// ═══════════════════════════════════════════════════════
import { BOOK_AZ } from '../utils/hadithBooks.js'

/** Kartı olan hədis topluları: açar → ərəbcə və latınca ad (kartda yazılan). */
export const OG_HADITH_BOOKS = {
  bukhari: { ar: 'صحيح البخاري', en: 'Sahih al-Bukhari' },
  muslim: { ar: 'صحيح مسلم', en: 'Sahih Muslim' },
  abudawud: { ar: 'سنن أبي داود', en: 'Sunan Abi Dawud' },
  tirmidhi: { ar: 'جامع الترمذي', en: 'Jami at-Tirmidhi' },
  nasai: { ar: 'سنن النسائي', en: 'Sunan an-Nasai' },
  ibnmajah: { ar: 'سنن ابن ماجه', en: 'Sunan Ibn Majah' },
  malik: { ar: 'موطأ مالك', en: 'Muwatta Malik' },
  nawawi: { ar: 'الأربعون النووية', en: 'An-Nawawi’s Forty' },
}

// Uzun ad əvvəl yoxlanır ("Malik, Muvatta" / "Muslim" kimi prefikslər qarışmasın)
const BOOK_PREFIX = Object.entries(BOOK_AZ).sort((a, b) => b[1].length - a[1].length)

/** hadiths.js mənbə sətri (az yazılış, "Buxari 6018", "Muslim 2626; Buxari 1") → ilk toplunun açarı və ya null. */
export function hadithBookOf(sourceAz) {
  const first = String(sourceAz || '').split(/\s*;\s*/)[0].trim()
  for (const [key, name] of BOOK_PREFIX) {
    if (first === name || first.startsWith(`${name} `) || first.startsWith(`${name},`)) return OG_HADITH_BOOKS[key] ? key : null
  }
  return null
}

/** Səhifənin kart faylının adı (public/og/ daxilində) və ya null. */
export function ogCardFile(key, param, sourceAz) {
  if (key === 'names' && Number.isInteger(param)) return `names-${param}.png`
  if (key === 'hadith') {
    const b = hadithBookOf(sourceAz)
    return b ? `hadith-${b}.png` : null
  }
  return null
}
