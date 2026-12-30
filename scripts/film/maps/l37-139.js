// Xoreoqrafiya: l37-139 "Yunus and the Laden Ship — Quran 37:139-141" (map-film.js). YALNIZ data. İki səhnə: şəhər → açıq dəniz.
// ── Ekran etiketləri və mənbə (sözbəsöz): "Nineveh" + "Mawsil" + "northern Iraq" (sətir 0: "the people of Nineveh, which was a town
//    in the area of Mawsil in northern Iraq"). Say YOXDUR. Dənizin adı mətndə yoxdur → etiketsiz; gəmi səhnəsində sahil görünmür.
//    Yunus (peyğəmbər), gəmidəkilər, balıq TƏSVİR EDİLMİR, nişan YOXDUR: gəmi boşdur (fiqursuz siluet), son sətirdə yalnız su halqaları.
// ── Gəmi: mühərrikdə gəmi elementi yoxdur → `regions` çoxbucaqlılarının ardıcıl kadrları (aşağıda ship): hər kadr əvvəlkinin
//    üstündə açılır, ona görə hərəkət hamardır. l29-56.js də bunu işlədir.
// Region konturu mühərrikdə qırıq xətlidir (26 / 16 px). Bütöv görünsün deyə: solid — kontur iki dəfə, başlanğıcı 21 px sürüşdürülmüş;
// stroke — gediş-gəlişli xətt, uzunluğu elə seçilir ki, qayıdış boşluqları doldursun.
const len = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)
const r1 = (p) => p.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)])
const smooth = (pts) => pts.flatMap((p, i) => { const n = pts.length, a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], m0 = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2], m1 = [(b[0] + p[0]) / 2, (b[1] + p[1]) / 2]; return [0, 0.34, 0.67].map((t) => [0, 1].map((d) => (1 - t) ** 2 * m0[d] + 2 * t * (1 - t) * p[d] + t * t * m1[d])) })
const shifted = (pts, d) => { let k = 0, s = 0; for (;;) { const l = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); if (s + l > d) { const f = (d - s) / l, q = [0, 1].map((c) => pts[k][c] + (pts[k + 1][c] - pts[k][c]) * f); return [q, ...pts.slice(k + 1), ...pts.slice(0, k + 1), q] } s += l; k++ } }
const solid = (pts) => [r1([pts[0], ...pts, pts[0]]), r1(shifted(pts, 21))]
const stroke = (pts) => { const L = len(pts), k = (Math.max(1, Math.round((L - 2.5) / 21)) * 21 + 2.5) / L, c = pts[pts.length >> 1], q = pts.map((p) => [0, 1].map((d) => c[d] + (p[d] - c[d]) * k)); return [r1([...q, ...q.slice().reverse()])] }
const HULL = smooth([[-152, -26], [-134, 26], [-104, 54], [0, 60], [104, 54], [138, 18], [172, -46], [122, -16], [0, 2], [-110, -8]])
const SAIL = smooth([[-6, -226], [40, -196], [108, -124], [124, -46], [64, -32], [-62, -32], [-108, -46], [-74, -114], [-36, -186]])
const PARTS = [
  [solid, SAIL, '#ecdfc0'], [stroke, [[-84, -92], [0, -84], [112, -98]], '#c79a5a'], [stroke, [[-91, -78], [0, -70], [115, -84]], '#c79a5a'],
  [stroke, [[-46, -168], [0, -160], [70, -166]], '#d8c69f'], [stroke, [[0, -238], [0, -110], [0, 0]], '#4a3220'], [solid, HULL, '#5b3a22'],
  [stroke, [[-122, 12], [0, 22], [130, 2]], '#a87945'], [stroke, [[-112, 28], [0, 38], [122, 20]], '#7d5230'],
]
const place = (pts, { x, y, a, s, flip = 1 }) => { const c = Math.cos(a), n = Math.sin(a); return pts.map(([px, py]) => [x + (px * flip * c - py * n) * s, y + (px * flip * n + py * c) * s]) }
const foam = ({ x, y, s }, i) => [-1, 0, 1].flatMap((k) => stroke([-70, -35, 0, 35, 70].map((d, j) => [x + (k * 112 + d) * s, y + (60 + k * k * 2 + 5 * Math.sin(i * 0.2 + j * 1.3 + k * 2)) * s])))
/** segs: [{ beat, n }] — hər beat n kadra bölünür; pose(i, q) → {x, y, a (rad), s, flip}; end — gəminin söndüyü anker. */
export function ship(segs, pose, end = 'outro') {
  const time = segs.flatMap(({ beat, n }) => Array.from({ length: n }, (_, i) => [beat, i / n])), N = time.length
  const T = (i) => (i < N ? `${time[i][0]}%${time[i][1].toFixed(4)}` : end), after = (i) => (i < N ? `${time[i][0]}%${(time[i][1] + 0.002).toFixed(4)}` : `${end}%0.05`)
  return time.flatMap((_, i) => {
    const p = pose(i, i / (N - 1)), keys = (color) => [{ t: i ? T(i - 1) : segs[0].beat, color, a: 0 }, { t: i ? T(i) : `${segs[0].beat}%0.01`, a: 1 }, { t: T(i + 1), a: 1 }, { t: after(i + 1), a: 0 }]
    return [...PARTS.flatMap(([f, pts, color]) => f(place(pts, p)).map((q) => ({ pts: q, keys: keys(color) }))), ...foam(p, i).map((q) => ({ pts: q, keys: keys('#c4dfe5') }))]
  })
}
// ləpə: nazik qövs (açılır → sürüşür → sönür)
let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const crest = (x, y, w, h) => stroke([-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((d) => [x + d * w, y - h * (1 - d * d)]))[0]
const swell = (beat, n, k, amp) => Array.from({ length: n }, () => {
  const x = 150 + rnd() * 1650, y = 240 + rnd() * 1500, w = 45 + rnd() * 75, q = rnd() * 0.7, c = rnd() > 0.35 ? '#8fbcc8' : '#24586c', t = (z) => `${beat}%${(q + 0.3 * z / (k + 1)).toFixed(3)}`
  return Array.from({ length: k }, (_, j) => ({ pts: crest(x + j * 14, y + Math.sin(j) * 4, w, amp * (0.6 + 0.4 * Math.sin((j + 1) / (k + 1) * 3.14))), keys: [{ t: t(j), color: c, a: 0 }, { t: t(j + 1), a: 0.42 }, { t: t(j + 2), a: 0 }] }))
}).flat()
const SEGS = [{ beat: 'boarded', n: 100 }, { beat: 'lots', n: 124 }, { beat: 'refused', n: 72 }, { beat: 'again', n: 48 }, { beat: 'cast', n: 190 }]
const SY = 820, shipX = (q) => 760 + 380 * q
const pose = (i, q) => { const r = i * 0.115, k = 1 - 0.55 * Math.max(0, (q - 0.75) / 0.25); return { x: shipX(q) + 14 * Math.sin(r * 0.6), y: SY + 30 + 24 * k * Math.sin(r), a: 0.17 * k * Math.sin(r + 1.1) + 0.03 * Math.sin(r * 2.3), s: 1.15 } }
const CITY = [2850, 800], L = '#fff2c8'
export default {
  shortTail: 'hold',
  world: { w: 3600, h: 2250 },
  palette: 'desert',
  plate: { sub: 'Quran 37:139-141' },
  beats: ['sent', 'rejected', 'spared', 'boarded', 'lots', 'refused', 'again', 'cast'],
  features: {
    rocks: 120, wadiPalms: false,
    seas: [
      { pts: [[0, 0], [2060, 0], [2120, 400], [2040, 900], [2130, 1400], [2060, 2250], [0, 2250]], deep: '#2f6d86', shallow: '#7fb0b4' },
      { pts: [[2990, 0], [2950, 300], [2700, 620], [2690, 900], [2800, 1200], [2960, 1600], [3000, 2250], [3044, 2250], [3004, 1590], [2844, 1190], [2736, 890], [2746, 640], [2994, 310], [3036, 0]], shore: 14 },
    ],
    mountains: [{ x: 3100, y: 420, r: 300, h: 0.6 }, { x: 3350, y: 900, r: 300, h: 0.5 }, { x: 2400, y: 350, r: 220, h: 0.35 }],
    sites: [{ x: CITY[0], y: CITY[1], kind: 'city', r: 100, n: 46 }],
    palms: [{ x: 2640, y: 760, r: 60, n: 9, s: 22 }, { x: 2720, y: 1060, r: 60, n: 8, s: 22 }, { x: 2900, y: 1010, r: 60, n: 7, s: 22 }],
  },
  regions: [
    { pts: [[2480, 560], [2800, 450], [3180, 560], [3260, 880], [3080, 1130], [2700, 1150], [2470, 900]], keys: [{ t: 0, color: '#c9a24a', a: 0 }, { t: 'sent%0.35', a: 0 }, { t: 'sent%0.7', a: 0.24 }, { t: 'rejected', a: 0.24 }, { t: 'rejected%1', a: 0.05 }, { t: 'spared%0.25', color: '#ffe6a0', a: 0.32 }, { t: 'spared%0.5', color: '#ffe6a0', a: 0.16 }, { t: 'spared%0.75', color: '#ffe6a0', a: 0.36 }, { t: 'spared%1', color: '#ffe6a0', a: 0.2 }] },
    ...swell('boarded', 34, 4, 15), ...swell('lots', 44, 4, 20), ...swell('refused', 30, 4, 20), ...swell('again', 24, 3, 20), ...swell('cast', 30, 4, 13),
    ...ship(SEGS, pose),
  ],
  camera: [
    { t: 0, x: 2800, y: 900, z: 1.3 }, { t: 'sent', x: 2800, y: 900, z: 1.5 }, { t: 'sent%1', x: 2840, y: 880, z: 1.9 }, { t: 'rejected', x: 2840, y: 880, z: 1.9 }, { t: 'rejected%1', x: 2800, y: 880, z: 1.5 },
    { t: 'spared', x: 2800, y: 880, z: 1.5 }, { t: 'spared%1', x: 2830, y: 880, z: 1.8 }, { t: 'boarded%0.3', x: 860, y: 840, z: 2.0 }, { t: 'boarded%1', x: 840, y: 850, z: 2.1 }, { t: 'refused', x: 950, y: 860, z: 2.3 }, { t: 'again', x: 1000, y: 860, z: 2.4 },
    { t: 'cast', x: 1040, y: 860, z: 2.4 }, { t: 'outro', x: 1140, y: 870, z: 2.1 },
  ],
  light: [{ t: 0, v: 0.6 }, { t: 'sent', v: 0.1 }, { t: 'rejected', v: 0.2 }, { t: 'rejected%1', v: 0.9 }, { t: 'spared%0.6', v: 0 }, { t: 'boarded', v: 0.2 }, { t: 'boarded%0.5', v: 0.7 }, { t: 'lots', v: 1.1 }, { t: 'refused', v: 1.25 }, { t: 'again', v: 1.3 }, { t: 'cast%0.4', v: 1.25 }, { t: 'cast%1', v: 0.8 }],
  wind: [{ t0: 'boarded%0.35', t1: 'cast%0.6', angle: 12, n: 60, speed: 1000, color: 'rgba(230,240,248,.45)' }],
  dust: SEGS.slice(0, 4).map(({ beat }, i) => ({ x: shipX([0.1, 0.35, 0.56, 0.68][i]) + 20, y: SY + 108, w: 440, h: 26, r: 15, n: 60, t0: beat, t1: `${beat}%0.95`, color: '232,244,248' })),
  pulses: [
    { x: CITY[0], y: CITY[1], r: 200, t: 'sent%0.15', color: L }, { x: CITY[0], y: CITY[1], r: 240, t: 'sent%0.4', color: L }, { x: CITY[0], y: CITY[1], r: 280, t: 'sent%0.65', color: L },
    { x: CITY[0], y: CITY[1], r: 200, t: 'rejected%0.1', color: L }, { x: CITY[0], y: CITY[1], r: 160, t: 'rejected%0.4', color: '#e0b890' }, { x: CITY[0], y: CITY[1], r: 120, t: 'rejected%0.7', color: '#c99a78' },
    ...[0.5, 0.62, 0.74, 0.86].map((p, i) => ({ x: shipX(0.88), y: SY + 90, r: 240 + i * 70, t: `cast%${p}`, color: '#e8f6ff' })),
  ],
  labels: [
    { text: 'Nineveh', x: CITY[0], y: CITY[1] - 150, size: 38 },
    { text: 'Mawsil', x: CITY[0] + 40, y: CITY[1] + 190, style: 'region', size: 42, t0: 'sent%0.4', t1: 'boarded' },
    { text: 'northern Iraq', x: CITY[0] - 20, y: CITY[1] - 330, style: 'region', size: 36, t0: 'sent%0.65', t1: 'boarded' },
  ],
}
