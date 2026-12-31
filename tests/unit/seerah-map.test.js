// /seerah interaktiv xəritələri: mətnlərin mənbə ilə eyniliyi, addımların vaxtı, etiketlərin tərcüməsi, relyef faylları.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { SEERAH_MAPS, MAP_AYAHS } from '../../src/data/seerahMaps.js'
import { SEERAH_BY_ID } from '../../src/data/seerah.js'
import { SM_AR } from '../../src/data/seerahMapAyahs.gen.js'
import { MAP_T, MAP_WORDS, STEP_TITLES } from '../../src/components/seerah/mapText.js'
import { SEERAH_MAP_IDS, GRID } from '../../src/components/seerah/mapData.js'
import { FILMS, filmOf, stepSpan, timeOf, groupAt, dotAt, arrowAt, labelsAt, lightAt, arrowLine, WORLD, BEAT, VOICE } from '../../src/components/seerah/choreo.js'

const queue = createRequire(import.meta.url)('../../server/longfilm-queue.js')
const LANGS = ['az', 'en', 'ru', 'ar', 'tr']
const steps = Object.entries(SEERAH_MAPS).flatMap(([id, m]) => m.steps.map(s => ({ id, m, s })))
const name = ({ id, s }) => `${id}/${s.id}`

describe('mətn — yalnız yoxlanmış mənbədən, sözbəsöz', () => {
  it('təfsir sətirləri film növbəsi ilə hərfi-hərfinə eynidir, istinad uyğundur', () => {
    for (const x of steps) {
      const film = queue.byId(x.s.film)
      for (const l of x.s.lines) expect(film.tafsir.lines, name(x)).toContain(l)
      if (x.s.lines.length) expect(x.s.ref, name(x)).toBe(film.tafsir.ref)
    }
  })
  it('hadisə mətninin parçası seerah.js mətninin alt-sətridir (az, ru, ar, tr)', () => {
    for (const x of steps) for (const [l, t] of Object.entries(x.s.part || {})) expect(SEERAH_BY_ID[x.m.event].text[l], `${name(x)} ${l}`).toContain(t)
  })
  it('hər addımın hər dildə mətni var', () => {
    for (const x of steps) for (const l of LANGS) {
      expect(!!x.s.ayah || (l === 'en' ? x.s.lines.length > 0 : !!x.s.part?.[l]), `${name(x)} ${l}`).toBe(true)
      expect(STEP_TITLES[x.id][x.s.id][l], `${name(x)} ${l}`).toBeTruthy()
    }
  })
  it('ayələr: ərəbcə və tərcümə faylları saytın Quran nəşri ilə eynidir', () => {
    const ed = { az: 'az.mammadaliyev', en: 'en.asad', ru: 'ru.kuliev', tr: 'tr.diyanet' }
    for (const [l, e] of Object.entries(ed)) {
      const src = JSON.parse(fs.readFileSync(`seo-data/quran/${e}.json`, 'utf8')), out = JSON.parse(fs.readFileSync(`public/data/seerah-map/ayah-${l}.json`, 'utf8'))
      for (const r of MAP_AYAHS) { const [s, a] = r.split(':').map(Number); expect(out.tr[r], `${l} ${r}`).toBe(src.ayahs[s - 1][a - 1]) }
    }
    for (const r of MAP_AYAHS) expect(SM_AR[r]?.length, r).toBeGreaterThan(20)
  })
  it('film xəritələrinin hər etiketi 5 dildə var', () => {
    for (const f of Object.keys(FILMS).map(filmOf)) for (const t of [...f.labels.map(l => l.text), ...f.groups.flatMap(g => g.labels.map(l => l.text))]) {
      for (const l of LANGS) expect(MAP_WORDS[t]?.[l], `${f.id} "${t}" ${l}`).toBeTruthy()
    }
  })
  it('interfeys yazıları 5 dildə eyni açarlarla', () => {
    for (const l of LANGS) expect(Object.keys(MAP_T[l]).sort(), l).toEqual(Object.keys(MAP_T.en).sort())
  })
})

describe('xoreoqrafiya', () => {
  const map = FILMS['l3-123']
  it('vaxt ifadələri; naməlum beat — xəta', () => {
    const i = map.beats.indexOf('enemy')
    expect(timeOf(map, 'enemy')).toBe(VOICE + i * BEAT)
    expect(timeOf(map, 'enemy+0.6')).toBeCloseTo(VOICE + i * BEAT + 0.6)
    expect(timeOf(map, 'enemy%0.5')).toBeCloseTo(VOICE + (i + 0.5) * BEAT)
    expect(timeOf(map, 'outro')).toBe(VOICE + map.beats.length * BEAT)
    expect(() => timeOf(map, 'yoxdur')).toThrow()
  })
  it('hər addım irəli gedir; view və still aralıqdadır', () => {
    for (const x of steps) {
      const { t0, t1, still } = stepSpan(x.s)
      expect(t1 - t0, name(x)).toBeGreaterThan(1)
      expect(still >= t0 && still <= t1, name(x)).toBe(true)
      const [vx, vy, w] = x.s.view
      expect(vx > 0 && vx < WORLD.w && vy > 0 && vy < WORLD.h && w > 800 && w < WORLD.w, name(x)).toBe(true)
      for (const h of [...(x.s.hide || []), ...x.m.below]) expect(filmOf(x.s.film).groups.some(g => g.id === h), `${name(x)} ${h}`).toBe(true)
    }
  })
  it('Bədr: Qüreyş dəstəsi cənubdan quyulara doğru gəlir, sonda görünmür', () => {
    const f = filmOf('l3-123'), g = f.groups.find(q => q.id === 'quraysh')
    expect(groupAt(g, f.T('enemy')).y).toBeGreaterThan(groupAt(g, f.T('victory')).y)
    expect(groupAt(g, f.T('lesson%0.6')).a).toBe(0)
    expect(lightAt(f, 0)).toBe(2)
    expect(lightAt(f, f.T('place'))).toBe(0)
  })
  it('nöqtələr deterministikdir və xəritədən kənara çıxmır', () => {
    for (const x of steps) {
      const f = filmOf(x.s.film), { t0, t1 } = stepSpan(x.s)
      for (const t of [t0, (t0 + t1) / 2, t1]) for (const g of f.groups) {
        const s = groupAt(g, t)
        if ((s.a ?? 1) < 0.05) continue
        for (let k = 0; k < g.offs.length; k++) {
          const [a, b] = dotAt(g, s, k)
          expect(a > 0 && a < WORLD.w && b > 0 && b < WORLD.h, `${name(x)} ${g.id}`).toBe(true)
          expect(dotAt(g, s, k)).toEqual([a, b])
        }
      }
    }
  })
  it('Uhud: say min nəfərdən yeddi yüzə keçir (Şövtdə üçdə biri qayıdır)', () => {
    const f = filmOf('l3-121'), at = (t) => labelsAt(f, f.T(t)).map(l => l.text)
    expect(at('march%0.5')).toContain('Muslims · a thousand')
    expect(at('shawt%0.8')).toEqual(expect.arrayContaining(['Muslims · seven hundred', 'a third of the army']))
  })
  it('ox: başlanğıcda yox, sonda tam; əyri uc nöqtələrdən keçir', () => {
    const a = filmOf('l3-123').arrows[0]
    expect(arrowAt(a, a.t0 - 1).op).toBe(0)
    expect(arrowAt(a, a.t1)).toEqual({ k: 1, op: 1 })
    const p = [[0, 0], [10, 5], [20, 0]], l = arrowLine(p)
    expect(l[0]).toEqual([0, 0]); expect(l[l.length - 1]).toEqual([20, 0])
  })
})

describe('relyef faylları', () => {
  it('şəkil ≤ 350 KB, önizləmə ≤ 40 KB, hündürlük cədvəli tamdır', () => {
    for (const id of SEERAH_MAP_IDS) {
      expect(fs.statSync(`public/images/seerah-map/${id}.webp`).size).toBeLessThan(350 * 1024)
      expect(fs.statSync(`public/images/seerah-map/${id}-sm.webp`).size).toBeLessThan(40 * 1024)
      const h = JSON.parse(fs.readFileSync(`public/data/seerah-map/${id}-h.json`, 'utf8'))
      expect(Buffer.from(h.h, 'base64').length).toBe(GRID.nx * GRID.ny)
    }
  })
})
