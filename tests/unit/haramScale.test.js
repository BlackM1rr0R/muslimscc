// /haram-scale — miqyas riyaziyyatı (metr ↔ piksel enlikdə, Mercator, sahə, sadələşdirmə, sığdırma),
// OSM kontur faylının mənbə qeydi və ağlabatanlığı, mətnlər, marşrut/meta, SSR (boş role="alert" yoxdur).
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import {
  metresPerPixel, metresToPixels, pixelsToMetres, lonLatToWorld, worldToLonLat, metresPerDegree, toLocalMetres,
  offsetLonLat, ringAreaM2, ringPerimeter, ringMaxSpan, simplifyRing, rotateMetres, ringToPath, visibleTiles,
  ringsBBox, fitView, niceScale, outlineStats, pitchesFor, PITCH_AREA, TILE,
} from '../../src/utils/haramScale.js'
import OUTLINE from '../../src/data/haramOutline.json'
import { HS_T, HS_SOURCES } from '../../src/components/haramscale/haramText.js'
import { HS_PRESETS } from '../../src/components/haramscale/haramPresets.js'
import { PAGES } from '../../src/seo/routes.js'
import { META } from '../../src/seo/meta.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const close = (a, b, eps) => expect(Math.abs(a - b)).toBeLessThanOrEqual(eps)

describe('metr ↔ piksel (Web Mercator)', () => {
  it('ekvatorda z=0: 156 543,03 m/piksel; hər zum iki dəfə', () => {
    close(metresPerPixel(0, 0), 156543.034, 0.01)
    close(metresPerPixel(0, 1), 156543.034 / 2, 0.01)
    close(metresPerPixel(0, 18), 0.597164, 1e-5)
  })
  it('enlikdə cos(φ) ilə kiçilir: 60° → yarı', () => {
    close(metresPerPixel(60, 10) / metresPerPixel(0, 10), 0.5, 1e-9)
    close(metresPerPixel(40.37, 16), 156543.034 * Math.cos(40.37 * Math.PI / 180) / 65536, 1e-6)
  })
  it('metresToPixels / pixelsToMetres tərsdir', () => {
    const px = metresToPixels(500, 55.75, 16)
    close(pixelsToMetres(px, 55.75, 16), 500, 1e-9)
    // Moskvada eyni 500 m Bakıdakından çox pikseldir (Mercator şimalda böyüdür)
    expect(px).toBeGreaterThan(metresToPixels(500, 40.37, 16))
  })
  it('lonLatToWorld ↔ worldToLonLat', () => {
    expect(lonLatToWorld(0, 0, 0)).toEqual({ x: 128, y: 128 })
    for (const [lon, lat, z] of [[49.85, 40.37, 16], [-0.128, 51.508, 17], [39.826, 21.422, 15], [-179.9, -60, 3]]) {
      const w = lonLatToWorld(lon, lat, z)
      const b = worldToLonLat(w.x, w.y, z)
      close(b.lon, lon, 1e-9)
      close(b.lat, lat, 1e-9)
    }
  })
  it('kiçik məsafədə Mercator piksel fərqi = metr / metresPerPixel (konturun çəkilmə qaydası)', () => {
    const ref = { lon: 49.85277, lat: 40.37376 }, z = 17
    const p = offsetLonLat(ref, 300, 400)
    const a = lonLatToWorld(ref.lon, ref.lat, z), b = lonLatToWorld(p.lon, p.lat, z)
    const mpp = metresPerPixel(ref.lat, z)
    // 0,2%-dən az fərq (400 m-də enliyin dəyişməsi + ellipsoid/sfera fərqi)
    close((b.x - a.x) * mpp, 300, 300 * 0.004)
    close(-(b.y - a.y) * mpp, 400, 400 * 0.004)
  })
})

describe('yerli müstəvi və sahə', () => {
  it('bir dərəcənin uzunluğu (WGS84)', () => {
    close(metresPerDegree(0).lat, 110574.3, 1)
    close(metresPerDegree(0).lon, 111319.5, 1)
    close(metresPerDegree(45).lat, 111131.8, 1)
    close(metresPerDegree(45).lon, 78846.8, 1)
  })
  it('kvadratın sahəsi, perimetri, ən uzun ölçüsü', () => {
    const sq = [[0, 0], [10, 0], [10, 10], [0, 10]]
    expect(ringAreaM2(sq)).toBe(100)
    expect(ringAreaM2(sq.slice().reverse())).toBe(-100)
    expect(ringPerimeter(sq)).toBe(40)
    close(ringMaxSpan(sq), Math.hypot(10, 10), 1e-12)
  })
  it('toLocalMetres: ekvatorda 0,001° × 0,001° ≈ 12 309 m²', () => {
    const ref = { lon: 0, lat: 0 }
    const r = toLocalMetres([[0, 0], [0.001, 0], [0.001, 0.001], [0, 0.001]], ref)
    close(Math.abs(ringAreaM2(r)), 110.5743 * 111.3195, 2)
    const back = offsetLonLat(ref, r[2][0], r[2][1])
    close(back.lon, 0.001, 1e-12)
    close(back.lat, 0.001, 1e-12)
  })
  it('simplifyRing düz xətt üzərindəki nöqtələri atır, küncləri saxlayır', () => {
    const ring = [[0, 0], [5, 0.01], [10, 0], [10, 5], [10, 10], [5, 10], [0, 10], [0, 0]]
    const s = simplifyRing(ring, 0.5)
    expect(s[0]).toEqual(s[s.length - 1])
    expect(s.length - 1).toBe(4)
    expect(Math.abs(ringAreaM2(s.slice(0, -1)))).toBe(100)
  })
  it('rotateMetres saat əqrəbi istiqamətində: şimal 90° → şərq', () => {
    const [x, y] = rotateMetres([0, 100], 90)
    close(x, 100, 1e-9)
    close(y, 0, 1e-9)
  })
  it('ringToPath: 100 m şərq, 2 m/piksel → 50 piksel sağa; şimal yuxarıdır', () => {
    const d = ringToPath([[0, 0], [100, 0], [0, 100]], 200, 200, 2)
    expect(d).toBe('M200.0 200.0L250.0 200.0L200.0 150.0Z')
  })
  it('futbol meydanı 105 × 68 m', () => {
    expect(PITCH_AREA).toBe(7140)
    expect(pitchesFor(7140 * 3)).toBe(3)
  })
})

describe('kafellər, sığdırma, miqyas xətti', () => {
  it('visibleTiles ekranı örtür, kafellər tam ədəddir', () => {
    const tiles = visibleTiles(49.85, 40.37, 16, 390, 420)
    expect(tiles.length).toBeGreaterThanOrEqual(4)
    expect(tiles.length).toBeLessThanOrEqual(12)
    for (const t of tiles) {
      expect(Number.isInteger(t.x) && Number.isInteger(t.y)).toBe(true)
      expect(t.left).toBeLessThan(390)
      expect(t.left + TILE).toBeGreaterThan(0)
    }
  })
  it('fitView konturu ekrana sığdırır və mümkün qədər yaxındır', () => {
    const rings = OUTLINE.shapes.haram.rings
    for (const [w, h, lat] of [[390, 420, 40.37], [900, 600, 55.75], [360, 360, 21.42]]) {
      const anchor = { lon: 10, lat }
      const v = fitView(rings, anchor, 0, w, h)
      const b = ringsBBox(rings, 0)
      const mpp = metresPerPixel(lat, v.z)
      expect(b.w / mpp).toBeLessThanOrEqual(w)
      expect(b.h / mpp).toBeLessThanOrEqual(h)
      // bir zum yaxında artıq sığmır
      expect(Math.max(b.w / (w * 0.84), b.h / (h * 0.84)) * 2).toBeGreaterThan(metresPerPixel(lat, v.z + 1) * 1.999)
    }
  })
  it('niceScale 1-2-5 sırası', () => {
    expect(niceScale(1, 120)).toEqual({ m: 100, px: 100 })
    expect(niceScale(5, 120).m).toBe(500)
    expect(niceScale(3, 120).m).toBe(200)
  })
})

describe('haramOutline.json — OSM mənbəyi', () => {
  it('mənbə qeydi: ODbL, atribusiya, OSM id-ləri, tarix', () => {
    const s = OUTLINE.source
    expect(s.attribution).toBe('© OpenStreetMap contributors')
    expect(s.licence).toMatch(/ODbL/)
    expect(s.fetched).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(s.elements.map(e => `${e.type}/${e.id}`)).toEqual(['relation/11321727', 'relation/12792656', 'way/103914569'])
    for (const e of s.elements) {
      expect(e.version).toBeGreaterThan(0)
      expect(e.url).toBe(`https://www.openstreetmap.org/${e.type}/${e.id}`)
    }
    expect(fs.existsSync('scripts/build-haram-outline.mjs')).toBe(true)
  })
  it('fayl kiçikdir (< 12 KB)', () => {
    expect(fs.statSync('src/data/haramOutline.json').size).toBeLessThan(12 * 1024)
  })
  it('sadələşdirilmiş konturun sahəsi OSM sahəsindən 1%-dən az fərqlənir', () => {
    for (const k of ['haram', 'mataf', 'kaaba']) {
      const sh = OUTLINE.shapes[k]
      const simp = sh.rings.reduce((a, r) => a + Math.abs(ringAreaM2(r)), 0)
      close(simp / sh.areaM2, 1, 0.01)
    }
  })
  it('Kəbə istinad nöqtəsindədir, Mətaf Kəbəni əhatə edir; Kəbənin sahəsi saytdakı «tərəfləri 10–13 m» ilə uyğundur', () => {
    const inside = ([px, py], poly) => {
      let c = false
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j]
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c
      }
      return c
    }
    expect(inside([0, 0], OUTLINE.shapes.kaaba.rings[0])).toBe(true)
    expect(inside([0, 0], OUTLINE.shapes.mataf.rings[0])).toBe(true)
    const ka = OUTLINE.shapes.kaaba.areaM2
    expect(ka).toBeGreaterThanOrEqual(100)
    expect(ka).toBeLessThanOrEqual(169)
    expect(fs.readFileSync('src/data/kaabaHistory.js', 'utf8')).toContain('sides of about 10–13 m')
  })
  it('Məscidül-Haram: 3 halqa, sahə 0,2–0,5 km², ən uzun ölçü 0,8–1,5 km', () => {
    const sh = OUTLINE.shapes.haram
    expect(sh.rings.length).toBe(3)
    expect(sh.areaM2).toBeGreaterThan(200000)
    expect(sh.areaM2).toBeLessThan(500000)
    const st = outlineStats(sh.rings)
    expect(st.span).toBeGreaterThan(800)
    expect(st.span).toBeLessThan(1500)
    expect(st.far).toBeLessThanOrEqual(st.span)
  })
})

describe('mətnlər, yerlər, marşrut', () => {
  it('5 dildə eyni açarlar; funksiyalar NaN/undefined vermir', () => {
    const keys = Object.keys(HS_T.en).sort()
    for (const l of LANGS) {
      expect(Object.keys(HS_T[l]).sort()).toEqual(keys)
      const t = HS_T[l]
      for (const s of [t.myCity('X'), t.rotValue('15'), t.status('X'), t.statusRot('15'), t.metres('100'), t.area('1', '2'), t.pitches('43', 43), t.pitches('2,5', 2.5), t.pitchNote('7140')]) {
        expect(s).not.toMatch(/undefined|NaN/)
      }
    }
  })
  it('rus dilində «около N …» hal forması', () => {
    const p = HS_T.ru.pitches
    expect(p('43', 43)).toBe('около 43 футбольных полей')
    expect(p('21', 21)).toBe('около 21 футбольного поля')
    expect(p('11', 11)).toBe('около 11 футбольных полей')
    expect(p('2,5', 2.5)).toBe('около 2,5 футбольного поля')
  })
  it('hazır yerlərin koordinatları ağlabatandır və OSM obyektinə istinad edir', () => {
    expect(HS_PRESETS.map(p => p.id)).toEqual(['baku', 'istanbul', 'moscow', 'london', 'makkah'])
    for (const p of HS_PRESETS) {
      expect(p.osm).toMatch(/^(way|relation|node)\/\d+$/)
      for (const l of LANGS) expect(p.label[l]).toBeTruthy()
    }
    const mk = HS_PRESETS.find(p => p.id === 'makkah')
    close(mk.lat, 21.4225, 0.001)
    close(mk.lon, 39.8262, 0.001)
  })
  it('mənbələr OSM və IFAB-dır', () => {
    expect(HS_SOURCES.every(s => /^https:\/\/www\.(openstreetmap\.org|theifab\.com)\//.test(s.url))).toBe(true)
  })
  it('marşrut, meta, naviqasiya, ikon, əlaqələr', async () => {
    expect(PAGES.find(p => p.key === 'haramscale')?.path).toBe('haram-scale')
    for (const l of LANGS) {
      expect(META.haramscale[l].t.length).toBeGreaterThan(20)
      expect(META.haramscale[l].d.length).toBeGreaterThan(80)
    }
    const { NAV_GROUPS } = await import('../../src/data/navigation.js')
    const hajj = NAV_GROUPS.find(g => g.items.some(i => i.key === 'makkahthennow'))
    expect(hajj.items.some(i => i.key === 'haramscale')).toBe(true)
    expect(fs.readFileSync('src/components/Icon.jsx', 'utf8')).toMatch(/\n {2}haramscale: /)
    expect(fs.readFileSync('src/pages/HolyPlacesPage.jsx', 'utf8')).toContain("to: 'haramscale'")
    expect(fs.readFileSync('src/pages/MakkahThenNowPage.jsx', 'utf8')).toContain("page: 'haramscale'")
    expect(fs.readFileSync('src/App.jsx', 'utf8')).toContain("case 'haramscale'")
  })
})

describe('SSR', () => {
  beforeAll(() => { globalThis.React = React })
  it('prerender: çərçivə və idarə düymələri var, kafel/kontur yoxdur (mount-dan sonra), boş role="alert" yoxdur', async () => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/HaramScalePage.jsx')
    const html = renderToString(h(MemoryRouter, { initialEntries: ['/en/haram-scale'] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
    expect(html).toContain('data-testid="hs-map"')
    expect(html).toContain('data-testid="hs-rot"')
    expect(html).toContain('© OpenStreetMap contributors')
    expect(html).not.toContain('data-testid="hs-tile"')
    expect(html).not.toContain('data-testid="hs-outline"')
    expect(html).not.toContain('role="alert"')
    expect(html).not.toMatch(/NaN|undefined/)
  })
})
