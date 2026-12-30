// Ortaq YERLİ coğrafiya: Makkah vadisi yaxından (l14-37, l2-127, l2-158) + kiçik köməkçilər. YALNIZ data; etiket mətni YOXDUR.
// Sxematik təsvir: istiqamətlər düzgündür (təpəcikdən Safa cənub-şərqdə, Marwah şimal-şimal-şərqdə, Zamzam təpəciyin yanında,
// vadinin aşağı hissəsi cənub-qərbdə), məsafələr miqyassızdır. Ətraf dağların adı yazılmır.
export const V = { hill: [1640, 930], zam: [1800, 1010], safa: [2070, 1210], marwa: [2010, 480], low: [1500, 1500] }
const VALLEY = [[2700, 0], [2330, 330], [2060, 760], [1880, 1130], [1660, 1420], [1420, 1660], [1150, 1960], [950, 2250]]
export const valley = (extra = {}) => ({
  dunes: false, rocks: 210, wadiPalms: false,
  wadis: [{ pts: VALLEY, w: 95 }],
  mountains: [
    { x: V.hill[0], y: V.hill[1], r: 135, h: 0.5 }, { x: V.safa[0], y: V.safa[1], r: 85, h: 0.62 }, { x: V.marwa[0], y: V.marwa[1], r: 80, h: 0.58 },
    { x: 2620, y: 1130, r: 330, h: 0.8 }, { x: 2900, y: 420, r: 380, h: 0.7 }, { x: 1080, y: 560, r: 380, h: 0.75 }, { x: 1560, y: 180, r: 260, h: 0.5 },
    { x: 900, y: 1300, r: 330, h: 0.7 }, { x: 2300, y: 1850, r: 360, h: 0.75 }, { x: 400, y: 1900, r: 380, h: 0.6 }, { x: 3300, y: 1700, r: 380, h: 0.6 },
  ],
  palms: [TREE],
  ...extra,
})
// tək ağac (Zamzam yanında; mətndə "a tree")
export const TREE = { x: 1835, y: 1120, r: 14, n: 3, s: 46 }

const oval = (x, y, rx, ry, n = 12) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = 1 + 0.12 * Math.sin(i * 2.4 + x); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] })
const on = (color, a, from, to) => [{ t: 0, color, a: 0 }, { t: from, color, a: 0 }, { t: to, color, a }]
const pct = (b, q) => `${b}%${Math.min(1, q).toFixed(3)}`
/** Zamzamda su: mərkəzdən genişlənən hövzə + vadi boyunca axan nazik şırım (beat `b` ərzində). */
export function water(b, [x, y] = V.zam) {
  const flow = Array.from({ length: 13 }, (_, i) => [x - 4 - i * 14 - 10 * Math.sin(i * 0.7), y + 46 + i * 15])   // ağacın qərbindən aşağı
  return [
    ...flow.map(([fx, fy], i) => ({ pts: oval(fx, fy, 22 - i * 0.9, 17 - i * 0.6, 10), keys: on('#4f94a8', 0.9, pct(b, 0.74 + i * 0.012), pct(b, 0.8 + i * 0.012)) })),
    { pts: oval(x, y, 62, 46), keys: on('#8a7350', 0.75, pct(b, 0.5), pct(b, 0.64)) },
    { pts: oval(x, y, 50, 36), keys: on('#3f7d94', 1, pct(b, 0.66), pct(b, 0.78)) },
    { pts: oval(x - 3, y - 3, 30, 20), keys: on('#7fbccb', 0.8, pct(b, 0.72), pct(b, 0.86)) },
  ]
}
/** Genişlənən işıq halqaları: beat daxilində bərabər paylanır (yalnız faiz — kəsikdə sıxılan beat-dən kənara çıxmır). */
export const rings = ([x, y], b, { n = 3, r = 150, from = 0.05, to = 0.85, color = '#fff2c8' } = {}) =>
  Array.from({ length: n }, (_, i) => ({ x, y, r, t: pct(b, from + (to - from) * i / Math.max(1, n - 1)), color }))
/** Yol boyunca qaçan işıq muncuqları (kiçik halqalar ardıcıl yanır). */
export function beads(pts, b, { n = 12, from = 0, to = 0.9, r = 42, color = '#ffe6a0' } = {}) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), L = seg.reduce((s, v) => s + v, 0)
  return Array.from({ length: n }, (_, k) => {
    let d = k / (n - 1) * L, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]
    const q = d / seg[i]
    return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q, r, t: pct(b, from + (to - from) * k / (n - 1)), color }
  })
}
// polyPath küncləri yumşaldır → künc yanında əlavə nöqtələrlə düz kənarlı dördbucaq
const crisp = (q) => q.flatMap((p, i) => { const a = q[(i + 3) % 4], c = q[(i + 1) % 4], m = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]), k = Math.min(0.45, 3 / l); return [p[0] + (o[0] - p[0]) * k, p[1] + (o[1] - p[1]) * k] }; return [m(a), p, m(c)] })
/** Boş çadırlar (insan yoxdur): beat `b` ərzində bir-bir görünür. */
export const tents = (list, b, { from = 0.2, to = 0.85, s = 58 } = {}) => list.flatMap(([x, y], i) => {
  const f = from + (to - from) * i / list.length, k = (c, a) => on(c, a, pct(b, f), pct(b, f + 0.08)), h = s * 0.42
  return [
    { pts: crisp([[x - s * 0.5 + 7, y - h + 9], [x + s * 0.5 + 7, y - h + 9], [x + s * 0.5 + 7, y + h + 9], [x - s * 0.5 + 7, y + h + 9]]), keys: k('#6b5236', 0.3) },
    { pts: crisp([[x - s * 0.5, y - h], [x + s * 0.5, y - h], [x + s * 0.5, y], [x - s * 0.5, y]]), keys: k('#f0e4c8', 1) },
    { pts: crisp([[x - s * 0.5, y], [x + s * 0.5, y], [x + s * 0.5, y + h], [x - s * 0.5, y + h]]), keys: k('#c4ae84', 1) },
  ]
})
/** Bünövrə və daş cərgələri: sadə düz xətlər (usta / insan yoxdur). `found` — bünövrə beat-i, `walls` — divarların ucaldığı beat. */
export function house(found, walls, { courses = 11, rise = 11 } = {}) {
  const [cx, cy] = [V.hill[0], V.hill[1] + 20], hw = 105, hd = 78, an = -0.2, th = 20
  const P = (x, y, up) => [cx + x * Math.cos(an) - y * Math.sin(an), cy + (x * Math.sin(an) + y * Math.cos(an)) * 0.86 - up]
  const bars = (up) => [ // arxa → yanlar → ön (uzaqdan yaxına)
    [P(-hw, -hd, up), P(hw, -hd, up), P(hw, -hd + th, up), P(-hw, -hd + th, up)],
    [P(-hw, -hd, up), P(-hw + th, -hd, up), P(-hw + th, hd, up), P(-hw, hd, up)],
    [P(hw - th, -hd, up), P(hw, -hd, up), P(hw, hd, up), P(hw - th, hd, up)],
    [P(-hw, hd - th, up), P(hw, hd - th, up), P(hw, hd, up), P(-hw, hd, up)],
  ]
  const out = bars(0).map((q, i) => ({ pts: crisp(q), keys: on('#6d5236', 0.95, pct(found, 0.12 + i * 0.18), pct(found, 0.3 + i * 0.18)) }))
  for (let c = 1; c <= courses; c++) for (const q of bars(c * rise)) {
    const f = 0.04 + 0.86 * (c - 1) / courses
    out.push({ pts: crisp(q), keys: on(c === courses ? '#e6d6b4' : c % 2 ? '#a99270' : '#c6b18b', 1, pct(walls, f), pct(walls, f + 0.06)) })
  }
  return out
}
