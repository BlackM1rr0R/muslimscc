// Əlavə dilin interfeys lüğətini (src/i18n/<dil>.json) tənbəl yüklə — hər dil
// ayrıca chunk-dır, yalnız həmin dildə açılan səhifədə endirilir.
// Lüğətin quruluşu və qaydası: src/utils/uiText.js
import { setUiDict, uiDictLang, setUiDateLocale } from '../utils/uiText'
import { EXTRA_LANGS } from '../seo/langs'
import { whenIdle } from '../utils/idle'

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
  // İlk açılışın kiçik hissələri qoyulub (applyUiDictBoot): başqa dilə keçiddə bölgü vəziyyəti atılır
  if (boot && boot.lang !== want) boot = null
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

// ═══════════════════════════════════════════════════════
// PERFORMANS (2026-12-20): ilk açılışda lüğətin YALNIZ lazım olan hissələri
//
// Əvvəl main.jsx ilk render-dən əvvəl BÜTÖV lüğəti gözləyirdi (fr ~650 KB gzip, prerender HTML-də
// modulepreload) — yavaş mobil şəbəkədə əlavə dildə səhifə saniyələrlə boş qalırdı. İndi prerender
// HTML-ə iki kiçik hissə üçün preload yazır (scripts/ui-dict-split.mjs, vite.config.js → uiDictPartsPlugin):
//   /assets/ui-<dil>-shell-*.json — başlıq, menyu, footer, dok, axtarış… (bütün səhifələrdə eyni, keşlənir)
//   /assets/ui-<dil>-<Səhifə>-*.json — açılan səhifənin öz yazıları
// İlk render onlarla gedir; bütöv lüğət boş vaxtda gəlir və YERİNDƏ əvəz olunur (yenidən mount yoxdur —
// görünən yazılar onsuz da hissələrdə idi). O gələnə qədər başqa səhifəyə keçid onu gözləyir
// (UiDictGate.jsx; köhnə səhifə ekranda qalır). HTML-də hissə linki yoxdursa (indekslənməyən səhifə,
// köhnə HTML, 404 qabığı) və ya hissə yüklənməsə — əvvəlki kimi bütöv lüğət gözlənilir.
// ═══════════════════════════════════════════════════════
let boot = null // { lang, page (ilk render olunan səhifə — UiDictGate qeyd edir), full: Promise | null }

const PART_LINKS = 'link[rel="preload"][as="fetch"][href*="/assets/ui-"]'

/** Bütöv lüğəti yüklə və yerində qoy (bir dəfə; uğursuz olsa — hissələr qalır, bölgü bitir). */
function loadFullDict() {
  const b = boot
  if (!b) return Promise.resolve()
  if (!b.full) {
    b.full = FILES[`./${b.lang}.json`]()
      .then((m) => { if (boot === b && uiDictLang() === b.lang) setUiDict(b.lang, m.default || m) })
      .catch(() => { /* şəbəkə — ilk hissələr qalır */ })
      .then(() => { if (boot === b) boot = null })
  }
  return b.full
}

/** main.jsx — ilk render-dən əvvəl. Əsas dildə və hissəsiz HTML-də applyUiDict(lang) ilə eynidir. */
export async function applyUiDictBoot(lang) {
  if (!hasUiDict(lang) || typeof document === 'undefined' || uiDictLang()) return applyUiDict(lang)
  const hrefs = [...document.querySelectorAll(PART_LINKS)].map((l) => l.href)
  if (!hrefs.length) return applyUiDict(lang)
  let parts
  try {
    parts = await Promise.all(hrefs.map((h) => fetch(h, { credentials: 'same-origin' }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })))
  } catch {
    return applyUiDict(lang)
  }
  setUiDict(lang, Object.assign({}, ...parts))
  setUiDateLocale(lang, EXTRA_LANGS[lang]?.locale)
  boot = { lang, page: undefined, full: null }
  // Bütöv lüğət — ilk boyamadan sonra, şəbəkə ilk ekranla yarışmasın
  whenIdle({ delay: 800 }).then(loadFullDict, loadFullDict)
  return true
}

/**
 * Səhifə bu açılışın kiçik hissələri ilə örtülməyibsə — bütöv lüğətin vədi (UiDictGate onu "atır",
 * Suspense köhnə səhifəni saxlayır), örtülübsə və ya bölgü yoxdursa — null.
 * İlk soruşulan səhifə açılış səhifəsidir (hissəsi HTML-də olan) — o heç vaxt gözləmir.
 */
export function uiDictPending(page) {
  if (!boot || uiDictLang() !== boot.lang) return null
  if (boot.page === undefined) boot.page = page
  if (page === boot.page) return null
  return loadFullDict()
}
