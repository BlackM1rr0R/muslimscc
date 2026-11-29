// ═══════════════════════════════════════════════════════
// Zikrin transliterasiyası — hansı mətn göstərilir
//
// az / en / tr: işarəli transliterasiya (prayerTranslit.gen.js — ərəb
// mətnindən qayda əsaslı çevirici ilə, əl ilə yazılmır). ru: mövcud kiril
// yazılışı (prayerGuide.js → tl.ru). ar: transliterasiya yoxdur (mətnin özü).
// 44 əlavə dil: öz tl-i yoxdursa ingilis işarəli forması.
// ═══════════════════════════════════════════════════════
import { ZIKR } from '../../data/prayerGuide'
import { PRAYER_TRANSLIT, PRAYER_TRANSLIT_MARKS } from '../../data/prayerTranslit.gen'

/** Dil → işarəli profil açarı ('az-Latn' …) və ya null (ru, ar) */
export function translitProfile(lang) {
  if (lang === 'ar' || lang === 'ru') return null
  const own = `${lang}-Latn`
  if (PRAYER_TRANSLIT[own]) return own
  return 'en-Latn'
}

export function zikrTl(id, lang) {
  const z = ZIKR[id]
  if (!z || lang === 'ar') return ''
  const prof = translitProfile(lang)
  if (prof && PRAYER_TRANSLIT[prof]?.[id]) return PRAYER_TRANSLIT[prof][id]
  return z.tl?.[lang] || z.tl?.en || ''
}

export const translitMarks = (lang) => PRAYER_TRANSLIT_MARKS[translitProfile(lang)] || null
