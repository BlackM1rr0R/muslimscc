// «Ayəyə keç» combobox-u (components/quran/AyahJump.jsx + ayahPicker.js) — 2026-12-10
import { describe, it, expect } from 'vitest'
import React, { createElement, createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { normDigits, ayahMatches, parseAyah, previewWords, moveActive } from '../../src/components/quran/ayahPicker.js'

globalThis.React = React
const { default: AyahJump } = await import('../../src/components/quran/AyahJump.jsx')

describe('ayahPicker', () => {
  it('ərəb-hind və fars rəqəmləri ASCII-yə çevrilir, qalanı atılır', () => {
    expect(normDigits('٥٠')).toBe('50')
    expect(normDigits('۲۸۶')).toBe('286')
    expect(normDigits(' 9a0 ')).toBe('90')
    expect(normDigits(null)).toBe('')
  })
  it('süzgəc: nömrə sorğu ilə başlayır, dəqiq uyğun birincidir', () => {
    expect(ayahMatches(286, '')).toHaveLength(286)
    expect(ayahMatches(286, '5')).toEqual([5, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59])
    expect(ayahMatches(286, '28')[0]).toBe(28)
    expect(ayahMatches(286, '28')).toEqual([28, 280, 281, 282, 283, 284, 285, 286])
    expect(ayahMatches(286, '300')).toEqual([])
    expect(ayahMatches(7, '٣')).toEqual([3])
    expect(ayahMatches(7, '0')).toHaveLength(7)   // aparıcı sıfır — süzgəc yox
  })
  it('parseAyah: yalnız 1…N', () => {
    expect(parseAyah('90', 286)).toBe(90)
    expect(parseAyah('٩٠', 286)).toBe(90)
    expect(parseAyah('300', 286)).toBeNull()
    expect(parseAyah('0', 286)).toBeNull()
    expect(parseAyah('', 286)).toBeNull()
  })
  it('ilk sözlər: uzun mətn kəsilir, HTML atılır, boş mətn boşdur', () => {
    expect(previewWords('one two three four five six seven eight nine')).toBe('one two three four five six seven…')
    expect(previewWords('Alif <sup>1</sup> Lam Mim', 7)).toBe('Alif 1 Lam Mim')
    expect(previewWords(undefined)).toBe('')
  })
  it('ox düymələri hüdudda qalır; ilk ↓ birinci, ilk ↑ sonuncu', () => {
    expect(moveActive(-1, 'ArrowDown', 10)).toBe(0)
    expect(moveActive(-1, 'ArrowUp', 10)).toBe(9)
    expect(moveActive(9, 'ArrowDown', 10)).toBe(9)
    expect(moveActive(0, 'ArrowUp', 10)).toBe(0)
    expect(moveActive(2, 'PageDown', 10)).toBe(9)
    expect(moveActive(5, 'Home', 10)).toBe(0)
    expect(moveActive(0, 'ArrowDown', 0)).toBe(-1)
  })
})

describe('AyahJump — combobox nişanlaması', () => {
  const labels = { jump: 'Ayəyə keç', field: 'Ayənin nömrəsi', go: 'Keç', list: 'Ayələr', show: 'Aç', hide: 'Bağla', range: n => `1 ilə ${n} arasında rəqəm yazın`, count: n => `Uyğun ayə sayı: ${n}` }
  const html = renderToStaticMarkup(createElement(AyahJump, {
    total: 286, current: 50, labels, onJump() {}, onClose() {}, inputRef: createRef(), triggerRef: createRef(),
    optionLabel: n => `${n}-ci ayə`, preview: n => (n === 1 ? 'Bu, o Kitabdır…' : ''), previewLang: 'az',
  }))
  it('rəqəm şəbəkəsi yoxdur — bir combobox və listbox', () => {
    expect(html).not.toContain('qp-jump__grid')
    expect(html).toMatch(/<input[^>]*role="combobox"[^>]*aria-expanded="true"[^>]*aria-controls="qp-jump-list"/)
    expect(html).toContain('aria-autocomplete="list"')
    expect(html).toMatch(/<label[^>]*for="qp-jump-input"[^>]*>Ayənin nömrəsi</)
    expect(html).toContain('role="listbox"')
    expect((html.match(/role="option"/g) || []).length).toBe(286)
    expect(html).toContain('1–286')
  })
  it('sətrin adı nömrə + ilk sözlər; cari ayə işarələnir; boş role=alert yoxdur', () => {
    expect(html).toContain('aria-label="1-ci ayə: Bu, o Kitabdır…"')
    expect(html).toContain('aria-label="2-ci ayə"')
    expect(html).toMatch(/id="qp-jump-opt-50"[^>]*class="qp-combo__opt is-current"/)
    expect(html).not.toContain('role="alert"')
  })
})
