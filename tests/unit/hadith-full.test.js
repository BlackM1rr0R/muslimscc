import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { narratorIds, narratorName, narratorKey } from '../../src/data/hadithNarrators.js'
import { HADITH_FULL } from '../../src/data/hadithFull.js'
import { narratorLine, hasFull } from '../../src/utils/hadithFull.js'
import { HADITHS as HADITHS_DATA } from '../../src/data/hadiths.js'

describe('hədisin tam mətni və ravi', () => {
  it('ləqəblər normallaşır, qeyri-müəyyən ad tanınmır', () => {
    expect(narratorKey("Ibn `Umar")).toBe('bin umar')
    expect(narratorIds('Abu Huraira')).toEqual(['abuhurayra'])
    expect(narratorIds("Abu Sa`id Al-Khudri and Abu Huraira")).toEqual(['khudri', 'abuhurayra'])
    expect(narratorIds('`Abdullah')).toEqual([])
    expect(narratorIds('Mujahid')).toEqual([])
    expect(narratorName('abuhurayra', 'az')).toBe('Əbu Hureyrə')
    expect(narratorName('abuhurayra', 'fr')).toBe('Abu Hurayrah')
  })
  it('hər indeks yazısının faylı var, ərəb mətni boş deyil, ravi açarları tanınır; tərcümə — yalnız HadeethEnc', () => {
    const ids = Object.keys(HADITH_FULL)
    expect(ids.length).toBeGreaterThan(600)
    const byId = new Map((HADITHS_DATA?.ar || []).map(h => [String(h.id), h]))
    for (const id of ids) {
      const d = JSON.parse(fs.readFileSync(`public/data/hadith-full/${id}.json`, 'utf8'))
      expect(d.ar.length).toBeGreaterThan(10)
      // ref — [kitab, hadithnumber, nömrə]; ərəb mətni saytdakı ilə eynidir (hadith-api, OLDUĞU KİMİ)
      expect(Array.isArray(d.ref) && d.ref.length === 3).toBe(true)
      const h = byId.get(id)
      expect(d.ref[0]).toBe(h.c)
      expect(d.ref[2]).toBe(String(h.n))
      expect(d.ar).toBe(h.ar)
      // hadith-api tərcümə nəşrləri yoxdur (2026-12-11)
      for (const k of ['en', 'tr', 'ru', 'eng', 'tur', 'rus', 'tx']) expect(d[k], `${id}.${k}`).toBeUndefined()
      if (d.he) expect(String(d.he.id)).toMatch(/^\d+$/)
      for (const k of (HADITH_FULL[id] ? HADITH_FULL[id].split(',') : [])) expect(narratorName(k, 'az')).toBeTruthy()
    }
  }, 30_000)
  it('kart sətri: Buxari 8 — İbn Ömər', () => {
    expect(hasFull(1)).toBe(true)
    expect(narratorLine(1, 'az')).toBe('Abdullah ibn Ömər')
    expect(narratorLine(999999, 'az')).toBe(null)
  })
  it('yalnız saytdakı hədislər (silinmiş id yoxdur)', () => {
    const all = new Set((HADITHS_DATA?.az || []).map(h => String(h.id)))
    if (all.size) for (const id of Object.keys(HADITH_FULL)) expect(all.has(id)).toBe(true)
  })
})

describe('ravi → səhabə profili', async () => {
  const { SAHABA, slugOf } = await import('../../src/data/sahaba.js')
  const { narratorSlug } = await import('../../src/data/hadithNarrators.js')
  const { hadithIdsBySahaba } = await import('../../src/utils/hadithFull.js')
  it('hər profil slug-u saytda mövcuddur', () => {
    const slugs = new Set(SAHABA.map(slugOf))
    for (const k of ['abubakr', 'umar', 'uthman', 'ali', 'aisha', 'abuhurayra', 'ibnmasud', 'abudharr', 'muadh', 'sad', 'anas']) {
      expect(slugs.has(narratorSlug(k))).toBe(true)
    }
    expect(narratorSlug('jabir')).toBe(null)
  })
  it('Əbu Hureyrənin saytda rəvayətləri var', () => {
    expect(hadithIdsBySahaba(narratorSlug('abuhurayra')).length).toBeGreaterThan(100)
  })
})
