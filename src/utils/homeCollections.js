// ═══════════════════════════════════════════════════════
// Ana səhifənin «Seçilmiş toplular» bölməsinin məlumatı (saf, React-sız) — components/home/HomeCollections.jsx.
// Hər açar src/seo/routes.js-də mövcud marşrutdur (tests/unit/home-nudge.test.js yoxlayır).
// ═══════════════════════════════════════════════════════
// item: sətir — menyu açarı (navLabel); obyekt — { page, hash?, l (öz yazısı), act? }
export const COLLECTIONS = [
  { id: 'ramadan', icon: 'ramadan', items: ['ramadan', 'ramadanprep', 'lastten', 'khatm', 'zakat'] },
  { id: 'seerah', icon: 'seerah', items: ['seerah', 'sahaba', 'hilye', 'nabawiexpansion', 'history'] },
  { id: 'hajj', icon: 'hajjguide', items: ['hajjguide', 'hajjtracker', 'holyplaces', 'zamzam', 'makkahthennow'] },
  { id: 'kids', icon: 'kids', items: ['kids', 'qurangame', 'quiz', 'arabic'] },
  { id: 'heritage', icon: 'history', items: ['baytalhikma', 'cordoba', 'astrolabe', 'silkroad', 'domeoftherock'] },
  { id: 'newmuslim', icon: 'newmuslim', items: ['newmuslim', 'tawheed', 'deenlevels', 'prayerguide', 'glossary'] },
  { id: 'together', icon: 'group', items: [{ page: 'together', l: 'together' }, { page: 'readtogether', l: 'readtogether' }, { page: 'livequiz', l: 'livequiz' }, 'halaqa', { page: 'duawall', l: 'duawall' }] },
  { id: 'setup', icon: 'bell', items: [
    { act: 'reminders', l: 'reminders', icon: 'bell' },
    { page: 'dailytracker', hash: '#wird', l: 'wird' },
    { page: 'learn', l: 'learngoal' },
    { page: 'account', hash: '#weekly', l: 'weekly' },
    { page: 'prayerguide', l: 'offline' },
    { act: 'install', l: 'install', icon: 'download' },
  ] },
]

/** Mövsümə görə sıra (saf): Şəban (8) – Ramazan (9) — Ramazan birinci; Zülqədə (11) – Zülhiccə (12) — Həcc birinci */
export function seasonalOrder(list, hijriMonth) {
  const first = hijriMonth === 8 || hijriMonth === 9 ? 'ramadan' : hijriMonth === 11 || hijriMonth === 12 ? 'hajj' : null
  if (!first) return list
  return [...list.filter((c) => c.id === first), ...list.filter((c) => c.id !== first)]
}

