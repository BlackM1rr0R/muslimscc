// Bölmə üzrə irəliləyişi sıfırlamaq (utils/progressReset)
import { describe, it, expect } from 'vitest'
import { RESET_GROUPS, RESET_IDS, groupCount, groupCounts, resetGroup } from '../../src/utils/progressReset.js'
import { PROFILE_KEYS } from '../../src/utils/profileCore.js'

const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } } }

describe('progressReset', () => {
  it('qruplar təkrarlanmır və yalnız profil/sinxron açarlarıdır; qeydlər (notes, dua gündəliyi) daxil deyil', () => {
    const all = RESET_IDS.flatMap((id) => RESET_GROUPS[id])
    expect(new Set(all).size).toBe(all.length)
    for (const k of all) expect(PROFILE_KEYS, k).toContain(k)
    for (const k of ['quran_notes_v1', 'quran_saved_ayahs', 'dua_journal', 'home_layout_v1', 'world_khatm_v1']) expect(all).not.toContain(k)
  })
  it('yalnız seçilmiş qrup silinir, qalanına toxunulmur', () => {
    const s = mem({ hifz_progress: '{"1":2}', hifz_srs: '{}', dhikr_count_total: '5', quran_notes_v1: '{"a":1}' })
    expect(groupCount('hifz', s)).toBe(2)
    expect(resetGroup('hifz', s)).toBe(2)
    expect(s.getItem('hifz_progress')).toBeNull()
    expect(s.getItem('dhikr_count_total')).toBe('5')
    expect(s.getItem('quran_notes_v1')).toBe('{"a":1}')
    expect(groupCounts(s).hifz).toBe(0)
    expect(groupCounts(s).dhikr).toBe(1)
  })
  it('tanınmayan qrup və boş qrup — 0', () => {
    const s = mem()
    expect(resetGroup('nope', s)).toBe(0)
    expect(resetGroup('quran', s)).toBe(0)
  })
})
