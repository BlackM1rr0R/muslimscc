// SEO cədvəlinin dil üzrə bölünməsi (2026-12-20): brauzer yalnız cari dilin cədvəlini yükləyir
// (vite.config.js → "virtual:seo-meta/<dil>" = metaCore.langTable, src/seo/metaStore.js = tableFor + makeMeta).
// Nəticə bütöv src/seo/meta.js ilə (prerender, Node) HƏR açar və HƏR dil üçün EYNİ olmalıdır.
import { describe, it, expect, afterEach } from 'vitest'
import * as FULL from '../../src/seo/meta.js'
import { makeMeta, langTable, tableFor, FALLBACK } from '../../src/seo/metaCore.js'
import { EXTRA_CODES } from '../../src/seo/langs.js'
import { setUiDict } from '../../src/utils/uiText.js'

const BASE = Object.keys(FALLBACK)
const KEYS = [...Object.keys(FULL.META), 'no-such-page']
// Brauzerə gedən JSON — build-də JSON.stringify olunur
const json = (o) => JSON.parse(JSON.stringify(o))
const table = (lang) => json(langTable(FULL.META, FULL.pickRaw, lang))
const clientApi = (lang) => makeMeta(BASE.includes(lang)
  ? tableFor(lang, table(lang))
  : tableFor(lang, null, table('en'), table('intl')))

const same = (lang) => {
  const api = clientApi(lang)
  for (const k of KEYS) {
    expect(api.titleFor(k, lang), `${lang}/${k}`).toBe(FULL.titleFor(k, lang))
    expect(api.descFor(k, lang), `${lang}/${k}`).toBe(FULL.descFor(k, lang))
    expect(api.shortName(k, lang), `${lang}/${k}`).toBe(FULL.shortName(k, lang))
  }
  expect(Object.keys(api.META).sort()).toEqual(Object.keys(FULL.META).sort())
}

afterEach(() => setUiDict(null))

describe('seo-meta dil cədvəlləri', () => {
  it('5 əsas dil — bütöv meta.js ilə eyni', () => { for (const l of BASE) same(l) })
  it('əlavə dillər (lüğətsiz) — ingiliscə + öz Quran mətni, meta.js ilə eyni', () => { for (const l of EXTRA_CODES) same(l) })
  it('əlavə dil lüğət yüklənəndə — ingiliscə mətn tərcümə olunur, meta.js ilə eyni', () => {
    const en = FULL.pickMeta('prayer', 'en')
    setUiDict('de', { [en.t]: 'Gebetszeiten — Test', [en.d]: 'Beschreibung (Test).' })
    same('de')
    expect(clientApi('de').titleFor('prayer', 'de')).toMatch(/^Gebetszeiten/)
  })
  it('cədvəl yalnız öz dilini daşıyır (bütöv meta.js-dən xeyli kiçik)', () => {
    const full = JSON.stringify(FULL.META).length
    for (const l of BASE) {
      const t = table(l)
      expect(Object.values(t).every((v) => typeof v.t === 'string' && typeof v.d === 'string' && Object.keys(v).every((k) => ['t', 'd', 's'].includes(k)))).toBe(true)
      expect(JSON.stringify(t).length).toBeLessThan(full / 3)
    }
    const intl = table('intl')
    expect(Object.keys(intl)).toContain('quran')
    for (const v of Object.values(intl)) for (const l of Object.keys(v)) expect(BASE).not.toContain(l)
  })
})
