// «Tilavətin nəfəsi» (utils/quranBreath): CORS qaydası, mənbə sırası, səs gücü → işıq riyaziyyatı, seçim
import { describe, it, expect, beforeEach } from 'vitest'

const mem = new Map()
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)) },
  removeItem: (k) => { mem.delete(k) },
}
const B = await import('../../src/utils/quranBreath.js')
const { ayahSources, RECITERS } = await import('../../src/utils/quranAudio.js')

describe('CORS qaydası', () => {
  it('yalnız verses.quran.com CORS-lu sayılır', () => {
    expect(B.isCorsAudioUrl('https://verses.quran.com/Alafasy/mp3/001001.mp3')).toBe(true)
    expect(B.isCorsAudioUrl('https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3')).toBe(false)
    expect(B.isCorsAudioUrl('http://verses.quran.com/x.mp3')).toBe(false)
    expect(B.isCorsAudioUrl('https://verses.quran.com.evil.example/x.mp3')).toBe(false)
    expect(B.isCorsAudioUrl(null)).toBe(false)
  })
})

describe('preferCors — effekt açıq olanda mənbə sırası', () => {
  beforeEach(() => mem.clear())
  it('eyni faylı olan qaridə quran.com birinci, qalanları əvvəlki sırada', () => {
    const list = ayahSources('alafasy', { g: 1, s: 1, a: 1 })
    const out = B.preferCors(list, 'alafasy')
    expect(out[0]).toBe('https://verses.quran.com/Alafasy/mp3/001001.mp3')
    expect(out.slice(1)).toEqual(list.filter(u => !B.isCorsAudioUrl(u)))
    expect(out).toHaveLength(list.length)
    expect(list[0]).toContain('cdn.islamic.network')   // giriş dəyişmir
  })
  it('faylı fərqli olan qarilərdə (Əbdülbasit, əş-Şureym) sıra dəyişmir', () => {
    for (const id of ['abdulbasit', 'shuraym']) {
      const list = ayahSources(id, { g: 262, s: 2, a: 255 })
      expect(B.preferCors(list, id)).toBe(list)
    }
  })
  it('quran.com mənbəyi olmayan qaridə sıra dəyişmir', () => {
    const list = ayahSources('husary', { g: 1, s: 1, a: 1 })
    expect(B.preferCors(list, 'husary')).toBe(list)
  })
  it('hər qari üçün heç bir mənbə itmir', () => {
    for (const r of RECITERS) {
      const list = ayahSources(r.id, { g: 8, s: 2, a: 1 })
      expect([...B.preferCors(list, r.id)].sort()).toEqual([...list].sort())
    }
  })
})

describe('səs gücü → işıq', () => {
  it('frameRms', () => {
    expect(B.frameRms(new Float32Array(0))).toBe(0)
    expect(B.frameRms(new Float32Array([0.5, -0.5, 0.5, -0.5]))).toBeCloseTo(0.5)
  })
  it('rmsToLevel: səssizlik 0, güclü səs 1, arada artan', () => {
    expect(B.rmsToLevel(0)).toBe(0)
    expect(B.rmsToLevel(0.005)).toBe(0)
    expect(B.rmsToLevel(1)).toBe(1)
    const a = B.rmsToLevel(0.05); const b = B.rmsToLevel(0.15)
    expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(b).toBeLessThan(1)
    expect(B.rmsToLevel(NaN)).toBe(0)
  })
  it('follow: tez qalxır, yavaş enir', () => {
    const up = B.follow(0, 1, 50)
    const down = 1 - B.follow(1, 0, 50)
    expect(up).toBeGreaterThan(down)
    expect(B.follow(0.3, 0.3, 16)).toBeCloseTo(0.3)
    expect(B.follow(NaN, 1, 1e6)).toBeCloseTo(1)
    expect(B.follow(0.5, 1, -5)).toBe(0.5)
  })
  it('glowOpacity heç vaxt tam sönmür, 1-i keçmir, qiraətin adi gücü ortadadır', () => {
    expect(B.glowOpacity(0)).toBeCloseTo(0.12)
    expect(B.glowOpacity(1)).toBe(1)
    expect(B.glowOpacity(5)).toBe(1)
    expect(B.glowOpacity(-1)).toBeCloseTo(0.12)
    expect(B.glowOpacity(NaN)).toBeCloseTo(0.12)
    const mid = B.glowOpacity(0.52)
    expect(mid).toBeGreaterThan(0.4); expect(mid).toBeLessThan(0.7)
    expect(B.glowOpacity(0.75)).toBeGreaterThan(B.glowOpacity(0.5) + 0.25)
  })
  it('withAlpha: kanvas keçidi üçün şəffaf rəng (boz yox)', () => {
    expect(B.withAlpha('#c9a227', 0)).toBe('rgba(201,162,39,0)')
    expect(B.withAlpha('#fff', 0.5)).toBe('rgba(255,255,255,0.5)')
    expect(B.withAlpha('rgb(10, 20, 30)', 1)).toBe('rgba(10,20,30,1)')
    expect(B.withAlpha('rgba(10,20,30,0.3)', 0.8)).toBe('rgba(10,20,30,0.8)')
    expect(B.withAlpha('garbage', 0.2)).toBe('rgba(201,162,39,0.2)')
  })
})

describe('mühit və seçim', () => {
  beforeEach(() => mem.clear())
  it('Apple WebKit (iOS, Safari) tanınır — effekt orada söndürülüb', () => {
    expect(B.isAppleWebKit({ vendor: 'Apple Computer, Inc.', userAgent: '' })).toBe(true)
    expect(B.isAppleWebKit({ vendor: '', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' })).toBe(true)
    expect(B.isAppleWebKit({ vendor: 'Google Inc.', userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130' })).toBe(false)
    expect(B.isAppleWebKit(undefined)).toBe(false)
  })
  it('seçim susmaya görə açıqdır, söndürmək yadda qalır', () => {
    expect(B.readBreathOn()).toBe(true)
    B.writeBreathOn(false)
    expect(mem.get(B.BREATH_KEY)).toBe('0')
    expect(B.readBreathOn()).toBe(false)
    B.writeBreathOn(true)
    expect(B.readBreathOn()).toBe(true)
  })
  it('brauzersiz mühitdə (node) effekt yoxdur, kontekst yaradılmır', () => {
    expect(B.breathSupported()).toBe(false)
    B.primeBreath()
    expect(B.breathRunning()).toBe(false)
    expect(B.getAnalyser()).toBe(null)
    expect(B.routeElement({ _cors: true })).toBe(false)
  })
})
