// Instagram Reels + TikTok: günlük film caption-larının axtarış quruluşu (açar sözlü ilk sətir, mövzu heşteqləri sonda,
// sayt keçidi, ≤ 2200 simvol, sözbəsöz mətn kəsilmir). Şəbəkə yoxdur.
import { describe, it, expect } from 'vitest'
import { require } from './server-helpers.js'

const SOC = require('../../server/social-seo.js')
const FILMS = require('../../server/films.js')
const SM = require('../../server/shortmap-queue.js')
const L = require('../../server/longfilm-queue.js')
const FQ = require('../../server/film-queue.js')

const VERSE = 'And already had Allah given you victory at [the battle of] Badr while you were few in number. Then fear Allah; perhaps you will be grateful.'
const SHORT = FILMS.parseFilmMeta({ id: 's-l3-123', ref: '3:123', title: 'The Day of Badr', verse: VERSE, tafsir: 'The Muslims numbered three hundred and thirteen men.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 3:123-126', link: '/en/quran/3', audio: 'alafasy' })
const AYAH = FILMS.parseFilmMeta({ id: 'q30-50', ref: '30:50', title: 'Surah Ar-Room', verse: 'So observe the effects of the mercy of Allah.', tafsir: 'Thus Allah draws attention.', tafsirRef: 'Tafsir Ibn Kathir (Abridged), 30:50 · excerpts', link: '/en/quran/30', audio: 'alafasy' })
const tagsOf = (c) => c.split('\n').at(-1).split(' ')

describe('social-seo — Instagram Reel caption', () => {
  it('ilk sətir açar sözlər; mətn + mənbələr + synthetic voice; CTA; 5–8 heşteq SONDA', () => {
    const c = FILMS.socialCaption(SHORT, 'https://muslims.cc', 'instagram')
    expect(c.split('\n')[0]).toBe('The Day of Badr · Quran 3:123 · Animated Seerah map')
    expect(c).toContain(`“${VERSE}”\n— Quran 3:123 (Saheeh International)`)
    expect(c).toContain('Narration: synthetic voice')
    expect(c).toContain('Full tafsir: muslims.cc/en/quran/3?a=123\nSeerah map: muslims.cc/en/seerah')
    expect(tagsOf(c)).toEqual(['#Quran', '#QuranRecitation', '#Seerah', '#IslamicHistory', '#BattleOfBadr', '#Tafsir', '#SurahAliImran', '#muslimscc'])
    expect(c.slice(0, c.lastIndexOf('\n'))).not.toMatch(/(^|\s)#[A-Za-z]/)
  })
  it('bütün növbə Short-ları: ≤ 2200, heşteq sayı 5–8 (IG) / 3–5 (TikTok), spam heşteq yox', () => {
    const metas = [
      ...SM.CUTS.map((c) => ({ ...SHORT, id: c.id, ref: `${L.byId(c.story).s}:${c.ayahs[0]}` })),
      ...FQ.QUEUE.map((f) => ({ ...AYAH, id: f.id, ref: `${f.s}:${f.ayahs[0]}` })),
    ]
    for (const m of metas) {
      for (const [net, lo, hi] of [['instagram', 5, 8], ['tiktok', 3, 5]]) {
        const c = SOC.caption(m, 'https://muslims.cc', net)
        expect(c, `${net} ${m.id}`).toBeTruthy()
        expect(c.length).toBeLessThanOrEqual(2200)
        const t = tagsOf(c)
        expect(t.length, `${net} ${m.id}`).toBeGreaterThanOrEqual(lo)
        expect(t.length).toBeLessThanOrEqual(Math.min(hi, 10))
        for (const h of t) { expect(h).toMatch(/^#[A-Za-z0-9]+$/); expect(SOC.BANNED.has(h.toLowerCase())).toBe(false) }
        expect(new Set(t).size).toBe(t.length)
      }
    }
  })
  it('uzun mətn: əvvəl təfsir, sonra tərcümə BÜTÖV çıxarılır (istinad qalır); heşteqlər qalır', () => {
    const big = { ...SHORT, verse: 'v '.repeat(600).trim(), tafsir: 't '.repeat(700).trim() }
    const c = SOC.caption(big, 'https://muslims.cc', 'instagram')
    expect(c.length).toBeLessThanOrEqual(2200)
    expect(c).not.toContain('t t t')
    expect(c).toContain('Tafsir Ibn Kathir (Abridged), 3:123-126')
    expect(tagsOf(c)[0]).toBe('#Quran')
  })
})

describe('social-seo — TikTok caption', () => {
  it('ilk sətir açar sözlər, 3–5 mövzu heşteqi, mənbələr + synthetic voice', () => {
    const c = FILMS.socialCaption(SHORT, 'https://muslims.cc', 'tiktok')
    expect(c.split('\n')[0]).toBe('The Day of Badr · Quran 3:123 · Animated Seerah map')
    expect(tagsOf(c)).toEqual(['#Quran', '#Seerah', '#IslamicHistory', '#BattleOfBadr', '#Tafsir'])
    expect(c).toMatch(/Translation: Saheeh International\nRecitation: Mishary Rashid Alafasy\nNarration: synthetic voice/)
    expect(c).not.toMatch(/#fyp|#viral|#foryou/i)
    const a = FILMS.socialCaption(AYAH, 'https://muslims.cc', 'tiktok')
    expect(a.split('\n')[0]).toBe('Surah Ar-Rum 30:50 · Quran recitation & translation')
    expect(tagsOf(a)).toEqual(['#Quran', '#QuranRecitation', '#SurahArRum', '#Tafsir'])
  })
  it('siyər olmayan xəritə (Musa) — #Seerah / seerah keçidi yox; naməlum şəbəkə və ya yararsız meta → köhnə caption', () => {
    const musa = SOC.caption({ ...SHORT, id: 's-l26-61-b', ref: '26:63' }, 'https://muslims.cc', 'instagram')
    expect(musa).not.toMatch(/#Seerah|\/en\/seerah/)
    expect(musa.split('\n')[0]).toBe('Musa and the Parting of the Sea · Quran 26:63 · Animated map')
    expect(FILMS.socialCaption(SHORT, 'https://muslims.cc', 'nope')).toBe(FILMS.caption(SHORT))
    expect(SOC.caption({ kind: 'long' }, '', 'instagram')).toBe(null)
  })
})
