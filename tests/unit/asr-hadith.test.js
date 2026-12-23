// Əsrin kölgəsi (components/prayer/AsrShadow.jsx) — Cəbrail hədisi YALNIZ hərfi mənbədən (sahibin qərarı, 2026-12-11):
// ərəb mətni hadith-api Əbu Davud 393-ün matnı (scripts/build-asr-hadith.mjs), tərcümə yalnız HadeethEnc-dən (yoxdur).
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ASR_HADITH } from '../../src/data/asrHadith.js'

globalThis.React = React
const { HadithTr } = await import('../../src/components/HeCredit.jsx')
const { hasOwnTr } = await import('../../src/utils/hadithMt.js')
const ROOT = path.resolve(import.meta.dirname, '../..')

describe('əsr hədisi — hərfi mənbə', () => {
  it('fayl generatordandır; mənbə Əbu Davud 393 + Tirmizi 149, əl-Albani hökmü', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/data/asrHadith.js'), 'utf8')
    expect(src.startsWith('// Avtomatik yaradılır: node scripts/build-asr-hadith.mjs')).toBe(true)
    expect(ASR_HADITH).toMatchObject({ c: 'abudawud', n: 393, source: 'Əbu Davud 393', also: 'Tirmizi 149', grade: { by: 'Al-Albani', g: 'Hasan Sahih' } })
    // əsr: birinci gün kölgə "misli", ikinci gün "iki misli" — tam matn, ixtisarsız (… yoxdur)
    // hərəkələrin sırası mənbədə fərqli ola bilər (şəddə + fəthə) — NFC ilə müqayisə
    const n = (x) => x.normalize('NFC')
    const ar = n(ASR_HADITH.ar)
    expect(ar.startsWith(n('أَمَّنِي جِبْرِيلُ'))).toBe(true)
    expect(ar).toContain(n('وَصَلَّى بِيَ الْعَصْرَ حِينَ كَانَ ظِلُّهُ مِثْلَهُ'))
    expect(ar).toContain(n('وَصَلَّى بِيَ الْعَصْرَ حِينَ كَانَ ظِلُّهُ مِثْلَيْهِ'))
    expect(ar).not.toContain('…')
  })

  it('tərcümə yalnız HadeethEnc id-si ilə; yoxdursa heç nə (2026-12-24 — AsrShadow hədis blokunu gizlədir)', () => {
    const has = Object.values(ASR_HADITH.text || {}).some((x) => String(x || '').trim())
    if (has) expect(String(ASR_HADITH.he || '')).toMatch(/^\d+$/)
    const html = renderToStaticMarkup(React.createElement(HadithTr, { h: ASR_HADITH, lang: 'az' }))
    if (has) expect(html).toContain('he-credit')
    else expect(html).toBe('')
    expect(hasOwnTr(ASR_HADITH, 'az')).toBe(has)
    // ərəbcədə — orijinal həmişə göstərilir; əlavə dildə (de) ingiliscəyə düşülmür
    expect(hasOwnTr(ASR_HADITH, 'ar')).toBe(true)
    expect(hasOwnTr(ASR_HADITH, 'en', 'de')).toBe(false)
    // öz tərcüməmiz (köhnə ASR_HADITH.az/en …) qalmayıb
    for (const k of ['az', 'en', 'ru', 'tr']) expect(typeof ASR_HADITH[k], k).toBe('undefined')
  })
})
