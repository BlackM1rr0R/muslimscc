// /mosque-lamp: mətn quruluşu (5 dil), hər iddianın mənbəsi, ayə mətni saytın nəşrindən hərfi-hərfinə (generator),
// Nur ayəsi yalnız muzey qeydi deyən lampada, lampanın həndəsəsi (simmetriya, səhnənin içində), addım qatları,
// yazıya bənzər xətlər deterministikdir, hədis/dərəcə yoxdur, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { ML_T } from '../../src/components/mosquelamp/mosqueLampText.js'
import {
  ML_SRC, ML_STEPS, ML_STEP_IDS, ML_BLAZONS, ML_LAMPS, ML_FACTS, ML_REFS, ML_LIGHT_VERSE, ML_LIGHT_VERSE_LAMPS, mlSrcList,
} from '../../src/data/mosquelamp.js'
import { ML_AR } from '../../src/data/mosquelampAyahs.gen.js'
import {
  VIEW, CX, START, SEGS, BASE_Y, LOOPS, ROUNDELS, NECK_SCRIPT, lampPath, radiusAt, ringPoint, rng, scriptStrokes,
  lightSpots, layersFor, clampStep, STEP_COUNT, FLAME, OIL_Y,
} from '../../src/components/mosquelamp/lampGeom.js'
import { BLAZON_SHAPES } from '../../src/components/mosquelamp/LampArt.jsx'
import { displayAyah } from '../../src/utils/quranText.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o('X', 2))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])
const read = (ed) => JSON.parse(fs.readFileSync(`seo-data/quran/${ed}.json`, 'utf8'))
const at = (d, r) => { const [s, a] = r.split(':').map(Number); return d.ayahs[s - 1][a - 1] }
const EDITION = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(ML_T.az)
    for (const l of LANGS) {
      expect(shape(ML_T[l]), l).toEqual(ref)
      for (const s of strings(ML_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('addım, nişan, lampa və fakt mətnləri məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = ML_T[l]
      expect(Object.keys(t.steps)).toEqual(ML_STEP_IDS)
      expect(Object.keys(t.status)).toEqual(ML_STEP_IDS)
      expect(Object.keys(t.blazons).sort()).toEqual(ML_BLAZONS.map(b => b.id).sort())
      expect(Object.keys(t.lamps).sort()).toEqual(ML_LAMPS.map(x => x.id).sort())
      expect(Object.keys(t.facts).sort()).toEqual(ML_FACTS.map(x => x.id).sort())
      expect(t.stepOf(2, 5)).toMatch(/2/)
      expect(t.invNo('17.190.991')).toContain('17.190.991')
    }
  })
  it('ərəbcə mətndə latın hərfi yoxdur; azərbaycanca mətndə türkcə apostrof şəkilçisi yoxdur', () => {
    for (const s of strings(ML_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of strings(ML_T.az)) expect(s, s).not.toMatch(/\p{L}'(ın|in|un|ün|a|e|da|de)\b/u)
  })
  it('hədis, dərəcə və fiqh hökmü yoxdur; ﷺ tələb edən ad işlənmir', () => {
    const all = LANGS.flatMap(l => strings(ML_T[l])).join('\n')
    expect(all).not.toMatch(/hadith|hədis|хадис|hadis|حديث|sahih|səhih|сахих|صحيح|daif|zəif|ضعيف|Albani|الألباني/i)
    expect(all).not.toMatch(/\b(halal|haram|məkruh|mekruh|makruh)\b|حرام|حلال|مكروه/i)
    expect(all).not.toMatch(/Peyğəmbər|Prophet|Пророк|Peygamber|النبي/)
  })
})

describe('mənbələr — hər iddianın mənbəsi var', () => {
  const ids = Object.keys(ML_SRC)
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir', () => {
    const used = new Set(['vamHasan', 'wLamp']) // Nur ayəsi bloku
    for (const list of [ML_STEPS, ML_BLAZONS, ML_LAMPS, ML_FACTS]) {
      for (const x of list) {
        expect(x.src.length, x.id).toBeGreaterThan(0)
        for (const s of x.src) { expect(ids, `${x.id} → ${s}`).toContain(s); used.add(s) }
        expect(mlSrcList(x.src)).toHaveLength(x.src.length)
      }
    }
    expect([...used].sort()).toEqual([...ids].sort())
  })
  it('URL-lər https: yalnız muzey qeydi, Met essesi və ensiklopediya; ad ingiliscədir', () => {
    for (const s of Object.values(ML_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(www\.metmuseum\.org\/(art\/collection\/search\/\d+|essays\/[a-z-]+)|collections\.vam\.ac\.uk\/item\/O\d+\/|en\.wikipedia\.org\/wiki\/)/)
      expect(s.lang).toBe('en')
      expect(s.label.length).toBeGreaterThan(5)
    }
  })
  it('muzey lampası: öz qeydinə istinad; inventar nömrəsi mənbə adında; xronoloji sıra', () => {
    for (const l of ML_LAMPS) {
      const own = l.src.map(id => ML_SRC[id]).find(s => s.label.includes(l.no))
      expect(own, l.id).toBeTruthy()
      expect(own.url).toContain(l.museum === 'met' ? 'metmuseum.org/art/collection' : 'collections.vam.ac.uk')
    }
    const years = ML_LAMPS.map(l => l.from)
    expect([...years].sort((a, b) => a - b)).toEqual(years)
    for (const y of years) { expect(y).toBeGreaterThanOrEqual(1250); expect(y).toBeLessThanOrEqual(1517) }
  })
  it('nişanın lampası mövcuddur', () => {
    for (const b of ML_BLAZONS) expect(ML_LAMPS.map(l => l.id), b.id).toContain(b.lamp)
  })
})

describe('ayələr — saytın Quran mətni, hərfi-hərfinə', () => {
  const uth = read('quran-uthmani')
  it('Nur ayəsi (24:35) yalnız muzey qeydi deyən lampada (V&A 323-1900 — Sultan Həsən)', () => {
    expect(ML_LIGHT_VERSE).toBe('24:35')
    expect(ML_LIGHT_VERSE_LAMPS).toEqual(['hasan'])
    expect(ML_LAMPS.find(l => l.id === 'hasan').no).toBe('323-1900')
    expect(ML_REFS[0]).toBe('24:35')
    expect([...ML_REFS].sort()).toEqual(['24:35', '24:36', '9:18'])
    expect(Object.keys(ML_AR).sort()).toEqual([...ML_REFS].sort())
  })
  it('ərəbcə = quran-uthmani + displayAyah', () => {
    for (const r of ML_REFS) {
      const [s, a] = r.split(':').map(Number)
      expect(ML_AR[r], r).toBe(displayAyah(at(uth, r), s, a - 1))
    }
    expect(ML_AR['24:35']).toContain('مِصْبَاحٌ')
    expect(ML_AR['9:18']).toContain('مَسَٰجِدَ')
  })
  it('tərcümə faylları: eyni nəşrlər, hər istinad dolu; ərəbcə fayl yoxdur, əlavə dillər var', () => {
    for (const [lang, ed] of Object.entries(EDITION)) {
      const f = JSON.parse(fs.readFileSync(`public/data/mosquelamp-ayah/${lang}.json`, 'utf8'))
      const src = read(ed)
      expect(f.by).toBe(src.edition.name)
      for (const r of ML_REFS) expect(f.tr[r], `${lang} ${r}`).toBe(at(src, r))
    }
    expect(fs.existsSync('public/data/mosquelamp-ayah/de.json')).toBe(true)
    expect(fs.existsSync('public/data/mosquelamp-ayah/ar.json')).toBe(false)
  })
  it('mətnlərdə ayənin ərəbcəsi əl ilə yazılmayıb', () => {
    const all = LANGS.flatMap(l => strings(ML_T[l])).join('\n')
    expect(all).not.toMatch(/نُورُ|مِشْكَوٰة|مشكاة|زجاجة|كوكب دري/)
  })
})

describe('həndəsə — lampa', () => {
  const nums = (d) => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => +m[0])
  it('kontur qapalıdır, simmetrikdir və səhnənin içindədir', () => {
    const d = lampPath()
    expect(d.startsWith(`M${CX + START[0]} ${START[1]}`)).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    const n = nums(d)
    const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1)
    for (const x of xs) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(VIEW.w) }
    for (const y of ys) { expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(VIEW.h) }
    // hər x-in güzgü cütü var (cx ətrafında)
    const set = new Set(xs.map(x => Math.round((x - CX) * 100)))
    for (const v of set) expect(set.has(-v), `güzgü ${v}`).toBe(true)
  })
  it('profil: genişlənən boğaz, dar bel, kürəvi gövdə, ayaq', () => {
    const rim = radiusAt(START[1]), waist = radiusAt(170), body = Math.max(...[230, 240, 250, 260].map(radiusAt)), foot = radiusAt(BASE_Y)
    expect(rim).toBeCloseTo(70, 0)
    expect(waist).toBeLessThan(rim)
    expect(body).toBeGreaterThan(rim)
    expect(foot).toBeLessThan(body)
    expect(radiusAt(BASE_Y + 20)).toBe(0)
    expect(SEGS.at(-1).at(-1)[1]).toBe(BASE_Y)
  })
  it('halqa və medalyonlar lampanın üstündə, öndən baxışda sıxılır', () => {
    expect(ringPoint(0, 250).sx).toBe(1)
    expect(ringPoint(90, 250).front).toBe(false)
    expect(ringPoint(60, 134).sx).toBeCloseTo(0.5, 2)
    for (const l of LOOPS) expect(Math.abs(l.x - CX)).toBeLessThanOrEqual(radiusAt(l.y) + 5.01)
    for (const r of ROUNDELS) { expect(r.front).toBe(true); expect(Math.abs(r.x - CX)).toBeLessThan(radiusAt(r.y)) }
    // fitil və alov lampanın içində
    expect(radiusAt(FLAME.base - FLAME.h)).toBeGreaterThan(10)
    expect(OIL_Y).toBeGreaterThan(FLAME.base)
  })
  it('yazıya bənzər xətlər deterministikdir, zolaqda qalır və medalyonların yerini boş saxlayır', () => {
    const a = scriptStrokes(100, 300, 150, 30, 5), b = scriptStrokes(100, 300, 150, 30, 5)
    expect(a).toBe(b)
    expect(a).not.toBe(scriptStrokes(100, 300, 150, 30, 6))
    const r1 = rng(3), r2 = rng(3)
    for (let i = 0; i < 5; i++) expect(r1()).toBe(r2())
    const holed = scriptStrokes(100, 300, 150, 30, 5, [[180, 220]])
    const xsInHole = [...holed.matchAll(/M(-?\d+(?:\.\d+)?) /g)].map(m => +m[1]).filter(x => x > 181 && x < 220)
    expect(xsInHole).toEqual([])
    expect(NECK_SCRIPT.length).toBeGreaterThan(50)
  })
  it('işıq ləkələri səhnənin içində, sol-sağ cüt', () => {
    const s = lightSpots()
    for (const p of s) {
      expect(p.cx - p.rx).toBeGreaterThanOrEqual(0); expect(p.cx + p.rx).toBeLessThanOrEqual(VIEW.w)
      expect(p.cy - p.ry).toBeGreaterThanOrEqual(0); expect(p.cy + p.ry).toBeLessThanOrEqual(VIEW.h)
      expect(['warm', 'blue', 'red', 'gold']).toContain(p.tone)
    }
    const side = s.filter(p => p.cx !== CX)
    expect(side.filter(p => p.cx < CX)).toHaveLength(side.filter(p => p.cx > CX).length)
  })
  it('addım qatları: hər addım bir qat əlavə edir; yanmış vəziyyət — son addım', () => {
    expect(STEP_COUNT).toBe(ML_STEPS.length)
    const order = ['glass', 'gold', 'enamel', 'fired']
    for (let i = 0; i < STEP_COUNT; i++) {
      const L = layersFor(i)
      order.forEach((k, j) => expect(L[k], `${i} ${k}`).toBe(i >= j))
      expect(L.lit).toBe(i === STEP_COUNT - 1)
      expect(L.kiln).toBe(ML_STEP_IDS[i] === 'fire')
      expect(layersFor(i, false).lit).toBe(false)
      expect(layersFor(i, true).lit).toBe(i === STEP_COUNT - 1)
    }
    expect(clampStep(-3)).toBe(0); expect(clampStep(99)).toBe(STEP_COUNT - 1)
  })
  it('hər nişanın şəkli var', () => {
    for (const b of ML_BLAZONS) expect(typeof BLAZON_SHAPES[b.id], b.id).toBe('function')
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/mosque-lamp', 'en'], ['/ar/mosque-lamp', 'ar']]) {
    it(`${lang}: birinci addım, 5 addım, 4 nişan, 10 lampa, Nur ayəsi saytın mətni, mənbələr lang ilə`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: MosqueLampPage } = await import('../../src/pages/MosqueLampPage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(MosqueLampPage, { setPage: () => {} }))))
      expect((html.match(/data-testid="ml-step"/g) || []).length).toBe(ML_STEPS.length)
      expect((html.match(/data-testid="ml-blazon"/g) || []).length).toBe(ML_BLAZONS.length)
      expect((html.match(/data-testid="ml-lamp"/g) || []).length).toBe(ML_LAMPS.length)
      expect(html).toContain('data-testid="ml-art" data-step="blow" data-lit="off" data-blazon="napkin"')
      expect(html).toContain('data-testid="ml-panel" data-step="blow"')
      expect(html).toMatch(/aria-pressed="false" data-testid="ml-light"/)
      expect(html).not.toMatch(/class="ml-svg [^"]*is-lit/)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="ml-reduced"')
      expect(html).toContain(ML_AR['24:35'])
      for (const s of Object.values(ML_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).toMatch(/<bdi lang="en">V&amp;A 323-1900 — Lamp of Sultan Hasan<\/bdi>/)
      expect(html).not.toMatch(/<img|https?:\/\/[^"]*\.(png|jpe?g|webp|svg)/)
      if (lang === 'ar') expect(html).not.toContain('kh-ayah__tr')
    })
  }
})
