// ═══════════════════════════════════════════════════════
// /badgir — «Badgir: küləyi tutan qüllə» — məlumat və saf hava axını modeli (dildən asılı olmayan hissə).
// QAYDA: hər iddianın mənbəsi var (BG_SRC). Mənbədə olmayan heç nə yazılmır.
// • Temperatur RƏQƏMİ yoxdur: İranika və UNESCO rəqəm vermir, Vikipediyadakı «8–12 °C» ikinci dərəcəli və
//   binadan çox asılıdır → göstərilmir; mətn bunu açıq deyir.
// • Hündürlük: İranika — Dövlətabad badgiri damdan 33,35 m; Vikipediya — 33,8 m → «təxminən 33 m», ikisi də yazılır.
// • Axın sxemi: küləkli hal — küləyə baxan şaxtadan aşağı, arxa tərəfdəki şaxtadan yuxarı (İranika, Vikipediya);
//   küləksiz gündüz — günəşin qızdırdığı qüllədə hava yuxarı qalxır, həyətdən və zirzəmidən sərin hava çəkilir
//   (İranika, Bahadoriyə istinadla); gecə — sərin hava həyətə enir və otaqlara keçir, qalın divarlar soyuyur
//   (Vikipediya, «night flushing»; UNESCO — qalın torpaq divarlar və həyətlər); kəhrizlə — küləyə baxan tərəf
//   bağlı (yalnız arxa tərəf açıq), hava kəhrizin suyu üstündən keçib zirzəmiyə qalxır və qüllədən çıxır (Vikipediya; orada
//   «citation needed» işarəsi var — mətn bunu deyir); kəhriz + küləksiz — sxematik birləşmə, kəhriz yolu solğun çəkilir.
// • Kəhrizin özü /charbagh səhifəsində izah olunub — burada yalnız badgirlə əlaqəsi var (təkrar yoxdur).
// • Canlı varlıq yoxdur: yalnız binalar, su və hava oxları.
// Mətnlər: badgirText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const BG_SRC = {
  iranica: { label: 'Encyclopaedia Iranica — Bādgīr', lang: 'en', url: 'https://www.iranicaonline.org/articles/badgir' },
  iranicaAb: { label: 'Encyclopaedia Iranica — Āb-anbār ii. Construction', lang: 'en', url: 'https://www.iranicaonline.org/articles/ab-anbar-ii-construction' },
  unescoYazd: { label: 'UNESCO — Historic City of Yazd', lang: 'en', url: 'https://whc.unesco.org/en/list/1544/' },
  unescoGarden: { label: 'UNESCO — The Persian Garden', lang: 'en', url: 'https://whc.unesco.org/en/list/1372/' },
  unescoKhor: { label: 'UNESCO — Khor Dubai (Tentative List)', lang: 'en', url: 'https://whc.unesco.org/en/tentativelists/5662/' },
  wWind: { label: 'Wikipedia — Windcatcher', lang: 'en', url: 'https://en.wikipedia.org/wiki/Windcatcher' },
  wDowlat: { label: 'Wikipedia — Dowlatabad Garden', lang: 'en', url: 'https://en.wikipedia.org/wiki/Dowlatabad_Garden' },
  wBastakiya: { label: 'Wikipedia — Al Bastakiya', lang: 'en', url: 'https://en.wikipedia.org/wiki/Al_Bastakiya' },
}
export const srcList = (ids) => ids.map(id => BG_SRC[id]).filter(Boolean)

// ── İdarəetmə ──
export const WINDS = ['left', 'right', 'calm']
export const TIMES = ['day', 'night']

// ── Kəsikdə hava yolları (SVG koordinatları, viewBox 0 0 560 340; yer xətti y=228) ──
export const GROUND = 228
export const ROUTES = {
  inL: [[112, 69], [205, 69], [205, 190]],
  inR: [[336, 69], [243, 69], [243, 190]],
  outL: [[205, 190], [205, 69], [112, 69]],
  outR: [[243, 190], [243, 69], [336, 69]],
  hallToCourt: [[214, 206], [404, 206], [404, 118]],
  courtToHall: [[404, 118], [404, 206], [232, 206]],
  baseToHall: [[140, 274], [140, 206], [194, 206]],
  qanat: [[40, 200], [40, 314], [292, 314], [292, 270], [166, 270]],
  nightSink: [[446, 34], [446, 176]],
}

/**
 * Hava axını: { wind, time, qanat } → { routes: [...], faint: [...], closed: 'left'|'right'|null, key }
 * faint — yalnız solğun, oxsuz çəkilən yollar (mənbə miqdarı vermir: kəhriz + küləksiz — sxematik birləşmə)
 * key — status mətninin açarı (badgirText.flow[key]).
 */
export function flowFor({ wind = 'left', time = 'day', qanat = false } = {}) {
  const w = WINDS.includes(wind) ? wind : 'left'
  const tm = TIMES.includes(time) ? time : 'day'
  if (qanat) {
    if (w === 'left') return { routes: ['qanat', 'baseToHall', 'outR'], faint: [], closed: 'left', key: 'qanatWind' }
    if (w === 'right') return { routes: ['qanat', 'baseToHall', 'outL'], faint: [], closed: 'right', key: 'qanatWind' }
    return { routes: ['outL', 'outR', 'qanat', 'baseToHall'], faint: ['qanat', 'baseToHall'], closed: null, key: 'qanatCalm' }
  }
  if (w === 'left') return { routes: ['inL', 'outR', 'hallToCourt'], faint: [], closed: null, key: 'wind' }
  if (w === 'right') return { routes: ['inR', 'outL', 'hallToCourt'], faint: [], closed: null, key: 'wind' }
  if (tm === 'day') return { routes: ['outL', 'outR', 'courtToHall', 'baseToHall'], faint: [], closed: null, key: 'calmDay' }
  return { routes: ['nightSink', 'courtToHall'], faint: [], closed: null, key: 'calmNight' }
}

/** Yol boyunca bərabər aralıqla ox işarələri: [{ x, y, a (dərəcə), i }] — sonsuz «axın» yalnız opacity ilə */
export function chevrons(pts, step = 26) {
  const out = []
  let carry = step / 2
  for (let s = 0; s < pts.length - 1; s++) {
    const [x0, y0] = pts[s], [x1, y1] = pts[s + 1]
    const len = Math.hypot(x1 - x0, y1 - y0)
    const a = Math.round(Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI)
    let d = carry
    while (d < len) {
      const f = d / len
      out.push({ x: +(x0 + (x1 - x0) * f).toFixed(1), y: +(y0 + (y1 - y0) * f).toFixed(1), a, i: out.length })
      d += step
    }
    carry = d - len
  }
  return out
}
export const ptsD = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')

// Axın izahının mənbələri: küləkli və küləksiz gündüz — İranika; gecə və kəhriz — Vikipediya; qalın divarlar — UNESCO
export const FLOW_SRC = ['iranica', 'wWind', 'unescoYazd']
// Status cümləsinin altındakı mənbə sətri — hər axın halı üçün öz mənbəsi (kəhrizli hallar yalnız Vikipediyaya söykənir)
export const FLOW_KEY_SRC = { wind: ['iranica', 'wWind'], calmDay: ['iranica'], calmNight: ['wWind', 'unescoYazd'], qanatWind: ['wWind'], qanatCalm: ['wWind'] }
// Hər yolun növü: sərin (içəri gələn) və ya isti (çıxan) hava — rəng üçün
export const ROUTE_KIND = { inL: 'cool', inR: 'cool', courtToHall: 'cool', baseToHall: 'cool', qanat: 'cool', nightSink: 'cool', outL: 'warm', outR: 'warm', hallToCourt: 'warm' }

// ── Növlər (yuxarıdan görünüş): açıqlıq sayı ──
export const BG_TYPES = [
  { id: 'one', sides: 1, src: ['iranica', 'wWind'] },
  { id: 'four', sides: 4, src: ['iranica', 'wWind'] },
  { id: 'eight', sides: 8, src: ['iranica', 'wWind'] },
]

// ── Plan (yuxarıdan görünüş, viewBox 0 0 120 120) ──
const C = 60, R = 38

/** Plan: { walls: [[x1,y1,x2,y2]...], parts: [[x1,y1,x2,y2]...], open: say } — açıq kənarın ortasında boşluq */
export function planEdges(sides) {
  const n = sides === 8 ? 8 : 4
  const r = n === 8 ? R : R * Math.SQRT2
  const v = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 - Math.PI / n + i * 2 * Math.PI / n // v0→v1 — yuxarıdakı düz kənar
    return [+(C + r * Math.cos(a)).toFixed(1), +(C + r * Math.sin(a)).toFixed(1)]
  })
  const walls = []
  let open = 0
  for (let i = 0; i < n; i++) {
    const [x1, y1] = v[i], [x2, y2] = v[(i + 1) % n]
    const isOpen = sides === 1 ? i === 0 : true
    if (!isOpen) { walls.push([x1, y1, x2, y2]); continue }
    open++
    const g = 0.3
    walls.push([x1, y1, +(x1 + (x2 - x1) * g).toFixed(1), +(y1 + (y2 - y1) * g).toFixed(1)])
    walls.push([+(x2 - (x2 - x1) * g).toFixed(1), +(y2 - (y2 - y1) * g).toFixed(1), x2, y2])
  }
  const parts = sides === 1 ? [] : v.map(([x, y]) => [C, C, x, y])
  return { walls, parts, open, top: v }
}

// ── Nümunələr ──
export const BG_EXAMPLES = [
  { id: 'dowlatabad', year: '1747', src: ['iranica', 'wDowlat', 'unescoGarden', 'unescoYazd'] },
  { id: 'yazd', year: null, src: ['unescoYazd', 'iranica'] },
  { id: 'cistern', year: null, src: ['iranicaAb'] },
  { id: 'dubai', year: null, src: ['unescoKhor', 'wBastakiya', 'iranica'] },
]

// ── Su anbarı (ab-anbar) — kəsikdəki hissələr ──
export const AB_PARTS = [
  { id: 'dome', src: ['iranicaAb'] },
  { id: 'tank', src: ['iranicaAb'] },
  { id: 'towers', src: ['iranicaAb', 'iranica'] },
  { id: 'stairs', src: ['iranicaAb'] },
]

// ── Faktlar ──
export const BG_FACTS = [
  { id: 'name', src: ['iranica'] },
  { id: 'spread', src: ['iranica', 'wWind'] },
  { id: 'height', src: ['iranica'] },
  { id: 'rooms', src: ['iranica'] },
  { id: 'gulf', src: ['iranica'] },
  { id: 'shape', src: ['wWind'] },
  { id: 'numbers', src: ['iranica', 'unescoYazd', 'wWind'] },
]
