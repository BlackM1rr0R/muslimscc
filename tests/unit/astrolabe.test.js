// /astrolabe — «Usturlab»: mətn strukturu (5 dil), stereoqrafik proyeksiyanın riyaziyyatı (üfüq, zenit, almukantar),
// Günəş və hündürlük düsturları, tapşırığın etibarlılığı, ulduzlar (ərəbcə adlar, koordinatlar), mənbələr, SSR = ilk render.
import { describe, it, expect, beforeAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { AS_T } from '../../src/components/astrolabe/astroText.js'
import {
  AS_SRC, AS_CITIES, AS_STARS, SCENARIO, AS_PARTS, AS_HISTORY, AS_MUSEUM, AS_MUSEUM_SRC, srcList, starById,
} from '../../src/components/astrolabe/astroData.js'
import {
  R_EQ, R_CAN, R_CAP, EPS, rOfDec, almucantar, zenithPt, altitude, hourAngleFor, sunForDay, ruleHours, hhmm,
  lstForStarAlt, asrAltitude, noonAltitude, platePt, eclPt, ECLIPTIC, rotPt, norm360, wrap180, dayToMonthDay, altazToEq,
} from '../../src/components/astrolabe/astroMath.js'
import { BRIGHT_STARS } from '../../src/data/brightStars.js'
import { EXTRA_STARS } from '../../src/data/starNamesAr.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const shape = (o) => (typeof o === 'function' ? 'fn' : typeof o === 'string' ? 's'
  : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])])))
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mətnlər — 5 dil, eyni quruluş', () => {
  it('hər dildə eyni açarlar, boş sətir yoxdur', () => {
    const ref = shape(AS_T.az)
    for (const l of LANGS) {
      expect(shape(AS_T[l]), l).toEqual(ref)
      for (const s of strings(AS_T[l])) expect(s.trim().length, `${l}: ${s}`).toBeGreaterThan(0)
    }
  })
  it('funksiyalar parametrləri yerinə qoyur; hissə, ulduz, tarix və muzey açarları məlumatla uyğundur', () => {
    for (const l of LANGS) {
      const t = AS_T[l]
      expect(t.frontLabel('19:04', 12)).toMatch(/19:04/)
      expect(t.g2('X', '31,5', t.east)).toMatch(/31,5/)
      expect(t.g4('19:04', '19:00')).toMatch(/19:04[\s\S]*19:00/)
      expect(t.diff(0)).not.toMatch(/\d/)
      expect(t.diff(3)).toMatch(/3/)
      expect(t.dateOf(0, 15)).toMatch(/15/)
      expect(t.asrText('20,1', '14:31')).toMatch(/14:31/)
      expect(Object.keys(t.parts).sort()).toEqual([...AS_PARTS].sort())
      expect(Object.keys(t.starTr).sort()).toEqual(AS_STARS.map(s => s.id).sort())
      expect(Object.keys(t.hist).sort()).toEqual(AS_HISTORY.map(x => x.id).sort())
      expect(Object.keys(t.museum).sort()).toEqual(AS_MUSEUM.map(x => x.id).sort())
      expect(Object.keys(t.cities).sort()).toEqual(AS_CITIES.map(c => c.id).sort())
    }
    expect(AS_T.en.diff(1)).toBe('A difference of 1 minute, from the precision of the measurement.')
  })
  it('ərəbcədə latın sözü yoxdur; ərəb ulduz adları məlumatla eynidir', () => {
    for (const s of strings(AS_T.ar)) expect(s, s).not.toMatch(/[A-Za-z]{2,}/)
    for (const s of AS_STARS) expect(AS_T.ar.starTr[s.id]).toBe(s.ar)
  })
  it('namaz bölməsi yalnız tarixi təsvirdir: hər dildə «üsul deyil» qeydi və iki qayda neytral verilir', () => {
    expect(AS_T.az.prLead).toMatch(/namaz vaxtı üçün üsul deyil/)
    expect(AS_T.en.prLead).toMatch(/not a method for prayer times/)
    for (const l of LANGS) {
      expect(AS_T[l].prViews.length).toBeGreaterThan(80)
      expect(AS_T[l].prViews).not.toMatch(/Hanaf|Hənəf|Ханаф|حنف|Shafi|Şafi|Шафи|شافع/i)
    }
  })
  it('əl-İcliyyə: «Məryəm» adı mənbədə yoxdur — hər dildə ehtiyatla yazılıb', () => {
    expect(AS_T.en.hist.ijliyya.text).toMatch(/“Mariam”[^.]*not in that source/)
    expect(AS_T.az.hist.ijliyya.text).toMatch(/«Məryəm» adı həmin mənbədə yoxdur/)
  })
  it('məzmun rəyi: əl-Fəzarinin tarixi ehtiyatla, müəllim adı yoxdur, zöhr cümləsi TDV-yə istinad edir', () => {
    expect(AS_HISTORY.find(h => h.id === 'fazari').years).toBe('† 190/806 (?)')
    expect(AS_T.en.hist.fazari.text).toContain('It is unclear whether the astronomer Ibrāhīm al-Fazārī was his father or the same person under another name (TDV).')
    for (const l of LANGS) {
      expect(AS_T[l].hist.fazari.text).toMatch(/190[^0-9]{0,3}806/)
      expect(AS_T[l].hist.fazari.text).toMatch(/796/)
      expect(AS_T[l].hist.ijliyya.text).not.toMatch(/Nas[tṭ]|Нəст|Настул|نسطولس|Nastûlus|Nəstulus/)
      expect(AS_T[l].dhuhrText('30')).toMatch(/TDV|«Диянет»|الموسوعة/)
      expect(AS_T[l].dhuhrText('30')).not.toMatch(/According to the source|Mənbəyə görə|По источнику|Kaynağa göre|وبحسب المصدر/)
    }
    expect(AS_T.en.prViews).toMatch(/gives two formulas/)
    expect(AS_T.az.parts.rete.text).toContain('ʿankabūt')
    expect(AS_T.az.parts.plate.text).toContain('almukantaratlar')
    expect(strings(AS_T.az).join(' ')).not.toMatch(/Məhəmməd/)
  })
  it('dini mətn sitatı yoxdur (ayə/hədis)', () => {
    const all = LANGS.flatMap(l => strings(AS_T[l])).join('\n')
    expect(all).not.toMatch(/hadith|hədis|хадис|(^|\s)(ال)?حديث(\s|$)|hadis|﴿/i)
  })
})

describe('stereoqrafik proyeksiya', () => {
  it('ekvator R_EQ-dədir, tropiklər tan düsturu ilə', () => {
    expect(rOfDec(0)).toBeCloseTo(R_EQ, 9)
    expect(R_CAN).toBeCloseTo(R_EQ * Math.tan(((90 - EPS) / 2) * Math.PI / 180), 9)
    expect(R_CAP).toBeGreaterThan(R_EQ)
    expect(R_CAN).toBeLessThan(R_EQ)
    expect(R_CAN * R_CAP).toBeCloseTo(R_EQ * R_EQ, 6) // stereoqrafik: r(δ)·r(−δ) = R²
  })
  for (const c of AS_CITIES) {
    it(`${c.id} (${c.lat}°): üfüq şərq və qərb nöqtələrindən keçir, zenit 90° almukantarıdır`, () => {
      const hz = almucantar(0, c.lat)
      expect(Math.hypot(R_EQ, hz.cy)).toBeCloseTo(hz.r, 6)
      const z = almucantar(90, c.lat)
      expect(z.r).toBeCloseTo(0, 6)
      expect(z.cy).toBeCloseTo(zenithPt(c.lat)[1], 6)
      // hər almukantarın nöqtələri doğru hündürlükdədir
      for (const a of [10, 30, 60]) {
        const m = almucantar(a, c.lat)
        for (const az of [0, 77, 140, 233]) {
          const [H, d] = altazToEq(a, az, c.lat)
          const [x, y] = platePt(H, d)
          expect(Math.hypot(x, y - m.cy), `${a}°/${az}°`).toBeCloseTo(m.r, 5)
          expect(altitude(H, d, c.lat)).toBeCloseTo(a, 6)
        }
      }
    })
  }
  it('ekliptika dairəsi tropiklərə toxunur; Günəş nöqtəsi dairənin üzərindədir', () => {
    expect(ECLIPTIC.cx + ECLIPTIC.r).toBeCloseTo(R_CAP, 9)
    expect(ECLIPTIC.cx - ECLIPTIC.r).toBeCloseTo(-R_CAN, 9)
    for (const lon of [0, 45, 90, 200, 300]) {
      const [x, y] = eclPt(lon)
      expect(Math.hypot(x - ECLIPTIC.cx, y)).toBeCloseTo(ECLIPTIC.r, 4)
    }
  })
  it('fırlatma və bucaq köməkçiləri', () => {
    const [x, y] = rotPt([0, -10], 90)
    expect(x).toBeCloseTo(10, 9); expect(y).toBeCloseTo(0, 9)
    expect(norm360(-30)).toBe(330)
    expect(wrap180(350)).toBe(-10)
    // şərq solda (H < 0), qərb sağda
    expect(platePt(-90, 0)[0]).toBeCloseTo(-R_EQ, 9)
    expect(platePt(90, 0)[0]).toBeCloseTo(R_EQ, 9)
  })
})

describe('Günəş, hündürlük, vaxt', () => {
  it('Günəş: gecə-gündüz bərabərliyi və gündönümü', () => {
    expect(Math.abs(sunForDay(79).dec)).toBeLessThan(0.6)  // 20 mart
    expect(sunForDay(172).dec).toBeGreaterThan(23.3)        // 21 iyun
    expect(sunForDay(355).dec).toBeLessThan(-23.3)          // 21 dekabr
    expect(sunForDay(15).ra).toBeGreaterThan(290)
  })
  it('hündürlük ↔ saat bucağı tərs funksiyalardır', () => {
    for (const [a, d, p] of [[30, 10, 40.4], [12, -20, 21.4], [45, 23, 41]]) {
      const H = hourAngleFor(a, d, p)
      expect(altitude(H, d, p)).toBeCloseTo(a, 6)
      expect(altitude(-H, d, p)).toBeCloseTo(a, 6)
    }
    expect(hourAngleFor(80, -20, 40.4)).toBeNull()
  })
  it('xətkeş şkalası: yuxarı 12, sağ 18, sol 6; HH:MM', () => {
    expect(ruleHours(0)).toBe(12)
    expect(ruleHours(90)).toBe(18)
    expect(ruleHours(270)).toBe(6)
    expect(hhmm(19)).toBe('19:00')
    expect(hhmm(6.5)).toBe('06:30')
    expect(hhmm(23.999)).toBe('00:00')
  })
  it('əsr: Günəş günorta zenitdə olanda bir boy qaydası 45°, iki boy 26,57°', () => {
    expect(asrAltitude(1, 21.4, 21.4)).toBeCloseTo(45, 9)
    expect(asrAltitude(2, 21.4, 21.4)).toBeCloseTo(Math.atan(0.5) * 180 / Math.PI, 9)
    expect(noonAltitude(40.4, -21)).toBeCloseTo(28.6, 9)
    expect(asrAltitude(2, 40.4, -21)).toBeLessThan(asrAltitude(1, 40.4, -21))
  })
  it('il günü → ay və gün', () => {
    expect(dayToMonthDay(1)).toEqual([0, 1])
    expect(dayToMonthDay(15)).toEqual([0, 15])
    expect(dayToMonthDay(60)).toEqual([2, 1])
    expect(dayToMonthDay(365)).toEqual([11, 31])
  })
})

describe('tapşırıq və ulduzlar', () => {
  const sun = sunForDay(SCENARIO.day)
  const lstTrue = norm360(sun.ra + (SCENARIO.hours - 12) * 15)
  it('tapşırığın ulduzları dörd şəhərin hamısında 25°-dən yuxarıdadır', () => {
    for (const c of AS_CITIES) for (const id of SCENARIO.stars) {
      const s = starById(id)
      expect(altitude(wrap180(lstTrue - s.ra), s.dec, c.lat), `${c.id}/${id}`).toBeGreaterThan(25)
    }
    expect(SCENARIO.stars).toContain(SCENARIO.star)
  })
  it('ölçülən hündürlükdən doğru tərəfdə qurulan örümçək əsl vaxtı verir', () => {
    for (const c of AS_CITIES) for (const id of SCENARIO.stars) {
      const s = starById(id)
      const H = wrap180(lstTrue - s.ra)
      const a = altitude(H, s.dec, c.lat)
      const lst = lstForStarAlt(s, a, c.lat, H < 0)
      expect(Math.abs(wrap180(lst - lstTrue)), `${c.id}/${id}`).toBeLessThan(1e-6)
      expect(ruleHours(norm360(wrap180(lst - sun.ra)))).toBeCloseTo(SCENARIO.hours, 6)
    }
  })
  it('hər ulduz lövhənin içindədir (δ ≥ −23,44°) və koordinatı saytın kataloqu ilə eynidir', () => {
    const cat = Object.fromEntries([
      ...BRIGHT_STARS.map(s => [s.id, [s.ra, s.dec]]),
      ...EXTRA_STARS.map(([id, , ra, dec]) => [id, [ra, dec]]),
    ])
    for (const s of AS_STARS) {
      expect(s.dec, s.id).toBeGreaterThanOrEqual(-EPS)
      if (cat[s.id]) {
        expect(Math.abs(s.ra - cat[s.id][0]), s.id).toBeLessThan(0.05)
        expect(Math.abs(s.dec - cat[s.id][1]), s.id).toBeLessThan(0.05)
      }
      expect(s.ar).toMatch(/^[؀-ۿ ]+$/)
    }
    // bürc fiqurları yoxdur — yalnız beynəlxalq adı ərəbcədən gələn ulduzlar
    expect(AS_STARS.map(s => s.id)).not.toContain('sirius')
    expect(AS_STARS.map(s => s.id)).not.toContain('arcturus')
  })
})

describe('mənbələr', () => {
  it('bütün istinadlar mövcud mənbəyə gedir, hər mənbə işlədilir; URL-lər https', () => {
    const ids = Object.keys(AS_SRC)
    const used = new Set(['wStarNames', 'tdvUsturlap', ...AS_MUSEUM_SRC])
    for (const it of [...AS_HISTORY, ...AS_MUSEUM]) {
      expect(it.src.length, it.id).toBeGreaterThan(0)
      for (const s of it.src) { expect(ids, `${it.id} → ${s}`).toContain(s); used.add(s) }
      expect(srcList(it.src)).toHaveLength(it.src.length)
    }
    expect([...used].sort()).toEqual([...ids].sort())
    for (const s of Object.values(AS_SRC)) {
      expect(s.url).toMatch(/^https:\/\/(en\.wikipedia\.org|islamansiklopedisi\.org\.tr|www\.mhs\.ox\.ac\.uk|www\.metmuseum\.org)\//)
      expect(['en', 'tr']).toContain(s.lang)
    }
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  for (const [path, lang] of [['/en/astrolabe', 'en'], ['/ar/astrolabe', 'ar']]) {
    it(`${lang}: Bakı lövhəsi, ulduzla vaxt, 1-ci addım, arxa üz, mənbələr`, async () => {
      const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
      const { default: Page } = await import('../../src/pages/AstrolabePage.jsx')
      const html = renderToString(h(MemoryRouter, { initialEntries: [path] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
      expect(html).toContain('data-testid="as-lab" data-mode="guided" data-city="baku"')
      expect(html).toContain('data-step="measure"')
      expect(html).toContain('data-testid="as-backview"')
      expect(html).toContain('data-testid="as-front"')
      expect((html.match(/data-testid="as-city"/g) || []).length).toBe(AS_CITIES.length)
      expect((html.match(/data-testid="as-star"/g) || []).length).toBe(SCENARIO.stars.length)
      expect((html.match(/class="as-ptr( is-on)?"/g) || []).length).toBe(AS_STARS.length)
      expect(html).not.toContain('role="alert"')
      expect(html).not.toContain('data-testid="as-reduced"')
      for (const s of Object.values(AS_SRC)) expect(html).toContain(s.url.replace(/&/g, '&amp;'))
      expect(html).not.toMatch(/<img/)
    })
  }
})
