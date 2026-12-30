// ═══════════════════════════════════════════════════════
// SEO title/description seçimi — MƏLUMATSIZ nüvə (src/seo/meta.js-dən ayrılıb, 2026-12-20).
//
// makeMeta(META) — verilən META cədvəli ilə pickMeta/titleFor/descFor/shortName.
//   • Node (prerender, seo-body, testlər): src/seo/meta.js bütöv META ilə çağırır — nəticə əvvəlki kimidir.
//   • Brauzer: src/seo/metaStore.js YALNIZ cari dilin cədvəlini yükləyir (vite.config.js →
//     "virtual:seo-meta/<dil>", ~15 KB gzip; əvvəl hər səhifə bütöv meta.js-i ~82 KB gzip yükləyirdi).
// Qaydalar (FALLBACK, fitTitle, fitDesc) meta.js-dəki ilə EYNİDİR — kod buradadır, meta.js onu işlədir.
// İmport yollarında .js uzantısı vacibdir — prerender bu faylı adi Node ilə yükləyir.
// ═══════════════════════════════════════════════════════
import { BRAND, brandName } from '../config/brand.js'
import { withBrand } from './title.js'
import { txt, uiDictLang } from '../utils/uiText.js'

// Uyğunluq üçün saxlanılıb — dilə görə ad üçün brandName(lang) istifadə et
export const SUFFIX = BRAND.name.az

// Dil boşluğu olduqda hansı dilə düşmək
export const FALLBACK = {
  az: ['az'],
  en: ['en', 'az'],
  ru: ['ru', 'en', 'az'],
  tr: ['tr', 'en', 'az'],
  ar: ['ar', 'en', 'az'],
}

/**
 * v5.7: Google ~60–65 simvoldan sonrasını kəsir (əlavə dillərin tərcümələri uzundur).
 * Başlıq həddən uzundursa, sonuncu " — " / " – " hissəsi atılır (əsas məna əvvəldədir).
 */
export const TITLE_MAX = 65
export function fitTitle(t, max = TITLE_MAX) {
  let s = String(t || '')
  while ([...s].length > max) {
    const i = Math.max(s.lastIndexOf(' — '), s.lastIndexOf(' – '))
    if (i < 12) break
    s = s.slice(0, i)
  }
  return s
}

/**
 * v5.9: meta description ≤ 160 simvol — Google uzun təsviri sözün ortasından kəsirdi
 * (2026-11-11 auditi: 494 səhifədə 170+). Uzundursa cümlənin/sözün sonunda kəsilir, "…" əlavə olunur.
 */
export const DESC_MAX = 160
export function fitDesc(d, max = DESC_MAX) {
  const s = String(d || '').replace(/\s+/g, ' ').trim()
  const chars = [...s]
  if (chars.length <= max) return s
  const cut = chars.slice(0, max - 1).join('')
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('। '), cut.lastIndexOf('。'))
  if (dot > cut.length * 0.6) return cut.slice(0, dot + 1)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > cut.length * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:—–-]+$/, '')}…`
}

// ── noscript blokunun interfeys mətnləri ────────────
// Prerender hər səhifəyə öz noscript məzmununu yazır; bunlar onun
// dəyişməyən hissəsidir.
export const UI = {
  az: { nav: 'Bütün bölmələr', js: 'Saytdan tam istifadə üçün JavaScript-i aktivləşdirin.' },
  en: { nav: 'All sections',   js: 'Enable JavaScript to use the full site.' },
  ru: { nav: 'Все разделы',    js: 'Включите JavaScript, чтобы пользоваться сайтом полностью.' },
  tr: { nav: 'Tüm bölümler',   js: 'Siteyi tam kullanmak için JavaScript’i etkinleştirin.' },
  ar: { nav: 'جميع الأقسام',   js: 'فعّل جافاسكريبت لاستخدام الموقع بالكامل.' },
}

// ── Sosial paylaşım kartı (og:image) ────────────────
// Hər dilin öz kartı var (scripts/gen-og-image.py yaradır): /en/... linki
// paylaşılanda kartda azərbaycanca yazı görünməsin. az = og-image.png
// (index.html və manifest də onu göstərir), digərləri og-image-<dil>.png.
export const OG_ALT = {
  az: 'Muslims.cc — İslami platforma: Quran, namaz vaxtları, hədis, dua və zikr',
  en: 'Muslims.cc — Islamic platform: Quran, prayer times, hadith, duas and dhikr',
  ru: 'Muslims.cc — исламская платформа: Коран, время намаза, хадисы, дуа и зикр',
  tr: 'Muslims.cc — İslami platform: Kur’an, namaz vakitleri, hadis, dua ve zikir',
  ar: 'Muslims.cc — منصة إسلامية: القرآن ومواقيت الصلاة والحديث والأدعية والأذكار',
}

/** Dilə uyğun OG şəklinin tam URL-i. */
export function ogImageFor(lang = 'az') {
  // Əlavə dilin öz kartı yoxdur — ingiliscə kart (azərbaycanca yox)
  const l = OG_ALT[lang] ? lang : 'en'
  const file = l === 'az' || !OG_ALT[l] ? 'og-image.png' : `og-image-${l}.png`
  return `${BRAND.url}/${file}`
}

/**
 * Başlıqdakı il nişanları (axtarışda il ilə yazılır: "islamic calendar 2027", "ramazan 2027"):
 *   {Y} — miladi il (noyabrdan növbəti il: axtarış artıq onundur), {H} — həmin ilə düşən hicri illər
 *   ("1448–1449"), {R} — növbəti Ramazanın miladi ili (aprel–dekabrda növbəti il; 2029-dək doğrudur).
 * Lüğətin (src/i18n) açarı nişanlı sətirdir — əvəzləmə tərcümədən SONRA olur.
 */
export function fillYears(s, now = new Date()) {
  if (typeof s !== 'string' || !/\{[YHR]\}/.test(s)) return s
  const y = now.getFullYear(), m = now.getMonth() + 1
  const Y = m >= 11 ? y + 1 : y
  const h = Math.floor((Y - 622) * 33 / 32)
  return s.replaceAll('{Y}', Y).replaceAll('{H}', `${h}–${h + 1}`).replaceAll('{R}', m >= 4 ? y + 1 : y)
}

/**
 * META cədvəli (META[key][lang] = { t, d }) üzrə seçicilər. Cədvəl tam (meta.js) və ya bir dilin
 * hazır seçilmiş dəyərləri ola bilər (metaStore.js) — eyni açar/dil üçün nəticə eynidir.
 */
export function makeMeta(META) {
  /**
   * Verilmiş səhifə + dil üçün ən uyğun meta-nı seç.
   * Dil boşluğu FALLBACK zənciri ilə örtülür.
   */
  function pickRaw(key, lang = 'az') {
    const entry = META[key] || META.home
    // Əlavə dil, öz mətni yoxdur: ingiliscə title/description lüğətdən (src/i18n/<dil>.json)
    if (!entry[lang] && !FALLBACK[lang] && uiDictLang() === lang && entry.en) {
      return { t: txt(entry.en.t), d: txt(entry.en.d), ...(entry.en.s && txt(entry.en.s) !== entry.en.s ? { s: txt(entry.en.s) } : {}) }
    }
    // Əlavə dil (src/seo/langs.js): öz mətni (yalnız Quran), yoxdursa ingiliscə
    for (const l of (FALLBACK[lang] || [lang, 'en', 'az'])) {
      if (entry[l]) return entry[l]
    }
    return entry.az || entry.en || META.home.az
  }

  /** pickRaw + il nişanları doldurulmuş mətn. */
  const pickMeta = (key, lang = 'az') => {
    const m = pickRaw(key, lang)
    return { ...m, t: fillYears(m.t), d: fillYears(m.d) }
  }

  /** Tam <title> — səhifə adı + brend şəkilçisi (sığırsa). */
  function titleFor(key, lang = 'az') {
    const { t } = pickMeta(key, lang)
    const brand = brandName(lang)
    return key === 'home' ? fitTitle(`${brand} — ${t}`) : withBrand(fitTitle(t), brand)
  }

  /** Meta description. */
  function descFor(key, lang = 'az') {
    return fitDesc(pickMeta(key, lang).d)
  }

  /** Qısa ad — menyu, h1 və breadcrumb üçün: öz `s` sahəsi, yoxdursa başlığın ilk hissəsi. */
  function shortName(key, lang = 'az') {
    const m = pickMeta(key, lang)
    return m.s || m.t.split(' — ')[0].trim()
  }

  return { META, pickRaw, pickMeta, titleFor, descFor, shortName }
}

// ── Brauzer üçün dil cədvəlləri (vite.config.js → "virtual:seo-meta/<dil>", src/seo/metaStore.js) ──
// Əsas dil: { key: { t, d } } — pickRaw(key, dil)-in nəticəsi; il nişanları brauzerdə doldurulur. "intl": əsas 5 dildən başqa dillərin öz
// mətnləri { key: { <dil>: { t, d } } }.
export function langTable(META, pickRaw, lang) {
  const out = {}
  for (const key of Object.keys(META)) {
    if (lang !== 'intl') { const { t, d, s } = pickRaw(key, lang); out[key] = s ? { t, d, s } : { t, d }; continue }
    const own = Object.entries(META[key]).filter(([l]) => !FALLBACK[l])
    if (own.length) out[key] = Object.fromEntries(own.map(([l, v]) => [l, { t: v.t, d: v.d, ...(v.s ? { s: v.s } : {}) }]))
  }
  return out
}

/**
 * langTable-in çıxışı → makeMeta-nın gözlədiyi META[key][lang] cədvəli.
 * own — əsas dilin cədvəli; əlavə dildə own = null, en — ingiliscə cədvəl, intl — öz mətnlər.
 */
export function tableFor(lang, own, en, intl) {
  const META = {}
  if (own) {
    for (const k of Object.keys(own)) META[k] = { [lang]: own[k] }
    return META
  }
  for (const k of Object.keys(en || {})) {
    const x = intl && intl[k] && intl[k][lang]
    META[k] = x ? { en: en[k], [lang]: x } : { en: en[k] }
  }
  return META
}
