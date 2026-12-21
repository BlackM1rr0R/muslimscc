// Brauzer əlavəsi (extension/, scripts/build-extension.mjs): məntiq, dillər, manifest, saytla eynilik.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  ayahOfDay, countdown, dateIn, dayTimes, normPlace, normSettings, parseCoord, pickLang, placeFromCoords,
  readSettings, resolvePlace, schedule, writeSettings, DEFAULTS, LANGS, STORE_KEY,
} from '../../extension/src/logic.js'
import { buildManifest, siteData, EXT_DIR } from '../../scripts/build-extension.mjs'
import { CALC_METHODS, computeTimes } from '../../src/utils/prayCalc.js'
import { buildDailyItems, dayNumber } from '../../src/utils/dailyItems.js'
import { buildDailyPools, localizeDailyPools } from '../../src/utils/dailyPools.js'
import { QUOTES } from '../../src/data/quotes.js'
import { DUAS_DATA } from '../../src/data/duas.js'

const baku = resolvePlace({ id: 'Baku' })
const at = (iso) => Date.parse(iso)

describe('əlavə — növbəti namaz', () => {
  it('Bakı vaxtları saytın hesabı ilə eynidir (Əbu Bəkr metodu); dünya şəhəri — Diyanət', () => {
    const g = { year: 2026, month: 12, day: 21 }
    const t = computeTimes(g, 40.3953, 49.8822, 4, CALC_METHODS.abubakr)
    expect(Object.fromEntries(dayTimes(baku, g).map((r) => [r.key, r.time]))).toEqual(t)
    expect(resolvePlace({ id: 'Istanbul' }).method).toBe(CALC_METHODS.diyanet)
    expect(resolvePlace({ id: 'Istanbul' }, 2).method.asrFactor).toBe(2)
  })

  it('günəşin çıxması növbəti namaz sayılmır; işadan sonra — sabahın sübhü', () => {
    const rows = dayTimes(baku, { year: 2026, month: 12, day: 21 })
    const by = Object.fromEntries(rows.map((r) => [r.key, r.at]))
    expect(schedule(baku, by.fajr + 60000).next.key).toBe('dhuhr')
    expect(schedule(baku, by.fajr - 1).next).toMatchObject({ key: 'fajr', dayOffset: 0 })
    // Vaxtın düz girdiyi an — artıq növbətiyə keçir
    expect(schedule(baku, by.asr).next.key).toBe('maghrib')
    const night = schedule(baku, by.isha + 1000)
    expect(night.next).toMatchObject({ key: 'fajr', dayOffset: 1 })
    expect(night.next.at).toBeGreaterThan(by.isha)
  })

  it('təqvim günü şəhərindir, cihazın yox (Nyu-York hələ dünən)', () => {
    expect(dateIn('Asia/Baku', at('2026-12-21T21:00:00Z'))).toEqual({ year: 2026, month: 12, day: 22 })
    expect(dateIn('America/New_York', at('2026-12-22T03:00:00Z'))).toEqual({ year: 2026, month: 12, day: 21 })
  })

  it('gecəyarısından sonra girən işa: 00:10-da hələ dünənki işa gözlənilir', () => {
    const place = resolvePlace({ lat: 55.75, lng: 37.62, tz: 'Asia/Baku' })   // günorta ~13:35 — işa gecəyarısını keçir
    const isha = dayTimes(place, { year: 2026, month: 6, day: 20 }).find((r) => r.key === 'isha')
    expect(isha.time < '12:00').toBe(true)
    const { next } = schedule(place, isha.at - 60000)
    expect(next).toMatchObject({ key: 'isha', dayOffset: -1, at: isha.at })
  })

  it('qütb günü: hesablanmayan vaxt boşdur, xəta yoxdur', () => {
    const place = resolvePlace({ lat: 78.2, lng: 15.6, tz: 'Arctic/Longyearbyen' })
    const { rows } = schedule(place, at('2026-06-21T10:00:00Z'))
    expect(rows).toHaveLength(6)
    for (const r of rows) expect(r.at === null).toBe(r.time === '')
  })

  it('geri sayım', () => {
    expect(countdown(3723000)).toBe('01:02:03')
    expect(countdown(1)).toBe('00:00:01')
    expect(countdown(-5)).toBe('00:00:00')
  })
})

describe('əlavə — ayarlar və yer', () => {
  it('pozuq / yad dəyərlər susmaya görə dəyərə düşür; yaddaş bağlıdırsa xəta yoxdur', () => {
    expect(normSettings({ lang: 'xx', theme: 'pink', asr: 9, place: { id: 'Nowhere' } })).toEqual(DEFAULTS)
    expect(normSettings(null)).toEqual(DEFAULTS)
    expect(readSettings({ getItem: () => '{pozuq' })).toEqual(DEFAULTS)
    expect(readSettings(null)).toEqual(DEFAULTS)
    expect(writeSettings(null, DEFAULTS)).toBe(false)
    const mem = new Map()
    const st = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
    expect(writeSettings(st, { ...DEFAULTS, lang: 'ar', place: { id: 'Ganja' } })).toBe(true)
    expect(mem.has(STORE_KEY)).toBe(true)
    expect(readSettings(st)).toMatchObject({ lang: 'ar', place: { id: 'Ganja' } })
  })

  it('koordinat: vergül olar, boş və hüduddan kənar olmaz; ~100 m-ə yuvarlanır', () => {
    expect(parseCoord('40,395', 90)).toBe(40.395)
    expect(parseCoord('−12.5', 90)).toBe(-12.5)
    for (const bad of ['', ' ', 'abc', '91', '1e2', null]) expect(parseCoord(bad, 90)).toBe(null)
    expect(normPlace({ lat: 10.123456, lng: 20, tz: 'UTC' })).toEqual({ lat: 10.123, lng: 20, tz: 'UTC', name: '' })
    expect(normPlace({ lat: 10, lng: 20, tz: 'Yox/Belə' })).toBe(null)
  })

  it('yaxın şəhər seçilir, uzaqda koordinat qalır; Azərbaycan kəndi — Əbu Bəkr metodu', () => {
    expect(placeFromCoords(40.4, 49.87, 'Asia/Baku')).toEqual({ id: 'Baku' })
    expect(placeFromCoords(-33.87, 151.21, 'Australia/Sydney')).toMatchObject({ lat: -33.87, tz: 'Australia/Sydney' })
    expect(resolvePlace({ lat: 40.75, lng: 49.9, tz: 'Asia/Baku' }).method).toBe(CALC_METHODS.abubakr)
    expect(resolvePlace({ lat: -33.87, lng: 151.21, tz: 'Australia/Sydney' }).method).toBe(CALC_METHODS.diyanet)
  })

  it('dil: seçim > brauzerin siyahısı > ingiliscə', () => {
    expect(pickLang('tr', ['az'])).toBe('tr')
    expect(pickLang('auto', ['de-DE', 'az-AZ', 'en'])).toBe('az')
    expect(pickLang('auto', ['ja'])).toBe('en')
  })
})

describe('əlavə — saytın məlumatı', () => {
  const site = siteData()

  it('günün ayəsi ana səhifədəki ilə eynidir (45 gün, 5 dil)', () => {
    const pools = buildDailyPools(QUOTES, DUAS_DATA)
    for (let i = 0; i < 45; i++) {
      const d = new Date(2026, 11, 21 + i)
      const a = ayahOfDay(site.ayahs, { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() })
      for (const lang of LANGS) {
        const home = buildDailyItems(lang, dayNumber(d), null, localizeDailyPools(pools, lang)).find((x) => x.type === 'ayah')
        expect(a.ar).toBe(home.ar)
        expect(a.t[lang] || '').toBe(home.text)
      }
    }
  })

  it('hər ayənin ərəbcəsi, 4 tərcüməsi, istinadı və surə keçidi var', () => {
    expect(site.ayahs.length).toBeGreaterThan(30)
    for (const a of site.ayahs) {
      expect(a.ar).toMatch(/[ء-ي]/)
      for (const l of ['az', 'en', 'ru', 'tr']) expect(a.t[l], `${a.ref} ${l}`).toBeTruthy()
      expect(a.t.ar).toBeUndefined()
      expect(a.path).toMatch(/^\/quran\/\d+[a-z0-9-]*\?a=\d+$/)
    }
    for (const l of ['az', 'en', 'ru', 'tr']) expect(site.translators[l]).toBeTruthy()
  })
})

describe('əlavə — manifest və dillər', () => {
  const messages = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(fs.readFileSync(path.join(EXT_DIR, '_locales', l, 'messages.json'), 'utf8'))]))

  it('icazə yoxdur, şəbəkə bağlıdır; yeni vərəq yalnız ayrıca variantda', () => {
    const m = buildManifest()
    for (const k of ['permissions', 'optional_permissions', 'host_permissions', 'content_scripts', 'background', 'chrome_url_overrides', 'key']) expect(m, k).not.toHaveProperty(k)
    expect(m.content_security_policy.extension_pages).toContain("connect-src 'none'")
    expect(buildManifest({ newtab: true }).chrome_url_overrides).toEqual({ newtab: 'today.html' })
  })

  it('5 dildə eyni açarlar, boş mətn yoxdur; mağaza hədləri (ad 75, təsvir 132)', () => {
    const keys = Object.keys(messages.en)
    for (const l of LANGS) {
      expect(Object.keys(messages[l]), l).toEqual(keys)
      for (const k of keys) expect(messages[l][k].message.trim(), `${l}.${k}`).toBeTruthy()
      expect(messages[l].extName.message.length).toBeLessThanOrEqual(75)
      for (const k of ['extDesc', 'extDescNewtab']) expect(messages[l][k].message.length, `${l}.${k}`).toBeLessThanOrEqual(132)
    }
  })

  it('kodda işlənən hər t(açar) lüğətdədir', () => {
    const src = fs.readdirSync(path.join(EXT_DIR, 'src')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(EXT_DIR, 'src', f), 'utf8')).join('\n')
    const used = [...src.matchAll(/\bt\('(\w+)'\)/g)].map((m) => m[1])
    expect(used.length).toBeGreaterThan(30)
    for (const k of used) expect(messages.en, k).toHaveProperty(k)
    expect(src).not.toMatch(/\.innerHTML|insertAdjacentHTML|\bfetch\(|XMLHttpRequest|\beval\(/)
  })
})
