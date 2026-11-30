// useSurahGridFx → measureCards: kartların şəbəkəyə nisbətən yeri (FLIP üçün), bir dəfəyə oxunur
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { measureCards } from '../../src/components/quran/viz/useSurahGridFx.js'

const rect = (left, top, h = 70) => ({ left, top, bottom: top + h })
const card = (n, r) => ({ dataset: { n: String(n) }, getBoundingClientRect: () => r })

describe('measureCards', () => {
  it('şəbəkəyə nisbətən x/y, ekrana nisbətən top/bottom', () => {
    const cards = [card(1, rect(20, 130)), card(2, rect(20, 205))]
    const grid = { getBoundingClientRect: () => rect(20, 100, 1000), querySelectorAll: () => cards }
    const m = measureCards(grid)
    expect(m.get('1')).toEqual({ x: 0, y: 30, top: 130, bottom: 200 })
    expect(m.get('2')).toEqual({ x: 0, y: 105, top: 205, bottom: 275 })
  })

  it('ilk yükləmədə ölçü commit-də deyil, boş vaxtda oxunur (məcburi layout yoxdur)', () => {
    const src = readFileSync(new URL('../../src/components/quran/viz/useSurahGridFx.js', import.meta.url), 'utf8')
    expect(src).toMatch(/if \(!prev \|\| !prev\.size\) \{[\s\S]*?whenIdle\(/)
  })
})
