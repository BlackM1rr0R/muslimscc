// utils/hadithData → loadHadithRow (keçid önbaxışı): baş + yalnız həmin sətrin hissəsi; alias id; bütöv siyahı varsa ondan
import { describe, it, expect, vi } from 'vitest'
import { HADITHS, HADITH_MERGED } from '../../src/data/hadiths.js'
import { SUNAN_GRADES } from '../../src/data/hadithGrades.js'
import { buildHadithLangData, splitHadithLangData } from '../../src/utils/uniqueHadiths.js'

const sp = vi.hoisted(() => ({ v: null, loaded: [] }))
// Modul obyekti — default oxunanda yüklənmə qeyd olunur (hansı hissənin import edildiyi)
vi.mock('virtual:hadiths/az-head', () => ({ get default() { sp.loaded.push(0); return sp.v.head } }))
vi.mock('virtual:hadiths/az-1', () => ({ get default() { sp.loaded.push(1); return sp.v.parts[0] } }))
vi.mock('virtual:hadiths/az-2', () => ({ get default() { sp.loaded.push(2); return sp.v.parts[1] } }))
vi.mock('virtual:hadiths/az-3', () => ({ get default() { sp.loaded.push(3); return sp.v.parts[2] } }))
vi.mock('virtual:hadiths/az-4', () => ({ get default() { sp.loaded.push(4); return sp.v.parts[3] } }))
vi.mock('virtual:hadiths/az-5', () => ({ get default() { sp.loaded.push(5); return sp.v.parts[4] } }))
vi.mock('virtual:hadiths/az-6', () => ({ get default() { sp.loaded.push(6); return sp.v.parts[5] } }))

describe('loadHadithRow', () => {
  it('baş sətri, uzaq hissənin sətri (yalnız o hissə yüklənir), alias, naməlum id', async () => {
    const data = buildHadithLangData(HADITHS, 'az', SUNAN_GRADES, HADITH_MERGED, {})
    sp.v = JSON.parse(JSON.stringify(splitHadithLangData(data)))
    const { loadHadithRow } = await import('../../src/utils/hadithData.js')
    const first = data.list[0], last = data.list[data.list.length - 1]
    expect((await loadHadithRow('az', String(first.id))).id).toBe(first.id)
    const r = await loadHadithRow('az', String(last.id))
    expect(r.id).toBe(last.id)
    expect(r.ar).toBe(last.ar)
    expect(sp.loaded.filter(k => k > 0)).toEqual([6])
    const [alias, kept] = data.aliases[0] || []
    if (alias != null) expect(String((await loadHadithRow('az', String(alias))).id)).toBe(String(kept))
    expect(await loadHadithRow('az', 'no-such-id')).toBeNull()
  })
})
