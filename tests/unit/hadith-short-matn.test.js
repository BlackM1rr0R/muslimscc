// Hədisin qısa göstərişi (shortMatn) və tam səhifədə matn / şərh bölgüsü (splitHadithAr) — content-review 2026-12-11.
// hadith-api mətni matndan sonra da davam edir (‏"‏ ‏.‏ işarələri, «قال أبو عيسى …» şərhi, «حدثنا …» ikinci isnad).
// Qısa göstərişlər (vidjetlər, kartlar, bildiriş / Telegram / Instagram, SEO təsviri, axtarış) yalnız matnı göstərir —
// həmişə mənbənin ARDICIL başlanğıcı; tam səhifə bütün mətni saxlayır, şərhi ayrıca qeyd kimi göstərir.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { HADITHS } from '../../src/data/hadiths.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'
import { matnOf, stripMatnMarkers, dropMatnMarkers, shortMatn, splitHadithAr, matnEnd } from '../../src/utils/hadithMatn.js'
import { detailMeta } from '../../src/seo/detailData.js'
import { buildSources } from '../../src/utils/search.js'

const require = createRequire(import.meta.url)
const ROOT = path.resolve(import.meta.dirname, '../..')
const bare = (s) => String(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا')
const BAD = [/‏"‏/, /"/, /‏/, /حدثنا/, /قال ابو عيسى/, /قال ابو داود/, /وفي الباب عن/]
const clean = (k, s) => { const t = bare(s); for (const re of BAD) expect(re.test(t), `${k}: ${re}`).toBe(false) }
const byCN = (c, n) => HADITHS.ar.find((h) => h.c === c && h.n === n)
// HadeethEnc ərəb mətni (yerli fayl — public/data/hadith-full/<id>.json → he.ar); yalnız sonun yerini göstərir
const heAr = (id) => {
  const f = path.join(ROOT, 'public/data/hadith-full', `${id}.json`)
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).he?.ar || '' : ''
}

describe('shortMatn — qısa göstəriş üçün matn', () => {
  it('hər hədis: boş deyil, stripMatnMarkers(matnOf(h))-in başlanğıcıdır; ‏"‏, حدثنا, قال أبو عيسى yoxdur', () => {
    expect(HADITHS.ar.length).toBeGreaterThan(600)
    for (const h of HADITHS.ar) {
      const s = shortMatn(h)
      expect(s.length, `${h.id}`).toBeGreaterThan(5)
      expect(stripMatnMarkers(matnOf(h)).startsWith(s), `${h.id}`).toBe(true)
      clean(`${h.id}`, s)
      expect(s, `${h.id}`).not.toMatch(/[\s.،,]$/)
    }
  })

  it('nümunələr: Tirmizi 1987 şərhsiz, Əbu Davud 4777 «قال أبو داود»suz, Buxari 5027 (HE ərəbcəsi ilə) Həccac əhvalatsız', () => {
    expect(bare(shortMatn(byCN('tirmidhi', 1987))).endsWith('وخالق الناس بخلق حسن')).toBe(true)
    const ad = bare(shortMatn(byCN('abudawud', 4777)))
    expect(ad).not.toContain('مرحوم')
    expect(ad.endsWith('من الحور ما شاء')).toBe(true)
    const b = byCN('bukhari', 5027)
    expect(bare(shortMatn(b, heAr(b.id)))).toBe('خيركم من تعلم القران وعلمه')
    // guide-sız: matn başlanğıcı yenə də hədisin özüdür
    expect(bare(shortMatn(b)).startsWith('خيركم من تعلم القران وعلمه')).toBe(true)
  })

  it('ikinci isnad: rəvayət qeydi də kəsilir; dialoqdakı «أخبرنا» isnad sayılmır', () => {
    // Buxari 3383: «… إذا فقهوا ‏"‏‏.‏ حدثني محمد بن سلام أخبرنا …» — «حدثني محمد بن سلام» matna düşmür
    expect(bare(shortMatn(byCN('bukhari', 3383))).endsWith('خيارهم في الاسلام اذا فقهوا')).toBe(true)
    // Buxari 6412: «… الصحة والفراغ ‏"‏‏.‏ قال عباس العنبري حدثنا …»
    expect(bare(shortMatn(byCN('bukhari', 6412))).endsWith('الصحة والفراغ')).toBe(true)
    // Tirmizi 2263: «… يا رسول الله أخبرنا بخيرنا من شرنا» — sualın özüdür, cavab da saxlanılır
    expect(bare(shortMatn(byCN('tirmidhi', 2263))).endsWith('ولا يؤمن شره')).toBe(true)
  })
})

describe('qısa göstərişlərin çıxışı', () => {
  it('günün hədisi (push / Telegram / Instagram): t.ar === shortMatn, təmiz', () => {
    const daily = require('../../server/daily-hadith-data.js')
    const by = new Map(HADITHS.ar.map((h) => [h.id, h]))
    expect(daily.length).toBeGreaterThan(60)
    for (const d of daily) {
      expect(d.t.ar, `${d.id}`).toBe(shortMatn(by.get(d.id)))
      clean(`daily ${d.id}`, d.t.ar)
    }
  })

  it('SEO (/ar/hadith/<id>): başlıq, təsvir, h1, giriş — təmiz', () => {
    for (const id of HADITH_IDS) {
      const m = detailMeta('hadith', 'ar', id)
      for (const k of ['t', 'd', 'h1', 'intro', 'crumb']) clean(`seo ${id} ${k}`, m[k])
    }
  })

  it('axtarış indeksi: hədisin ərəbcəsi (və ərəbcədə əsas mətn) — təmiz', () => {
    for (const l of ['ar', 'en']) {
      const src = buildSources({ hadiths: HADITHS }, l)
      expect(src.hadith.length).toBeGreaterThan(600)
      for (const x of src.hadith) {
        if (x.ar) clean(`search ${l} ${x.id}`, x.ar)
        if (l === 'ar') clean(`search ar ${x.id}`, x.text)
      }
    }
  })
})

describe('splitHadithAr — tam səhifə: isnad + matn + qeyd', () => {
  it('heç nə atılmır: isnad + matn + note === ar; matn işarəsiz === shortMatn', () => {
    for (const h of HADITHS.ar) {
      // id — matnın sonu əl ilə (src/data/hadithMatnEnd.js)
      const p = splitHadithAr(h.ar, h.m, h.id)
      expect(p.isnad + p.matn + p.note, `${h.id}`).toBe(h.ar)
      expect(stripMatnMarkers(p.matn), `${h.id}`).toBe(shortMatn(h))
      expect(dropMatnMarkers(p.matn), `${h.id}`).not.toMatch(/"|‏/)
    }
  })

  it('Tirmizi 1987: şərh («قال أبو عيسى …», ikinci isnad) qeyddədir, matnda yox', () => {
    const h = byCN('tirmidhi', 1987)
    const p = splitHadithAr(h.ar, h.m)
    expect(bare(p.matn)).not.toContain('عيسى')
    expect(bare(p.note)).toContain('قال ابو عيسى')
    expect(bare(p.note)).toContain('حدثنا')
    // Buxari 5027: guide-sız qayda — qeyd yoxdur (Həccac əhvalatı rəvayətin özündədir, tam səhifədə saxlanılır)
    const b = byCN('bukhari', 5027)
    expect(splitHadithAr(b.ar, b.m).note).toBe('')
  })

  it('matnEnd: şərh / isnad yoxdursa — sona qədər; matnın başındakı «حدثنا» kəsmir', () => {
    expect(matnEnd('إنما الأعمال بالنيات')).toBe('إنما الأعمال بالنيات'.length)
    expect(matnEnd('حدثنا فلان قال')).toBe('حدثنا فلان قال'.length)
    expect(matnEnd('كلمة ‏"‏‏.‏ قال أبو عيسى هذا حديث')).toBe('كلمة ‏"‏‏.‏'.length)
  })
})
