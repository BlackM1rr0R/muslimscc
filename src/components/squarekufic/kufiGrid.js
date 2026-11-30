// ═══════════════════════════════════════════════════════
// /square-kufic — kvadrat kufi (bənnai) qurucusunun saf məntiqi: şəbəkə, simmetriya, hazır nümunələr, SVG ixracı.
// DOM yoxdur (vahid testi: tests/unit/square-kufic.test.js).
// • Şəbəkə — uzunluğu n·n olan 0/1 massivi (sətir-sətir); 1 = şirli kaşı (yazı), 0 = adi kərpic.
// • Hazır nümunələr SXEMATİK bərpadır: kvadrat kufinin ümumi qaydaları ilə (bir xana qalınlıq, hərflər
//   arasında bir xana boşluq, sağdan sola, birləşən hərflər alt xətt üzərində) çəkilib — konkret bir
//   abidənin panelinin surəti DEYİL (səhifədə bu açıq yazılır). Hərəkə və həmzə yoxdur (erkən kufidə olduğu kimi).
// ═══════════════════════════════════════════════════════

export const SIZES = [15, 17, 19, 21, 25]
export const DEFAULT_SIZE = 15

// Hazır nümunələr: sətirlər yuxarıdan aşağı, '#' = kaşı. Sağdan sola oxunur.
// «الله»: əlif (ayrı), iki lam, sonda he (ilmək, gövdə üzərində) — hamısı alt xətlə birləşir.
const ALLAH = [
  '....#.#.#',
  '....#.#.#',
  '....#.#.#',
  '....#.#.#',
  '###.#.#.#',
  '#.#.#.#.#',
  '###.#.#.#',
  '#...#.#.#',
  '#######.#',
]
// «محمد»: mim (ilmək) — ha (sağa açıq) — mim — dal (sola açıq), alt xətt üzərində
const MUHAMMAD = [
  '###.###.###.###',
  '..#.#.#.#...#.#',
  '###############',
]
// «لا إله إلا الله» — iki sətir, sağa düzlənib (sağdan sola)
const W_LA = ['#.#', '#.#', '#.#', '#.#', '###']
const W_ILAH = ['###.#.#', '#.#.#.#', '###.#.#', '#...#.#', '#####.#']
const W_ILLA = ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '###.#']
const W_ALLAH = ['###.#.#.#', '#.#.#.#.#', '###.#.#.#', '#...#.#.#', '#######.#']
/** Sözləri sağdan sola bir sətirdə birləşdir (söz arası 2 xana) */
function line(words, gap = 2) {
  const rows = words[0].length
  return Array.from({ length: rows }, (_, r) => [...words].reverse().map(w => w[r]).join('.'.repeat(gap)))
}
/** Sətirləri sağa düzləyib alt-alta qoy (sətir arası 2 xana) */
function stack(lines, gap = 2) {
  const w = Math.max(...lines.flat().map(s => s.length))
  const out = []
  lines.forEach((ln, i) => {
    if (i) for (let k = 0; k < gap; k++) out.push('.'.repeat(w))
    for (const s of ln) out.push(s.padStart(w, '.'))
  })
  return out
}
const SHAHADA = stack([line([W_LA, W_ILAH]), line([W_ILLA, W_ALLAH])])

export const PRESETS = {
  allah: { rows: ALLAH, text: 'الله' },
  muhammad: { rows: MUHAMMAD, text: 'محمد' },
  shahada: { rows: SHAHADA, text: null }, // mətn: tawheed/tawheedData.js → KALIMA_FULL
}
export const PRESET_IDS = Object.keys(PRESETS)
export const presetSize = (id) => {
  const p = PRESETS[id].rows
  return { w: Math.max(...p.map(s => s.length)), h: p.length }
}
/** Nümunənin sığdığı ən kiçik şəbəkə (hər tərəfdə ən azı 1 xana kərpic haşiyə) */
export function minSizeFor(id) {
  const { w, h } = presetSize(id)
  return SIZES.find(n => n >= Math.max(w, h) + 2) || SIZES[SIZES.length - 1]
}

export const emptyGrid = (n) => new Array(n * n).fill(0)
export const countFilled = (g) => g.reduce((s, v) => s + v, 0)

/** Nümunəni şəbəkənin ortasına qoy; sığmırsa null */
export function placePreset(id, n) {
  const { rows } = PRESETS[id]
  const { w, h } = presetSize(id)
  if (w > n || h > n) return null
  const g = emptyGrid(n)
  const top = Math.floor((n - h) / 2), left = Math.floor((n - w) / 2)
  rows.forEach((s, r) => { for (let c = 0; c < s.length; c++) if (s[c] === '#') g[(top + r) * n + left + c] = 1 })
  return g
}

/** (r, c) xanasının 90°-lik dönmə orbiti (saat əqrəbi ilə): 4 mövqe (mərkəzdə — eyni xana) */
export function orbit(n, r, c) {
  return [[r, c], [c, n - 1 - r], [n - 1 - r, n - 1 - c], [n - 1 - c, r]]
}

/** Xananı rənglə; sym = 'rot4' olanda dörd dönmə mövqeyi birlikdə */
export function paint(g, n, r, c, val, sym = 'none') {
  if (r < 0 || c < 0 || r >= n || c >= n) return g
  const cells = sym === 'rot4' ? orbit(n, r, c) : [[r, c]]
  if (cells.every(([rr, cc]) => g[rr * n + cc] === val)) return g
  const out = g.slice()
  for (const [rr, cc] of cells) out[rr * n + cc] = val
  return out
}

/** Bütün naxışı saat əqrəbi ilə 90° döndər */
export function rotate90(g, n) {
  const out = emptyGrid(n)
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) out[c * n + (n - 1 - r)] = g[r * n + c]
  return out
}
/** Dörd qat dönmə simmetriyası: naxış + 90° + 180° + 270° (birləşmə) */
export function make4(g, n) {
  let acc = g.slice(), cur = g
  for (let k = 0; k < 3; k++) {
    cur = rotate90(cur, n)
    for (let i = 0; i < acc.length; i++) acc[i] = acc[i] | cur[i]
  }
  return acc
}
export const isRot4 = (g, n) => rotate90(g, n).every((v, i) => v === g[i])
export const invert = (g) => g.map(v => 1 - v)

/** Ölçünü dəyiş: naxış ortada qalır (kənarlar kəsilir və ya kərpiclə doldurulur) */
export function resize(g, n, m) {
  if (n === m) return g
  const out = emptyGrid(m)
  const off = Math.floor((m - n) / 2)
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const rr = r + off, cc = c + off
    if (rr >= 0 && cc >= 0 && rr < m && cc < m) out[rr * m + cc] = g[r * n + c]
  }
  return out
}

// Rəng dəstləri: [kərpic, hörgü (məhlul), şirli kaşı]
export const PALETTES = {
  turquoise: ['#b8794b', '#e8d6b6', '#1d8c96'],
  cobalt: ['#b8794b', '#e8d6b6', '#22408e'],
  ivory: ['#9a5a34', '#d9c29a', '#f1e7cf'],
}
export const PALETTE_IDS = Object.keys(PALETTES)

/** Sətirdəki ardıcıl kaşı xanalarını birləşdir: [[r, c0, len], …] — SVG/PNG kiçik qalsın */
export function runs(g, n) {
  const out = []
  for (let r = 0; r < n; r++) {
    let c = 0
    while (c < n) {
      if (g[r * n + c]) {
        const c0 = c
        while (c < n && g[r * n + c]) c++
        out.push([r, c0, c - c0])
      } else c++
    }
  }
  return out
}

/** İstifadəçinin naxışını müstəqil SVG faylı kimi (sətir) — kərpic fonu, hörgü xətləri, kaşılar */
export function toSVG(g, n, pal = 'turquoise', cell = 20) {
  const [brick, mortar, tile] = PALETTES[pal] || PALETTES.turquoise
  const S = n * cell
  const rects = runs(g, n).map(([r, c, len]) => `<rect x="${c * cell}" y="${r * cell}" width="${len * cell}" height="${cell}"/>`).join('')
  let lines = ''
  for (let i = 1; i < n; i++) lines += `M${i * cell} 0V${S}M0 ${i * cell}H${S}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" shape-rendering="crispEdges">` +
    `<rect width="${S}" height="${S}" fill="${brick}"/>` +
    `<g fill="${tile}">${rects}</g>` +
    `<path d="${lines}" stroke="${mortar}" stroke-width="${Math.max(1, cell / 10)}" fill="none"/>` +
    `<rect x="0.5" y="0.5" width="${S - 1}" height="${S - 1}" fill="none" stroke="${mortar}"/>` +
    '</svg>'
}
