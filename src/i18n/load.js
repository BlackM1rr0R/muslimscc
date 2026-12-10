// Əlavə dilin interfeys lüğətini (src/i18n/<dil>.json) tənbəl yüklə — hər dil
// ayrıca chunk-dır, yalnız həmin dildə açılan səhifədə endirilir.
// Lüğətin quruluşu və qaydası: src/utils/uiText.js
import { setUiDict, uiDictLang, setUiDateLocale } from '../utils/uiText'
import { EXTRA_LANGS } from '../seo/langs'

const FILES = import.meta.glob('./[a-z][a-z].json')

/** Bu dilin lüğəti varmı? */
export const hasUiDict = (lang) => Boolean(FILES[`./${lang}.json`])

/** Dilin lüğətini yalnız OXU (tətbiq etmədən) — admin «Tərcümə təklifləri» cari tərcüməni göstərir */
export async function loadUiDict(lang) {
  if (!hasUiDict(lang)) return null
  const m = await FILES[`./${lang}.json`]()
  return m.default || m
}

/**
 * Dilin lüğətini qoy (əsas dil və ya lüğəti olmayan dil — sil).
 * Qaytarır: dəyişiklik oldusa true.
 */
export async function applyUiDict(lang) {
  const want = hasUiDict(lang) ? lang : null
  if (uiDictLang() === want) return false
  if (!want) { setUiDict(null); setUiDateLocale(null); return true }
  try {
    const m = await FILES[`./${want}.json`]()
    setUiDict(want, m.default || m)
    // Tarixlər də həmin dildə ("Jumat, 6 November") — uiText.js → installDateLocale
    setUiDateLocale(want, EXTRA_LANGS[want]?.locale)
  } catch {
    // Chunk yüklənmədi (şəbəkə) — interfeys ingiliscə qalır
    setUiDict(null)
    setUiDateLocale(null)
  }
  return true
}
