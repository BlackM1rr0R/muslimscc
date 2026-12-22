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

  it('AI köməkçinin adı və "fətva deyil" xəbərdarlığı da 44 dildədir', () => {
    for (const f of DICTS) {
      const d = load(f)
      // ad bəzi dillərdə ingiliscə kimi yazılır (tl: "AI Assistant") — yalnız mövcudluğu yoxlanır
      expect(d[BRAND.aiName.en], f).toBeTruthy()
      expect(d[BRAND.aiDisclaimer.en], f).not.toBe(BRAND.aiDisclaimer.en)
      expect(d[BRAND.aiDisclaimer.en], f).toMatch(/fat|فت|ফত|ফতোৱা|ፈትዋ|ফতোয়া|फ़तवा|ਫ਼ਤਵਾ|ફતવો|ಫತ್ವಾ|ഫത്‌വ|ఫత్వా|ஃபத்வா|ฟัตวา|ហ្វាតវ៉ា|ファトワー|法特瓦|ෆත්වා|фатв|фетв|fetv|fetua|پەتىۋا|فەتوا/i)
    }
  })

  it('tərcümə olunacaq yazıların siyahısına düşür (yeni dil / dəyişiklik unudulmasın)', () => {
    const all = extractUiStrings()
    for (const k of [KEY, BRAND.aiName.en, BRAND.aiDisclaimer.en]) expect(all).toContain(k)
  })
})
