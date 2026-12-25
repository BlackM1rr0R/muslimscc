// Tərcüməsi olmayan hədis göstərilmir (sahibin qərarı, 2026-12-24) — kiçik vidjetlər və statik siyahılar:
//   • utils/nawawiShown — Nəvəvi səhifəsi: ərəbcədə hamısı, 4 dildə yalnız tərcüməlilər, əlavə dildə heç biri
//   • utils/familyHalaqa → halaqaHadith — ailə halqasının hədisi: tərcüməsiz hədis əvəzinə növbəti tərcüməli
//   • VirtueCards → HadithCard / hadithCardShown — /donate, /jamaat kartları (hadithSnippets)
//   • HeCredit → HadithTr — "tərcümə yoxdur" qeydi yoxdur; əlavə dildə ingiliscəyə düşülmür
//   • səhabə profili (data/sahabaHadiths) — hasOwnTr ilə hər dildə göstərilən hədislər
import { describe, it, expect } from 'vitest'
import React, { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NAWAWI_40 } from '../../src/data/nawawi40.js'
import { HADITH_SNIPPETS } from '../../src/data/hadithSnippets.js'
import { SAHABA } from '../../src/data/sahaba.js'
import { nawawiShown, NAWAWI_TR_LANGS } from '../../src/utils/nawawiShown.js'
import { halaqaHadith, HALAQA_HADITH_NS } from '../../src/utils/familyHalaqa.js'
import { hasOwnTr } from '../../src/utils/hadithMt.js'

globalThis.React = React
const { HadithCard, hadithCardShown } = await import('../../src/components/VirtueCards.jsx')
const { HadithTr } = await import('../../src/components/HeCredit.jsx')
const html = (el) => renderToStaticMarkup(el)

describe('Nəvəvinin 40 hədisi — göstərilənlər (nawawiShown)', () => {
  it('ərəbcədə hamısı; 4 dildə yalnız həmin dildə tərcüməsi olanlar; nömrə dəyişmir', () => {
    expect(nawawiShown(NAWAWI_40, 'ar')).toHaveLength(NAWAWI_40.length)
    for (const l of NAWAWI_TR_LANGS) {
      const shown = nawawiShown(NAWAWI_40, l)
      expect(shown.length, l).toBeGreaterThan(0)
      for (const h of shown) expect(String(h.text[l] || '').trim(), `${l} ${h.n}`).toBeTruthy()
      const hidden = NAWAWI_40.filter((h) => !shown.includes(h))
      for (const h of hidden) expect(h.text?.[l], `${l} ${h.n}`).toBeFalsy()
      // sıra və nömrələr — Nəvəvinin özü
      expect(shown.map((h) => h.n)).toEqual(NAWAWI_40.filter((h) => h.text?.[l]).map((h) => h.n))
    }
  })
  it('əlavə dildə (de, fr, ur …) heç biri — ingiliscəyə düşülmür; boş / səhv giriş', () => {
    for (const l of ['de', 'fr', 'ur', 'id', 'zh']) expect(nawawiShown(NAWAWI_40, l), l).toEqual([])
    expect(nawawiShown(null, 'en')).toEqual([])
    expect(nawawiShown([{ n: 1, text: { en: '  ' } }, { n: 2, text: { en: 'x' } }], 'en').map((h) => h.n)).toEqual([2])
  })
})

describe('ailə halqası — həftənin hədisi (halaqaHadith)', () => {
  const home = (l) => NAWAWI_40.map((h) => ({ n: h.n, ar: h.ar, text: l === 'ar' ? undefined : h.text?.[l] }))
  const ok = (l) => (h) => l === 'ar' || Boolean(h.text)
  it('tərcüməsi varsa — dəstin öz hədisi; yoxdursa HALAQA_HADITH_NS sırası ilə növbəti tərcüməli', () => {
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      const list = home(l)
      for (const n of HALAQA_HADITH_NS) {
        const h = halaqaHadith(list, n, ok(l))
        expect(h, `${l} ${n}`).toBeTruthy()
        expect(ok(l)(h), `${l} ${n}`).toBe(true)
        const own = list.find((x) => x.n === n)
        if (ok(l)(own)) expect(h.n).toBe(n)
        else {
          expect(h.n).not.toBe(n)
          expect(HALAQA_HADITH_NS).toContain(h.n)
        }
      }
    }
  })
  it('heç bir tərcüməli hədis yoxdursa — null; boş siyahı — null', () => {
    expect(halaqaHadith(home('az').map((h) => ({ ...h, text: '' })), 1, (h) => Boolean(h.text))).toBeNull()
    expect(halaqaHadith([], 1)).toBeNull()
    expect(halaqaHadith(null, 1)).toBeNull()
    // süzgəcsiz — əvvəlki kimi (dəstin hədisi)
    expect(halaqaHadith(home('en'), 7).n).toBe(7)
  })
})

describe('fəzilət kartları (VirtueCards → HadithCard)', () => {
  const snippets = Object.values(HADITH_SNIPPETS)
  it('4 dildə hər snippet görünür (HE və ya etiketli AI); ərəbcədə — ərəb mətni', () => {
    for (const s of snippets) {
      for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
        const own = hasOwnTr(s, l)
        expect(hadithCardShown(s, l), `${s.id} ${l}`).toBe(own)
        const out = html(createElement(HadithCard, { h: s, lang: l }))
        if (own) expect(out, `${s.id} ${l}`).toContain('jm-vcard--hadith')
        else expect(out, `${s.id} ${l}`).toBe('')
        expect(out).not.toContain('he-none')
      }
    }
  })
  it('əlavə dildə (siteLang de) snippetin öz tərcüməsi yoxdur — kart yoxdur (ingiliscəyə düşülmür)', () => {
    for (const s of snippets) {
      expect(hadithCardShown(s, 'en', 'de'), String(s.id)).toBe(false)
      expect(hadithCardShown(s, 'en', 'en'), String(s.id)).toBe(hasOwnTr(s, 'en'))
    }
    // id-siz (köhnə formatlı) kart — öz mətni ilə, süzgəcsiz
    expect(hadithCardShown({ ar: 'x', text: { en: 'y' } }, 'en', 'de')).toBe(true)
    expect(hadithCardShown(null, 'en')).toBe(false)
  })
})

describe('HadithTr — tərcümə yoxdursa heç nə', () => {
  it('snippet: əlavə dildə boş; əsas dildə mətn + istinad / etiket', () => {
    const s = HADITH_SNIPPETS[56]
    expect(html(createElement(HadithTr, { h: s, lang: 'en', trLang: 'de' }))).toBe('')
    expect(html(createElement(HadithTr, { h: s, lang: 'en', trLang: 'en' }))).toContain('lang="en"')
    expect(html(createElement(HadithTr, { h: s, lang: 'ar' }))).toBe('')
    expect(html(createElement(HadithTr, { h: { id: 9, ar: 'x', text: {} }, lang: 'az' }))).toBe('')
  })
})

describe('səhabə profilləri — bu dildə göstərilən hədislər', () => {
  const shown = (l, tr) => SAHABA.reduce((n, s) => n + s.hadiths.filter((h) => hasOwnTr(h, l, tr || l)).length, 0)
  const total = SAHABA.reduce((n, s) => n + s.hadiths.length, 0)
  it('ərəbcədə hamısı; 4 dildə yalnız öz tərcüməsi olanlar; əlavə dildə — öz tərcüməsi yoxdur', () => {
    expect(shown('ar')).toBe(total)
    for (const l of ['az', 'en', 'ru', 'tr']) {
      expect(shown(l), l).toBeGreaterThan(0)
      expect(shown(l), l).toBeLessThanOrEqual(total)
    }
    expect(shown('en', 'de')).toBe(0)
  })
})
