// ═══════════════════════════════════════════════════════
// "Növbəti addım" — hər səhifənin sonundakı 2–3 əlaqəli bölmə (TƏK mənbə)
//
// Kim oxuyur:
//   • components/nextSteps/NextSteps.jsx — səhifənin sonunda keçid zolağı (App.jsx mərkəzdən qoşur)
//   • scripts/seo-body.mjs              — eyni keçidlər prerender HTML-inin statik blokunda (<a href>)
//   • pages/NotFoundPage.jsx, GlobalSearch.jsx — POPULAR_PAGES (məşhur bölmələr)
//
// Qayda:
//   1. NEXT_STEPS[key] — əl ilə seçilmiş 3 bölmə (routes.js PAGES açarları).
//   2. Seçilməyibsə — navigation.js qrupundan: qrupda özündən sonrakı 2 bölmə + qrupun "mərkəzi".
//   3. OWN_RELATED — səhifə öz "Əlaqəli bölmələr" siyahısını artıq çəkir (RelatedLinks,
//      HeritageShell, CraftPage, S3Page və s.) — təkrar olmasın deyə zolaq göstərilmir.
//      tests/unit/next-steps.test.js səhifə fayllarını oxuyub bu siyahını yoxlayır.
//   4. NO_NEXT — ana səhifə, giriş/hesab, admin, hüquqi səhifələr, şəxsi keçidlə açılan
//      otaqlar, sadə/yol rejimi (diqqəti yayındırmasın), AI söhbəti (tam ekran).
// Faylda mətn yoxdur — adlar navigation.js-dən (navLabel), statik blokda meta.js-dən (shortName).
// ═══════════════════════════════════════════════════════

import { NAV_GROUPS } from './navigation.js'

export const NO_NEXT = new Set([
  'home', 'notfound', 'admin', 'login', 'signup', 'account', 'accountverify', 'accountreset',
  'privacy', 'terms', 'licenses', 'share', 'mosquetv', 'readtogether', 'livequiz', 'hifztest', 'together',
  'publicprofile', 'trustbox', 'aichat', 'simple', 'onroad', 'status',
])

// Öz əlaqəli bölmələr siyahısı olan səhifələr (2026-12-17 sayımı)
export const OWN_RELATED = new Set([
  'rabbana', 'names', 'qibla', 'calendar', 'prayerguide', 'tracker', 'duajournal', 'history',
  'architecture', 'seal', 'sinequadrant', 'domeacoustics', 'adhanreach', 'spatialadhan', 'hourglass', 'sandwriting',
  'seadepth', 'muqarnas', 'sebil', 'manuscript', 'kaabadoor', 'zamzam', 'mosquelamp', 'charbagh',
  'caravanserai', 'hammam', 'badgir', 'universetokaaba', 'cordoba', 'roundcity', 'underdome',
  'waterclock', 'nashtifan', 'mostarbridge', 'hejazrailway', 'ulughbeg', 'silkroad',
  'makkahthennow', 'haramscale', 'earthenmosques', 'mihrab', 'astrolabe', 'squarekufic', 'tawheed',
  'deenlevels', 'minbar', 'bimaristan', 'baytalhikma', 'domeoftherock', 'nabawiexpansion',
  'seerah', 'sahaba', 'scholars', 'muhasabah', 'revelationorder', 'quranhistory',
  'quranprophets', 'quranplaces', 'kiswa', 'hilye', 'quranmeaning', 'jariyah', 'debts', 'units', 'hijri', 'books',
  // öz bölməsi başqa adla: qp-related, pt RELATED, duas-related, zakat-rel, holy-related,
  // QuranGame relTitle, hg-related, inh-related, hs-related, ch-guide-links
  'quran', 'prayer', 'duas', 'zakat', 'holyplaces', 'qurangame', 'hajjguide', 'inheritance',
  'hisn', 'charity',
])

// Əl ilə seçilmiş keçidlər — mövzuca ən yaxın üç bölmə
export const NEXT_STEPS = {
  jamaat: ['prayer', 'mosques', 'announcements'],
  announcements: ['jamaat', 'mosques', 'whatsnew'],
  donate: ['charity', 'zakat', 'volunteers'],
  hadith: ['nawawi40', 'hadithbooks', 'hadeethenc'],
  ramadan: ['ramadanprep', 'lastten', 'calendar'],
  dhikr: ['names', 'hisn', 'bedtime'],
  about: ['whatsnew', 'learn', 'quran'],
  quiz: ['qurangame', 'learn', 'kids'],
  glossary: ['learn', 'tawheed', 'fatwa'],
  hifz: ['mushaf', 'focus', 'revelationorder'],
  kids: ['quiz', 'qurangame', 'arabic'],
  dailytracker: ['tracker', 'muhasabah', 'dhikr'],
  arabic: ['quranwords', 'quranroots', 'glossary'],
  namecalligraphy: ['babynames', 'squarekufic', 'arabic'],
  babynames: ['namecalligraphy', 'names', 'newborn'],
  quotes: ['hadith', 'duas', 'namecalligraphy'],
  mosques: ['prayer', 'qibla', 'jamaat'],
  halalcheck: ['fatwa', 'glossary', 'learn'],
  group: ['khatm', 'dhikr', 'quran'],
  widget: ['prayer', 'calendar', 'jamaat'],
  quranroots: ['quranmeaning', 'arabic', 'glossary'],
  quranwords: ['arabic', 'quranroots', 'mushaf'],
  newmuslim: ['prayerguide', 'tawheed', 'learn'],
  newborn: ['babynames', 'duas', 'learn'],
  bereavement: ['hisn', 'duas', 'learn'],
  nikahprep: ['duas', 'learn', 'inheritance'],
  sickvisit: ['hisn', 'duas', 'learn'],
  bedtime: ['waking', 'hisn', 'dhikr'],
  // Ramazana hazırlıq yolu və son 10 gecə (RamadanPrepPage)
  ramadanprep: ['ramadan', 'lastten', 'calendar'],
  lastten: ['ramadan', 'duas', 'quran'],
  // Səhər oyanışı (MorningRoutinePage)
  waking: ['bedtime', 'hisn', 'prayer'],
  focus: ['quran', 'hifz', 'muhasabah'],
  duafriend: ['duas', 'duajournal', 'dhikr'],
  fajrbuddy: ['prayer', 'waking', 'duafriend'],
  hajjtracker: ['hajjguide', 'holyplaces', 'duas'],
  gravevisit: ['bereavement', 'hisn', 'duas'],
  halaqa: ['quran', 'hadith', 'learn'],
  haid: ['prayerguide', 'qada', 'learn'],
  travelkit: ['qibla', 'prayer', 'mosques'],
  // "Mənim ilim" kitabı (YearBookPage)
  yearbook: ['analytics', 'tracker', 'muhasabah'],
  whatsnew: ['about', 'learn', 'quran'],
  mushaf: ['quran', 'hifz', 'revelationorder'],
  qada: ['tracker', 'prayerguide', 'prayer'],
  nawawi40: ['hadith', 'hadithbooks', 'hadeethenc'],
  hadithbooks: ['hadith', 'nawawi40', 'scholars'],
  hadeethenc: ['hadith', 'hadithbooks', 'glossary'],
  fatwa: ['learn', 'glossary', 'scholars'],
  learn: ['glossary', 'prayerguide', 'quiz'],
  analytics: ['quran', 'hifz', 'tracker'],
  videos: ['books', 'learn', 'quran'],
  khatm: ['quran', 'mushaf', 'group'],
  duawall: ['duas', 'duajournal', 'hisn'],
  prayerrooms: ['mosques', 'prayer', 'qibla'],
  janaza: ['bereavement', 'hisn', 'duas'],
  volunteers: ['jamaat', 'donate', 'announcements'],
}

// Qrupun "mərkəzi" — standart siyahının üçüncü keçidi
const GROUP_HUB = {
  main: 'learn', quran: 'quran', knowledge: 'learn', worship: 'prayer', duas: 'duas',
  hajj: 'hajjguide', giving: 'zakat', history: 'history', mosque: 'jamaat', other: 'learn',
}

// 404 və axtarışın boş nəticəsində "Ən çox açılan bölmələr"
export const POPULAR_PAGES = ['prayer', 'quran', 'hadith', 'learn', 'duas', 'qibla', 'names', 'zakat']

const MAX = 3

/** Standart keçidlər: navigation.js qrupunda özündən sonrakı bölmələr (dövri) + qrupun mərkəzi. */
function fromGroups(key) {
  const g = NAV_GROUPS.find(x => x.items.some(it => it.key === key))
  if (!g) return []
  const keys = g.items.map(it => it.key)
  const i = keys.indexOf(key)
  const out = []
  for (let k = 1; k < keys.length && out.length < MAX - 1; k++) {
    const c = keys[(i + k) % keys.length]
    if (!NO_NEXT.has(c)) out.push(c)
  }
  const hub = GROUP_HUB[g.key]
  if (hub) out.push(hub)
  return out
}

/**
 * Səhifənin "Növbəti addım" keçidləri (marşrut açarları, ən çox 3).
 * Boş massiv — zolaq göstərilmir (NO_NEXT, OWN_RELATED və ya tanınmayan açar).
 */
export function nextStepsFor(key) {
  if (!key || NO_NEXT.has(key) || OWN_RELATED.has(key)) return []
  const list = NEXT_STEPS[key] || fromGroups(key)
  const seen = new Set([key])
  const out = []
  for (const k of list) {
    if (seen.has(k) || NO_NEXT.has(k)) continue
    seen.add(k)
    out.push(k)
    if (out.length === MAX) break
  }
  return out
}
