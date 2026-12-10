// ═══════════════════════════════════════════════════════
// Quran oxuyucusu — ilk açılışda layout shift (SEO nightly, Lighthouse mobil, 2026-12):
// /en/quran/36-yaseen və /ar/quran/1-al-faatiha CLS > 0.1 (0.15). Səbəb: başlıq kartının
// altındakı tənbəl hissələr (SurahInfographic, SurahRhythm) `<Suspense fallback={null}>` içində
// idi — surə commit olunanda React.lazy HƏMİŞƏ bir dəfə suspend edir (modul artıq yüklənsə də),
// ayələr/kök buludu çəkilir, sonra iki kart yuxarıda peyda olub hər şeyi aşağı itələyirdi.
// Düzəliş: hissələr lazyPage-dir (yüklənibsə Suspense-siz, sinxron render) və useSurah surəni
// yalnız həmin chunk-lar hazır olandan sonra commit edir — oxuyucu bir dəfəyə, tam qurulur.
// ═══════════════════════════════════════════════════════
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement, lazy, Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import { lazyPage } from '../../src/utils/lazyPage.jsx'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')

const Mod = { default: () => createElement('section', { className: 'card' }, 'chart') }

describe('lazyPage — yüklənmiş chunk sinxron render olunur (fallback kadrı yoxdur)', () => {
  beforeAll(() => { globalThis.React = React }) // lazyPage.jsx — klassik JSX (vitest-də react plugin yoxdur)
  it('adi React.lazy modul hazır olsa da ilk render-də fallback göstərir (shift-in mexanizmi)', async () => {
    const ready = Promise.resolve(Mod)
    await ready
    const Plain = lazy(() => ready)
    const html = renderToString(createElement(Suspense, { fallback: createElement('i', null, 'fb') }, createElement(Plain)))
    expect(html).toContain('fb')
    expect(html).not.toContain('chart')
  })

  it('lazyPage: preload()-dan sonra eyni render dərhal məzmunu verir', async () => {
    const C = lazyPage(() => Promise.resolve(Mod))
    await C.preload()
    const html = renderToString(createElement(Suspense, { fallback: createElement('i', null, 'fb') }, createElement(C)))
    expect(html).toContain('chart')
    expect(html).not.toContain('fb')
  })
})

describe('QuranPage — oxuyucunun ilk ekranı bir commit-də qurulur', () => {
  const src = read('src/pages/QuranPage.jsx')

  it('başlıq altındakı tənbəl hissələr lazyPage ilə yaradılır', () => {
    expect(src).toMatch(/const SurahRhythm = lazyPage\(/)
    expect(src).toMatch(/const SurahInfographic = lazyPage\(/)
    expect(src).toMatch(/const SurahGlyph = lazyPage\(/)
  })

  it('warmReader hissələrin preload()-unu çağırır və Promise qaytarır', () => {
    const body = src.slice(src.indexOf('const warmReader = () =>'), src.indexOf('const warmReader = () =>') + 600)
    expect(body).toMatch(/SurahRhythm\.preload\(\)/)
    expect(body).toMatch(/SurahInfographic\.preload\(\)/)
    expect(body).toMatch(/SurahGlyph\.preload\(\)/)
    expect(body).toMatch(/return readerWarm/)
  })

  it('useSurah surəni chunk-lar hazır olandan sonra commit edir (xəta olsa da gözləmə ilişmir)', () => {
    const hook = src.slice(src.indexOf('function useSurah('), src.indexOf('function useSurah(') + 3000)
    expect(hook).toMatch(/Promise\.all\(\[\s*fetchJSON\(`https:\/\/api\.alquran\.cloud\/v1\/surah\/\$\{num\}\/editions\/\$\{eds\}`\),\s*warmReader\(\)\.catch\(\(\) => \{\}\)\s*\]\)/)
  })
})
