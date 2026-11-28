// Səhifələr arası Quran dinləmə: anbar (utils/quranAudioStore) və mini-pleyerin görünmə qaydaları
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  subscribe, getEngine, getPlayer, getBinding, registerEngine, publishPlayer, bindReader, unbindReader,
  hasSession, pillVisible, surahProgress,
} from '../../src/utils/quranAudioStore.js'
import { AYAH_COUNTS, SURAH_START } from '../../src/utils/quranMap.js'

const P = (o = {}) => ({ surah: 2, current: 5, status: 'playing', ...o })

describe('sessiya və həbin görünməsi', () => {
  it('oxuyur / fasilədə / xətada — sessiya var; boş və ya dayandırılıb — yox', () => {
    expect(hasSession(P())).toBe(true)
    expect(hasSession(P({ status: 'paused' }))).toBe(true)
    expect(hasSession(P({ status: 'loading' }))).toBe(true)
    expect(hasSession(P({ status: 'error' }))).toBe(true)
    expect(hasSession(P({ status: 'idle', current: null }))).toBe(false)
    expect(hasSession(P({ current: null }))).toBe(false)
    expect(hasSession(P({ surah: null }))).toBe(false)
    expect(hasSession(null)).toBe(false)
  })
  it('başqa səhifədə görünür, oxuyucuda (tam pleyer orada) gizlənir', () => {
    expect(pillVisible({ player: P(), binding: null, onQuran: false })).toBe(true)
    expect(pillVisible({ player: P(), binding: { surah: 2 }, onQuran: true })).toBe(false)
    // /quran siyahısı (surə açıq deyil) — tam pleyer yoxdur, həb görünür
    expect(pillVisible({ player: P(), binding: { surah: null }, onQuran: true })).toBe(true)
    // Səhifə keçidinin çıxışında köhnə oxuyucu hələ bağlıdır, amma ünvan artıq başqadır
    expect(pillVisible({ player: P(), binding: { surah: 2 }, onQuran: false })).toBe(true)
  })
  it('bağlanıb (stop) və ya admin / məscid ekranı — gizli', () => {
    expect(pillVisible({ player: P({ status: 'idle', current: null }), binding: null, onQuran: false })).toBe(false)
    expect(pillVisible({ player: P(), binding: null, onQuran: false, bare: true })).toBe(false)
  })
})

describe('surahProgress', () => {
  it('ayə + ayənin hissəsi / ayə sayı, 0…1 arasında', () => {
    expect(surahProgress(1, 7, 0)).toBe(0)
    expect(surahProgress(4, 8, 0.5)).toBeCloseTo(3.5 / 8)
    expect(surahProgress(7, 7, 1)).toBe(1)
    expect(surahProgress(9, 7, 1)).toBe(1)
    expect(surahProgress(3, 0, 0.2)).toBe(0)
    expect(surahProgress(null, 7)).toBe(0)
    expect(surahProgress(2, 7, NaN)).toBeCloseTo(1 / 7)
    expect(surahProgress(2, 7, 4)).toBeCloseTo(2 / 7)
  })
})

describe('anbar', () => {
  it('mühərrik bir dəfə qeyd olunur; eyni dəyər abunəçiləri oyatmır', () => {
    const fn = vi.fn()
    const off = subscribe(fn)
    const E = () => null
    registerEngine(E); registerEngine(E)
    expect(getEngine()).toBe(E)
    expect(fn).toHaveBeenCalledTimes(1)
    const p = P()
    publishPlayer(p); publishPlayer(p)
    expect(getPlayer()).toBe(p)
    expect(fn).toHaveBeenCalledTimes(2)
    off()
    publishPlayer(null)
    expect(fn).toHaveBeenCalledTimes(2)
  })
  it('bağ: dəyərlər eynidirsə yenilənmir; yalnız sahibi götürə bilər', () => {
    const fn = vi.fn()
    const off = subscribe(fn)
    const a = {}; const b = {}
    const follow = () => {}
    bindReader({ id: a, surah: 1, verses: null, onFollow: follow })
    bindReader({ id: a, surah: 1, verses: null, onFollow: follow })
    expect(fn).toHaveBeenCalledTimes(1)
    bindReader({ id: a, surah: 2, verses: null, onFollow: follow })
    expect(getBinding().surah).toBe(2)
    // Yeni oxuyucu (keçid zamanı) artıq bağlanıb — köhnənin unbind-i ona toxunmur
    bindReader({ id: b, surah: 2, verses: null, onFollow: follow })
    unbindReader(a)
    expect(getBinding().id).toBe(b)
    unbindReader(b)
    expect(getBinding()).toBe(null)
    off()
  })
})

describe('mühərrikin ayə xəritəsi (QuranAudioEngine → versesOf)', () => {
  it('ümumi ayə nömrəsi: Fatihə 1 → 1, Bəqərə 1 → 8, Nas 6 → 6236', () => {
    const g = (s, a) => SURAH_START[s - 1] + a
    expect(g(1, 1)).toBe(1)
    expect(g(2, 1)).toBe(8)
    expect(g(114, AYAH_COUNTS[113])).toBe(6236)
  })
  it('QuranPage mühərriki tətbiq səviyyəsindən istifadə edir (səhifədə ikinci mühərrik yoxdur)', () => {
    const page = readFileSync('src/pages/QuranPage.jsx', 'utf8')
    expect(page).toMatch(/useQuranAudio\(\)/)
    expect(page).not.toMatch(/useQuranPlayer\(/)
    const app = readFileSync('src/App.jsx', 'utf8')
    expect(app).toMatch(/<QuranAudioHost \/>/)
  })
})
