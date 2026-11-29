// Azanın səsi şəhərdə (/adhan-reach) — sadələşdirilmiş səs yayılması modeli, şəkil həndəsəsi və mətnlər
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import {
  VOICE_DB, AIR_DB_PER_M, HOUSING_CAP, AUDIBLE_SNR, CLEAR_SNR, MAX_R, NOISE, NOISE_IDS, BUILDING_IDS, WIND_IDS, REF_DB,
  spreadingLoss, pathBelowRoofs, housingLoss, groundLoss, windLoss, levelAt, snrAt, radiusFor, contour,
  roundMeters, verdict, voiceGain, noiseGain, lowpassHz, pinkNoise, mulberry32,
} from '../../src/components/adhanreach/reachModel'
import { TOP, topPx, contourPoints, cityBlocks, sideSection, SIDE } from '../../src/components/adhanreach/cityGeometry'
import { AR_T, AR_SOURCES, AR_NOTE_SOURCES, AR_MODEL_SOURCES } from '../../src/components/adhanreach/adhanReachText'

const base = { balconyH: 40, buildings: 'open', noise: 'night', windSpeed: 0, cosPhi: 1 }

describe('fizika', () => {
  it('sferik yayılma: məsafə ikiqat → ≈ −6 dB', () => {
    for (const r of [10, 50, 200, 1000]) expect(spreadingLoss(2 * r) - spreadingLoss(r)).toBeCloseTo(6.02, 2)
    expect(spreadingLoss(1)).toBe(0)
    expect(spreadingLoss(0.2)).toBe(0)
  })
  it('açıq yerdə (küləksiz) səviyyə = səs − yayılma − hava − torpaq', () => {
    const r = 500
    const slant = Math.hypot(r, 38.5)
    const expected = VOICE_DB - 20 * Math.log10(slant) - AIR_DB_PER_M * slant - groundLoss(r, 40, 'open')
    expect(levelAt(r, base)).toBeCloseTo(expected, 6)
  })
  it('səviyyə məsafə ilə azalır (külək yoxdur)', () => {
    for (const b of BUILDING_IDS) {
      let prev = Infinity
      for (let r = 5; r <= 3000; r *= 1.3) {
        const l = levelAt(r, { ...base, buildings: b })
        expect(l, `${b} @ ${r}`).toBeLessThanOrEqual(prev + 1e-9)
        prev = l
      }
    }
  })
  it('damlardan aşağı yol: hündür şərəfə → qısa; şərəfə damdan alçaqdırsa → bütün yol', () => {
    expect(pathBelowRoofs(400, 40, 12)).toBeCloseTo(400 * 10.5 / 38.5, 6)
    expect(pathBelowRoofs(400, 70, 12)).toBeLessThan(pathBelowRoofs(400, 20, 12))
    expect(pathBelowRoofs(400, 10, 12)).toBe(400)
    expect(pathBelowRoofs(400, 40, 0)).toBe(0)
  })
  it('binaların itkisi ISO 9613-2 kimi: 0,1·B·d_b, ən çox 10 dB; açıq yerdə 0', () => {
    expect(housingLoss(1000, 40, 'open')).toBe(0)
    expect(housingLoss(100, 40, 'dense')).toBeCloseTo(0.1 * 0.6 * pathBelowRoofs(100, 40, 12), 6)
    expect(housingLoss(5000, 10, 'dense')).toBe(HOUSING_CAP)
  })
  it('torpaq itkisi yumşaq torpağın payı ilə: sıx şəhərdə 0, 0…4,8 dB, hündür mənbədə azdır', () => {
    expect(groundLoss(500, 40, 'dense')).toBe(0)
    expect(groundLoss(500, 40, 'low')).toBeCloseTo(0.6 * groundLoss(500, 40, 'open'), 6)
    const lo = groundLoss(500, 10, 'open'), hi = groundLoss(500, 70, 'open')
    expect(lo).toBeGreaterThan(hi)
    expect(lo).toBeLessThanOrEqual(4.8)
    expect(groundLoss(20, 40, 'open')).toBe(0)
  })
  it('külək: aşağıda gücləndirir, yuxarıda zəiflədir, sürət 0 → təsir yoxdur', () => {
    expect(windLoss(800, 1, 0, 40)).toBe(0)
    expect(windLoss(800, 1, 6, 40)).toBeLessThan(0)
    expect(windLoss(800, -1, 6, 40)).toBeGreaterThan(0)
    expect(Math.abs(windLoss(800, 0, 6, 40))).toBeLessThan(1e-9)
    // yuxarıda kölgə zonası hündür mənbədə gec başlayır
    expect(windLoss(150, -1, 6, 70)).toBeLessThan(windLoss(150, -1, 6, 10))
  })
})

describe('eşidilmə radiusu', () => {
  it('radiusda siqnal/küy hədd ilə üst-üstə düşür', () => {
    for (const b of BUILDING_IDS) {
      for (const n of NOISE_IDS) {
        const p = { ...base, buildings: b, noise: n }
        const r = radiusFor(p)
        if (r === 0) continue
        expect(snrAt(r, p), `${b}/${n}`).toBeGreaterThanOrEqual(AUDIBLE_SNR - 1e-9)
        expect(snrAt(r + 1, p), `${b}/${n}`).toBeLessThan(AUDIBLE_SNR + 0.05)
      }
    }
  })
  it('sakit gecə > gündüz > bazar', () => {
    for (const b of BUILDING_IDS) {
      const [night, day, market] = NOISE_IDS.map((n) => radiusFor({ ...base, buildings: b, noise: n }))
      expect(night).toBeGreaterThan(day)
      expect(day).toBeGreaterThan(market)
    }
  })
  it('açıq yer > alçaq evlər > sıx şəhər', () => {
    const [open, low, dense] = BUILDING_IDS.map((b) => radiusFor({ ...base, buildings: b }))
    expect(open).toBeGreaterThan(low)
    expect(low).toBeGreaterThan(dense)
  })
  it('sıx şəhərdə hündür şərəfə səsi uzağa aparır', () => {
    const r = (h) => radiusFor({ ...base, buildings: 'dense', balconyH: h })
    expect(r(70)).toBeGreaterThan(r(40))
    expect(r(40)).toBeGreaterThan(r(15))
  })
  it('«aydın» radiusu «eşidilir» radiusundan kiçikdir', () => {
    for (const b of BUILDING_IDS) {
      const p = { ...base, buildings: b }
      expect(radiusFor(p, CLEAR_SNR)).toBeLessThan(radiusFor(p, AUDIBLE_SNR))
    }
  })
  it('ağlabatan miqyas: açıq yerdə sakit gecə 300 m – 1,5 km, bazarda < 100 m', () => {
    const night = radiusFor(base)
    expect(night).toBeGreaterThan(300)
    expect(night).toBeLessThan(1500)
    expect(radiusFor({ ...base, noise: 'market' })).toBeLessThan(100)
  })
  it('küləyin aşağısı > yanı > yuxarısı', () => {
    const p = { ...base, buildings: 'low', windSpeed: 8 }
    const down = radiusFor({ ...p, cosPhi: 1 }), side = radiusFor({ ...p, cosPhi: 0 }), up = radiusFor({ ...p, cosPhi: -1 })
    expect(down).toBeGreaterThan(side)
    expect(side).toBeGreaterThan(up)
  })
  it('heç yerdə eşidilmirsə 0, sərhəd MAX_R ilə məhdud', () => {
    expect(radiusFor({ ...base, noise: 'market', balconyH: 70 }, 30)).toBe(0)
    expect(radiusFor(base, -200)).toBe(MAX_R)
  })
  it('kontur: 72 nöqtə, külək yoxdursa dairə, külək varsa küləyin aşağısında böyük', () => {
    const c0 = contour({ ...base, buildings: 'low' }, 0)
    expect(c0).toHaveLength(72)
    const rs = c0.map((p) => p.r)
    expect(Math.max(...rs) - Math.min(...rs)).toBeLessThan(0.5)
    const c = contour({ ...base, buildings: 'low', windSpeed: 6 }, 0)
    expect(c[0].r).toBeGreaterThan(c[36].r) // 0° = küləyin aşağısı, 180° = yuxarısı
    const cw = contour({ ...base, buildings: 'low', windSpeed: 6 }, 180)
    expect(cw[36].r).toBeCloseTo(c[0].r, 3)
  })
})

describe('göstərmə və səs', () => {
  it('yuvarlaqlaşdırma', () => {
    expect(roundMeters(42)).toBe(40)
    expect(roundMeters(43)).toBe(45)
    expect(roundMeters(367)).toBe(370)
    expect(roundMeters(1234)).toBe(1250)
  })
  it('hökm: aydın / eşidilir / örtülür', () => {
    expect(verdict(CLEAR_SNR)).toBe('clear')
    expect(verdict(0)).toBe('audible')
    expect(verdict(AUDIBLE_SNR - 0.1)).toBe('masked')
  })
  it('səs gücü: 20 m-də açıq yerdə ≈1, uzaqda azalır, sərhədlər 0,001…1', () => {
    expect(voiceGain(REF_DB)).toBeCloseTo(1, 6)
    expect(voiceGain(REF_DB + 20)).toBe(1)
    expect(voiceGain(REF_DB - 20)).toBeCloseTo(0.1, 6)
    expect(voiceGain(-100)).toBe(0.001)
    expect(noiseGain(NOISE.market)).toBeGreaterThan(noiseGain(NOISE.night))
    expect(noiseGain(200)).toBe(0.5)
    // siqnal/küy nisbəti səsdə də qorunur (küy 0,5 əmsalı ilə)
    const l = 40
    expect(20 * Math.log10(voiceGain(l) / (noiseGain(NOISE.day) / 0.5))).toBeCloseTo(l - NOISE.day, 6)
  })
  it('aşağı keçirici süzgəc məsafə ilə enir, 700…12000 Hz', () => {
    expect(lowpassHz(0)).toBe(12000)
    expect(lowpassHz(300)).toBeLessThan(lowpassHz(100))
    expect(lowpassHz(1e6)).toBe(700)
  })
  it('çəhrayı küy: toxumlu, sonlu, |x| ≤ 1, orta sıfıra yaxın', () => {
    const a = pinkNoise(20000, 3), b = pinkNoise(20000, 3)
    expect(Array.from(a.slice(0, 50))).toEqual(Array.from(b.slice(0, 50)))
    let sum = 0, peak = 0
    for (const x of a) { expect(Number.isFinite(x)).toBe(true); sum += x; peak = Math.max(peak, Math.abs(x)) }
    expect(peak).toBeLessThanOrEqual(1)
    expect(peak).toBeGreaterThan(0.05)
    expect(Math.abs(sum / a.length)).toBeLessThan(0.1)
    const r = mulberry32(1)
    expect(r()).toBeGreaterThanOrEqual(0)
  })
})

describe('həndəsə', () => {
  it('kvadrat kök şkalası: 0 → 0, 1500 m → kənar, monoton', () => {
    expect(topPx(0)).toBe(0)
    expect(topPx(TOP.rangeM)).toBeCloseTo(TOP.rPx, 6)
    expect(topPx(5000)).toBeCloseTo(TOP.rPx, 6)
    expect(topPx(100)).toBeLessThan(topPx(500))
  })
  it('kontur nöqtələri: 72 cüt, sonlu ədədlər', () => {
    const pts = contourPoints(contour(base, 0)).split(' ')
    expect(pts).toHaveLength(72)
    for (const p of pts) for (const n of p.split(',').map(Number)) expect(Number.isFinite(n)).toBe(true)
  })
  it('bloklar toxumludur, məscidin həyətinə girmir, sıx şəhərdə çoxdur', () => {
    expect(cityBlocks('dense')).toEqual(cityBlocks('dense'))
    expect(cityBlocks('dense').length).toBeGreaterThan(cityBlocks('low').length)
    for (const b of cityBlocks('low')) {
      const cx = b.x + b.w / 2 - TOP.cx, cy = b.y + b.h / 2 - TOP.cy
      expect(Math.hypot(cx, cy)).toBeGreaterThan(15)
      expect(b.w).toBeGreaterThan(0)
      expect(b.h).toBeGreaterThan(0)
    }
    expect(cityBlocks('open').every((b) => b.kind === 'field')).toBe(true)
  })
  it('kəsik: xəttin damlardan aşağı düşdüyü nöqtə dam hündürlüyündədir', () => {
    const s = sideSection(40, 'dense')
    expect(s.roofs.length).toBeGreaterThan(5)
    expect(s.below).not.toBeNull()
    expect(s.below.y).toBeCloseTo(s.roofY, 0)
    expect(sideSection(40, 'open').below).toBeNull()
    expect(sideSection(70, 'dense').frac).toBeLessThan(sideSection(20, 'dense').frac)
    // şərəfə görünüşün içində qalır
    const top = sideSection(70, 'low')
    expect(top.yH).toBeGreaterThan(0)
    expect(top.yH).toBeLessThan(SIDE.ground)
  })
})

describe('mətnlər və mənbələr', () => {
  const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
  it('5 dildə eyni açarlar, eyni sayda qeyd və model abzası', () => {
    const keys = Object.keys(AR_T.en).sort()
    for (const l of LANGS) {
      expect(Object.keys(AR_T[l]).sort(), l).toEqual(keys)
      expect(AR_T[l].notes, l).toHaveLength(AR_NOTE_SOURCES.length)
      expect(AR_T[l].model, l).toHaveLength(AR_T.en.model.length)
      for (const id of BUILDING_IDS) expect(AR_T[l].buildings[id].name, l).toBeTruthy()
      for (const id of NOISE_IDS) expect(AR_T[l].noise[id].name, l).toBeTruthy()
      for (const id of WIND_IDS) expect(AR_T[l].windDirs[id], l).toBeTruthy()
    }
  })
  it('funksiya yazıları rəqəmi daxil edir', () => {
    for (const l of LANGS) {
      const t = AR_T[l]
      expect(t.audibleTo(370)).toContain('370')
      expect(t.atListener(300, 41, 30)).toMatch(/300[\s\S]*41[\s\S]*30/)
      expect(t.windValue(0)).not.toContain('0')
      expect(t.windValue(4)).toContain('4')
      expect(t.distanceValue(250)).toContain('250')
      expect(t.heightValue(40)).toContain('40')
    }
  })
  it('hər tarixi qeydin ən az bir linkli mənbəyi var; bütün linklər https', () => {
    for (const ids of [...AR_NOTE_SOURCES, AR_MODEL_SOURCES]) {
      expect(ids.some((id) => AR_SOURCES[id]?.url)).toBe(true)
      for (const id of ids) expect(AR_SOURCES[id], id).toBeTruthy()
    }
    for (const s of Object.values(AR_SOURCES)) if (s.url) expect(s.url).toMatch(/^https:\/\//)
  })
})

describe('prerender (renderToString)', () => {
  beforeAll(() => { globalThis.React = React })
  it('səhifə serverdə render olunur: səs yoxdur, statik halqalar, nəticə, 5 qeyd mənbə ilə', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: AdhanReachPage } = await import('../../src/pages/AdhanReachPage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/adhan-reach'] }, h(LangProvider, null, h(AdhanReachPage, { setPage: () => {} }))))
    expect(html).toContain(AR_T.en.title)
    expect(html).toContain('data-testid="adhan-reach" data-state="idle"')
    expect(html).toContain('Audible to about 600 m')
    expect((html.match(/data-testid="ar-ring"/g) || []).length).toBe(3)
    expect(html).not.toContain('is-anim')
    expect(html).not.toContain('is-live')
    expect((html.match(/class="ui-card ar-notes__item"/g) || []).length).toBe(5)
    expect(html).toContain('href="https://en.wikipedia.org/wiki/Dikka"')
    expect(html).not.toMatch(/role="alert"/)
  })
})
