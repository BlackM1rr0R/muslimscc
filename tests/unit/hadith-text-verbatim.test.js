// Saytda göstərilən HƏR hədis hadith-api (fawazahmed0, Unlicense) ərəb nəşrindəki kitab + nömrəyə HƏRFİ bağlıdır
// (sahibin qərarı, 2026-12-11; generator: scripts/build-hadith-sources.mjs, qərarlar: src/data/hadithSources.json).
//   • KNOWN (istisna) siyahısı BOŞDUR — uyğunsuz qeyd saytda göstərilmir (hidden / review), testi yıxmır, saytdan çıxır.
//   • Struktur yoxlaması həmişə işləyir: c + n + m, mənbə sətri, hadith-full faylı, gizlədilənlər, birləşmə, Ramazan seriyası.
//   • Mətnin özü nəşrlə BAYT-BAYT müqayisə olunur, əgər hadith-api keşi varsa:
//     HADITH_API_DIR (ara-<kitab>.json) və ya node_modules/.cache/hadith-sources/fawaz — yoxdursa həmin hissə buraxılır.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { HADITHS, HADITH_MERGED, BOOK_AZ } from '../../src/data/hadiths.js'
import { HADITH_IDS } from '../../src/seo/hadithIds.js'
import { HADITH_SNIPPETS } from '../../src/data/hadithSnippets.js'
import { matnOf, stripMatnMarkers, shortMatn } from '../../src/utils/hadithMatn.js'

const require = createRequire(import.meta.url)
const DEC = JSON.parse(fs.readFileSync(path.resolve('src/data/hadithSources.json'), 'utf8'))
const DIR = process.env.HADITH_API_DIR || path.resolve('node_modules/.cache/hadith-sources/fawaz')
const BOOKS = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik', 'nawawi']
const have = BOOKS.every((b) => fs.existsSync(path.join(DIR, `ara-${b}.json`)))

/** Sahibin qərarı: istisna yoxdur. Bu siyahıya id əlavə etmək QADAĞANDIR — uyğunsuz qeyd gizlədilir. */
const KNOWN = new Set([])

const shown = HADITHS.ar

describe('hədis mətni — yalnız hərfi mənbə (struktur)', () => {
  it('KNOWN boşdur; hər göstərilən hədisin kitabı, nömrəsi, matn başlanğıcı və mənbə sətri var', () => {
    expect(KNOWN.size).toBe(0)
    expect(shown.length).toBeGreaterThan(600)
    for (const h of shown) {
      expect(BOOKS, `${h.id}`).toContain(h.c)
      expect(Number.isInteger(h.n) && h.n > 0, `${h.id} n`).toBe(true)
      expect(Number.isInteger(h.m) && h.m >= 0 && h.m < h.ar.length, `${h.id} m`).toBe(true)
      expect(h.source).toBe(`${BOOK_AZ[h.c]} ${h.n}`)
      expect(matnOf(h).length, `${h.id} matn`).toBeGreaterThan(5)
      const d = DEC.shown[h.id]
      expect(d, `${h.id} hadithSources.json`).toBeTruthy()
      expect([d.c, d.n]).toEqual([h.c, h.n])
    }
  })
  it('hər dildə eyni hədislər, eyni ərəb mətni; ərəbcədə text = ar', () => {
    for (const l of ['az', 'en', 'ru', 'tr']) {
      expect(HADITHS[l].map((h) => h.id)).toEqual(shown.map((h) => h.id))
      HADITHS[l].forEach((h, i) => expect(h.ar).toBe(shown[i].ar))
    }
    for (const h of shown) expect(h.text).toBe(h.ar)
  })
  it('eyni rəvayət (kitab + nömrə + hadith-api h) saytda bir dəfədir; birləşən id-lər saxlanılan id-yə gedir', () => {
    // 2026-12-11 content-review: eyni Fuad nömrəsindəki FƏRQLİ rəvayətlər (fərqli h, fərqli mətn) ayrı qalır
    const seen = new Map()
    for (const h of shown) {
      const k = `${h.c}:${h.n}:${DEC.shown[h.id].h}`
      expect(seen.has(k), `${k}: ${seen.get(k)} və ${h.id}`).toBe(false)
      seen.set(k, h.id)
    }
    const byCn = new Map()
    for (const h of shown) {
      const k = `${h.c}:${h.n}`
      if (byCn.has(k)) expect(byCn.get(k).ar, `${k}: ${byCn.get(k).id} və ${h.id} eyni mətndir`).not.toBe(h.ar)
      else byCn.set(k, h)
    }
    for (const id of [695, 950, 1167, 1382, 862]) expect(shown.some((h) => h.id === id), `#${id} ayrı göstərilir`).toBe(true)
    for (const id of [351, 1719, 1864]) expect(DEC.hidden[id], `#${id} gizlədilib`).toBeTruthy()
    const ids = new Set(shown.map((h) => h.id))
    for (const [from, to] of Object.entries(HADITH_MERGED)) {
      expect(ids.has(Number(from)), `${from} həm birləşib, həm göstərilir`).toBe(false)
      expect(ids.has(to), `${from} → ${to}`).toBe(true)
    }
  })
  it('gizlədilənlər və "review" saytda yoxdur, səhifələri də yoxdur', () => {
    const ids = new Set(shown.map((h) => String(h.id)))
    const pages = new Set(HADITH_IDS)
    for (const id of [...Object.keys(DEC.hidden), ...Object.keys(DEC.review)]) {
      if (HADITH_MERGED[id] != null) continue
      expect(ids.has(id), `${id} gizlədilib, amma göstərilir`).toBe(false)
      expect(pages.has(id), `${id} gizlədilib, amma səhifəsi var`).toBe(false)
    }
  })
  it('hədisin tam faylı (public/data/hadith-full) eyni kitab + nömrə və eyni ərəb mətnidir', () => {
    for (const h of shown) {
      const d = JSON.parse(fs.readFileSync(`public/data/hadith-full/${h.id}.json`, 'utf8'))
      expect(d.ref[0]).toBe(h.c)
      expect(d.ref[2]).toBe(String(h.n))
      expect(d.ar).toBe(h.ar)
    }
  }, 30_000)
  it('kiçik vidjetlərin surətləri (hadithSnippets) data ilə hərfi eynidir', () => {
    const byId = Object.fromEntries(['az', 'en', 'ru', 'tr', 'ar'].map((l) => [l, new Map(HADITHS[l].map((h) => [h.id, h]))]))
    for (const s of Object.values(HADITH_SNIPPETS)) {
      const h = byId.ar.get(s.id)
      expect(h, `${s.id}`).toBeTruthy()
      expect(s.source).toBe(h.source)
      // surət matnın ardıcıl başlanğıcıdır (sondakı şərh/isnad kəsilib, dırnaq işarələri atılıb — cutMatn)
      expect(s.ar.length, `${s.id}`).toBeGreaterThan(5)
      expect(stripMatnMarkers(matnOf(h)).startsWith(s.ar), `${s.id}`).toBe(true)
      for (const l of ['az', 'en', 'ru', 'tr']) expect(s.text[l] || '').toBe(byId[l].get(s.id).text)
      if (Object.keys(s.text).length) expect(s.he).toBe(byId.en.get(s.id).he || byId.ru.get(s.id).he)
    }
  })
  it('Ramazan seriyası və "günün hədisi" yalnız saytdakı hərfi hədislərdir', () => {
    const RS = require('../../server/instagramRamadanSeries.js')
    const daily = require('../../server/daily-hadith-data.js')
    const byId = new Map(shown.map((h) => [h.id, h]))
    const dailyIds = new Set(daily.map((h) => h.id))
    const ids = RS.allItems().filter((x) => x.kind === 'hadith').map((x) => x.id)
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) {
      expect(byId.has(id), `seriya: ${id}`).toBe(true)
      expect(dailyIds.has(id), `seriya: ${id} günün hədisi siyahısında yoxdur`).toBe(true)
    }
    for (const h of daily) expect(h.t.ar).toBe(shortMatn(byId.get(h.id)))
  })
})

describe.skipIf(!have)('hədis mətni — hadith-api nəşri ilə bayt-bayt (keş)', () => {
  const books = {}
  if (have) {
    for (const b of BOOKS) {
      const m = new Map()
      for (const x of JSON.parse(fs.readFileSync(path.join(DIR, `ara-${b}.json`), 'utf8')).hadiths) {
        const n = Math.floor(b === 'muslim' ? x.arabicnumber : x.hadithnumber)
        if (!m.has(n)) m.set(n, [])
        m.get(n).push({ h: x.hadithnumber, text: String(x.text || '').trim() })
      }
      books[b] = m
    }
  }
  it('hər göstərilən hədisin ərəb mətni nəşrdəki kitab + nömrədə OLDUĞU KİMİDİR', () => {
    const bad = []
    for (const h of shown) {
      const d = DEC.shown[h.id]
      const sub = (books[h.c].get(h.n) || []).find((x) => String(x.h) === String(d.h))
      if (!sub || sub.text !== h.ar) bad.push(h.id)
    }
    expect(bad.filter((id) => !KNOWN.has(id))).toEqual([])
  })
})
