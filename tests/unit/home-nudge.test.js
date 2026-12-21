// Ana səhifənin sakit kartları (utils/homeNudge), mövzu topluları (utils/homeCollections) və
// «bu günün kiçik addımı» (utils/dailyItems → smallOfDay)
import { describe, it, expect } from 'vitest'
import { setupEligible, setupOwnsFirstVisit, hasUserData, isBot, SETUP_STEPS } from '../../src/utils/firstSetup.js'
import {
  GOALS, GOAL_SECTIONS, GOAL_STEPS, NUDGE_KEY, sanitizeNudge, readNudge, writeNudge, applyGoal, pathEligible,
  weekStart, lastWeekStats, recapEligible, recapSuggestion, pickNudge,
} from '../../src/utils/homeNudge.js'
import { defaultLayout, setHidden, HOME_SECTIONS, moveTo } from '../../src/utils/homeLayout.js'
import { COLLECTIONS, seasonalOrder } from '../../src/utils/homeCollections.js'
import { smallOfDay, DAILY_KINDS } from '../../src/utils/dailyItems.js'
import { PAGES as ROUTES } from '../../src/seo/routes.js'

function mem(init = {}) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }
}

// 2026-12-17 — çərşənbə; həftənin bazar ertəsi 2026-12-14, keçən həftə 12-07…12-13
const NOW = new Date(2026, 11, 17, 10)

describe('homeNudge — yol seçimi', () => {
  it('sanitize: tanınmayan dəyərlər atılır', () => {
    expect(sanitizeNudge('{"g":"bogus","pAt":-1,"pd":"yes","w":"x","s":9}')).toEqual({ g: null, pAt: 0, pd: false, s: 0, w: '' })
    expect(sanitizeNudge({ g: 'quran', pAt: 5, pd: true, s: 2, w: '2026-12-14' })).toEqual({ g: 'quran', pAt: 5, pd: true, s: 2, w: '2026-12-14' })
    expect(sanitizeNudge('not json')).toEqual({ g: null, pAt: 0, pd: false, s: 0, w: '' })
  })
  it('yaz / oxu (yamaq birləşir)', () => {
    const s = mem()
    writeNudge({ pAt: 10 }, s)
    writeNudge({ g: 'pray', pd: true }, s)
    expect(readNudge(s)).toEqual({ g: 'pray', pAt: 10, pd: true, s: 0, w: '' })
    expect(JSON.parse(s.getItem(NUDGE_KEY)).g).toBe('pray')
  })
  it('hər məqsədin bölmələri və addımları var; bölmələr HOME_SECTIONS-dadır', () => {
    for (const g of GOALS) {
      expect(GOAL_SECTIONS[g].every((id) => HOME_SECTIONS.includes(id))).toBe(true)
      expect(GOAL_STEPS[g].length).toBeGreaterThanOrEqual(1)
      for (const st of GOAL_STEPS[g]) if (st.kind === 'link') expect(ROUTES.some((r) => r.key === st.page), st.page).toBe(true)
    }
  })
  it('applyGoal: məqsədin bölmələri yuxarı (Tövhid birincidirsə qalır), gizlədilənlər açılır, qalan sıra qorunur', () => {
    const base = setHidden(defaultLayout(), 's', 'myday', true)
    const l = applyGoal(base, 'pray')
    expect(l.s.o.slice(0, 4)).toEqual(['tawheed', 'myday', 'now', 'today'])
    expect(l.s.h).not.toContain('myday')
    expect(l.s.o).toHaveLength(HOME_SECTIONS.length)
    const rest = l.s.o.slice(4)
    expect(rest).toEqual(HOME_SECTIONS.filter((id) => !['tawheed', 'myday', 'now', 'today'].includes(id)))
    // Tövhid birinci deyilsə — məqsəd ən yuxarıda
    const moved = moveTo(defaultLayout(), 's', 'tawheed', 5)
    expect(applyGoal(moved, 'learn').s.o.slice(0, 3)).toEqual(['start', 'collections', 'quick'])
    // tanınmayan məqsəd — dəyişiklik yoxdur
    expect(applyGoal(defaultLayout(), 'x')).toEqual(defaultLayout())
  })
  it('pathEligible: ilk dəfə (qayıdan ziyarətçi deyilsə), 24 saat ərzində; seçim / bağlama — bir daha yox', () => {
    const t = NOW.getTime()
    expect(pathEligible({}, { now: t })).toBe(true)
    expect(pathEligible({}, { now: t, returning: true })).toBe(false)
    expect(pathEligible({ pAt: t - 3600e3 }, { now: t })).toBe(true)
    expect(pathEligible({ pAt: t - 25 * 3600e3 }, { now: t })).toBe(false)
    expect(pathEligible({ pAt: t, pd: true }, { now: t })).toBe(false)
    expect(pathEligible({ g: 'quran' }, { now: t })).toBe(false)
    // başlayıbsa — ikinci vərəq / gəliş də (24 saat ərzində) davam etdirir
    expect(pathEligible({ pAt: t - 1000 }, { now: t, returning: true })).toBe(true)
  })
})

describe('firstSetup — kimə göstərilir', () => {
  const t = NOW.getTime()
  const env = { now: t, visits: 1, bot: false }
  it('yalnız birinci gəliş və boş cihaz', () => {
    expect(setupEligible(mem(), env)).toBe(true)
    expect(setupEligible(mem(), { ...env, visits: 2 })).toBe(false)
    expect(setupEligible(mem(), { ...env, bot: true })).toBe(false)
    expect(setupEligible(mem({ muslim_cc_prayer_stats: { a: true } }), env)).toBe(false)
    expect(setupEligible(mem({ mcc_logged_in: '1' }), env)).toBe(false)
    // səhifələrin özünün yazdığı açarlar istifadə izi sayılmır
    expect(setupEligible(mem({ nav_recent_v1: { l: [{ k: 'quran', t: 1 }] }, muslim_cc_lang: 'en' }), env)).toBe(true)
    expect(hasUserData(mem({ quran_bookmark: '{}' }))).toBe(false)
  })
  it('başlayan qurulum davam edir (seçim yaddaş yaratsa da); bağlananda — bir daha yox', () => {
    expect(setupEligible(mem({ [NUDGE_KEY]: { pAt: t - 5000, s: 1 }, quran_bookmark: { s: 2 } }), { ...env, visits: 2 })).toBe(true)
    expect(setupEligible(mem({ [NUDGE_KEY]: { pAt: t - 5000, pd: true } }), env)).toBe(false)
  })
  it('tur ilə birlikdə yalnız biri: tur təklif olunubsa qurulum yox; qurulum göstərilibsə tur yox', () => {
    expect(setupEligible(mem({ qm_tour_v1: { offered: true } }), env)).toBe(false)
    const old = globalThis.localStorage
    globalThis.localStorage = mem({ [NUDGE_KEY]: { pAt: t, pd: true } })
    try { expect(setupOwnsFirstVisit('quran')).toBe(true) } finally { globalThis.localStorage = old }
  })
  it('yaddaş yazılmırsa göstərilmir (hər açılışda qayıtmasın)', () => {
    expect(setupEligible({ getItem: () => null, setItem: () => { throw new Error('quota') }, removeItem: () => {} }, env)).toBe(false)
  })
  it('isBot', () => {
    expect(isBot({ userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).toBe(true)
    expect(isBot({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36' })).toBe(false)
    expect(SETUP_STEPS).toBe(3)
  })
})

describe('homeNudge — həftənin xülasəsi', () => {
  it('weekStart — yerli bazar ertəsi', () => {
    expect(weekStart(NOW)).toBe('2026-12-14')
    expect(weekStart(new Date(2026, 11, 14, 0, 5))).toBe('2026-12-14')
    expect(weekStart(new Date(2026, 11, 13, 23, 59))).toBe('2026-12-07')
  })
  it('keçən həftənin rəqəmləri (bu həftə sayılmır); qeyd yoxdursa null', () => {
    const s = mem({
      muslim_cc_prayer_stats: { '2026-12-08_Fajr': true, '2026-12-13_Isha': true, '2026-12-15_Fajr': true },
      dhikr_daily_v1: { '2026-12-10': 33, '2026-12-16': 100 },
    })
    const r = lastWeekStats(s, NOW)
    expect(r).toMatchObject({ prayers: 2, dhikr: 33, fasts: 0, wirdPct: null, from: '2026-12-07', to: '2026-12-13' })
    expect(lastWeekStats(mem({ dhikr_daily_v1: { '2026-12-16': 5 } }), NOW)).toBeNull()
  })
  it('recapEligible: bu həftə görülməyibsə', () => {
    expect(recapEligible({}, NOW)).toBe(true)
    expect(recapEligible({ w: '2026-12-07' }, NOW)).toBe(true)
    expect(recapEligible({ w: '2026-12-14' }, NOW)).toBe(false)
    expect(recapEligible({ w: '9999-12-31' }, NOW)).toBe(false)
  })
  it('təklif: ilk boş sahə, sonra e-poçt, sonra statistika (danlaq yoxdur)', () => {
    expect(recapSuggestion({ prayers: 3, dhikr: 0, wirdPct: null }).id).toBe('wird')
    expect(recapSuggestion({ prayers: 0, dhikr: 5, wirdPct: 50 }).id).toBe('tracker')
    expect(recapSuggestion({ prayers: 4, dhikr: 0, wirdPct: 50 }).id).toBe('dhikr')
    expect(recapSuggestion({ prayers: 4, dhikr: 9, wirdPct: 50 })).toEqual({ id: 'weekly', page: 'account', hash: '#weekly' })
    expect(recapSuggestion({ prayers: 4, dhikr: 9, wirdPct: 50 }, { weeklyOn: true }).id).toBe('analytics')
  })
  it('pickNudge: eyni anda yalnız biri — yol kartı önəmlidir', () => {
    const data = { muslim_cc_prayer_stats: { '2026-12-08_Fajr': true } }
    const first = { visits: 1, bot: false }
    expect(pickNudge(mem(), NOW, first).kind).toBe('path')
    // cihazda qeyd var — köhnə istifadəçi: qurulum yox, həftə kartı
    expect(pickNudge(mem(data), NOW, first).kind).toBe('recap')
    const after = mem({ ...data, [NUDGE_KEY]: { pd: true } })
    const r = pickNudge(after, NOW)
    expect(r.kind).toBe('recap')
    expect(r.stats.prayers).toBe(1)
    expect(r.weeklyOn).toBe(false)
    expect(pickNudge(mem({ ...data, [NUDGE_KEY]: { pd: true, w: '2026-12-14' } }), NOW).kind).toBeNull()
    expect(pickNudge(mem({ [NUDGE_KEY]: { pd: true } }), NOW).kind).toBeNull()
    // fərdi sırası olan köhnə istifadəçi — yol kartı yox, həftə kartı var
    expect(pickNudge(mem({ ...data, home_layout_v1: '{"v":1}' }), NOW).kind).toBe('recap')
  })
})

describe('homeCollections', () => {
  it('hər toplu 3–5 keçid; bütün açarlar mövcud marşrutdur', () => {
    const keys = new Set(ROUTES.map((r) => r.key))
    for (const c of COLLECTIONS) {
      expect(c.items.length, c.id).toBeGreaterThanOrEqual(3)
      if (c.id !== 'setup') expect(c.items.length, c.id).toBeLessThanOrEqual(5)
      for (const it of c.items) {
        if (typeof it === 'object' && it.act) continue
        const page = typeof it === 'string' ? it : it.page
        expect(keys.has(page), `${c.id}: ${page}`).toBe(true)
      }
    }
    expect(new Set(COLLECTIONS.map((c) => c.id)).size).toBe(COLLECTIONS.length)
  })
  it('mövsüm: Şəban/Ramazan — Ramazan, Zülqədə/Zülhiccə — Həcc birinci', () => {
    expect(seasonalOrder(COLLECTIONS, 9)[0].id).toBe('ramadan')
    expect(seasonalOrder(COLLECTIONS, 12)[0].id).toBe('hajj')
    expect(seasonalOrder(COLLECTIONS, 3)).toBe(COLLECTIONS)
    expect(seasonalOrder(COLLECTIONS, 11)).toHaveLength(COLLECTIONS.length)
  })
})

describe('smallOfDay', () => {
  it('günə görə növbə ilə dörd kartdan biri (dövri, mənfi gündə də)', () => {
    const seq = [0, 1, 2, 3, 4].map(smallOfDay)
    expect(seq.slice(0, 4).sort()).toEqual([...DAILY_KINDS].sort())
    expect(seq[4]).toBe(seq[0])
    expect(DAILY_KINDS).toContain(smallOfDay(-3))
  })
})
