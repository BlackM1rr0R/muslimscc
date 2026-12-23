// Qulaqlıq düyməsi ilə zikr (/dhikr): səssizə yaxın WAV, zəng qaydası (33 və hədəf), dəstək yoxlaması,
// SSR = ilk render (düymə söndürülüb, boş role="alert" yoxdur), DhikrPage-ə qoşulma.
import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { ACTIONS, chimeFor, makeQuietWav, mediaSessionSupported, playChime } from '../../src/components/dhikr/headphoneSession.js'

const ROOT = path.resolve(__dirname, '..', '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')

describe('səssizə yaxın WAV', () => {
  it('düzgün RIFF/WAVE başlığı, 8 kHz, 16 bit, mono, 6 saniyə', () => {
    const b = makeQuietWav()
    const v = new DataView(b.buffer)
    const s = (o, n) => String.fromCharCode(...b.slice(o, o + n))
    expect(s(0, 4)).toBe('RIFF'); expect(s(8, 4)).toBe('WAVE'); expect(s(12, 4)).toBe('fmt '); expect(s(36, 4)).toBe('data')
    expect(v.getUint16(20, true)).toBe(1)        // PCM
    expect(v.getUint16(22, true)).toBe(1)        // mono
    expect(v.getUint32(24, true)).toBe(8000)
    expect(v.getUint16(34, true)).toBe(16)
    expect(v.getUint32(40, true)).toBe(6 * 8000 * 2)
    expect(b.length).toBe(44 + 6 * 8000 * 2)
    expect(v.getUint32(4, true)).toBe(b.length - 8)
  })
  it('eşidilməz (±1 vahid), amma tam sıfır deyil', () => {
    const v = new DataView(makeQuietWav(0.01).buffer)
    let max = 0, nonZero = 0
    for (let i = 44; i < v.byteLength; i += 2) { const x = Math.abs(v.getInt16(i, true)); max = Math.max(max, x); if (x) nonZero++ }
    expect(max).toBe(1)
    expect(nonZero).toBeGreaterThan(0)
  })
})

describe('zəng qaydası', () => {
  it('hər 33-də dövrə, hədəfdə iki tonlu zəng, qalanında heç nə', () => {
    expect(chimeFor(0, 33)).toBe(null)
    expect(chimeFor(1, 33)).toBe(null)
    expect(chimeFor(33, 33)).toBe('done')
    expect(chimeFor(33, 100)).toBe('round')
    expect(chimeFor(66, 100)).toBe('round')
    expect(chimeFor(99, 100)).toBe('round')
    expect(chimeFor(100, 100)).toBe('done')
    expect(chimeFor(34, 100)).toBe(null)
    const rounds = Array.from({ length: 100 }, (_, i) => chimeFor(i + 1, 100)).filter(Boolean)
    expect(rounds).toEqual(['round', 'round', 'round', 'done'])
  })
  it('playChime səs konteksti olmadan və ya xəta ilə yıxılmır', () => {
    expect(() => playChime(null, 'done')).not.toThrow()
    expect(() => playChime({ createOscillator() { throw new Error('x') }, currentTime: 0 }, 'round')).not.toThrow()
    let made = 0
    const node = () => ({ connect() {}, start() {}, stop() {}, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } })
    const ac = { currentTime: 0, destination: {}, createOscillator() { made++; return node() }, createGain: node }
    playChime(ac, 'done'); expect(made).toBe(2)
    playChime(ac, 'round'); expect(made).toBe(3)
  })
})

describe('dəstək', () => {
  it('Media Session yoxdursa — false', () => {
    expect(mediaSessionSupported(null)).toBe(false)
    expect(mediaSessionSupported({})).toBe(false)
    expect(mediaSessionSupported({ mediaSession: {} })).toBe(false)
    expect(mediaSessionSupported({ mediaSession: { setActionHandler() {} } })).toBe(true)
    expect(ACTIONS).toEqual(['play', 'pause', 'nexttrack', 'previoustrack'])
  })
})

describe('SSR və qoşulma', () => {
  beforeAll(() => { globalThis.React = React })
  it('ilk render: «Başla» söndürülüb (dəstək mount-dan sonra yoxlanır), status boş və role="status"', async () => {
    const { default: HeadphoneDhikr } = await import('../../src/components/dhikr/HeadphoneDhikr.jsx')
    for (const lang of ['az', 'ar']) {
      const html = renderToString(h(HeadphoneDhikr, { lang, name: 'x', count: 3, target: 33, onPress: () => {} }))
      expect(html).toMatch(/data-testid="hp-start"[^>]*disabled|disabled=""[^>]*data-testid="hp-start"/)
      expect(html).toContain('role="status"')
      expect(html).not.toContain('role="alert"')
      expect(html).toContain('data-state="idle"')
    }
  })
  it('DhikrPage cari zikrin sayğacına qoşur və mediaBusy-yə hörmət edir', () => {
    const page = read('src/pages/DhikrPage.jsx')
    expect(page).toMatch(/<HeadphoneDhikr lang=\{lang\} name=\{pickUi\(dhikr, lang, 'en'\)\} count=\{count\} target=\{dhikr\.target\}/)
    expect(page).toMatch(/onPress=\{\(\) => \{ handleTap\(\)/)
    const comp = read('src/components/dhikr/HeadphoneDhikr.jsx')
    expect(comp).toMatch(/if \(isMediaBusy\(\)\) \{ setState\('busy'\); return \}/)
    expect(comp).toMatch(/useEffect\(\(\) => \(\) => release\(\), \[release\]\)/)
  })
})
