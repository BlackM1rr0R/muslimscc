// ═══════════════════════════════════════════════════════
// «Oxuduqca toxunan xalça» — saf hesab (React-sız, kətan-sız): naxış, ayə ↔ ilmə, toxunma vəziyyəti
//
// Məlumat: utils/quranLife (quran_life_v1) — AYƏ dəqiqliyində bitset (e — nə vaxtsa oxunub,
// c — cari xətm). Yeni heç nə saxlanmır; yalnız rəng seçimi (PALETTE_KEY — cihaz tərcihi).
//
// Düzülüş (xalça dəzgahda AŞAĞIDAN YUXARI toxunur):
//   • sahə FIELD_W × FIELD_H = 60 × 104 = 6240 ilmə: 6236 ayə oxu sırası ilə, hər sıra soldan sağa,
//     ən aşağı sıra — Fatihə və Bəqərənin əvvəli. Hər surə — bitişik bir zolaq (SURAH_START…).
//     Son 4 ilmə (ən yuxarı sıranın sonu) — «bitiş ilmələri»: yalnız xətm tamamlananda toxunur.
//   • haşiyə BORDER = 9 ilmə: kənar xətlər, iki rəngli kiçik zolaq, ortada romb zənciri (Şirvan),
//     künclərdə səkkizguşəli ulduz. Aşağı haşiyə — ilk ayə oxunanda, yan haşiyə — sahənin həmin
//     sırası yarıdan çox toxunanda, yuxarı haşiyə — xətm tamamlananda.
//   • naxış (Qazax / Quba / Şirvan üslubunda, ORİJİNAL, prosedur): 3 iri pilləli romb medalyon
//     (göl) — kənarında daraq dişləri və qarmaqlar, mərkəzdə səkkizguşəli ulduz; medalyonları birləşdirən
//     dirək, künc üçbucaqları, sahədə kiçik ulduzlar və dörd ləçəkli həndəsi gül.
//     CANLI VARLIQ YOXDUR (quş, heyvan, insan, buynuz motivi də yox) — yalnız həndəsə.
// Rəng kodları: 0 — yer (fon), 1 — tünd kontur, 2 — fil sümüyü, 3 — I boya, 4 — zəfəran/qızılı, 5 — II boya.
// Hücrə kodu (buildCarpet): rəng | WOVEN (8) — toxunubsa.
// tests/unit/quran-carpet.test.js
// ═══════════════════════════════════════════════════════
import { TOTAL, SURAH_START, AYAH_COUNTS } from './quranMap'
import { hasBit } from './quranLife'

export const FIELD_W = 60
export const FIELD_H = 104
export const BORDER = 9
export const W = FIELD_W + BORDER * 2   // 78
export const H = FIELD_H + BORDER * 2   // 122
export const FIELD_CELLS = FIELD_W * FIELD_H // 6240
export const EXTRA = FIELD_CELLS - TOTAL      // 4 bitiş ilməsi
export const WOVEN = 8
export const PALETTE_KEY = 'quran_carpet_palette'

// Ənənəvi təbii boyalar: qızılboya (marena kökü), indiqo, qoz qabığı, zəfəran
export const PALETTES = {
  madder: { ground: '#9a2b2a', dark: '#1d2b45', ivory: '#efe3c6', a1: '#2f5f63', a2: '#d7a33f', a3: '#5b3a2c', warp: '#e3d6ba', thread: '#b7a684' },
  indigo: { ground: '#1f3b69', dark: '#0e1830', ivory: '#ebdfc4', a1: '#a3342e', a2: '#cfa449', a3: '#5f8574', warp: '#ddd2bb', thread: '#aa9d82' },
  walnut: { ground: '#5a3a28', dark: '#24160f', ivory: '#e9d9b6', a1: '#9a3c2f', a2: '#c99c4a', a3: '#3c5a6b', warp: '#e0d3b5', thread: '#ad9c7c' },
  saffron: { ground: '#c18a2e', dark: '#38231a', ivory: '#f4e8cb', a1: '#8e2d2a', a2: '#24466c', a3: '#4e6a3a', warp: '#e6dabd', thread: '#b6a785' },
}
export const PALETTE_IDS = Object.keys(PALETTES)
export const DEFAULT_PALETTE = 'madder'
/** Rəng kodu → palitradakı açar */
export const COLOR_KEYS = ['ground', 'dark', 'ivory', 'a1', 'a2', 'a3']

export const normPalette = (id) => (PALETTE_IDS.includes(id) ? id : DEFAULT_PALETTE)
export function readPalette(storage) {
  try { return normPalette((storage ?? globalThis.localStorage)?.getItem(PALETTE_KEY)) } catch { return DEFAULT_PALETTE }
}
export function writePalette(id, storage) {
  try { (storage ?? globalThis.localStorage)?.setItem(PALETTE_KEY, normPalette(id)) } catch { /* yaddaş bağlıdır — yalnız bu dəfə */ }
}

// ── Ayə ↔ sahə ilməsi ──
/** Ümumi ayə indeksi (0…6235) → sahədə { x, y } (y — yuxarıdan; sıra 0 ən aşağıdadır) */
export function cellOfIndex(i) {
  const r = Math.floor(i / FIELD_W)
  return { x: i % FIELD_W, y: FIELD_H - 1 - r }
}
/** Sahə ilməsi → ayə indeksi; bitiş ilməsi / sahədən kənar → -1 */
export function indexAtField(fx, fy) {
  if (!(fx >= 0 && fx < FIELD_W && fy >= 0 && fy < FIELD_H)) return -1
  const i = (FIELD_H - 1 - fy) * FIELD_W + fx
  return i < TOTAL ? i : -1
}
/** Bütöv xalça koordinatı (0…W-1, 0…H-1) → ayə indeksi və ya -1 (haşiyə) */
export function indexAt(x, y) {
  return indexAtField(x - BORDER, y - BORDER)
}

/** Surə zolağı: [başlanğıc, son) ümumi indekslər */
export const surahRange = (s) => [SURAH_START[s - 1], SURAH_START[s - 1] + AYAH_COUNTS[s - 1]]

/** Surənin sahədəki sıra parçaları — [{ y, x0, x1 }] (x1 daxil), vurğu üçün */
export function surahRuns(s) {
  const [a, b] = surahRange(s)
  const out = []
  let i = a
  while (i < b) {
    const { x, y } = cellOfIndex(i)
    const end = Math.min(b, i + (FIELD_W - x))
    out.push({ y, x0: x, x1: x + (end - i) - 1 })
    i = end
  }
  return out
}

// ── Naxış ──
const CX = (FIELD_W - 1) / 2                   // 29.5
const MED_CY = [17.5, 51.5, 85.5]              // 3 medalyon, aralarında 34 sıra
const MED_A = 20, MED_B = 15.5                 // yarı en / yarı hündürlük
const abs = Math.abs

/** Səkkizguşəli ulduz (romb ∪ kvadrat) — r radius */
const inStar = (dx, dy, r) => abs(dx) + abs(dy) <= r || (abs(dx) <= r * 0.7 && abs(dy) <= r * 0.7)

// Kiçik motivlərin mərkəzləri — yarı sahədə seçilib hər iki oxa görə güzgülənir (xalça simmetrikdir);
// medalyon, dirək və künc üçbucaqlarından uzaq olanlar (bir dəfə)
const SMALL = (() => {
  const xs = [[5, 15, 25], [10, 20]]          // cüt / tək sıralar (pilləli düzülüş)
  const ys = [4, 13, 22, 31, 40, 49]
  const out = []
  ys.forEach((y0, gy) => {
    xs[gy % 2].forEach((x0, gx) => {
      const kind = (gx + gy) % 2
      for (const x of [x0, FIELD_W - 1 - x0]) for (const y of [y0, FIELD_H - 1 - y0]) {
        let near = abs(x - CX) < 4 || inCorner(x, y, 3)
        for (const my of MED_CY) if (abs(x - CX) / (MED_A + 6) + abs(y - my) / (MED_B + 4) < 1) near = true
        if (!near) out.push([x, y, kind])
      }
    })
  })
  return out
})()

function inCorner(x, y, pad = 0) {
  const ex = Math.min(x, FIELD_W - 1 - x), ey = Math.min(y, FIELD_H - 1 - y)
  return ex / (14 + pad) + ey / (11 + pad) <= 1
}

/** Sahə naxışı: (fx, fy) → rəng kodu 0…5 (determinist) */
export function fieldMotif(fx, fy) {
  const dx = fx - CX
  // 1) medalyonlar
  for (let k = 0; k < 3; k++) {
    const dy = fy - MED_CY[k]
    if (abs(dy) > MED_B + 4) continue
    const d = abs(dx) / MED_A + abs(dy) / MED_B
    if (d <= 1) {
      if (d > 0.9) return 1
      if (d > 0.8) return 2
      if (d > 0.56) {
        // medalyonun içində pilləli kiçik rombcuqlar (4 ilmədən bir)
        if (abs(dx) + abs(dy) * 1.3 > 3 && ((Math.floor(abs(dx)) + Math.floor(abs(dy))) % 6 === 0)) return 2
        return k === 1 ? 3 : 5
      }
      if (d > 0.46) return 1
      if (inStar(dx, dy, 5.5)) return abs(dx) + abs(dy) <= 1.5 ? 1 : 4
      return 2
    }
    // daraq dişləri (kənardan çölə) və yan qarmaqlar
    if (d <= 1.13 && Math.floor(abs(dx)) % 4 < 2 && abs(dx) < MED_A - 1) return 1
    if (abs(dy) <= 1 && abs(dx) > MED_A && abs(dx) <= MED_A + 3.5) return 1
    if (abs(dy) <= 3 && abs(dy) > 1.5 && abs(dx) > MED_A + 2 && abs(dx) <= MED_A + 3.5) return 1
  }
  // 2) medalyonları birləşdirən dirək
  if (abs(dx) < 1) return 4
  // 3) künc üçbucaqları
  const ex = Math.min(fx, FIELD_W - 1 - fx), ey = Math.min(fy, FIELD_H - 1 - fy)
  const c = ex / 14 + ey / 11
  if (c <= 1) {
    if (c > 0.86) return 1
    if (inStar(ex - 4, ey - 3, 2.6)) return abs(ex - 4) + abs(ey - 3) === 0 ? 1 : 4
    return 5
  }
  // 4) kiçik ulduzlar və dörd ləçəkli həndəsi güllər
  for (const [x, y, kind] of SMALL) {
    const ddx = fx - x, ddy = fy - y
    if (abs(ddx) > 3 || abs(ddy) > 3) continue
    if (kind === 0) {
      if (inStar(ddx, ddy, 2.5)) return abs(ddx) + abs(ddy) === 0 ? 1 : 2
    } else {
      if (ddx === 0 && ddy === 0) return 4
      if ((ddx === 0 || ddy === 0) && abs(ddx) + abs(ddy) <= 2) return 2
      if (abs(ddx) === 1 && abs(ddy) === 1) return 1
    }
  }
  return 0
}

/** Haşiyə naxışı: bütöv xalça koordinatı (x, y) haşiyədədirsə → rəng kodu, yoxsa -1 */
export function borderMotif(x, y) {
  const q = Math.min(x, y, W - 1 - x, H - 1 - y)
  if (q >= BORDER) return -1
  if (q === 0 || q === 8) return 1
  if (q === 2) return 4
  const side = x < BORDER || x >= W - BORDER
  const cap = y < BORDER || y >= H - BORDER
  if (q === 1) {
    const p = side && !cap ? y : x
    return Math.floor(p / 2) % 2 ? 2 : 5
  }
  // q 3…7 — əsas zolaq
  if (side && cap) {
    // künc: səkkizguşəli ulduz (5 × 5)
    const cx = x < BORDER ? 5 : W - 6, cy = y < BORDER ? 5 : H - 6
    const ddx = x - cx, ddy = y - cy
    if (ddx === 0 && ddy === 0) return 1
    return inStar(ddx, ddy, 2.5) ? 4 : 2
  }
  const p = side ? y - BORDER : x - BORDER
  const L = side ? FIELD_H : FIELD_W
  const v = (side ? (x < BORDER ? x : W - 1 - x) : (y < BORDER ? y : H - 1 - y)) - 5
  const w = (((p - (L - 1) / 2 + 4) % 8) + 8) % 8 - 4 // −3.5…3.5, mərkəzə görə simmetrik
  const r = abs(w) / 3.5 + abs(v) / 2.5
  if (r <= 1) {
    if (abs(w) < 1 && v === 0) return 4
    if (r > 0.7) return 1
    return 3
  }
  if (v === 0 && abs(w) > 3) return 1
  return 2
}

// Naxış dəyişmir — bir dəfə hesablanır
let MOTIF = null
export function motifGrid() {
  if (MOTIF) return MOTIF
  const g = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const b = borderMotif(x, y)
      g[y * W + x] = b >= 0 ? b : fieldMotif(x - BORDER, y - BORDER)
    }
  }
  MOTIF = g
  return g
}

/** Bitset-də oxunan ayələrin sayı (yalnız ilk TOTAL bit) */
export function countRead(bits) {
  let n = 0
  for (let i = 0; i < TOTAL; i++) if (hasBit(bits, i)) n++
  return n
}

/** Hər surədə oxunan ayələrin sayı (114 elementli massiv) */
export function surahCounts(bits) {
  const out = new Array(114).fill(0)
  for (let s = 1; s <= 114; s++) {
    const [a, b] = surahRange(s)
    let n = 0
    for (let i = a; i < b; i++) if (hasBit(bits, i)) n++
    out[s - 1] = n
  }
  return out
}

/**
 * Xalçanın hücrə kodları: Uint8Array(W*H), hər biri rəng | (toxunubsa WOVEN).
 * bits — 6236 bitlik oxu bitset-i (utils/quranLife). Qaytarır: { codes, read, complete, rows }
 */
export function buildCarpet(bits) {
  const motif = motifGrid()
  const codes = new Uint8Array(W * H)
  const rows = new Uint16Array(FIELD_H) // sahənin hər sırasında toxunan ilmə (sıra yuxarıdan)
  let read = 0
  for (let i = 0; i < TOTAL; i++) {
    if (!hasBit(bits, i)) continue
    read++
    const { x, y } = cellOfIndex(i)
    rows[y]++
    const at = (y + BORDER) * W + x + BORDER
    codes[at] = motif[at] | WOVEN
  }
  const complete = read >= TOTAL
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const at = y * W + x
      if (codes[at]) continue
      const fy = y - BORDER, fx = x - BORDER
      let woven = false
      if (fy >= 0 && fy < FIELD_H && fx >= 0 && fx < FIELD_W) {
        woven = complete && indexAtField(fx, fy) < 0 // bitiş ilmələri
      } else if (fy >= FIELD_H) woven = read > 0         // aşağı haşiyə — toxuma başlayıb
      else if (fy < 0) woven = complete                  // yuxarı haşiyə — xətm
      else woven = rows[fy] * 2 >= FIELD_W               // yan haşiyə — sıra yarıdan çox
      codes[at] = motif[at] | (woven ? WOVEN : 0)
    }
  }
  return { codes, read, complete, rows }
}

/** Faiz mətni (0.1 dəqiqliyi kiçik dəyərlərdə) */
export function pctText(read, total = TOTAL) {
  const v = (read / total) * 100
  if (v > 0 && v < 0.1) return '0.1'
  if (v >= 99.95 && v < 100) return '99.9'
  return v.toFixed(v >= 10 || v === 0 ? 0 : 1)
}
