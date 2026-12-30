// ═══════════════════════════════════════════════════════
// Build sonrası statik HTML + sitemap generatoru
//
// Vite tək bir dist/index.html verir. Bu skript hər marşrut və hər dil
// üçün ayrıca dist/<yol>/index.html yazır — <head>-i həmin səhifəyə
// uyğun doldurulmuş halda. Üstəlik dist/404.html: server naməlum ünvana
// onu HTTP 404 statusu ilə qaytarır (noindex, canonical-sız SPA qabığı).
//
// NİYƏ: Googlebot JS icra etsə də bunu gecikmə ilə edir, Bing və Yandex
// isə praktik olaraq etmir. Statik fayl olmadan bütün URL-lər eyni
// başlıq və təsviri qaytarır — yəni duplicate content.
//
// Bu SSR deyil: <body>-ni SPA doldurur. Fərq odur ki, hər URL özünə xas
// <title>, description, canonical, hreflang, Open Graph və JSON-LD ilə
// cavab verir; robotlar üçün əsas olan budur.
//
// DETAL SƏHİFƏLƏRİ: hər surə (/quran/<n>-<slug>), hər ad (/names/<n>-<slug>)
// və hər səhabə (/sahaba/<slug>) 5 dildə ayrıca HTML alır — öz meta-sı və
// <div id="root"> içində HƏQİQİ statik məzmunla (scripts/seo-body.mjs):
// surənin ərəbcə mətni + tərcüməsi, adın mənası, səhabənin həyatı. Siyahı
// səhifələri (/quran, /names, /sahaba) bütün detallara linkləri alır.
// React yüklənəndə bu blok tətbiqin öz görünüşü ilə əvəzlənir.
//
// SITEMAP: sitemap.xml — indeks (robots.txt və Search Console onu göstərir),
// altında sitemap-pages.xml, sitemap-quran.xml, sitemap-names.xml, sitemap-sahaba.xml,
// sitemap-scholars.xml (Sələf alimləri — /scholars/<slug>),
// sitemap-glossary.xml (lüğət terminləri — /glossary/<id>).
//
// İşə düşür: npm run build (bax package.json)
// ═══════════════════════════════════════════════════════

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

// Gizli admin ünvanı (VITE_ADMIN_PATH) routes.js-dən ƏVVƏL process.env-ə düşsün
import './admin-path-env.mjs'
import { SITE, LANGS, LOCALES, PAGES, INDEXABLE, DETAILS, DEFAULT_LANG, pathFor, detailParams, detailLangs, langsFor, seoLangsFor, canonicalLang, xDefaultLang, uiLang, dirOf, detailNoindex } from '../src/seo/routes.js'
import { titleFor, descFor, fitDesc, shortName, UI, ogImageFor, OG_ALT } from '../src/seo/meta.js'
import { brandName } from '../src/config/brand.js'
import { siteSchema } from '../src/seo/siteSchema.js'
import { pageJsonLd } from '../src/seo/pageJsonLd.js'
import { detailMeta, titleForDetail, detailJsonLd } from '../src/seo/detailData.js'
import { staticBodyFor, staticPreloadFor, hasQuranData, seerahItemList, setSsrPages } from './seo-body.mjs'
import { renderStaticPages } from './ssr-pages.mjs'
import { setUiDict } from '../src/utils/uiText.js'
import { buildLlmsTxt, buildLlmsFullTxt } from './llms-txt.mjs'
import { feedLinksFor } from '../src/seo/feeds.js'
import { writeWhatsNewFeeds } from './feeds.mjs'
import * as detailData from '../src/seo/detailData.js'
import { ogCardFile } from '../src/seo/ogCards.js'
import { hadithCardContent, surahCardContent, readCardManifest, freshCardFile } from './og-card-content.mjs'
import { buildSeoManifest } from './indexnow.mjs'
import { stripComments } from './shell-min.mjs'
import { criticalCss, htmlClasses } from './critical-css.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Çıxış qovluğu: susmaya görə dist/. `--out <qovluq>` (və ya PRERENDER_DIST
// mühit dəyişəni) ilə başqa qovluq verilə bilər — məs. `vite build --outDir X`
// ilə ayrıca yığılmış nüsxəni yoxlamaq üçün, işlək dist/-ə toxunmadan.
const outArg = process.argv.indexOf('--out')
const DIST = path.resolve(ROOT,
  outArg > -1 && process.argv[outArg + 1] ? process.argv[outArg + 1]
  : process.env.PRERENDER_DIST || 'dist')

// Sayt sxemi (schema.org WebSite + Organization) hansı səhifələrdə yazılır —
// src/seo/Seo.jsx-dəki SITE_JSONLD_PAGES ilə EYNİ olmalıdır. Yalnız ana
// səhifədə: Google sayt adını və loqosunu kök URL-dən götürür. Sxem src/seo/siteSchema.js-dədir
// (WebSite + Organization + WebApplication) — saytın yeganə #website node-u.
const SITE_JSONLD_PAGES = ['home']

// Tanınmayan ünvan (404) — App.jsx parsePath(...).known === false olanda
// məhz bu açarla NotFoundPage göstərir, Seo.jsx də eyni açarı yoxlayır.
// PAGES-də yoxdur: sitemap-a düşmür, yalnız dist/404.html kimi yazılır.
const NOT_FOUND = 'notfound'
// Öz 404.html-i olan dil prefiksləri (az prefiksizdir — kök 404.html). nginx map-i ilə sinxron (tests/unit/seo-perf.test.js)
const NOT_FOUND_LANGS = LANGS.filter(l => l !== DEFAULT_LANG)

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;') // replaceMeta-nın regex-i content-də ' görməsin

/** Mövcud <meta ...content="..."> dəyərini əvəz et; teq yoxdursa toxunma. */
function replaceMeta(html, attr, key, value) {
  const re = new RegExp(
    `(<meta\\s+[^>]*${attr}=["']${key}["'][^>]*content=["'])([^"']*)(["'])`,
    'i',
  )
  if (re.test(html)) return html.replace(re, `$1${esc(value)}$3`)
  const re2 = new RegExp(
    `(<meta\\s+[^>]*content=["'])([^"']*)(["'][^>]*${attr}=["']${key}["'])`,
    'i',
  )
  if (re2.test(html)) return html.replace(re2, `$1${esc(value)}$3`)
  return html
}

/** Səhifənin title/description-u (detal səhifəsində — src/seo/detail.js). */
function textsFor(key, lang, param) {
  if (param != null) return { title: titleForDetail(key, lang, param), desc: fitDesc(detailMeta(key, lang, param).d) }
  return { title: titleFor(key, lang), desc: descFor(key, lang) }
}

/**
 * Bir səhifə + dil (+ detal parametri) üçün <head> parçası.
 * noindex səhifədə (hesab, şəxsi dəftərlər, /share …) yalnız canonical qalır: hreflang və sxem
 * YAZILMIR — indekslənməyən səhifənin "dil variantları" yoxdur (Google noindex URL-lərin
 * hreflang qrupunu onsuz da atır), 98 sətir × ~1200 səhifə isə image-də ~11 MB boş baytdır.
 * Canonical qalır: Seo.jsx (BOOT) prerender olunmuş head-i ondan tanıyır, 404 qabığından ayırır.
 */
function headFor(key, lang, param = null, noindex = false) {
  const p = param ?? undefined
  // Əlavə dildə əsas-məzmunlu detal (dərs, lüğət, …) — kanonik ingilis səhifəsidir (routes.js → canonicalLang)
  const canonical = SITE + pathFor(key, canonicalLang(key, lang, param), p)
  const canonicalLine = `    <link rel="canonical" href="${canonical}" data-seo="canonical" />`
  if (noindex) return canonicalLine
  const alts = [
    // Səhifənin SEO dilləri (Quran — bütün dillər; dərs/lüğət detalı — 5 əsas dil; src/seo/routes.js)
    ...seoLangsFor(key, param).map(l => `    <link rel="alternate" hreflang="${l}" href="${SITE + pathFor(key, l, p)}" data-seo="alt" />`),
    // x-default: az ünvanı; tək dilli detalda (Hisnul-Müslim zikri — yalnız ar) həmin dilin ünvanı
    `    <link rel="alternate" hreflang="x-default" href="${SITE + pathFor(key, xDefaultLang(key, param), p)}" data-seo="alt" />`,
  ].join('\n')

  const { title, desc } = textsFor(key, lang, param)

  // Detal: WebPage + breadcrumb (3 addım) + mainEntity (Chapter / DefinedTerm / Person)
  // /seerah — WebPage.mainEntity = hadisələrin ItemList-i (scripts/seo-body.mjs)
  const jsonld = param != null ? detailJsonLd(key, lang, param)
    : pageJsonLd({ key, lang, title, desc, canonical, mainEntity: key === 'seerah' && LANGS.includes(lang) ? seerahItemList(lang, canonical) : null })

  // Atom axını (yalnız /whats-new və /announcements — src/seo/feeds.js; seoApply.js ilə eyni)
  const feeds = feedLinksFor(key, lang).map(f => `    <link rel="${f.rel}" type="${f.type}" title="${esc(f.title)}" href="${f.href}" data-seo="feed" />`)
  return [
    canonicalLine,
    alts,
    ...feeds,
    `    <script type="application/ld+json" data-seo="page-jsonld">${JSON.stringify(jsonld)}</script>`,
    // Sayt sxemi (WebSite + Organization + WebApplication) — yalnız ana səhifədə, həmin dildə
    ...(SITE_JSONLD_PAGES.includes(key)
      ? [`    <script type="application/ld+json" data-seo="site-jsonld">${JSON.stringify(siteSchema(lang))}</script>`]
      : []),
  ].join('\n')
}

/**
 * Səhifəyə xas <noscript> məzmunu.
 *
 * Əvvəl bütün URL-lərdə eyni siyahı dururdu — JS-siz robot üçün 152 səhifə
 * eyni mətn deməkdir. İndi hər səhifə öz h1/təsvirini alır, altındakı naviqasiya
 * isə daxili linklərin krawl oluna bilən qrafını verir (anchor mətni = həmin
 * səhifənin adı), üstəlik dil variantlarına keçidlə.
 */
function noscriptFor(key, lang, withBody = false) {
  const ui = UI[uiLang(lang)] || UI.az
  const links = INDEXABLE
    .filter(p => p.key !== key)
    .map(p => `<li><a href="${pathFor(p.key, lang)}">${esc(shortName(p.key, lang))}</a></li>`)
    .join('')

  // 404 səhifəsinin dil variantı yoxdur — pathFor onu ana səhifəyə
  // çevirərdi, hreflang isə yanlış "bu səhifənin tərcüməsi" deyərdi
  const langLinks = key === NOT_FOUND ? '' : langsFor(key)
    .filter(l => l !== lang)
    .map(l => `<a href="${pathFor(key, l)}" hreflang="${l}">${l.toUpperCase()}</a>`)
    .join(' · ')

  // Statik <body> bloku olan səhifədə h1/təsvir onsuz da görünür — burada
  // yalnız bölmələrin naviqasiyası qalır (ikinci h1 olmasın)
  if (withBody) {
    return `<noscript>
      <div style="font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;padding:20px;line-height:1.7">
        <h2>${esc(ui.nav)}</h2>
        <ul>${links}</ul>
        <p><em>${esc(ui.js)}</em></p>
      </div>
    </noscript>`
  }

  return `<noscript>
      <div style="font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;padding:20px;line-height:1.7">
        <h1>${esc(shortName(key, lang))}</h1>
        <p>${esc(descFor(key, lang))}</p>${langLinks ? `
        <p>${langLinks}</p>` : ''}
        <h2>${esc(ui.nav)}</h2>
        <ul>${links}</ul>
        <p><em>${esc(ui.js)}</em></p>
      </div>
    </noscript>`
}

const UI_DICTS = new Map()
function uiDictFor(lang) {
  if (!UI_DICTS.has(lang)) {
    const f = path.join(ROOT, 'src', 'i18n', `${lang}.json`)
    UI_DICTS.set(lang, /^[a-z]{2}$/.test(lang) && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null)
  }
  return UI_DICTS.get(lang)
}

/**
 * Şablon HTML-i konkret səhifəyə uyğunlaşdır.
 *
 * key === NOT_FOUND (dist/404.html): canonical, hreflang, səhifə sxemi və
 * og:url YAZILMIR — bu faylı server istənilən naməlum ünvana 404 statusu ilə
 * qaytarır, ona görə o heç bir konkret URL-i "özüm" deyə göstərməməlidir
 * (Seo.jsx brauzerdə canonical/hreflang/sxem üçün eyni qaydanı tətbiq edir).
 * Həmişə noindex.
 *
 * Öz head-ini idarə edən detalın qabığı (DETAILS[key].selfSeo — /u/<ləqəb>, nginx onu hər
 * ləqəbə 200 ilə verir): canonical/hreflang/sxem/og:url yazılmır və robots noindex YOXDUR —
 * Google ilkin HTML-də noindex görəndə JS-i render etmir; qərarı səhifə özü verir
 * (src/seo/profileSeo.js). Sitemap-a düşmür (PAGES-də noindex qalır).
 */
// Mətnli paylaşma kartları (scripts/gen-og-cards.mjs): param → fayl | null; hər param bir dəfə (50 dil eyni kartı alır)
const OG_MANIFEST = readCardManifest()
const ogExistsCache = new Map()
const ogExists = (f) => {
  if (!ogExistsCache.has(f)) ogExistsCache.set(f, fs.existsSync(path.join(ROOT, 'public', 'og', f)))
  return ogExistsCache.get(f)
}
const ogTextCards = new Map()
function ogTextCard(key, param) {
  if (param == null || (key !== 'hadith' && key !== 'quran')) return null
  const k = `${key}:${param}`
  if (!ogTextCards.has(k)) {
    const content = key === 'hadith' ? hadithCardContent(detailData.hadithInfo(param, 'en')) : surahCardContent(Number(param))
    ogTextCards.set(k, freshCardFile(content, OG_MANIFEST, ogExists))
  }
  return ogTextCards.get(k)
}

function renderPage(template, key, lang, noindex = false, param = null) {
  // Əlavə dilin interfeys lüğəti (src/i18n/<dil>.json) — title/description və
  // noscript naviqasiyası tərcümə olunsun (brauzerdə main.jsx eyni lüğəti yükləyir)
  setUiDict(lang, uiDictFor(lang))
  const notFound = key === NOT_FOUND
  const selfShell = !notFound && param == null && Boolean(DETAILS[key]?.selfSeo)
  const { title, desc } = notFound ? { title: titleFor(key, lang), desc: descFor(key, lang) } : textsFor(key, lang, param)
  const canonical = SITE + pathFor(key, lang, param ?? undefined)
  // Statik HTML səhifənin öz dilindədir (urdu/fars/puştu — rtl); React
  // yüklənəndə interfeys dili (LangContext) istiqaməti yenidən qoyur
  const dir = dirOf(lang)

  let html = template

  html = notFound || selfShell
    ? html.replace(/[ \t]*<!--SEO:HEAD-->[ \t]*\r?\n?/, '')
    : html.replace('<!--SEO:HEAD-->', () => headFor(key, lang, param, noindex))
  // Səhifə chunk-ı + şrift preload-ları (yuxarıdakı PERFORMANS bölməsi)
  // + Quran səhifələrində alquran.cloud məlumat preload-ları (seo-body.mjs → staticPreloadFor)
  // Statik məzmun (detal və siyahı səhifələri + ana səhifənin ilk ekranı) — <div id="root"> içinə;
  // React (main.jsx → createRoot) yüklənəndə onu tətbiqlə əvəz edir
  const body = notFound || noindex ? '' : staticBodyFor(key, lang, param)
  html = html.replace(/[ \t]*<!--PERF:PRELOAD-->/, () => preloadFor(key, lang, notFound ? null : param) + (notFound || noindex ? '' : staticPreloadFor(key, lang, param)))
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`)
  html = html.replace(/<html([^>]*)\slang="[^"]*"/i, '<html$1')
  html = html.replace(/<html([^>]*)>/i, `<html$1 lang="${lang}" dir="${dir}">`)

  html = replaceMeta(html, 'name', 'description', desc)
  html = replaceMeta(html, 'property', 'og:title', title)
  html = replaceMeta(html, 'property', 'og:description', desc)
  html = notFound || selfShell
    ? html.replace(/[ \t]*<meta\s+[^>]*property=["']og:url["'][^>]*>[ \t]*\r?\n?/i, '')
    : replaceMeta(html, 'property', 'og:url', canonical)
  html = replaceMeta(html, 'property', 'og:locale', LOCALES[lang] || LOCALES.az)
  // Sayt adı da səhifənin dilində (BRAND.name hər dil üçün ayrıca verilir)
  html = replaceMeta(html, 'property', 'og:site_name', brandName(lang))
  // og:locale:alternate — cari dildən BAŞQA 5 əsas dil (şablondakı sabit siyahı
  // /en/ səhifəsində en_US-u özünə alternativ göstərir, az_AZ-ı buraxırdı).
  // 50 dilin hamısı YAZILMIR (2026-11-18): 45k səhifədə ~2.5 KB; dil variantlarını
  // Google hreflang-dan götürür, og:locale:alternate yalnız paylaşım kartı üçündür.
  html = html.replace(
    /(\s*<meta\s+property="og:locale:alternate"[^>]*>)+/i,
    LANGS.filter(l => l !== lang)
      .map(l => `\n    <meta property="og:locale:alternate" content="${LOCALES[l]}" />`)
      .join(''),
  )
  // Paylaşım kartı səhifənin dilində (og-image-<dil>.png, az = og-image.png)
  const ogAlt = OG_ALT[uiLang(lang)] || OG_ALT.az
  // v5.9: Allahın adlarının öz kartı (public/og/, scripts/gen-og-pages.py) — dildən asılı deyil;
  // 2026-12-22: hər hədis və surə — mətnli kart (public/og/c/, scripts/gen-og-cards.mjs), yalnız TƏZƏDİRSƏ
  //   (manifestdəki həş = indiki məzmun); yoxsa hədis — toplunun kartı (src/seo/ogCards.js), surə — ümumi kart.
  const textCard = notFound ? null : ogTextCard(key, param)
  const ogFile = textCard || ogCardFile(key, param, key === 'hadith' ? detailData.hadithInfo(param, 'az')?.source : null)
  const ogPage = ogFile && ogExists(ogFile)
  const ogImg = ogPage ? `${ogImageFor(lang).replace(/\/[^/]+$/, '')}/og/${ogFile}` : ogImageFor(lang)
  html = replaceMeta(html, 'property', 'og:image', ogImg)
  // Mətnli kartın alt-ı — səhifənin başlığı (hansı hədis / surə olduğunu deyir); qalanlarında saytın ümumi təsviri
  html = replaceMeta(html, 'property', 'og:image:alt', textCard && ogPage ? title : ogAlt)
  html = replaceMeta(html, 'name', 'twitter:title', title)
  html = replaceMeta(html, 'name', 'twitter:description', desc)
  html = replaceMeta(html, 'name', 'twitter:image', ogImg)
  html = replaceMeta(html, 'name', 'twitter:image:alt', textCard && ogPage ? title : ogAlt)

  if (body) html = html.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  // Ana səhifənin statik ilk ekranı: yalnız onun kritik CSS-i inline (homeCriticalFor, aşağıda)
  if (key === 'home' && body) {
    const css = homeCriticalFor(body)
    if (css) html = html.replace('</head>', () => `    <style data-home-critical="">${css}</style>\n  </head>`)
  }

  // Statik noscript blokunu səhifəyə uyğun olanı ilə əvəz et
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/i, () => noscriptFor(key, lang, Boolean(body)))

  if ((noindex && !selfShell) || notFound) {
    html = replaceMeta(html, 'name', 'robots', 'noindex, nofollow')
    html = replaceMeta(html, 'name', 'googlebot', 'noindex, nofollow')
  }

  return html
}

// ═══════════════════════════════════════════════════════
// PERFORMANS: səhifəyə xas preload-lar (<!--PERF:PRELOAD-->)
//
// NƏ: hər statik HTML-ə həmin marşrutun səhifə chunk-ı (+ onun statik
// asılılıqları) üçün <link rel="modulepreload"> və CSS-i üçün
// <link rel="preload" as="style">, üstəlik cari dilin əsas şrift faylları
// üçün <link rel="preload" as="font"> yazılır.
// NİYƏ: səhifələr React.lazy ilə ayrıca chunk-dır (App.jsx). Preload olmadan
// zəncir belə idi: HTML → index.js → (icra) → import('QuranPage') → onun CSS-i
// — yəni 2 əlavə gediş-gəliş (mobil 4G-də hər biri ~150+ ms). İndi brauzer
// səhifə chunk-ını index.js ilə PARALEL yükləyir; Vite-in preload köməkçisi
// mövcud <link href>-i görüb təkrar yükləmir. Şriftlər isə adətən CSS + JS
// render olunandan sonra kəşf olunur — preload onları da paralel başladır.
// Manifest (vite build → .vite/manifest.json) yoxdursa — heç nə yazılmır.
// ═══════════════════════════════════════════════════════

/** App.jsx-dən: səhifə açarı → src/pages/X.jsx (yalnız React.lazy olanlar). */
function pageModules() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8')
  const lazyMap = {}
  // lazy(...) və ya lazyPage(...) (App.jsx — preload-lu variant, məs. HomePage)
  for (const m of src.matchAll(/const\s+(\w+)\s*=\s*lazy(?:Page)?\(\s*\(\)\s*=>\s*import\(\s*['"]\.\/pages\/(\w+)['"]/g)) {
    lazyMap[m[1]] = `src/pages/${m[2]}.jsx`
  }
  const byKey = {}
  for (const m of src.matchAll(/case\s+'(\w+)':\s*return\s*<(\w+)/g)) {
    if (lazyMap[m[2]]) byKey[m[1]] = lazyMap[m[2]]
  }
  return byKey
}

function readManifest() {
  const p = path.join(DIST, '.vite', 'manifest.json')
  if (!fs.existsSync(p)) return null
  try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch { return null }
}

/** Manifest girişinin statik asılılıq qapanışı: { js:Set, css:Set } (giriş özü daxil). */
function closure(manifest, key, acc = { js: new Set(), css: new Set() }) {
  const e = manifest[key]
  if (!e || acc.js.has(e.file)) return acc
  acc.js.add(e.file)
  for (const c of e.css || []) acc.css.add(c)
  for (const i of e.imports || []) closure(manifest, i, acc)
  return acc
}

// Dil → ilk ekranda mütləq lazım olan şrift faylları (src/assets/fonts/fonts.css).
// Yalnız əsas mətn şrifti (Ubuntu Sans / ərəbcə IBM Plex): başlıq (Ubuntu Sans Mono) və
// Quran (Amiri) şriftləri səhifədən asılıdır — preload olunsa, istifadə
// olunmayan səhifədə boş yerə bant genişliyi yeyərdi.
const FONT_PRELOAD = {
  az: ['inter-latin-var', 'inter-az-var'],
  tr: ['inter-latin-var', 'inter-az-var'],
  en: ['inter-latin-var'],
  ru: ['inter-latin-var', 'inter-cyrillic-var'],
  ar: ['ibm-plex-sans-arabic-arabic-400'],
  // Əlavə dillər (src/seo/langs.js): ərəb əlifbalı — ərəbcə şrift, kiril — kiril dəsti
  ur: ['ibm-plex-sans-arabic-arabic-400'],
  fa: ['ibm-plex-sans-arabic-arabic-400'],
  ps: ['ibm-plex-sans-arabic-arabic-400'],
  uz: ['inter-latin-var', 'inter-cyrillic-var'],
  ku: ['ibm-plex-sans-arabic-arabic-400'],
  ug: ['ibm-plex-sans-arabic-arabic-400'],
  ky: ['inter-latin-var', 'inter-cyrillic-var'],
  tg: ['inter-latin-var', 'inter-cyrillic-var'],
  sr: ['inter-latin-var', 'inter-cyrillic-var'],
}

// Öz hədis modulu olan dillər (vite.config.js → HADITH_LANGS); qalanları ingilis modulunu işlədir
const HADITH_BASE_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
function makePreloader() {
  const manifest = readManifest()
  if (!manifest) return () => ''
  const entryKey = Object.keys(manifest).find(k => manifest[k].isEntry)
  const entry = entryKey ? closure(manifest, entryKey) : { js: new Set(), css: new Set() }
  const modules = pageModules()
  const assets = fs.existsSync(path.join(DIST, 'assets')) ? fs.readdirSync(path.join(DIST, 'assets')) : []
  // Vite adı: <ad>-<8 simvollu hash>.woff2 ("inter-latin-var-…" ≠ "inter-latin-ext-var-…")
  const fontFile = (base) => assets.find(f => f.startsWith(base + '-') && f.endsWith('.woff2') &&
    /^[\w-]{8}$/.test(f.slice(base.length + 1, -'.woff2'.length)))

  // Manifest açarı adətən mənbə yoludur (src/pages/X.jsx), amma bəzən Vite
  // dinamik chunk-ı "_X-<hash>.js" adı ilə yazır (src sahəsi olmadan, məs.
  // HomePage) — onda chunk adı ilə axtarılır
  const manifestKey = (src) => {
    if (!src) return null
    if (manifest[src]) return src
    const name = path.basename(src).replace(/\.\w+$/, '')
    return Object.keys(manifest).find(k => manifest[k].isDynamicEntry && manifest[k].name === name &&
      manifest[k].file.endsWith('.js')) || null
  }

  return (key, lang, param = null) => {
    const lines = []
    // Siyahıda olmayan əlavə dil (latın əlifbalı) — ingiliscənin latın dəsti
    for (const base of FONT_PRELOAD[lang] || FONT_PRELOAD.en) {
      const f = fontFile(base)
      if (f) lines.push(`<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
    }
    const mod = manifestKey(modules[key])
    if (mod) {
      const { js, css } = closure(manifest, mod)
      for (const f of js) if (!entry.js.has(f)) lines.push(`<link rel="modulepreload" crossorigin href="/${f}" />`)
      // crossorigin VAR: Vite-in köməkçisi CSS <link>-ini də crossorigin ilə
      // yaradır — rejim uyğun gəlməsə, preload istifadə olunmur (Chrome:
      // "credentials mode does not match") və fayl iki dəfə yüklənir (yoxlanılıb)
      for (const f of css) if (!entry.css.has(f)) lines.push(`<link rel="preload" as="style" crossorigin href="/${f}" />`)
    }
    // PERFORMANS: /hadith — cari dilin hədis modulu (vite.config.js → "virtual:hadiths/<dil>",
    // chunk "hadiths-<dil>", ~110 KB gzip) HadithPage chunk-ı ilə PARALEL, amma AŞAĞI prioritetlə
    // (2026-11-24): əvvəl adi modulepreload kimi index.js/CSS/səhifə chunk-ı ilə bant genişliyi
    // uğrunda yarışırdı. Preload-suz isə /hadith/<id>-in öz hədisi ~1 s GEC görünürdü (ölçülüb) —
    // aşağı prioritet ikisinin ortasıdır. Hero məlumatı gözləmir (pages/HadithPage.jsx → HadithHero).
    // 2026-12-22: modul hissələrə bölünüb — ilk ekran yalnız "baş"ı (chunk "hadiths-<dil>-head", ~15–20 KB gzip)
    // gözləyir; əlavə dildə siyahı ingilis modulundandır (utils/hadithData.js → baseOf) — onun başı.
    // /hadith/<id>: başda olmayan hədisin hissəsi də (vite.config.js → .vite/hadith-parts.json) — əks halda o, başdan
    // SONRA istənir (ardıcıl gediş-gəliş). Əlavə dil: tərcümə faylı /data/hadith-he/<dil>.json (utils/hadithData.js →
    // loadExtraMap, fetch — crossorigin: fetch()-in "same-origin" etimadnaməsi ilə uyğun gəlsin).
    if (key === 'hadith') {
      const base = HADITH_BASE_LANGS.includes(lang) ? lang : 'en'
      const hk = `virtual:hadiths/${base}-head.js`
      if (manifest[hk]) lines.push(`<link rel="modulepreload" fetchpriority="low" crossorigin href="/${manifest[hk].file}" />`)
      const k = param != null ? hadithParts()?.[base]?.[param] : null
      const pk = k ? `virtual:hadiths/${base}-${k}.js` : null
      if (pk && manifest[pk]) lines.push(`<link rel="modulepreload" fetchpriority="low" crossorigin href="/${manifest[pk].file}" />`)
      if (base !== lang && fs.existsSync(path.join(DIST, 'data', 'hadith-he', `${lang}.json`))) {
        lines.push(`<link rel="preload" as="fetch" fetchpriority="low" crossorigin href="/data/hadith-he/${lang}.json" />`)
      }
    }
    // PERFORMANS: əlavə dilin interfeys lüğəti (src/i18n/<dil>.json, ~130 KB gzip)
    // main.jsx-də İLK RENDER-DƏN ƏVVƏL gözlənilir — əsas paketlə PARALEL yüklənsin
    // (əks halda əvvəl main.js, sonra lüğət: ardıcıl iki gediş-gəliş)
    // 2026-12-20: indekslənən səhifədə bütöv lüğət ƏVƏZİNƏ iki kiçik hissə (vite.config.js → uiDictPartsPlugin,
    // src/i18n/load.js → applyUiDictBoot): qabıq + bu səhifə (~30–55 KB gzip əvəzinə ~650 KB). crossorigin —
    // fetch()-in susmaya görə "same-origin" etimadnaməsi ilə uyğun gəlsin (preload təkrar yüklənməsin).
    const dict = uiDictParts(lang, modules[key])
    if (dict) for (const f of dict) lines.push(`<link rel="preload" as="fetch" crossorigin href="/${f}" />`)
    else {
      const dk = `src/i18n/${lang}.json`
      if (manifest[dk]) lines.push(`<link rel="modulepreload" crossorigin href="/${manifest[dk].file}" />`)
    }
    return lines.map(l => '    ' + l).join('\n')
  }
}

/** /hadith/<id> → hissə nömrəsi: { <dil>: { <id>: k } } (vite.config.js → hadithLangPlugin; yoxdursa null). */
let hadithPartsMap
function hadithParts() {
  if (hadithPartsMap === undefined) {
    const p = path.join(DIST, '.vite', 'hadith-parts.json')
    try { hadithPartsMap = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null } catch { hadithPartsMap = null }
  }
  return hadithPartsMap
}

/** Əlavə dil + səhifə modulu → lüğət hissələrinin faylları ([qabıq, səhifə?]) və ya null (hissəsiz — bütöv lüğət). */
let uiDictManifest
function uiDictParts(lang, src) {
  if (uiDictManifest === undefined) {
    const p = path.join(DIST, '.vite', 'ui-dict.json')
    try { uiDictManifest = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null } catch { uiDictManifest = null }
  }
  const m = src && path.basename(src).replace(/\.\w+$/, '')
  const l = uiDictManifest?.langs?.[lang]
  if (!l || !m || !uiDictManifest.modules.includes(m)) return null
  return [l.shell, l.pages[m]].filter(Boolean)
}

const preloadFor = makePreloader()

/**
 * Ana səhifənin statik ilk ekranı (seo-body.mjs → homeBody) üçün inline <style> məzmunu —
 * KRİTİK CSS — səhifə chunk-ının CSS-indən yalnız statik blokun siniflərinə aid qaydalar
 *    (scripts/critical-css.mjs). Chunk CSS-i özü adi preload ilə gəlir (render-blocking YOX):
 *    əvvəl 3 fayl render-blocking idi və CPU ×4-də React ~1.2 s gecikirdi (ölçülüb). Chunk CSS-i
 *    sonra gələndə eyni qaydaları təkrarlayır — heç nə dəyişmir (React onu gözləyib render edir).
 * (Əvvəlki "font-display: block" şrift üstələmələri götürüldü: statik və React mətninin eni fərqinin
 *  səbəbi şrift deyil, globals.css → [class*="stat"] tabular-nums idi — qabıq sinfi qm-home-first-dir.
 *  Ölçü: block üstələmələri React-in qoşulmasını ~0.4 s gecikdirirdi.)
 */
let homeCritCache = null
function homeCriticalFor(body) {
  const manifest = readManifest()
  if (!manifest) return ''
  if (!homeCritCache) {
    const entryKey = Object.keys(manifest).find(k => manifest[k].isEntry)
    const entry = entryKey ? closure(manifest, entryKey) : { js: new Set(), css: new Set() }
    const src = pageModules().home
    const name = src ? path.basename(src).replace(/\.\w+$/, '') : null
    const mod = src && (manifest[src] ? src : Object.keys(manifest).find(k => manifest[k].isDynamicEntry && manifest[k].name === name && manifest[k].file.endsWith('.js')))
    const pageCss = mod ? [...closure(manifest, mod).css].filter(f => !entry.css.has(f)) : []
    homeCritCache = { css: pageCss.map(f => fs.readFileSync(path.join(DIST, f), 'utf8')).join('\n') }
  }
  return criticalCss(homeCritCache.css, htmlClasses(body))
}

/** dist içində URL yoluna uyğun index.html yaz. */
function writeRoute(html, urlPath) {
  const dir = urlPath === '/' ? DIST : path.join(DIST, urlPath.replace(/^\//, ''))
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8')
}

// Detal səhifələrinin sitemap parametrləri (siyahı səhifəsindən bir az aşağı)
const DETAIL_SITEMAP = {
  quran:  { file: 'sitemap-quran.xml',  priority: 0.8,  changefreq: 'monthly' },
  names:  { file: 'sitemap-names.xml',  priority: 0.7,  changefreq: 'monthly' },
  sahaba: { file: 'sitemap-sahaba.xml', priority: 0.7,  changefreq: 'monthly' },
  scholars: { file: 'sitemap-scholars.xml', priority: 0.7, changefreq: 'monthly' },
  learn:  { file: 'sitemap-learn.xml',  priority: 0.75, changefreq: 'monthly' },
  glossary: { file: 'sitemap-glossary.xml', priority: 0.7, changefreq: 'monthly' },
  prayer: { file: 'sitemap-prayer.xml', priority: 0.9, changefreq: 'daily' },
  hadith: { file: 'sitemap-hadith.xml', priority: 0.7, changefreq: 'monthly' },
  hisn: { file: 'sitemap-hisn.xml', priority: 0.6, changefreq: 'monthly' },
}

/**
 * Bir URL girişi — yalnız <loc> (2026-11-13).
 * hreflang alternativləri sitemap-da YOXDUR: hər səhifənin HTML-ində artıq var (<link rel="alternate">,
 * ~51 ədəd — tests/e2e/seo-detail.spec.js). Google iki üsuldan birini istəyir; ikisi birlikdə hər URL-ə
 * ~5 KB əlavə edirdi (sitemap-quran.xml 20 MB) və Search Console sitemap-ı aylarla "Getirilemedi"
 * vəziyyətində saxlayırdı. lastmod (hər build-də bu gün), changefreq, priority — Google onları nəzərə
 * almır / etibarsız sayır, ona görə yazılmır.
 */
function urlEntry(key, lang, param) {
  return `  <url><loc>${SITE + pathFor(key, lang, param ?? undefined)}</loc></url>`
}

function writeUrlset(file, urls) {
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<!-- Avtomatik yaradılır: scripts/prerender.mjs. Əl ilə redaktə etmə. -->\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.join('\n') + `\n</urlset>\n`
  fs.writeFileSync(path.join(DIST, file), xml, 'utf8')
}

// Google: bir sitemap ≤ 50 MB (sıxılmamış) və ≤ 50 000 URL. Bölmə ≤ SITEMAP_CHUNK URL-lik
// hissələrə bölünür: birinci hissə köhnə adı saxlayır (sitemap-quran.xml), qalanları
// sitemap-quran-2.xml, -3 … (indi hər URL ~70 bayt — fayllar 0.3 MB-dan kiçikdir).
const SITEMAP_CHUNK = 4000
function writeUrlsetChunks(file, urls) {
  const out = []
  for (let i = 0; i * SITEMAP_CHUNK < urls.length || i === 0; i++) {
    const name = i === 0 ? file : file.replace(/\.xml$/, `-${i + 1}.xml`)
    writeUrlset(name, urls.slice(i * SITEMAP_CHUNK, (i + 1) * SITEMAP_CHUNK))
    out.push(name)
  }
  return out
}

/**
 * sitemap.xml — sitemap İNDEKSİ (robots.txt "Sitemap:" sətri və Search Console
 * onu göstərir), altında bölmələr üzrə ayrıca fayllar: oxunaqlıdır və hər
 * bölmənin indekslənməsi Search Console-da ayrıca görünür.
 */
function buildSitemap() {
  const files = []
  let total = 0

  const all = []
  const pages = []
  for (const p of INDEXABLE) {
    for (const lang of langsFor(p.key)) pages.push(urlEntry(p.key, lang, null))
  }
  all.push(...pages)
  files.push(...writeUrlsetChunks('sitemap-pages.xml', pages))
  total += pages.length

  for (const key of Object.keys(DETAILS)) {
    const cfg = DETAIL_SITEMAP[key]
    // İndekslənməyən detallar (qrup otaqları və s.) sitemap-a düşmür
    if (!cfg || DETAILS[key].noindex) continue
    const urls = []
    for (const param of detailParams(key)) {
      // Sitemap-a yalnız kanonik variantlar (əlavə dildəki dərs/lüğət detalı — ingilis səhifəsinin surəti)
      for (const lang of seoLangsFor(key, param)) urls.push(urlEntry(key, lang, param))
    }
    all.push(...urls)
    files.push(...writeUrlsetChunks(cfg.file, urls))
    total += urls.length
  }

  const index =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<!-- Avtomatik yaradılır: scripts/prerender.mjs. Əl ilə redaktə etmə. -->\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    // lastmod YOXDUR (2026-11-18): hər deploy-da bu günün tarixi idi — Google belə lastmod-u
    // etibarsız sayıb nəzərə almır; həqiqi məzmun tarixi olmadan yazmamaq daha düzgündür
    files.map(f => `  <sitemap>\n    <loc>${SITE}/${f}</loc>\n  </sitemap>`).join('\n') +
    `\n</sitemapindex>\n`
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), index, 'utf8')
  // URL-lər (yolu) — seo-manifest.json üçün
  return { total, files, urls: all.map(u => u.replace(/^.*<loc>https:\/\/[^/]+/, '').replace(/<\/loc>.*$/, '')) }
}

// ── İcra ─────────────────────────────────────────────

const templatePath = path.join(DIST, 'index.html')
if (!fs.existsSync(templatePath)) {
  console.error('✗ dist/index.html tapılmadı — əvvəlcə `vite build` işlət.')
  process.exit(1)
}

const template = stripComments(fs.readFileSync(templatePath, 'utf8'))
if (!template.includes('<!--SEO:HEAD-->')) {
  console.error('✗ index.html-də <!--SEO:HEAD--> yer tutucusu yoxdur (vite build-i yenidən işlət).')
  process.exit(1)
}

if (!hasQuranData()) {
  console.error('✗ seo-data/quran/ yoxdur — node scripts/fetch-quran-seo.mjs işlət (məlumat repoya commit olunur).')
  process.exit(1)
}

const t0 = Date.now()
// Öz statik bloku olmayan səhifələr — mətn komponentin özündən (ssr-pages.mjs)
{
  const keys = PAGES.filter((p) => !p.noindex).map((p) => p.key)
  const pages = await renderStaticPages({ langs: ['en', ...new Set(PAGES.flatMap((p) => langsFor(p.key)).filter((l) => l !== 'en' && (LANGS.includes(l) || uiDictFor(l))))], keys, dictFor: uiDictFor, log: (m) => console.warn(m) })
  if (pages.size < 1000) throw new Error(`ssr-pages: cəmi ${pages.size} səhifə çəkildi`)
  setSsrPages(pages)
  console.log(`ssr-pages: ${pages.size} səhifənin mətni, ${((Date.now() - t0) / 1000).toFixed(1)} san.`)
}
let count = 0
for (const p of PAGES) {
  // İdarə paneli (/account/panel) də HƏR DİLDƏ statik yazılır: server naməlum
  // ünvana həqiqi 404 qaytarır (bax: infra/nginx/muslims.cc.conf) — köhnə /admin,
  // /adminlogin artıq PAGES-də yoxdur, ona görə 404-dür. noindex olduğu üçün sitemap-a düşmür.
  for (const lang of langsFor(p.key)) {
    writeRoute(renderPage(template, p.key, lang, Boolean(p.noindex)), pathFor(p.key, lang))
    count++
  }
}

// ── Detal səhifələri: surələr, 99 ad, səhabələr × 5 dil ──
let detailCount = 0
for (const key of Object.keys(DETAILS)) {
  for (const param of detailParams(key)) {
    // coreOnly — 5 əsas dil; langs — yalnız həmin dillər (Hisnul-Müslim zikri: ar); routes.js → detailLangs
    for (const lang of detailLangs(key)) {
      // Hədisin lisenziyalı tərcüməsi olmayan dil versiyası — noindex (routes.js → detailNoindex; sitemap-a düşmür)
      writeRoute(renderPage(template, key, lang, detailNoindex(key, lang, param), param), pathFor(key, lang, param))
      detailCount++
    }
  }
}
count += detailCount

// ── 404 səhifəsi ──
// nginx: error_page 404 /404.html · Apache: ErrorDocument 404 /404.html.
// Tanınmayan ünvan (/nope, /ru/nope) HTTP 404 statusu ilə bu SPA qabığını
// alır; brauzerdə App.jsx həmin yolu 'notfound' kimi, URL-in dilində göstərir.
// Əvvəl belə ünvanlar 200 + ana səhifə qaytarırdı ("soft-404").
fs.writeFileSync(path.join(DIST, '404.html'), renderPage(template, NOT_FOUND, DEFAULT_LANG), 'utf8')
count++
// Əsas dillərin prefiksli 404-ü (/en/nope → en/404.html): JS-siz ilk HTML (title, lang/dir, noscript) da URL-in
// dilində olsun. nginx: map $uri $not_found_page; Apache: <If> ErrorDocument. 44 əlavə dil — kök 404.html.
for (const l of NOT_FOUND_LANGS) {
  fs.mkdirSync(path.join(DIST, l), { recursive: true })
  fs.writeFileSync(path.join(DIST, l, '404.html'), renderPage(template, NOT_FOUND, l), 'utf8')
  count++
}

const sitemap = buildSitemap()
// llms.txt — AI axtarış sistemləri üçün saytın xəritəsi (scripts/llms-txt.mjs)
// Tarix — build günü (Bakı vaxtı): llms.txt-in "Generated" sətri həqiqi yaranma tarixidir
const BUILD_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku' }).format(new Date())
fs.writeFileSync(path.join(DIST, 'llms.txt'), buildLlmsTxt({ date: BUILD_DATE }), 'utf8')
// llms-full.txt — hər detal səhifəsinin başlığı + təsviri + URL-i (ingiliscə; scripts/llms-txt.mjs)
fs.writeFileSync(path.join(DIST, 'llms-full.txt'), buildLlmsFullTxt(detailData, { date: BUILD_DATE }), 'utf8')
// "Yeniliklər" Atom axını — 5 dil, dist/feeds/whats-new-<dil>.xml (scripts/feeds.mjs; src/data/whatsNew.js-dən)
writeWhatsNewFeeds(DIST)
// IndexNow manifesti (scripts/indexnow.mjs): sitemap URL-i → SEO məzmununun qısa həşi. Deploy-dan
// sonra CI köhnə (canlı) manifestlə müqayisə edib YALNIZ dəyişən URL-ləri Bing/Yandex-ə bildirir.
fs.writeFileSync(path.join(DIST, 'seo-manifest.json'), JSON.stringify(buildSeoManifest(DIST, sitemap.urls)), 'utf8')
console.log(`✓ Prerender: ${count} statik HTML (404.html daxil; ${detailCount} detal səhifəsi), ${((Date.now() - t0) / 1000).toFixed(1)} san.`)
console.log(`✓ Sitemap: sitemap.xml (indeks) → ${sitemap.files.join(', ')} — cəmi ${sitemap.total} URL`)

// ── Əvvəlcədən sıxılma (nginx gzip_static) ──
// NƏ: dist-dəki hər mətn faylının yanına maksimum səviyyəli (9) .gz surəti.
// NİYƏ: nginx (infra/nginx/muslims.cc.conf → gzip_static on) hazır .gz-ni
// verir — hər sorğuda yenidən sıxmır (CPU və TTFB), həm də səviyyə 6 əvəzinə
// 9 (bir neçə % kiçik). Brotli üçün nginx-unprivileged image-ində modul
// yoxdur; ziyarətçiyə brotli/zstd-ni onsuz da Cloudflare özü verir.
// nginx-in gzip_min_length (1024) həddindən kiçik və ya sıxılanda
// kiçilməyən fayllar üçün .gz yazılmır.
// HTML ÜÇÜN YAZILMIR: 25 000+ səhifənin .gz surəti (~270 MB, artıq sıxılmış —
// tar.gz-də kiçilmir) web image-ini ~550 MB-a çıxarıb serverin 400 MB yükləmə
// həddini (infra/ci-gate.sh) aşırdı → 2026-11-07 deploy kəsik arxivlə düşdü.
// HTML-i nginx dinamik gzip (səviyyə 6) sıxır; ziyarətçiyə Cloudflare verir.
const COMPRESSIBLE = /\.(js|css|svg|json|xml|txt|webmanifest)$/
function precompress(dir) {
  let n = 0
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) { if (!ent.name.startsWith('.')) n += precompress(p); continue }
    if (!COMPRESSIBLE.test(ent.name)) continue
    // Əlavə dillərin səhifə lüğət hissələri (~5 300 kiçik JSON, vite.config.js → uiDictPartsPlugin): .gz surəti
    // web image-ini ~25 MB böyüdərdi — onları nginx dinamik gzip ilə sıxır (qabıq hissəsi .gz-li qalır)
    if (/^ui-[a-z]{2}-(?!shell-).+\.json$/.test(ent.name)) continue
    const buf = fs.readFileSync(p)
    if (buf.length < 1024) continue
    const gz = zlib.gzipSync(buf, { level: 9 })
    if (gz.length < buf.length * 0.95) { fs.writeFileSync(p + '.gz', gz); n++ }
  }
  return n
}
console.log(`✓ Əvvəlcədən sıxılma: ${precompress(DIST)} .gz faylı`)
