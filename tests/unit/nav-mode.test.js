// Sadə / tam menyu (utils/navMode, data/navigation → NAV_ESSENTIALS): heç bir bölmə əlçatmaz qalmır
import { describe, it, expect } from 'vitest'
import { NAV_ESSENTIALS, NAV_GROUPS, NAV_ITEMS, navGroupOf } from '../../src/data/navigation.js'
import { readNavMode, writeNavMode, readDisc, writeDisc, discFor, NAV_MODE_KEY, NAV_DISC_KEY, DISCOVER_KEY } from '../../src/utils/navMode.js'
import { isBackupKey } from '../../src/utils/userBackup.js'

const mem = (init = {}) => {
  const m = new Map(Object.entries(init))
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
}
const KNOWN = NAV_GROUPS.map((g) => g.key)

describe('NAV_ESSENTIALS', () => {
  it('8–10 mövcud bölmə, təkrarsız; «Əsas» qrupu bütövdür', () => {
    expect(NAV_ESSENTIALS.length).toBeGreaterThanOrEqual(8)
    expect(NAV_ESSENTIALS.length).toBeLessThanOrEqual(10)
    expect(new Set(NAV_ESSENTIALS).size).toBe(NAV_ESSENTIALS.length)
    for (const k of NAV_ESSENTIALS) expect(navGroupOf(k), k).toBeTruthy()
    for (const it of NAV_GROUPS[0].items) expect(NAV_ESSENTIALS).toContain(it.key)
  })
  it('hər bölmə ya öndədir, ya «Kəşf et» + qrupu ilə açılır', () => {
    for (const it of NAV_ITEMS) {
      const need = discFor(it.key, it.group, NAV_ESSENTIALS)
      expect(need, it.key).toEqual(NAV_ESSENTIALS.includes(it.key) ? [] : [DISCOVER_KEY, it.group])
    }
    expect(discFor('admin', null, NAV_ESSENTIALS)).toEqual([])
  })
})

describe('yaddaş', () => {
  it('susmaya görə sadə; tam seçim yadda qalır; sadəyə qayıdanda açar silinir', () => {
    const s = mem()
    expect(readNavMode(s)).toBe('simple')
    writeNavMode('full', s)
    expect(readNavMode(s)).toBe('full')
    writeNavMode('simple', s)
    expect(s.getItem(NAV_MODE_KEY)).toBeNull()
    expect(readNavMode({ getItem: () => { throw new Error('x') } })).toBe('simple')
  })
  it('açıq qruplar: tanınmayan atılır, pozuq JSON — boş', () => {
    const s = mem()
    writeDisc(new Set([DISCOVER_KEY, 'quran', 'zzz']), s)
    expect(readDisc(KNOWN, s)).toEqual([DISCOVER_KEY, 'quran'])
    expect(readDisc(KNOWN, mem({ [NAV_DISC_KEY]: '{' }))).toEqual([])
    expect(readDisc(KNOWN, mem({ [NAV_DISC_KEY]: '{}' }))).toEqual([])
  })
  it('cihaza aiddir — ehtiyat nüsxəyə düşmür', () => {
    expect(isBackupKey(NAV_MODE_KEY)).toBe(false)
    expect(isBackupKey(NAV_DISC_KEY)).toBe(false)
  })
})
