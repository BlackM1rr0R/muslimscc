// Əlavə dillərin lüğəti — ilk render üçün kiçik hissələr (scripts/ui-dict-split.mjs, src/i18n/load.js → applyUiDictBoot)
import { describe, it, expect, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { dictPlan, splitDict, pageModuleNames } from '../../scripts/ui-dict-split.mjs'
import { stringsInSource } from '../../scripts/extract-ui-strings.mjs'
import { NOINDEX_KEYS } from '../../src/seo/routes.js'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const de = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/de.json'), 'utf8'))
const inDict = (file) => stringsInSource(fs.readFileSync(path.join(ROOT, file), 'utf8')).filter((s) => typeof de[s] === 'string' && de[s])

describe('ui-dict-split — bölgü planı', () => {
  const plan = dictPlan(ROOT, new Set(['QuranPage', 'PrayerPage']))
  const parts = splitDict(de, plan)

  it('səhifə modulları App.jsx-dən; indekslənən səhifələrin modulu var', () => {
    const byKey = pageModuleNames(ROOT)
    expect(byKey.quran).toBe('QuranPage')
    expect(byKey.prayer).toBe('PrayerPage')
    expect(Object.keys(byKey).filter((k) => !NOINDEX_KEYS.has(k)).length).toBeGreaterThan(80)
  })

  it('qabıq: başlıq, menyu, footer yazıları; səhifə hissəsi qabığı təkrarlamır', () => {
    for (const f of ['src/components/Header.jsx', 'src/components/SideNav.jsx', 'src/components/Footer.jsx']) {
      for (const s of inDict(f)) expect(parts.shell[s], `${f}: ${s}`).toBe(de[s])
    }
    for (const o of Object.values(parts.pages)) for (const k of Object.keys(o)) expect(parts.shell[k]).toBeUndefined()
  })

  it('açılan səhifənin bütün yazıları qabıq + öz hissəsindədir', () => {
    for (const [mod, file] of [['QuranPage', 'src/pages/QuranPage.jsx'], ['PrayerPage', 'src/pages/PrayerPage.jsx']]) {
      const have = { ...parts.shell, ...parts.pages[mod] }
      for (const s of inDict(file)) expect(have[s], `${mod}: ${s}`).toBe(de[s])
    }
  })

  it('hissələr bütöv lüğətdən xeyli kiçikdir və yalnız lüğətdəki açarlardır', () => {
    const size = (o) => JSON.stringify(o).length
    expect(size(parts.shell) + size(parts.pages.QuranPage)).toBeLessThan(size(de) / 8)
    for (const o of [parts.shell, ...Object.values(parts.pages)]) for (const [k, v] of Object.entries(o)) expect(v).toBe(de[k])
  })
}, 120000)

describe('applyUiDictBoot — hissələrlə ilk render, sonra bütöv lüğət', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

  it('HTML-dəki hissələr qoyulur, açılış səhifəsi gözləmir, başqa səhifə bütöv lüğəti gözləyir', async () => {
    const sample = Object.keys(de).find((k) => k.length > 12 && !/\{\d\}/.test(k))
    vi.stubGlobal('document', { querySelectorAll: () => [{ href: 'http://x/assets/ui-de-shell-a.json' }, { href: 'http://x/assets/ui-de-QuranPage-b.json' }] })
    const fetch = vi.fn(async (u) => ({ ok: true, json: async () => (u.includes('shell') ? { Close: 'Schließen' } : { Surah: 'Sure' }) }))
    vi.stubGlobal('fetch', fetch)
    const { applyUiDictBoot, uiDictPending } = await import('../../src/i18n/load.js')
    const { txt, uiDictLang, setUiDict } = await import('../../src/utils/uiText.js')
    try {
      expect(await applyUiDictBoot('de')).toBe(true)
      expect(fetch).toHaveBeenCalledTimes(2)
      expect(uiDictLang()).toBe('de')
      expect(txt('Close')).toBe('Schließen')
      expect(uiDictPending('quran')).toBeNull()    // ilk soruşulan — açılış səhifəsi
      const wait = uiDictPending('prayer')          // başqa səhifə — bütöv lüğətin vədi
      if (wait) await wait
      expect(txt(sample)).toBe(de[sample])           // bütöv lüğət yerində qoyulub
      expect(uiDictPending('prayer')).toBeNull()
    } finally { setUiDict(null) }
  })

  it('hissə linki yoxdursa və ya hissə yüklənmirsə — bütöv lüğət (əvvəlki davranış)', async () => {
    vi.stubGlobal('document', { querySelectorAll: () => [{ href: 'http://x/assets/ui-de-shell-a.json' }] })
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })))
    const { applyUiDictBoot, uiDictPending } = await import('../../src/i18n/load.js')
    const { uiDictData, setUiDict } = await import('../../src/utils/uiText.js')
    try {
      expect(await applyUiDictBoot('de')).toBe(true)
      expect(Object.keys(uiDictData()).length).toBe(Object.keys(de).length)
      expect(uiDictPending('prayer')).toBeNull()
    } finally { setUiDict(null) }
  })

  it('əsas dildə heç nə yüklənmir', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('document', { querySelectorAll: () => [] })
    const { applyUiDictBoot } = await import('../../src/i18n/load.js')
    const { uiDictLang } = await import('../../src/utils/uiText.js')
    await applyUiDictBoot('az')
    expect(uiDictLang()).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
})
