// ═══════════════════════════════════════════════════════
// /mihrab — «Mehrab və qiblə» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər tarixi iddianın mənbəsi var (MH_SRC). Mənbədə olmayan heç nə yazılmır.
// • Mənbələr fərqli deyəndə — göstərilmir: «mehrab» sözünün Quranda neçə dəfə keçməsi (TDV: dörd yer,
//   Vikipediya «Qibla»: bir dəfə) və əl-Xəlilinin cədvəlinin en aralığı (TDV 10°–56°, Vikipediya 10°–50°).
// • Qiblənin bugünkü (böyük dairə) istiqaməti burada YAZILMIR — saytın ortaq həndəsəsi ilə hesablanır
//   (utils/rasdQibla.js → bearing, KAABA; /qibla ilə eyni). Ənənəvi istiqamətlər (gündoğan, Süheyl…) —
//   mihrabGeom.js-də astronomik düsturla.
// • Fərqli istiqamətli məscidlər: yalnız akademik mənbələrdəki rəqəmlər (King, Bonine — Vikipediya «Qibla»
//   onlara istinad edir); qeyri-elmi nəzəriyyələr yoxdur.
// • Ayələr (2:144, 3:37) — yalnız istinad; mətn saytın Quran məlumatından generatorla
//   (scripts/build-mihrab-ayah.mjs → src/data/mihrabAyahs.gen.js + public/data/mihrab-ayah/<dil>.json).
// Mənbə adları xarici dildədir — lang atributu ilə. Mətnlər: mihrabText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const MH_SRC = {
  tdvMihrap: { label: 'TDV İslâm Ansiklopedisi — Mihrap', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/mihrap' },
  tdvKible: { label: 'TDV İslâm Ansiklopedisi — Kıble (Kıble tayini)', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kible' },
  wQibla: { label: 'Wikipedia — Qibla', lang: 'en', url: 'https://en.wikipedia.org/wiki/Qibla' },
  kingSG: { label: 'David A. King — Islamic Sacred Geography and Finding the Qibla by the Sun and Stars (Muslim Heritage)', lang: 'en',
    url: 'https://muslimheritage.com/islamic-sacred-geography/' },
  kingFaces: { label: 'David A. King — Faces of the Kaaba (Muslim Heritage)', lang: 'en', url: 'https://muslimheritage.com/sacred-geography/' },
  metIsfahan: { label: 'The Met — Mihrab (Prayer Niche), Isfahan, 1354–55 (39.20)', lang: 'en',
    url: 'https://www.metmuseum.org/art/collection/search/449537' },
  metKashan: { label: 'The Met — Tile with Niche Design and Inscription, Kashan (40.181.4)', lang: 'en',
    url: 'https://www.metmuseum.org/art/collection/search/450361' },
}

// ── Mehrabın addım-addım qurulması (şəkildəki laylar bu sıra ilə görünür) ──
export const MH_STEPS = [
  { id: 'wall', src: ['tdvMihrap', 'wQibla'] },
  { id: 'niche', src: ['tdvMihrap'] },
  { id: 'columns', src: ['tdvMihrap'] },
  { id: 'arch', src: ['tdvMihrap'] },
  { id: 'hood', src: ['tdvMihrap'] },
  { id: 'frame', src: ['tdvMihrap'] },
  { id: 'inscription', src: ['tdvMihrap'], refs: ['2:144', '3:37'] },
  { id: 'crest', src: ['tdvMihrap'] },
]

// ── Üslublar: şəklin parametrləri (mihrabGeom.js) + mənbə ──
// plan: nişin yuxarıdan forması; hood: kavsara; cols: sütunçələr; arch: tağ; crest: tepelik var/yox
export const MH_STYLES = [
  { id: 'early', plan: 'semi', hood: 'fluted', cols: 'twisted', arch: 'round', frame: 'plain', crest: false, src: ['tdvMihrap'] },
  { id: 'mamluk', plan: 'semi', hood: 'ablaq', cols: 'double', arch: 'pointed', frame: 'panels', crest: false, src: ['tdvMihrap'] },
  { id: 'ottoman', plan: 'penta', hood: 'muqarnas', cols: 'single', arch: 'pointed', frame: 'marble', crest: true, src: ['tdvMihrap'] },
  { id: 'tile', plan: 'rect', hood: 'tile', cols: 'single', arch: 'pointed', frame: 'tile', crest: false, src: ['tdvMihrap', 'metIsfahan', 'metKashan'] },
]

// ── Ənənəvi üsulla qiblə: bölgə → ənənəvi istiqamət (TDV, Vikipediya) və nümunə şəhər ──
// kind: equinoxSunrise (gecə-gündüz bərabərliyində gündoğan), poleStar (Qütb ulduzu),
// canopusRise (Süheylin doğduğu yer), winterSunset (qış ortasında günbatan), equinoxSunset
// city — bugünkü hesab üçün nümunə şəhərin koordinatı (mənbədə bölgə adı var, şəhər bizim seçimimizdir)
export const MH_REGIONS = [
  { id: 'maghrib', kind: 'equinoxSunrise', lat: 34.0331, lng: -5.0003, src: ['tdvKible', 'wQibla'] },
  { id: 'yemen', kind: 'poleStar', lat: 15.3694, lng: 44.191, src: ['tdvKible', 'wQibla'] },
  { id: 'syria', kind: 'canopusRise', lat: 33.5138, lng: 36.2765, src: ['tdvKible', 'wQibla'] },
  { id: 'iraq', kind: 'winterSunset', lat: 33.3152, lng: 44.3661, src: ['tdvKible', 'wQibla', 'kingFaces'] },
  { id: 'india', kind: 'equinoxSunset', lat: 28.6139, lng: 77.209, src: ['tdvKible', 'wQibla'] },
]

// ── Qiblə tapmağın üç yolu (kartlar) ──
export const MH_METHODS = [
  { id: 'folk', src: ['tdvKible', 'kingSG'] },
  { id: 'sacred', src: ['kingSG', 'kingFaces'] },
  { id: 'astro', src: ['tdvKible', 'wQibla', 'kingSG'] },
]

// ── Fərqli istiqamətli məscidlər: mənbədə yazılan dərəcələr (şimaldan saat əqrəbi ilə) ──
// dirs: { id, deg } və ya { id, range: [a, b] } — mətn mihrabText.cases[case].dirs[id]
// lat/lng — bugünkü qiblənin hesabı üçün (şəhərin mərkəzi, təxmini)
export const MH_CASES = [
  { id: 'cairo', lat: 30.0444, lng: 31.2357, src: ['wQibla'],
    dirs: [{ id: 'east', deg: 90 }, { id: 'sahaba', deg: 117 }, { id: 'astro', deg: 127 }, { id: 'tulun', deg: 141 },
      { id: 'canopusRise', deg: 156 }, { id: 'south', deg: 180 }, { id: 'canopusSet', deg: 204 }] },
  { id: 'cordoba', lat: 37.8789, lng: -4.7794, src: ['wQibla', 'kingFaces'],
    dirs: [{ id: 'a', deg: 113 }, { id: 'b', deg: 120 }, { id: 'c', deg: 135 }, { id: 'd', deg: 150 }, { id: 'e', deg: 180 }] },
  { id: 'samarkand', lat: 39.6542, lng: 66.9597, src: ['wQibla'],
    dirs: [{ id: 'a', deg: 180 }, { id: 'b', deg: 225 }, { id: 'c', deg: 230 }, { id: 'd', deg: 240 }, { id: 'e', deg: 270 }] },
  { id: 'morocco', lat: 34.0331, lng: -5.0003, src: ['wQibla'],
    dirs: [{ id: 'old1', range: [155, 160] }, { id: 'old2', range: [120, 130] }, { id: 'modern', range: [91, 97] }] },
  { id: 'tunisia', lat: 35.6781, lng: 10.0963, src: ['wQibla'],
    dirs: [{ id: 'kairouan', deg: 147 }, { id: 'sousse', deg: 163 }, { id: 'modern', range: [110, 113] }] },
]

// ── Faktlar ──
export const MH_FACTS = [
  { id: 'oldest', src: ['tdvMihrap'] },
  { id: 'many', src: ['tdvMihrap'] },
  { id: 'isfahan', src: ['metIsfahan'] },
  { id: 'kashan', src: ['metKashan', 'tdvMihrap'] },
  { id: 'kaaba', src: ['kingFaces', 'kingSG'] },
  { id: 'cordoba', src: ['tdvMihrap'] },
]

// Generatorun yığdığı ayələr (mehrablarda tez-tez yazılan iki ayə — TDV)
export const MH_REFS = [...new Set(MH_STEPS.flatMap(s => s.refs || []))]

export const srcList = (ids) => ids.map(id => MH_SRC[id]).filter(Boolean)
