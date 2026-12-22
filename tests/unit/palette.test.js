// Rəng palitrası + OLED: saxlama/tətbiq (utils/palette.js), index.html skripti və WCAG AA cədvəli
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import {
  PALETTES, PALETTE_KEY, OLED_KEY, PALETTE_SWATCH, PALETTE_EVENT,
  readPalette, readOled, setPalette, setOled, applyLook, themeColorFor,
} from '../../src/utils/palette.js'
import { PALETTE_IDS, contrastTable, contrast, loadThemes, resolve } from '../../scripts/palette-contrast.mjs'
import { isPreferenceKey } from '../../src/utils/syncMergers.js'

// Saxta <html> elementi və localStorage (vitest node mühitindədir)
function fakeRoot() {
  const attrs = {}
  return {
    attrs,
    setAttribute: (k, v) => { attrs[k] = String(v) },
    removeAttribute: (k) => { delete attrs[k] },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    hasAttribute: (k) => k in attrs,
  }
}
function fakeStorage(init = {}) {
  const m = { ...init }
  return {
    m,
    getItem: (k) => (k in m ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v) },
    removeItem: (k) => { delete m[k] },
  }
}

describe('utils/palette — saxlama və tətbiq', () => {
  let root, meta, events
  beforeEach(() => {
    root = fakeRoot()
    meta = { content: '#f7f5ef', setAttribute(k, v) { this[k] = v } }
    events = []
    globalThis.localStorage = fakeStorage()
    globalThis.document = { documentElement: root, querySelector: () => meta }
    globalThis.window = { dispatchEvent: (e) => events.push(e) }
    globalThis.CustomEvent = class { constructor(type, o) { this.type = type; this.detail = o?.detail } }
    globalThis.getComputedStyle = () => ({ getPropertyValue: (n) => (n === '--surface-0' ? (root.attrs['data-oled'] !== undefined && root.attrs['data-theme'] === 'dark' ? '#000000' : ' #f3f7fa') : '') })
  })
  afterEach(() => {
    delete globalThis.localStorage; delete globalThis.document; delete globalThis.window
    delete globalThis.CustomEvent; delete globalThis.getComputedStyle
  })

  it('standart — palitra yoxdur, OLED bağlı', () => {
    expect(readPalette()).toBe('')
    expect(readOled()).toBe(false)
  })

  it('palitra saxlanır, atribut qoyulur, hadisə göndərilir', () => {
    expect(setPalette('iznik')).toBe('iznik')
    expect(localStorage.getItem(PALETTE_KEY)).toBe('iznik')
    expect(root.getAttribute('data-palette')).toBe('iznik')
    expect(readPalette()).toBe('iznik')
    expect(events.at(-1).type).toBe(PALETTE_EVENT)
    expect(events.at(-1).detail).toEqual({ palette: 'iznik', oled: false })
  })

  it('standarta qayıdış açarı və atributu silir', () => {
    setPalette('andalus')
    setPalette('')
    expect(localStorage.getItem(PALETTE_KEY)).toBe(null)
    expect(root.hasAttribute('data-palette')).toBe(false)
  })

  it('naməlum dəyər qəbul olunmur (yaddaşda da, seçimdə də)', () => {
    localStorage.setItem(PALETTE_KEY, 'neon')
    expect(readPalette()).toBe('')
    expect(setPalette('<x>')).toBe('')
    expect(root.hasAttribute('data-palette')).toBe(false)
  })

  it('OLED aç/bağla', () => {
    setOled(true)
    expect(localStorage.getItem(OLED_KEY)).toBe('1')
    expect(root.hasAttribute('data-oled')).toBe(true)
    setOled(false)
    expect(localStorage.getItem(OLED_KEY)).toBe(null)
    expect(root.hasAttribute('data-oled')).toBe(false)
  })

  it('palitra dəyişəndə OLED qalır (və əksinə)', () => {
    setOled(true)
    setPalette('samarkand')
    expect(root.hasAttribute('data-oled')).toBe(true)
    setOled(false)
    expect(root.getAttribute('data-palette')).toBe('samarkand')
  })

  it('applyLook yaddaşdan oxuyur', () => {
    localStorage.setItem(PALETTE_KEY, 'nightgold')
    localStorage.setItem(OLED_KEY, '1')
    applyLook()
    expect(root.attrs).toMatchObject({ 'data-palette': 'nightgold', 'data-oled': '' })
  })

  it('yaddaş bağlıdır — xəta atmır, seçim atributda qalır', () => {
    globalThis.localStorage = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') }, removeItem() { throw new Error('blocked') } }
    expect(readPalette()).toBe('')
    expect(readOled()).toBe(false)
    expect(() => setPalette('iznik')).not.toThrow()
    expect(root.getAttribute('data-palette')).toBe('iznik')
  })

  it('theme-color: palitra yoxdursa köhnə sabitlər, varsa --surface-0', () => {
    expect(themeColorFor(false, root)).toBe('#f7f5ef')
    expect(themeColorFor(true, root)).toBe('#0a1016')
    setPalette('iznik')
    expect(meta.content).toBe('#f3f7fa')
    root.setAttribute('data-theme', 'dark')
    setOled(true)
    expect(meta.content).toBe('#000000')
  })
})

describe('index.html tema skripti — palitra ilk boyamadan əvvəl', () => {
  const html = readFileSync('index.html', 'utf8')
  const src = /<script>(\(function\(\)\{var t=null[\s\S]*?\}\)\(\);)/.exec(html)?.[1]
  const run = (store) => {
    const root = fakeRoot()
    vm.runInNewContext(src, {
      localStorage: { getItem: (k) => (k in store ? store[k] : null) },
      window: { matchMedia: () => ({ matches: false }) },
      document: { documentElement: root, querySelector: () => null },
      Date, JSON,
    })
    return root.attrs
  }
  it('skript tapılır və açarlar utils/palette.js ilə eynidir', () => {
    expect(src).toBeTruthy()
    expect(src).toContain(`'${PALETTE_KEY}'`)
    expect(src).toContain(`'${OLED_KEY}'`)
  })
  it('palitra və OLED atributları qoyulur, tema qaydası dəyişmir', () => {
    expect(run({ [PALETTE_KEY]: 'andalus', [OLED_KEY]: '1', muslim_cc_theme: 'dark' }))
      .toEqual({ 'data-palette': 'andalus', 'data-oled': '', 'data-theme': 'dark' })
    expect(run({ muslim_cc_theme: 'light' })).toEqual({})
  })
  it('yaddaş xəta atırsa — skript sınmır', () => {
    const root = fakeRoot()
    expect(() => vm.runInNewContext(src, {
      localStorage: { getItem() { throw new Error('blocked') } },
      window: { matchMedia: () => ({ matches: true }) },
      document: { documentElement: root, querySelector: () => null },
      Date, JSON,
    })).not.toThrow()
    expect(root.attrs['data-theme']).toBe('dark')
  })
})

describe('palitralar — CSS, nümunələr və kontrast (WCAG AA)', () => {
  const themes = loadThemes()

  it('skriptin siyahısı utils/palette.js ilə eynidir', () => {
    expect(PALETTE_IDS).toEqual(PALETTES)
  })

  it('hər palitranın işıqlı və tünd variantı var', () => {
    for (const id of PALETTES) {
      expect(themes[id]['--brand']).toMatch(/^#/)
      expect(themes[`${id}+dark`]['--brand']).toMatch(/^#/)
    }
  })

  it('seçicidəki nümunələr palettes.css-dəki rənglərlə eynidir', () => {
    for (const id of PALETTES) {
      const [bg, brand, accent] = PALETTE_SWATCH[id].light
      expect([resolve(themes[id], '--surface-0'), resolve(themes[id], '--brand'), resolve(themes[id], '--accent')]).toEqual([bg, brand, accent])
      const [dbg, dbrand, daccent] = PALETTE_SWATCH[id].dark
      const d = themes[`${id}+dark`]
      expect([resolve(d, '--surface-0'), resolve(d, '--brand'), resolve(d, '--accent')]).toEqual([dbg, dbrand, daccent])
    }
  })

  it('OLED: fon tam qara, kartlar azca qaldırılıb', () => {
    for (const k of ['dark+oled', ...PALETTES.map((id) => `${id}+dark+oled`)]) {
      expect(resolve(themes[k], '--surface-0')).toBe('#000000')
      const c = contrast(resolve(themes[k], '--surface-1'), '#000000')
      expect(c).toBeGreaterThan(1.05)
      expect(c).toBeLessThan(1.4)
    }
  })

  it('bütün temalarda mətn cütləri AA-dır', () => {
    const rows = contrastTable(themes)
    expect(rows.length).toBeGreaterThan(400)
    const bad = rows.filter((r) => !r.ok).map((r) => `${r.theme} ${r.fg}/${r.bg} ${r.ratio}`)
    expect(bad).toEqual([])
  })

  it('kontrast funksiyası: ağ/qara 21:1', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5)
  })

  it('palitra açarları cihaz tərcihidir (sinxronda ziddiyyət yox)', () => {
    expect(isPreferenceKey(PALETTE_KEY)).toBe(true)
    expect(isPreferenceKey(OLED_KEY)).toBe(true)
  })
})
