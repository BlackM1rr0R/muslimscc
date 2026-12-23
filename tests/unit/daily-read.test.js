// Ana səhifənin «Günün oxusu» bloku (components/home/DailyRead.jsx): günün seçimi və mənbələr.
//   • seçim təqvim gününə bağlıdır — o gün hamı (hər dildə) eyni ayəni / hədisi / duanı / zikri görür
//   • hər mətn mövcud yoxlanılmış məlumatdandır (yeni dini mətn yoxdur): ayə/dua — dailyPools,
//     hədis — Nəvəvinin 40 hədisi (vite.config.js → "virtual:nawawi-home/<dil>" ilə eyni sahələr), zikr — DHIKRS
//   • admin «Günün məzmunu» (ayə, zikr) repo məlumatının yerini tutur
//   • zikr sayğacı zikr səhifəsinin 'dhikr_session' yaddaşını DhikrPage qaydası ilə yeniləyir
import { describe, it, expect } from 'vitest'
import { QUOTES } from '../../src/data/quotes.js'
import { DUAS_DATA } from '../../src/data/duas.js'
import { NAWAWI_40 } from '../../src/data/nawawi40.js'
import { DHIKRS } from '../../src/data/dhikr.js'
import { buildDailyPools, localizeDailyPools, POOL_LANGS } from '../../src/utils/dailyPools.js'
import { buildDailyRead, buildDailyItems, dayNumber, dailyIndex, nawawiOfDay, smallOfDay, DAILY_KINDS } from '../../src/utils/dailyItems.js'
import { sessionCount, nextSession, readSession, writeSession, SESSION_KEY } from '../../src/utils/dhikrSession.js'

const FULL = buildDailyPools(QUOTES, DUAS_DATA)
// vite.config.js → nawawiHomePlugin ilə eyni forma (kartın sahələri, bir dil)
// Tərcümə/başlıq HadeethEnc-dəndir: dildə yoxdursa ingiliscəyə düşülmür (başlıq — ərəbcə)
const nawawiHome = (lang) => NAWAWI_40.map((h) => {
  const own = (o) => (o ? o[lang] : undefined)
  return { n: h.n, he: h.he, ar: h.ar, title: own(h.title) || h.title?.ar, text: lang === 'ar' ? undefined : own(h.text), src: h.src?.[lang] ?? h.src?.en }
})
const DAY = dayNumber(new Date(2026, 11, 11))
// Günün Nəvəvi hədisi bu dildə: day % 42; tərcüməsi yoxdursa (ərəbcədən başqa) — ondan sonrakı ilk tərcüməli hədis
const nawawiFor = (lang, d) => {
  const i = dailyIndex(NAWAWI_40.length, d)
  for (let k = 0; k < NAWAWI_40.length; k++) {
    const h = NAWAWI_40[(i + k) % NAWAWI_40.length]
    if (lang === 'ar' || h.text?.[lang]) return h
  }
  return null
}

describe('günün indeksi', () => {
  it('dayNumber — yerli təqvim günü; günün içində dəyişmir', () => {
    expect(dayNumber(new Date(2026, 11, 11, 0, 1))).toBe(dayNumber(new Date(2026, 11, 11, 23, 59)))
    expect(dayNumber(new Date(2026, 11, 12, 0, 0)) - dayNumber(new Date(2026, 11, 11, 23, 59))).toBe(1)
  })
  it('dailyIndex — dairəvi, mənfi gündə də siyahının içində; boş siyahı → -1', () => {
    expect(dailyIndex(10, 23)).toBe(3)
    expect(dailyIndex(10, 23, 3)).toBe(6)
    expect(dailyIndex(10, -1)).toBe(9)
    expect(dailyIndex(0, 5)).toBe(-1)
    expect(nawawiOfDay([], 5)).toBeNull()
    expect(nawawiOfDay(null, 5)).toBeNull()
  })
})

describe('buildDailyRead — mənbələr', () => {
  it('hər dildə 4 element, hamısında ərəbcə mətn və mənbə; mətn məlumat faylından olduğu kimi', () => {
    for (const lang of POOL_LANGS) {
      const pools = localizeDailyPools(FULL, lang)
      const nw = nawawiHome(lang)
      for (let d = DAY; d < DAY + 60; d++) {
        const r = buildDailyRead(lang, d, null, pools, nw)
        for (const k of ['ayah', 'hadith', 'dua', 'dhikr']) {
          expect(r[k], `${lang} ${d} ${k}`).toBeTruthy()
          expect(r[k].ar, `${lang} ${d} ${k}.ar`).toBeTruthy()
          expect(r[k].source, `${lang} ${d} ${k}.source`).toBeTruthy()
        }
        // ayə və dua — günün zolağı ilə eyni element (eyni hovuz, eyni sürüşmə)
        expect(r.ayah.ar).toBe(FULL.AYAH_POOL[dailyIndex(FULL.AYAH_POOL.length, d)].ar)
        expect(r.dua.ar).toBe(FULL.DUA_POOL[dailyIndex(FULL.DUA_POOL.length, d, 2)].ar)
        // hədis — Nəvəvi (HomeToday-dakı qayda: day % 42), mənbəsi və nömrəsi ilə; 2026-12-24: tərcüməsiz hədis
        // göstərilmir — ərəbcədən başqa dildə mətn həmişə var (tərcüməsiz gün → növbəti tərcüməli hədis)
        const h = nawawiFor(lang, d)
        expect(r.hadith.n).toBe(h.n)
        expect(r.hadith.ar).toBe(h.ar)
        expect(r.hadith.source).toBe(h.src[lang] ?? h.src.en)
        expect(r.hadith.text).toBe(lang === 'ar' ? '' : h.text[lang])
        if (lang !== 'ar') expect(r.hadith.text, `${lang} ${d} hadith.text`).toBeTruthy()
        expect(r.hadith.he).toBe(h.he)
        // zikr — DHIKRS, indeks və hədəf ilə (sayğac üçün)
        const zi = dailyIndex(DHIKRS.length, d, 3)
        expect(r.dhikr.idx).toBe(zi)
        expect(r.dhikr.ar).toBe(DHIKRS[zi].arabic)
        expect(r.dhikr.source).toBe(DHIKRS[zi].source)
        expect(r.dhikr.target).toBe(DHIKRS[zi].target)
        if (lang === 'ar') {
          expect(r.ayah.text).toBe('')
          expect(r.dua.text).toBe('')
          expect(r.dhikr.name).toBe('')
        }
      }
    }
  })

  it('o gün hər dildə eyni element (yalnız tərcümə dəyişir; hədis — o dildə tərcüməsi yoxdursa növbəti)', () => {
    const ar = (lang, d) => {
      const r = buildDailyRead(lang, d, null, localizeDailyPools(FULL, lang), nawawiHome(lang))
      return ['ayah', 'dua', 'dhikr'].map((k) => r[k].ar)
    }
    for (let d = DAY; d < DAY + 42; d++) {
      for (const lang of POOL_LANGS) {
        expect(ar(lang, d)).toEqual(ar('az', d))
        const r = buildDailyRead(lang, d, null, localizeDailyPools(FULL, lang), nawawiHome(lang))
        const want = NAWAWI_40[dailyIndex(NAWAWI_40.length, d)]
        // tərcüməsi olan gün — hamıda eyni hədis
        if (lang === 'ar' || want.text?.[lang]) expect(r.hadith.n, `${lang} ${d}`).toBe(want.n)
        else expect(r.hadith.n, `${lang} ${d}`).not.toBe(want.n)
      }
    }
  })

  it('tərcüməsiz hədis seçilmir; heç biri yoxdursa (əlavə dil: nawawi = []) hədis null', () => {
    const nw = nawawiHome('az')
    const missing = nw.filter((h) => !h.text).map((h) => h.n)
    expect(missing.length).toBeGreaterThan(0)
    for (let d = DAY; d < DAY + 84; d++) {
      const r = buildDailyRead('az', d, null, localizeDailyPools(FULL, 'az'), nw)
      expect(missing).not.toContain(r.hadith.n)
    }
    expect(buildDailyRead('en', DAY, null, localizeDailyPools(FULL, 'en'), []).hadith).toBeNull()
    expect(buildDailyRead('en', DAY, null, localizeDailyPools(FULL, 'en'), nw.map((h) => ({ ...h, text: '' }))).hadith).toBeNull()
    // ərəbcədə tərcümə şərt deyil
    expect(buildDailyRead('ar', DAY, null, localizeDailyPools(FULL, 'ar'), nawawiHome('ar')).hadith).toBeTruthy()
    // nawawiOfDay: ok — irəli addımlayır, dairəvi
    const list = [{ n: 1 }, { n: 2, ok: 1 }, { n: 3 }]
    expect(nawawiOfDay(list, 0, (h) => h.ok).n).toBe(2)
    expect(nawawiOfDay(list, 2, (h) => h.ok).n).toBe(2)
    expect(nawawiOfDay(list, 2, () => false)).toBeNull()
    expect(nawawiOfDay(list, 2).n).toBe(3)
  })

  it('«kiçik addım»: hədis kartı gizlidirsə yalnız görünən kartlardan', () => {
    const three = DAILY_KINDS.filter((k) => k !== 'hadith')
    for (let d = DAY; d < DAY + 12; d++) {
      expect(DAILY_KINDS).toContain(smallOfDay(d))
      expect(smallOfDay(d)).toBe(smallOfDay(d, DAILY_KINDS))
      expect(three).toContain(smallOfDay(d, three))
    }
  })

  it('növbəti gün — başqa dördlük', () => {
    const pools = localizeDailyPools(FULL, 'az')
    const a = buildDailyRead('az', DAY, null, pools, nawawiHome('az'))
    const b = buildDailyRead('az', DAY + 1, null, pools, nawawiHome('az'))
    expect(b.hadith.n).not.toBe(a.hadith.n)
    expect(b.dhikr.idx).not.toBe(a.dhikr.idx)
  })

  it('Nəvəvi hələ yüklənməyib → hədis null (kart yer tutucu göstərir), qalanlar hazırdır', () => {
    const r = buildDailyRead('en', DAY, null, localizeDailyPools(FULL, 'en'), null)
    expect(r.hadith).toBeNull()
    expect(r.ayah && r.dua && r.dhikr).toBeTruthy()
  })

  it('admin «Günün məzmunu»: ayə və zikr onunla əvəz olunur; zikrdə sayğac indeksi yoxdur', () => {
    const admin = {
      ayah: { ar: 'نص', text: { az: 'Mətn', en: 'Text' }, source: 'Bəqərə 2:255' },
      dhikr: { ar: 'ذكر', translit: 'Zikr', text: { az: 'Fəzilət', en: 'Virtue' } },
    }
    const r = buildDailyRead('en', DAY, admin, localizeDailyPools(FULL, 'en'), nawawiHome('en'))
    expect(r.ayah).toMatchObject({ ar: 'نص', text: 'Text', source: 'Bəqərə 2:255' })
    expect(r.dhikr).toMatchObject({ ar: 'ذكر', name: 'Zikr', text: 'Virtue' })
    expect(r.dhikr.idx).toBeUndefined()
    // admin boşdursa — repo məlumatı
    const r2 = buildDailyRead('en', DAY, { ayah: { ar: '', text: {} } }, localizeDailyPools(FULL, 'en'), nawawiHome('en'))
    expect(r2.ayah.ar).toBe(FULL.AYAH_POOL[dailyIndex(FULL.AYAH_POOL.length, DAY)].ar)
  })

  it('köhnə idxal yolu (DailyReminderBar) eyni funksiyanı verir — zolaq/hekayələr eyni qalır', async () => {
    const items = buildDailyItems('az', DAY, null, localizeDailyPools(FULL, 'az'))
    expect(items.map((i) => i.type)).toEqual(['ayah', 'hadith', 'dua', 'dhikr'])
  })
})

describe('zikr sayğacı — dhikr_session (DhikrPage ilə eyni qayda)', () => {
  const entry = { id: 1, name: 'SubhanAllah', time: '10:00' }
  it('sessionCount: yalnız eyni zikr seçilibsə; hədəfdən böyük olmur', () => {
    expect(sessionCount(null, 2, 33)).toBe(0)
    expect(sessionCount({ selIdx: 1, count: 10 }, 2, 33)).toBe(0)
    expect(sessionCount({ selIdx: 2, count: 10 }, 2, 33)).toBe(10)
    expect(sessionCount({ selIdx: 2, count: 99 }, 2, 33)).toBe(33)
    expect(sessionCount({ selIdx: '2', count: 'x' }, 2, 33)).toBe(0)
  })
  it('nextSession: +1; başqa zikrdən keçəndə 0-dan; hədəfdə jurnala bir dövrə; sonra 1-dən', () => {
    const log = [{ id: 0, idx: 5, name: 'x', count: 100, time: '' }]
    expect(nextSession({ selIdx: 5, count: 40, log }, 2, 33, entry)).toEqual({ count: 1, selIdx: 2, log })
    const s32 = { selIdx: 2, count: 32, log }
    const s33 = nextSession(s32, 2, 33, entry)
    expect(s33.count).toBe(33)
    expect(s33.log[0]).toEqual({ ...entry, idx: 2, count: 33 })
    expect(s33.log).toHaveLength(2)
    const s1 = nextSession(s33, 2, 33, entry)
    expect(s1.count).toBe(1)
    expect(s1.log).toHaveLength(2)
    // jurnal 10 sətirdən uzun olmur
    const full = { selIdx: 2, count: 32, log: Array.from({ length: 10 }, (_, i) => ({ id: i })) }
    expect(nextSession(full, 2, 33, entry).log).toHaveLength(10)
  })
  it('readSession / writeSession: pozuq dəyər → null; yaddaş bağlı → çökmür', () => {
    const mem = new Map()
    const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) }
    expect(readSession(st)).toBeNull()
    mem.set(SESSION_KEY, '{bad')
    expect(readSession(st)).toBeNull()
    mem.set(SESSION_KEY, '[1]')
    expect(readSession(st)).toBeNull()
    writeSession({ count: 3, selIdx: 1, log: [] }, st)
    expect(readSession(st)).toEqual({ count: 3, selIdx: 1, log: [] })
    const broken = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') } }
    expect(readSession(broken)).toBeNull()
    expect(() => writeSession({ count: 1 }, broken)).not.toThrow()
  })
})
