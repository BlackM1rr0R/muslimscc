// src/utils/localeFormat.js — az tarix/rəqəm formatı (Chromium-da 'az' lokalı yoxdur) və
// src/utils/textTypo.js — ﷺ-dən əvvəl qırılmayan boşluq (vizual QA 2026-12-14, A5/A6/A11)
import { describe, it, expect } from 'vitest'
import { dateFormatter, fmtDate, fmtNum, isAz, numLocale } from '../../src/utils/localeFormat.js'
import { nbspSaw } from '../../src/utils/textTypo.js'

const NB = ' '
// 14 dekabr 2026, bazar ertəsi, 17:26 (UTC)
const D = new Date(Date.UTC(2026, 11, 14, 17, 26, 5))

describe('isAz / numLocale', () => {
  it('az kodları', () => {
    expect(isAz('az')).toBe(true)
    expect(isAz('az-Latn-AZ')).toBe(true)
    expect(isAz('az-AZ')).toBe(true)
    expect(isAz('en')).toBe(false)
    expect(isAz('azb')).toBe(false)
    expect(isAz(undefined)).toBe(false)
    expect(numLocale('ar')).toBe('ar-u-nu-latn')
  })
})

describe('az tarix (Intl-siz)', () => {
  const az = (o) => fmtDate(D, 'az', { timeZone: 'UTC', ...o })
  it('gün, ay, il, həftə günü', () => {
    expect(az({ day: 'numeric', month: 'long', year: 'numeric' })).toBe('14 dekabr 2026')
    expect(az({ weekday: 'long', day: 'numeric', month: 'long' })).toBe('14 dekabr, bazar ertəsi')
    expect(az({ day: 'numeric', month: 'short' })).toBe('14 dek')
    expect(az({ month: 'long', year: 'numeric' })).toBe('Dekabr 2026')
    expect(az({ weekday: 'narrow' })).toBe('Be')
    expect(az({ dateStyle: 'medium' })).toBe('14 dek 2026')
  })
  it('rəqəmli tarix və vaxt (24 saat)', () => {
    expect(az({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })).toBe('14.12.2026, 17:26')
    expect(az({ weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })).toBe('B.e., 17:26')
    expect(az({ dateStyle: 'medium', timeStyle: 'short' })).toBe('14 dek 2026, 17:26')
    expect(az({ hour: '2-digit', minute: '2-digit' })).toBe('17:26')
  })
  it('saat qurşağı: Bakı (UTC+4) — gün dəyişir', () => {
    const late = new Date(Date.UTC(2026, 11, 14, 21, 30))
    expect(fmtDate(late, 'az', { timeZone: 'Asia/Baku', day: 'numeric', month: 'long', weekday: 'short', hour: '2-digit', minute: '2-digit' }))
      .toBe('15 dekabr, Ç.a., 01:30')
  })
  it('"M12", "Mon" kimi ICU qalıqları yoxdur; formatlayıcı keşlənir', () => {
    const f = dateFormatter('az', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    expect(f).toBe(dateFormatter('az', { day: 'numeric', month: 'short', timeZone: 'UTC' }))
    expect(f.format(D)).not.toMatch(/M\d|Mon/)
  })
  it('başqa dillər Intl ilə; səhv tarix boş', () => {
    expect(fmtDate(D, 'en', { day: 'numeric', month: 'long', timeZone: 'UTC' }, 'en-GB')).toBe('14 December')
    expect(fmtDate(new Date(NaN), 'az', { day: 'numeric' })).toBe('')
  })
})

describe('fmtNum', () => {
  it('az: NO-BREAK SPACE min ayırıcısı, vergüllü onluq', () => {
    expect(fmtNum(36472, 'az')).toBe(`36${NB}472`)
    expect(fmtNum(1419.88, 'az', { minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe(`1${NB}419,88`)
    expect(fmtNum(0, 'az', { minimumFractionDigits: 2 })).toBe('0,00')
    expect(fmtNum(12.5, 'az', { maximumFractionDigits: 1 })).toBe('12,5')
    expect(fmtNum(100000, 'az-Latn-AZ')).toBe(`100${NB}000`)
  })
  it('başqa dillər — verilən lokal; qeyri-rəqəm "—"', () => {
    expect(fmtNum(1419.88, 'en', { minimumFractionDigits: 2 }, 'en-US')).toBe('1,419.88')
    expect(fmtNum(5374, 'ar')).not.toMatch(/[٠-٩]/)
    expect(fmtNum('x', 'az')).toBe('—')
  })
})

describe('nbspSaw', () => {
  it('ﷺ-dən əvvəlki boşluq qırılmır, mətn başqa cür dəyişmir', () => {
    expect(nbspSaw('Siyər — Peyğəmbərin ﷺ həyatı')).toBe(`Siyər — Peyğəmbərin${NB}ﷺ həyatı`)
    expect(nbspSaw('Seerah — the life of the Prophet ﷺ')).toBe(`Seerah — the life of the Prophet${NB}ﷺ`)
    expect(nbspSaw('heç nə')).toBe('heç nə')
    expect(nbspSaw(null)).toBe(null)
  })
})
