// Ramazana hazırlıq, 50-ci dövrə: son 10 gecənin məğriblə başlaması, sübhə geri sayım, iftar ekranı,
// fitrənin dəyəri, təbrik kartının pəncərəsi, bayram kartının sünnələri (dərsdən hərfiyyən).
import { describe, it, expect, beforeAll } from 'vitest'
import { lastTenStatus, secsToFajr, isoOfKey } from '../../src/utils/ramadanPrep.js'
import { ramadanRange } from '../../src/utils/ramadanRange.js'
import { iftarScreenState, IFTAR_SECS } from '../../src/utils/iftarScreen.js'
import { fitrTotals } from '../../src/utils/zakatFitr.js'
import { SAA_KG } from '../../src/data/shariaUnits.js'
import { eidOf, eidCardOf, EID_CARD_FROM } from '../../src/utils/eid.js'
import { hijriToGregorian } from '../../src/utils/hijri.js'
import { EID_T, EID_T2, EID_LESSON } from '../../src/components/eid/eidText.js'
import { RAMADAN_GUIDE } from '../../src/data/ramadanGuide.js'
import eidLesson from '../../src/data/lessons/eid-prayer.js'

const LANGS = ['az', 'en', 'ru', 'ar', 'tr']
const hm = (s) => { const [h, m, x = 0] = s.split(':').map(Number); return h * 3600 + m * 60 + x }
const clock = (now) => ({ secs: hm(now), fajr: hm('05:30'), maghrib: hm('18:15') })
const st = (day, now) => lastTenStatus(day, Number(now.slice(0, 2)), clock(now))

describe('son 10 gecə — gecə məğriblə başlayır, sübhlə bitir', () => {
  // Ramazan 1448: 2027-02-08 … 03-08 (29 gün); 20-ci gün — 02-27
  it('20-ci günün məğribindən bir saniyə əvvəl və məğribdə', () => {
    expect(st('2027-02-27', '18:14:59')).toMatchObject({ phase: 'active', night: 21, running: false })
    expect(st('2027-02-27', '18:15')).toMatchObject({ phase: 'active', night: 21, running: true })
  })
  it('gecə yarısı dəyişmir, sübhdə bitir (köhnə 04:00 həddi yox)', () => {
    expect(st('2027-02-28', '00:00')).toMatchObject({ night: 21, running: true })
    expect(st('2027-02-28', '05:29:59')).toMatchObject({ night: 21, running: true })
    expect(st('2027-02-28', '05:30')).toMatchObject({ night: 22, running: false })
    expect(st('2027-02-28', '18:15')).toMatchObject({ night: 22, running: true })
  })
  it('19-cu gün — hələ əvvəl; 20-ci günün sübhünə qədər 20-ci gecədir', () => {
    expect(st('2027-02-26', '23:00')).toMatchObject({ phase: 'before', daysLeft: 1 })
    expect(st('2027-02-27', '05:00')).toMatchObject({ phase: 'before' })
  })
  it('29 günlük ay: 29-un axşamı 30-cu gecə mümkündür; bayram səhəri — bitib', () => {
    expect(ramadanRange(1448).days).toBe(29)
    expect(st('2027-03-08', '04:00')).toMatchObject({ night: 29, running: true })
    expect(st('2027-03-08', '18:15')).toMatchObject({ phase: 'active', night: 30, running: true })
    expect(st('2027-03-09', '05:00')).toMatchObject({ phase: 'after', year: 1448 })
    expect(st('2027-03-09', '12:00')).toMatchObject({ phase: 'before', year: 1449 })
  })
  it('30 günlük ay: 30-cu gecə davam edir, 30-cu günün sübhündən sonra bitir', () => {
    const r = ramadanRange(1447)
    expect(r.days).toBe(30)
    expect(st(r.e, '04:00')).toMatchObject({ phase: 'active', night: 30, running: true })
    expect(st(r.e, '05:30')).toMatchObject({ phase: 'after', year: 1447 })
    expect(st(r.e, '19:00')).toMatchObject({ phase: 'after', year: 1447 })
  })
  it('vaxtlar bilinmirsə — əvvəlki kobud hədd, running null', () => {
    expect(lastTenStatus('2027-02-28', 2)).toMatchObject({ night: 21, running: null })
    expect(lastTenStatus('2027-02-28', 2, { secs: 7200, fajr: null, maghrib: null })).toMatchObject({ night: 21, running: null })
  })
  it('sübhə qalan: axşam, gecə yarısından sonra, vaxtlar hələ dünənkidirsə', () => {
    expect(secsToFajr(hm('22:00'), hm('05:30'), hm('05:28'))).toBe(hm('07:28'))
    expect(secsToFajr(hm('22:00'), hm('05:30'))).toBe(hm('07:30'))
    expect(secsToFajr(hm('02:00'), hm('05:30'), hm('05:28'))).toBe(hm('03:30'))
    expect(secsToFajr(10, hm('05:30'), hm('05:28'), true)).toBe(hm('05:28') - 10)
    expect(secsToFajr(NaN, 1)).toBeNull()
    expect(isoOfKey('27-02-2027')).toBe('2027-02-27')
    expect(isoOfKey('')).toBeNull()
  })
})

describe('iftar ekranı', () => {
  it('məğribə qədər, məğrib anı, bir saatdan sonra, vaxt yoxdursa', () => {
    expect(iftarScreenState(hm('18:14:59'), '18:15')).toEqual({ phase: 'wait', secsLeft: 1 })
    expect(iftarScreenState(hm('18:15'), '18:15')).toEqual({ phase: 'iftar' })
    expect(iftarScreenState(hm('18:15') + IFTAR_SECS, '18:15')).toEqual({ phase: 'passed' })
    expect(iftarScreenState(5, '18:15')).toEqual({ phase: 'wait', secsLeft: hm('18:15') - 5 })
    expect(iftarScreenState(5, '')).toEqual({ phase: 'unknown' })
  })
  it('iftar duası bələdçidədir, mənbəsi ilə (Əbu Davud 2357)', () => {
    const dua = RAMADAN_GUIDE.find((s) => s.id === 'suhoor-iftar').blocks.find((b) => b.t === 'dua')
    for (const l of LANGS) expect(dua.src[l]).toContain('2357')
    expect(dua.ar).toContain('ذَهَبَ الظَّمَأُ')
  })
})

describe('fitrə — ərzaq və onu almağın dəyəri', () => {
  it('nəfər × sa\' × qiymət; qiymət yoxdursa dəyər 0', () => {
    expect(fitrTotals({ people: 4, price: 2.5, saaKg: SAA_KG })).toEqual({ count: 4, kg: 12, cost: 30 })
    expect(fitrTotals({ people: 4, price: 0, saaKg: SAA_KG })).toEqual({ count: 4, kg: 12, cost: 0 })
  })
  it('kəsr, mənfi və boş dəyərlər hesabı pozmur', () => {
    expect(fitrTotals({ people: 2.9, price: -3, saaKg: SAA_KG })).toEqual({ count: 2, kg: 6, cost: 0 })
    expect(fitrTotals({ people: NaN, price: 3, saaKg: SAA_KG })).toEqual({ count: 0, kg: 0, cost: 0 })
  })
  it('bələdçidən keçid fitrə bölməsinə aparır', () => {
    expect(RAMADAN_GUIDE.find((s) => s.id === 'zakat-al-fitr').links[0]).toMatchObject({ key: 'zakat', hash: 'zakat-fitr' })
  })
})

describe('təbrik kartı — bayramdan əvvəl də', () => {
  const at = (month, day, year = 1448) => { const g = hijriToGregorian({ year, month, day }); return new Date(g.year, g.month - 1, g.day, 12) }
  it('Ramazanın 25-dən; 24-də yoxdur; 29 və 30 günlük ayın son günü', () => {
    expect(eidCardOf(at(9, EID_CARD_FROM - 1))).toBeNull()
    expect(eidCardOf(at(9, EID_CARD_FROM))).toEqual({ kind: 'fitr', hYear: 1448, day: 0, upcoming: true })
    expect(eidCardOf(at(9, 29))).toMatchObject({ kind: 'fitr', upcoming: true })
    expect(eidCardOf(at(9, 30, 1447))).toMatchObject({ kind: 'fitr', hYear: 1447, upcoming: true })
  })
  it('bayramın özündə upcoming: false; 4 Şəvval və il ərzində yoxdur', () => {
    expect(eidCardOf(at(10, 1))).toMatchObject({ kind: 'fitr', day: 1, upcoming: false })
    expect(eidCardOf(at(10, 4))).toBeNull()
    expect(eidCardOf(at(5, 12))).toBeNull()
  })
  it('Zülhiccənin 1–9-u və 10–13-ü; 14-də və Zülqədədə yoxdur', () => {
    expect(eidCardOf(at(11, 29))).toBeNull()
    expect(eidCardOf(at(12, 1))).toMatchObject({ kind: 'adha', upcoming: true })
    expect(eidCardOf(at(12, 9))).toMatchObject({ kind: 'adha', upcoming: true })
    expect(eidCardOf(at(12, 13))).toMatchObject({ kind: 'adha', upcoming: false })
    expect(eidCardOf(at(12, 14))).toBeNull()
    // Bayram rejiminin özü (eidOf) bayramdan əvvəl açılmır
    expect(eidOf(at(12, 9))).toBeNull()
  })
  it('yazılar 5 dildə tamdır', () => {
    for (const o of [EID_T, EID_T2]) for (const l of LANGS) expect(Object.keys(o[l])).toEqual(Object.keys(o.en))
    for (const l of LANGS) expect(EID_LESSON[l]).toBeTruthy()
  })
})

describe('ana səhifənin bayram kartı', () => {
  let eidSunnahs
  beforeAll(async () => { globalThis.React = (await import('react')).default; ({ eidSunnahs } = await import('../../src/components/eid/EidHome.jsx')) })
  it('sünnələr dərsin öz siyahısıdır (eyni obyekt), 5 dildə', () => {
    const s = eidSunnahs(eidLesson)
    const sec = eidLesson.sections.find((x) => x.id === 'sunnahs')
    expect(s.items).toBe(sec.blocks.find((b) => b.t === 'list').items)
    expect(s.title).toBe(sec.title)
    expect(s.items.length).toBe(5)
    for (const it of s.items) for (const l of LANGS) expect(it[l]).toBeTruthy()
    expect(eidSunnahs(null)).toBeNull()
  })
})
