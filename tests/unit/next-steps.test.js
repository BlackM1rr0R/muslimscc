// "Növbəti addım" zolağı (src/data/nextSteps.js) — hər səhifə nəsə alır, keçidlər mövcuddur,
// öz əlaqəli siyahısı olan səhifədə təkrar yoxdur, statik blok (seo-body.mjs) eyni keçidləri yazır.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { PAGES, INDEXABLE, pathFor } from '../../src/seo/routes.js'
import { navLabel } from '../../src/data/navigation.js'
import { NEXT_STEPS, NO_NEXT, OWN_RELATED, POPULAR_PAGES, nextStepsFor } from '../../src/data/nextSteps.js'
import { nextStepsHtml, staticBodyFor } from '../../scripts/seo-body.mjs'

const KEYS = new Set(PAGES.map(p => p.key))
const ROOT = path.resolve(__dirname, '..', '..')

describe('nextStepsFor', () => {
  it('NO_NEXT və OWN_RELATED olmayan hər səhifəyə 3 keçid verir', () => {
    for (const p of PAGES) {
      if (NO_NEXT.has(p.key) || OWN_RELATED.has(p.key)) continue
      expect(nextStepsFor(p.key), p.key).toHaveLength(3)
    }
  })

  it('ana səhifə, giriş, admin, hüquqi və öz siyahısı olan səhifədə boşdur', () => {
    for (const k of ['home', 'login', 'signup', 'account', 'admin', 'privacy', 'terms', 'licenses', 'notfound']) {
      expect(nextStepsFor(k), k).toEqual([])
    }
    for (const k of OWN_RELATED) expect(nextStepsFor(k), k).toEqual([])
    expect(nextStepsFor('yoxdur')).toEqual([])
  })

  it('keçidlər mövcud, adı olan, özündən fərqli, təkrarsız səhifələrdir', () => {
    for (const p of PAGES) {
      const list = nextStepsFor(p.key)
      expect(new Set(list).size, p.key).toBe(list.length)
      for (const k of list) {
        expect(KEYS.has(k), `${p.key} → ${k}`).toBe(true)
        expect(k).not.toBe(p.key)
        expect(NO_NEXT.has(k), `${p.key} → ${k}`).toBe(false)
        for (const lang of ['az', 'en', 'ru', 'ar', 'tr']) expect(navLabel(k, lang), `${k} ${lang}`).not.toBe('')
      }
    }
  })

  it('əl ilə seçilmiş siyahı: açarlar mövcuddur və ölü (gizlədilmiş) giriş yoxdur', () => {
    for (const [k, list] of Object.entries(NEXT_STEPS)) {
      expect(KEYS.has(k), k).toBe(true)
      expect(NO_NEXT.has(k) || OWN_RELATED.has(k), k).toBe(false)
      expect(list.length, k).toBe(3)
    }
    // Əvvəl heç bir keçidi olmayan səhifələr
    expect(nextStepsFor('ramadanprep')).toEqual(['ramadan', 'lastten', 'calendar'])
    expect(nextStepsFor('waking')).toEqual(['bedtime', 'hisn', 'prayer'])
    expect(nextStepsFor('yearbook')).toEqual(['analytics', 'tracker', 'muhasabah'])
  })

  it('POPULAR_PAGES — mövcud indekslənən səhifələr', () => {
    const idx = new Set(INDEXABLE.map(p => p.key))
    for (const k of POPULAR_PAGES) expect(idx.has(k), k).toBe(true)
  })
})

// App.jsx: case 'key': return <XPage → const XPage = lazy(() => import('./pages/XPage'))
function pageFiles() {
  const app = fs.readFileSync(path.join(ROOT, 'src', 'App.jsx'), 'utf8')
  const imp = {}
  for (const m of app.matchAll(/const (\w+) = \w+\(\(\) => import\('\.\/([^']+)'\)/g)) imp[m[1]] = m[2]
  const out = {}
  for (const m of app.matchAll(/case '(\w+)':\s*return <(\w+)/g)) {
    const rel = imp[m[2]]
    if (!rel) continue
    const file = ['.jsx', '.js'].map(ext => path.join(ROOT, 'src', rel + ext)).find(f => fs.existsSync(f))
    if (file) out[m[1]] = file
  }
  return out
}

describe('OWN_RELATED — səhifə faylları ilə uyğunluq', () => {
  it('RelatedLinks / HeritageShell / CraftPage / S3Page çəkən hər səhifə OWN_RELATED-dədir (zolaq təkrarlanmır)', () => {
    const files = pageFiles()
    expect(Object.keys(files).length).toBeGreaterThan(100)
    const missing = Object.entries(files)
      .filter(([, f]) => /RelatedLinks|HeritageShell|CraftPage|S3Page/.test(fs.readFileSync(f, 'utf8')))
      .map(([k]) => k)
      .filter(k => !OWN_RELATED.has(k) && !NO_NEXT.has(k))
    expect(missing).toEqual([])
  })
})

describe('statik blok (seo-body.mjs)', () => {
  it('nextStepsHtml — həqiqi <a href> keçidləri, dilin yolları ilə', () => {
    const html = nextStepsHtml('hadith', 'en')
    expect(html).toContain('<nav class="seo-static__next"')
    for (const k of nextStepsFor('hadith')) expect(html).toContain(`href="${pathFor(k, 'en')}"`)
    expect(nextStepsHtml('home', 'az')).toBe('')
    expect(nextStepsHtml('quran', 'az')).toBe('') // öz siyahısı var
  })

  it('siyahı səhifəsinin statik blokuna yazılır, detal səhifəsinə yazılmır', () => {
    const list = staticBodyFor('hadith', 'ru')
    expect(list).toContain('seo-static__next')
    expect(list.endsWith('</main></div>')).toBe(true)
    expect(staticBodyFor('learn', 'az')).toContain('seo-static__next')
    expect(staticBodyFor('home', 'az')).not.toContain('seo-static__next')
  })
})
