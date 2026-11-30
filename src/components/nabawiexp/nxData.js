// ═══════════════════════════════════════════════════════
// /nabawi-expansions — «Məscidi-Nəbəvinin genişlənməsi» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər tarix və sahə oxunmuş mənbədəndir (NX_SRC). Mənbələr fərqli deyəndə hər ikisi yazılır.
// • Sahələr (m²): TDV «Mescid-i Nebevî» (Yusuf Ragda əl-Amiliyə və Səmhudiyə istinadla; TDV özü yazır ki,
//   fərqli ölçülər «zira» (arşın) vahidinin fərqli götürülməsindəndir). Vikipediya «Prophet's Mosque» —
//   Səudiyyə dövrü üçün ikinci mənbə (tarixlər və sahələr fərqlidir — «mənbələr fərqlidir»).
// • Plan SXEMATİKDİR: hər dövrün forması sahəyə uyğun çəkilib (shoelace ilə yoxlanılır — unit test),
//   istiqamətlər mənbədəki qısa təsvirə görədir (məs. Ömər: şimal divarı geri, ön divar bir sütun aralığı
//   irəli; Məhdi: yalnız şimala; Fəhd: şərq, qərb və şimaldan). Dəqiq rəsm deyil.
// • İşarələr: Hücrə (Peyğəmbərin ﷺ otağı — bu gün Yaşıl günbəzin altındakı yer; yalnız mövqe nöqtəsi,
//   günbəz ÇƏKİLMİR, foto YOXDUR — sahibin qərarı), minbər (TDV: h. 7 və ya 8-də), Rövzə (TDV: bu gün
//   ~22 × 15 m, ~330 m², hücrə ilə minbər arasında).
// • Hədis — yalnız istinad (Buxari 1189, 1190, 1195, 1196; hadith-api bölmə 20; ara-bukhari keşində yoxlanıb).
// Koordinatlar metrlə: x — şərqə, y — cənuba (SVG kimi); ilk məscidin şərq divarı x = 0, cənub divarı y = 0.
// ═══════════════════════════════════════════════════════

export const NX_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Mescid-i Nebevî', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/mescid-i-nebevi' },
  tdvRawdah: { label: 'TDV İslâm Ansiklopedisi — Ravza-i Mutahhara', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/ravza-i-mutahhara' },
  wiki: { label: 'Wikipedia — Prophet’s Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Prophet%27s_Mosque' },
}

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

// ── Fəhdin genişlənməsi və ətrafdakı həyət (TDV: bina 98 326 m², həyət 235 000 m²) ──
const FAHD = rect(-160, -330, 130, 9.3)
/** Bina ətrafında bərabər enli həyət zolağı: (w+2m)(h+2m) = bina + həyət */
export function courtyardRing(poly, extra) {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1])
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
  const m = (-(2 * (w + h)) + Math.sqrt(4 * (w + h) ** 2 + 16 * extra)) / 8
  return rect(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m)
}
const COURT = courtyardRing(FAHD, 235000)

// ── Dövrlər (sürgünün addımları) ──
// area — mənbədəki sahə (m²); areaAlt — fərqli mənbə/rəqəm (göstərilir); poly — sxematik forma;
// extra — əlavə sahə (Feysəlin kölgəlikləri, həyət), həmin dövrdə ayrıca ştrixlə göstərilir.
export const NX_ERAS = [
  { id: 'prophet1', area: 1022, poly: rect(-29.6, -34.5, 0, 0), src: ['tdv'] },
  { id: 'prophet7', area: 2433, poly: rect(-49.33, -49.33, 0, 0), src: ['tdv'] },
  { id: 'umar', area: 4088, poly: rect(-59.2, -64.6, 0, 4.44), src: ['tdv'] },
  { id: 'uthman', area: 5378, areaAlt: 5061.5, poly: rect(-64.1, -74.6, 0, 9.3), src: ['tdv'] },
  { id: 'walid', area: 7500, poly: [[-64.1, -89.4], [2.5, -89.4], [18.5, 9.3], [-64.1, 9.3]], src: ['tdv', 'wiki'] },
  { id: 'mahdi', area: 9309, poly: [[-64.1, -118.9], [2.5, -118.9], [2.5, -89.4], [18.5, 9.3], [-64.1, 9.3]], src: ['tdv', 'wiki'] },
  { id: 'qaitbay', area: 9429, poly: [[-64.1, -120.6], [2.5, -120.6], [2.5, -89.4], [18.5, 9.3], [-64.1, 9.3]], src: ['tdv', 'wiki'] },
  { id: 'abdulmejid', area: 10939, poly: [[-67.75, -134.4], [-1.75, -134.4], [18.5, 9.3], [-67.75, 9.3]], src: ['tdv', 'wiki'] },
  { id: 'saudi1', area: 16326, poly: rect(-75, -162.6, 20, 9.3), src: ['tdv', 'wiki'] },
  { id: 'faisal', area: 16326, poly: rect(-75, -162.6, 20, 9.3), extra: { kind: 'shade', area: 35000, poly: rect(-215, -240, -75, 10) }, src: ['tdv', 'wiki'] },
  { id: 'fahd', area: 98326, poly: FAHD, src: ['tdv', 'wiki'] },
  { id: 'later', area: 98326, poly: FAHD, extra: { kind: 'court', area: 235000, poly: COURT }, src: ['tdv', 'wiki'] },
]

/** Shoelace — çoxbucaqlının sahəsi (m²) */
export function polyArea(poly) {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length]
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}

/** Həyət zolağının öz sahəsi (xarici düzbucaqlı − bina) */
export const ringArea = (outer, inner) => polyArea(outer) - polyArea(inner)

export function bbox(polys) {
  const pts = polys.flat()
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

// ── İşarələr (sxematik mövqe) — from: hansı dövrdən görünür ──
export const NX_MARKS = {
  hujrah: { x: 2.2, y: -6, from: 'prophet1', src: ['tdv', 'tdvRawdah'] },
  minbar: { x: -22, y: -3, from: 'prophet7', src: ['tdv', 'tdvRawdah'] },
  rawdah: { poly: rect(-22, -15, 0, 0), from: 'prophet7', src: ['tdvRawdah'] },
}
export const eraIndex = (id) => NX_ERAS.findIndex(e => e.id === id)
/** Hücrə al-Vəlidin genişlənməsindən sonra məscidin içindədir (TDV) */
export const hujrahInside = (i) => i >= eraIndex('walid')

// ── Hədis: yalnız istinad (Buxari, hadith-api bölmə 20 «Məkkə və Mədinə məscidində namazın fəziləti») ──
export const NX_HADITH = {
  rawdah: [
    { book: 'bukhari', sec: 20, n: 1195, label: 'Buxari 1195' },
    { book: 'bukhari', sec: 20, n: 1196, label: 'Buxari 1196' },
  ],
  virtue: [
    { book: 'bukhari', sec: 20, n: 1189, label: 'Buxari 1189' },
    { book: 'bukhari', sec: 20, n: 1190, label: 'Buxari 1190' },
  ],
}

// ── Faktlar ──
export const NX_FACTS = [
  { id: 'cubit', src: ['tdv'] },
  { id: 'qibla', src: ['tdv'] },
  { id: 'firstMinaret', src: ['tdv'] },
  { id: 'domes', src: ['tdv', 'wiki'] },
  { id: 'columns', src: ['tdv'] },
  { id: 'rawdahSize', src: ['tdvRawdah'] },
]

export const srcList = (ids) => ids.map(id => NX_SRC[id]).filter(Boolean)

/** Rəqəm yazılışı dilə görə (Intl-siz — prerender = ilk render): 98326 → «98 326» (az, ru), «98.326» (tr), «98,326» (en, ar); 4 rəqəmli ədəd qruplaşdırılmır */
export function fmtNum(n, lang) {
  const [i, d] = String(Math.round(n * 10) / 10).split('.')
  const NBSP = String.fromCharCode(160)
  const grp = ['az', 'ru'].includes(lang) ? NBSP : (lang === 'tr' ? '.' : ',')
  const dec = ['az', 'ru', 'tr'].includes(lang) ? ',' : '.'
  const int = i.length > 4 ? i.replace(/\B(?=(\d{3})+(?!\d))/g, grp) : i
  return d ? `${int}${dec}${d}` : int
}

// ── Plan görüntüsü (NxPlan.jsx): viewBox ölçüsü, kadr və miqyas xətti — saf hesab ──
export const VIEW = { W: 360, H: 380 }
/** Kadr: dövrün (və əlavə sahənin) çərçivəsi + 18% kənar → { s, tx, ty } */
export function frameFor(i) {
  const e = NX_ERAS[i]
  const b = bbox([e.poly, NX_MARKS.rawdah.poly, ...(e.extra ? [e.extra.poly] : [])])
  const w = (b.x1 - b.x0) * 1.36, h = (b.y1 - b.y0) * 1.36
  const s = Math.min((VIEW.W - 24) / w, (VIEW.H - 60) / h)
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
  return { s, tx: VIEW.W / 2 - s * cx, ty: (VIEW.H - 20) / 2 - s * cy }
}

/** Miqyas xətti: ekranda 40–110 px tutan «yuvarlaq» uzunluq (m) */
export function scaleBar(s) {
  for (const L of [5, 10, 20, 25, 50, 100, 200]) if (s * L >= 40) return L
  return 200
}
