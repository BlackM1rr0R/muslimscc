// Klaviatura qısayolları (src/utils/shortcuts.js): siyahı, "g sonra X" ardıcıllığı, toqquşmalar
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { SHORTCUT_GROUPS, GO_KEYS, SEQ_TIMEOUT_MS, seqStep, isTypingTarget, modLabel, latinKey, isHelpKey } from '../../src/utils/shortcuts.js'
import { PAGES } from '../../src/seo/routes.js'

const ev = (key, at, o = {}) => ({ key, at, ctrl: false, meta: false, alt: false, typing: false, dialog: false, ...o })

describe('seqStep — g sonra X', () => {
  it('g q → quran, g p → prayer, g h → hadith', () => {
    for (const [k, route] of Object.entries(GO_KEYS)) {
      const a = seqStep(null, ev('g', 1000))
      expect(a.go).toBe(null)
      expect(a.state).toEqual({ at: 1000 })
      expect(seqStep(a.state, ev(k, 1500)).go).toBe(route)
    }
  })
  it('böyük hərf (Shift / Caps Lock) da işləyir', () => {
    const a = seqStep(null, ev('G', 0))
    expect(seqStep(a.state, ev('Q', 100)).go).toBe('quran')
  })
  it('vaxt keçibsə işləmir', () => {
    const a = seqStep(null, ev('g', 0))
    expect(seqStep(a.state, ev('q', SEQ_TIMEOUT_MS + 1)).go).toBe(null)
  })
  it('g olmadan tək hərf heç nə etmir', () => {
    expect(seqStep(null, ev('q', 0))).toEqual({ state: null, go: null })
  })
  it('başqa düymə ardıcıllığı qırır', () => {
    const a = seqStep(null, ev('g', 0))
    const b = seqStep(a.state, ev('x', 10))
    expect(b.state).toBe(null)
    expect(seqStep(b.state, ev('q', 20)).go).toBe(null)
  })
  it('yazı sahəsində, dialoqda, modifikatorla — heç vaxt', () => {
    for (const o of [{ typing: true }, { dialog: true }, { ctrl: true }, { meta: true }, { alt: true }]) {
      expect(seqStep(null, ev('g', 0, o)).state).toBe(null)
      expect(seqStep({ at: 0 }, ev('q', 10, o)).go).toBe(null)
    }
  })
  it('"Gamma" kimi uzun açar adları (məs. "GoBack") ardıcıllıq başlatmır', () => {
    expect(seqStep(null, ev('GoBack', 0)).state).toBe(null)
  })
})

describe('SHORTCUT_GROUPS', () => {
  it('bütün hədəf marşrutlar mövcuddur', () => {
    const keys = new Set(PAGES.map(r => r.key))
    for (const r of Object.values(GO_KEYS)) expect(keys.has(r)).toBe(true)
  })
  it('id-lər unikaldır, hər bəndin düyməsi var', () => {
    const ids = SHORTCUT_GROUPS.flatMap(g => g.items.map(i => `${g.id}.${i.id}`))
    expect(new Set(ids).size).toBe(ids.length)
    for (const g of SHORTCUT_GROUPS) for (const it of g.items) {
      expect(it.keys.length).toBeGreaterThan(0)
      for (const seq of it.keys) expect(seq.length).toBeGreaterThan(0)
    }
  })
  it('"g" ardıcıllığının ikinci hərfləri ekran oxuyucusu / brauzer modifikatoru tələb etmir və unikaldır', () => {
    const letters = Object.keys(GO_KEYS)
    expect(new Set(letters).size).toBe(letters.length)
    for (const k of letters) expect(k).toMatch(/^[a-z]$/)
  })
  it('hər qrupun və bəndin mətni 5 əsas dildə var (KeyboardShortcuts.jsx)', () => {
    const src = readFileSync('src/components/KeyboardShortcuts.jsx', 'utf8')
    for (const lang of ['az', 'en', 'ru', 'ar', 'tr']) {
      const block = src.split(`\n  ${lang}: {`)[1]?.split('\n  },')[0] || ''
      expect(block.length).toBeGreaterThan(100)
      for (const g of SHORTCUT_GROUPS) {
        expect(block).toContain(`g_${g.id}:`)
        for (const it of g.items) expect(block).toContain(`${it.id === 'close' ? 'close_' : it.id}:`)
      }
    }
  })
  it('siyahıdakı qlobal qısayollar Header.jsx-də həqiqətən var', () => {
    const hdr = readFileSync('src/components/Header.jsx', 'utf8')
    expect(hdr).toMatch(/key === "k"/)
    expect(hdr).toMatch(/e\.key === "\/"/)
    expect(hdr).toMatch(/isHelpKey\(e\.key\)/)
    expect(hdr).toContain('seqStep(')
  })
})

describe('düzülüşlər', () => {
  it('ərəb / rus düzülüşündə fiziki düymə (e.code)', () => {
    const a = seqStep(null, { ...ev('ل', 0), code: 'KeyG' })
    expect(a.state).toEqual({ at: 0 })
    expect(seqStep(a.state, { ...ev('й', 50), code: 'KeyQ' }).go).toBe('quran')
  })
  it('latın hərfi varsa e.key üstündür (Dvorak)', () => {
    expect(latinKey('g', 'KeyU')).toBe('g')
    expect(latinKey('Enter', 'Enter')).toBe('')
    expect(latinKey('Shift', 'ShiftLeft')).toBe('')
  })
  it('"?" və ərəb "؟"', () => {
    expect(isHelpKey('?')).toBe(true)
    expect(isHelpKey('؟')).toBe(true)
    expect(isHelpKey('/')).toBe(false)
  })
})

describe('köməkçilər', () => {
  it('isTypingTarget', () => {
    expect(isTypingTarget({ nodeType: 1, tagName: 'INPUT' })).toBe(true)
    expect(isTypingTarget({ nodeType: 1, tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isTypingTarget({ nodeType: 1, tagName: 'BUTTON' })).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
  it('modLabel', () => {
    expect(modLabel(true)).toBe('⌘')
    expect(modLabel(false)).toBe('Ctrl')
  })
})
