// Məscid plakatı (src/utils/mosquePoster.js): QR hər şəhər və dildə düzgün ünvanı açır (müstəqil oxuyucu ilə),
// kətana çəkilən kvadratlar oxunur, boş kənar və ölçülər düzgündür.
import { describe, it, expect } from 'vitest'
import { decodeQr } from './qr-decode-helper.js'
import { qrMatrix } from '../../src/utils/qrCode.js'
import { posterUrl, posterCities, slugOfLocation, drawPoster, SHEETS, QUIET } from '../../src/utils/mosquePoster.js'
import { PRAYER_CITY_SLUGS } from '../../src/seo/detailSlugs.js'
import { parsePath } from '../../src/seo/routes.js'
import { EXTRA_CODES } from '../../src/seo/langs.js'
import { cityName, prayerCity, PRAYER_CITY_T } from '../../src/seo/prayerCity.js'

const BASE = ['az', 'en', 'ru', 'tr', 'ar']
const LANGS = [...BASE, ...EXTRA_CODES]

/** Çəkilən düzbucaqlıları yadda saxlayan saxta kətan */
function fakeCtx() {
  const rects = [], texts = []
  return {
    rects, texts, font: '', fillStyle: '', beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {},
    measureText(s) { return { width: s.length * parseFloat(this.font.split(' ')[1]) * 0.6 } },
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, c: this.fillStyle }) },
    fillText(s, x, y) { texts.push({ s, x, y, px: parseFloat(this.font.split(' ')[1]) }) },
  }
}

describe('QR ünvanı', () => {
  it('oxuyucu səhvi tutur (bir modul dəyişsə sindrom sıfır olmur)', () => {
    const m = qrMatrix('https://muslims.cc/prayer/baku', { ecl: 'M' })
    const g = m.modules.map((r) => [...r])
    g[m.size - 1][m.size - 1] = !g[m.size - 1][m.size - 1]
    expect(() => decodeQr(g)).toThrow(/syndrome/)
  })
  it('hər şəhər × hər dil: kod düzgün ünvana, o ünvan isə həmin şəhərin səhifəsinə aparır', () => {
    for (const lang of LANGS) {
      for (const slug of PRAYER_CITY_SLUGS) {
        const url = posterUrl(lang, slug)
        expect(decodeQr(qrMatrix(url, { ecl: 'M' }).modules).text).toBe(url)
        const u = new URL(url)
        expect(u.origin).toBe('https://muslims.cc')
        const p = parsePath(u.pathname)
        expect(p).toMatchObject({ key: 'prayer', param: slug, known: true })
        expect(p.fallback, u.pathname).toBeFalsy()
        if (BASE.includes(lang)) expect(p.lang).toBe(lang)
      }
    }
  }, 60_000) // minlərlə kod oxunur — yüklü maşında 5 s çatmır
})

describe('plakat', () => {
  it('siyahı bütün şəhər səhifələrini əhatə edir; yerin slug-u', () => {
    const c = posterCities('az')
    expect([...c.az, ...c.world].map((x) => x.slug).sort()).toEqual([...PRAYER_CITY_SLUGS].sort())
    expect(slugOfLocation({ id: 'Baku' })).toBe('baku')
    expect(slugOfLocation({ id: 'New York' })).toBe('new-york')
    for (const bad of [null, {}, { id: 'custom', isCustom: true }, { id: 'Nowhere' }]) expect(slugOfLocation(bad)).toBe('')
  })
  it('kətandakı kvadratlar oxunur, boş kənar ən azı 4 moduldur, mətn vərəqdən və QR-dan kənarda deyil', () => {
    for (const [W, H] of [...Object.values(SHEETS), [620, 877]]) {
      for (const [lang, slug, name] of [['az', 'baku', 'Əbu Bəkr məscidi'], ['en', 'kuala-lumpur', 'W'.repeat(30) + ' ' + 'M'.repeat(29)], ['ar', 'new-york', ''], ['ru', 'mecca', '']]) {
        const ctx = fakeCtx()
        const url = posterUrl(lang, slug)
        const { qr } = drawPoster(ctx, W, H, { url, title: PRAYER_CITY_T[lang].h1(cityName(prayerCity(slug), lang)), scan: 'Namaz vaxtları üçün telefonun kamerası ilə oxudun', name, rtl: lang === 'ar' })
        expect(Number.isInteger(qr.x) && Number.isInteger(qr.y) && Number.isInteger(qr.cell)).toBe(true)
        const grid = Array.from({ length: qr.n }, () => Array(qr.n).fill(false))
        for (const r of ctx.rects) if (r.c === '#000') grid[(r.y - qr.y) / qr.cell][(r.x - qr.x) / qr.cell] = true
        expect(decodeQr(grid).text).toBe(url)
        const q = QUIET * qr.cell, end = qr.y + qr.n * qr.cell
        expect(qr.x - q).toBeGreaterThanOrEqual(0)
        expect(qr.n * qr.cell).toBeGreaterThan(W * 0.35)
        for (const t of ctx.texts) {
          expect(t.y).toBeLessThan(H)
          expect(t.y + t.px * 0.25 <= qr.y - q || t.y - t.px >= end + q, `${lang} ${slug} "${t.s}"`).toBe(true)
        }
      }
    }
  })
  it('vərəqlər: A nisbəti və iPhone kətan limiti (16 777 216 piksel)', () => {
    for (const [w, h] of Object.values(SHEETS)) { expect(h / w).toBeCloseTo(Math.SQRT2, 2); expect(w * h).toBeLessThanOrEqual(16777216) }
  })
})
