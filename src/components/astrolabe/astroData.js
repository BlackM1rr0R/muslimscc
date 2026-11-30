// ═══════════════════════════════════════════════════════
// /astrolabe — «Usturlab» — məlumat (dildən asılı olmayan hissə) və mənbələr.
// QAYDA: hər tarixi iddianın mənbəsi var (AS_SRC); yalnız oxunmuş səhifələr. Mənbələr fərqlənəndə fərq açıq yazılır.
// • Ulduzlar: yalnız beynəlxalq adı ərəbcədən gələnlər (Vikipediya «List of Arabic star names» — ad-Dabarān,
//   Rijl al-Jabbār, Yad al-Jawzāʾ, al-Fard, al-Qāʾid, Nayyir al-Fakkah, an-Nasr al-Wāqiʿ, an-Nasr aṭ-Ṭāʾir,
//   Surrat al-Faras). Koordinatlar J2000 (data/brightStars.js və data/starNamesAr.js EXTRA_STARS ilə eyni).
//   Bürc fiqurları çəkilmir — yalnız göstərici (canlı təsviri yoxdur).
// • Lövhələr: tapşırıqdakı dörd şəhər; uzunluq lazım deyil — usturlab həqiqi günəş vaxtını göstərir.
// Mətnlər: astroText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const AS_SRC = {
  tdvUsturlap: { label: 'TDV İslâm Ansiklopedisi — Usturlap', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/usturlap' },
  tdvFezari: { label: 'TDV İslâm Ansiklopedisi — Fezârî, Muhammed b. İbrâhim', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/fezari-muhammed-b-ibrahim' },
  tdvMikat: { label: 'TDV İslâm Ansiklopedisi — İlm-i mîkāt', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/ilm-i-mikat' },
  wIjliyya: { label: 'Wikipedia — Al-ʻIjliyyah', lang: 'en', url: 'https://en.wikipedia.org/wiki/Mariam_al-Asturlabi' },
  wSufi: { label: 'Wikipedia — Abd al-Rahman al-Sufi', lang: 'en', url: 'https://en.wikipedia.org/wiki/Abd_al-Rahman_al-Sufi' },
  wMuwaqqit: { label: 'Wikipedia — Muwaqqit', lang: 'en', url: 'https://en.wikipedia.org/wiki/Muwaqqit' },
  wStarNames: { label: 'Wikipedia — List of Arabic star names', lang: 'en', url: 'https://en.wikipedia.org/wiki/List_of_Arabic_star_names' },
  mhsHome: { label: 'History of Science Museum, Oxford — The Astrolabe', lang: 'en', url: 'https://www.mhs.ox.ac.uk/astrolabe/' },
  mhsFaith: { label: 'History of Science Museum, Oxford — Faith', lang: 'en', url: 'https://www.mhs.ox.ac.uk/astrolabe/exhibition/faith.html' },
  mhsSacred: { label: 'History of Science Museum, Oxford — Mecca plate, Toledo 1068', lang: 'en', url: 'https://www.mhs.ox.ac.uk/astrolabe/exhibition/sacred.html' },
  mhsPrayer: { label: 'History of Science Museum, Oxford — Astrolabe by Muhammad Muqim, Lahore', lang: 'en', url: 'https://www.mhs.ox.ac.uk/astrolabe/exhibition/prayer.html' },
  mhsChrono: { label: 'History of Science Museum, Oxford — Chronology', lang: 'en', url: 'https://www.mhs.ox.ac.uk/astrolabe/exhibition/chronology.html' },
  metRasulid: { label: 'The Met — Astrolabe of ʿUmar ibn Yusuf al-Muzaffari, 1291', lang: 'en', url: 'https://www.metmuseum.org/art/collection/search/444408' },
  metMashhad: { label: 'The Met — Planispheric astrolabe, Mashhad, 1654–55', lang: 'en', url: 'https://www.metmuseum.org/art/collection/search/451699' },
}
export const srcList = (ids) => ids.map(id => AS_SRC[id]).filter(Boolean)

// Lövhələr (tympan) — enlik dərəcə ilə
export const AS_CITIES = [
  { id: 'baku', lat: 40.4 },
  { id: 'makkah', lat: 21.4 },
  { id: 'istanbul', lat: 41.0 },
  { id: 'cairo', lat: 30.0 },
]
export const DEFAULT_CITY = 'baku'

// Örümçəyin göstəriciləri: [id, α°, δ° (J2000), ərəbcə ad]
// lang-ok: ulduz adları ərəbcə və beynəlxalq yazılışdadır
export const AS_STARS = [
  { id: 'alpheratz', ra: 2.10, dec: 29.09, ar: 'سرة الفرس', intl: 'Alpheratz' },
  { id: 'aldebaran', ra: 68.98, dec: 16.51, ar: 'الدبران', intl: 'Aldebaran' },
  { id: 'rigel', ra: 78.63, dec: -8.20, ar: 'رجل الجبار', intl: 'Rigel' },
  { id: 'betelgeuse', ra: 88.79, dec: 7.41, ar: 'يد الجوزاء', intl: 'Betelgeuse' },
  { id: 'alphard', ra: 141.90, dec: -8.66, ar: 'الفرد', intl: 'Alphard' },
  { id: 'alkaid', ra: 206.89, dec: 49.31, ar: 'القائد', intl: 'Alkaid' },
  { id: 'alphecca', ra: 233.67, dec: 26.71, ar: 'نير الفكة', intl: 'Alphecca' },
  { id: 'vega', ra: 279.23, dec: 38.78, ar: 'النسر الواقع', intl: 'Vega' },
  { id: 'altair', ra: 297.70, dec: 8.87, ar: 'النسر الطائر', intl: 'Altair' },
]
export const starById = (id) => AS_STARS.find(s => s.id === id)

// Addım-addım tapşırıq: 15 yanvar, həqiqi günəş vaxtı ilə 19:00 — bu ulduzlar dörd şəhərin hamısında üfüqdən 25°+ yuxarıdadır
export const SCENARIO = { day: 15, hours: 19, stars: ['rigel', 'betelgeuse', 'aldebaran', 'alpheratz'], star: 'rigel' }

// Hissələr (TDV «Usturlap»: ana gövdə, dərəcəli halqa, lövhə, örümçək, cetvel; arxada alidada)
export const AS_PARTS = ['mater', 'plate', 'rete', 'rule', 'alidade']

// Tarix kartları — hər birinin mənbəsi
export const AS_HISTORY = [
  { id: 'fazari', years: '† 190/806 (?)', src: ['tdvUsturlap', 'tdvFezari'] },
  { id: 'sufi', years: '903–986', src: ['tdvUsturlap', 'wSufi'] },
  { id: 'ijliyya', years: 'X', src: ['wIjliyya'] },
  { id: 'muwaqqit', years: 'XIII–XIX', src: ['wMuwaqqit', 'tdvMikat'] },
]

// Muzey usturlabları (yalnız muzeyin öz səhifəsində oxunan məlumat)
export const AS_MUSEUM = [
  { id: 'khafif', museum: 'mhs', inv: 'Inv. 47632', src: ['mhsChrono'] },
  { id: 'isfahan', museum: 'mhs', inv: 'Inv. 33767', src: ['mhsChrono'] },
  { id: 'toledo', museum: 'mhs', inv: 'Inv. 55331', src: ['mhsSacred'] },
  { id: 'rasulid', museum: 'met', inv: '91.1.535a–h', src: ['metRasulid'] },
  { id: 'lahore', museum: 'mhs', inv: 'Inv. 37530', src: ['mhsPrayer'] },
  { id: 'mashhad', museum: 'met', inv: '63.166a–j', src: ['metMashhad'] },
]
export const AS_MUSEUM_SRC = ['mhsHome', 'mhsFaith']
