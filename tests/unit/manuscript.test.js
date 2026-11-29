// /manuscript — «Əlyazma Quran necə hazırlanırdı»: mənbələr, 5 dildə mətnlər, mürəkkəb qarışdırma (saf funksiyalar),
// mücərrəd yazı xətləri (hərf yoxdur), muzey tarixləri muzeyin yazdığı kimi, SSR (prerender = ilk render).
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import {
  MS_SRC, MS_STEPS, STEP_IDS, MS_MUSEUM, SURFACES, GUM_PARTS, WATER, GALL_STEPS, CUTS, CUT_STEPS, WRITE_PASSES, ILLUM_LAYERS,
  INK_COLORS, sootInk, gallInk, writingInk, strokePath, lineGroups, srcList, BLOCK, LINES,
} from '../../src/components/manuscript/manuscriptData.js'
import { MS_T } from '../../src/components/manuscript/manuscriptText.js'
import { KH_AR } from '../../src/data/kiswaHilyeAyahs.gen.js'
import { surahName } from '../../src/components/rabbana/rabbanaJar.js'

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const RX_AR = /[؀-ۿ]/
const strings = (o) => (typeof o === 'string' ? [o] : typeof o === 'function' ? [String(o(4, 7))] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [])

describe('mənbələr', () => {
  it('hər addımın mənbəyi var, URL-lər https, mənbə adının dili qeyd olunub', () => {
    expect(STEP_IDS).toEqual(['surface', 'ink', 'qalam', 'ruling', 'writing', 'illumination', 'binding'])
    for (const s of MS_STEPS) {
      expect(s.src.length, s.id).toBeGreaterThan(0)
      expect(srcList(s.src).length, s.id).toBe(s.src.length)
    }
    for (const [id, x] of Object.entries(MS_SRC)) {
      expect(x.url, id).toMatch(/^https:\/\//)
      expect(['tr', 'en'], id).toContain(x.lang)
      if (x.label.startsWith('TDV')) { expect(x.lang).toBe('tr'); expect(x.url).toMatch(/^https:\/\/islamansiklopedisi\.org\.tr\//) }
    }
    expect(MS_SRC.uob.url).toContain('birmingham.ac.uk')
  })
  it('muzey nümunələri: tarix və material muzeyin yazdığı kimi (Met Open Access, Birmingham)', () => {
    const m = Object.fromEntries(MS_MUSEUM.map(x => [x.id, x]))
    expect(m.blue.when).toBe('second half 9th–mid-10th century')
    expect(m.blue.medium).toBe('Gold and silver on indigo-dyed parchment')
    expect(m.met37.when).toBe('late 9th–early 10th century')
    expect(m.met2006.when).toBe('ca. 1320')
    expect(m.flap.when).toBe('14th century')
    expect(m.met1980.when).toBe('dated 1268 AH/1851–52 CE')
    expect(m.birmingham.when).toContain('568–645')
    expect(m.birmingham.when).toContain('95.4%')
    for (const x of MS_MUSEUM) expect(MS_SRC[x.src], x.id).toBeTruthy()
    expect(MS_SRC.met2004_88.url).toBe('https://www.metmuseum.org/art/collection/search/454662')
    // addımlardakı muzey keçidləri mövcud kartlara aparır
    for (const s of MS_STEPS) if (s.museum) expect(m[s.museum], s.id).toBeTruthy()
  })
})

describe('mətnlər — 5 dil', () => {
  it('bütün addımlar, alətlər və muzey kartları hər dildə var', () => {
    for (const l of LANGS) {
      const t = MS_T[l]
      expect(t.title, l).toBeTruthy()
      for (const id of STEP_IDS) { expect(t.steps[id]?.name, `${l} ${id}`).toBeTruthy(); expect(t.steps[id]?.text.length, `${l} ${id}`).toBeGreaterThan(60) }
      for (const v of SURFACES) expect(t.surface[v], `${l} ${v}`).toBeTruthy()
      for (const g of GUM_PARTS) { expect(t.ink.notes[`gum${g}`], `${l} gum${g}`).toBeTruthy(); expect(t.ink.gumOpt(g)).toContain(String(g)) }
      for (const w of WATER) expect(t.ink.water[w], `${l} ${w}`).toBeTruthy()
      for (const n of ['waterNone', 'waterRight', 'waterMuch']) expect(t.ink.notes[n], `${l} ${n}`).toBeTruthy()
      for (const g of GALL_STEPS) expect(t.ink.add[g], `${l} ${g}`).toBeTruthy()
      expect(t.ink.gallNotes, l).toHaveLength(GALL_STEPS.length + 1)
      for (const k of [...Object.keys(INK_COLORS), 'none']) expect(t.ink.colors[k], `${l} ${k}`).toBeTruthy()
      for (const c of CUTS) { expect(t.qalam.cuts[c]).toBeTruthy(); expect(t.qalam.cutNotes[c]).toBeTruthy() }
      for (const c of CUT_STEPS) expect(t.qalam.cutSteps[c], `${l} ${c}`).toBeTruthy()
      for (const p of WRITE_PASSES) expect(t.writing.passes[p]).toBeTruthy()
      for (const p of ILLUM_LAYERS) expect(t.illum.layers[p]).toBeTruthy()
      for (const x of MS_MUSEUM) { expect(t.museum[x.id]?.title, `${l} ${x.id}`).toBeTruthy(); expect(t.museum[x.id]?.when).toBeTruthy() }
      expect(t.stepOf(3, 7)).toMatch(/3/)
    }
    expect(MS_T.ru.ink.gumOpt(5)).toBe('5 частей')
    expect(MS_T.ru.ink.gumOpt(4)).toBe('4 части')
  })
  it('mənbədə olmayan rəqəmlər yoxdur: kəsik bucağı dərəcə ilə deyilmir', () => {
    for (const l of LANGS) {
      // «mənbə dərəcə vermir» qeydinin özündən başqa
      const all = strings({ ...MS_T[l], qalam: { ...MS_T[l].qalam, schematic: '' } }).join('\n')
      expect(all, l).not.toMatch(/\d\s*°|\bdegrees?\b|dərəcə|градус|derece|درجة/i)
    }
    expect(MS_T.en.qalam.schematic).toContain('no degrees')
  })
  it('mənbəli faktlar mətndə olduğu kimi (TDV, Iron Gall Ink Website, Met)', () => {
    expect(MS_T.en.steps.surface.text).toContain('794–95')
    expect(MS_T.en.ink.notes.gum4).toContain('4 parts gum arabic to 1 part soot')
    expect(MS_T.en.ink.gallNotes[2]).toContain('pale grey')
    expect(MS_T.en.ink.gallNotes[4]).toContain('purplish black')
    expect(MS_T.en.qalam.cutNotes.middle).toContain('between the two')
    expect(MS_T.en.steps.illumination.text).toContain('white (lead white) ink on a gold ground')
    expect(MS_T.en.steps.illumination.more).toContain('Ibn al-Bawwab mushaf of 391/1001')
    expect(MS_T.en.binding.met).toContain('17.5 cm')
    expect(MS_T.en.binding.met).toContain('24.5 cm')
    expect(MS_T.az.steps.binding.text).toContain('«Cild» ərəbcə «dəri» deməkdir')
  })
})

describe('mürəkkəb — saf funksiyalar', () => {
  it('his mürəkkəbi: 1:4 və 8–10 qat — düz; çox su — boz; zamk az/çox — qeyd', () => {
    expect(sootInk(4, 'right')).toEqual({ color: INK_COLORS.black, notes: ['gum4', 'waterRight'], ok: true })
    expect(sootInk(4, 'much').color).toBe(INK_COLORS.grey)
    expect(sootInk(3, 'right').notes[0]).toBe('gum3')
    expect(sootInk(5, 'none')).toMatchObject({ notes: ['gum5', 'waterNone'], ok: false })
    expect(sootInk(9, 'x')).toMatchObject({ notes: ['gum4', 'waterRight'], ok: true })
  })
  it('mazı mürəkkəbi: ardıcıl mərhələlər, zamkdan sonra yazmaq olar, havada tündləşir', () => {
    expect(gallInk(0)).toEqual({ stage: 0, color: null, writable: false, done: false })
    expect(gallInk(2).color).toBe(INK_COLORS.pale)
    expect(gallInk(3)).toMatchObject({ writable: true, done: false, color: INK_COLORS.pale })
    expect(gallInk(4)).toMatchObject({ writable: true, done: true, color: INK_COLORS.purple })
    expect(gallInk(99).stage).toBe(4)
    expect(writingInk({ type: 'gall', gall: 1 })).toMatchObject({ fallback: true, color: INK_COLORS.black })
    expect(writingInk({ type: 'gall', gall: 3 })).toEqual({ color: INK_COLORS.purple, from: INK_COLORS.pale, fallback: false })
    expect(writingInk({ type: 'soot', gum: 4, water: 'much' }).color).toBe(INK_COLORS.grey)
  })
})

describe('şəkil — uydurma Quran mətni yoxdur', () => {
  it('yazı «sətirləri» mücərrəd SVG xətləridir (hərf yoxdur), deterministikdir', () => {
    const d = strokePath(BLOCK.x0, BLOCK.x1, LINES[1], 3)
    expect(d).toMatch(/^M[\d.]+ [\d.]+/)
    expect(d).not.toMatch(RX_AR)
    expect(strokePath(BLOCK.x0, BLOCK.x1, LINES[1], 3)).toBe(d)
    for (let i = 1; i < LINES.length; i++) {
      const { groups } = lineGroups(i)
      expect(groups.length).toBeGreaterThan(1)
      for (const g of groups) expect(g.a).toBeGreaterThan(g.b)
    }
    const art = fs.readFileSync('src/components/manuscript/ManuscriptArt.jsx', 'utf8').replace(/\/\/.*$/gm, '')
    expect(art).not.toMatch(RX_AR)
    const page = fs.readFileSync('src/pages/ManuscriptPage.jsx', 'utf8')
    expect(page).toContain("KH_AR['1:1']")
    expect(page).toContain("surahName(1, 'ar')")
  })
})

describe('SSR — prerender ilk render ilə eyni', () => {
  beforeAll(() => { globalThis.React = React })
  const render = async (url) => {
    const { LangProvider } = await import('../../src/contexts/LangContext.jsx')
    const { default: Page } = await import('../../src/pages/ManuscriptPage.jsx')
    return renderToString(h(MemoryRouter, { initialEntries: [url] }, h(LangProvider, null, h(Page, { setPage: () => {} }))))
  }
  it('en: 7 addım, ilk addım (səth, kağız), muzey kartları, mənbə dilləri; boş alert yoxdur', async () => {
    const html = await render('/en/manuscript')
    expect(html).toContain(MS_T.en.title)
    expect((html.match(/data-testid="ms-chip"/g) || []).length).toBe(7)
    expect(html).toContain('data-testid="ms-panel" data-step="surface"')
    expect(html).toContain('data-surface="paper"')
    expect((html.match(/data-testid="ms-mcard"/g) || []).length).toBe(MS_MUSEUM.length)
    expect(html).toContain('lang="tr"')
    expect(html).not.toContain('role="alert"')
    // başlıq və bəsmələ yalnız yazı/təzhib addımında — ilk renderdə yoxdur
    expect(html).not.toContain(KH_AR['1:1'])
    expect(surahName(1, 'ar')).toBe('الفاتحة')
  })
  it('ar: başlıq ərəbcə', async () => {
    const html = await render('/ar/manuscript')
    expect(html).toContain(MS_T.ar.title)
  })
})
