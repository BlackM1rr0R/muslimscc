// «Mənim irəliləyişim» (utils/myProgress) — yalnız istifadəçinin öz qeydlərindən, uydurma yoxdur
import { describe, it, expect } from 'vitest'
import { gatherProgress, anyProgress, PROGRESS_SECTIONS, SECTION_PAGE } from '../../src/utils/myProgress.js'
import { PAGES } from '../../src/seo/routes.js'
import { NAV_ITEMS } from '../../src/data/navigation.js'
import { META } from '../../src/seo/meta.js'

const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } }
const by = (list) => Object.fromEntries(list.map((x) => [x.id, x]))

describe('gatherProgress', () => {
  it('boş yaddaş — heç bir bölmədə qeyd yoxdur, rəqəmlər sıfırdır', () => {
    const l = gatherProgress(mem(), '2026-12-20')
    expect(l.map((x) => x.id)).toEqual(PROGRESS_SECTIONS)
    expect(anyProgress(l)).toBe(false)
    expect(by(l).prayer.streak).toBe(0)
  })
  it('namaz seriyası, qəza, hifz, zikr, xətm — öz qeydlərdən', () => {
    const stats = {}
    for (const d of ['2026-12-18', '2026-12-19', '2026-12-20']) for (const p of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) stats[`${d}_${p}`] = true
    const s = mem({
      muslim_cc_prayer_stats: JSON.stringify(stats),
      muslim_cc_qada_v1: JSON.stringify({ prayers: { fajr: { owed: 10, done: 4 } }, fasts: { owed: 2, done: 1 } }),
      hifz_progress: JSON.stringify({ 1: 2, 114: 2, 112: 1, 999: 2 }),
      dhikr_count_total: '330',
      world_khatm_v1: JSON.stringify({ v: 1, r: { 3: { p: [1, 2, 3] }, 4: { p: [] } } }),
      quran_khatm_plan: JSON.stringify({ days: 30, done: 700 }),
    })
    const x = by(gatherProgress(s, '2026-12-20'))
    expect(x.prayer).toMatchObject({ has: true, streak: 3, best: 3 })
    expect(x.qada).toMatchObject({ has: true, owed: 10, done: 4, fastsOwed: 2, fastsDone: 1 })
    expect(x.hifz).toMatchObject({ memorized: 2, learning: 1 })
    expect(x.dhikr.total).toBe(330)
    expect(x.khatm).toMatchObject({ pages: 3, rounds: 1 })
    expect(x.quran).toMatchObject({ plan: true, planPages: 604, has: true })
  })
  it('zədəli JSON xəta atmır', () => {
    const l = gatherProgress(mem({ hifz_progress: '{', muslim_cc_prayer_stats: 'x', quran_khatm_certs_v1: '5' }), '2026-12-20')
    expect(anyProgress(l)).toBe(false)
  })
})

describe('/my-progress səhifəsi', () => {
  it('marşrut noindex, menyuda və meta-da var; kartların səhifələri mövcuddur', () => {
    const p = PAGES.find((x) => x.key === 'myprogress')
    expect(p).toMatchObject({ path: 'my-progress', noindex: true })
    expect(NAV_ITEMS.some((x) => x.key === 'myprogress')).toBe(true)
    for (const l of ['az', 'en', 'ru', 'ar', 'tr']) expect(META.myprogress[l].t).toBeTruthy()
    for (const k of Object.values(SECTION_PAGE)) expect(PAGES.some((x) => x.key === k), k).toBe(true)
  })
})
