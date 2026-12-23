// «Oxuduqca toxunan xalça» (utils/quranCarpet) — ayə ↔ ilmə, naxışın determinizmi, toxunma qaydaları
import { describe, it, expect } from 'vitest'
import {
  FIELD_W, FIELD_H, FIELD_CELLS, EXTRA, BORDER, W, H, WOVEN, PALETTES, PALETTE_IDS, COLOR_KEYS, DEFAULT_PALETTE, PALETTE_KEY,
  cellOfIndex, indexAtField, indexAt, surahRange, surahRuns, fieldMotif, borderMotif, motifGrid, buildCarpet,
  countRead, surahCounts, pctText, normPalette, readPalette, writePalette,
} from '../../src/utils/quranCarpet.js'
import { TOTAL, AYAH_COUNTS } from '../../src/utils/quranMap.js'
import { newBits, setBit, idxOf } from '../../src/utils/quranLife.js'
import { PERSONAL_PREFERENCE_KEYS } from '../../src/utils/syncMergersPersonal.js'
import { isProfileScoped } from '../../src/utils/profileCore.js'

const mem = () => {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }
}
const bitsOf = (list) => { const b = newBits(); for (const i of list) setBit(b, i); return b }
const allBits = () => bitsOf(Array.from({ length: TOTAL }, (_, i) => i))
const surahBits = (...ss) => bitsOf(ss.flatMap(s => { const [a, b] = surahRange(s); return Array.from({ length: b - a }, (_, k) => a + k) }))

describe('ölçülər', () => {
  it('sahə 60 × 104 = 6240 ≥ 6236 ayə, 4 bitiş ilməsi; haşiyə 9', () => {
    expect(TOTAL).toBe(6236)
    expect(FIELD_CELLS).toBe(FIELD_W * FIELD_H)
    expect(FIELD_CELLS).toBeGreaterThanOrEqual(TOTAL)
    expect(EXTRA).toBe(4)
    expect(W).toBe(FIELD_W + 2 * BORDER)
    expect(H).toBe(FIELD_H + 2 * BORDER)
  })
})

describe('ayə ↔ ilmə', () => {
  it('hər ayənin öz ilməsi var, təkrar yoxdur; gediş-dönüş', () => {
    const seen = new Set()
    for (let i = 0; i < TOTAL; i++) {
      const { x, y } = cellOfIndex(i)
      const key = y * FIELD_W + x
      expect(seen.has(key)).toBe(false)
      seen.add(key)
      expect(indexAtField(x, y)).toBe(i)
      expect(indexAt(x + BORDER, y + BORDER)).toBe(i)
    }
    expect(seen.size).toBe(TOTAL)
  })
  it('aşağıdan yuxarı: Fatihə 1 — sol aşağı künc, Nas 6 — ən yuxarı sıra', () => {
    expect(cellOfIndex(idxOf(1, 1))).toEqual({ x: 0, y: FIELD_H - 1 })
    expect(cellOfIndex(idxOf(114, 6)).y).toBe(0)
    expect(indexAtField(FIELD_W - 1, 0)).toBe(-1)       // bitiş ilməsi
    expect(indexAt(0, 0)).toBe(-1)                        // haşiyə
    expect(indexAtField(-1, 5)).toBe(-1)
  })
  it('surə zolaqları bitişikdir və hamısı birlikdə 6236 ilmədir', () => {
    let sum = 0
    for (let s = 1; s <= 114; s++) {
      const runs = surahRuns(s)
      const n = runs.reduce((a, r) => a + r.x1 - r.x0 + 1, 0)
      expect(n).toBe(AYAH_COUNTS[s - 1])
      for (const r of runs) { expect(r.x0).toBeGreaterThanOrEqual(0); expect(r.x1).toBeLessThan(FIELD_W) }
      sum += n
    }
    expect(sum).toBe(TOTAL)
    // Bəqərə (286) 60-lıq sıralarda: Fatihədən sonra 53 + 60·3 + 53
    expect(surahRuns(2).map(r => r.x1 - r.x0 + 1)).toEqual([53, 60, 60, 60, 53])
  })
})

describe('naxış', () => {
  it('determinist: iki dəfə eyni; rəng kodları 0…5', () => {
    const a = motifGrid()
    expect(a.length).toBe(W * H)
    let h = 0
    for (let i = 0; i < a.length; i++) { expect(a[i]).toBeLessThan(COLOR_KEYS.length); h = (h * 31 + a[i]) >>> 0 }
    let h2 = 0
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const b = borderMotif(x, y)
      h2 = (h2 * 31 + (b >= 0 ? b : fieldMotif(x - BORDER, y - BORDER))) >>> 0
    }
    expect(h2).toBe(h)
  })
  it('üfüqi və şaquli simmetriya (xalça kimi)', () => {
    const g = motifGrid()
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      expect(g[y * W + x]).toBe(g[y * W + (W - 1 - x)])
      expect(g[y * W + x]).toBe(g[(H - 1 - y) * W + x])
    }
  })
  it('haşiyə yalnız kənarda; sahədə -1; bütün 6 rəng işlənir', () => {
    expect(borderMotif(BORDER, BORDER)).toBe(-1)
    expect(borderMotif(0, 50)).toBe(1)
    const used = new Set(motifGrid())
    expect([...used].sort()).toEqual([0, 1, 2, 3, 4, 5])
  })
  it('4 boya palitrası, hər birində bütün rənglər', () => {
    expect(PALETTE_IDS).toEqual(['madder', 'indigo', 'walnut', 'saffron'])
    for (const id of PALETTE_IDS) for (const k of [...COLOR_KEYS, 'warp', 'thread']) expect(PALETTES[id][k]).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('buildCarpet — toxunma', () => {
  const wovenField = (codes) => { let n = 0; for (let y = BORDER; y < BORDER + FIELD_H; y++) for (let x = BORDER; x < BORDER + FIELD_W; x++) if (codes[y * W + x] & WOVEN) n++; return n }
  it('boş: heç bir ilmə toxunmayıb, kod = naxış', () => {
    const { codes, read, complete } = buildCarpet(newBits())
    expect(read).toBe(0)
    expect(complete).toBe(false)
    expect(codes.every(c => !(c & WOVEN))).toBe(true)
    const g = motifGrid()
    expect(codes.every((c, i) => (c & 7) === g[i])).toBe(true)
  })
  it('sahədə toxunan ilmə sayı = oxunan ayə sayı; aşağı haşiyə başlayır, yuxarı — yox', () => {
    const bits = surahBits(1, 2, 112)
    const { codes, read, complete } = buildCarpet(bits)
    expect(read).toBe(7 + 286 + 4)
    expect(countRead(bits)).toBe(read)
    expect(wovenField(codes)).toBe(read)
    expect(complete).toBe(false)
    expect(codes[(H - 1) * W + 3] & WOVEN).toBe(WOVEN)   // aşağı haşiyə
    expect(codes[0 * W + 3] & WOVEN).toBe(0)             // yuxarı haşiyə
    // yan haşiyə: ən aşağı sıra tam (Fatihə + Bəqərə) → toxunub; yuxarı sıra yox
    expect(codes[(BORDER + FIELD_H - 1) * W + 2] & WOVEN).toBe(WOVEN)
    expect(codes[BORDER * W + 2] & WOVEN).toBe(0)
  })
  it('tam xətm: hər hücrə toxunub (haşiyə və 4 bitiş ilməsi də)', () => {
    const { codes, read, complete } = buildCarpet(allBits())
    expect(read).toBe(TOTAL)
    expect(complete).toBe(true)
    expect(codes.every(c => c & WOVEN)).toBe(true)
  })
  it('surə sayğacları', () => {
    const c = surahCounts(bitsOf([idxOf(2, 1), idxOf(2, 2), idxOf(114, 6)]))
    expect(c.length).toBe(114)
    expect(c[1]).toBe(2)
    expect(c[113]).toBe(1)
    expect(c.reduce((a, b) => a + b, 0)).toBe(3)
    expect(surahCounts(allBits())).toEqual(AYAH_COUNTS)
  })
})

describe('faiz və boya seçimi', () => {
  it('pctText', () => {
    expect(pctText(0)).toBe('0')
    expect(pctText(1)).toBe('0.1')
    expect(pctText(TOTAL)).toBe('100')
    expect(pctText(TOTAL - 1)).toBe('99.9')
    expect(pctText(3, 7)).toBe('43')
    expect(pctText(5, 600)).toBe('0.8')
    expect(pctText(286, 286)).toBe('100')
  })
  it('palitra yaddaşı: naməlum → qızılboya; cihaz tərcihi kimi sinxronlanır, profilə bağlı deyil', () => {
    const s = mem()
    expect(readPalette(s)).toBe(DEFAULT_PALETTE)
    writePalette('indigo', s)
    expect(readPalette(s)).toBe('indigo')
    writePalette('rainbow', s)
    expect(s.getItem(PALETTE_KEY)).toBe('madder')
    expect(normPalette(undefined)).toBe('madder')
    expect(readPalette({ getItem: () => { throw new Error('x') } })).toBe('madder')
    expect(PERSONAL_PREFERENCE_KEYS).toContain(PALETTE_KEY)
    expect(isProfileScoped(PALETTE_KEY)).toBe(false)
  })
})
