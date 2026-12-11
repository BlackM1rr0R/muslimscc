// Admin paneli ümumi axtarışı — saf hissə (src/utils/adminSearch.js)
import { describe, it, expect } from 'vitest'
import { norm, buildIndex, matches } from '../../src/utils/adminSearch.js'

describe('adminSearch', () => {
  it('norm: kiçik hərf, diakritika atılır, türk İ/ı birləşir, boşluqlar sıxılır', () => {
    expect(norm('  İSTİFADƏÇİ  Çay ')).toBe('istifadəci cay')
    expect(norm('Işıq')).toBe('isiq')
    expect(norm(null)).toBe('')
  })

  it('matches: bütün sözlər olmalıdır, sıra fərq etmir', () => {
    const hay = norm('Əməllər niyyətlərə görədir — Buxari 1')
    expect(matches(hay, 'niyyət')).toBe(true)
    expect(matches(hay, 'buxari niyyət')).toBe(true)
    expect(matches(hay, 'muslim niyyət')).toBe(false)
    expect(matches(hay, '   ')).toBe(false)
  })

  it('buildIndex: hər növ öz bölməsinə, başlıq cari dildə, bütün dillərin mətni axtarılır; id-siz sətir atılır', () => {
    const idx = buildIndex({
      hadiths: [{ id: 'h1', ar: 'إنما الأعمال بالنيات', text: { az: 'Əməllər niyyətlərə görədir', en: 'Actions are by intentions' }, source: 'Buxari 1' }, { text: { az: 'id yoxdur' } }],
      duas: [{ id: 'd1', ar: 'رَبَّنَا', translit: 'Rabbana', text: { en: 'Our Lord' }, source: 'Bəqərə 201' }],
      announcements: [{ id: 'a1', title: { az: 'Ramazan', en: 'Ramadan' }, message: { az: 'Təqvim hazırdır' } }],
      events: [{ id: 'e1', name: { az: 'Qədr gecəsi' }, desc: { az: '' } }],
    }, 'az')
    expect(idx.map((x) => `${x.tab}:${x.id}`)).toEqual(['hadiths:h1', 'duas:d1', 'announcements:a1', 'events:e1'])
    expect(idx[0]).toMatchObject({ type: 'item', title: 'Əməllər niyyətlərə görədir', sub: 'Buxari 1' })
    // az mətni yoxdursa — başqa dilin mətni deyil, transliterasiya/ərəbcə (admin paneli dildə saf qalır)
    expect(idx[1].title).toBe('Rabbana')
    expect(matches(idx[0].hay, 'intentions')).toBe(true)        // ingilis mətni də axtarılır
    expect(matches(idx[2].hay, 'ramadan')).toBe(true)
    expect(matches(idx[3].hay, 'qedr')).toBe(false)              // ə → e çevrilmir (Azərbaycan hərfi)
    expect(matches(idx[3].hay, 'qədr')).toBe(true)
  })
})
