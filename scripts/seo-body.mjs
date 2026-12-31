// ═══════════════════════════════════════════════════════
// Statik <body> məzmunu — scripts/prerender.mjs üçün
//
// NƏ: detal səhifələrinin (/quran/<n>-<slug>, /names/<n>-<slug>,
// /sahaba/<slug>, /scholars/<slug>) və siyahı səhifələrinin (/quran, /names,
// /sahaba, /scholars)
// prerender HTML-ində <div id="root"> içinə HƏQİQİ mətn: h1, giriş, əsas
// məzmun, iz (breadcrumb) və əlaqəli linklər.
//
// NİYƏ: əvvəl <body> boş idi — JS icra etməyən robot (Bing, Yandex, Google-un
// ilk dalğası) heç bir məzmun görmürdü. React yüklənəndə createRoot bu bloku
// tətbiqin öz görünüşü ilə əvəz edir (bax: globals.css → .seo-static).
//
// Məlumat: Quran — seo-data/quran/*.json (scripts/fetch-quran-seo.mjs bir dəfə
// çəkib), ad və səhabə — src/data. Mətnə heç nə əlavə edilmir, heç nə
// dəyişdirilmir; Bəsmələ qaydası QuranPage.jsx ilə eynidir (utils/quranText.js).
// Interfeys yazıları src/seo/detail.js → BODY_UI (check-lang yoxlayır).
// ═══════════════════════════════════════════════════════

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { LANGS, EXTRA_LANGS, EXTRA_CODES, EXTRA_PAGES, dirOf, pathFor, detailParams } from '../src/seo/routes.js'
import { localDigits } from '../src/seo/intl.js'
import { shortName, descFor } from '../src/seo/meta.js'
import { FULL_T, narratorLine, hasFull } from '../src/utils/hadithFull.js'
import {
  BODY_UI, SECTION_LABEL, detailMeta, crumbsFor, surahInfo, nameInfo, sahabaInfo, sentencesOf,
  termInfo, GLOSSARY_CAT_LABEL, hadithInfo, hadithGradeText, HADITH_T, hisnInfo, HISN_AR, HISN_BOOK } from '../src/seo/detailData.js'
import { GLOSSARY, GLOSSARY_CATS, GLOSSARY_BY_ID } from '../src/data/glossary.js'
import { setGlossarySource } from '../src/seo/glossarySource.js'
import { LESSON_SLUGS } from '../src/seo/detailSlugs.js'
import { SAHABA, slugOf } from '../src/data/sahaba.js'
import { buildCrossLinks } from '../src/seo/crossLinks.js'
import { SCHOLARS, ERAS, ERA_LABEL, ERA_SPAN, dateText, lifeSpan } from '../src/data/scholars.js'
import { LESSONS, LESSON_CATS, CAT_BY_KEY } from '../src/data/lessons/index.js'
import { localizeSource } from '../src/utils/sourceNames.js'
import { BASMALA_DISPLAY, displayAyah, hasSeparateBasmala, stripTranslationNotes } from '../src/utils/quranText.js'
import { PRAYER_CITIES } from '../src/data/prayerCities.js'
import { prayerCity, cityName, citySlug, monthTable, isAzCity, methodOf, WORLD_PAGE_CITIES, PRAYER_KEYS, PRAYER_LABELS, PRAYER_CITY_T } from '../src/seo/prayerCity.js'
import { G_MONTHS } from '../src/utils/hijri.js'
import { BABY_NAMES, nameIn } from '../src/data/babyNames.js'
import { HADITH_IDS } from '../src/seo/hadithIds.js'
import { NAMES_99 } from '../src/data/names99.js'
import { txt } from '../src/utils/uiText.js'
import { computeTimes, tzOffsetHours } from '../src/utils/prayCalc.js'
import { addGDays, formatGregorian, weekdayName } from '../src/utils/hijri.js'
import { SEO_L } from '../src/data/guides/SeoLabels.js'
import { makeGuideBodies, ramadanGYear, ramadanOf } from './seo-body-guides.mjs'
import { splitHadithAr, dropMatnMarkers, noteText } from '../src/utils/hadithMatn.js'
import { MT_LANGS, MT2_LANGS, mtLabel, hadithTr } from '../src/utils/hadithMt.js'
import { HISN_DUA_IDS } from '../src/seo/hisnIds.js'
import { QIBLA_GUIDE, QIBLA_GUIDE_TXT, QIBLA_SOURCES } from '../src/data/guides/QiblaPage.js'
import { MOSQUE_GUIDE, MOSQUE_GUIDE_TXT, MOSQUE_SOURCES } from '../src/data/guides/MosqueFinderPage.js'
import { CAL_MONTHS_GUIDE, CAL_SOURCES } from '../src/data/guides/CalendarPage.js'
import { CHARITY_GUIDE } from '../src/data/pageGuides/CharityPage.js'
import { DONATE_GUIDE } from '../src/data/pageGuides/DonatePage.js'
import { DUA_GUIDE } from '../src/data/pageGuides/DuaJournalPage.js'
import { HERO_T } from '../src/components/home/heroText.js'
import { PRAYER_NAMES as HOME_PRAYER_NAMES } from '../src/data/prayerTrackerText.js'
import { BRAND, DEFAULT_PRAYER_LOCATION, brandName, tr as brandTr } from '../src/config/brand.js'
import { SEERAH_EVENTS, SEERAH_PLACES, periodOf } from '../src/data/seerah.js'
import { SEERAH_T, yearText } from '../src/components/seerah/seerahText.js'
import { REV_SURAHS, REVELATION_SEQ, placeCounts } from '../src/components/quran/revelation/revelationOrder.js'
import { REV_T } from '../src/components/quran/revelation/revelationText.js'
import { QH_SCENES, QH_CITIES, parseQhSource, bukhariLinks } from '../src/data/quranCompilation.js'
import { QH_T } from '../src/components/quranhistory/quranHistoryText.js'
import { QURAN_PROPHETS } from '../src/data/quranProphets.js'
import { QP_T } from '../src/components/quranprophets/quranProphetsText.js'
import { QWT } from '../src/components/quranwords/quranWordsText.js'
import { FREQ_WORDS } from '../src/data/quranFreqWords.js'
import { QPL_T } from '../src/components/quranplaces/qpText.js'
import { QP_PLACES, placeRefs, partName } from '../src/data/quranPlaces.js'
import { decodeLocations } from '../src/utils/quranRoots.js'
import { getSurahLocal } from '../src/data/surahNamesAz.js'
import { ayahCountText } from '../src/utils/quranText.js'
import { RABBANA_ITEMS } from '../src/data/rabbanaSpans.gen.js'
import { RB_T, RB_WHO } from '../src/components/rabbana/rabbanaText.js'
import { refLabel as rabbanaRef } from '../src/components/rabbana/rabbanaJar.js'
import { KS_T } from '../src/components/kiswa/kiswaText.js'
import { HL_T } from '../src/components/hilye/hilyeText.js'
import { KS_PARTS, KS_FACTS, KS_MUSEUM, KS_SRC, HL_PARTS, HL_CALIPHS, HL_TDV, HL_HADITH, expandRange } from '../src/data/kiswaHilye.js'
import { KH_AR } from '../src/data/kiswaHilyeAyahs.gen.js'
import { rangeLabel as khRange, arNum as khArNum } from '../src/components/kiswa/khRefs.js'
import { SQ_T } from '../src/components/sinequadrant/sineQuadrantText.js'
import { DA_T } from '../src/components/domeacoustics/domeAcousticsText.js'
import { AR_T, AR_SOURCES, AR_NOTE_SOURCES } from '../src/components/adhanreach/adhanReachText.js'
import { SA_T } from '../src/components/spatialadhan/spatialText.js'
import { HG_T } from '../src/components/hourglass/hourglassText.js'
import { AWC_T } from '../src/components/wordclock/wordClockText.js'
import { HSRC_T, HSRC_LINKS, HSRC_EDITIONS, HSRC_CORE_NATIVE } from '../src/components/hadithsources/hadithSourcesText.js'
import { HADITH_HE_VERSION } from '../src/data/hadithFull.js'
import { NAWAWI_SOURCES } from '../src/data/nawawi40Base.js'
import { arabicTime } from '../src/components/wordclock/arabicTime.js'
import { SW_T } from '../src/components/sandwriting/sandText.js'
import { SEAL_T } from '../src/components/seal/sealText.js'
import { SEA_T } from '../src/components/seadepth/seaDepthText.js'
import { SEA_REF, SEA_SRC, SEA_ZONES, fmtMeters } from '../src/components/seadepth/seaDepthData.js'
import { SEA_AR } from '../src/data/seaDepthAyahs.gen.js'
import { MQ_T, MQ_SOURCES } from '../src/components/muqarnas/muqarnasText.js'
import { SB_T } from '../src/components/sebil/sebilText.js'
import { MS_T } from '../src/components/manuscript/manuscriptText.js'
import { KD_T } from '../src/components/kaabadoor/kaabaDoorText.js'
import { ZZ_T } from '../src/components/zamzam/zamzamText.js'
import { ML_T } from '../src/components/mosquelamp/mosqueLampText.js'
import { ML_AR } from '../src/data/mosquelampAyahs.gen.js'
import { CB_T } from '../src/components/charbagh/charbaghText.js'
import { CB_SRC, CB_PRESETS, CB_PARADISE } from '../src/components/charbagh/charbaghData.js'
import { CV_T } from '../src/components/caravanserai/caravanText.js'
import { AS_T } from '../src/components/astrolabe/astroText.js'
import { AS_SRC, AS_STARS, AS_PARTS, AS_HISTORY, AS_MUSEUM, srcList as asSrcList } from '../src/components/astrolabe/astroData.js'
import { KF_T } from '../src/components/squarekufic/kufiText.js'
import { KF_SRC, KF_ABOUT, KF_PLACES, srcList as kfSrcList } from '../src/components/squarekufic/kufiData.js'
import { HM_T } from '../src/components/hammam/hammamText.js'
import { HM_PARTS } from '../src/components/hammam/hammamData.js'
import { BG_T } from '../src/components/badgir/badgirText.js'
import { UV_T } from '../src/components/universe/uvText.js'
import { CORD_T } from '../src/components/cordoba/cordobaText.js'
import { RC_T } from '../src/components/roundcity/rcText.js'
import { ARCH_T } from '../src/components/architecture/archText.js'
import { ARCH_ITEMS, ARCH_PLACES, timelineLayout, yearOf } from '../src/data/architecture.js'
import { UD_T } from '../src/components/underdome/udText.js'
import { WC_T } from '../src/components/waterclock/waterClockText.js'
import { WC_SRC } from '../src/components/waterclock/waterClockModel.js'
import { NS_T } from '../src/components/nashtifan/nashtifanText.js'
import { NS_SRC } from '../src/components/nashtifan/nashtifanModel.js'
import { MB_T as MOST_T } from '../src/components/mostar/mostarText.js'
import { MB_SRC as MOST_SRC, MB_HISTORY as MOST_HISTORY } from '../src/components/mostar/mostarModel.js'
import { HJ_T } from '../src/components/hejaz/hejazText.js'
import { HJ_STATIONS } from '../src/components/hejaz/hejazData.js'
import { UB_T } from '../src/components/ulughbeg/ulughText.js'
import { SR_T } from '../src/components/silkroad/silkText.js'
import { MTN_T } from '../src/components/makkahthennow/mtnText.js'
import { HS_T } from '../src/components/haramscale/haramText.js'
import { EM_T } from '../src/components/earthenmosques/earthText.js'
import { MH_T } from '../src/components/mihrab/mihrabText.js'
import { MB_T } from '../src/components/minbar/minbarText.js'
import { BM_T } from '../src/components/bimaristan/bimaristanText.js'
import { BH_T } from '../src/components/baytalhikma/bhText.js'
import { DR_T } from '../src/components/domerock/drText.js'
import { NX_T } from '../src/components/nabawiexp/nxText.js'
import { NX_ERAS, fmtNum } from '../src/components/nabawiexp/nxData.js'
import { TW_T } from '../src/components/tawheed/tawheedText.js'
import { TW_KINDS, TW_ALL_THREE, TW_MEANING, TW_NAFY, TW_CONDS, TW_HADITH, TW_LESSONS, TW_SRC, KALIMA_FULL } from '../src/components/tawheed/tawheedData.js'
import { TW_AR } from '../src/data/tawheedAyahs.gen.js'
import { DL_T } from '../src/components/deen/deenText.js'
import { DL_LEVELS, DL_ISLAM, DL_ISLAM_HADITH, DL_IMAN, DL_IHSAN, DL_RELATION, DL_JIBRIL, DL_HADITH, DL_LESSONS, DL_SRC } from '../src/components/deen/deenData.js'
import { DL_AR } from '../src/data/deenAyahs.gen.js'
import { SPACES as DA_SPACES, SPACE_IDS as DA_SPACE_IDS } from '../src/components/domeacoustics/impulse.js'
import { nextStepsFor } from '../src/data/nextSteps.js'
import { NEXT_T } from '../src/components/nextSteps/nextStepsText.js'

// detail.js lüğəti glossarySource.js-dən oxuyur (prerender: meta + statik blok)
setGlossarySource(GLOSSARY_BY_ID)

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const QURAN_DIR = path.join(ROOT, 'seo-data', 'quran')

// Hər dilin tərcümə nəşri — QuranPage.jsx → EDITION_MAP ilə eyni
// (ərəbcədə ar.muyassar təfsiridir)
// + əlavə dillər (src/seo/langs.js) — rəsmi nəşr, yalnız Quran səhifələri
const EDITION = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', ar: 'ar.muyassar', tr: 'tr.diyanet',
  // QuranEnc dilləri (qe) — seo-data/quran/qe.<açar>.json (scripts/fetch-quran-seo.mjs)
  ...Object.fromEntries(EXTRA_CODES.map(c => [c, EXTRA_LANGS[c].quran || `qe.${EXTRA_LANGS[c].qe}`])) }
/** Nəşrin ayə mətni (fars nəşrində [[…]] lüğət qeydləri ayrılır — QuranPage.jsx ilə eyni). */
const trAyah = (text, lang) => (EXTRA_LANGS[lang]?.notes ? stripTranslationNotes(text) : (text || ''))

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

// ── Quran məlumatı (tənbəl, bir dəfə oxunur) ──
const cache = new Map()
function edition(id) {
  if (!cache.has(id)) {
    const file = path.join(QURAN_DIR, `${id}.json`)
    if (!fs.existsSync(file)) throw new Error(`${file} yoxdur — node scripts/fetch-quran-seo.mjs işlət`)
    cache.set(id, JSON.parse(fs.readFileSync(file, 'utf8')))
  }
  return cache.get(id)
}
/** Statik bloku yazmaq mümkündürmü (seo-data mövcuddur)? */
export const hasQuranData = () => fs.existsSync(path.join(QURAN_DIR, 'quran-uthmani.json'))

const ui = (lang) => BODY_UI[lang] || BODY_UI.az

// ── Ortaq hissələr ──
function shell(lang, inner) {
  return `<div class="seo-static" data-seo-static="">` +
    `<div class="seo-static__top"><a class="seo-static__brand" href="${pathFor('home', lang)}">${esc(brandName(lang))}</a></div>` +
    `<main class="seo-static__main">${inner}</main></div>`
}

function crumbs(lang, items) {
  const li = items.map((c, i) => i === items.length - 1
    ? `<li aria-current="page">${esc(c.name)}</li>`
    : `<li><a href="${esc(c.href)}">${esc(c.name)}</a></li>`).join('')
  return `<nav class="seo-static__crumbs" aria-label="${esc(ui(lang).crumbs)}"><ol>${li}</ol></nav>`
}

/** Detalın izi: Ana səhifə → bölmə → detal (src/seo/detail.js → crumbsFor). */
function detailCrumbs(key, lang, param) {
  return crumbs(lang, crumbsFor(key, lang, param).map(c => ({ name: c.name, href: c.url.replace(/^https?:\/\/[^/]+/, '') || '/' })))
}

const facts = (rows) => `<dl class="seo-static__facts">${rows.filter(r => r[1] !== '' && r[1] != null)
  .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`

function pager(prev, next) {
  return `<nav class="seo-static__pager">` +
    (prev ? `<a rel="prev" href="${esc(prev.href)}">← ${esc(prev.label)}: ${esc(prev.name)}</a>` : '<span></span>') +
    (next ? `<a rel="next" href="${esc(next.href)}">${esc(next.label)}: ${esc(next.name)} →</a>` : '<span></span>') +
    `</nav>`
}

// ═══ Surə ═══

function surahBody(lang, n) {
  const L = ui(lang)
  const m = detailMeta('quran', lang, n)
  const s = surahInfo(n, lang)
  const ar = edition('quran-uthmani').ayahs[n - 1]
  const tr = edition(EDITION[lang]).ayahs[n - 1].map(t => trAyah(t, lang))
  const extra = EXTRA_LANGS[lang]
  const trName = extra ? extra.by : lang === 'en' ? edition(EDITION[lang]).edition.englishName : edition(EDITION[lang]).edition.name
  // Tərcümə abzasının dili/istiqaməti (əlavə dildə interfeys yazıları ilə eyni dildir)
  const trAttr = extra ? ` lang="${lang}" dir="${dirOf(lang)}"` : ''
  // Bəsmələnin mənası: əlavə dildə həmin nəşrin öz tərcüməsi (Fatihə 1:1)
  const basmalahTr = extra ? extra.basmala : L.basmalah
  const num = (v) => localDigits(v, lang)

  const ayahs = ar.map((text, i) =>
    `<li id="ayah-${i + 1}"><p class="seo-static__ayah ui-arabic" lang="ar" dir="rtl">` +
    `<span class="seo-static__n" dir="ltr">${n}:${i + 1}</span> ${esc(displayAyah(text, n, i))}</p>` +
    (tr[i] ? `<p class="seo-static__tr"${trAttr}>${esc(tr[i])}</p>` : '') + `</li>`).join('')

  const near = (k, label) => {
    const x = surahInfo(k, lang)
    return x && { href: pathFor('quran', lang, k), label, name: lang === 'ar' ? x.arName : x.name }
  }

  return shell(lang,
    detailCrumbs('quran', lang, n) +
    `<header>` +
    (lang === 'ar' ? '' : `<p class="seo-static__ar ui-arabic" lang="ar" dir="rtl">${esc(s.arFull)}</p>`) +
    `<h1>${esc(m.h1)}</h1>` +
    `<p class="seo-static__lead">${esc(m.intro)}</p>` +
    facts([[L.number, num(n)], [L.ayahs, num(s.ayahs)], [L.place, s.medinan ? L.medina : L.mecca], [L.meaning, s.meaning]]) +
    `</header>` +
    (hasSeparateBasmala(n)
      ? `<p class="seo-static__basmala ui-arabic" lang="ar" dir="rtl">${BASMALA_DISPLAY}</p>` +
        (basmalahTr ? `<p class="seo-static__basmala-tr"${trAttr}>${esc(basmalahTr)}</p>` : '')
      : '') +
    // PERFORMANS: uzun surədə (Bəqərə — 286 ayə) ekrandan kənar ayələrin
    // üslub/düzülüş hesabı brauzer görənədək təxirə salınır (content-visibility).
    // Mətn HTML-də tam qalır — robotlar, axtarış (Ctrl+F) və ekran oxuyucusu
    // onu görür. Qayda statik blokla birgə silinir (React onu əvəz edəndə);
    // .seo-static üslubu globals.css-dədir, bu yalnız surə siyahısına aiddir.
    `<style>.seo-static__list>li{content-visibility:auto;contain-intrinsic-block-size:auto 300px}</style>` +
    `<ol class="seo-static__list">${ayahs}</ol>` +
    // Ərəbcədə nəşrin adı onsuz da "التفسير الميسر" yazısıdır — təkrar edilmir
    `<p class="seo-static__src">${esc(L.textSource)} ${lang === 'ar' ? '' : `${esc(L.translation)}: ${esc(trName)}. `}` +
    `<a href="${pathFor('licenses', lang)}">${esc(L.licenses)}</a></p>` +
    pager(n > 1 && near(n - 1, L.prevSurah), n < 114 && near(n + 1, L.nextSurah)) +
    `<p><a href="${pathFor('quran', lang)}">${esc(L.allSurahs)}</a></p>`,
  )
}

function quranListBody(lang) {
  const L = ui(lang)
  const items = detailParams('quran').map(n => {
    const s = surahInfo(n, lang)
    const m = detailMeta('quran', lang, n)
    return `<li><a href="${pathFor('quran', lang, n)}">${n}. ${esc(m.h1)}</a>` +
      (lang === 'ar' ? '' : ` <span class="ui-arabic" lang="ar" dir="rtl">${esc(s.arFull)}</span>`) +
      (s.meaning ? ` — ${esc(s.meaning)}` : '') + `</li>`
  }).join('')
  return listShell('quran', lang, L.surahList, items)
}

// ═══ 99 ad ═══

/** Adın keçdiyi ayə (names99.js → proof.q): Quran mətni və nəşrin tərcüməsi olduğu kimi, surəyə keçid. */
function nameProof(lang, n) {
  const q = /^(\d+):(\d+)$/.exec(NAMES_99[n - 1]?.proof?.q || '')
  if (!q) return ''
  const [su, ay] = [Number(q[1]), Number(q[2])]
  const ar = edition('quran-uthmani').ayahs[su - 1]?.[ay - 1]
  if (!ar) return ''
  const tr = lang === 'ar' ? '' : trAyah(edition(EDITION[lang]).ayahs[su - 1][ay - 1], lang)
  const s = surahInfo(su, lang)
  return `<h2>${esc(pick(SEO_L.verse, lang))}</h2><blockquote class="seo-static__quote"><p class="ui-arabic" lang="ar" dir="rtl">${esc(displayAyah(ar, su, ay - 1))}</p>` +
    (tr ? `<p>${esc(tr)}</p>` : '') + `<cite>— <a href="${pathFor('quran', lang, su)}#ayah-${ay}">${esc(lang === 'ar' ? s.arName : s.name)} ${su}:${ay}</a></cite></blockquote>`
}

function nameBody(lang, n) {
  const L = ui(lang)
  const m = detailMeta('names', lang, n)
  const x = nameInfo(n, lang)
  const near = (k, label) => {
    const y = nameInfo(((k - 1 + 99) % 99) + 1, lang)
    return { href: pathFor('names', lang, y.n), label, name: lang === 'ar' ? y.ar : y.translit }
  }
  return shell(lang,
    detailCrumbs('names', lang, n) +
    `<header>` +
    `<p class="seo-static__ar ui-arabic" lang="ar" dir="rtl">${esc(x.ar)}</p>` +
    `<h1>${esc(m.h1)}</h1>` +
    `<p class="seo-static__lead">${esc(m.intro)}</p>` +
    facts([[L.number, `${n} / 99`], [L.translit, x.translit], [L.meaning, x.meaning]]) +
    `</header>` +
    nameProof(lang, n) +
    pager(near(n - 1, L.prevName), near(n + 1, L.nextName)) +
    `<p><a href="${pathFor('names', lang)}">${esc(L.allNames)}</a></p>`,
  )
}

function namesListBody(lang) {
  const base = LANGS.includes(lang)
  const L = base ? ui(lang) : { nameList: txt(BODY_UI.en.nameList) }
  const items = detailParams('names').map(n => {
    const x = nameInfo(n, base ? lang : 'en')
    return `<li><a href="${pathFor('names', lang, n)}">${n}. ${esc(lang === 'ar' ? x.ar : x.translit)}</a>` +
      (lang === 'ar' ? '' : ` <span class="ui-arabic" lang="ar" dir="rtl">${esc(x.ar)}</span>`) +
      (x.meaning ? ` — ${esc(x.meaning)}` : '') + `</li>`
  }).join('')
  return listShell('names', lang, L.nameList, items)
}

// ═══ Səhabə ═══

// Əlavə dildə (LANGS-dən kənar) mətn ingiliscədən lüğətlə tərcümə olunur — React-dakı pickUi ilə eyni nəticə
// (lüğəti prerender.mjs qoyur; lüğətdə olmayan sətir — məs. dini mətn — ingiliscə qalır, səhifədə də belədir).
const pick = (obj, lang) => {
  if (!obj) return ''
  const v = typeof obj === 'string' ? obj : (obj[lang] || obj.en) || ''
  return LANGS.includes(lang) || obj[lang] ? v : txt(v)
}
// Kateqoriyalar — SahabePage.jsx → FILTERS ilə eyni (yalnız məlumatdan)
const isCaliph = (s) => s.id <= 4
const isWoman = (s) => /\bbint\b/i.test(s.name.en)
const isNarrator = (s) => s.facts.some(f => /Narrated (over )?([\d,]+) hadiths/i.test(f.en || ''))
const CATEGORIES = [isCaliph, isWoman, isNarrator]
const sourceText = (h, lang) => (typeof h.source === 'object' ? pick(h.source, lang) : localizeSource(h.source, lang))

/** Eyni kateqoriyadan digər səhabələr (yoxdursa — qonşular). */
function relatedOf(s) {
  const cat = CATEGORIES.find(c => c(s))
  const same = cat ? SAHABA.filter(x => x !== s && cat(x)) : []
  if (same.length) return same.slice(0, 6)
  const i = SAHABA.indexOf(s)
  return SAHABA.filter((x, j) => x !== s && Math.abs(j - i) <= 3).slice(0, 6)
}

// Termin ↔ səhabə: terminin tərifində adı keçən səhabə (src/seo/crossLinks.js) — iki tərəfli daxili keçid
const XL = buildCrossLinks(GLOSSARY, SAHABA.map(slugOf))
const SAHABA_BY_SLUG = new Map(SAHABA.map(s => [slugOf(s), s]))

function sahabaBody(lang, slug) {
  const L = ui(lang)
  const s = sahabaInfo(slug)
  const name = pick(s.name, lang)
  const sentences = sentencesOf(pick(s.bio, lang))
  const paras = []
  for (let i = 0; i < sentences.length; i += 2) paras.push(sentences.slice(i, i + 2).join(' '))
  const idx = SAHABA.indexOf(s)
  const near = (x, label) => x && { href: pathFor('sahaba', lang, slugOf(x)), label, name: pick(x.name, lang) }

  // Tərcümə (src/data/sahabaHadiths.js): HadeethEnc — istinadla, yoxdursa AI — etiketlə (SPA-dakı HadithTr kimi);
  // 44 əlavə dildə ingiliscə. Səhifə səhabə profilidir — indeksləmə dəyişmir (etiket kifayətdir).
  // 2026-12-24 (sahibin qərarı): həmin dildə öz tərcüməsi olmayan hədis göstərilmir (SPA-dakı kimi; ərəbcədə hamısı)
  const hadiths = s.hadiths.map(h => {
    const tr = hadithTr(h, lang, lang) // ərəbcədə null
    if (lang !== 'ar' && (!tr || tr.lang !== lang)) return ''
    return `<blockquote class="seo-static__quote"><p class="ui-arabic" lang="ar" dir="rtl">${esc(h.ar)}</p>` +
      (tr ? `<p lang="${tr.lang}">${esc(tr.text)}</p>` + (tr.kind === 'he' ? heCreditHtml(tr.lang, tr.he) : `<p><small>${esc(mtLabel(tr.lang))}</small></p>`) : '') +
      `<cite>— ${esc(sourceText(h, lang))}</cite></blockquote>`
  }).join('')

  const terms = (XL.sahabaToTerms.get(slug) || []).map(id => termInfo(id, lang)).filter(Boolean)
  const related = relatedOf(s).map(x =>
    `<li><a href="${pathFor('sahaba', lang, slugOf(x))}">${esc(pick(x.name, lang))}</a> — ${esc(pick(x.title, lang))}</li>`).join('')

  return shell(lang,
    detailCrumbs('sahaba', lang, slug) +
    `<header>` +
    `<p class="seo-static__eyebrow">${esc(pick(s.title, lang))}</p>` +
    `<h1>${esc(name)}</h1>` +
    (lang === 'ar' ? '' : `<p class="seo-static__ar ui-arabic" lang="ar" dir="rtl">${esc(s.name.ar)}</p>`) +
    `</header>` +
    `<h2>${esc(L.bio)}</h2>${paras.map(p => `<p>${esc(p)}</p>`).join('')}` +
    `<h2>${esc(L.facts)}</h2><ol>${s.facts.map(f => `<li>${esc(pick(f, lang))}</li>`).join('')}</ol>` +
    (hadiths ? `<h2>${esc(L.hadiths)}</h2>${hadiths}` : '') +
    (terms.length ? `<h2>${esc(shortName('glossary', lang))}</h2><ul>${terms.map(t =>
      `<li><a href="${pathFor('glossary', lang, t.id)}">${esc(t.name)}</a> — ${esc(clip(t.definition))}</li>`).join('')}</ul>` : '') +
    `<h2>${esc(L.related)}</h2><ul>${related}</ul>` +
    pager(near(SAHABA[idx - 1], L.prevSahaba), near(SAHABA[idx + 1], L.nextSahaba)) +
    `<p><a href="${pathFor('sahaba', lang)}">${esc(L.allSahaba)}</a></p>`,
  )
}

function sahabaListBody(lang) {
  const L = ui(lang)
  const items = SAHABA.map(s =>
    `<li><a href="${pathFor('sahaba', lang, slugOf(s))}">${esc(pick(s.name, lang))}</a>` +
    (lang === 'ar' ? '' : ` <span class="ui-arabic" lang="ar" dir="rtl">${esc(s.name.ar)}</span>`) +
    ` — ${esc(pick(s.title, lang))}</li>`).join('')
  return listShell('sahaba', lang, L.sahabaList, items)
}

// ═══ Sələf alimi ═══
// Profilin bütün mətni (həyatı, töhfəsi, müəllim/tələbə, əsərlər, sitatlar,
// qeyd, mənbə linkləri) — ScholarsPage.jsx-in göstərdiyi ilə eyni məlumat.

const names = (list, lang) => (list || []).map(x => pick(x, lang)).filter(Boolean)

function scholarBody(lang, slug) {
  const L = ui(lang)
  const x = SCHOLARS.find(s => s.slug === slug)
  const name = pick(x.name, lang)
  const idx = SCHOLARS.indexOf(x)
  const near = (y, label) => y && { href: pathFor('scholars', lang, y.slug), label, name: pick(y.name, lang) }
  const sameEra = SCHOLARS.filter(y => y !== x && y.era === x.era)
  const list = (title, items) => (items.length ? `<h2>${esc(title)}</h2><ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '')

  const praise = (x.praise || []).map(q =>
    `<blockquote class="seo-static__quote"><p class="ui-arabic" lang="ar" dir="rtl">${esc(q.ar)}</p>` +
    (lang === 'ar' ? '' : `<p>${esc(pick(q, lang))}</p>`) +
    `<cite>— ${esc(pick(q.by, lang))}, ${esc(pick(q.ref, lang))}</cite></blockquote>`).join('')

  return shell(lang,
    detailCrumbs('scholars', lang, slug) +
    `<header>` +
    `<p class="seo-static__eyebrow">${esc(pick(ERA_LABEL[x.era], lang))} · ${esc(pick(x.title, lang))}</p>` +
    `<h1>${esc(name)}</h1>` +
    (lang === 'ar' ? '' : `<p class="seo-static__ar ui-arabic" lang="ar" dir="rtl">${esc(x.name.ar)}</p>`) +
    `<p class="seo-static__lead">${esc(pick(x.summary, lang))}</p>` +
    facts([
      [L.fullName, pick(x.fullName, lang)],
      [L.born, dateText(x.born, lang)],
      [L.died, dateText(x.died, lang)],
      [L.birthplace, x.birthplace ? pick(x.birthplace, lang) : ''],
      [L.city, pick(x.city, lang)],
      [L.era, `${pick(ERA_LABEL[x.era], lang)} (${pick(ERA_SPAN[x.era], lang)})`],
    ]) +
    `</header>` +
    `<h2>${esc(L.life)}</h2>${(x.bio[lang] || x.bio.en).map(t => `<p>${esc(t)}</p>`).join('')}` +
    `<h2>${esc(L.contribution)}</h2><p>${esc(pick(x.contribution, lang))}</p>` +
    list(L.teachers, names(x.teachers, lang)) +
    list(L.students, names(x.students, lang)) +
    list(L.works, names(x.works, lang)) +
    (praise ? `<h2>${esc(L.praise)}</h2>${praise}` : '') +
    (x.note ? `<h2>${esc(L.note)}</h2><p>${esc(pick(x.note, lang))}</p>` : '') +
    `<h2>${esc(L.sources)}</h2><ul>${x.sources.map(r => `<li><a href="${esc(r.url)}" rel="noopener nofollow">${esc(r.label)}</a></li>`).join('')}</ul>` +
    (sameEra.length ? `<h2>${esc(L.sameEra)}</h2><ul>${sameEra.map(y =>
      `<li><a href="${pathFor('scholars', lang, y.slug)}">${esc(pick(y.name, lang))}</a> — ${esc(lifeSpan(y, lang))}</li>`).join('')}</ul>` : '') +
    pager(near(SCHOLARS[idx - 1], L.prevScholar), near(SCHOLARS[idx + 1], L.nextScholar)) +
    `<p><a href="${pathFor('scholars', lang)}">${esc(L.allScholars)}</a></p>`,
  )
}

/** Siyahı: dövr üzrə qruplar (h2 + hər alimə link). */
function scholarsListBody(lang) {
  const L = ui(lang)
  const groups = ERAS.map(era => {
    const items = SCHOLARS.filter(x => x.era === era).map(x =>
      `<li><a href="${pathFor('scholars', lang, x.slug)}">${esc(pick(x.name, lang))}</a>` +
      (lang === 'ar' ? '' : ` <span class="ui-arabic" lang="ar" dir="rtl">${esc(x.name.ar)}</span>`) +
      ` — ${esc(lifeSpan(x, lang))}</li>`).join('')
    return items ? `<h3>${esc(pick(ERA_LABEL[era], lang))} (${esc(pick(ERA_SPAN[era], lang))})</h3><ul>${items}</ul>` : ''
  }).join('')
  return shell(lang,
    crumbs(lang, [
      { name: brandName(lang), href: pathFor('home', lang) },
      { name: SECTION_LABEL.scholars[lang] || SECTION_LABEL.scholars.az },
    ]) +
    `<header><h1>${esc(shortName('scholars', lang))}</h1><p class="seo-static__lead">${esc(descFor('scholars', lang))}</p></header>` +
    `<h2>${esc(L.scholarList)}</h2>${groups}`,
  )
}

// ═══ Dərs ═══
// Dərsin bütün mətni (bölmələr, ayə/hədis/sitat, mənbələr) — LessonsPage.jsx
// ilə eyni məlumat. Mətnlər Node-da birbaşa import olunur (Vite-siz).
const LESSON_BODY = Object.fromEntries(await Promise.all(LESSONS.map(async (l) =>
  [l.slug, (await import(`../src/data/lessons/${l.slug}.js`)).default])))

function lessonBlock(b, lang) {
  const p = (o) => esc(pick(o, lang))
  const ar = (t) => (t ? `<p class="ui-arabic" lang="ar" dir="rtl">${esc(t)}</p>` : '')
  // Əlavə dildə tərcüməsi olmayan iqtibas ingiliscə göstərilmir: ayə/dua yalnız ərəbcə, hədis isə ümumiyyətlə yox (sayt qaydası)
  const noTr = (o) => !LANGS.includes(lang) && !!o?.en && pick(o, lang) === o.en
  const tr = (o, hasAr) => ((lang === 'ar' || noTr(o)) && hasAr ? '' : `<p>${p(o)}</p>`)
  if (b.t === 'hadith' && noTr(b.text)) return ''
  switch (b.t) {
    case 'p': return `<p>${p(b.text)}</p>`
    case 'list': { const t = b.ordered ? 'ol' : 'ul'; return `<${t}>${b.items.map(i => `<li>${p(i)}</li>`).join('')}</${t}>` }
    case 'steps': return `<ol>${b.items.map(i => `<li>${i.title ? `<strong>${p(i.title)}</strong> ` : ''}${i.text ? p(i.text) : ''}</li>`).join('')}</ol>`
    case 'ayah': return `<blockquote class="seo-static__quote">${ar(b.ar)}${tr(b.text, b.ar)}<cite>— ${esc(b.ref)}</cite></blockquote>`
    case 'hadith': return `<blockquote class="seo-static__quote">${ar(b.ar)}${tr(b.text, b.ar)}<cite>— ${p(b.src)}${b.grade ? ` · ${p(b.grade)}` : ''}</cite></blockquote>`
    case 'quote': return `<blockquote class="seo-static__quote">${ar(b.ar)}${tr(b.text, b.ar)}<cite>— ${p(b.by)}${b.ref ? `, ${p(b.ref)}` : ''}</cite></blockquote>`
    case 'dua': return `<blockquote class="seo-static__quote">${ar(b.ar)}${lang === 'ar' || noTr(b.text) ? '' : `<p>${p(b.text)}</p>`}${b.src ? `<cite>— ${p(b.src)}</cite>` : ''}</blockquote>`
    case 'note': return `<p><strong>※</strong> ${p(b.text)}</p>`
    case 'table': return `<table>${b.head ? `<thead><tr>${b.head.map(h => `<th>${p(h)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${p(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    case 'qa': return b.items.map(i => `<h3>${p(i.q)}</h3><p>${p(i.a)}</p>${i.ref ? `<p><cite>${p(i.ref)}</cite></p>` : ''}`).join('')
    // Vizual bloklar (dizayn v3) — robot üçün mətn şəklində
    case 'stats': return `${b.title ? `<p><strong>${p(b.title)}</strong></p>` : ''}<ul>${b.items.map(i => `<li><strong>${esc(String(i.value))}${i.unit ? ' ' + p(i.unit) : ''}</strong> — ${p(i.label)}${i.hint ? ` (${p(i.hint)})` : ''}</li>`).join('')}</ul>${b.note ? `<p><small>${p(b.note)}</small></p>` : ''}`
    case 'chart': return `<p><strong>${p(b.title)}</strong>${b.sub ? ` — ${p(b.sub)}` : ''}</p><ul>${b.data.map(d => `<li>${p(d.label)}: ${d.display ? p(d.display) : esc(String(d.value))}${b.unit ? ' ' + p(b.unit) : ''}</li>`).join('')}</ul>${b.note ? `<p><small>${p(b.note)}</small></p>` : ''}`
    case 'timeline': return `<ol>${b.items.map(i => `<li><strong>${typeof i.when === 'object' ? p(i.when) : esc(String(i.when))}</strong> — ${p(i.title)}${i.text ? `: ${p(i.text)}` : ''}</li>`).join('')}</ol>`
    case 'links': return `<ul>${b.items.map(i => `<li><a href="${esc(i.href || pathFor(i.page, lang, i.param) + (i.hash ? '#' + i.hash : ''))}">${p(i.title)}</a>${i.text ? ` — ${p(i.text)}` : ''}</li>`).join('')}</ul>`
    default: return ''
  }
}

function lessonBody(lang, slug) {
  const L = ui(lang)
  const m = LESSONS.find(l => l.slug === slug)
  const body = LESSON_BODY[slug]
  const idx = LESSONS.indexOf(m)
  const near = (y, label) => y && { href: pathFor('learn', lang, y.slug), label, name: pick(y.title, lang) }
  const same = LESSONS.filter(y => y !== m && y.cat === m.cat)
  return shell(lang,
    detailCrumbs('learn', lang, slug) +
    `<header>` +
    `<p class="seo-static__eyebrow">${esc(pick(CAT_BY_KEY[m.cat]?.label, lang))}</p>` +
    `<h1>${esc(pick(m.title, lang))}</h1>` +
    (lang === 'ar' || !m.arTitle ? '' : `<p class="seo-static__ar ui-arabic" lang="ar" dir="rtl">${esc(m.arTitle)}</p>`) +
    `<p class="seo-static__lead">${esc(pick(m.summary, lang))}</p>` +
    `</header>` +
    body.sections.map(sec => `<h2>${esc(pick(sec.title, lang))}</h2>${sec.blocks.map(b => lessonBlock(b, lang)).join('')}`).join('') +
    (body.sources?.length ? `<h2>${esc(L.sources)}</h2><ul>${body.sources.map(r => `<li>${r.url ? `<a href="${esc(r.url)}" rel="noopener nofollow">${esc(r.label)}</a>` : esc(r.label)}</li>`).join('')}</ul>` : '') +
    (same.length ? `<h2>${esc(L.sameLesson)}</h2><ul>${same.map(y => `<li><a href="${pathFor('learn', lang, y.slug)}">${esc(pick(y.title, lang))}</a></li>`).join('')}</ul>` : '') +
    pager(near(LESSONS[idx - 1], L.prevLesson), near(LESSONS[idx + 1], L.nextLesson)) +
    `<p><a href="${pathFor('learn', lang)}">${esc(L.allLessons)}</a></p>`,
  )
}

/** Siyahı: kateqoriyalar üzrə qruplar (h3 + hər dərsə link). */
function lessonsListBody(lang) {
  const L = ui(lang)
  const groups = LESSON_CATS.map(c => {
    const items = LESSONS.filter(l => l.cat === c.key).map(l =>
      `<li><a href="${pathFor('learn', lang, l.slug)}">${esc(pick(l.title, lang))}</a> — ${esc(pick(l.summary, lang))}</li>`).join('')
    return items ? `<h3>${esc(pick(c.label, lang))}</h3><p>${esc(pick(c.desc, lang))}</p><ul>${items}</ul>` : ''
  }).join('')
  return shell(lang,
    crumbs(lang, [
      { name: brandName(lang), href: pathFor('home', lang) },
      { name: SECTION_LABEL.learn[lang] || SECTION_LABEL.learn.az },
    ]) +
    `<header><h1>${esc(shortName('learn', lang))}</h1><p class="seo-static__lead">${esc(descFor('learn', lang))}</p></header>` +
    `<h2>${esc(L.lessonList)}</h2>${groups}`,
  )
}

// ═══ Lüğət termini ═══
// Termin: ərəbcə yazılış, ad, tərif, bölmə; əlaqəli terminlər, dərs, eyni
// bölmədən terminlər (daxili linklər — krawl yolu) və əvvəlki/növbəti.

function termBody(lang, id) {
  const L = ui(lang)
  const m = detailMeta('glossary', lang, id)
  const x = termInfo(id, lang)
  const idx = GLOSSARY.findIndex(y => y.id === id)
  const link = (y) => `<a href="${pathFor('glossary', lang, y.id)}">${esc(termInfo(y.id, lang).name)}</a>`
  const near = (y, label) => y && { href: pathFor('glossary', lang, y.id), label, name: termInfo(y.id, lang).name }
  const rel = (x.rel || []).map(r => GLOSSARY.find(y => y.id === r)).filter(Boolean)
  const same = GLOSSARY.filter(y => y.cat === x.cat && y.id !== id && !(x.rel || []).includes(y.id))
  // Eyni bölmədən — terminin ətrafındakı 12 termin (hər səhifədə fərqli dəst)
  const start = Math.max(0, Math.min(same.length - 12, same.findIndex(y => GLOSSARY.indexOf(y) > idx) - 6))
  const sameSlice = same.slice(start, start + 12)
  const lessonOk = x.lesson && LESSON_SLUGS.includes(x.lesson)
  const people = (XL.termToSahaba.get(id) || []).map(sl => SAHABA_BY_SLUG.get(sl)).filter(Boolean)
  return shell(lang,
    detailCrumbs('glossary', lang, id) +
    `<header>` +
    `<p class="seo-static__eyebrow">${esc(pick(GLOSSARY_CAT_LABEL[x.cat], lang))}</p>` +
    (lang === 'ar' ? '' : `<p class="seo-static__ar ui-arabic" lang="ar" dir="rtl">${esc(x.ar)}</p>`) +
    `<h1>${esc(m.h1)}</h1>` +
    `<p class="seo-static__lead">${esc(x.definition)}</p>` +
    facts([[L.arabic, lang === 'ar' ? '' : x.ar], [L.translit, x.translit], [L.category, pick(GLOSSARY_CAT_LABEL[x.cat], lang)]]) +
    `</header>` +
    (rel.length ? `<h2>${esc(L.termRelated)}</h2><ul>${rel.map(y => `<li>${link(y)} — ${esc(clip(termInfo(y.id, lang).definition))}</li>`).join('')}</ul>` : '') +
    (lessonOk ? `<p><a href="${pathFor('learn', lang, x.lesson)}">${esc(L.termLesson)}</a></p>` : '') +
    (people.length ? `<h2>${esc(shortName('sahaba', lang))}</h2><ul>${people.map(p =>
      `<li><a href="${pathFor('sahaba', lang, slugOf(p))}">${esc(pick(p.name, lang))}</a> — ${esc(pick(p.title, lang))}</li>`).join('')}</ul>` : '') +
    (sameSlice.length ? `<h2>${esc(L.sameCat)}</h2><ul>${sameSlice.map(y => `<li>${link(y)}</li>`).join('')}</ul>` : '') +
    pager(near(GLOSSARY[idx - 1], L.prevTerm), near(GLOSSARY[idx + 1], L.nextTerm)) +
    `<p><a href="${pathFor('glossary', lang)}">${esc(L.allTerms)}</a></p>`,
  )
}

/** Tərifin ilk cümləsi (əlaqəli terminlərin siyahısında qısa izah). */
function clip(text, max = 140) {
  const t = String(text || '')
  const first = t.split(/(?<=[.!?。])\s/)[0]
  if (first.length <= max) return first
  const cut = first.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 60 ? cut.lastIndexOf(' ') : max).replace(/[\s,;:—–-]+$/, '')}…`
}

/** Lüğətin siyahısı: bölmələr üzrə bütün terminlərə link (krawl yolu). */
function glossaryListBody(lang) {
  const L = ui(lang)
  const groups = GLOSSARY_CATS.map(c => {
    const items = GLOSSARY.filter(y => y.cat === c).map(y => {
      const t = termInfo(y.id, lang)
      return `<li><a href="${pathFor('glossary', lang, y.id)}">${esc(t.name)}</a>` +
        (lang === 'ar' ? '' : ` <span class="ui-arabic" lang="ar" dir="rtl">${esc(y.ar)}</span>`) + `</li>`
    }).join('')
    return items ? `<h3>${esc(pick(GLOSSARY_CAT_LABEL[c], lang))}</h3><ul>${items}</ul>` : ''
  }).join('')
  return shell(lang,
    crumbs(lang, [
      { name: brandName(lang), href: pathFor('home', lang) },
      { name: SECTION_LABEL.glossary[lang] || SECTION_LABEL.glossary.az },
    ]) +
    `<header><h1>${esc(shortName('glossary', lang))}</h1><p class="seo-static__lead">${esc(descFor('glossary', lang))}</p></header>` +
    `<h2>${esc(L.termList)}</h2>${groups}`,
  )
}

// ── Siyahı səhifəsi: h1 + təsvir + bütün detallara linklər (krawl yolu) ──
// ═══ Namaz vaxtları: şəhər səhifəsi (/prayer/<şəhər>) və şəhərlər siyahısı (/prayer) ═══
// Statik cədvəl — build ayı (Bakı vaxtı ilə); tətbiq yüklənəndə canlı vaxtlar göstərilir.
const AZ_CITIES = PRAYER_CITIES.filter(c => c.country === 'AZ')
const BUILD_YM = (() => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baku', year: 'numeric', month: 'numeric' })
    .formatToParts(new Date()).map(x => [x.type, x.value]))
  return { y: Number(p.year), m: Number(p.month) }
})()
const cityLinks = (lang, except, list = AZ_CITIES) => list.filter(c => c !== except)
  .map(c => `<li><a href="${pathFor('prayer', lang, citySlug(c))}">${esc(cityName(c, lang))}</a></li>`).join('')

// Kəbə (utils/rasdQibla.js → KAABA ilə eyni nöqtə) — istiqamət və böyük dairə məsafəsi
export const KAABA = { lat: 21.4225, lng: 39.8262 }
const RAD = Math.PI / 180
export function bearing(a, b) {
  const [p1, p2, dl] = [a.lat * RAD, b.lat * RAD, (b.lng - a.lng) * RAD]
  return (Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / RAD + 360) % 360
}
export function haversineKm(a, b) {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
const nextYm = ({ y, m }) => (m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 })
const mins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m }
const timesOn = (c, year, month, day) => computeTimes({ year, month, day }, c.lat, c.lng, tzOffsetHours(c.tz, year, month, day), methodOf(c))
const RAM_SHOW_DAYS = 150

/** Şəhərin öz faktları — hər səhifədə fərqli rəqəmlər (75 şəhər səhifəsi bir-birinin surəti olmasın). */
function cityFacts(c, lang, T) {
  const { y } = BUILD_YM
  const len = (mo) => { const t = timesOn(c, y, mo, 21); const d = mins(t.maghrib) - mins(t.sunrise); return T.hm(Math.floor(d / 60), d % 60) }
  const baku = prayerCity('baku')
  const diff = isAzCity(c) && c !== baku ? mins(timesOn(c, y, 3, 21).dhuhr) - mins(timesOn(baku, y, 3, 21).dhuhr) : null
  return `<h2>${esc(T.about(cityName(c, lang)))}</h2>` + facts([
    [T.qib, citySlug(c) === 'mecca' ? '' : T.deg(Math.round(bearing(c, KAABA)))],
    [T.km, citySlug(c) === 'mecca' ? '' : `${Math.round(haversineKm(c, KAABA))} km`],
    [T.diff, diff == null ? '' : diff > 0 ? T.later(diff) : diff < 0 ? T.earlier(-diff) : T.same],
    [T.longDay, len(6)], [T.shortDay, len(12)],
    [T.coord, `${c.lat.toFixed(2)}, ${c.lng.toFixed(2)}`],
  ])
}

/** Ramazana az qalanda (və ayın içində) Azərbaycan şəhərinin imsakiyyəsi — /ramadan ilə eyni hesab (imsak = sübh). */
function cityRamadan(c, lang, T) {
  if (!isAzCity(c)) return ''
  const gy = ramadanGYear()
  const r = ramadanOf(gy)
  if (!r) return ''
  const at = (g) => Date.UTC(g.year, g.month - 1, g.day)
  if (at(r.start) - Date.now() > RAM_SHOW_DAYS * 864e5 || Date.now() - at(r.end) > 864e5) return ''
  const rows = []
  for (let g = r.start, d = 1; at(g) <= at(r.end); g = addGDays(g, 1), d++) {
    const t = timesOn(c, g.year, g.month, g.day)
    rows.push(`<tr><td>${d}</td><td>${esc(formatGregorian(g, lang))}, ${esc(weekdayName(g, lang))}</td><td>${t.fajr}</td><td>${t.maghrib}</td></tr>`)
  }
  return `<h2>${esc(T.ram(cityName(c, lang), gy))}</h2><table class="seo-static__table"><thead><tr>${[T.day, T.date, T.imsak, T.iftar].map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>` +
    `<p>${esc(T.ramNote)}</p><p><a href="${pathFor('ramadan', lang)}">${esc(T.ramLink)}</a></p>`
}

function prayerCityBody(lang, slug) {
  const c = prayerCity(slug)
  const m = detailMeta('prayer', lang, slug)
  const T = PRAYER_CITY_T[lang] || PRAYER_CITY_T.az
  const months = G_MONTHS[lang] || G_MONTHS.en
  const head = `<tr><th scope="col">${esc(T.day)}</th>${PRAYER_KEYS.map(k => `<th scope="col" data-k="${k}">${esc(PRAYER_LABELS[k][lang] || PRAYER_LABELS[k].en)}</th>`).join('')}</tr>`
  // Build ayı + növbəti ay: ay dəyişəndə (yeni build olmasa da) robot köhnə cədvəl görməsin.
  // data-city / data-ym: brauzerdə Hənəfi seçilibsə əsr sütunu yenidən hesablanır (src/seo/staticPrayerAsr.js)
  const monthly = [BUILD_YM, nextYm(BUILD_YM)].map(({ y, m: mo }) =>
    `<h2>${esc(T.month)}: ${esc(months[mo - 1])} ${y}</h2>` +
    `<table class="seo-static__table" data-city="${esc(citySlug(c))}" data-ym="${y}-${mo}"><thead>${head}</thead><tbody>` +
    monthTable(c, y, mo).map(r => `<tr><th scope="row">${r.d}</th>${PRAYER_KEYS.map(k => `<td>${r[k]}</td>`).join('')}</tr>`).join('') + `</tbody></table>`).join('')
  return shell(lang,
    detailCrumbs('prayer', lang, slug) +
    `<header><h1>${esc(m.h1)}</h1><p class="seo-static__lead">${esc(m.intro)}</p><p>${esc(T.live)}</p></header>` +
    monthly + cityFacts(c, lang, T) + cityRamadan(c, lang, T) +
    (isAzCity(c)
      ? `<h2>${esc(T.others)}</h2><ul class="seo-static__list">${cityLinks(lang, c)}</ul>`
      : `<h2>${esc(T.world)}</h2><ul class="seo-static__list">${cityLinks(lang, c, WORLD_PAGE_CITIES)}</ul>`) +
    `<p><a href="${pathFor('prayer', lang)}">${esc(T.all)}</a></p>`,
  )
}

function prayerListBody(lang) {
  const T = PRAYER_CITY_T[lang] || PRAYER_CITY_T.az
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: SECTION_LABEL.prayer[lang] || SECTION_LABEL.prayer.az }]) +
    `<header><h1>${esc(shortName('prayer', lang))}</h1><p class="seo-static__lead">${esc(descFor('prayer', lang))}</p></header>` +
    `<h2>${esc(T.azList)}</h2><ul class="seo-static__list">${cityLinks(lang, null)}</ul>` +
    `<h2>${esc(T.world)}</h2><ul class="seo-static__list">${cityLinks(lang, null, WORLD_PAGE_CITIES)}</ul>`,
  )
}

// /muslim-baby-names (v6.6): oğlan və qız adları — ərəbcə, həmin dildə yazılış, məna, Quranda sayı
const BABY_LBL = {
  az: { m: 'Oğlan adları', f: 'Qız adları', q: n => `Quranda ${n} dəfə` },
  en: { m: 'Boys’ names', f: 'Girls’ names', q: n => `${n} times in the Quran` },
  ru: { m: 'Имена для мальчиков', f: 'Имена для девочек', q: n => `В Коране ${n} раз` },
  ar: { m: 'أسماء الأولاد', f: 'أسماء البنات', q: n => `ورد في القرآن ${n} مرة` },
  tr: { m: 'Erkek isimleri', f: 'Kız isimleri', q: n => `Kur’an’da ${n} kez` },
}
function babyNamesBody(lang) {
  const L = BABY_LBL[lang] || BABY_LBL.az
  const item = (n) => {
    const extra = [n.meaning ? (n.meaning[lang] || n.meaning.en) : '', n.quran ? L.q(n.quran.count) : ''].filter(Boolean).join(' · ')
    return `<li><b>${esc(nameIn(n, lang))}</b>${lang === 'ar' ? '' : ` <span lang="ar">${esc(n.ar)}</span>`}${extra ? ` — ${esc(extra)}` : ''}</li>`
  }
  const sec = (g) => `<h2>${esc(L[g])}</h2><ul class="seo-static__list">${BABY_NAMES.filter(n => n.gender === g).map(item).join('')}</ul>`
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('babynames', lang) }]) +
    `<header><h1>${esc(shortName('babynames', lang))}</h1><p class="seo-static__lead">${esc(descFor('babynames', lang))}</p></header>` +
    sec('m') + sec('f'),
  )
}

// ═══ Hədis (/hadith/<id>, v6.8) — yalnız saytın yoxlanmış datası: ərəbcə mətn, tərcümə, mənbə, dərəcə ═══
// 2026-12-11 (sahibin qərarı): ərəb mətni hadith-api ərəb nəşrindən OLDUĞU KİMİ (isnadla), tərcümə və şərh YALNIZ
// HadeethEnc.com-dan (istinad + versiya + keçid). Tərcüməsiz dil versiyası noindex-dir — statik məzmunu yazılmır.
// AI tərcüməsi (src/data/hadithMt/<dil>.json — scripts/build-hadith-mt.mjs); HE-dən ayrıca
const HADITH_MT = {}
function hadithMtOf(lang, id) {
  if (!MT_LANGS.includes(lang)) return ''
  if (!HADITH_MT[lang]) {
    try { HADITH_MT[lang] = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'hadithMt', `${lang}.json`), 'utf8')) } catch { HADITH_MT[lang] = {} }
  }
  return HADITH_MT[lang][id] || ''
}
// 2026-12-26 (sahibin qərarı): hədisin altında HE istinadı yazılmır — mənbələr /hadith-sources səhifəsindədir
function heCreditHtml() { return '' }
function hadithExplBlock(lang, id) {
  if (!hasFull(id) || lang === 'ar') return ''
  let d
  try { d = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'hadith-full', `${id}.json`), 'utf8')) } catch { return '' }
  const x = d.he?.x?.[lang]
  if (!x) return ''
  const u = FULL_T[lang] || FULL_T.en
  return `<section><h2>${esc(u.expl)}</h2><p lang="${lang}">${esc(x)}</p>${heCreditHtml(lang, d.he.id)}</section>`
}

// Hədisin ərəb mətni (tam səhifə): isnad (sönük) + matn + sondakı müəllif şərhi / ikinci isnad ayrıca qeyd kimi —
// SPA-dakı HadithAr split ilə eyni (utils/hadithMatn → splitHadithAr); hadith-api dırnaq işarələri atılır, söz atılmır
function hadithArHtml(h) {
  if (!h.arText) return ''
  const p = splitHadithAr(h.arText, h.m, h.id)
  const isnad = dropMatnMarkers(p.isnad)
  const note = noteText(p.note)
  return `<blockquote lang="ar" dir="rtl" class="seo-static__ar">${isnad ? `<span class="hadith-isnad">${esc(isnad)}</span> ` : ''}${esc(dropMatnMarkers(p.matn))}</blockquote>` +
    (note ? `<p lang="ar" dir="rtl" class="hadith-ar-note">${esc(note)}</p>` : '')
}

function hadithBody(lang, id) {
  const h = hadithInfo(id, lang)
  if (!h) return ''
  const m = detailMeta('hadith', lang, id)
  const T = HADITH_T[lang] || HADITH_T.az
  const i = HADITH_IDS.indexOf(String(id))
  const near = (j, label) => (j >= 0 && j < HADITH_IDS.length ? { href: pathFor('hadith', lang, HADITH_IDS[j]), label, name: detailMeta('hadith', lang, HADITH_IDS[j])?.crumb || '' } : null)
  const tr = lang !== 'ar' && h.text && h.he
  // HE yoxdursa AI tərcüməsi etiketlə (sahibin qərarı, 2026-12-14); robots / hreflang dəyişmir — yalnız HE-yə görədir
  const ai = !tr && lang !== 'ar' ? hadithMtOf(lang, id) : ''
  return shell(lang,
    detailCrumbs('hadith', lang, id) +
    `<header><h1>${esc(m.h1)}</h1></header>` +
    hadithArHtml(h) +
    (tr ? `<p class="seo-static__lead">${esc(h.text)}</p>${heCreditHtml(lang, h.he)}` : '') +
    (ai ? `<p class="seo-static__lead" lang="${lang}">${esc(ai)}</p><p><small>${esc(mtLabel(lang))}</small></p>` : '') +
    facts([[T.src, h.src], [T.gradeL, hadithGradeText(h.grade, lang)],
      ...(narratorLine(id, lang) ? [[(FULL_T[lang] || FULL_T.en).narr, narratorLine(id, lang)]] : [])]) +
    hadithExplBlock(lang, id) +
    pager(near(i - 1, T.prev), near(i + 1, T.next)) +
    `<p><a href="${pathFor('hadith', lang)}">${esc(T.all)}</a></p>`,
  )
}

// ═══ Alət səhifələrinin bələdçisi (GEO, 2026-11-24) ═══
// Qiblə, zəkat, təqvim, məscid, sədəqə… səhifələrinin <body>-si boş idi — JS icra etməyən robot
// (Bing, OAI-SearchBot, PerplexityBot) yalnız h1 + description görürdü. İndi səhifənin ÖZ bələdçisi
// (src/data/guides, src/data/pageGuides — səhifədə göstərilən eyni bloklar, mənbələri ilə) statik
// yazılır: "cavab əvvəl" mətn, ayə/hədis istinadı, fətva linkləri. Heç bir yeni dini mətn yoxdur.
// Zəkat: səhifənin ayrıca bələdçisi yoxdur — "Fiqh sualları" dərsinin zəkat bölməsi (fətva nömrələri ilə).
const lessonSection = (slug, id) => LESSON_BODY[slug]?.sections?.find(x => x.id === id)
const GUIDES = {
  qibla: () => ({ title: QIBLA_GUIDE_TXT.title, lead: QIBLA_GUIDE_TXT.lead, sections: QIBLA_GUIDE, sources: QIBLA_SOURCES }),
  mosques: () => ({ title: MOSQUE_GUIDE_TXT.title, lead: MOSQUE_GUIDE_TXT.lead, sections: MOSQUE_GUIDE, sources: MOSQUE_SOURCES }),
  calendar: () => ({ sections: CAL_MONTHS_GUIDE, sources: CAL_SOURCES }),
  charity: () => ({ sections: CHARITY_GUIDE }),
  donate: () => ({ sections: DONATE_GUIDE }),
  duajournal: () => ({ sections: DUA_GUIDE }),
  zakat: () => {
    const sec = lessonSection('fiqh-faq', 'zakat')
    return sec ? { sections: [sec], lesson: 'fiqh-faq' } : null
  },
}
export const GUIDE_KEYS = Object.keys(GUIDES)

const G2 = makeGuideBodies({
  esc, shell, crumbs, facts, lessonBlock, pick, shortName, descFor, brandName, pathFor, cityList: (lang) => cityLinks(lang, null),
})
// Əlavə dillərdə (44) statik mətn yazılan alət səhifələri: mətni lüğətlə tam tərcümə olunur və axtarışda real tələbi var
// (Search Console, 2026-11…12). Dini mətnli səhifələr (namaz bələdçisi, dualar) orada ingiliscədir — statik yazılmır.
export const EXTRA_STATIC = ['calendar', 'qibla', 'mosques', 'names', 'hijri']

function guideBody(key, lang) {
  const g = GUIDES[key]()
  if (!g || !g.sections?.length) return ''
  const L = LANGS.includes(lang) ? ui(lang) : { sources: txt(BODY_UI.en.sources) }
  const lesson = g.lesson && LESSONS.find(l => l.slug === g.lesson)
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName(key, lang) }]) +
    `<header><h1>${esc(shortName(key, lang))}</h1><p class="seo-static__lead">${esc(descFor(key, lang))}</p></header>` +
    (key === 'calendar' ? G2.calendarTables(lang) : '') +
    (g.title ? `<h2>${esc(pick(g.title, lang))}</h2>` : '') +
    (g.lead ? `<p>${esc(pick(g.lead, lang))}</p>` : '') +
    g.sections.map(sec => `<section>${sec.title ? `<h2>${esc(pick(sec.title, lang))}</h2>` : ''}${(sec.blocks || []).map(b => lessonBlock(b, lang)).join('')}</section>`).join('') +
    (g.sources?.length ? `<h2>${esc(L.sources)}</h2><ul>${g.sources.map(r => `<li>${r.url ? `<a href="${esc(r.url)}" rel="noopener nofollow">${esc(pick(r.label, lang))}</a>` : esc(pick(r.label, lang))}</li>`).join('')}</ul>` : '') +
    (lesson ? `<p><a href="${pathFor('learn', lang, lesson.slug)}">${esc(pick(lesson.title, lang))}</a></p>` : ''),
  )
}

// ═══ Siyər (/seerah, 2026-11-27) — hadisələrin tam siyahısı (il, yer, mətn, mənbə) ═══
// Səhifənin özündə göstərilən eyni mətn (src/data/seerah.js); Quran istinadı oxuyucuya link.
// Hər hadisənin id-si (#ev-<id>) JSON-LD ItemList-in linkləri ilə eynidir (seerahItemList).
function seerahBody(lang) {
  const t = SEERAH_T[lang] || SEERAH_T.en
  const src = (s) => {
    const m = /^Quran (\d{1,3}):(\d{1,3})/.exec(s)
    const label = esc(localizeSource(s, lang))
    return m ? `<a href="${pathFor('quran', lang, Number(m[1]))}?a=${m[2]}">${label}</a>` : label
  }
  const item = (e) => {
    const y = yearText(e, t)
    return `<li id="ev-${e.id}"><h3>${esc(pick(e.title, lang))}</h3>` +
      `<p><strong>${esc(y.hijri)} · ${esc(y.ce)}</strong> — ${esc(pick(SEERAH_PLACES[e.place].name, lang))}${e.differ ? ` (${esc(t.differ)})` : ''}</p>` +
      `<p>${esc(pick(e.text, lang))}</p>` +
      `<p><small>${esc(t.source)}: ${e.src.map(src).join(' · ')}</small></p></li>`
  }
  const mk = SEERAH_EVENTS.filter(e => periodOf(e) === 'makkah')
  const md = SEERAH_EVENTS.filter(e => periodOf(e) === 'madinah')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('seerah', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.makkahPeriod)}</h2><ol>${mk.map(item).join('')}</ol></section>` +
    `<section><h2>${esc(t.madinahPeriod)}</h2><ol start="${mk.length + 1}">${md.map(item).join('')}</ol></section>` +
    `<p>${esc(t.note)}</p>` +
    `<p><a href="${pathFor('history', lang)}">${esc(shortName('history', lang))}</a> · <a href="${pathFor('holyplaces', lang)}">${esc(shortName('holyplaces', lang))}</a></p>`,
  )
}

/** JSON-LD: hadisələrin ItemList-i (WebPage.mainEntity) — yalnız prerender (scripts/prerender.mjs). */
export function seerahItemList(lang, canonical) {
  return {
    '@type': 'ItemList',
    name: (SEERAH_T[lang] || SEERAH_T.en).title,
    numberOfItems: SEERAH_EVENTS.length,
    itemListElement: SEERAH_EVENTS.map((e, i) => ({
      '@type': 'ListItem', position: i + 1, name: pick(e.title, lang), item: `${canonical}#ev-${e.id}`,
    })),
  }
}

// ═══ Nazil olma sırası (/quran-revelation-order, 2026-11-28) — 114 surə nazil olma sırası ilə ═══
// Səhifədəki eyni məlumat (data/surahRevelation.js — Quran.com cədvəli); hər surə oxuyucuya link.
function revelationOrderBody(lang) {
  const t = REV_T[lang] || REV_T.en
  const { meccan, medinan } = placeCounts()
  const item = (n) => {
    const s = REV_SURAHS[n - 1]
    const name = lang === 'ar' ? '' : (getSurahLocal(n, lang)?.name || s.latin)
    return `<li><a href="${pathFor('quran', lang, n)}"><span lang="ar" dir="rtl">${esc(s.ar)}</span>${name ? ` — ${esc(name)}` : ''}</a>` +
      ` (${n} · ${esc(ayahCountText(s.ayahs, lang))})</li>`
  }
  const mk = REVELATION_SEQ.filter(n => !REV_SURAHS[n - 1].medinan)
  const md = REVELATION_SEQ.filter(n => REV_SURAHS[n - 1].medinan)
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('quran', lang), href: pathFor('quran', lang) }, { name: shortName('revelationorder', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<p>${esc(t.tlSummary(meccan, medinan))}</p>` +
    `<section><h2>${esc(t.makkahPeriod)} — ${esc(t.nMeccan(mk.length))}</h2><ol>${mk.map(item).join('')}</ol></section>` +
    `<section><h2>${esc(t.madinahPeriod)} — ${esc(t.nMedinan(md.length))}</h2><ol start="${mk.length + 1}">${md.map(item).join('')}</ol></section>` +
    `<p>${esc(t.note)}</p><p><small>${esc(t.source)}</small></p>` +
    `<p><a href="${pathFor('quran', lang)}">${esc(shortName('quran', lang))}</a> · <a href="${pathFor('mushaf', lang)}">${esc(shortName('mushaf', lang))}</a></p>`,
  )
}

// ═══ Quran necə toplandı (/quran-history, 2026-11-28) — 6 mərhələ, sitatlar və mənbələr ═══
// Səhifədəki eyni mətn (src/data/quranCompilation.js); #step-<id> səhifədəki lövbərlərlə eynidir.
function quranHistoryBody(lang) {
  const t = QH_T[lang] || QH_T.en
  const src = (s) => {
    const r = parseQhSource(s)
    const label = esc(localizeSource(s, lang))
    if (r?.kind === 'quran') return `<a href="${pathFor('quran', lang, r.s)}?a=${r.a}">${label}</a>`
    if (r?.kind === 'bukhari') return `<a href="${bukhariLinks(r.n).sunnah}" rel="noopener">${label}</a>`
    return label
  }
  const quote = (q) => `<blockquote><p lang="ar" dir="rtl">«${esc(q.ar)}»</p><p><small>${esc(t.bukhari)} ${esc(String(parseQhSource(q.src)?.n || ''))}</small></p></blockquote>`
  const item = (s, i) => {
    let h = `<li id="step-${s.id}"><h2>${esc(t.stepOf(i + 1, QH_SCENES.length))}: ${esc(pick(s.title, lang))}</h2>`
    if (s.when) h += `<p><strong>${esc(pick(s.when, lang))}</strong></p>`
    h += `<p>${esc(pick(s.text, lang))}</p>`
    if (s.ayahs) h += `<blockquote><p lang="ar" dir="rtl">${s.ayahs.map(a => `${esc(a.ar)} ﴿${'٠١٢٣٤٥٦٧٨٩'[a.n]}﴾`).join(' ')}</p><p><small>${esc(t.quran)} 96:1–5</small></p></blockquote>`
    if (s.quotes) h += s.quotes.map(quote).join('')
    if (s.cities) h += `<p>${esc(t.cities)}: ${s.cities.map(c => esc(pick(QH_CITIES[c].name, lang))).join(', ')}. <small>${esc(t.citiesNote)}</small></p>`
    if (s.verse) h += `<blockquote><p lang="ar" dir="rtl">${esc(s.verse.ar)}</p>${lang !== 'ar' && s.verse.text[lang] ? `<p>${esc(s.verse.text[lang])}</p>` : ''}<p><small>${esc(t.quran)} ${esc(s.verse.ref)}</small></p></blockquote>`
    return h + `<p><small>${esc(t.source)}: ${s.src.map(src).join(' · ')}</small></p></li>`
  }
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('quran', lang), href: pathFor('quran', lang) }, { name: shortName('quranhistory', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<ol>${QH_SCENES.map(item).join('')}</ol>` +
    `<p>${esc(t.note)}</p>` +
    `<p><a href="${pathFor('quran', lang)}">${esc(shortName('quran', lang))}</a> · <a href="${pathFor('mushaf', lang)}">${esc(shortName('mushaf', lang))}</a> · <a href="${pathFor('seerah', lang)}">${esc(shortName('seerah', lang))}</a></p>`,
  )
}

// ═══ Quranda peyğəmbərlər (/quran-prophets, 2026-11-28) — 25 ad, say və ayə linkləri ═══
// Səhifədəki eyni məlumat (data/quranProphets.js — generator, Quranic Arabic Corpus); #<id> səhifədə seçimi açır.
function quranProphetsBody(lang) {
  const t = QP_T[lang] || QP_T.en
  const refs = (enc) => {
    const seen = new Set()
    return decodeLocations(enc).filter(([s, a]) => !seen.has(`${s}:${a}`) && seen.add(`${s}:${a}`))
      .map(([s, a]) => `<a href="${pathFor('quran', lang, s)}?a=${a}">${s}:${a}</a>`).join(' ')
  }
  const total = QURAN_PROPHETS.reduce((n, p) => n + p.count, 0)
  const item = (p) => {
    let h = `<li id="${p.id}"><h2><span lang="ar" dir="rtl">${esc(p.ar)}</span> — <a href="${pathFor('quranprophets', lang)}#${p.id}">${esc(pick(p.name, lang))}</a>: ${esc(t.mentioned(p.count))}</h2>`
    if (t.notes[p.id]) h += `<p><small>${esc(t.notes[p.id])}</small></p>`
    h += `<p>${refs(p.locs)}</p>`
    for (const v of p.variants || []) h += `<p><span lang="ar" dir="rtl">${esc(v.ar)}</span> — ${esc(t.names[v.id])}: ${esc(t.mentioned(v.count))}. ${refs(v.locs)}</p>`
    return h + '</li>'
  }
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('quran', lang), href: pathFor('quran', lang) }, { name: shortName('quranprophets', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<p>${esc(t.total(total))}</p>` +
    `<ol>${[...QURAN_PROPHETS].sort((a, b) => a.num - b.num).map(item).join('')}</ol>` +
    `<p><small>${esc(t.source)}</small></p><p><small>${esc(t.rule)}</small></p><p>${esc(t.note)}</p>` +
    `<p><a href="${pathFor('quran', lang)}">${esc(shortName('quran', lang))}</a> · <a href="${pathFor('quranroots', lang)}">${esc(shortName('quranroots', lang))}</a> · <a href="${pathFor('history', lang)}">${esc(shortName('history', lang))}</a></p>`,
  )
}

// ═══ Quranın ən çox işlənən sözləri (/quran-words, 2026-12-31) — səhifədəki siyahının ilk 100-ü ═══
// Məna yoxdur: o, səhifədə Quran.com-dan yüklənir (səhifə baytları ×50 dil üçün siyahı da 100 sözdür).
function quranWordsBody(lang) {
  const t = QWT[lang] || QWT.en
  const item = ([ar, tag, , n, at]) => {
    const [s, a] = at.split(':')
    return `<li><span lang="ar" dir="rtl">${esc(ar)}</span> — ${esc(t[tag])}, ${esc(t.times(n))} · <a href="${pathFor('quran', lang, Number(s))}?a=${a}">${s}:${a}</a></li>`
  }
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('quran', lang), href: pathFor('quran', lang) }, { name: shortName('quranwords', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<ol>${FREQ_WORDS.slice(0, 100).map(item).join('')}</ol>` +
    `<p>${esc(t.rule)}</p><p><small>${esc(t.source)}</small></p>` +
    relLinks(lang, ['quran', 'quranroots', 'arabic']),
  )
}

// ═══ Quranda adı keçən yerlər (/quran-places, 2026-12-23) — səhifədəki eyni yerlər, qeydlər və ayə keçidləri ═══
// Ərəbcə ayə mətni statik bloka yazılmır (səhifə baytları ×50 dil) — keçidlər Quran oxuyucusunadır.
function quranPlacesBody(lang) {
  const t = QPL_T[lang] || QPL_T.en
  const N = (o) => esc(o[lang] || o.en)
  const badge = (p) => (p.loc === 'exact' ? t.legendExact : p.loc === 'area' ? t.legendArea : t.noPin) + (p.disputed ? ` · ${t.legendDisputed}` : '')
  const refs = (rs) => rs.map(r => { const [s, a] = r.split(':'); return `<a href="${pathFor('quran', lang, Number(s))}?a=${a}">${r}</a>` }).join(' ')
  const item = (p) => `<li id="${p.id}"><h2>${N(p.name)} — ${esc(t.ayahs(placeRefs(p).length))}</h2><p><small>${esc(badge(p))}</small></p><p>${N(p.note)}</p>` +
    p.parts.map(x => `<p><span lang="ar" dir="rtl">${esc(x.ar)}</span>${x.name ? ` — ${N(partName(p, x))}` : ''}: ${refs(x.refs)}</p>`).join('') + '</li>'
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('quran', lang), href: pathFor('quran', lang) }, { name: shortName('quranplaces', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<ol>${QP_PLACES.map(item).join('')}</ol>` +
    `<p><small>${esc(t.method)}</small></p><p><small>${esc(t.mapNote)}</small></p>` +
    relLinks(lang, ['quran', 'quranprophets', 'history', 'architecture']),
  )
}

// ═══ Rabbanā duaları (/rabbana-duas, 2026-11-28) — səhifədəki eyni dualar ═══
// Ərəbcə hissə ayənin öz mətnindən (rabbanaSpans.gen.js), tərcümə — səhifədəki nəşr (bütün ayə);
// ərəbcədə tərcümə yoxdur. Hər dua Quran oxuyucusunda həmin ayəyə link; #d-<s>-<a> səhifədəki lövbərdir.
function rabbanaBody(lang) {
  const t = RB_T[lang] || RB_T.en
  const ed = lang !== 'ar' && EDITION[lang] ? edition(EDITION[lang]) : null
  const item = (it) => {
    const href = `${pathFor('quran', lang, it.s)}?a=${it.a}`
    const who = it.who && RB_WHO[it.who] ? (RB_WHO[it.who][lang] || RB_WHO[it.who].en) : ''
    const tr = ed ? trAyah(ed.ayahs[it.s - 1][it.a - 1], lang) : ''
    return `<li id="d-${it.s}-${it.a}"><p lang="ar" dir="rtl">${esc(it.ayah.slice(it.start, it.end))}</p>` +
      (who ? `<p><strong>${esc(t.who)}:</strong> ${esc(who)}</p>` : '') +
      (tr ? `<p>${esc(tr)}</p>` : '') +
      `<p><a href="${href}">${esc(rabbanaRef(it, lang))}</a></p></li>`
  }
  const by = ed ? (ed.edition?.name || ed.edition?.englishName || '') : ''
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('duas', lang), href: pathFor('duas', lang) }, { name: shortName('rabbana', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.listTitle)} — ${esc(t.nDuas(RABBANA_ITEMS.length))}</h2>` +
    (by ? `<p><small>${esc(t.trOf(by))}</small></p>` : '') +
    `<ol>${RABBANA_ITEMS.map(item).join('')}</ol></section>` +
    `<p>${esc(t.note)}</p><p><small>${esc(t.source)}</small></p>` +
    `<p><a href="${pathFor('duas', lang)}">${esc(shortName('duas', lang))}</a> · <a href="${pathFor('hisn', lang)}">${esc(shortName('hisn', lang))}</a> · <a href="${pathFor('quran', lang)}">${esc(shortName('quran', lang))}</a></p>`,
  )
}

// ═══ Sinus rübü (/sine-quadrant, 2026-11-28) — müvəqqitin aləti, əsrin addımları, tarix ═══
// Səhifədəki eyni yazılar (sineQuadrantText.js); şəhərə görə rəqəmlər yalnız klientdə (mount-dan sonra).
function sineQuadrantBody(lang) {
  const t = SQ_T[lang] || SQ_T.en
  const steps = [[t.s1t, ''], [t.s2t, ''], [t.s3t, t.s3k1], [t.s4t, t.s4]]
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('history', lang), href: pathFor('history', lang) }, { name: shortName('sinequadrant', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<ol>${steps.map(([h, x]) => `<li><strong>${esc(h)}</strong>${x ? ` — ${esc(x)}` : ''}</li>`).join('')}</ol>` +
    `<p><strong>${esc(t.ruleLabel)}:</strong></p><ul><li>${esc(t.rule1)}</li><li>${esc(t.rule2)}</li></ul>` +
    `<p dir="ltr"><code>${esc(t.formula)}</code></p>` +
    `<section><h2>${esc(t.histTitle)}</h2>${t.hist.map(p => `<p>${esc(p)}</p>`).join('')}</section>` +
    `<p><small>${esc(t.note)}</small></p>` +
    `<p><a href="${pathFor('prayer', lang)}">${esc(shortName('prayer', lang))}</a> · <a href="${pathFor('history', lang)}">${esc(shortName('history', lang))}</a> · <a href="${pathFor('domeacoustics', lang)}">${esc(shortName('domeacoustics', lang))}</a></p>`,
  )
}

// ═══ Günbəzin akustikası (/dome-acoustics, 2026-11-28) — üç məkan, əks-səda izahı ═══
function domeAcousticsBody(lang) {
  const t = DA_T[lang] || DA_T.en
  const num = (x) => String(x).replace('.', lang === 'en' || lang === 'ar' ? '.' : ',')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('history', lang), href: pathFor('history', lang) }, { name: shortName('domeacoustics', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<ul>${DA_SPACE_IDS.map(id => `<li><strong>${esc(t.spaces[id].name)}</strong> (${esc(t.rt(num(DA_SPACES[id].rt60)))}) — ${esc(t.spaces[id].desc)}</li>`).join('')}</ul>` +
    `<p>${esc(t.adhanNote)}</p>` +
    `<section><h2>${esc(t.explainTitle)}</h2>${t.explain.map(p => `<p>${esc(p)}</p>`).join('')}<h3>${esc(t.madeTitle)}</h3><p>${esc(t.made)}</p></section>` +
    `<p><small>${esc(t.source)}</small></p>` +
    `<p><a href="${pathFor('history', lang)}">${esc(shortName('history', lang))}</a> · <a href="${pathFor('sinequadrant', lang)}">${esc(shortName('sinequadrant', lang))}</a> · <a href="${pathFor('prayer', lang)}">${esc(shortName('prayer', lang))}</a></p>`,
  )
}

// ═══ 2026-11-29: Azanın səsi şəhərdə, Müqərnəs, Səbil, Əlyazma Quran, Kəbənin qapısı — səhifədəki eyni mətn ═══
const nameText = (obj) => Object.values(obj || {}).map(x => `<li><strong>${esc(x.name || x.title || '')}</strong>${x.when ? ` (${esc(x.when)})` : ''}${x.text ? ` — ${esc(x.text)}` : ''}</li>`).join('')
const histCrumbs = (lang, key) => crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('history', lang), href: pathFor('history', lang) }, { name: shortName(key, lang) }])
const relLinks = (lang, keys) => `<p>${keys.map(k => `<a href="${pathFor(k, lang)}">${esc(shortName(k, lang))}</a>`).join(' · ')}</p>`

function adhanReachBody(lang) {
  const t = AR_T[lang] || AR_T.en
  return shell(lang,
    histCrumbs(lang, 'adhanreach') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.modelTitle)}</h2>${t.model.map(p => `<p>${esc(p)}</p>`).join('')}<p><small>${esc(t.assumptions)}</small></p></section>` +
    `<section><h2>${esc(t.histTitle)}</h2>${t.notes.map((n, i) => `<h3>${esc(n.h)}</h3><p>${esc(n.p)}</p>${khSrc((AR_NOTE_SOURCES[i] || []).map(id => AR_SOURCES[id]).filter(Boolean), t.sourcesLabel)}`).join('')}</section>` +
    relLinks(lang, ['domeacoustics', 'spatialadhan', 'prayer', 'history']),
  )
}

// ═══ 2026-12-02: Azan qulaqlıqda, Qum saatı, Qumda yazı, Dənizin dərinliyi — səhifədəki eyni mətn ═══
function spatialAdhanBody(lang) {
  const t = SA_T[lang] || SA_T.en
  return shell(lang,
    histCrumbs(lang, 'spatialadhan') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    pp(t.how) + pp(t.adhanNote) +
    sec(t.modelTitle, t.model.map(pp).join('') + pp(t.source)) +
    relLinks(lang, ['adhanreach', 'domeacoustics', 'prayer']),
  )
}

function hourglassBody(lang) {
  const t = HG_T[lang] || HG_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('prayer', lang), href: pathFor('prayer', lang) }, { name: shortName('hourglass', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    pp(t.how) + sec(t.noteTitle, t.note.map(pp).join('')) +
    relLinks(lang, ['prayer', 'sinequadrant']),
  )
}

// Ərəbcə söz-saat: izah + sxem (saat dörd nümunəsi, ərəbcə və transliterasiya) — saat özü yalnız klientdə
function arabicClockBody(lang) {
  const t = AWC_T[lang] || AWC_T.en
  const rows = Array.from({ length: 12 }, (_, i) => {
    const a = arabicTime(4, i * 5)
    return `<li><span dir="ltr">4:${String(i * 5).padStart(2, '0')}</span> — <span lang="ar" dir="rtl">${esc(a.ar)}</span> (<span lang="ar-Latn">${esc(a.lat)}</span>)</li>`
  }).join('')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('arabic', lang), href: pathFor('arabic', lang) }, { name: shortName('arabicclock', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    pp(t.how) + sec(t.schemeTitle, pp(t.schemeLead) + `<ul>${rows}</ul>` + pp(t.note)) +
    relLinks(lang, ['arabic', 'prayer', 'hourglass']),
  )
}

// Hədislərin mənbələri: tərcümə (HadeethEnc.com + dillər/versiyalar), AI tərcüməsi, ərəbcə mətn, dərəcə, bölmələr, qayda
function hadithSourcesBody(lang) {
  const t = HSRC_T[lang] || HSRC_T.en
  const native = (c) => HSRC_CORE_NATIVE[c] || EXTRA_LANGS[c]?.name || c
  const dirL = (c) => (c === 'ar' ? 'rtl' : (EXTRA_LANGS[c]?.dir || 'ltr'))
  const ext = (href, text) => `<a href="${esc(href)}" rel="noopener">${esc(text)}</a>`
  const ul = (items) => `<ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
  const vers = Object.entries(HADITH_HE_VERSION).map(([c, v]) => `<li><span lang="${c}" dir="${dirL(c)}">${esc(native(c))}</span> — <span dir="ltr">${esc(t.ver)} ${esc(v)}</span></li>`).join('')
  const ai = [...MT_LANGS, ...MT2_LANGS].map(c => `<span lang="${c}" dir="${dirL(c)}">${esc(native(c))}</span>`).join(' · ')
  const secs = [['hadith', 'hadith'], ['library', 'hadithbooks'], ['enc', 'hadeethenc'], ['nawawi', 'nawawi40']]
    .map(([k, page]) => `<h3><a href="${pathFor(page, lang)}">${esc(t.sections[k].h)}</a></h3>${pp(t.sections[k].p)}`).join('')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('hadith', lang), href: pathFor('hadith', lang) }, { name: shortName('hadithsources', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` + pp(t.how) +
    sec(t.trH, `<p><strong>${esc(t.heName)}</strong></p>` + t.trP.map(pp).join('') + `<h3>${esc(t.termsH)}</h3>` + ul(t.terms) +
      `<p>${ext(HSRC_LINKS.he, t.open)} · ${ext(HSRC_LINKS.he, t.report)}</p>` + `<h3>${esc(t.verH)}</h3>` + pp(t.verLead) + `<ul>${vers}</ul>` + pp(t.arNote)) +
    sec(t.aiH, t.aiP.map(pp).join('') + `<h3>${esc(t.aiLangs)}</h3><p>${ai}</p>`) +
    sec(t.arH, t.arP.map(pp).join('') + `<p>${ext(HSRC_LINKS.fawaz, 'fawazahmed0/hadith-api')} · ${ext(HSRC_LINKS.unlicense, 'Unlicense')}</p>` +
      `<h3>${esc(t.editions)}</h3><p dir="ltr">${HSRC_EDITIONS.map(esc).join(' · ')}</p>` + `<h3>${esc(t.nawawiH)}</h3>` + pp(t.nawawiP) +
      `<ul>${NAWAWI_SOURCES.map(x => `<li>${ext(x.url, x.label)}</li>`).join('')}</ul>`) +
    sec(t.grH, pp(t.grLead) + `<ol>${t.grRules.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` + pp(t.grOther)) +
    sec(t.secH, secs) +
    sec(t.ruleH, t.ruleP.map(pp).join('')) +
    sec(t.reportH, pp(t.reportP) + `<p><a href="${pathFor('licenses', lang)}">${esc(t.licenses)}</a></p>`),
  )
}

function sandWritingBody(lang) {
  const t = SW_T[lang] || SW_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('sandwriting', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    pp(t.how) + pp(t.respect) + pp(t.privacy) +
    relLinks(lang, ['namecalligraphy', 'quotes', 'squarekufic']),
  )
}

// ═══ Adının həndəsi möhürü (/seal) — necə qurulur, məxfilik, «bəzəkdir, tilsim deyil» (möhür yalnız brauzerdə) ═══
function sealBody(lang) {
  const t = SEAL_T[lang] || SEAL_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('seal', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    pp(t.how) + pp(t.privacy) + pp(t.note) +
    sec(t.infTitle, pp(t.infLead)) +
    relLinks(lang, ['namecalligraphy', 'squarekufic', 'dhikr']),
  )
}

// Ayə və tərcümə JS-siz də görünür (səhifədəki eyni nəşr)
function seaDepthBody(lang) {
  const t = SEA_T[lang] || SEA_T.en
  const m = (n) => fmtMeters(n, lang)
  const zones = SEA_ZONES.map(z => `<li><strong>${esc(t.zones[z.id].name)}</strong> (${esc(t.range(m(z.from), m(z.to)))}) — ${esc(t.zones[z.id].text)}</li>`).join('')
  const [s, a] = SEA_REF.split(':').map(Number)
  const ed = lang !== 'ar' && EDITION[lang] ? edition(EDITION[lang]) : null
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('seadepth', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p><p>${esc(t.illustration)}</p></header>` +
    sec(t.descentTitle, `<ol>${zones}</ol>` + pp(t.scaleNote)) +
    sec(t.ayahTitle, `<blockquote><p lang="ar" dir="rtl">${esc(SEA_AR[SEA_REF])} ﴿${khArNum(a)}﴾</p>` +
      (ed ? `<p>${a}. ${esc(trAyah(ed.ayahs[s - 1][a - 1], lang))}</p><p><small>${esc(t.trOf(ed.edition?.name || ed.edition?.englishName || ''))}</small></p>` : '') +
      `<p><a href="${pathFor('quran', lang, s)}?a=${a}">${esc(khRange(SEA_REF, lang))}</a></p></blockquote>` + pp(t.ayahLead)) +
    sec(t.allSourcesTitle, khSrc(Object.values(SEA_SRC), t.sources)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['quran', 'mosquelamp']),
  )
}

function muqarnasBody(lang) {
  const t = MQ_T[lang] || MQ_T.en
  return shell(lang,
    histCrumbs(lang, 'muqarnas') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<p>${esc(t.styleNote)}</p>` +
    `<section><h2>${esc(t.histTitle)}</h2>${t.hist.map(h => `<p>${esc(h.p)}</p>`).join('')}</section>` +
    khSrc(MQ_SOURCES, t.sources) +
    relLinks(lang, ['history', 'domeacoustics', 'mosques']),
  )
}

function sebilBody(lang) {
  const t = SB_T[lang] || SB_T.en
  return shell(lang,
    histCrumbs(lang, 'sebil') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.partsTitle)}</h2><ol>${nameText(t.parts)}</ol></section>` +
    `<section><h2>${esc(t.waqfTitle)}</h2><p>${esc(t.waqfLead)}</p><ol>${nameText(t.waqf)}</ol></section>` +
    `<section><h2>${esc(t.mapTitle)}</h2><ul>${nameText(t.places)}</ul></section>` +
    `<section><h2>${esc(t.factsTitle)}</h2><ul>${Object.values(t.facts).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['history', 'domeacoustics', 'kiswa']),
  )
}

function manuscriptBody(lang) {
  const t = MS_T[lang] || MS_T.en
  return shell(lang,
    histCrumbs(lang, 'manuscript') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<ol>${nameText(t.steps)}</ol>` +
    `<section><h2>${esc(t.museumTitle)}</h2><p>${esc(t.museumLead)}</p><ul>${nameText(t.museum)}</ul></section>` +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['quranhistory', 'hilye', 'quran']),
  )
}

function kaabaDoorBody(lang) {
  const t = KD_T[lang] || KD_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('holyplaces', lang), href: pathFor('holyplaces', lang) }, { name: shortName('kaabadoor', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.partsTitle)}</h2><ol>${nameText(t.parts)}</ol><ul>${Object.values(t.facts).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` +
    `<section><h2>${esc(t.doorsTitle)}</h2><p>${esc(t.doorsLead)}</p><ol>${nameText(t.doors)}</ol></section>` +
    `<section><h2>${esc(t.keyTitle)}</h2><p>${esc(t.keyLead)}</p><ol>${nameText(t.keepers)}</ol><ul>${Object.values(t.keyFacts).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['kiswa', 'holyplaces', 'seerah']),
  )
}

// ═══ 2026-11-29b: Zəmzəm, qəndil, çahar bağ, karvansara, hamam, mehrab, minbər — səhifədəki eyni mətn ═══
const vals = (o) => `<ul>${Object.values(o || {}).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
const sec = (title, inner) => (title ? `<section><h2>${esc(title)}</h2>${inner}</section>` : '')
const pp = (x) => (x ? `<p>${esc(x)}</p>` : '')

function zamzamBody(lang) {
  const t = ZZ_T[lang] || ZZ_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('holyplaces', lang), href: pathFor('holyplaces', lang) }, { name: shortName('zamzam', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.partsTitle, `<ol>${nameText(t.parts)}</ol>`) +
    sec(t.supplyTitle, pp(t.supplyLead) + `<ol>${nameText(t.supply)}</ol>`) +
    sec(t.histTitle, pp(t.histLead) + `<ol>${nameText(t.history || t.hist)}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['holyplaces', 'kaabadoor', 'hajjguide']),
  )
}

function mosqueLampBody(lang) {
  const t = ML_T[lang] || ML_T.en
  return shell(lang,
    histCrumbs(lang, 'mosquelamp') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.stepsTitle, `<ol>${nameText(t.steps)}</ol>`) +
    sec(t.verseTitle, pp(t.verseLead) + `<blockquote><p lang="ar" dir="rtl">${esc(ML_AR['24:35'])} ﴿${khArNum(35)}﴾</p><p><a href="${pathFor('quran', lang, 24)}?a=35">${esc(khRange('24:35', lang))}</a></p></blockquote>` + pp(t.verseBeginning) + pp(t.verseOther)) +
    sec(t.lampsTitle, pp(t.lampsLead) + `<ol>${nameText(t.lamps)}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['history', 'muqarnas', 'manuscript']),
  )
}

function charbaghBody(lang) {
  const t = CB_T[lang] || CB_T.en
  const presets = CB_PRESETS.map(p => { const x = t.presets[p.id]; return `<li><strong>${esc(x.name)}</strong> (${esc(x.place)}) — ${esc(x.text)} ${esc(x.note || '')}${khSrc(p.src.map(id => CB_SRC[id]).filter(Boolean), t.sources)}</li>` }).join('')
  return shell(lang,
    histCrumbs(lang, 'charbagh') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.presetsTitle, `<ul>${presets}</ul>`) +
    sec(t.qanatTitle, pp(t.qanatLead) + `<ol>${nameText(t.qanat)}</ol>`) +
    sec(t.histTitle, pp(t.histLead) + `<ol>${nameText(t.hist)}</ol>`) +
    sec(t.paradiseTitle, pp(t.paradiseText) + khSrc(CB_PARADISE.src.map(id => CB_SRC[id]).filter(Boolean), t.sources)) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['history', 'sebil', 'muqarnas']),
  )
}

function caravanseraiBody(lang) {
  const t = CV_T[lang] || CV_T.en
  return shell(lang,
    histCrumbs(lang, 'caravanserai') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.routeTitle, pp(t.routeLead) + `<ol>${nameText(t.stops)}</ol><p><small>${esc(t.straight || '')} ${esc(t.model || '')}</small></p>`) +
    sec(t.planTitle, `<h3>${esc(t.variants.seljuk)}</h3><ol>${nameText(t.plan.seljuk)}</ol><h3>${esc(t.variants.safavid)}</h3><ol>${nameText(t.plan.safavid)}</ol>`) +
    sec(t.waqfTitle, pp(t.waqfLead) + vals(t.waqf)) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['history', 'sebil', 'hammam']),
  )
}

// ═══ Usturlab (/astrolabe) — hissələr, addım-addım tapşırıq, zöhr/əsr tarixi, ulduz adları, tarix, muzeylər ═══
function astrolabeBody(lang) {
  const t = AS_T[lang] || AS_T.en
  const parts = AS_PARTS.map(id => `<li><strong>${esc(t.parts[id].name)}</strong> — ${esc(t.parts[id].text)}</li>`).join('')
  const steps = [t.g1t, t.g2t, t.g3t].map(s => `<li>${esc(s)}</li>`).join('')
  const stars = AS_STARS.map(s => `<li><span lang="ar" dir="rtl">${esc(s.ar)}</span>${lang === 'ar' ? '' : ` — ${esc(t.starTr[s.id])}`} (<span lang="en">${esc(s.intl)}</span>)</li>`).join('')
  const hist = AS_HISTORY.map(h => `<li><strong>${esc(t.hist[h.id].name)}</strong>${/\d/.test(h.years) ? ` (${esc(h.years)})` : ''} — ${esc(t.hist[h.id].text)}${khSrc(asSrcList(h.src), t.sources)}</li>`).join('')
  const mus = AS_MUSEUM.map(x => `<li><strong>${esc(t.museum[x.id].name)}</strong> (${esc(t.museum[x.id].place)}; ${esc(t.museums[x.museum])}) — ${esc(t.museum[x.id].text)}${khSrc(asSrcList(x.src), t.sources)}</li>`).join('')
  return shell(lang,
    histCrumbs(lang, 'astrolabe') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.partsTitle, `<ul>${parts}</ul>`) +
    sec(t.modes.guided, pp(t.task(t.dateOf(0, 15))) + `<ol>${steps}</ol>`) +
    sec(t.modes.prayer, pp(t.prLead) + pp(t.prViews) + pp(t.prSolar)) +
    sec(t.starsTitle, pp(t.starsLead) + `<ul>${stars}</ul>`) +
    sec(t.histTitle, `<ul>${hist}</ul>`) +
    sec(t.museumTitle, pp(t.museumLead) + `<ul>${mus}</ul>`) +
    sec(t.allSourcesTitle, khSrc(Object.values(AS_SRC), t.sources)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['sinequadrant', 'prayer', 'history', 'qibla']),
  )
}

// ═══ Kvadrat kufi qurucusu (/square-kufic) — bənnai izahı, tarixi yerlər (qurucu yalnız brauzerdə) ═══
function squareKuficBody(lang) {
  const t = KF_T[lang] || KF_T.en
  const about = KF_ABOUT.map(a => `<li>${esc(t.about[a.id])}${khSrc(kfSrcList(a.src), t.sources)}</li>`).join('')
  const places = KF_PLACES.map(p => `<li><strong>${esc(t.places[p.id].name)}</strong> (${esc(p.years)}) — ${esc(t.places[p.id].text)}${khSrc(kfSrcList(p.src), t.sources)}</li>`).join('')
  return shell(lang,
    histCrumbs(lang, 'squarekufic') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.editorTitle, pp(t.how) + pp(t.schematic)) +
    sec(t.aboutTitle, `<ul>${about}</ul>`) +
    sec(t.placesTitle, `<ol>${places}</ol>`) +
    sec(t.allSourcesTitle, khSrc(Object.values(KF_SRC), t.sources)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['namecalligraphy', 'quotes', 'muqarnas']),
  )
}

function hammamBody(lang) {
  const t = HM_T[lang] || HM_T.en
  const parts = HM_PARTS.map(p => `<li><strong>${esc(t.parts[p.id].name)}</strong> (<span lang="tr">${esc(p.term)}</span>) — ${esc(t.parts[p.id].text)}</li>`).join('')
  return shell(lang,
    histCrumbs(lang, 'hammam') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.partsTitle, `<ol>${parts}</ol><p><small>${esc(t.schematic || '')}</small></p>`) +
    sec(t.examplesTitle, `<ul>${nameText(t.examples)}</ul>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['caravanserai', 'sebil', 'domeacoustics']),
  )
}

// ═══ Dörd 3D səhifə (components/space3d): kainat, Kordova, dairəvi Bağdad, günbəzin altı — səhifədəki eyni mətn ═══
const SPACE3D = {
  universetokaaba: { T: UV_T, list: (t) => `<ol>${nameText(t.stages)}</ol>`, rel: ['qibla', 'holyplaces'] },
  cordoba: { T: CORD_T, list: (t) => `<ol>${nameText(t.phases)}</ol>`, rel: ['history', 'mihrab', 'muqarnas'] },
  roundcity: { T: RC_T, list: (t) => `<ol>${nameText(t.steps)}</ol><ul>${nameText(t.gates)}</ul>`, rel: ['baytalhikma', 'history', 'caravanserai'] },
  underdome: { T: UD_T, list: (t) => `<ul>${nameText(t.domes)}</ul>`, rel: ['domeacoustics', 'muqarnas', 'minbar'] },
}
function space3dBody(lang, key) {
  const { T, list, rel } = SPACE3D[key], t = T[lang] || T.en
  return shell(lang,
    histCrumbs(lang, key) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.exploreTitle, list(t) + vals(t.facts) + `<p><small>${esc(t.schematic)}</small></p>`) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, rel),
  )
}

function badgirBody(lang) {
  const t = BG_T[lang] || BG_T.en
  return shell(lang,
    histCrumbs(lang, 'badgir') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.exploreTitle, vals(t.flow) + `<p>${esc(t.nightExtra)}</p><p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.typesTitle, `<ul>${nameText(t.types)}</ul>`) +
    sec(t.abTitle, `<p>${esc(t.abLead)}</p><ol>${nameText(t.ab)}</ol>`) +
    sec(t.examplesTitle, `<ul>${nameText(t.examples)}</ul>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['charbagh', 'hammam', 'caravanserai']),
  )
}

// ═══ Su saatı, Nəştifan, Mostar — səhifədəki eyni mətn ═══
function waterClockBody(lang) {
  const t = WC_T[lang] || WC_T.en
  return shell(lang,
    histCrumbs(lang, 'waterclock') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.labTitle, `<p>${esc(t.valveOn)} ${esc(t.valveOff)}</p><p><small>${esc(t.schematic)} ${esc(t.model)}</small></p>`) +
    sec(t.partsTitle, `<ol>${nameText(t.parts)}</ol>`) +
    sec(t.othersTitle, `<ul>${nameText(t.others)}</ul>`) +
    sec(t.factsTitle, vals(t.facts)) +
    sec(t.allSourcesTitle, khSrc(Object.values(WC_SRC), t.sources)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['history', 'astrolabe', 'nashtifan']),
  )
}

function nashtifanBody(lang) {
  const t = NS_T[lang] || NS_T.en
  return shell(lang,
    histCrumbs(lang, 'nashtifan') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.labTitle, vals(t.status) + `<p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.partsTitle, `<ol>${nameText(t.parts)}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    sec(t.allSourcesTitle, khSrc(Object.values(NS_SRC), t.sources)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['badgir', 'waterclock', 'charbagh']),
  )
}

// ═══ İslam memarlığı (/architecture, 2026-12-22) — xəritədəki/zaman xəttindəki səhifələr, səhifədə yazılan tarixlə ═══
function architectureBody(lang) {
  const t = ARCH_T[lang] || ARCH_T.en
  const place = (it) => esc(ARCH_PLACES[it.place].name[lang] || ARCH_PLACES[it.place].name.en)
  const link = (it) => `<a href="${pathFor(it.page, lang)}">${esc(shortName(it.page, lang))}</a>`
  return shell(lang,
    histCrumbs(lang, 'architecture') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.timelineTitle, `<p>${esc(t.timelineLead)}</p><ol>${timelineLayout().items.map(it => `<li><strong>${esc(it.when)}</strong> — ${link(it)} (${place(it)})</li>`).join('')}</ol>`) +
    sec(t.undatedTitle, `<ul>${ARCH_ITEMS.filter(it => yearOf(it) == null).map(it => `<li>${link(it)} (${place(it)})</li>`).join('')}</ul>`) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['history', 'holyplaces', 'mosques', 'quranplaces']),
  )
}

function mostarBridgeBody(lang) {
  const t = MOST_T[lang] || MOST_T.en
  return shell(lang,
    histCrumbs(lang, 'mostarbridge') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.buildTitle, `<p>${esc(t.buildLead)} ${esc(t.forcesText)}</p><p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.howTitle, `<ol>${nameText(t.hows)}</ol>`) +
    sec(t.histTitle, `<ol>${MOST_HISTORY.map(x => `<li><strong>${x.year}</strong> — ${esc(t.history[x.id])}</li>`).join('')}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    sec(t.allSourcesTitle, khSrc(Object.values(MOST_SRC), t.sources)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['caravanserai', 'muqarnas', 'sebil']),
  )
}

function ulughBegBody(lang) {
  const t = UB_T[lang] || UB_T.en
  return shell(lang,
    histCrumbs(lang, 'ulughbeg') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.labTitle, pp(t.twoText) + pp(t.rising) + pp(t.falling) + `<p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.arcFactsTitle, vals(t.arcFacts)) +
    sec(t.zijTitle, pp(t.zijLead) + vals(t.zij)) +
    sec(t.histTitle, `<ul>${nameText(t.hist)}</ul>`) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['astrolabe', 'sinequadrant', 'silkroad']),
  )
}

function silkRoadBody(lang) {
  const t = SR_T[lang] || SR_T.en
  return shell(lang,
    histCrumbs(lang, 'silkroad') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.mapTitle, `<ul>${nameText(t.routes)}</ul><p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.placesTitle, `<ul>${nameText(t.places)}</ul>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['caravanserai', 'baytalhikma', 'ulughbeg', 'history']),
  )
}

function makkahThenNowBody(lang) {
  const t = MTN_T[lang] || MTN_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('holyplaces', lang), href: pathFor('holyplaces', lang) }, { name: shortName('makkahthennow', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.sliderTitle, pp(t.viewpoint)) +
    sec(t.marksTitle, `<ul>${nameText(t.marks)}</ul>`) +
    sec(t.changesTitle, vals(t.changes)) +
    sec(t.photosTitle, vals(t.photos)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['holyplaces', 'kaabadoor', 'zamzam', 'nabawiexpansion']),
  )
}

// ═══ Məscidül-Haram sənin şəhərinin üstündə (/haram-scale) — izah, kontur qeydi, məxfilik (xəritə yalnız brauzerdə) ═══
function haramScaleBody(lang) {
  const t = HS_T[lang] || HS_T.en
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('holyplaces', lang), href: pathFor('holyplaces', lang) }, { name: shortName('haramscale', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    pp(t.how) + pp(t.outlineNote) + pp(t.kaabaNote) + pp(t.privacy) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['holyplaces', 'makkahthennow', 'qibla']),
  )
}

function earthenMosquesBody(lang) {
  const t = EM_T[lang] || EM_T.en
  return shell(lang,
    histCrumbs(lang, 'earthenmosques') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.labTitle, `<ol>${nameText(t.steps.build)}</ol><p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.modes.year, `<ol>${nameText(t.steps.year)}</ol>`) +
    sec(t.modes.heat, `<ul>${nameText(t.steps.heat)}</ul>`) +
    sec(t.mosquesTitle, `<ul>${nameText(t.mosques)}</ul>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['badgir', 'mihrab', 'manuscript', 'history']),
  )
}

function hejazRailwayBody(lang) {
  const t = HJ_T[lang] || HJ_T.en
  const st = HJ_STATIONS.map(s => `<li><strong>${esc(t.stations[s.id].name)}</strong>${s.year ? ` (${s.year})` : ''} — ${esc(t.stations[s.id].text)}</li>`).join('')
  return shell(lang,
    histCrumbs(lang, 'hejazrailway') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.mapTitle, vals(t.years) + `<p><small>${esc(t.schematic)}</small></p>`) +
    sec(t.stationsTitle, `<ol>${st}</ol>`) +
    sec(t.compareTitle, `<p>${esc(t.caravanLabel)}: ${esc(t.caravanValue)} · ${esc(t.trainLabel)}: ${esc(t.trainValue)}</p><p>${esc(t.compareNote)}</p><p>${esc(t.fareText)}</p>`) +
    sec(t.factsTitle, vals(t.facts)) +
    sec(t.todayTitle, `<ul>${nameText(t.today)}</ul>`) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['caravanserai', 'history', 'holyplaces']),
  )
}

function mihrabBody(lang) {
  const t = MH_T[lang] || MH_T.en
  return shell(lang,
    histCrumbs(lang, 'mihrab') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.buildTitle, `<ol>${nameText(t.steps)}</ol><ul>${nameText(t.styles)}</ul>`) +
    sec(t.methodsTitle, pp(t.methodsLead) + `<ul>${nameText(t.methods)}</ul><p><small>${esc(t.approxNote || '')}</small></p>`) +
    sec(t.casesTitle, pp(t.casesLead) + `<ul>${nameText(t.cases)}</ul>` + pp(t.casesNote)) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['qibla', 'sinequadrant', 'minbar', 'muqarnas']),
  )
}

function minbarBody(lang) {
  const t = MB_T[lang] || MB_T.en
  return shell(lang,
    histCrumbs(lang, 'minbar') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.climbTitle, `<ul>${nameText(t.forms)}</ul>`) +
    sec(t.kTitle, pp(t.kText) + pp(t.kMet) + (t.kTypesTitle ? `<h3>${esc(t.kTypesTitle)}</h3><ol>${nameText(t.kTypes)}</ol>` : '') + pp(t.kTypesNote)) +
    sec(t.histTitle, `<ol>${nameText(t.hist)}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['mihrab', 'muqarnas', 'domeacoustics']),
  )
}

function bimaristanBody(lang) {
  const t = BM_T[lang] || BM_T.en
  return shell(lang,
    histCrumbs(lang, 'bimaristan') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    ['nuri', 'mansuri'].map(k => `<section><h2>${esc(t.hosp[k].name)}</h2><p>${esc(t.hosp[k].text)}</p><ol>${nameText(t.zones[k])}</ol></section>`).join('') +
    sec(t.waqfTitle, pp(t.waqfLead) + `<ol>${nameText(t.waqf)}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` + relLinks(lang, ['history', 'baytalhikma', 'sebil']),
  )
}

function baytAlHikmaBody(lang) {
  const t = BH_T[lang] || BH_T.en
  return shell(lang,
    histCrumbs(lang, 'baytalhikma') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.mapTitle, `<ol>${nameText(t.paths)}</ol>`) +
    sec(t.debateTitle, pp(t.debateLead) + `<ul>${nameText(t.debate)}</ul>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` + relLinks(lang, ['history', 'bimaristan', 'manuscript']),
  )
}

// ═══ Qübbətüs-Səxra (/dome-of-the-rock), 2026-11-30 — səhifədəki eyni mətn (drText.js) ═══
function domeOfTheRockBody(lang) {
  const t = DR_T[lang] || DR_T.en
  return shell(lang,
    histCrumbs(lang, 'domeoftherock') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.buildTitle, `<ol>${nameText(t.steps)}</ol>` + pp(t.ratioNote)) +
    sec(t.aqsaTitle, pp(t.aqsaText)) +
    sec(t.histTitle, pp(t.histLead) + `<ol>${nameText(t.hist)}</ol>`) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` + relLinks(lang, ['holyplaces', 'nabawiexpansion', 'mihrab', 'domeacoustics']),
  )
}

// ═══ Məscidi-Nəbəvinin genişlənməsi (/nabawi-expansions), 2026-11-30 — dövrlər sahə ilə (nxText.js + nxData.js) ═══
function nabawiExpansionBody(lang) {
  const t = NX_T[lang] || NX_T.en
  const eras = NX_ERAS.map(e => {
    const x = t.eras[e.id]
    return `<li><strong>${esc(x.name)}</strong> (${esc(x.when)}) — ${esc(t.area(fmtNum(e.area, lang)))}. ${esc(x.text)}</li>`
  }).join('')
  return shell(lang,
    histCrumbs(lang, 'nabawiexpansion') +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.planTitle, `<ol>${eras}</ol>` + pp(t.schematic)) +
    sec(t.rawdahTitle, pp(t.rawdahText)) +
    sec(t.factsTitle, vals(t.facts)) +
    `<p><small>${esc(t.note)}</small></p>` + relLinks(lang, ['holyplaces', 'minbar', 'mihrab', 'domeoftherock']),
  )
}

// ═══ Tövhid (/tawheed), 2026-11-29 — səhifədəki eyni mətn; ayələr saytın Osmani mətni (tawheedAyahs.gen.js)
// + səhifədəki tərcümə nəşri (ərəbcədə tərcümə yoxdur); hədis — yalnız istinad (kitabxanaya keçid) ═══
function twAyahs(range, lang, t) {
  const refs = expandRange(range)
  const ed = lang !== 'ar' && EDITION[lang] ? edition(EDITION[lang]) : null
  const [s, a] = refs[0].split(':').map(Number)
  const ar = refs.map(r => `${esc(TW_AR[r])} ﴿${khArNum(r.split(':')[1])}﴾`).join(' ')
  const tr = ed ? refs.map(r => { const [ss, aa] = r.split(':').map(Number); return `${aa}. ${esc(trAyah(ed.ayahs[ss - 1][aa - 1], lang))}` }).join(' ') : ''
  const by = ed ? (ed.edition?.name || ed.edition?.englishName || '') : ''
  return `<blockquote><p lang="ar" dir="rtl">${ar}</p>${tr ? `<p>${tr}</p><p><small>${esc(t.trOf(by))}</small></p>` : ''}` +
    `<p><a href="${pathFor('quran', lang, s)}?a=${a}">${esc(khRange(range, lang))}</a></p></blockquote>`
}
function tawheedBody(lang) {
  const t = TW_T[lang] || TW_T.en
  const lib = pathFor('hadithbooks', lang)
  const hLinks = (ids) => ids.map(id => { const h = TW_HADITH[id]; return `<a href="${lib}#${h.book}/${h.sec}/${h.n}">${esc(localizeSource(h.label, lang))}</a>` }).join(', ')
  const kinds = TW_KINDS.map(k => { const x = t.kinds[k.id]; return `<section><h3><span lang="ar" dir="rtl">${esc(k.ar)}</span> — ${esc(x.name)}</h3>` +
    `<p><strong>${esc(t.lbl.def)}:</strong> ${esc(x.def)}</p><ul>${x.inc.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` +
    `<p><strong>${esc(t.lbl.opp)}:</strong> ${esc(x.opp)}</p><p><strong>${esc(t.lbl.note)}:</strong> ${esc(x.note)}</p>` +
    k.refs.map(r => twAyahs(r, lang, t)).join('') + `</section>` }).join('')
  const conds = TW_CONDS.map(c => { const x = t.conds[c.id]; return `<li><strong><span lang="ar" dir="rtl">${esc(c.ar)}</span> — ${esc(x.name)}</strong>` +
    `${c.extra ? ` (${esc(t.clbl.extra)})` : ''}: ${esc(x.text)}${x.opp ? ` ${esc(t.clbl.opp)}: ${esc(x.opp)}.` : ''}` +
    `${c.hadith.length ? ` ${esc(t.clbl.hadith)}: ${hLinks(c.hadith)}.` : ''}${twAyahs(c.ref, lang, t)}</li>` }).join('')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('tawheed', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.kindsTitle, pp(t.kindsLead) + kinds + `<h3>${esc(t.allThreeTitle)}</h3>` + pp(t.allThree) + twAyahs(TW_ALL_THREE, lang, t)) +
    sec(t.meaningTitle, pp(t.meaningLead) + `<p><strong>${esc(t.rightH)}:</strong> <span lang="ar" dir="rtl">لَا مَعْبُودَ بِحَقٍّ إِلَّا ٱللَّهُ</span>${lang !== 'ar' ? ` — ${esc(t.right)}` : ''}</p>` +
      `<p><strong>${esc(t.wrongH)}</strong> ${esc(t.wrong)}</p>` + pp(t.meaningEv) + TW_MEANING.refs.map(r => twAyahs(r, lang, t)).join('')) +
    sec(t.nafyTitle, `<p lang="ar" dir="rtl">${esc(KALIMA_FULL)}</p>` + pp(t.nafyLead) +
      `<ul>${['all', 'nafy', 'ithbat'].map(k => `<li><strong>${esc(t.parts[k].h)}:</strong> ${esc(t.parts[k].text)}</li>`).join('')}</ul>` +
      `<h3>${esc(t.nafyEvTitle)}</h3>` + TW_NAFY.refs.map(r => pp(t.nafyEv[r]) + twAyahs(r, lang, t)).join('')) +
    sec(t.condsTitle, pp(t.condsLead) + pp(t.countNote) + `<ol>${conds}</ol>` + pp(t.ibnBazNote) + pp(t.hadithNote)) +
    sec(t.linksTitle, `<ul>${TW_LESSONS.map(sl => `<li><a href="${pathFor('learn', lang, sl)}">${esc(t.lessons[sl].title)}</a> — ${esc(t.lessons[sl].text)}</li>`).join('')}</ul>`) +
    sec(t.allSourcesTitle, `<ul>${Object.values(TW_SRC).map(x => `<li><a href="${esc(x.url)}" rel="noopener"><bdi lang="${x.lang}">${esc(x.label)}</bdi></a></li>`).join('')}</ul>`) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['names', 'quranprophets', 'newmuslim', 'glossary']),
  )
}

// ═══ İslam, İman, İhsan (/islam-iman-ihsan), 2026-11-29 — səhifədəki eyni mətn; ayələr saytın Osmani mətni
// (deenAyahs.gen.js) + səhifədəki tərcümə nəşri (ərəbcədə tərcümə yoxdur); hədis — yalnız istinad ═══
function dlAyahs(range, lang, t) {
  const refs = expandRange(range)
  const ed = lang !== 'ar' && EDITION[lang] ? edition(EDITION[lang]) : null
  const [s, a] = refs[0].split(':').map(Number)
  const ar = refs.map(r => `${esc(DL_AR[r])} ﴿${khArNum(r.split(':')[1])}﴾`).join(' ')
  const tr = ed ? refs.map(r => { const [ss, aa] = r.split(':').map(Number); return `${aa}. ${esc(trAyah(ed.ayahs[ss - 1][aa - 1], lang))}` }).join(' ') : ''
  const by = ed ? (ed.edition?.name || ed.edition?.englishName || '') : ''
  return `<blockquote><p lang="ar" dir="rtl">${ar}</p>${tr ? `<p>${tr}</p><p><small>${esc(t.trOf(by))}</small></p>` : ''}` +
    `<p><a href="${pathFor('quran', lang, s)}?a=${a}">${esc(khRange(range, lang))}</a></p></blockquote>`
}
function deenBody(lang) {
  const t = DL_T[lang] || DL_T.en
  const lib = pathFor('hadithbooks', lang)
  const hLinks = (ids) => ids.map(id => { const h = DL_HADITH[id]; return `<a href="${lib}#${h.book}/${h.sec}/${h.n}">${esc(localizeSource(h.label, lang))}</a>` }).join(', ')
  const levels = DL_LEVELS.map(l => { const x = t.levels[l.id]; return `<section><h3>${esc(x.name)} — <span lang="ar" dir="rtl">${esc(l.ar)}</span> (${esc(x.count)})</h3>` +
    `<p><strong>${esc(x.short)}.</strong> ${esc(x.text)}</p>` + l.refs.map(r => dlAyahs(r, lang, t)).join('') + `</section>` }).join('')
  const pillars = (items, texts) => `<ol>${items.map(p => `<li><strong><span lang="ar" dir="rtl">${esc(p.ar)}</span> — ${esc(texts[p.id].name)}</strong>: ${esc(texts[p.id].text)}${dlAyahs(p.ref, lang, t)}</li>`).join('')}</ol>`
  const degrees = DL_IHSAN.map(d => `<li><strong><span lang="ar" dir="rtl">${esc(d.ar)}</span> — ${esc(t.degrees[d.id].name)}</strong>: ${esc(t.degrees[d.id].text)}${d.refs.map(r => dlAyahs(r, lang, t)).join('')}</li>`).join('')
  const modes = ['apart', 'together'].map(m => `<h3>${esc(t.relModes[m].btn)}: ${esc(t.relModes[m].h)}</h3>` + pp(t.relModes[m].text) +
    DL_RELATION[m].refs.map(r => dlAyahs(r, lang, t)).join('') + `<p>${esc(t.clbl.hadith)}: ${hLinks(DL_RELATION[m].hadith)}</p>`).join('')
  const scholars = ['ibnRajab', 'ibnBaz', 'ibnUthaymin'].map(k => `<li><strong>${esc(t.scholars[k].who)}:</strong> ${esc(t.scholars[k].text)}</li>`).join('')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('deenlevels', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    sec(t.jibrilTitle, pp(t.jibrilLead) + `<p>${esc(t.jibrilUmar)}: ${hLinks(DL_JIBRIL.umar)}. ${esc(t.jibrilAbu)}: ${hLinks(DL_JIBRIL.abuHurayrah)}.</p>` +
      `<p><a href="${pathFor('learn', lang, 'usul-ath-thalatha')}">${esc(t.jibrilLesson)}</a></p>`) +
    sec(t.levelsTitle, pp(t.levelsLead) + levels + pp(t.circleNote)) +
    sec(t.islamTitle, pp(t.islamLead) + `<p>${esc(t.islamHadith)}: ${hLinks(DL_ISLAM_HADITH)}</p>` + pillars(DL_ISLAM, t.pillars)) +
    sec(t.imanTitle, pp(t.imanLead) + pp(t.imanNote) + pillars(DL_IMAN, t.imanPillars)) +
    sec(t.ihsanTitle, pp(t.ihsanLead) + `<ol>${degrees}</ol>` + pp(t.ihsanEv) + pp(t.ihsanAlone)) +
    sec(t.relTitle, pp(t.relLead) + modes + pp(t.relNote) + `<h3>${esc(t.scholarsTitle)}</h3><ul>${scholars}</ul>` +
      `<p><strong>${esc(t.talazumH)}.</strong> ${esc(t.talazum)}</p>` + pp(t.differ) + pp(t.hadithNote)) +
    sec(t.linksTitle, `<ul>${DL_LESSONS.map(sl => `<li><a href="${pathFor('learn', lang, sl)}">${esc(t.lessons[sl].title)}</a> — ${esc(t.lessons[sl].text)}</li>`).join('')}` +
      `<li><a href="${pathFor('tawheed', lang)}">${esc(t.tawheed.title)}</a> — ${esc(t.tawheed.text)}</li></ul>`) +
    sec(t.allSourcesTitle, `<ul>${Object.values(DL_SRC).map(x => `<li><a href="${esc(x.url)}" rel="noopener"><bdi lang="${x.lang}">${esc(x.label)}</bdi></a></li>`).join('')}</ul>`) +
    `<p><small>${esc(t.note)}</small></p>` +
    relLinks(lang, ['tawheed', 'newmuslim', 'prayerguide', 'glossary']),
  )
}

// ═══ Kisva yaxından (/kiswa) və Hilyə-i Şərif (/hilye), 2026-11-28 — səhifədəki eyni mətn ═══
// Ayələr: saytın Osmani mətni (kiswaHilyeAyahs.gen.js) + səhifədəki tərcümə nəşri; ərəbcədə tərcümə yoxdur.
// Kisvada ayələr yalnız künc panellərində və TARİXİ muzey nümunələrində; mənbələr linkli.
function khSrc(items, title) {
  return `<p><small>${esc(title)}: ${items.map(x => (x.url ? `<a href="${esc(x.url)}" rel="noopener">${esc(x.label)}</a>` : esc(x.label))).join(' · ')}</small></p>`
}
function khAyahs(range, lang, t) {
  const refs = expandRange(range)
  const ed = lang !== 'ar' && EDITION[lang] ? edition(EDITION[lang]) : null
  const [s, a] = refs[0].split(':').map(Number)
  const ar = refs.map(r => `${esc(KH_AR[r])} ﴿${khArNum(r.split(':')[1])}﴾`).join(' ')
  const tr = ed ? refs.map(r => { const [ss, aa] = r.split(':').map(Number); return `${aa}. ${esc(trAyah(ed.ayahs[ss - 1][aa - 1], lang))}` }).join(' ') : ''
  const by = ed ? (ed.edition?.name || ed.edition?.englishName || '') : ''
  return `<blockquote><p lang="ar" dir="rtl">${ar}</p>${tr ? `<p>${tr}</p><p><small>${esc(t.trOf(by))}</small></p>` : ''}` +
    `<p><a href="${pathFor('quran', lang, s)}?a=${a}">${esc(khRange(range, lang))}</a></p></blockquote>`
}
function kiswaBody(lang) {
  const t = KS_T[lang] || KS_T.en
  const src = (ids) => ids.map(id => KS_SRC[id]).filter(Boolean)
  const part = (p) => {
    const pt = t.parts[p.id]
    return `<li id="part-${p.id}"><h3>${esc(pt.name)}</h3><p>${esc(pt.text)}</p>${pt.note ? `<p>${esc(pt.note)}</p>` : ''}` +
      (p.refs || []).map(r => khAyahs(r, lang, t)).join('') + khSrc(src(p.src), t.sources) + '</li>'
  }
  const museum = (m) => {
    const mt = t.museum[m.id]
    return `<li id="m-${m.id}"><h3>${esc(mt.title)}</h3><p><strong>${esc(t.notCurrent)}</strong> · ${esc(mt.when)}</p><p>${esc(mt.text)}</p>` +
      m.refs.map(r => khAyahs(r, lang, t)).join('') + khSrc([{ label: m.src, url: m.url }], t.sources) + '</li>'
  }
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('holyplaces', lang), href: pathFor('holyplaces', lang) }, { name: shortName('kiswa', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.partsTitle)}</h2><p><small>${esc(t.schematic)}</small></p><ol>${KS_PARTS.map(part).join('')}</ol></section>` +
    `<section><h2>${esc(t.factsTitle)}</h2><ul>${KS_FACTS.map(f => `<li>${esc(t.facts[f.id])} ${khSrc(src(f.src), t.sources)}</li>`).join('')}</ul></section>` +
    `<section><h2>${esc(t.museumTitle)}</h2><p>${esc(t.museumLead)}</p><ul>${KS_MUSEUM.map(museum).join('')}</ul></section>` +
    `<p>${esc(t.note)}</p>` +
    `<p><a href="${pathFor('holyplaces', lang)}">${esc(shortName('holyplaces', lang))}</a> · <a href="${pathFor('hajjguide', lang)}">${esc(shortName('hajjguide', lang))}</a> · <a href="${pathFor('hilye', lang)}">${esc(shortName('hilye', lang))}</a></p>`,
  )
}
function hilyeBody(lang) {
  const t = HL_T[lang] || HL_T.en
  const part = (p, i) => {
    const pt = t.parts[p.id]
    let h = `<li id="part-${p.id}"><h3>${i + 1}. ${esc(pt.name)}</h3><p>${esc(pt.text)}</p>`
    if (p.id === 'halife') h += `<p>${HL_CALIPHS.map(c => `<span lang="ar" dir="rtl">${esc(c.ar)}</span> — ${esc(t.caliphs[c.id])}`).join(', ')} ${esc(t.caliphs.ra)}</p>`
    if (p.id === 'gobek') h += `<p>${esc(t.gobekNote)}</p><p><strong>${esc(t.grade)}</strong></p><p>${esc(t.gobekWhy)}</p><p><a href="${HL_HADITH.url}" rel="noopener">${esc(t.openHadith)}</a></p>`
    if (p.refs) h += p.refs.map(r => khAyahs(r, lang, t)).join('')
    if (p.also) h += `<p>${esc(t.alsoListed)}: ${p.also.map(r => esc(khRange(r, lang))).join(', ')}</p>`
    return h + '</li>'
  }
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('seerah', lang), href: pathFor('seerah', lang) }, { name: shortName('hilye', lang) }]) +
    `<header><h1>${esc(t.title)}</h1><p class="seo-static__lead">${esc(t.lead)}</p></header>` +
    `<section><h2>${esc(t.partsNav)}</h2><ol>${HL_PARTS.map(part).join('')}</ol>${khSrc([HL_TDV], t.source)}</section>` +
    `<section><h2>${esc(t.originTitle)}</h2><p>${esc(t.origin)}</p></section>` +
    `<p>${esc(t.note)}</p>` +
    `<p><a href="${pathFor('seerah', lang)}">${esc(shortName('seerah', lang))}</a> · <a href="${pathFor('sahaba', lang)}">${esc(shortName('sahaba', lang))}</a> · <a href="${pathFor('kiswa', lang)}">${esc(shortName('kiswa', lang))}</a></p>`,
  )
}

// ═══ Hədis siyahısı (/hadith) — hər /hadith/<id> səhifəsinə link (2026-11-24) ═══
// Əvvəl hədis səhifələrinə yalnız əvvəlki/növbəti zənciri və sitemap aparırdı (krawl dərinliyi ~1100).
function hadithListBody(lang) {
  const T = HADITH_T[lang] || HADITH_T.az
  // 2026-12-24 (sahibin qərarı): bu dildə tərcüməsi (HE və ya etiketli AI) olmayan hədis siyahıda göstərilmir
  // (səhifənin özü birbaşa keçidlə açılır, noindex). Ərəbcədə hamısı; əlavə dil siyahısı əvvəlki kimi.
  const own = (id) => {
    if (lang === 'ar' || !MT_LANGS.includes(lang)) return true
    const h = hadithInfo(id, lang)
    return !!h && (!!(h.text && h.he) || !!hadithMtOf(lang, id))
  }
  const items = HADITH_IDS.filter(own).map((id) => {
    const m = detailMeta('hadith', lang, id)
    return m ? `<li><a href="${pathFor('hadith', lang, id)}">${esc(m.crumb)}</a></li>` : ''
  }).join('')
  return shell(lang,
    crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName('hadith', lang) }]) +
    `<header><h1>${esc(shortName('hadith', lang))}</h1><p class="seo-static__lead">${esc(descFor('hadith', lang))}</p></header>` +
    `<h2>${esc(T.all)}</h2><ol class="seo-static__list">${items}</ol>`,
  )
}

// ═══ Hisnul-Müslim zikri (/ar/hisnul-muslim/<fəsil>-<bənd>, 2026-11-24) — YALNIZ ərəbcə ═══
// Ərəb mətni, təkrar sayı və təxric public/data/hisn/ar.json-dan olduğu kimi; tərcümə YOXDUR (sahibin qərarı).
function hisnDuaBody(id) {
  const x = hisnInfo(id)
  if (!x) return ''
  const m = detailMeta('hisn', 'ar', id)
  const T = HISN_AR
  const i = HISN_DUA_IDS.indexOf(String(id))
  const near = (j, label) => (j >= 0 && j < HISN_DUA_IDS.length ? { href: pathFor('hisn', 'ar', HISN_DUA_IDS[j]), label, name: detailMeta('hisn', 'ar', HISN_DUA_IDS[j])?.crumb || '' } : null)
  return shell('ar',
    detailCrumbs('hisn', 'ar', id) +
    `<header><h1>${esc(m.h1)}</h1></header>` +
    `<blockquote lang="ar" dir="rtl" class="seo-static__ar">${esc(x.ar)}</blockquote>` +
    facts([[T.repeat, x.repeat > 1 ? T.times(x.repeat) : ''], [T.src, x.src]]) +
    `<p>${esc(T.book(HISN_BOOK))} <a href="${pathFor('hisn', 'ar')}#hs-${x.chapter}">${esc(T.chapter)}: ${esc(x.chapterTitle)}</a></p>` +
    pager(near(i - 1, T.prev), near(i + 1, T.next)) +
    `<p><a href="${pathFor('hisn', 'ar')}">${esc(T.all)}</a></p>`,
  )
}

// Ərəbcə /ar/hisnul-muslim siyahısı — hər zikr səhifəsinə link, fəsillər üzrə (digər dillərdə statik blok yoxdur)
function hisnListBody() {
  const byCh = new Map()
  for (const id of HISN_DUA_IDS) {
    const x = hisnInfo(id)
    if (!x) continue
    if (!byCh.has(x.chapter)) byCh.set(x.chapter, { title: x.chapterTitle, items: [] })
    byCh.get(x.chapter).items.push(`<li><a href="${pathFor('hisn', 'ar', id)}">${esc(detailMeta('hisn', 'ar', id).crumb)}</a></li>`)
  }
  return shell('ar',
    crumbs('ar', [{ name: brandName('ar'), href: pathFor('home', 'ar') }, { name: shortName('hisn', 'ar') }]) +
    `<header><h1>${esc(shortName('hisn', 'ar'))}</h1><p class="seo-static__lead">${esc(descFor('hisn', 'ar'))}</p></header>` +
    [...byCh].map(([c, g]) => `<section id="hs-${c}"><h2>${esc(g.title)}</h2><ol class="seo-static__list">${g.items.join('')}</ol></section>`).join(''),
  )
}

function listShell(key, lang, heading, items) {
  return shell(lang,
    crumbs(lang, [
      { name: brandName(lang), href: pathFor('home', lang) },
      { name: SECTION_LABEL[key][lang] || shortName(key, lang) },
    ]) +
    `<header><h1>${esc(shortName(key, lang))}</h1><p class="seo-static__lead">${esc(descFor(key, lang))}</p></header>` +
    `<h2>${esc(heading)}</h2><ol class="seo-static__list">${items}</ol>`,
  )
}

/**
 * Səhifənin statik bloku (HTML) və ya '' (statik blok yazılmayan səhifə).
 * param — detal parametri (surə/ad nömrəsi, səhabə/alim slug-u) və ya null.
 */
// ═══ Ana səhifə — statik ilk ekran (Hero A, 2026-11-24) ═══
// NİYƏ: ana səhifənin #root-u boş idi — ilk boyama (FCP) JS-i gözləyirdi (orta telefonda ~3.5 s).
// İndi HTML-in özündə React-in İLK görünüşünün surəti var: başlıq zolağı (loqo), günün
// xatırlatmaları zolağının yer tutucusu, hero (nişan, "Muslims.cc", şüar, iki düymə, üç üstünlük)
// və namaz kartının yüklənmə halı (pages/HomePage.jsx → PrayerWidget, skeleton). Sinif adları və
// ardıcıllıq HomePage.jsx ilə EYNİDİR; bu blokun kritik CSS-i prerender-də inline yazılır
// (prerender.mjs → homeCriticalFor) — React bloku əvəz edəndə heç nə yerindən oynamır. Hero-nun CSS
// animasiyaları burada başlayır; React onları kəsmədən davam etdirir (HomePage.jsx → staticHero).
// Mətnlər src/components/home/heroText.js-dəndir (React ilə ortaq). Yalnız 5 əsas dil — əlavə
// dillərdə interfeys lüğətlə tərcümə olunur, statik surət onunla hərfbəhərf üst-üstə düşməzdi.
// İkonlar Icon.jsx-in ÖZ yollarından oxunur (tək mənbə).
let iconSrc = null
function iconSvg(name, size = 20, sw = 1.75, cls = '') {
  if (iconSrc == null) iconSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'Icon.jsx'), 'utf8')
  const line = iconSrc.split(/\r?\n/).find(l => l.startsWith(`  ${name}: `))
  if (!line) throw new Error(`Icon.jsx: "${name}" ikonu tapılmadı (seo-body homeBody)`)
  const body = line.slice(`  ${name}: `.length).replace(/,\s*$/, '').replace(/<\/?>/g, '').replace(/strokeWidth=/g, 'stroke-width=')
  return `<svg${cls ? ` class="${cls}"` : ''} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`
}
// components/Icon.jsx → BrandMark ilə eyni
const BRAND_MARK = '<svg class="qm-mark " width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect class="qm-mark-tile" width="32" height="32" rx="9"/><path class="qm-mark-star" d="M9.4 9.4h13.2v13.2H9.4zM16 6.7 25.3 16 16 25.3 6.7 16z"/><circle class="qm-mark-dot" cx="16" cy="16" r="2.1"/></svg>'
// Nur xatəmi (HeroOrnament) statik blokda YOXDUR — React gələndən sonra özünü çəkir (main thread-də
// rəngləmə tələb edir; JS yüklənərkən CPU-nu yeməsin)
const HOME_PRAYER_ICON = { fajr: 'sunrise', dhuhr: 'sun', asr: 'sunLow', maghrib: 'sunset', isha: 'moon' }

export function homeBody(lang) {
  if (!LANGS.includes(lang)) return ''
  const t = HERO_T[lang] || HERO_T.en
  const brand = brandName(lang).trim()
  const dot = brand.lastIndexOf('.')
  const first = dot > 0 ? brand.slice(0, dot) : brand
  const last = dot > 0 ? brand.slice(dot) : ''
  const names = HOME_PRAYER_NAMES[lang] || HOME_PRAYER_NAMES.en
  const city = DEFAULT_PRAYER_LOCATION.city[lang] || DEFAULT_PRAYER_LOCATION.city.en
  const home = pathFor('home', lang)
  const prayer = pathFor('prayer', lang)
  const chars = [...first].map((ch, i) => `<span class="hp-ht-ch" style="--ci:${i}">${esc(ch)}</span>`).join('')
  const rows = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k =>
    `<li class="hp-pr hp-pr--skel"><span class="hp-pr-dot" aria-hidden="true"></span>` +
    `<span class="hp-pr-ic" aria-hidden="true">${iconSvg(HOME_PRAYER_ICON[k], 18)}</span>` +
    `<span class="hp-pr-nm"><span>${esc(names[k])}</span></span>` +
    `<span class="hp-pr-tm"><span class="hp-skel skeleton" aria-hidden="true"></span></span>` +
    `<span class="hp-pr-chk" aria-hidden="true"></span></li>`).join('')
  return `<div class="qm-home-first" data-seo-static="" data-home-static="">` +
    `<header class="header"><div class="header-inner"><div class="header-left">` +
    `<a class="logo" href="${home}"><span class="logo-icon" aria-hidden="true">${BRAND_MARK}</span>` +
    `<span class="logo-text-wrap"><span class="logo-main">${esc(first)}</span>${last ? `<span class="logo-dot">${esc(last)}</span>` : ''}</span></a>` +
    `</div></div></header>` +
    `<div class="qm-shell"><div class="qm-shell-main"><main style="min-height:calc(100vh - var(--header-h, 64px))">` +
    `<div class="hp-root"><div class="hp-top">` +
    // «Günün oxusu» yer tutucusu — components/home/DailyReadSkeleton.jsx ilə EYNİ quruluş (ölçülər HomePage.css → .hp-dr);
    // kartların mətni müştəridə çəkilir (gün build-dən sonra dəyişir)
    `<section class="hp-dr hp-dr--skel" aria-hidden="true"><div class="ui-container">` +
    `<div class="hp-dr__head"><span class="ui-skeleton hp-dr__sk-ttl"></span></div>` +
    `<div class="hp-dr__track">${'<div class="hp-dr__item"><div class="ui-skeleton hp-dr__card hp-dr__card--sk"></div></div>'.repeat(4)}</div>` +
    `</div></section>` +
    `<section class="hp-hero"><div class="hp-hero-bg" aria-hidden="true"><div class="hp-wx"></div></div>` +
    `<div class="hp-hero-inner"><div class="hp-hero-content">` +
    `<span class="ui-eyebrow hp-badge">${esc(t.badge)}</span>` +
    `<h1 class="hp-hero-title hp-shine" aria-label="${esc(brand)}"><span class="hp-ht-row" aria-hidden="true"><span class="hp-ht-1">${chars}</span>${last ? `<span class="hp-ht-2">${esc(last)}</span>` : ''}</span></h1>` +
    `<p class="hp-hero-sub">${esc(brandTr(BRAND.tagline, lang))}</p>` +
    `<div class="hp-hero-btns">` +
    `<a class="ui-btn ui-btn--primary ui-btn--lg" href="${prayer}">${iconSvg('prayer', 20, 1.75, 'ui-btn__icon')} ${esc(t.btnTimes)}</a>` +
    `<a class="ui-btn ui-btn--secondary ui-btn--lg" href="${pathFor('quran', lang)}">${iconSvg('quran', 20, 1.75, 'ui-btn__icon')} ${esc(t.btnQuran)}</a>` +
    `</div>` +
    `<ul class="hp-hero-trust" aria-label="${esc(t.heroTrust)}"><li>${iconSvg('check', 16)} ${esc(t.noSignup)}</li><li>${iconSvg('shield', 16)} ${esc(t.adFree)}</li><li>${iconSvg('globe', 16)} ${esc(t.langs)}</li></ul>` +
    `</div><div class="hp-hero-visual">` +
    `<section class="hp-pc" aria-labelledby="hp-pc-ttl-s"><div class="hp-pc-hdr"><div class="hp-pc-hdr-l">` +
    `<h2 id="hp-pc-ttl-s" class="hp-pc-ttl">${esc(t.pcTitle)}</h2>` +
    `<span class="hp-pc-sub">${iconSvg('pin', 14)} <span class="cp-trigger cp-trigger--inline hp-pc-city"><span class="cp-trigger__name">${esc(city)}</span>${iconSvg('chevronDown', 14, 1.75, 'cp-trigger__chev')}</span> · ${esc(t.calc)}</span>` +
    `</div><span class="hp-pc-ic ui-icon-tile ui-icon-tile--sm" aria-hidden="true">${iconSvg('prayer', 18)}</span></div>` +
    `<ol class="hp-pr-list" aria-busy="true" aria-label="${esc(t.loading)}">${rows}</ol>` +
    `<p class="hp-pc-note">${esc(t.calcNote(city))}</p>` +
    `<a class="hp-pc-more ui-btn ui-btn--secondary ui-btn--block" href="${prayer}">${esc(t.allTimes)}</a>` +
    `</section></div></div></section></div></div>` +
    `</main></div></div></div>`
}

/**
 * "Növbəti addım" — React-dakı zolaqla eyni keçidlər (src/data/nextSteps.js), yalnız siyahı
 * səhifəsinin (param yoxdur) 5 əsas dildəki statik blokunda: JS icra etməyən robot da görür.
 * Detal səhifələrinə yazılmır (~45k fayl × bayt — index.html ölçüsü qaydası).
 */
export function nextStepsHtml(key, lang) {
  const keys = nextStepsFor(key)
  if (!keys.length) return ''
  const t = NEXT_T[lang] || NEXT_T.en
  return `<nav class="seo-static__next" aria-label="${esc(t.title)}"><h2>${esc(t.title)}</h2><ul>` +
    keys.map(k => `<li><a href="${pathFor(k, lang)}">${esc(shortName(k, lang))}</a></li>`).join('') + `</ul></nav>`
}

let ssrPages = new Map()
/** Komponentdən çıxarılmış mətnlər (scripts/ssr-pages.mjs) — öz statik bloku olmayan səhifələr üçün */
export const setSsrPages = (m) => { ssrPages = m }
function ssrBody(key, lang) {
  const inner = ssrPages.get(`${key}:${lang}`)
  return !inner ? '' : shell(lang, crumbs(lang, [{ name: brandName(lang), href: pathFor('home', lang) }, { name: shortName(key, lang) }]) +
    `<header><h1>${esc(shortName(key, lang))}</h1><p class="seo-static__lead">${esc(descFor(key, lang))}</p></header>${inner}`)
}

export function staticBodyFor(key, lang, param = null) {
  const body = staticBodyCore(key, lang, param) || (param == null ? ssrBody(key, lang) : '')
  if (!body || param != null || !LANGS.includes(lang)) return body
  const next = nextStepsHtml(key, lang)
  const end = '</main></div>'
  return next && body.endsWith(end) ? body.slice(0, -end.length) + next + end : body
}

function staticBodyCore(key, lang, param = null) {
  // Əlavə dildə yalnız mövcud bölmələr (Quran) — src/seo/langs.js
  // Əlavə dildə statik blok yalnız öz məzmunu olan bölmədə (Quran); qalan
  // səhifələri React çəkir (interfeys lüğətlə, məzmun ingiliscə)
  if (!LANGS.includes(lang) && !(EXTRA_LANGS[lang] && (EXTRA_PAGES.includes(key) || (param == null && EXTRA_STATIC.includes(key))))) return ''
  if (key === 'home') return param == null ? homeBody(lang) : ''
  if (key === 'quran') return param ? surahBody(lang, param) : quranListBody(lang)
  if (key === 'names') return param ? nameBody(lang, param) : namesListBody(lang)
  if (key === 'sahaba') return param ? sahabaBody(lang, param) : sahabaListBody(lang)
  if (key === 'scholars') return param ? scholarBody(lang, param) : scholarsListBody(lang)
  if (key === 'learn') return param ? lessonBody(lang, param) : lessonsListBody(lang)
  if (key === 'glossary') return param ? termBody(lang, param) : glossaryListBody(lang)
  if (key === 'prayer') return param ? prayerCityBody(lang, param) : prayerListBody(lang)
  if (key === 'babynames') return babyNamesBody(lang)
  if (key === 'seerah') return param == null ? seerahBody(lang) : ''
  if (key === 'revelationorder') return param == null ? revelationOrderBody(lang) : ''
  if (key === 'quranhistory') return param == null ? quranHistoryBody(lang) : ''
  if (key === 'quranprophets') return param == null ? quranProphetsBody(lang) : ''
  if (key === 'quranplaces') return param == null ? quranPlacesBody(lang) : ''
  if (key === 'quranwords') return param == null ? quranWordsBody(lang) : ''
  if (key === 'rabbana') return param == null ? rabbanaBody(lang) : ''
  if (key === 'kiswa') return param == null ? kiswaBody(lang) : ''
  if (key === 'hilye') return param == null ? hilyeBody(lang) : ''
  if (key === 'sinequadrant') return param == null ? sineQuadrantBody(lang) : ''
  if (key === 'domeacoustics') return param == null ? domeAcousticsBody(lang) : ''
  if (key === 'adhanreach') return param == null ? adhanReachBody(lang) : ''
  if (key === 'spatialadhan') return param == null ? spatialAdhanBody(lang) : ''
  if (key === 'hourglass') return param == null ? hourglassBody(lang) : ''
  if (key === 'arabicclock') return param == null ? arabicClockBody(lang) : ''
  if (key === 'hadithsources') return param == null ? hadithSourcesBody(lang) : ''
  if (key === 'sandwriting') return param == null ? sandWritingBody(lang) : ''
  if (key === 'seal') return param == null ? sealBody(lang) : ''
  if (key === 'seadepth') return param == null ? seaDepthBody(lang) : ''
  if (key === 'muqarnas') return param == null ? muqarnasBody(lang) : ''
  if (key === 'sebil') return param == null ? sebilBody(lang) : ''
  if (key === 'manuscript') return param == null ? manuscriptBody(lang) : ''
  if (key === 'kaabadoor') return param == null ? kaabaDoorBody(lang) : ''
  if (key === 'zamzam') return param == null ? zamzamBody(lang) : ''
  if (key === 'mosquelamp') return param == null ? mosqueLampBody(lang) : ''
  if (key === 'charbagh') return param == null ? charbaghBody(lang) : ''
  if (key === 'caravanserai') return param == null ? caravanseraiBody(lang) : ''
  if (key === 'astrolabe') return param == null ? astrolabeBody(lang) : ''
  if (key === 'squarekufic') return param == null ? squareKuficBody(lang) : ''
  if (key === 'hammam') return param == null ? hammamBody(lang) : ''
  if (key === 'badgir') return param == null ? badgirBody(lang) : ''
  if (SPACE3D[key]) return param == null ? space3dBody(lang, key) : ''
  if (key === 'waterclock') return param == null ? waterClockBody(lang) : ''
  if (key === 'nashtifan') return param == null ? nashtifanBody(lang) : ''
  if (key === 'mostarbridge') return param == null ? mostarBridgeBody(lang) : ''
  if (key === 'architecture') return param == null ? architectureBody(lang) : ''
  if (key === 'hejazrailway') return param == null ? hejazRailwayBody(lang) : ''
  if (key === 'ulughbeg') return param == null ? ulughBegBody(lang) : ''
  if (key === 'silkroad') return param == null ? silkRoadBody(lang) : ''
  if (key === 'makkahthennow') return param == null ? makkahThenNowBody(lang) : ''
  if (key === 'haramscale') return param == null ? haramScaleBody(lang) : ''
  if (key === 'earthenmosques') return param == null ? earthenMosquesBody(lang) : ''
  if (key === 'mihrab') return param == null ? mihrabBody(lang) : ''
  if (key === 'minbar') return param == null ? minbarBody(lang) : ''
  if (key === 'bimaristan') return param == null ? bimaristanBody(lang) : ''
  if (key === 'baytalhikma') return param == null ? baytAlHikmaBody(lang) : ''
  if (key === 'domeoftherock') return param == null ? domeOfTheRockBody(lang) : ''
  if (key === 'nabawiexpansion') return param == null ? nabawiExpansionBody(lang) : ''
  if (key === 'tawheed') return param == null ? tawheedBody(lang) : ''
  if (key === 'deenlevels') return param == null ? deenBody(lang) : ''
  if (key === 'hadith') return param ? hadithBody(lang, param) : hadithListBody(lang)
  // Hisnul-Müslim: zikr səhifəsi və siyahının statik bloku yalnız ərəbcə (routes.js → DETAILS.hisn.langs)
  if (key === 'hisn') return lang !== 'ar' ? '' : param ? hisnDuaBody(param) : hisnListBody()
  if (param == null && G2.bodies[key]) return G2.bodies[key](lang)
  if (param == null && GUIDES[key]) return guideBody(key, lang)
  return ''
}

/**
 * <head> üçün məlumat preload-ları (scripts/prerender.mjs → PERF:PRELOAD).
 *
 * PERFORMANS (LCP): Quran səhifəsi (QuranPage.jsx → useQuranList / useSurah)
 * alquran.cloud sorğularını JS yüklənəndən SONRA göndərirdi; preload onları
 * HTML oxunan kimi başladır — oxuyucu surəni daha tez göstərir. URL-lər
 * fetch-dəkilərlə hərfbəhərf eyni olmalıdır (nəşrlər: QuranPage.jsx →
 * EDITION_MAP; ərəbcədə ikinci nəşr ar.muyassar — EDITION.ar ilə eyni).
 * crossorigin="anonymous" — fetch()-in cors / same-origin rejimi ilə uyğun.
 * <head>-də olmalıdır: <body>-dəki statik blokda olanda React bloku silir
 * və preload istifadə olunmurdu (sorğu iki dəfə gedirdi — yoxlanılıb).
 */
export function staticPreloadFor(key, lang, param = null) {
  if (key !== 'quran' || !EDITION[lang]) return ''
  const api = 'https://api.alquran.cloud/v1'
  const links = [`<link rel="preconnect" href="https://api.alquran.cloud" crossorigin />`]
  // QuranEnc dilində oxuyucu ərəb mətnini ar.alafasy,en.asad ilə, tərcüməni QuranEnc-dən alır (QuranPage.jsx)
  const qe = EXTRA_LANGS[lang]?.qe
  if (param) links.push(`<link rel="preload" as="fetch" crossorigin="anonymous" href="${api}/surah/${param}/editions/ar.alafasy,${qe ? 'en.asad' : EDITION[lang]}" />`)
  if (param && qe) links.push(`<link rel="preload" as="fetch" crossorigin="anonymous" href="https://quranenc.com/api/v1/translation/sura/${qe}/${param}" />`)
  links.push(`<link rel="preload" as="fetch" crossorigin="anonymous" href="${api}/surah" />`)
  return links.map(l => '\n    ' + l).join('')
}
