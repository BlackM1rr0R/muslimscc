// Nəvəvinin 40 hədisi — tərcümə, başlıq, faydalar, dərəcə YALNIZ HadeethEnc.com-dan (sahibin qərarı, 2026-12-11):
// src/data/nawawi40.js avtomatik yaradılır (scripts/build-nawawi40.mjs), əl ilə yazılmış tərcümə / fayda yoxdur.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { NAWAWI_40, NAWAWI_SOURCES, NAWAWI_INTRO, NAWAWI_HE_VERSION } from '../../src/data/nawawi40.js'
import { NAWAWI_BASE } from '../../src/data/nawawi40Base.js'

const ROOT = path.resolve(import.meta.dirname, '../..')
const TR = ['az', 'en', 'ru', 'tr']

describe('Nəvəvinin 40 hədisi — HadeethEnc', () => {
  it('fayl generatordandır; əsas (ərəb mətni, mənbə, id) ayrıca faylda', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/data/nawawi40.js'), 'utf8')
    expect(src.startsWith('// Avtomatik yaradılır: node scripts/build-nawawi40.mjs')).toBe(true)
    expect(NAWAWI_40).toHaveLength(42)
    expect(NAWAWI_40.map((h) => h.n)).toEqual(NAWAWI_BASE.map((b) => b.n))
    for (const k of TR) expect(NAWAWI_HE_VERSION[k], k).toMatch(/^\d+(\.\d+)+$/)
  })

  it('hər hədis: HadeethEnc id, ərəbcə başlıq / dərəcə / faydalar; tərcümə olan dildə başlıq və mətn birlikdə', () => {
    for (const h of NAWAWI_40) {
      expect(h.he, `#${h.n}`).toMatch(/^\d+$/)
      expect(h.ar.length, `#${h.n}`).toBeGreaterThan(20)
      expect(h.title.ar, `#${h.n}`).toBeTruthy()
      expect(h.grade.ar, `#${h.n}`).toBeTruthy()
      expect(Array.isArray(h.benefits.ar) && h.benefits.ar.length > 0, `#${h.n}`).toBe(true)
      for (const l of [...TR, 'ar']) expect(h.src[l], `#${h.n} src ${l}`).toBeTruthy()
      for (const l of TR) {
        // tərcümə yoxdursa (məs. az #14) — heç bir HE sahəsi yazılmır, səhifə yalnız ərəbcəni göstərir
        expect(Boolean(h.text[l]), `#${h.n} ${l}`).toBe(Boolean(h.title[l]))
        if (h.benefits[l]) expect(h.text[l], `#${h.n} ${l}`).toBeTruthy()
      }
      // ingilis, rus, türk — HadeethEnc-də 42-si də var
      for (const l of ['en', 'ru', 'tr']) expect(h.text[l], `#${h.n} ${l}`).toBeTruthy()
    }
  })

  it('mənbələr siyahısı HadeethEnc-i göstərir, hadith-api tərcümə nəşrinə istinad yoxdur', () => {
    expect(NAWAWI_SOURCES.some((s) => /hadeethenc\.com/.test(s.url))).toBe(true)
    const all = JSON.stringify([NAWAWI_SOURCES, NAWAWI_INTRO])
    expect(all).not.toMatch(/eng-nawawi|Ibn Daqiq|Ibn Uthaymin/)
    for (const l of [...TR, 'ar']) expect(NAWAWI_INTRO[l], l).toMatch(/HadeethEnc\.com/)
  })
})
