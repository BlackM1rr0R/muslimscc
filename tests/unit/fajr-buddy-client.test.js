// Sübh yoldaşı — klient: gizli keçid, mətnlərin tamlığı, gecikmə dəqiqəsi server ilə eynidir
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { require } from './server-helpers.js'
import { buddyLink, parseBuddyHash } from '../../src/api/fajrBuddy.js'
import { FB } from '../../src/components/p3/fajrBuddyText.js'

const { NUDGE_DELAY_MS } = require('../../server/fajrBuddy.js')

describe('Sübh yoldaşı klienti', () => {
  it('keçid ↔ fraqment', () => {
    const tok = 'a'.repeat(42) + '-'
    const url = new URL(buddyLink('https://muslims.cc', '/en/fajr-buddy', tok))
    expect(url.search).toBe('')                       // token sorğu hissəsinə (server jurnalına) düşmür
    expect(parseBuddyHash(url.hash)).toBe(tok)
    for (const bad of ['', '#t=qısa', `#x=${tok}`, null]) expect(parseBuddyHash(bad)).toBe('')
  })
  it('5 dildə eyni açarlar; gecikmə serverdəki kimidir', () => {
    const min = NUDGE_DELAY_MS / 60000
    expect(fs.readFileSync('src/pages/FajrBuddyPage.jsx', 'utf8')).toContain(`const DELAY_MIN = ${min} `)
    for (const l of ['az', 'en', 'ru', 'tr', 'ar']) {
      expect(Object.keys(FB[l]).sort()).toEqual(Object.keys(FB.en).sort())
      expect(Object.keys(FB[l].err).sort()).toEqual(Object.keys(FB.en.err).sort())
      expect(FB[l].how(min).join(' ')).toContain(String(min))
    }
  })
})
