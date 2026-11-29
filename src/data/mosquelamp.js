// ═══════════════════════════════════════════════════════
// /mosque-lamp — «Məmlük məscid lampası — qəndil» — dildən asılı olmayan məlumat:
// emalatxana addımları, muzey lampaları (muzeyin öz qeydindən: tarix, sifarişçi, inventar nömrəsi),
// nişanlar (blazon), faktlar, mənbələr, ayə istinadları.
// QAYDA:
// • Hər iddianın mənbə URL-i var (ML_SRC) və mənbə oxunub (Met Open Access API + Met səhifəsi, V&A Collections API).
// • Lampada hansı ayənin yazıldığı YALNIZ muzey qeydi ayənin nömrəsini deyirsə göstərilir (refs). Qicilis (V&A 580-1875) nömrə vermir — refs yoxdur. Nur ayəsi (24:35) — V&A 323-1900.
// • Mənbələr fərqli deyəndə göstərilmir: Aqbuğa mədrəsəsinin tarixi (V&A qeydində 1331 də, 1339–40 da var) yazılmır.
// • Ayə mətni: data/mosquelampAyahs.gen.js + public/data/mosquelamp-ayah (scripts/build-mosquelamp-ayah.mjs).
// • Lampadakı yazı şəkildə yazı DEYİL — mücərrəd, yazıya bənzər xətlərdir (components/mosquelamp/lampGeom.js).
// Mətnlər: components/mosquelamp/mosqueLampText.js.
// ═══════════════════════════════════════════════════════

const MET = 'https://www.metmuseum.org/art/collection/search/'
const VAM = 'https://collections.vam.ac.uk/item/'

// ── Mənbələr (ad mənbənin öz dilində, lang — ekran oxuyucusu və dil yoxlaması üçün) ──
export const ML_SRC = {
  metEssay: { label: 'The Met, Heilbrunn Timeline — “Enameled and Gilded Glass from Islamic Lands” (2002)', lang: 'en',
    url: 'https://www.metmuseum.org/essays/enameled-and-gilded-glass-from-islamic-lands' },
  wLamp: { label: 'Wikipedia — Mosque lamp', lang: 'en', url: 'https://en.wikipedia.org/wiki/Mosque_lamp' },
  metAydakin: { label: 'The Met 17.190.985 — Mosque Lamp for the Mausoleum of Amir Aydakin al-‘Ala’i al-Bunduqdar', lang: 'en', url: `${MET}447000` },
  metMihmandar: { label: 'The Met 91.1.1534 — Mosque Lamp of Amir Ahmad al-Mihmandar', lang: 'en', url: `${MET}444713` },
  metQawsun: { label: 'The Met 17.190.991 — Mosque Lamp of Amir Qawsun', lang: 'en', url: `${MET}447006` },
  metShaykhu: { label: 'The Met 91.1.1537 — Mosque Lamp of Amir Sayf al-Din Shaykhu', lang: 'en', url: `${MET}444716` },
  metBarquq: { label: 'The Met 17.190.989 — Mosque Lamp of Sultan Barquq', lang: 'en', url: `${MET}447004` },
  metColours: { label: 'The Met 17.190.992 — Mosque lamp (14th century)', lang: 'en', url: `${MET}447007` },
  vamBaybars: { label: 'V&A 322-1900 — Lamp of Sultan Baybars II', lang: 'en', url: `${VAM}O799/` },
  vamQijlis: { label: 'V&A 580-1875 — Lamp of Qijlis', lang: 'en', url: `${VAM}O1502/` },
  vamAqbugha: { label: 'V&A 1056-1869 — Lamp of Aqbugha', lang: 'en', url: `${VAM}O93/` },
  vamKafur: { label: 'V&A 6820-1860 — Lamp of Kafur al-Rumi', lang: 'en', url: `${VAM}O1768/` },
  vamHasan: { label: 'V&A 323-1900 — Lamp of Sultan Hasan', lang: 'en', url: `${VAM}O802/` },
  vamGreen: { label: 'V&A 329-1900 — Mosque lamp (green enamel inside)', lang: 'en', url: `${VAM}O815/` },
  vamBarquq: { label: 'V&A 321-1900 — Mosque lamp of Sultan Barquq', lang: 'en', url: `${VAM}O797/` },
}

// ── Emalatxana: lampa addım-addım (şəkil hər addımda bir qat əlavə edir) ──
export const ML_STEPS = [
  { id: 'blow', src: ['metQawsun', 'metShaykhu', 'metAydakin', 'vamHasan'] },
  { id: 'gild', src: ['metEssay'] },
  { id: 'enamel', src: ['metEssay', 'metColours', 'metBarquq'] },
  { id: 'fire', src: ['metEssay', 'wLamp'] },
  { id: 'light', src: ['vamHasan', 'wLamp', 'metMihmandar'] },
]
export const ML_STEP_IDS = ML_STEPS.map(s => s.id)

// ── Medalyondakı nişan (blazon) — yalnız muzey qeydinin təsvir etdiyi nişanlar ──
// Rənglər: qeyddə deyilən (napkin — ağ romb qırmızı fonda; crossbows — qırmızı qalxanda iki qızıl arbalet;
// shield — ağ dairədə qırmızı zolaq üstündə qızıl qalxan). Qılınc nişanının rəngini qeyd demir — sxematik.
export const ML_BLAZONS = [
  { id: 'napkin', lamp: 'aqbugha', src: ['vamAqbugha'] },
  { id: 'crossbows', lamp: 'aydakin', src: ['metAydakin'] },
  { id: 'shield', lamp: 'mihmandar', src: ['metMihmandar'] },
  { id: 'sword', lamp: 'qijlis', src: ['vamQijlis'] },
]
export const ML_BLAZON_IDS = ML_BLAZONS.map(b => b.id)

// ── Muzey lampaları (xronoloji). from — muzeyin verdiyi tarixin ilk ili (sıralama və test üçün); tarixin mətni — mosqueLampText.js (when).
// refs — muzey qeydinin lampada yazıldığını dediyi ayə (tam ayə saytın Quran mətnindən göstərilir).
export const ML_LAMPS = [
  { id: 'aydakin', museum: 'met', no: '17.190.985', from: 1285, src: ['metAydakin'] },
  { id: 'baybars', museum: 'vam', no: '322-1900', from: 1309, src: ['vamBaybars'] },
  { id: 'qijlis', museum: 'vam', no: '580-1875', from: 1320, src: ['vamQijlis'] },
  { id: 'mihmandar', museum: 'met', no: '91.1.1534', from: 1325, refs: ['9:18'], src: ['metMihmandar'] },
  { id: 'qawsun', museum: 'met', no: '17.190.991', from: 1329, src: ['metQawsun'] },
  { id: 'aqbugha', museum: 'vam', no: '1056-1869', from: 1340, refs: ['24:36'], src: ['vamAqbugha'] },
  { id: 'kafur', museum: 'vam', no: '6820-1860', from: 1342, src: ['vamKafur'] },
  { id: 'shaykhu', museum: 'met', no: '91.1.1537', from: 1349, src: ['metShaykhu'] },
  { id: 'hasan', museum: 'vam', no: '323-1900', from: 1360, refs: ['24:35'], src: ['vamHasan'] },
  { id: 'barquq', museum: 'met', no: '17.190.989', from: 1382, src: ['metBarquq', 'vamBarquq'] },
]

// ── Nur ayəsi (24:35): hansı muzey lampasında olduğu muzey qeydinə görə ──
export const ML_LIGHT_VERSE = '24:35'
export const ML_LIGHT_VERSE_LAMPS = ML_LAMPS.filter(l => (l.refs || []).includes(ML_LIGHT_VERSE)).map(l => l.id)

// ── Faktlar ──
export const ML_FACTS = [
  { id: 'origin', src: ['metEssay'] },
  { id: 'decline', src: ['metEssay'] },
  { id: 'donors', src: ['vamQijlis', 'metQawsun'] },
  { id: 'barquq59', src: ['vamBarquq'] },
  { id: 'green', src: ['vamGreen'] },
  { id: 'imitations', src: ['wLamp'] },
]

// Generatorun götürdüyü bütün ayələr (sıra: Nur ayəsi əvvəl)
export const ML_REFS = [ML_LIGHT_VERSE, ...new Set(ML_LAMPS.flatMap(l => l.refs || []).filter(r => r !== ML_LIGHT_VERSE))]

export const mlSrcList = (ids) => ids.map(id => ML_SRC[id]).filter(Boolean)
