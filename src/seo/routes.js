// ═══════════════════════════════════════════════════════
// Muslims.cc — Marşrut & SEO meta reyestri
//
// Bu fayl saytın YEGANƏ həqiqət mənbəyidir:
//   • App.jsx marşrutlaşdırma üçün oxuyur
//   • Seo.jsx <head> qurmaq üçün oxuyur
//   • scripts/prerender.js statik HTML + sitemap.xml üçün oxuyur
// Yeni səhifə əlavə edərkən yalnız burada bir sətir yaz.
// ═══════════════════════════════════════════════════════

import { SURAH_SLUGS } from './surahSlugs.js'
import { NAME_SLUGS, REMOVED_NAME_SLUGS, SAHABA_SLUGS, SCHOLAR_SLUGS, LESSON_SLUGS, GLOSSARY_SLUGS, PRAYER_CITY_SLUGS } from './detailSlugs.js'
import { EXTRA_LANGS, EXTRA_CODES, EXTRA_PAGES, EXTRA_UI_LANG, isExtraLang } from './langs.js'
import { HADITH_IDS, HADITH_TL, HADITH_REDIRECTS } from './hadithIds.js'
import { HISN_DUA_IDS } from './hisnIds.js'

export const SITE = 'https://muslims.cc'

// 5 əsas dil — bütün məzmun bu dillərdədir (interfeys, hədis, dərs, lüğət…)
export const LANGS = ['az', 'en', 'ru', 'ar', 'tr']
export const DEFAULT_LANG = 'az'

// Əlavə dillər (src/seo/langs.js) — yalnız EXTRA_PAGES səhifələrində (Quran)
export { EXTRA_LANGS, EXTRA_CODES, EXTRA_PAGES, isExtraLang }
export const ALL_LANGS = [...LANGS, ...EXTRA_CODES]

// hreflang üçün tam locale kodları
export const LOCALES = {
  az: 'az_AZ', en: 'en_US', ru: 'ru_RU', ar: 'ar_SA', tr: 'tr_TR',
  ...Object.fromEntries(EXTRA_CODES.map(c => [c, EXTRA_LANGS[c].locale])),
}

// İnterfeysi tam tərcümə olunmuş əlavə dillər (ui: true — src/i18n/<dil>.json
// lüğəti var): bu dillərdə BÜTÜN səhifələr açılır; qalanlarında yalnız EXTRA_PAGES
export const UI_LANGS = EXTRA_CODES.filter(c => EXTRA_LANGS[c].ui)

/** Səhifə (key) bu dildə mövcuddurmu? Əsas və ui dillərdə — hamısı; digər əlavə dildə — EXTRA_PAGES. */
export const hasPageInLang = (key, lang) => LANGS.includes(lang) || UI_LANGS.includes(lang)
  || (isExtraLang(lang) && EXTRA_PAGES.includes(key))

/** Səhifənin mövcud olduğu dillər (hreflang, sitemap, prerender üçün). */
export const langsFor = (key) => (EXTRA_PAGES.includes(key) ? ALL_LANGS : [...LANGS, ...UI_LANGS])

/**
 * Detal məzmunu YALNIZ 5 əsas dildə olan bölmələr: dərs, lüğət, səhabə, alim, Allahın adları
 * (dini mətn AI ilə tərcümə olunmur — əlavə dildə məzmun ingiliscədir). Əlavə dildəki belə
 * detal səhifəsi açıqdır (menyu öz dilində), amma Google üçün ingilis səhifəsinin surətidir:
 * canonical → /en/…, hreflang və sitemap-da yalnız 5 əsas dil. (2026-11-11 auditi: ~24 000
 * səhifə 44 dildə eyni ingiliscə başlıq/təsvirlə özünü kanonik göstərirdi — dublikat məzmun.)
 */
// prayer (v6.6): şəhər səhifəsinin başlıq/mətni 5 dildədir — əlavə dildə ingilis səhifəsinin surəti
export const CORE_CONTENT_DETAILS = ['glossary', 'names', 'sahaba', 'scholars', 'learn', 'prayer', 'hadith']
const isCoreDetail = (key, param) => param != null && param !== '' && CORE_CONTENT_DETAILS.includes(key)
/**
 * Yalnız bəzi dillərdə olan detal (DETAILS[key].langs): Hisnul-Müslim zikrinin səhifəsi YALNIZ ərəbcədir
 * (sahibin qərarı, 2026-11-24: az/en/ru/tr tərcümələri AI köməyi ilə — indekslənən ayrıca səhifə olmur).
 * Başqa dildə belə detal yaradılmır (prerender, sitemap); ünvanı açılsa — bölmənin siyahısına (parsePath → fallback).
 */
const onlyLangs = (key, param) => (param != null && param !== '' ? DETAILS[key]?.langs || null : null)
/** Detal bu dildə mövcuddurmu? (langs məhdudiyyəti olmayan növdə — həmişə) */
export const detailInLang = (key, lang) => !DETAILS[key]?.langs || DETAILS[key].langs.includes(lang)
/** Detal səhifələrinin yazıldığı dillər (prerender, dist yoxlamaları). */
export const detailLangs = (key) => DETAILS[key]?.langs || (DETAILS[key]?.coreOnly ? LANGS : langsFor(key))
/**
 * Hədis səhifəsinin İNDEKSLƏNƏN dilləri (sahibin qərarı, 2026-12-11): ərəbcə həmişə; az/en/ru/tr yalnız lisenziyalı
 * (HadeethEnc.com) tərcümə varsa (src/seo/hadithIds.js → HADITH_TL). Tərcüməsiz dil versiyası açıqdır (ərəbcə +
 * "lisenziyalı tərcümə yoxdur"), amma noindex, sitemap-a və hreflang-a düşmür. Naməlum id → null.
 */
const HADITH_BITS = { az: 1, en: 2, ru: 4, tr: 8 } // lang-ok: bit maskası, mətn deyil (ərəbcə həmişə indekslənir)
let hadithTl = null
export function hadithIndexLangs(id) {
  hadithTl ||= new Map(HADITH_IDS.map((x, i) => [x, HADITH_TL[i] || 0]))
  const b = hadithTl.get(String(id))
  return b == null ? null : LANGS.filter(l => l === 'ar' || (b & HADITH_BITS[l]))
}
const hadithLangs = (key, param) => (key === 'hadith' && param != null && param !== '' ? hadithIndexLangs(param) : null)
/** hreflang / sitemap dilləri — səhifə (və detal parametri) üçün */
export const seoLangsFor = (key, param) => onlyLangs(key, param) || hadithLangs(key, param) || (isCoreDetail(key, param) ? LANGS : langsFor(key))
/**
 * Detalın bu dil versiyası indekslənmirmi? (hədis — tərcüməsiz dil; robots noindex, hreflang yoxdur)
 * Əlavə dildə hədis HƏMİŞƏ noindex: canonical onsuz da /en-dir, səhifədə isə həmin dilin AI tərcüməsi ola bilər
 * (II mərhələ, public/data/hadith-mt) — AI tərcüməli versiya indekslənmir (sahibin qərarı, 2026-12-14).
 */
export const detailNoindex = (key, lang, param) => {
  const h = hadithLangs(key, param)
  return !!h && (LANGS.includes(lang) ? !h.includes(lang) : true)
}
/** canonical-ın dili: əlavə dildə əsas-məzmunlu detal → ingiliscə səhifə; tək dilli detal → həmin dil */
export const canonicalLang = (key, lang, param) => {
  const only = onlyLangs(key, param)
  if (only) return only.includes(lang) ? lang : only[0]
  return isCoreDetail(key, param) && !LANGS.includes(lang) ? 'en' : lang
}
/** hreflang x-default-un dili: susmaya görə az; tək dilli detalda — onun dili (az ünvanı yoxdur). */
export const xDefaultLang = (key, param) => onlyLangs(key, param)?.[0] || (hadithLangs(key, param)?.includes(DEFAULT_LANG) === false ? 'ar' : DEFAULT_LANG)

/** Məzmun cədvəllərində ehtiyat dil: əlavə dildə ingiliscə, əsas dildə azərbaycanca. */
export const contentFallback = (lang) => (isExtraLang(lang) ? 'en' : DEFAULT_LANG)

/** İnterfeys mətnlərinin dili: əsas dil olduğu kimi, əlavə dil → ingiliscə. */
export const uiLang = (lang) => (LANGS.includes(lang) ? lang : EXTRA_UI_LANG)

/** Mətn istiqaməti (rtl: ərəb, urdu, fars, puştu). */
export const dirOf = (lang) => (lang === 'ar' || EXTRA_LANGS[lang]?.dir === 'rtl' ? 'rtl' : 'ltr')

// ── İdarə panelinin ünvanı — docs/ADMIN-SECURITY.md → "Panelin ünvanı" ──
// Panel YALNIZ saytın hesabı ilə açılır (server/adminSso.js: panel rolu + TOTP 2FA) və hesab bölməsinin
// altındadır: /account/panel (dil prefiksli də). Köhnə /admin, /adminlogin və "#admin" qısayolu YOXDUR —
// heç bir PAGES yolu onlara uyğun gəlmir, ona görə həmişə 404 (sahibin qərarı, 2026-11-24).
// Ayrıca admin giriş səhifəsi marşrutda yoxdur; break-glass (ADMIN_LEGACY_LOGIN=1) forması panelin içindədir.
// İstəyə bağlı: build zamanı VITE_ADMIN_PATH (CI: GitHub sirri ADMIN_PATH) paneli başqa bir seqmentə
// köçürür (/<gizli>); onda /account/panel adi hesab səhifəsidir. Repoda həqiqi dəyər YOXDUR.
// Brauzerdə Vite __ADMIN_PATH__ sabitini (vite.config.js → define) əvəz edir — import.meta YOX, çünki
// Playwright bu faylı CommonJS kimi yükləyir (2026-11-24 CI: bütün e2e yıxıldı); prerender-də (Node) scripts/admin-path-env.mjs
// eyni .env fayllarından process.env-ə yazır. Sitemap, llms.txt, robots.txt-ə düşmür (noindex).
export const DEFAULT_ADMIN_PATH = '/account/panel'
export const ADMIN_PATH_RE = /^\/[a-z0-9-]{8,40}$/
/** Dəyər → panel ünvanı: formatı düzgün deyilsə (və ya boşdursa) '/account/panel'. */
export const resolveAdminPath = (v) => {
  const s = typeof v === 'string' ? v.trim() : ''
  return ADMIN_PATH_RE.test(s) ? s : DEFAULT_ADMIN_PATH
}
/** Panel ünvanı → PAGES yolu (dil prefiksindən sonrakı hissə). */
export const adminRoutePath = (adminPath) => adminPath.slice(1)
/* global __ADMIN_PATH__ */
const BUILD_ADMIN_PATH = typeof __ADMIN_PATH__ === 'string' ? __ADMIN_PATH__ : ''
export const ADMIN_PATH = resolveAdminPath(BUILD_ADMIN_PATH || globalThis.process?.env?.VITE_ADMIN_PATH)
/** Gizli ünvan qoşulubmu (panel /account/panel-də deyil) */
export const ADMIN_HIDDEN = ADMIN_PATH !== DEFAULT_ADMIN_PATH
const ADMIN_ROUTE_PATH = adminRoutePath(ADMIN_PATH)

// ── Səhifələr ────────────────────────────────────────
// key      — App.jsx-dəki daxili ad (setPage(key) API-si dəyişmir)
// path     — dil prefiksindən sonrakı URL hissəsi ('' = ana səhifə)
// priority / changefreq — sitemap üçün
// noindex  — sitemap-dan və indeksləmədən kənar (admin səhifələri)
export const PAGES = [
  { key: 'home',         path: '',             priority: 1.0,  changefreq: 'daily'   },
  // Camaat/cümə, elanlar, xeyriyyə — ümumi platforma bölmələri.
  // Məscid dövründəki /mosque səhifəsi silindi: server (nginx, .htaccess)
  // /mosque və /<dil>/mosque ünvanlarını eyni dildə /about-a 301 ilə
  // yönləndirir ki, Google köhnə URL-i düzgün köçürsün.
  { key: 'jamaat',        path: 'jamaat',        priority: 0.95, changefreq: 'daily'   },
  { key: 'mosquetv',     path: 'mosque-tv',    priority: 0.60, changefreq: 'monthly' },
  { key: 'widget',       path: 'widget',       priority: 0.60, changefreq: 'monthly' },
  { key: 'announcements', path: 'announcements', priority: 0.90, changefreq: 'daily'   },
  { key: 'donate',        path: 'donate',        priority: 0.70, changefreq: 'monthly' },
  { key: 'quran',        path: 'quran',        priority: 0.95, changefreq: 'weekly'  },
  { key: 'mushaf',       path: 'mushaf',       priority: 0.85, changefreq: 'monthly' },
  // Ümmətin Canlı Xətmi (server/globalKhatm.js) — izləmə hamıya açıqdır, səhifə götürmək girişlidir
  { key: 'khatm',        path: 'khatm',        priority: 0.80, changefreq: 'daily'   },
  { key: 'quranroots',   path: 'quran-roots',  priority: 0.80, changefreq: 'monthly' },
  { key: 'quranwords',   path: 'quran-words',  priority: 0.75, changefreq: 'monthly' },
  // C dəstəsi: Quranda məna ilə axtarış (server/quranMeaning.js — AI yalnız ayə istinadlarını seçir;
  // mətn saytın Quran mənbəyindəndir). Səhifə alət qabığı kimi indekslənir (nəticələr klientdə).
  { key: 'quranmeaning', path: 'quran-meaning', priority: 0.75, changefreq: 'monthly' },
  // Nazil olma sırası — 114 surə mushaf ⇄ nazil olma sırası (data/surahRevelation.js; statik blok seo-body.mjs-də)
  { key: 'revelationorder', path: 'quran-revelation-order', priority: 0.75, changefreq: 'monthly' },
  // Quran necə toplandı — Hiradan bugünkü mushafa 6 mərhələ (data/quranCompilation.js; statik blok seo-body.mjs-də)
  { key: 'quranhistory', path: 'quran-history', priority: 0.75, changefreq: 'monthly' },
  // Quranda peyğəmbərlər — 25 adın keçmə sayı və ayələri (data/quranProphets.js, generator; statik blok seo-body.mjs-də)
  { key: 'quranprophets', path: 'quran-prophets', priority: 0.75, changefreq: 'monthly' },
  // Quranda adı keçən yerlər — xəritə və ayələr (data/quranPlaces.js; statik blok seo-body.mjs-də)
  { key: 'quranplaces',  path: 'quran-places',  priority: 0.75, changefreq: 'monthly' },
  // Quranla diqqət seansı (Pomodoro + ayə fasiləsi) — alət səhifəsi, şəxsi say yalnız klientdə
  { key: 'focus',        path: 'focus',        priority: 0.65, changefreq: 'monthly' },
  { key: 'prayer',       path: 'prayer',       priority: 0.95, changefreq: 'daily'   },
  { key: 'ramadan',      path: 'ramadan',      priority: 0.8,  changefreq: 'daily'   },
  // Ramazana hazırlıq yolu və son 10 gecə — bir səhifə, iki görünüş (irəliləyiş yalnız klientdə)
  { key: 'ramadanprep',  path: 'road-to-ramadan', priority: 0.75, changefreq: 'weekly' },
  { key: 'lastten',      path: 'last-ten-nights', priority: 0.75, changefreq: 'weekly' },
  { key: 'hadith',       path: 'hadith',       priority: 0.90, changefreq: 'weekly'  },
  { key: 'nawawi40',     path: 'nawawi40',     priority: 0.85, changefreq: 'monthly' },
  { key: 'hadithbooks',  path: 'hadith-library', priority: 0.85, changefreq: 'monthly' },
  { key: 'hadeethenc',   path: 'hadith-encyclopedia', priority: 0.85, changefreq: 'weekly' },
  // Hədislərin mənbələri — tərcümə (HadeethEnc.com, versiyalar), AI tərcüməsi, ərəbcə mətn, dərəcə qaydası (statik blok seo-body.mjs-də)
  { key: 'hadithsources', path: 'hadith-sources', priority: 0.50, changefreq: 'monthly' },
  { key: 'fatwa',        path: 'fatwa',        priority: 0.80, changefreq: 'monthly' },
  { key: 'duas',         path: 'duas',         priority: 0.90, changefreq: 'weekly'  },
  { key: 'hisn',         path: 'hisnul-muslim', priority: 0.90, changefreq: 'monthly' },
  // Rabbanā duaları — Quranda «رَبَّنَا» ilə başlayan dualar (data/rabbanaSpans.gen.js; statik blok seo-body.mjs-də)
  { key: 'rabbana',      path: 'rabbana-duas', priority: 0.80, changefreq: 'monthly' },
  { key: 'dhikr',        path: 'dhikr',        priority: 0.85, changefreq: 'monthly' },
  { key: 'names',        path: 'names',        priority: 0.85, changefreq: 'monthly' },
  { key: 'zakat',        path: 'zakat',        priority: 0.85, changefreq: 'monthly' },
  { key: 'inheritance',  path: 'inheritance',  priority: 0.85, changefreq: 'monthly' },
  { key: 'qibla',        path: 'qibla',        priority: 0.85, changefreq: 'monthly' },
  // "Yolda" rejimi — maşın/səfər ekranı (Quran qiraəti, zikr, növbəti namaz, qiblə); alət səhifəsi
  { key: 'onroad',       path: 'on-the-road',  priority: 0.65, changefreq: 'monthly' },
  // R3: müsəlman səyyahın dəsti — təyinatın qibləsi, namaz vaxtları, saat fərqi, keçidlər (şəxsi səfərlər yalnız klientdə)
  { key: 'travelkit',    path: 'traveller-kit', priority: 0.65, changefreq: 'monthly' },
  // P1: sadə rejim (yaşlılar üçün iri ekran) və şəri ölçü vahidləri çeviricisi — alət səhifələri
  { key: 'simple',       path: 'simple',       priority: 0.6,  changefreq: 'monthly' },
  { key: 'units',        path: 'sharia-units', priority: 0.65, changefreq: 'monthly' },
  // R1: yatmazdan əvvəl sünnə və səhər oyanışı — addım-addım ardıcıllıqlar (mətn Hisnul-Müslim/hədislərdən; irəliləyiş klientdə)
  { key: 'bedtime',      path: 'bedtime-sunnah', priority: 0.7, changefreq: 'monthly' },
  { key: 'waking',       path: 'morning-routine', priority: 0.7, changefreq: 'monthly' },
  { key: 'calendar',     path: 'calendar',     priority: 0.85, changefreq: 'daily'   },
  { key: 'hijri',        path: 'hijri-converter', priority: 0.80, changefreq: 'daily' },
  { key: 'prayerguide',  path: 'prayerguide',  priority: 0.85, changefreq: 'monthly' },
  { key: 'hajjguide',    path: 'hajjguide',    priority: 0.85, changefreq: 'monthly' },
  { key: 'hifz',         path: 'hifz',         priority: 0.80, changefreq: 'monthly' },
  { key: 'arabic',       path: 'learn-arabic', priority: 0.80, changefreq: 'monthly' },
  // Ərəbcə söz-saat — vaxtı deyən ərəb sözləri işıqlanır, növbəti namaza geri sayım (components/wordclock)
  { key: 'arabicclock',  path: 'arabic-clock', priority: 0.65, changefreq: 'monthly' },
  // C dəstəsi: yeni müsəlmanın yolu — saytın mövcud alətlərini sıralayan bələdçi (irəliləyiş yalnız klientdə)
  { key: 'newmuslim',    path: 'new-muslim',   priority: 0.80, changefreq: 'monthly' },
  // P2: həyat bələdçiləri — məzmun saytın dərslərindən (aqiqah, janazah, wasiyyah, nikah), qeydlər yalnız klientdə
  { key: 'newborn',      path: 'newborn-sunnah', priority: 0.75, changefreq: 'monthly' },
  { key: 'bereavement',  path: 'when-a-loved-one-dies', priority: 0.75, changefreq: 'monthly' },
  { key: 'nikahprep',    path: 'nikah-preparation', priority: 0.75, changefreq: 'monthly' },
  // R2: xəstəni ziyarət bələdçisi (dərs + Hisn, mənbələri ilə; xatırlatmalar yalnız klientdə)
  { key: 'sickvisit',    path: 'visiting-the-sick', priority: 0.75, changefreq: 'monthly' },
  // D dəstəsi: yeniliklər — son əlavə olunan funksiyaların tarixli siyahısı (src/data/whatsNew.js)
  { key: 'whatsnew',     path: 'whats-new',    priority: 0.60, changefreq: 'weekly' },
  { key: 'namecalligraphy', path: 'name-in-arabic', priority: 0.70, changefreq: 'monthly' },
  // Adının həndəsi möhürü — addan deterministik xatəm + «Sonsuz naxış»; ad heç yerə getmir (components/seal; statik blok seo-body.mjs-də)
  { key: 'seal',         path: 'seal',         priority: 0.65, changefreq: 'monthly' },
  { key: 'babynames',    path: 'muslim-baby-names', priority: 0.75, changefreq: 'monthly' },
  { key: 'quiz',         path: 'quiz',         priority: 0.80, changefreq: 'monthly' },
  { key: 'qurangame',    path: 'qurangame',    priority: 0.75, changefreq: 'monthly' },
  { key: 'glossary',     path: 'glossary',     priority: 0.75, changefreq: 'monthly' },
  { key: 'history',      path: 'history',      priority: 0.85, changefreq: 'monthly' },
  // İslam memarlığı — memarlıq/irs səhifələri xəritədə və zaman xəttində (data/architecture.js; statik blok seo-body.mjs-də)
  { key: 'architecture', path: 'architecture', priority: 0.75, changefreq: 'monthly' },
  // Müvəqqitin aləti: sinus rübü — bugünkü əsr alətin həndəsəsi ilə (components/sinequadrant; statik blok seo-body.mjs-də)
  { key: 'sinequadrant', path: 'sine-quadrant', priority: 0.70, changefreq: 'monthly' },
  // Günbəzin akustikası — saytın azanı üç məkanda, sintetik əks-səda (components/domeacoustics; statik blok seo-body.mjs-də)
  { key: 'domeacoustics', path: 'dome-acoustics', priority: 0.70, changefreq: 'monthly' },
  // Azanın səsi şəhərdə — səsgücləndiricidən əvvəl azanın şəhərə yayılması (components/adhanreach)
  { key: 'adhanreach',   path: 'adhan-reach',  priority: 0.70, changefreq: 'monthly' },
  // Azan qulaqlıqda — sxematik məscid planında gəzən dinləyici, WebAudio HRTF (components/spatialadhan)
  { key: 'spatialadhan', path: 'spatial-adhan', priority: 0.70, changefreq: 'monthly' },
  // Qum saatı — növbəti namaza qədər qum axır, usePrayerTimes (components/hourglass)
  { key: 'hourglass', path: 'hourglass', priority: 0.70, changefreq: 'monthly' },
  // Qumda yazı — barmaqla yazı, külək silir; heç nə saxlanmır (components/sandwriting)
  { key: 'sandwriting', path: 'sand-writing', priority: 0.60, changefreq: 'monthly' },
  // Dənizin dərinliyi — NOAA işıq zonaları, dibdə Nur 24:40 (generator); ayənin izahı deyil (components/seadepth)
  { key: 'seadepth', path: 'sea-depth', priority: 0.70, changefreq: 'monthly' },
  // Müqərnəs qurucusu — plan → aşağıdan görünən pilləli tağ (components/muqarnas)
  { key: 'muqarnas',     path: 'muqarnas',     priority: 0.70, changefreq: 'monthly' },
  // Səbil — Osmanlı su çeşməsi: kəsik, vəqf axını, sxematik İstanbul xəritəsi (components/sebil)
  { key: 'sebil',        path: 'sebil',        priority: 0.70, changefreq: 'monthly' },
  // Əlyazma Quran necə hazırlanırdı — perqament, mürəkkəb, qələm, təzhib, cild (components/manuscript)
  { key: 'manuscript',   path: 'manuscript',   priority: 0.70, changefreq: 'monthly' },
  // Kəbənin qapısı və açarı — qızıl qapı, tarixi, Bəni Şeybə (components/kaabadoor)
  { key: 'kaabadoor',    path: 'kaaba-door',   priority: 0.70, changefreq: 'monthly' },
  // Zəmzəm quyusu — kəsik (SGS layları), nasos → Kudai → iki məscid, tarix (components/zamzam)
  { key: 'zamzam', path: 'zamzam', priority: 0.70, changefreq: 'monthly' },
  // Məmlük məscid lampası — qəndil: emalatxana, «yandır», Nur ayəsi (generator), muzey lampaları (components/mosquelamp)
  { key: 'mosquelamp', path: 'mosque-lamp', priority: 0.70, changefreq: 'monthly' },
  // Çahar bağ — İslam bağçası: plan, su axını, kəhriz, tarix (components/charbagh)
  { key: 'charbagh', path: 'charbagh', priority: 0.70, changefreq: 'monthly' },
  // Karvansara — Konya–Aksaray Selcuqlu yolu, plan, vəqf (components/caravanserai)
  { key: 'caravanserai', path: 'caravanserai', priority: 0.70, changefreq: 'monthly' },
  // Hamam — kəsik: külhan, döşəmə altı, otaqların isinməsi; tanınmış hamamlar (components/hammam)
  { key: 'hammam', path: 'hammam', priority: 0.70, changefreq: 'monthly' },
  // Badgir — küləyi tutan qüllə: kəsik (külək, gecə/gündüz, kəhriz), növlər, su anbarı, Yəzd (components/badgir)
  { key: 'badgir', path: 'badgir', priority: 0.70, changefreq: 'monthly' },
  // Su saatı — əl-Cəzərinin qala saatı: çən, üzgəc, klapan, on iki qapı (components/waterclock)
  { key: 'waterclock', path: 'water-clock', priority: 0.70, changefreq: 'monthly' },
  // Nəştifan yel dəyirmanları — külək, plan və iki mərtəbəli kəsik (components/nashtifan)
  { key: 'nashtifan', path: 'nashtifan', priority: 0.70, changefreq: 'monthly' },
  // Mostar körpüsü — tağı qəlib üstündə daş-daş qurmaq, tağın statikası (components/mostar)
  { key: 'mostarbridge', path: 'mostar-bridge', priority: 0.70, changefreq: 'monthly' },
  // Hicaz dəmir yolu — Dəməşq → Mədinə xəritəsi, qatar, karvan və qatar müqayisəsi (components/hejaz)
  { key: 'hejazrailway', path: 'hejaz-railway', priority: 0.70, changefreq: 'monthly' },
  // Uluğbəy rəsədxanası — meridian qövsü: tarix ↔ günorta hündürlüyü (components/ulughbeg)
  { key: 'ulughbeg', path: 'ulugh-beg-observatory', priority: 0.70, changefreq: 'monthly' },
  // İpək yolu — şəhər/məscid/karvansara xəritəsi, yollar (components/silkroad)
  { key: 'silkroad', path: 'silk-road', priority: 0.70, changefreq: 'monthly' },
  // Məkkə: o zaman və indi — 1889-cu il fotosu ilə müqayisə sürgüsü (components/makkahthennow)
  { key: 'makkahthennow', path: 'makkah-then-now', priority: 0.70, changefreq: 'monthly' },
  // Məscidül-Haram sənin şəhərinin üstündə — OSM konturu (data/haramOutline.json) OSM kafelləri üstündə (components/haramscale)
  { key: 'haramscale', path: 'haram-scale', priority: 0.65, changefreq: 'monthly' },
  // Timbuktu və Cenne — torpaqdan məscidlər: divar qatları, il dövrü (components/earthenmosques)
  { key: 'earthenmosques', path: 'earthen-mosques', priority: 0.70, changefreq: 'monthly' },
  // Usturlab — lövhə (4 enlik), örümçək, alidada; ulduzla vaxt, zöhr/əsr tarixi (components/astrolabe)
  { key: 'astrolabe', path: 'astrolabe', priority: 0.70, changefreq: 'monthly' },
  // Kvadrat kufi (bənnai) qurucusu — şəbəkə, nümunələr, 4 qat simmetriya, SVG/PNG (components/squarekufic)
  { key: 'squarekufic', path: 'square-kufic', priority: 0.70, changefreq: 'monthly' },
  // Mehrab və qiblə — mehrabı qurun, qiblə tarixdə necə tapılırdı (components/mihrab)
  { key: 'mihrab', path: 'mihrab', priority: 0.70, changefreq: 'monthly' },
  // Minbər — pillə-pillə, kündəkari, tanınmış minbərlər (components/minbar)
  { key: 'minbar', path: 'minbar', priority: 0.70, changefreq: 'monthly' },
  // Bimaristan — İslam xəstəxanaları: Nur əd-Din (Dəməşq) və Qalavun (Qahirə) planları, vəqf axını (components/bimaristan)
  { key: 'bimaristan', path: 'bimaristan', priority: 0.70, changefreq: 'monthly' },
  // Beytül-Hikmə və tərcümə hərəkatı — kitabların yolu xəritəsi, mübahisəli tarix (components/baytalhikma)
  { key: 'baytalhikma', path: 'bayt-al-hikma', priority: 0.70, changefreq: 'monthly' },
  // Dörd 3D səhifə (components/space3d): kainatdan Kəbəyə yaxınlaşma, Kordova sütunları, dairəvi Bağdad, günbəzin altı
  { key: 'universetokaaba', path: 'universe-to-kaaba', priority: 0.70, changefreq: 'monthly' },
  { key: 'cordoba', path: 'cordoba-mosque', priority: 0.70, changefreq: 'monthly' },
  { key: 'roundcity', path: 'round-city-baghdad', priority: 0.70, changefreq: 'monthly' },
  { key: 'underdome', path: 'under-the-dome', priority: 0.70, changefreq: 'monthly' },
  // Qübbətüs-Səxra — Creswell-in konstruksiyası ilə səkkizbucaqlı plan, kəsik, qısa tarix (components/domerock)
  { key: 'domeoftherock', path: 'dome-of-the-rock', priority: 0.70, changefreq: 'monthly' },
  // Məscidi-Nəbəvinin genişlənməsi — zaman sürgüsü ilə böyüyən sxematik plan, sahələr mənbə ilə (components/nabawiexp)
  { key: 'nabawiexpansion', path: 'nabawi-expansions', priority: 0.70, changefreq: 'monthly' },
  // Siyər — Peyğəmbərin ﷺ həyatı: Hicaz xəritəsi + zaman xətti (src/data/seerah.js, statik blok seo-body.mjs-də)
  { key: 'seerah',       path: 'seerah',       priority: 0.8,  changefreq: 'monthly' },
  // Hilyə-i Şərif — Osmanlı hilyə lövhəsi hissə-hissə (TDV «Hilye»; data/kiswaHilye.js; statik blok seo-body.mjs-də)
  { key: 'hilye',        path: 'hilye',        priority: 0.70, changefreq: 'monthly' },
  { key: 'sahaba',       path: 'sahaba',       priority: 0.85, changefreq: 'monthly' },
  { key: 'scholars',     path: 'scholars',     priority: 0.85, changefreq: 'monthly' },
  { key: 'group',        path: 'group',        priority: 0.60, changefreq: 'monthly' },
  { key: 'learn',        path: 'learn',        priority: 0.85, changefreq: 'weekly'  },
  // Tövhid — üç növ, «Lə iləhə illəllah»ın mənası, nəfy və isbat, şərtlər (components/tawheed)
  { key: 'tawheed', path: 'tawheed', priority: 0.80, changefreq: 'monthly' },
  // İslam, İman, İhsan — dinin üç mərtəbəsi, rüknlər, ihsanın dərəcələri, İslam və iman (components/deen)
  { key: 'deenlevels', path: 'islam-iman-ihsan', priority: 0.80, changefreq: 'monthly' },
  { key: 'holyplaces',   path: 'holyplaces',   priority: 0.75, changefreq: 'monthly' },
  // Kisva yaxından — Kəbənin örtüyünün adlı hissələri, mənbəli faktlar, tarixi muzey nümunələri (data/kiswaHilye.js; statik blok seo-body.mjs-də)
  { key: 'kiswa',        path: 'kiswa',        priority: 0.70, changefreq: 'monthly' },
  { key: 'mosques',      path: 'mosques',      priority: 0.80, changefreq: 'weekly'  },
  { key: 'tracker',      path: 'prayer-tracker', priority: 0.80, changefreq: 'daily' },
  { key: 'qada',         path: 'qada',         priority: 0.75, changefreq: 'weekly' },
  { key: 'dailytracker', path: 'dailytracker', priority: 0.80, changefreq: 'daily'   },
  { key: 'charity',      path: 'charity',      priority: 0.75, changefreq: 'weekly'  },
  { key: 'halalcheck',   path: 'halal-check',  priority: 0.70, changefreq: 'monthly' },
  { key: 'duajournal',   path: 'duajournal',   priority: 0.75, changefreq: 'weekly'  },
  { key: 'muhasabah',    path: 'muhasabah',    priority: 0.70, changefreq: 'monthly' },
  { key: 'quotes',       path: 'quotes',       priority: 0.70, changefreq: 'weekly'  },
  { key: 'analytics',    path: 'analytics',    priority: 0.65, changefreq: 'weekly'  },
  { key: 'videos',       path: 'videos',       priority: 0.85, changefreq: 'weekly'  },
  { key: 'books',        path: 'books',        priority: 0.85, changefreq: 'weekly'  },
  { key: 'aichat',       path: 'aichat',       priority: 0.75, changefreq: 'monthly' },
  { key: 'kids',         path: 'kids',         priority: 0.70, changefreq: 'monthly' },
  { key: 'about',        path: 'about',        priority: 0.50, changefreq: 'monthly' },
  { key: 'privacy',      path: 'privacy',      priority: 0.30, changefreq: 'yearly'  },
  { key: 'terms',        path: 'terms',        priority: 0.30, changefreq: 'yearly'  },
  { key: 'licenses',     path: 'licenses',     priority: 0.30, changefreq: 'yearly'  },

  // İdarə paneli — indekslənmir, sitemap-a düşmür. Ünvan yuxarıda (ADMIN_PATH): susmaya görə /account/panel.
  // /admin və /adminlogin heç bir səhifəyə uyğun gəlmir → 404.
  { key: 'admin',        path: ADMIN_ROUTE_PATH,     noindex: true },

  // İstifadəçi hesabı (server/users.js, docs/USER-ACCOUNTS.md) — indekslənmir, sitemap-a düşmür.
  // account/verify və account/reset — e-poçt keçidləri (#token=… fraqmentdə); iki seqmentli yol
  // parseCore-da ayrıca tanınır.
  { key: 'login',         path: 'login',          noindex: true },
  { key: 'signup',        path: 'signup',         noindex: true },
  { key: 'account',       path: 'account',        noindex: true },
  { key: 'accountverify', path: 'account/verify', noindex: true },
  { key: 'accountreset',  path: 'account/reset',  noindex: true },
  // D mərhələsi — şəxsi keçidlərlə açılan səhifələr (sirr URL fraqmentindədir: #j=…, #t=…);
  // indekslənmir, sitemap-a düşmür. "Birlikdə Quran oxu" otağı və "Məni yoxla" hifz keçidi.
  { key: 'readtogether',  path: 'read-together',  noindex: true },
  // Canlı kviz otağı (kod fraqmentdə: #c=)
  { key: 'livequiz',      path: 'live-quiz',      noindex: true },
  { key: 'hifztest',      path: 'hifz-test',      noindex: true },
  // I mərhələsi — qrup çağırışı / müəllim sinfi (#c=, #k=; dəvət #cj=, #kj= fraqmentdə)
  { key: 'together',      path: 'together',       noindex: true },
  // K mərhələsi — istifadəçi məzmunu (noindex, sitemap-a düşmür): dua divarı və könüllü açıq profil
  // (/u/<ləqəb> — klientdə render olunur; ləqəbsiz /u — 404 kimi). docs/USER-ACCOUNTS.md → "K mərhələsi"
  { key: 'duawall',       path: 'dua-wall',       noindex: true },
  { key: 'publicprofile', path: 'u',              noindex: true },
  // C dəstəsi — şəxsi gündəlik (yalnız cihazda + E2E sinxronizasiya): indekslənmir
  { key: 'jariyah',       path: 'sadaqah-jariyah', noindex: true },
  // P3 — gizli dua dostu (girişli), Həcc ailə izləyicisi (gizli keçid #h=… fraqmentdə), şəxsi qəbir xəritəsi (yalnız cihazda)
  { key: 'duafriend',     path: 'secret-dua-friend', noindex: true },
  // Sübh yoldaşı (server/fajrBuddy.js) — girişli, gizli dəvət keçidi #t=… fraqmentdə
  { key: 'fajrbuddy',     path: 'fajr-buddy',      noindex: true },
  { key: 'hajjtracker',   path: 'hajj-tracker',    noindex: true },
  { key: 'gravevisit',    path: 'grave-visits',    noindex: true },
  // R2: həftəlik ailə halqası — dəst ISO həftəsinə görə klientdə yığılır (prerender-də yalnız giriş): indekslənmir
  { key: 'halaqa',        path: 'family-halaqa',   noindex: true },
  // P1 — şəxsi dəftərlər (yalnız cihazda + E2E sinxronizasiya): borc dəftəri, heyz/nifas təqvimi (neytral ünvan)
  { key: 'debts',         path: 'debt-ledger',     noindex: true },
  { key: 'haid',          path: 'private-calendar', noindex: true },
  // R3: 'Mənim ilim' çap kitabı — yalnız cihazdakı şəxsi qeydlərdən (prerender-də boş qabıq): indekslənmir
  { key: 'yearbook',      path: 'my-year-book',     noindex: true },
  // «Mənim irəliləyişim» — şəxsi xülasə (yerli qeydlər), indekslənmir
  { key: 'myprogress',    path: 'my-progress',      noindex: true },
  // İcma lövhələri — istifadəçi məzmunu (moderasiyalı; klientdə yüklənir): indekslənmir.
  // Cənazə elanının gizli keçidi #n=… fraqmentdədir (server/janaza.js)
  { key: 'prayerrooms',   path: 'prayer-rooms',     noindex: true },
  { key: 'janaza',        path: 'janaza',           noindex: true },
  { key: 'volunteers',    path: 'volunteers',       noindex: true },
  // Əmanət qutusu — girişli, uçdan-uca şifrəli; etibarlı şəxsin gizli keçidi #t=… fraqmentdə: indekslənmir
  { key: 'trustbox',      path: 'trust-box',        noindex: true },
  // PWA paylaşma hədəfi (site.webmanifest → share_target, GET ?title=&text=&url=): paylaşılan mətn üçün əməllər — indekslənmir
  { key: 'share',         path: 'share',            noindex: true },
  // Saytın ictimai vəziyyəti (/api/status — işləyir/işləmir + uptime monitorunun son 30 günü): canlı məlumat, indekslənmir
  { key: 'status',        path: 'status',           noindex: true },
]

// Gizli admin ünvanı mövcud səhifə ilə üst-üstə düşməsin — build (prerender) burada dayanır
if (ADMIN_HIDDEN && PAGES.some(p => p.key !== 'admin' && p.path.split('/')[0] === ADMIN_ROUTE_PATH)) {
  throw new Error('VITE_ADMIN_PATH mövcud səhifə ünvanı ilə üst-üstə düşür')
}

/** İndekslənməyən səhifə açarları (Seo.jsx → robots noindex). */
export const NOINDEX_KEYS = new Set(PAGES.filter(p => p.noindex).map(p => p.key))

export const INDEXABLE = PAGES.filter(p => !p.noindex)

// ── Detal səhifələri ─────────────────────────────────
// Siyahı səhifəsinin altında hər element üçün ayrıca, indekslənən URL:
//   /quran/<n>-<slug>    — 114 surə     (param: surənin nömrəsi, 1–114)
//   /names/<n>-<slug>    — 99 ad        (param: adın nömrəsi, 1–99)
//   /sahaba/<slug>       — səhabələr    (param: slug)
//   /scholars/<slug>     — alimlər (param: slug)
//   /learn/<slug>        — dərslər (param: slug; src/data/lessons/*.js)
//   /glossary/<id>       — lüğət terminləri (param: id; src/data/glossary.js)
//   /prayer/<şəhər>      — Azərbaycan şəhərinin namaz vaxtları (param: slug; src/data/prayerCities.js)
// Rəqəmli növlərdə NÖMRƏ həqiqət mənbəyidir: slug səhv yazılsa belə
// (/quran/2-bilmirem) səhifə surə 2-ni açır, canonical isə düzgün slug-u
// göstərir. Naməlum nömrə / slug → known:false (404).
// İSTİSNA — 99 ad (slugs): siyahı İbn Useyminin "əl-Qavaid əl-Musla"
// siyahısı ilə əvəz olunanda nömrələr dəyişdi. Köhnə ünvanlar (Google indeksi,
// kənar linklər) itməsin deyə burada tanınan SLUG nömrədən üstündür:
// /names/20-al-alim (köhnə nömrə) → əl-Əlim-in yeni nömrəsi (44), App.jsx
// kanonik ünvana replace edir. Köhnə siyahıdan çıxarılmış adın slug-ı
// (removed) → parsePath { removed: true }, App.jsx /names siyahısına keçirir.
// Hər dildə eyni slug (ASCII, kiçik hərf, defislə).
export const DETAILS = {
  quran:  { kind: 'number', count: 114, slug: (n) => SURAH_SLUGS[n - 1] },
  names:  { kind: 'number', count: 99,  slug: (n) => NAME_SLUGS[n - 1], slugs: NAME_SLUGS, removed: REMOVED_NAME_SLUGS },
  sahaba: { kind: 'slug',   slugs: SAHABA_SLUGS },
  scholars: { kind: 'slug', slugs: SCHOLAR_SLUGS },
  learn:  { kind: 'slug',   slugs: LESSON_SLUGS },
  glossary: { kind: 'slug', slugs: GLOSSARY_SLUGS },
  prayer: { kind: 'slug', slugs: PRAYER_CITY_SLUGS },
  // v6.8: hər hədis (/hadith/<id>) — yalnız 5 əsas dildə prerender (coreOnly: əlavə dillərin ingiliscə
  // nüsxələri yaradılmır — 1143 × 49 fayl image limitini aşardı); hreflang/sitemap da 5 dil
  hadith: { kind: 'slug', slugs: HADITH_IDS, coreOnly: true },
  // Hisnul-Müslim zikri (/ar/hisnul-muslim/<fəsil>-<bənd>, 2026-11-24) — YALNIZ ərəbcə: ərəb mətni, təkrar sayı,
  // təxric (public/data/hisn/ar.json). Yalnız hisnmuslim.com ilə tutuşdurulmuş bəndlər (scripts/build-hisn-verified.mjs).
  // Başqa dildə ünvan yaradılmır; açılsa /hisnul-muslim siyahısına keçir (onlyLangs yuxarıda)
  hisn: { kind: 'slug', slugs: HISN_DUA_IDS, langs: ['ar'] },
  // Qrup otağı (/group/<id>) — istifadəçinin yaratdığı otaq: indekslənmir,
  // prerender və sitemap-a düşmür (detailParams → [])
  group:  { kind: 'id', pattern: /^[a-z0-9]{10}$/, noindex: true },
  // K1: açıq profil (/u/<ləqəb>) — ləqəb server/publicProfile.js HANDLE_RE ilə eyni. Sitemap və prerender
  // yoxdur (noindex); selfSeo — <head>-i səhifə özü yazır (seo/profileSeo.js): sahibi icazə veribsə
  // "index", əks halda noindex. Server qabığı (prerender → [<dil>/]u/index.html) robots noindex daşımır.
  publicprofile: { kind: 'id', pattern: /^[a-z0-9_]{3,24}$/, noindex: true, selfSeo: true },
}

/** Detal parametri düzgündürmü (surə 1–114, ad 1–99, mövcud səhabə slug-u)? */
export function isDetailParam(key, param) {
  const d = DETAILS[key]
  if (!d || param == null || param === '') return false
  if (d.kind === 'number') return Number.isInteger(param) && param >= 1 && param <= d.count
  if (d.kind === 'id') return typeof param === 'string' && d.pattern.test(param)
  return d.slugs.includes(param)
}

/** Detalın URL seqmenti: (quran, 2) → '2-al-baqara'; düzgün deyilsə null. */
export function detailSegment(key, param) {
  if (!isDetailParam(key, param)) return null
  const d = DETAILS[key]
  return d.kind === 'number' ? `${param}-${d.slug(param)}` : param
}

/** URL seqmentindən parametr: '2-al-baqara' / '2' / '2-sehv' → 2; tanınmırsa null. */
export function parseDetailSegment(key, seg) {
  const d = DETAILS[key]
  if (!d || !seg) return null
  let s = seg
  try { s = decodeURIComponent(seg) } catch { /* pozuq % — olduğu kimi */ }
  if (d.kind === 'number') {
    const m = /^(\d{1,3})(?:-(.*))?$/.exec(s)
    if (!m) return null
    if (d.slugs && m[2]) {
      const slug = m[2].toLowerCase()
      // Tanınan slug nömrədən üstündür (köhnə nömrəli ünvan düzgün ada düşsün)
      const i = d.slugs.indexOf(slug)
      if (i >= 0) return i + 1
      // Siyahıdan çıxarılmış ad nömrəyə düşmür — o nömrə indi başqa addır
      if (d.removed && d.removed.includes(slug)) return null
    }
    const n = Number(m[1])
    return isDetailParam(key, n) ? n : null
  }
  const slug = s.toLowerCase()
  return isDetailParam(key, slug) ? slug : null
}

/**
 * Seqment köhnə siyahıdan çıxarılmış detala aiddirmi? ('23-al-khafid' → true).
 * Belə ünvan bölmənin siyahısına yönləndirilir (App.jsx, replace).
 */
export function isRemovedDetailSegment(key, seg) {
  const d = DETAILS[key]
  if (!d || !d.removed || !seg) return false
  let s = seg
  try { s = decodeURIComponent(seg) } catch { /* pozuq % — olduğu kimi */ }
  const m = /^\d{1,3}-(.+)$/.exec(s)
  return !!m && d.removed.includes(m[1].toLowerCase())
}

/**
 * Köhnə query ünvanından detal parametri: /quran?s=2 → 2, /sahaba?id=<slug|id> → slug.
 * Tanınmırsa null (səhifə siyahı kimi açılır).
 */
export function legacyDetailParam(key, params) {
  if (key === 'quran') {
    const s = Number(params.get('s'))
    return isDetailParam('quran', s) ? s : null
  }
  if (key === 'sahaba') {
    const v = String(params.get('id') || '').toLowerCase()
    if (!v) return null
    if (isDetailParam('sahaba', v)) return v
    const n = Number(v)
    return Number.isInteger(n) && SAHABA_SLUGS[n - 1] ? SAHABA_SLUGS[n - 1] : null
  }
  return null
}

/** Bütün detal parametrləri (prerender və sitemap üçün). */
export function detailParams(key) {
  const d = DETAILS[key]
  if (!d || d.kind === 'id') return []
  return d.kind === 'number' ? Array.from({ length: d.count }, (_, i) => i + 1) : [...d.slugs]
}

// ── URL yardımçıları ─────────────────────────────────

/**
 * Səhifə + dil (+ detal parametri) → tam yol. az = prefiksiz (kanonik kök).
 * param verilməyibsə və ya düzgün deyilsə — siyahı səhifəsinin yolu.
 * Əlavə dil (id, ur…) yalnız EXTRA_PAGES üçün prefiks alır; digər səhifə
 * ingiliscə yola düşür (/id + prayer → /en/prayer).
 */
export function exactPathFor(key, lang = DEFAULT_LANG, param) {
  // Əlavə dildə olmayan səhifə → ingiliscə variantı (məzmunsuz /id/prayer yaranmasın)
  if (!LANGS.includes(lang)) lang = hasPageInLang(key, lang) ? lang : (isExtraLang(lang) ? EXTRA_UI_LANG : DEFAULT_LANG)
  const page = PAGES.find(p => p.key === key)
  const slug = page ? page.path : ''
  const prefix = lang === DEFAULT_LANG ? '' : `/${lang}`
  if (!slug) return prefix || '/'
  // Tək dilli detal (Hisnul-Müslim zikri — yalnız ar) başqa dildə siyahı səhifəsinə düşür
  const seg = param == null || !detailInLang(key, lang) ? null : detailSegment(key, param)
  return seg ? `${prefix}/${slug}/${seg}` : `${prefix}/${slug}`
}

// ── Daxili keçidin dili ──
// Əlavə dildə (/fr/…) komponentlərin `lang`-ı 'en'-dir (useLang → uiLang), ona görə menyu, footer və mətndəki
// ~140 keçidin href-i /en/…-ə aparırdı: klik öz dilində qalırdı, amma axtarış robotu və "yeni vərəqdə aç"
// ingiliscəyə düşürdü (2026-12-26). İndi LangProvider saytın dilini bildirir, pathFor(…, 'en') həmin dilə keçir.
// Detal səhifələri (Quran-dan başqa) ingiliscə qalır — əlavə dildə onların canonical-ı /en-dir.
// Dilin DƏQİQ olması lazım olan yerlər (hreflang, canonical, dil seçimi) — exactPathFor.
let linkLang = ''
export const setLinkLang = (l) => { linkLang = isExtraLang(l) ? l : '' }
export function pathFor(key, lang = DEFAULT_LANG, param) {
  const own = linkLang && lang === EXTRA_UI_LANG && (param == null || key === 'quran') && hasPageInLang(key, linkLang)
  return exactPathFor(key, own ? linkLang : lang, param)
}

/** Səhifə + dil (+ param) → tam mütləq URL (canonical / sitemap üçün). */
export function urlFor(key, lang = DEFAULT_LANG, param) {
  return SITE + exactPathFor(key, lang, param)
}

/**
 * Brauzer yolunu ayrış: '/ru/quran' → { lang:'ru', key:'quran', known:true, param:null }
 * '/en/quran/36-yaseen' → { …, key:'quran', param:36 }
 * Tanınmayan yol üçün key 'home', known:false (App.jsx onu 404 göstərir).
 * Detal səhifəsi olmayan bölmələrdə əlavə seqment əvvəlki kimi nəzərə alınmır.
 */
export function parsePath(pathname) {
  const r = parseCore(pathname)
  // Əlavə dilin kökü (/id) və bu dildə olmayan səhifə (/id/prayer) —
  // App.jsx ingiliscə variantına (pathFor) replace edir
  if (r.known && isExtraLang(r.lang) && !hasPageInLang(r.key, r.lang)) r.fallback = true
  // Tək dilli detal başqa dildə (/hisnul-muslim/27-1) → həmin dildə siyahı (pathFor → /hisnul-muslim)
  else if (r.known && r.param != null && !detailInLang(r.key, r.lang)) r.fallback = true
  return r
}

function parseCore(pathname) {
  const parts = String(pathname || '/').split('/').filter(Boolean)
  let lang = DEFAULT_LANG
  if (parts.length && ALL_LANGS.includes(parts[0]) && parts[0] !== DEFAULT_LANG) {
    lang = parts.shift()
  } else if (parts[0] === DEFAULT_LANG) {
    parts.shift() // /az/... da qəbul edilir, kanonik forma prefiksizdir
  }
  const slug = parts[0] || ''
  // İki seqmentli səhifə (account/verify, account/reset) — detal deyil, ayrıca səhifədir
  const sub = parts.length >= 2 ? PAGES.find(p => p.path === `${slug}/${parts[1]}`) : null
  if (sub) return { lang, key: sub.key, known: parts.length === 2, param: null }
  const page = PAGES.find(p => p.path === slug)
  if (!page) return { lang, key: 'home', known: slug === '', param: null }
  const rest = parts.slice(1)
  if (!DETAILS[page.key] || rest.length === 0) return { lang, key: page.key, known: true, param: null }
  // Detal: düz bir seqment olmalıdır (/quran/2-al-baqara); qalanı 404
  const param = rest.length === 1 ? parseDetailSegment(page.key, rest[0]) : null
  // Köhnə siyahıdan çıxarılmış ad (/names/23-al-khafid) — siyahıya yönləndirilir
  if (param == null && rest.length === 1 && isRemovedDetailSegment(page.key, rest[0])) {
    return { lang, key: page.key, known: true, param: null, removed: true }
  }
  // Hədis (2026-12-11): eyni kitab + nömrəyə birləşdirilmiş köhnə səhifə → saxlanılan id (App.jsx canonical-a replace edir);
  // gizlədilmiş (hərfi mənbəsi tapılmayan) → /hadith siyahısı. Server: nginx 301 (scripts/gen-hadith-redirects.mjs)
  if (param == null && rest.length === 1 && page.key === 'hadith' && Object.prototype.hasOwnProperty.call(HADITH_REDIRECTS, rest[0])) {
    const to = HADITH_REDIRECTS[rest[0]]
    return to ? { lang, key: page.key, known: true, param: String(to) } : { lang, key: page.key, known: true, param: null, removed: true }
  }
  return { lang, key: page.key, known: param != null, param }
}
