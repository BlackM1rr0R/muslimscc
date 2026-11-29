// ═══════════════════════════════════════════════════════
// /bayt-al-hikma — «Beytül-Hikmə və tərcümə hərəkatı» — məlumat (dildən asılı olmayan hissə) və xəritə həndəsəsi.
// QAYDA: hər iddianın mənbəsi var (BH_SRC). Mənbədə olmayan heç nə yazılmır.
// • Mübahisə: Beytül-Hikmənin nə olduğu — TDV (M. Kaya) «tərcümə bürosu + kitabxana, sonra elm mərkəzi» deyir;
//   SEP — «saray kitabxanası, tərcümələrin təşkilati mərkəzi sayıla bilməz» (SEP bunu D. Gutas-a deyil, M. Balty-Guesdon-a
//   istinad edir); D. Gutas (1998; ingiliscə Vikipediya vasitəsilə) ənənəvi təsviri mübahisələndirir, tərcümələrdə ad çəkilmir. İkisi də neytral, yan-yana verilir (BH_DEBATE). Hökm verilmir.
// • Cündişapur: «böyük tibb məktəbi» fikri mübahisəlidir (Iranica tam mətni yoxlanmadı: 403) — yolun mətnində «mübahisəlidir» deyilir.
// • Mənbələr fərqli tarix verəndə: Evklidin ərəbcəyə keçidi — TDV Mənsur dövrü deyir, Vikipediya Harun ər-Rəşid dövründə
//   Həccacın iki tərcüməsini; mətndə Həccac (iki mənbə) götürülüb, TDV-nin erkən tarixi qeyd olunur.
//   Sindhindin gəlişi — TDV-də 770–771, Qazi Saidə görə 773 → «770-ci illər».
// • Rəvayətlər (kitabın qızılla çəkilməsi, Məmunun 300 000 dinarı, Dəclənin mürəkkəbdən qaralması) fakt kimi YAZILMIR.
// • Alimlərin tərcümeyi-halı yoxdur — /history (elm adamları) bölməsinə keçid. Hədis/ayə yoxdur.
// • Xəritə SXEMATİKDİR: sahil xətləri əllə sadələşdirilib, plitə/xarici şəkil yoxdur; «region» nöqtələri dəqiq şəhər deyil.
// Mətnlər: bhText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const BH_SRC = {
  tdvBh: { label: 'TDV İslâm Ansiklopedisi — Beytülhikme', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/beytulhikme' },
  tdvHuneyn: { label: 'TDV İslâm Ansiklopedisi — Huneyn b. İshak', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/huneyn-b-ishak' },
  tdvKelile: { label: 'TDV İslâm Ansiklopedisi — Kelîle ve Dimne', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kelile-ve-dimne' },
  tdvHarizmi: { label: 'TDV İslâm Ansiklopedisi — Hârizmî, Muhammed b. Mûsâ', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/harizmi-muhammed-b-musa' },
  tdvBim: { label: 'TDV İslâm Ansiklopedisi — Bîmâristan', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/bimaristan' },
  irKal: { label: 'Encyclopaedia Iranica — Kalila wa Demna i. Redactions and circulation', lang: 'en', url: 'https://www.iranicaonline.org/articles/kalila-demna-i' },
  irGreece: { label: 'Encyclopaedia Iranica — Greece x. Greek medicine in Persia', lang: 'en', url: 'https://www.iranicaonline.org/articles/greece-x' },
  sep: { label: 'Stanford Encyclopedia of Philosophy — Greek Sources in Arabic and Islamic Philosophy', lang: 'en', url: 'https://plato.stanford.edu/entries/arabic-islamic-greek/' },
  wHoW: { label: 'Wikipedia — House of Wisdom', lang: 'en', url: 'https://en.wikipedia.org/wiki/House_of_Wisdom' },
  wHajj: { label: 'Wikipedia — Al-Hajjaj ibn Yusuf ibn Matar', lang: 'en', url: 'https://en.wikipedia.org/wiki/Al-Hajjaj_ibn_Yusuf_ibn_Matar' },
  wEuc: { label: 'Wikipedia — Euclid’s Elements', lang: 'en', url: 'https://en.wikipedia.org/wiki/Euclid%27s_Elements' },
  wAlm: { label: 'Wikipedia — Almagest', lang: 'en', url: 'https://en.wikipedia.org/wiki/Almagest' },
  wGerard: { label: 'Wikipedia — Gerard of Cremona', lang: 'en', url: 'https://en.wikipedia.org/wiki/Gerard_of_Cremona' },
  wLtm: { label: 'Wikipedia — Latin translations of the 12th century', lang: 'en', url: 'https://en.wikipedia.org/wiki/Latin_translations_of_the_12th_century' },
  wKhw: { label: 'Wikipedia — Al-Khwarizmi', lang: 'en', url: 'https://en.wikipedia.org/wiki/Al-Khwarizmi' },
  wOpt: { label: 'Wikipedia — Optics (Ptolemy)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Optics_(Ptolemy)' },
  wEug: { label: 'Wikipedia — Eugenius of Palermo', lang: 'en', url: 'https://en.wikipedia.org/wiki/Eugenius_of_Palermo' },
  wMuq: { label: 'Wikipedia — Ibn al-Muqaffa’', lang: 'en', url: 'https://en.wikipedia.org/wiki/Ibn_al-Muqaffa%27' },
  wBagh: { label: 'Wikipedia — Round City of Baghdad', lang: 'en', url: 'https://en.wikipedia.org/wiki/Round_City_of_Baghdad' },
}

// ── Dillər (yolun rəngi hədəf dilə görədir) ──
// «arb» — ərəbcə (açar «ar» deyil: dil yoxlayıcısı onu səhifənin ərəbcə mətni sanır)
export const BH_LANGS = ['grc', 'syc', 'pal', 'sa', 'arb', 'la']

// ── Xəritə nöqtələri: lat/lon — şəhərin təxmini yeri; region — dil bölgəsi (dəqiq şəhər deyil) ──
export const BH_NODES = {
  baghdad: { lat: 33.31, lon: 44.36, hub: true },
  basra: { lat: 30.5, lon: 47.8 },
  constantinople: { lat: 41.01, lon: 28.98 },
  alexandria: { lat: 31.2, lon: 29.92 },
  rasalayn: { lat: 36.85, lon: 40.07 },
  jundishapur: { lat: 32.3, lon: 48.5 },
  persia: { lat: 30.6, lon: 54.5, region: true },
  india: { lat: 23.5, lon: 75.5, region: true },
  toledo: { lat: 39.86, lon: -4.02 },
  palermo: { lat: 38.12, lon: 13.36 },
}

// ── Yollar: nodes — kitabın getdiyi yerlər; langs — hər nöqtədə mətnin dili (eyni uzunluq) ──
// era: 'abbasid' (VIII–X əsr, ərəbcəyə) | 'latin' (XII əsr, ərəbcədən latıncaya). bend — əyrinin qabarıqlığı (görünüş üçün).
export const BH_PATHS = [
  { id: 'euclid', era: 'abbasid', nodes: ['constantinople', 'baghdad'], langs: ['grc', 'arb'], bend: 0.18, src: ['wEuc', 'wHajj', 'tdvBh'] },
  { id: 'almagest', era: 'abbasid', nodes: ['constantinople', 'baghdad'], langs: ['grc', 'arb'], bend: -0.12, src: ['wAlm', 'wHajj'] },
  { id: 'galen', era: 'abbasid', nodes: ['alexandria', 'rasalayn', 'baghdad'], langs: ['grc', 'syc', 'arb'], bend: 0.14, src: ['tdvHuneyn', 'sep', 'irGreece'] },
  { id: 'jundishapur', era: 'abbasid', nodes: ['jundishapur', 'baghdad'], langs: ['syc', 'arb'], bend: 0.3, src: ['irGreece', 'tdvBh', 'tdvBim'] },
  { id: 'kalila', era: 'abbasid', nodes: ['india', 'persia', 'basra'], langs: ['sa', 'pal', 'arb'], bend: -0.16, src: ['tdvKelile', 'irKal', 'wMuq', 'wBagh'] },
  { id: 'sindhind', era: 'abbasid', nodes: ['india', 'baghdad'], langs: ['sa', 'arb'], bend: -0.22, src: ['tdvHarizmi', 'tdvBh'] },
  { id: 'almagestLatin', era: 'latin', nodes: ['baghdad', 'toledo'], langs: ['arb', 'la'], bend: -0.12, src: ['wGerard', 'wAlm', 'wLtm'] },
  { id: 'algebraLatin', era: 'latin', nodes: ['baghdad', 'toledo'], langs: ['arb', 'la'], bend: -0.2, src: ['wKhw', 'wGerard', 'wLtm', 'tdvHarizmi'] },
  { id: 'optics', era: 'latin', nodes: ['palermo'], langs: ['arb', 'la'], bend: 0, src: ['wOpt', 'wEug', 'wLtm'] },
]
export const BH_ERAS = ['abbasid', 'latin']

// ── Beytül-Hikmə nə idi: iki baxış və ortaq nöqtə ──
export const BH_DEBATE = [
  { id: 'tradition', src: ['tdvBh', 'tdvHuneyn', 'tdvHarizmi'] },
  { id: 'critique', src: ['sep', 'wHoW', 'irGreece'] },
  { id: 'common', src: ['sep', 'tdvBh', 'irGreece'] },
]

// ── Faktlar ──
export const BH_FACTS = [
  { id: 'fihrist', src: ['tdvBh'] },
  { id: 'observatory', src: ['tdvBh'] },
  { id: 'mongol', src: ['tdvBh', 'wHoW'] },
  { id: 'kalilaWest', src: ['irKal'] },
  { id: 'kairouan', src: ['tdvBh'] },
]

export const srcList = (ids) => ids.map(id => BH_SRC[id]).filter(Boolean)

// ── Sxematik xəritə: bərabər-məsafəli proyeksiya, en 35° üçün düzəliş ──
export const MAP = { w: 800, lon0: -10, lat0: 48, lat1: 12, kx: 800 / 92 }
MAP.ky = MAP.kx / Math.cos((35 * Math.PI) / 180)
MAP.h = Math.round((MAP.lat0 - MAP.lat1) * MAP.ky)

/** Coğrafi koordinat → xəritə nöqtəsi */
export function project(lat, lon) {
  return [+((lon - MAP.lon0) * MAP.kx).toFixed(1), +((MAP.lat0 - lat) * MAP.ky).toFixed(1)]
}

// Dənizlər (lon, lat) — əllə sadələşdirilmiş, təxmini sahil xətti. Quru — fon rəngidir.
const SEAS_LL = {
  atlantic: [[-10, 48], [-4.6, 48], [-1.2, 46.2], [-1.5, 43.5], [-9.3, 43], [-8.7, 41.1], [-9.5, 38.7], [-8.9, 37], [-6.3, 36.5], [-5.6, 36], [-5.9, 35.8], [-6.8, 34], [-9.6, 30.4], [-10, 29.5]],
  mediterranean: [[-5.6, 36], [-4.4, 36.7], [-2, 36.8], [-0.5, 38.3], [0.2, 39.5], [0.9, 41], [3.2, 41.9], [3, 43.2], [4.8, 43.4], [7.3, 43.7], [8.9, 44.4], [10.3, 43.5], [12, 41.8],
    [14.2, 40.8], [15.6, 38.2], [17.1, 39], [17.2, 40.5], [18.5, 40.1], [16.9, 41.1], [14.2, 42.4], [12.3, 44.5], [13.8, 45.6], [15.2, 44], [16.4, 43.5], [18.1, 42.6],
    [19.5, 41.3], [20, 39.6], [21.3, 37.8], [22.4, 36.4], [24, 38], [22.9, 40.6], [26, 40.8], [26.7, 40.4], [26.2, 39.4], [26.8, 38.4], [27.3, 37], [28.3, 36.7], [30.6, 36.8],
    [32.5, 36.1], [34.6, 36.8], [36.2, 36.6], [35.8, 35.5], [35.5, 33.9], [34.8, 32.5], [34.4, 31.4], [32.3, 31.35], [29.9, 31.45], [25.2, 31.6], [20.1, 32.1], [19, 30.3],
    [15.6, 31.3], [13.2, 32.9], [10.9, 33.8], [10.6, 35.8], [11, 37], [10.2, 37.3], [8.6, 36.9], [5, 36.8], [3, 36.8], [0, 35.8], [-2, 35.1], [-5.3, 35.9]],
  black: [[29.1, 41.25], [28, 41.6], [27.9, 43.2], [29.6, 45], [30.7, 46.5], [32.5, 46], [33.5, 44.5], [35.5, 45], [37.5, 47], [38.5, 46.5], [37.8, 44.6], [39.7, 43.5],
    [41.6, 41.6], [39.7, 41], [36.3, 41.3], [35.1, 42], [31.5, 41.3]],
  caspian: [[46.7, 44.5], [47.5, 43], [49.5, 40.4], [49, 38.4], [49, 37.5], [51.5, 36.7], [53.9, 36.9], [53.9, 37.3], [53, 39], [53, 40.5], [52, 41.5], [50.3, 44.6],
    [53, 45.3], [51.5, 46.9], [49, 46.4], [47.4, 45.6]],
  south: [[32.55, 29.97], [33.8, 27.2], [35.5, 24], [37.2, 19.6], [38.6, 18], [39.7, 15.6], [41.7, 13.6], [43.1, 12], [44.4, 12], [80, 12], [77.5, 12],
    [74.8, 12.9], [73.8, 15.5], [72.8, 19], [72.6, 21.5], [69.6, 22.4], [68.5, 23.6], [67, 24.8], [62, 25.2], [57.8, 25.6], [56.6, 27.1], [54.5, 26.7], [52, 27.8],
    [50.8, 28.9], [48.8, 30], [47.9, 29.4], [49.6, 27], [50.2, 26.2], [51.6, 25.3], [54.4, 24.5], [55.3, 25.3], [56.4, 26.3], [56.6, 24.3], [58.6, 23.6], [59.8, 22.4],
    [57.8, 19], [54.1, 17], [52.2, 15.6], [49.1, 14.5], [45, 12.8], [43.5, 12.7], [42.7, 15.5], [42.5, 16.9], [40.5, 19.5], [39.2, 21.5], [38.1, 24.1], [36.5, 26],
    [35, 28], [34.25, 27.75]],
}
// Adalar dənizin üstündə quru kimi çəkilir
const ISLANDS_LL = {
  sicily: [[12.4, 37.8], [13.4, 38.25], [15.6, 38.3], [15.1, 37], [14.3, 36.7], [12.6, 37.6]],
  sardinia: [[8.4, 41.2], [9.6, 41.1], [9.7, 39.2], [8.4, 38.9]],
  corsica: [[8.6, 43], [9.5, 42.9], [9.4, 41.4], [8.6, 41.8]],
  crete: [[23.5, 35.6], [26.3, 35.3], [26.1, 35], [23.6, 35.2]],
  cyprus: [[32.3, 35.1], [34.6, 35.7], [33.9, 34.6], [32.4, 34.7]],
}
// Çaylar — bəzək (Dəclə, Fərat, Nil)
const RIVERS_LL = [
  [[43.1, 36.3], [44.36, 33.31], [46, 31.9], [47.8, 30.5], [48.5, 29.95]],
  [[38, 37.3], [40.1, 35.3], [43, 32.5], [46.3, 31], [47.8, 30.5]],
  [[31.2, 30.6], [32.9, 24.1], [32.5, 15.6], [32.5, 12]],
]

const polyPts = (ll) => ll.map(([lon, lat]) => project(lat, lon))
export const SEAS = Object.fromEntries(Object.entries(SEAS_LL).map(([k, v]) => [k, polyPts(v)]))
export const ISLANDS = Object.fromEntries(Object.entries(ISLANDS_LL).map(([k, v]) => [k, polyPts(v)]))
export const RIVERS = RIVERS_LL.map(polyPts)
export const toPathD = (pts, close = true) => `M${pts.map(p => p.join(' ')).join(' L')}${close ? ' Z' : ''}`

/** Nöqtə çoxbucaqlının içindədirmi (ray casting) */
export function inPoly([px, py], poly) {
  let ok = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ok = !ok
  }
  return ok
}
/** Nöqtə qurudadırmı: dənizdə deyil və ya adadadır */
export const onLand = (pt) => Object.values(ISLANDS).some(p => inPoly(pt, p)) || !Object.values(SEAS).some(p => inPoly(pt, p))

export const nodePoint = (id) => project(BH_NODES[id].lat, BH_NODES[id].lon)

/** İki nöqtə arasında kvadratik əyri: nəzarət nöqtəsi orta nöqtədən perpendikulyar yönə bend·uzunluq qədər */
export function quad(a, b, bend) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const c = [+(mx - dy * bend).toFixed(1), +(my + dx * bend).toFixed(1)]
  return { p0: a, c, p1: b, d: `M${a.join(' ')} Q${c.join(' ')} ${b.join(' ')}` }
}
/** Kvadratik əyrinin t ∈ [0,1] nöqtəsi */
export function quadAt({ p0, c, p1 }, t) {
  const u = 1 - t
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]
}
/** Yolun seqmentləri (tək nöqtəli yol üçün boş massiv); bükülmə hər seqmentdə növbələşir */
export function pathSegments(path) {
  const pts = path.nodes.map(nodePoint)
  const out = []
  for (let i = 0; i < pts.length - 1; i++) out.push(quad(pts[i], pts[i + 1], i % 2 ? -path.bend : path.bend))
  return out
}
/** Bütün yol boyunca u ∈ [0,1] nöqtəsi (seqmentlər bərabər pay alır) */
export function pointAlong(segs, u) {
  if (!segs.length) return null
  const x = Math.min(Math.max(u, 0), 1) * segs.length
  const i = Math.min(Math.floor(x), segs.length - 1)
  return quadAt(segs[i], x - i)
}
