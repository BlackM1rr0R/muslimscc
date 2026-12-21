// Saytın bir sətirlik təqdimatı (ana səhifə, footer) 44 əlavə dildə də tərcümə olunur
import { describe, it, expect, afterEach } from 'vitest'
import fs from 'node:fs'
import { BRAND, tr } from '../../src/config/brand.js'
import { setUiDict, txt } from '../../src/utils/uiText.js'
import { extractUiStrings } from '../../scripts/extract-ui-strings.mjs'

const KEY = BRAND.tagline.en
const DICTS = fs.readdirSync('src/i18n').filter(f => /^[a-z]{2,3}\.json$/.test(f))
const load = (f) => JSON.parse(fs.readFileSync(`src/i18n/${f}`, 'utf8'))

describe('BRAND.tagline — əlavə dillər', () => {
  afterEach(() => setUiDict(null))

  it('44 lüğətin hamısında var və ingiliscə qalmayıb', () => {
    expect(DICTS).toHaveLength(44)
    for (const f of DICTS) {
      const v = load(f)[KEY]
      expect(v, f).toBeTruthy()
      expect(v, f).not.toBe(KEY)
    }
  })

  it('lüğət aktiv olanda göstərilən yazı tərcümədir, əsas dildə olduğu kimi qalır', () => {
    const fr = load('fr.json')
    setUiDict('fr', fr)
    expect(txt(tr(BRAND.tagline, 'en'))).toBe(fr[KEY])
    setUiDict(null)
    expect(txt(tr(BRAND.tagline, 'en'))).toBe(KEY)
  })

  it('tərcümə olunacaq yazıların siyahısına düşür (yeni dil / dəyişiklik unudulmasın)', () => {
    expect(extractUiStrings()).toContain(KEY)
  })
})
