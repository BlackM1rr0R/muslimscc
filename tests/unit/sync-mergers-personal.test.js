// Şəxsi məlumatın 2-ci dəstə birləşdiriciləri (utils/syncMergersPersonal → utils/syncMergers MERGERS)
// və cihaz tərcihləri (PREFERENCE_KEYS): iki cihaz eyni açarı dəyişəndə avtomatik sinxronizasiya
// artıq "ziddiyyət"də dayanmır.
import { describe, it, expect } from 'vitest'
import { runMerger, hasMerger, CONFLICT, PREFERENCE_KEYS } from '../../src/utils/syncMergers.js'
import { mergeData } from '../../src/utils/syncMerge.js'
import { PERSONAL_PREFERENCE_KEYS, delta3 } from '../../src/utils/syncMergersPersonal.js'
import { PROFILE_KEYS } from '../../src/utils/profileCore.js'
import { isBackupKey } from '../../src/utils/userBackup.js'
import { normQada } from '../../src/utils/qada.js'

const S = JSON.stringify
const run = (k, l, r, b) => {
  const out = runMerger(k, l === undefined ? undefined : S(l), r === undefined ? undefined : S(r), b === undefined ? undefined : S(b))
  return out === CONFLICT || out === undefined ? out : JSON.parse(out)
}

describe('sevimlilər — 3 tərəfli çoxluq', () => {
  for (const k of ['hadithlib_starred_v1', 'books:favs', 'glossary:favs', 'learn:favs', 'names99:favs', 'sahaba:favs', 'scholars:favs', 'nawawi40_learned_v1']) {
    it(k, () => {
      expect(hasMerger(k)).toBe(true)
      // A: 3 əlavə etdi, B: 1 sildi və 4 əlavə etdi
      expect(run(k, [1, 2, 3], [2, 4], [1, 2])).toEqual([2, 3, 4])
      // baza yoxdur (yeni cihaz) — birlik
      expect(run(k, ['a'], ['b'])).toEqual(['a', 'b'])
    })
  }
  it('hadeethenc_favs_v1 — id üzrə', () => {
    const a = { id: '10', title: 'A', lang: 'ar' }, b = { id: '11', title: 'B', lang: 'en' }, c = { id: '12', title: 'C', lang: 'ar' }
    expect(run('hadeethenc_favs_v1', [a, b], [a, c], [a])).toEqual([a, b, c])
    expect(run('hadeethenc_favs_v1', [b], [a, b], [a, b])).toEqual([b])      // A sildi
  })
})

describe('hifz və təkrar kartları', () => {
  it('hifz_progress — surə üzrə, iki cihazda böyük səviyyə; silinmə keçir', () => {
    expect(run('hifz_progress', { 1: 2, 2: 1 }, { 1: 1, 2: 2, 3: 1 }, { 1: 1, 2: 1 })).toEqual({ 1: 2, 2: 2, 3: 1 })
    expect(run('hifz_progress', { 2: 1 }, { 1: 1, 2: 1 }, { 1: 1, 2: 1 })).toEqual({ 2: 1 })
  })
  it('hifz_srs — ayə üzrə sonuncu təkrar, jurnal günləri toplanır, hədəf tək dəyər', () => {
    const it0 = (s, a, last, reps) => ({ s, a, ease: 2.5, interval: 1, reps, lapses: 0, due: '2026-12-11', added: '2026-12-01', last })
    const base = { v: 1, items: { '1:1': it0(1, 1, '2026-12-05', 1) }, log: { '2026-12-09': { reviews: 2, new: 1 } }, goal: 5 }
    const A = { v: 1, items: { '1:1': it0(1, 1, '2026-12-10', 2), '1:2': it0(1, 2, '2026-12-10', 1) }, log: { '2026-12-09': { reviews: 2, new: 1 }, '2026-12-10': { reviews: 1, new: 1 } }, goal: 8 }
    const B = { v: 1, items: { '1:1': it0(1, 1, '2026-12-09', 2), '2:1': it0(2, 1, '2026-12-09', 1) }, log: { '2026-12-09': { reviews: 5, new: 2 } }, goal: 5 }
    const m = run('hifz_srs', A, B, base)
    expect(Object.keys(m.items).sort()).toEqual(['1:1', '1:2', '2:1'])
    expect(m.items['1:1'].last).toBe('2026-12-10')
    expect(m.log).toEqual({ '2026-12-09': { reviews: 5, new: 2 }, '2026-12-10': { reviews: 1, new: 1 } })
    expect(m.goal).toBe(8)
  })
  it('hadith_srs_v1 — iki cihazda cavablanan kart: daha tez təkrar olunan', () => {
    const m = run('hadith_srs_v1', { 5: { b: 3, due: '2026-12-20' }, 6: { b: 1, due: '2026-12-11' } }, { 5: { b: 0, due: '2026-12-10' } }, { 5: { b: 2, due: '2026-12-12' } })
    expect(m).toEqual({ 5: { b: 0, due: '2026-12-10' }, 6: { b: 1, due: '2026-12-11' } })
  })
})

describe('öyrənmə', () => {
  it('quran_words_v1 — kartlar daha tez təkrar olunan, gün sonrakı', () => {
    const c = (b, due) => ({ b, due })
    const m = run('quran_words_v1', { s: { a: c(2, '2026-12-20'), x: c(0, '2026-12-11') }, day: '2026-12-10', new: ['x'] }, { s: { a: c(0, '2026-12-12'), y: c(0, '2026-12-13') }, day: '2026-12-12', new: ['y'] }, { s: { a: c(1, '2026-12-10') }, day: '2026-12-09', new: ['a'] })
    expect(m).toEqual({ s: { a: c(0, '2026-12-12'), x: c(0, '2026-12-11'), y: c(0, '2026-12-13') }, day: '2026-12-12', new: ['y'] })
  })
  it('nawawi40_plan_v1 — oxunanlar birləşir; dayandırma və yenidən başlama keçir', () => {
    const d = (n) => `2026-12-0${n}`
    expect(run('nawawi40_plan_v1', { start: d(1), done: { 1: d(1), 2: d(2) } }, { start: d(1), done: { 1: d(1), 3: d(3) } }, { start: d(1), done: { 1: d(1) } })).toEqual({ start: d(1), done: { 1: d(1), 2: d(2), 3: d(3) } })
    expect(run('nawawi40_plan_v1', { start: '', done: { 1: d(1) } }, { start: d(1), done: { 1: d(1), 2: d(2) } }, { start: d(1), done: { 1: d(1) } }).start).toBe('')
    expect(run('nawawi40_plan_v1', { start: d(5), done: {} }, { start: d(1), done: { 1: d(1) } }, { start: d(1), done: { 1: d(1) } })).toEqual({ start: d(5), done: {} })
  })
  it('names99_practice_v1 — bilinənlər birləşir, rekord max', () => {
    expect(run('names99_practice_v1', { known: [1, 2], best: 70 }, { known: [1, 3], best: 90 }, { known: [1], best: 50 })).toEqual({ known: [1, 2, 3], best: 90 })
  })
  it('learn_progress_v1 — oxunanlar birləşir, son dərs: dəyişən tərəf', () => {
    expect(run('learn_progress_v1', { read: ['a', 'b'], last: 'a' }, { read: ['a', 'c'], last: 'c' }, { read: ['a'], last: 'a' })).toEqual({ read: ['a', 'b', 'c'], last: 'c' })
  })
  it('arabic_course_v1 — ən yaxşı nəticə', () => {
    expect(run('arabic_course_v1', { best: { l1: 80, l2: 40 }, last: 'l2' }, { best: { l1: 60, l2: 90, l3: 70 }, last: 'l3' }, { best: { l1: 50 }, last: 'l1' }))
      .toEqual({ best: { l1: 80, l2: 90, l3: 70 }, last: 'l2' })
  })
  it('quiz_scores — rekord max', () => {
    expect(run('quiz_scores', { q: 7, w: 3 }, { q: 9, e: 1 }, {})).toEqual({ q: 9, w: 3, e: 1 })
  })
})

describe('Quran statistikası və izləyicilər', () => {
  it('quran_stats — surə oxunuşları və seanslar toplanır, günlər birləşir', () => {
    const base = { reads: { 1: 2 }, sessions: 2, dates: ['2026-12-08'] }
    const A = { reads: { 1: 3, 18: 1 }, sessions: 4, dates: ['2026-12-08', '2026-12-10'] }
    const B = { reads: { 1: 4 }, sessions: 4, dates: ['2026-12-08', '2026-12-09'] }
    expect(run('quran_stats', A, B, base)).toEqual({ reads: { 1: 5, 18: 1 }, sessions: 6, dates: ['2026-12-08', '2026-12-09', '2026-12-10'] })
    // baza yoxdur — max (iki dəfə sayılmır)
    expect(run('quran_stats', A, B).reads).toEqual({ 1: 4, 18: 1 })
  })
  it('muslim_cc_qada_v1 — borc və qılınanlar DELTA ilə; baza yoxdursa ziddiyyət', () => {
    const q = (fajrOwed, fajrDone, log = {}) => normQada({ prayers: { fajr: { owed: fajrOwed, done: fajrDone } }, log })
    // baza: 100 borc. A 2 qəza qıldı (98/2), B 3 qıldı (97/3) → 95/5
    const m = run('muslim_cc_qada_v1', q(98, 2, { '2026-12-10': { p: 2 } }), q(97, 3, { '2026-12-10': { p: 3 } }), q(100, 0))
    expect(m.prayers.fajr).toEqual({ owed: 95, done: 5 })
    expect(m.log['2026-12-10']).toEqual({ p: 5, f: 0 })
    expect(run('muslim_cc_qada_v1', q(98, 2), q(97, 3))).toBe(CONFLICT)
    expect(delta3(1, 0, 5)).toBe(0)
  })
  it('oruclar və azkar', () => {
    expect(run('muslim_cc_sunnah_fasts_v1', { days: ['2026-12-01', '2026-12-04'] }, { days: ['2026-12-03'] }, { days: ['2026-12-01'] }))
      .toEqual({ days: ['2026-12-03', '2026-12-04'] })   // B 1-ni sildi; hər iki tərəfin əlavəsi qalır, sıralı
    expect(run('muslim_cc_ramadan_fasts_v1', { 1448: { 1: 1, 2: 1 } }, { 1448: { 1: 1, 3: 2 }, 1447: { 30: 1 } }, { 1448: { 1: 1 } }))
      .toEqual({ 1448: { 1: 1, 2: 1, 3: 2 }, 1447: { 30: 1 } })
    expect(run('adhkar_done_v1', { morning: '2026-12-10', evening: '2026-12-08' }, { morning: '2026-12-09', evening: '2026-12-09' }))
      .toEqual({ morning: '2026-12-10', evening: '2026-12-09' })
  })
  it('oxunmayan JSON — ziddiyyət (köhnə davranış)', () => {
    expect(runMerger('quran_stats', '{', '{}', undefined)).toBe(CONFLICT)
  })
})

describe('cihaz tərcihləri və siyahılar', () => {
  it('oxu ayarları və vaxt damğasız oxu yerləri ziddiyyət yaratmır', () => {
    for (const k of PERSONAL_PREFERENCE_KEYS) {
      expect(PREFERENCE_KEYS.has(k)).toBe(true)
      expect(isBackupKey(k)).toBe(true)      // həqiqətən sinxronlanır
      expect(hasMerger(k)).toBe(false)
    }
    const local = { quran_translation: 'az.musayev', mushaf_last_page: '200' }
    const remote = { quran_translation: 'en.sahih', mushaf_last_page: '310' }
    const base = { quran_translation: 'ru.kuliev', mushaf_last_page: '100' }
    expect(mergeData(local, remote, base)).toMatchObject({ data: local, conflicts: [] })
    expect(mergeData(local, remote, base, { prefs: 'remote' }).data).toEqual(remote)
  })
  it('qəza borcu profilə aiddir', () => {
    expect(PROFILE_KEYS).toContain('muslim_cc_qada_v1')
  })
  it('profilin ad sahəsindəki açar da birləşir', () => {
    expect(JSON.parse(runMerger('mcc_profile:pabc123:hifz_progress', S({ 1: 2 }), S({ 2: 1 }), S({})))).toEqual({ 1: 2, 2: 1 })
  })
})

describe('profil ad sahəsindəki tərcih açarları', () => {
  // mushaf_last_page həm PROFILE_KEYS-də, həm tərcihdir: profillər açıq olanda "mcc_profile:<id>:mushaf_last_page"
  // kimi sinxronlanır — əvvəl PREFERENCE_KEYS ad sahəli açarı tanımırdı → ziddiyyət
  const reg = JSON.stringify({ v: 1, list: [{ id: 'pabc123', name: 'Ana' }] })
  const k = 'mcc_profile:pabc123:mushaf_last_page'
  it('ziddiyyət yox: avtomatik yolda bu cihazınkı, yeni cihazda hesabdakı', () => {
    expect(PROFILE_KEYS).toContain('mushaf_last_page')
    const local = { mcc_profiles: reg, [k]: '200' }, remote = { mcc_profiles: reg, [k]: '310' }, base = { mcc_profiles: reg, [k]: '100' }
    expect(mergeData(local, remote, base)).toMatchObject({ conflicts: [], data: local })
    expect(mergeData(local, remote, base, { prefs: 'remote' }).data[k]).toBe('310')
  })
  it('başqa ad sahəsi (profil olmayan prefiks) tərcih sayılmır', () => {
    const local = { mcc_profiles: reg, 'x:mushaf_last_page': '1' }, remote = { mcc_profiles: reg, 'x:mushaf_last_page': '2' }
    expect(mergeData(local, remote, {}).conflicts).toEqual(['x:mushaf_last_page'])
  })
})

it('namaz vaxtlarının keşi (cached_prayer_times) köhnə blokda olsa da ziddiyyət yaratmır və yazılmır', () => {
  const r = mergeData({ cached_prayer_times: '{"Fajr":"05:10"}' }, { cached_prayer_times: '{"Fajr":"06:40"}' }, {})
  expect(r.conflicts).toEqual([])
  expect(r.data).toEqual({})
  expect(isBackupKey('cached_prayer_times')).toBe(false)
})
