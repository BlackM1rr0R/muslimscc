// ═══════════════════════════════════════════════════════
// /architecture — «İslam memarlığı» vitrini: saytın memarlıq və irs səhifələri xəritədə və zaman xəttində
//
// • Hər element saytın MÖVCUD səhifəsidir (page — routes.js açarı); ad navigation.js-dən gəlir.
// • `when` — həmin səhifənin öz mətnində yazılan tarix, hərfi (ingiliscə mətndə eyni sətir var:
//   tests/unit/architecture.test.js hər səhifənin mətn faylında `when`-i və yerin adını axtarır).
//   Səhifədə dəqiq il yoxdursa (yalnız əsr və ya heç nə) — `when` yoxdur, zaman xəttinə düşmür.
// • Yer — səhifənin özündə adı çəkilən şəhər; koordinatlar təxminidir (xəritə sxematikdir).
// • Saf modul (JSX yoxdur): səhifə, prerender (scripts/seo-body.mjs) və testlər eyni məlumatı oxuyur.
// ═══════════════════════════════════════════════════════

export const ARCH_PLACES = {
  quds: { lat: 31.778, lng: 35.235, name: { az: 'Qüds', en: 'Jerusalem (al-Quds)', ru: 'Иерусалим (аль-Кудс)', tr: 'Kudüs', ar: 'القدس' } },
  madinah: { lat: 24.467, lng: 39.611, name: { az: 'Mədinə', en: 'Madinah', ru: 'Медина', tr: 'Medine', ar: 'المدينة المنورة' } },
  makkah: { lat: 21.423, lng: 39.826, name: { az: 'Məkkə', en: 'Makkah', ru: 'Мекка', tr: 'Mekke', ar: 'مكة المكرمة' } },
  cordoba: { lat: 37.879, lng: -4.779, name: { az: 'Kordova', en: 'Córdoba', ru: 'Кордова', tr: 'Kurtuba', ar: 'قرطبة' } },
  baghdad: { lat: 33.315, lng: 44.366, name: { az: 'Bağdad', en: 'Baghdad', ru: 'Багдад', tr: 'Bağdat', ar: 'بغداد' } },
  // lang-ok: «İsfahan» azərbaycanca və türkcə eyni yazılır
  isfahan: { lat: 32.656, lng: 51.678, name: { az: 'İsfahan', en: 'Isfahan', ru: 'Исфахан', tr: 'İsfahan', ar: 'أصفهان' } },
  bukhara: { lat: 39.777, lng: 64.414, name: { az: 'Buxara', en: 'Bukhara', ru: 'Бухара', tr: 'Buhara', ar: 'بخارى' } },
  // lang-ok[Mərakeş]: azərbaycanca şəhər adı
  marrakesh: { lat: 31.624, lng: -7.994, name: { az: 'Mərakeş', en: 'Marrakesh', ru: 'Марракеш', tr: 'Marakeş', ar: 'مراكش' } },
  damascus: { lat: 33.512, lng: 36.306, name: { az: 'Dəməşq', en: 'Damascus', ru: 'Дамаск', tr: 'Şam', ar: 'دمشق' } },
  // lang-ok: «Konya» bütün latın dillərində eyni yazılır
  konya: { lat: 37.875, lng: 32.493, name: { az: 'Konya', en: 'Konya', ru: 'Конья', tr: 'Konya', ar: 'قونية' } },
  // lang-ok[Sultanhanı]: yerin türkcə xüsusi adı (ingiliscə də belə yazılır)
  aksaray: { lat: 38.248, lng: 33.547, name: { az: 'Sultanxanı (Aksaray)', en: 'Sultanhanı (Aksaray)', ru: 'Султанхани (Аксарай)', tr: 'Sultanhanı (Aksaray)', ar: 'سلطان خاني (آق سراي)' } },
  samarkand: { lat: 39.675, lng: 67.006, name: { az: 'Səmərqənd', en: 'Samarkand', ru: 'Самарканд', tr: 'Semerkant', ar: 'سمرقند' } },
  // lang-ok: «Mostar» latın dillərində eyni yazılır
  mostar: { lat: 43.337, lng: 17.815, name: { az: 'Mostar', en: 'Mostar', ru: 'Мостар', tr: 'Mostar', ar: 'موستار' } },
  edirne: { lat: 41.678, lng: 26.559, name: { az: 'Ədirnə', en: 'Edirne', ru: 'Эдирне', tr: 'Edirne', ar: 'أدرنة' } },
  istanbul: { lat: 41.008, lng: 28.978, name: { az: 'İstanbul', en: 'Istanbul', ru: 'Стамбул', tr: 'İstanbul', ar: 'إسطنبول' } },
  agra: { lat: 27.175, lng: 78.042, name: { az: 'Aqra', en: 'Agra', ru: 'Агра', tr: 'Agra', ar: 'آغرا' } },
  yazd: { lat: 31.897, lng: 54.357, name: { az: 'Yəzd', en: 'Yazd', ru: 'Йезд', tr: 'Yezd', ar: 'يزد' } },
  // lang-ok[Cenne]: azərbaycanca şəhər adı (Mali)
  djenne: { lat: 13.905, lng: -4.555, name: { az: 'Cenne', en: 'Djenné', ru: 'Дженне', tr: 'Cenne', ar: 'جينيه' } },
  nashtifan: { lat: 34.432, lng: 60.175, name: { az: 'Nəştifan', en: 'Nashtifan', ru: 'Наштифан', tr: 'Neştîfân', ar: 'نشتيفان' } },
}

export const ARCH_CATS = ['sacred', 'elements', 'city']

// page — səhifə açarı; place — ARCH_PLACES açarı; when — səhifədə yazılan tarix (CE, hərfi); cat — süzgəc qrupu
export const ARCH_ITEMS = [
  { page: 'nabawiexpansion', place: 'madinah', when: '622–623', cat: 'sacred' },
  { page: 'domeoftherock', place: 'quds', when: '691–692', cat: 'sacred' },
  { page: 'mihrab', place: 'madinah', when: '707–710', cat: 'elements' },
  { page: 'roundcity', place: 'baghdad', when: '762', cat: 'city' },
  { page: 'cordoba', place: 'cordoba', when: '786', cat: 'sacred' },
  { page: 'muqarnas', place: 'isfahan', when: '1086–1087', cat: 'elements' },
  { page: 'silkroad', place: 'bukhara', when: '1127', cat: 'city' },
  { page: 'minbar', place: 'marrakesh', when: '1137', cat: 'elements' },
  { page: 'bimaristan', place: 'damascus', when: '1154', cat: 'city' },
  { page: 'caravanserai', place: 'aksaray', when: '1229', cat: 'city' },
  { page: 'sebil', place: 'konya', when: '1258', cat: 'city' },
  { page: 'ulughbeg', place: 'samarkand', when: '1420–1421', cat: 'city' },
  { page: 'mostarbridge', place: 'mostar', when: '1566', cat: 'city' },
  { page: 'underdome', place: 'edirne', when: '1568–1574', cat: 'elements' },
  { page: 'makkahthennow', place: 'makkah', when: '1576', cat: 'sacred' },
  { page: 'hammam', place: 'istanbul', when: '1584', cat: 'city' },
  { page: 'charbagh', place: 'agra', when: '1632–1648', cat: 'city' },
  { page: 'badgir', place: 'yazd', when: '1747', cat: 'city' },
  { page: 'hejazrailway', place: 'damascus', when: '1900–1908', cat: 'city' },
  { page: 'earthenmosques', place: 'djenne', when: '1906–1907', cat: 'sacred' },
  { page: 'kaabadoor', place: 'makkah', when: '1979', cat: 'elements' },
  // Səhifədə dəqiq il yoxdur — yalnız xəritədə
  { page: 'kiswa', place: 'makkah', cat: 'sacred' },
  { page: 'zamzam', place: 'makkah', cat: 'sacred' },
  { page: 'nashtifan', place: 'nashtifan', cat: 'city' },
]

/** `when`-in ilk ili (sıralama və mövqe üçün); tarix yoxdursa — null */
export const yearOf = (it) => {
  const m = /^(\d{3,4})/.exec(it?.when || '')
  return m ? Number(m[1]) : null
}

export const TIMELINE_FROM = 600
export const TIMELINE_TO = 2000

/**
 * Zaman xəttinin düzülüşü (saf): tarixli elementlər ilə sıralanır, x — 0…100 (%),
 * lane — etiketlər üst-üstə düşməsin deyə sətir (eyni sətirdə qonşular arasında ən azı `gap` %).
 */
export function timelineLayout(items = ARCH_ITEMS, { from = TIMELINE_FROM, to = TIMELINE_TO, gap = 11 } = {}) {
  const dated = items.filter(it => yearOf(it) != null).map(it => ({ ...it, year: yearOf(it) }))
    .sort((a, b) => a.year - b.year || a.page.localeCompare(b.page))
  const lastX = []
  const out = dated.map(it => {
    const x = Math.max(0, Math.min(100, ((it.year - from) / (to - from)) * 100))
    let lane = lastX.findIndex(v => x - v >= gap)
    if (lane < 0) { lane = lastX.length; lastX.push(x) } else lastX[lane] = x
    return { ...it, x: +x.toFixed(2), lane }
  })
  return { items: out, lanes: lastX.length }
}

/** Əsr xətləri (600, 700, … 2000) */
export const centuryTicks = (from = TIMELINE_FROM, to = TIMELINE_TO) => {
  const out = []
  for (let y = Math.ceil(from / 100) * 100; y <= to; y += 100) out.push({ year: y, x: +(((y - from) / (to - from)) * 100).toFixed(2) })
  return out
}

/** Yerlər üzrə qruplaşdırma (xəritədə bir yerdə bir neçə səhifə ola bilər) */
export function placesOf(items = ARCH_ITEMS) {
  const by = new Map()
  for (const it of items) {
    if (!by.has(it.place)) by.set(it.place, { id: it.place, ...ARCH_PLACES[it.place], items: [] })
    by.get(it.place).items.push(it)
  }
  return [...by.values()]
}
