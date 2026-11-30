// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — «Qübbətüs-Səxra» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər tarixi/memarlıq iddiasının oxunmuş mənbəsi var (DR_SRC). Mənbədə olmayan heç nə yazılmır.
// • Planın qurulması: Creswell, «Early Muslim Architecture» I (1969), s. 68–69 (8 dayaq + 16 sütun, 4 dayaq + 12 sütun), s. 72–74 — Mauss nəzəriyyəsi
//   (rotondanın xarici dairəsinə çəkilmiş iki çarpaz kvadrat → orta səkkizbucaq → iki böyük kvadrat və
//   dairə → xarici səkkizbucaq) və Creswell-in ölçü cədvəli (R = 11,15 m; AB = 15,70 m; DE = 20,59 m).
//   Həndəsə: drGeom.js. Səhifədə «Creswell-in təhlilinə görə» və «sxematik» deyilir.
// • Ölçülər: TDV «Kubbetü's-sahre» (günbəz 20,44 m; başlanğıcı 20,40 m, zirvəsi 35,30 m; alem 4,10 m;
//   divar 1,30 m qalın, 9,50 m hündür; kasnakda 16 pəncərə; 4 dayaq + 12 sütun). Britannica: divar ~11 m
//   (fərqli rəqəm — «mənbələr fərqlidir»).
// • Məscidül-Əqsa ilə fərq: Britannica (Əqsa məscidi meydanın cənub ucunda; ad bütün meydana da işlədilir),
//   TDV «Mescid-i Aksâ» (ətrafı ilə birlikdə Hərəm-i şərif).
// • Ayələr (4:171–172, İxlas 112:1–4) — TDV-yə görə yazı qurşağındadır; mətn saytın Quran məlumatından
//   generatorla (scripts/build-domerock-ayah.mjs → src/data/domeRockAyahs.gen.js + public/data/domerock-ayah/).
//   Britannica: yazılar Quran parçaları və onların təkrar ifadəsidir — kitabənin yazılışı fərqli ola bilər.
// • Hədis — yalnız istinad (Buxari 1189, hadith-api bölmə 20; mətn yazılmır).
// • Canlı varlıq yoxdur: şəkildə yalnız həndəsə və bitki naxışı. Siyasi şərh yoxdur.
// Mənbə adları xarici dildədir — lang atributu ilə. Mətnlər: drText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const DR_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Kubbetü’s-sahre', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kubbetus-sahre' },
  tdvAqsa: { label: 'TDV İslâm Ansiklopedisi — Mescid-i Aksâ', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/mescid-i-aksa' },
  britannica: { label: 'Encyclopaedia Britannica — Dome of the Rock', lang: 'en', url: 'https://www.britannica.com/topic/Dome-of-the-Rock' },
  britHist: { label: 'Encyclopaedia Britannica — Dome of the Rock: Historical context and construction', lang: 'en',
    url: 'https://www.britannica.com/topic/Dome-of-the-Rock/Historical-context-and-construction' },
  creswell: { label: 'K. A. C. Creswell, Early Muslim Architecture, vol. I (Oxford 1969), pp. 68–74 — Internet Archive', lang: 'en',
    url: 'https://archive.org/details/k.-a.-c.-creswell-1969.-early-muslim-architecture.-volume-i.-umayyads-a.-d.-622-750' },
  wiki: { label: 'Wikipedia — Dome of the Rock', lang: 'en', url: 'https://en.wikipedia.org/wiki/Dome_of_the_Rock' },
}

// ── Planın addım-addım qurulması (şəkildəki laylar bu sıra ilə görünür) ──
export const DR_STEPS = [
  { id: 'rock', src: ['tdv', 'britannica'] },
  { id: 'circle', src: ['creswell'] },
  { id: 'squares', src: ['creswell', 'tdv'] },
  { id: 'octagon', src: ['creswell'] },
  { id: 'outer', src: ['creswell', 'tdv', 'britannica'] },
  { id: 'arcade', src: ['creswell', 'britannica', 'tdv'] },
  { id: 'rotunda', src: ['tdv', 'britannica', 'creswell'] },
  { id: 'dome', src: ['tdv', 'britannica'] },
  { id: 'inscription', src: ['tdv', 'britannica'], refs: ['4:171-172', '112:1-4'] },
]
export const stepIndex = (id) => DR_STEPS.findIndex(s => s.id === id)

// ── Tarix (qısa, neytral) ──
export const DR_HISTORY = [
  { id: 'build', src: ['tdv', 'britHist'] },
  { id: 'abbasid', src: ['tdv'] },
  { id: 'crusade', src: ['tdv', 'britHist'] },
  { id: 'mamluk', src: ['tdv'] },
  { id: 'ottoman', src: ['tdv', 'britHist', 'wiki'] },
  { id: 'modern', src: ['britHist', 'tdv', 'wiki'] },
]

// ── Faktlar ──
export const DR_FACTS = [
  { id: 'oldest', src: ['britannica'] },
  { id: 'notMosque', src: ['britHist', 'tdv'] },
  { id: 'mosaic', src: ['tdv', 'britannica'] },
  { id: 'rock', src: ['tdv'] },
  { id: 'doors', src: ['tdv'] },
  { id: 'harmony', src: ['creswell'] },
]

// ── Hədis: yalnız istinad (Buxari, hadith-api: bölmə 20 «Məkkə və Mədinə məscidində namazın fəziləti»,
//    1189 — «üç məscid»; ara-bukhari keşində yoxlanıb) ──
export const DR_HADITH = [{ book: 'bukhari', sec: 20, n: 1189, label: 'Buxari 1189' }]

// Generatorun yığdığı ayələr: aralıqlar ayə-ayə açılır
export function expandRef(r) {
  const [s, rest] = r.split(':')
  const [a, b = a] = rest.split('-').map(Number)
  return Array.from({ length: b - a + 1 }, (_, i) => `${s}:${a + i}`)
}
export const DR_RANGES = [...new Set(DR_STEPS.flatMap(s => s.refs || []))]
export const DR_REFS = DR_RANGES.flatMap(expandRef)

export const srcList = (ids) => ids.map(id => DR_SRC[id]).filter(Boolean)
