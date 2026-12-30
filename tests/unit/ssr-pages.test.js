// @vitest-environment node
// scripts/ssr-pages.mjs — səhifələrin statik mətni + bütün səhifələrin əlavə dildə çökmədən açılması
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { toStatic, dropEnglish, pageFiles, renderStaticPages, SSR_SKIP } from '../../scripts/ssr-pages.mjs'

describe('toStatic', () => {
  it('düymə, ikon, gizli hissə atılır; başlıq, siyahı, keçid qalır', () => {
    const h = toStatic('<div><h1>Ad</h1><h2>Bir</h2><svg><path d="M0"></path></svg><p>Mətn <b>qalın</b></p><button>Bas</button><span aria-hidden="true">x</span><ul><li><a href="/quran" class="c">Quran</a></li><li>Yüklənir…</li></ul><h2>Boş</h2><input value="1"></div>')
    expect(h).toBe('<h2>Bir</h2><p>Mətn <b>qalın</b></p><ul><li><a href="/quran">Quran</a></li></ul>')
  })
  it('ərəb mətni öz dili və istiqaməti ilə', () => {
    expect(toStatic('<p class="ui-arabic" lang="ar" dir="rtl"><span lang="ar">بسم الله</span></p>')).toContain('<span lang="ar" dir="rtl">بسم الله</span>')
  })
})

it('dropEnglish: tərcüməsiz abzas və belə abzası olan sitat atılır', () => {
  const en = '<p>This sentence was never translated at all.</p><p>Short one</p>'
  const fr = '<h2>Titre</h2><blockquote class="q"><p>نص</p><p>This sentence was never translated at all.</p></blockquote><p>Une phrase traduite en français.</p>'
  expect(dropEnglish(fr, en)).toBe('<h2>Titre</h2><p>Une phrase traduite en français.</p>')
})

describe('real səhifələr', () => {
  it('hər səhifə ingiliscə və əlavə dildə (fr) çökmədən çəkilir', async () => {
    const bad = []
    const m = await renderStaticPages({ langs: ['en', 'fr'], dictFor: (l) => (l === 'fr' ? JSON.parse(fs.readFileSync('src/i18n/fr.json', 'utf8')) : null), log: (x) => bad.push(x) })
    expect(bad).toEqual([])
    expect(Object.keys(pageFiles()).length).toBeGreaterThan(140)
    expect(SSR_SKIP.size).toBe(4)
    expect(m.get('newmuslim:fr')).toContain('href="/fr/prayerguide"')
    expect(m.get('halalcheck:fr').length).toBeGreaterThan(3000)   // 2026-12-26: 44 əlavə dildə səhifə çökürdü
    for (const h of m.values()) expect(h).not.toMatch(/<(button|input|svg|script|style)\b| on\w+=/)
  }, 90000)
})
