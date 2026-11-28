// ═══════════════════════════════════════════════════════
// /kiswa və /hilye — dildən asılı olmayan məlumat: hissələr, ayə istinadları, mənbələr.
// QAYDA (content-review spec, 2026-11-28):
// • Kisva: yalnız mənbənin dediyi. Bugünkü kəmərin ayə siyahısı heç bir mənbədə yoxdur — ayələr yalnız
//   tarixli MUZEY nümunələrində göstərilir. Çəki, karat, fabrik tarixləri yoxdur.
// • Hilyə: quruluş — TDV İslâm Ansiklopedisi «Hilye». Göbəkdəki hədis mətni GÖSTƏRİLMİR (Tirmizi 3638 — zəif).
// • Ayə mətni: data/kiswaHilyeAyahs.gen.js + public/data/kiswa-hilye-ayah (scripts/build-kiswa-hilye-ayah.mjs).
// Mənbə adları (nəşr adı + tarix) tərcümə olunmur. Mətnlər: components/kiswa/kiswaText.js, components/hilye/hilyeText.js.
// ═══════════════════════════════════════════════════════

/** "3:95-97" → ['3:95','3:96','3:97'] */
export function expandRange(r) {
  const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(r)
  if (!m) return []
  const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a
  const out = []
  for (let i = a; i <= b; i++) out.push(`${s}:${i}`)
  return out
}

// ── Mənbələr ──
export const KS_SRC = {
  aj2026: { label: 'Al Jazeera, 25.05.2026', url: 'https://www.aljazeera.com/features/2026/5/25/whats-inside-the-kaaba-and-what-covers-it-the-story-of-the-kiswah' },
  okaz: { label: 'Okaz, 2101075', url: 'https://www.okaz.com.sa/news/local/2101075' },
  an2020: { label: 'Arab News, 23.07.2020', url: 'https://www.arabnews.com/saudi-arabia/the-kiswa-the-story-behind-the-covering-of-the-holy-kaaba-1708721' },
  an2022: { label: 'Arab News, 30.07.2022', url: 'https://www.arabnews.com/node/2132396/amp' },
  an2026: { label: 'Arab News, 16.06.2026', url: 'https://www.arabnews.com/node/2647397/saudi-arabia' },
  kt2026: { label: 'Khaleej Times, 16.06.2026', url: 'https://www.khaleejtimes.com/world/gulf/holy-kaaba-kiswa-1448ah-saudi-arabia-history-craft' },
  gn2022: { label: 'Gulf News (SPA), 2022', url: 'https://gulfnews.com/world/gulf/saudi/for-first-time-in-history-saudi-arabia-replaces-kaabas-kiswa-on-muharram-1-1.89608481' },
  ajnet: { label: 'Al Jazeera Net, 2015; 07.07.2022', url: 'https://www.ajnet.me/encyclopedia/2015/9/8/%D9%83%D8%B3%D9%88%D8%A9-%D8%A7%D9%84%D9%83%D8%B9%D8%A8%D8%A9' },
  khaliliBelt: { label: 'Khalili Collections — Google Arts & Culture, «Panel from the Belt of the Ka‘bah»', url: 'https://artsandculture.google.com/asset/panel-from-the-belt-of-the-ka-bah/qgGgpDbBqaLlfA' },
}

// ── Kisvanın hissələri (şəkildəki sıra ilə) ──
// refs — yalnız mənbənin dediyi ayə (künc panelləri: İxlas); museum — tarixli nümunə (bugünkü deyil)
export const KS_PARTS = [
  { id: 'hizam', src: ['aj2026', 'okaz', 'an2020'], museum: 'khalili39a' },
  { id: 'sitara', src: ['aj2026'], museum: 'curtain1272' },
  { id: 'corners', src: ['kt2026', 'okaz', 'khaliliBelt'], refs: ['112:1-4'] },
  { id: 'qanadil', src: ['kt2026'] },
  { id: 'dedication', src: ['ajnet'], museum: 'abdulaziz1278' },
]

// ── Tarixi muzey nümunələri (BUGÜNKÜ KİSVA DEYİL) ──
export const KS_MUSEUM = [
  { id: 'khalili39a', refs: ['3:95-97'], src: 'Khalili Collections', url: 'https://www.khalilicollections.org/?p=944' },
  { id: 'akm823', refs: ['22:27-29'], src: 'Aga Khan Museum (Ithra, Simerg)', url: 'https://ithraeyat.ithra.com/editions/joy/ceremonial-belt-the-hizam-of-kiswa' },
  { id: 'khaliliCairo', refs: ['22:26-27'], src: 'Google Arts & Culture — Khalili Collections', url: 'https://artsandculture.google.com/asset/section-from-the-hizam-or-belt-of-the-ka-bah/dAHvehj6pcyOrg' },
  { id: 'abdulaziz1278', refs: ['22:27-28', '112:1-4'], src: 'Google Arts & Culture — Khalili Collections', url: 'https://artsandculture.google.com/asset/the-last-section-from-the-hizam-of-the-ka-bah-with-dedication/AQFqjTCz4reyfQ' },
  { id: 'qnlZuhdi', refs: ['2:125'], src: 'Qatar National Library', url: 'https://qnl.qa/en/blogs/11800' },
  { id: 'curtain1272', refs: ['112:1-4', '106:1-4', '27:30', '17:80', '48:27'], src: 'Loyola University Chicago — Khalili Collections', url: 'https://libapps.luc.edu/digitalexhibits/s/honr212spring01/page/zayna-s2' },
]
export const KS_MUSEUM_BY_ID = Object.fromEntries(KS_MUSEUM.map(m => [m.id, m]))

// ── Faktlar (hər birinin mənbəyi) ──
export const KS_FACTS = [
  { id: 'cloth', src: ['an2026'] },
  { id: 'thread', src: ['an2026', 'kt2026'] },
  { id: 'belt', src: ['aj2026', 'okaz'] },
  { id: 'height', src: ['okaz', 'an2026'] },
  { id: 'craft', src: ['an2020', 'okaz'] },
  { id: 'yearly', src: ['an2020'] },
  { id: 'muharram', src: ['an2022', 'gn2022', 'kt2026', 'an2026'] },
  { id: 'complex', src: ['an2020', 'kt2026'] },
  { id: 'mahdi', src: ['ajnet'] },
]

// ── Hilyə ──
export const HL_TDV = {
  label: 'TDV İslâm Ansiklopedisi, «HİLYE» (Mustafa İsmet Uzun; hat: M. Uğur Derman), c. 18, s. 47–51, 1998; 28.10.2020',
  url: 'https://islamansiklopedisi.org.tr/hilye',
  lang: 'tr', // türkcə mənbə adı — səhifə dilindən fərqli işarələnir
}
// Göbəkdəki mətnin hədisi — mətni göstərilmir, yalnız dərəcə və keçid (hadith-api, olduğu kimi)
export const HL_HADITH = {
  n: 3638,
  url: 'https://sunnah.com/tirmidhi:3638',
  grades: ['Al-Albani', 'Ahmad Shakir', 'Zubair Ali Zai'],
}
// Lövhənin hissələri (TDV sırası): basmakam → göbək → hilal → 4 xəlifə → ayə → ətək → qoltuq → pərvaz
export const HL_PARTS = [
  { id: 'basmakam', refs: ['1:1'], tdvRef: '27:30' },
  { id: 'gobek' },
  { id: 'hilal' },
  { id: 'halife' },
  { id: 'ayet', refs: ['21:107'], also: ['68:4', '48:28-29'] },
  { id: 'etek' },
  { id: 'koltuk' },
  { id: 'pervaz' },
]
// Künclərdəki dörd xəlifənin adı (lövhədə ərəbcə yazılır; ad, dini mətn deyil)
export const HL_CALIPHS = [
  { id: 'abubakr', ar: 'أبو بكر' },
  { id: 'umar', ar: 'عمر' },
  { id: 'uthman', ar: 'عثمان' },
  { id: 'ali', ar: 'علي' },
]

// Generatorun yığdığı bütün ayələr (gen.js və public/data üçün)
export const KH_REFS = [...new Set([
  ...KS_PARTS.flatMap(p => p.refs || []),
  ...KS_MUSEUM.flatMap(m => m.refs),
  ...HL_PARTS.flatMap(p => p.refs || []),
].flatMap(expandRange))]
