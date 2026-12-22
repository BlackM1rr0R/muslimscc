// Hədis və surə paylaşma kartları (scripts/og-card-content.mjs, scripts/gen-og-cards.mjs; 2026-12-22):
// mətn saytın datasından hərfi-hərfinə, hər məzmunun TƏZƏ kartı var (manifest həşi), JPEG 1200×630, ölçü limiti.
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import {
  hadithCardContent, surahCardContent, joinSegments, cardFile, cardHash, readCardManifest, freshCardFile, arabicDigits,
} from '../../scripts/og-card-content.mjs'
import { renderOgCard, cutWords, allCardContents, W, H } from '../../scripts/gen-og-cards.mjs'
import * as detailData from '../../src/seo/detailData.js'
import { dropMatnMarkers } from '../../src/utils/hadithMatn.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'

const OG = path.resolve(__dirname, '../../public/og')
const norm = (s) => String(s).replace(/[\u200e\u200f\u061c\ufeff]/g, '').replace(/\s+/g, ' ').trim()

/** JPEG başlığından ölçü (SOFn marker). */
function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null
  let i = 2
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null
    const m = buf[i + 1]
    const len = buf.readUInt16BE(i + 2)
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }
    i += 2 + len
  }
  return null
}

describe('kartın məzmunu', () => {
  it('hədis: ərəb mətni saytın matnıdır (isnadsız), dəyişdirilməyib', () => {
    for (const id of HADITH_IDS.slice(0, 80)) {
      const h = detailData.hadithInfo(id, 'en')
      const c = hadithCardContent(h)
      expect(c, id).toBeTruthy()
      expect(norm(dropMatnMarkers(h.arText)), id).toContain(c.ar)
      expect(c.refEn).toMatch(/\d/)
      expect(c.refAr).toMatch(/[\u0600-\u06ff]/)
    }
    expect(hadithCardContent(null)).toBeNull()
    expect(hadithCardContent({ id: 'x', arText: '' })).toBeNull()
  })

  it('surə: 1-ci ayədən tam ayələr, BOM və təkrar Bəsmələ yoxdur, ﴿n﴾ işarəsi sözə bitişik (NBSP)', () => {
    const f = surahCardContent(1)
    expect(f.segments[0].a).toBe(1)
    expect(f.segments[0].text.startsWith('\ufeff')).toBe(false)
    expect(f.ar).toContain('\u00a0﴿١﴾')
    const b = surahCardContent(2)
    expect(b.segments[0].text).not.toMatch(/^بِسْمِ/)
    expect(b.refAr).toBe('سورة البقرة')
    expect(surahCardContent(0)).toBeNull()
    expect(surahCardContent(115)).toBeNull()
    expect(joinSegments([{ a: 1, text: 'x' }, { a: 2, text: 'y' }], 2, false)).toBe('x\u00a0﴿١﴾ y')
    expect(arabicDigits(286)).toBe('٢٨٦')
  })

  it('cutWords: söz sərhədində kəsir, sondakı durğu atılır, "…" qoyulur', () => {
    expect(cutWords(['أ', 'ب،', 'ج'], 2)).toBe('أ ب…')
    expect(cutWords(['a', 'b', 'c'], 3)).toBe('a b c…')
  })

  it('freshCardFile: həş və fayl uyğun gəlirsə kart, yoxsa null (köhnəlmiş kart göstərilmir)', () => {
    const c = surahCardContent(112)
    const f = cardFile('quran', 112)
    expect(f).toBe('c/s112.jpg')
    expect(cardFile('hadith', '7')).toBe('c/h7.jpg')
    const m = { cards: { [f]: cardHash(c) } }
    expect(freshCardFile(c, m, () => true)).toBe(f)
    expect(freshCardFile(c, m, () => false)).toBeNull()
    expect(freshCardFile({ ...c, ar: c.ar + ' ' }, m, () => true)).toBeNull()
    expect(freshCardFile(null, m, () => true)).toBeNull()
  })
})

describe('public/og/c — commit olunmuş kartlar', () => {
  const manifest = readCardManifest()
  const contents = allCardContents()

  it('hər hədis və surənin təzə kartı var (və ya çəkilə bilməyənlər siyahısındadır)', () => {
    const stale = []
    for (const c of contents) {
      const f = cardFile(c.kind, c.param)
      const ok = (manifest.cards[f] === cardHash(c) && fs.existsSync(path.join(OG, f))) || manifest.skip?.[f] === cardHash(c)
      if (!ok) stale.push(f)
    }
    // Düzəliş: node scripts/gen-og-cards.mjs (dəyişənləri çəkir) və public/og/c + manifesti commit et
    expect(stale).toEqual([])
    expect(contents.filter(c => c.kind === 'quran')).toHaveLength(114)
    // çəkilə bilməyən az olmalıdır (indi 2: mətndə U+FFFD)
    expect(Object.keys(manifest.skip || {}).length).toBeLessThan(10)
  })

  it('qovluqda artıq fayl yoxdur; hamısı JPEG 1200×630; cəmi < 40 MB, hər biri < 120 KB', () => {
    const files = fs.readdirSync(path.join(OG, 'c'))
    const listed = new Set(Object.keys(manifest.cards).map(f => f.slice(2)))
    expect(files.filter(f => !listed.has(f))).toEqual([])
    let total = 0
    for (const f of files) {
      const buf = fs.readFileSync(path.join(OG, 'c', f))
      total += buf.length
      expect(buf.length, f).toBeLessThan(120 * 1024)
      expect(jpegSize(buf), f).toEqual({ w: 1200, h: 630 })
    }
    expect(total).toBeLessThan(40 * 1024 * 1024)
  })
})

describe('render', () => {
  it('qısa hədis və surə → 1200×630 JPEG', async () => {
    const h = hadithCardContent(detailData.hadithInfo(HADITH_IDS[0], 'en'))
    for (const c of [h, surahCardContent(112)]) {
      const buf = await renderOgCard(c)
      expect(jpegSize(buf)).toEqual({ w: W, h: H })
    }
  }, 30000)

  it('çəkilə bilməyən mətn (şriftdə olmayan simvol) → null', async () => {
    const c = { ...surahCardContent(112), ar: 'قُلْ \ufffd' }
    expect(await renderOgCard(c)).toBeNull()
  })
})

describe('check-seo-dist → ogProblems', async () => {
  const { ogProblems } = await import('../../scripts/check-seo-dist.mjs')
  const head = (img, { w = '1200', card = 'summary_large_image', tw = img } = {}) =>
    `<meta property="og:image"       content="${img}" />\n<meta property="og:image:width"  content="${w}" />\n` +
    `<meta property="og:image:height" content="630" />\n<meta name="twitter:card"        content="${card}" />\n<meta name="twitter:image"       content="${tw}" />`
  it('düzgün kart — xəta yoxdur', () => {
    expect(ogProblems(head('https://muslims.cc/og/c/h1.jpg'), { card: 'c/h1.jpg' })).toEqual([])
    expect(ogProblems(head('https://muslims.cc/og-image.png'))).toEqual([])
  })
  it('əskik / səhv teq, fayl yoxdur, mətnli kart əvəzinə ümumi kart', () => {
    expect(ogProblems('<title>x</title>')).toEqual(['og:image yoxdur'])
    expect(ogProblems(head('https://muslims.cc/og/c/h1.jpg', { w: '600' })).join()).toMatch(/1200×630/)
    expect(ogProblems(head('https://muslims.cc/og/c/h1.jpg', { card: 'summary' })).join()).toMatch(/twitter:card/)
    expect(ogProblems(head('https://muslims.cc/og/c/h1.jpg', { tw: 'https://muslims.cc/x.png' })).join()).toMatch(/twitter:image/)
    expect(ogProblems(head('https://muslims.cc/og/c/h1.jpg'), { fileExists: () => false }).join()).toMatch(/dist-də yoxdur/)
    expect(ogProblems(head('https://muslims.cc/og/hadith-bukhari.png'), { card: 'c/h1.jpg' }).join()).toMatch(/mətnli kart deyil/)
  })
})
