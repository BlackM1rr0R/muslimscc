// ═══════════════════════════════════════════════════════
// /zamzam — «Zəmzəm quyusu» — məlumat (dildən asılı olmayan hissə) və kəsiyin həndəsəsi (təmiz modul).
// QAYDA:
// • Hər rəqəm və iddia mənbədən (ZZ_SRC). Mənbədə olmayan heç nə yazılmır.
// • Mənbələr fərqli deyəndə: ya qeyd olunur, ya göstərilmir —
//   – Kəbədən məsafə: SGS «təxminən 20 m», Saudipedia «təxminən 21 m» → mətndə hər ikisi;
//   – zirzəminin dərinliyi: Saudipedia 2,7 m, Arab News 2,5 m → göstərilmir;
//   – Kudai layihəsinin açılış ili: Arab News 2011 «keçən sentyabr» (2010), Arab News 2022 «2013» → göstərilmir;
//   – quyunun dərinliyi: SGS «təxminən 30,5 m», amma laylar 13,5 + 0,5 + 17 = 31 m → qeyd olunur, şəkil laylara görədir.
// • Hacər və İsmail: yalnız bir sətirlik istinad + saytın hədis kitabxanası (Buxari 3364). Hədisin mətni
//   yazılmır və nəql edilmir (content-review gözləyir). Fiqh (necə içmək) YOXDUR. Sağlamlıq iddiaları YOXDUR.
// • Mənbə adları xarici dildədir — lang atributu ilə (routes.spec «başqa dilin izi» testi).
// Mətnlər: zamzamText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const ZZ_SRC = {
  // Səudiyyə Geoloji Xidmətinin Zəmzəm Tədqiqat Mərkəzi (rəsmi səhifənin arxiv nüsxəsi, 2013)
  sgs: { label: 'Saudi Geological Survey — Zamzam Studies and Research Centre (archive, 2013)', lang: 'en',
    url: 'https://web.archive.org/web/20130619152954/http://www.sgs.org.sa/english/earth/pages/zamzam.aspx' },
  // Saudipedia — Səudiyyə Media Nazirliyinin ensiklopediyası
  spWell: { label: 'Saudipedia — Zamzam Well', lang: 'en', url: 'https://saudipedia.com/en/zamzam-well' },
  // Saudipedia — Zəmzəm suyunun çıxarılması mərhələləri (polad xətlər ≈4 km; Arab News stansiyanı 5 km cənubda yazır)
  spStages: { label: 'Saudipedia — List of Zamzam Water Extraction Stages', lang: 'en', url: 'https://saudipedia.com/en/article/3928/religion/the-grand-mosque/list-of-zamzam-water-extraction-stages' },
  spCenter: { label: 'Saudipedia — Zamzam Studies and Research Center', lang: 'en', url: 'https://saudipedia.com/en/zamzam-studies-and-research-center' },
  an2022: { label: 'Arab News, 07.04.2022', lang: 'en',
    url: 'https://www.arabnews.com/saudi-arabia/how-saudi-authorities-overseeing-the-holy-zamzam-well-have-moved-with-the-times-2058881' },
  an2011: { label: 'Arab News, 08.05.2011', lang: 'en', url: 'https://www.arabnews.com/node/376786' },
}

// ── Rəqəmlər (yalnız mənbədən; mətnlərdəki rəqəmlər bunlarla yoxlanır — tests/unit/zamzam.test.js) ──
export const ZZ_NUM = {
  depth: 30.5, // SGS: «about 30.5 m deep»
  alluvium: 13.5, weathered: 0.5, bedrock: 17, collar: 1, // SGS: laylar və beton boyunluq
  diaMin: 1.08, diaMax: 2.66, // SGS: daxili diametr
  eastOfKaaba: 20, eastOfKaabaSp: 21, // SGS 20 m, Saudipedia ~21 m
  wadiKm2: 60, // SGS: Vadi İbrahim allüviumunun sahəsi
  annualM3: 500000, extra1432: 92000, // SGS: illik çəkim həddi, h. 1432 üçün əlavə
  pipeKm: 5, kudaiM3: 10000, madinahM3: 16000, tankerL: 400000, // Arab News 2022 (nasos sürəti 18,5 l/s çıxarıldı: Saudipedia iki nasos üçün 360 m³/saat yazır — fərqli)
}

// ── Kəsikdəki hissələr (şəkildəki nömrə sırası ilə: yuxarıdan aşağı, sonra nasos və tarixi təsvir) ──
export const ZZ_PARTS = [
  { id: 'opening', src: ['sgs', 'spWell', 'an2022'] },
  { id: 'alluvium', src: ['sgs', 'an2022'] },
  { id: 'weathered', src: ['sgs'] },
  { id: 'bedrock', src: ['sgs'] },
  { id: 'pump', src: ['sgs', 'spWell', 'an2022'] },
  { id: 'springs', src: ['spWell', 'sgs'], history: true },
]

// ── Paylama: quyudan iki məscidə qədər (Kral Abdullah Zəmzəm layihəsi) ──
export const ZZ_SUPPLY = [
  { id: 'well', src: ['an2022', 'sgs'] },
  { id: 'pipe', src: ['an2022', 'spStages'] },
  { id: 'plant', src: ['sgs', 'an2022', 'spWell'] },
  { id: 'reservoir', src: ['an2022', 'sgs'] },
  { id: 'haram', src: ['sgs', 'an2022', 'an2011'] },
  { id: 'tankers', src: ['sgs', 'an2022'] },
  { id: 'madinah', src: ['an2022', 'sgs'] },
]

// ── Tarix (yalnız mənbəsi olanlar; illər mənbədəki kimi) ──
// hadith — saytın hədis kitabxanasına istinad (mətn yazılmır); reported — «mənbələrdə rəvayət olunur»
export const ZZ_HISTORY = [
  { id: 'origin', src: ['spWell', 'sgs'], hadith: ['bukhari3364'] },
  { id: 'abdulmuttalib', src: ['spWell'], reported: true },
  { id: 'abbasid', src: ['spWell'] },
  { id: 'pump1953', src: ['spWell'] },
  { id: 'mataf', src: ['spWell', 'an2022', 'sgs'] },
  { id: 'clean1979', src: ['spWell'] },
  { id: 'center2000', src: ['spCenter'] },
  { id: 'roof2003', src: ['spWell', 'sgs'] },
  { id: 'kudai', src: ['an2022', 'an2011', 'spWell'] },
]

// ── Faktlar ──
export const ZZ_FACTS = [
  { id: 'place', src: ['sgs', 'spWell'] },
  { id: 'limit', src: ['sgs'] },
  { id: 'season', src: ['sgs'] },
  { id: 'recharge', src: ['sgs'] },
  { id: 'monitor', src: ['sgs'] },
]

// Saytın hədis kitabxanasına keçid (hadith-api nömrəsi; Buxari «Peyğəmbərlər» kitabı = 60)
export const ZZ_HADITH = {
  bukhari3364: { book: 'bukhari', sec: 60, n: 3364, label: 'Buxari 3364' },
}
export const ZZ_HADITH_LINKS = [
  { label: 'sunnah.com — Sahih al-Bukhari 3364', lang: 'en', url: 'https://sunnah.com/bukhari:3364' },
]

export const srcList = (ids) => ids.map(id => ZZ_SRC[id]).filter(Boolean)

// ═══ Kəsiyin həndəsəsi (SVG, viewBox 0 0 480 360) ═══
// Şaquli miqyas — real (K px/m), üfüqi miqyas BÖYÜDÜLÜB (quyu ensiz olardı).
export const ART = { w: 480, h: 360, top: 66, surface: 36, k: 9, shaftX: 196, shaftW: 40 }

/** Dərinlik (m) → SVG y */
export const depthY = (m) => +(ART.top + m * ART.k).toFixed(2)

/** Laylar: quyunun ağzından dibinə qədər (SGS: allüvium 13,5 m → aşınmış qaya 0,5 m → diorit 17 m) */
export function layerBands() {
  let d = 0
  return [['alluvium', ZZ_NUM.alluvium], ['weathered', ZZ_NUM.weathered], ['bedrock', ZZ_NUM.bedrock]].map(([id, th]) => {
    const b = { id, from: d, to: d + th, y0: depthY(d), y1: depthY(d + th) }
    d += th
    return b
  })
}

// Su səviyyəsi SXEMATİKDİR (mənbədə rəqəm yoxdur): nasos işləyəndə bir az enir, hədd xəttinin üstündə qalır.
export const LEVEL = { rest: 9.5, drawdown: 2, threshold: 12.5, pipeEnd: 12.2 }

// ═══ Paylama sxemi (SupplyFlow.jsx, viewBox 0 0 480 200) ═══
// Düyünlər (viewBox 0 0 480 200) — sıra ZZ_SUPPLY ilə eynidir
export const NODES = {
  well: { x: 40, y: 100 },
  pipe: { x: 104, y: 100 },
  plant: { x: 190, y: 100 },
  reservoir: { x: 290, y: 102 },
  haram: { x: 422, y: 46 },
  tankers: { x: 394, y: 158 },
  madinah: { x: 452, y: 158 },
}
// Su boruları — yalnız üfüqi/şaquli seqmentlər (axın ştrixi transform ilə hərəkət edir)
export const SEGMENTS = [
  { x0: 58, y0: 100, x1: 150, y1: 100, d: 0 },
  { x0: 230, y0: 100, x1: 262, y1: 100, d: 0.6 },
  { x0: 318, y0: 100, x1: 350, y1: 100, d: 0.9 },
  { x0: 350, y0: 100, x1: 350, y1: 46, d: 1.1 },
  { x0: 350, y0: 46, x1: 398, y1: 46, d: 1.4 },
  { x0: 350, y0: 100, x1: 350, y1: 158, d: 1.1 },
  { x0: 350, y0: 158, x1: 372, y1: 158, d: 1.4 },
]

/** Rəqəmi dilə görə yaz: az/ru/tr — vergül, en/ar — nöqtə; minliklər boşluqla (ar/en — vergül). Döngüdə Intl yoxdur. */
export function fmtNum(x, lang) {
  const comma = lang === 'az' || lang === 'ru' || lang === 'tr'
  const [i, f] = String(x).split('.')
  const sep = comma ? (lang === 'tr' ? '.' : ' ') : ','
  const int = i.length > 4 || (i.length === 4 && !comma) ? i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) : i
  return f ? `${int}${comma ? ',' : '.'}${f}` : int
}
