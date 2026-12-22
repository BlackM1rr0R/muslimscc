// Mehrab tağı formaları (utils/archShape.js), .ui-arch maskası (styles/arch.css) və
// boş vəziyyət illüstrasiyası (components/ornament/EmptyState.jsx)
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import React, { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { archCurvePath, archMaskUri, mihrabPath } from '../../src/utils/archShape.js'

// Vitest (node) JSX-i klassik rejimdə çevirir — komponent React qlobalını gözləyir
globalThis.React = React
const { default: ArchDivider } = await import('../../src/components/ornament/ArchDivider.jsx')
const { default: EmptyState, EmptyArt } = await import('../../src/components/ornament/EmptyState.jsx')

const nums = (d) => d.match(/-?\d+(?:\.\d+)?/g).map(Number)

describe('archShape', () => {
  it('tağ qutuya sığır: dabanlar alt künclərdə, təpə ortada yuxarıda', () => {
    const d = archCurvePath(100, 12)
    expect(d.startsWith('M100 12')).toBe(true)
    expect(d.endsWith('0 12Z')).toBe(true)
    expect(d).toContain(' 50 0A')
    // iki qövs (Osmanlı pencî kemeri — iki mərkəzli sivri tağ)
    expect(d.match(/A/g)).toHaveLength(2)
  })
  it('qeyri-bərabər miqyas — ellips qövsü (rx/ry nisbəti en/hündürlük nisbətinə uyğundur)', () => {
    const [, , rx, ry] = nums(archCurvePath(100, 12))
    expect(rx).toBeCloseTo(60, 1)         // r = 0,6·aşırım → 1,2 · 50
    expect(ry).toBeGreaterThan(12)        // sivri tağ — radius hündürlükdən böyük
  })
  it('mehrab: çiyinlər dikdir, forma qutudan çıxmır', () => {
    const d = mihrabPath(16, 22)
    expect(d.startsWith('M16 22L16 ')).toBe(true)
    expect(d.endsWith('L0 22')).toBe(true)
    const xs = nums(d.replace(/A[\d.]+ [\d.]+ 0 [01] [01] /g, 'A')).filter((_, i) => i % 2 === 0)
    for (const x of xs) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(16) }
  })
  it('arch.css-dəki maska archMaskUri(100, 12) ilə eynidir', () => {
    const css = readFileSync('src/styles/arch.css', 'utf8')
    expect(css).toContain(`url("${archMaskUri(100, 12)}")`)
  })
})

describe('ArchDivider və EmptyState', () => {
  it('ayırıcı bəzəkdir (aria-hidden), mətn yoxdur', () => {
    const html = renderToStaticMarkup(createElement(ArchDivider, { align: 'start' }))
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('ui-arch-div--start')
    expect(html.replace(/<[^>]+>/g, '')).toBe('')
  })
  it('illüstrasiya ekran oxuyucusundan gizlidir, mətnlər görünür', () => {
    const html = renderToStaticMarkup(createElement(EmptyState, { icon: 'hifz', title: 'Boşdur', text: 'Hələ heç nə yoxdur', role: 'status', testId: 'x' }))
    expect(html).toMatch(/<span class="es-art" aria-hidden="true">/)
    expect(html).toContain('<strong>Boşdur</strong>')
    expect(html).toContain('<p>Hələ heç nə yoxdur</p>')
    expect(html).toContain('role="status"')
    expect(html).toContain('data-testid="x"')
  })
  it('boş role="alert" yaranmır və boş mətn elementi çəkilmir', () => {
    const html = renderToStaticMarkup(createElement(EmptyState, { icon: 'edit' }))
    expect(html).not.toContain('role=')
    expect(html).not.toContain('<strong>')
    expect(html).not.toContain('<p>')
  })
  it('illüstrasiya deterministikdir (prerender və ilk render eyni)', () => {
    const a = renderToStaticMarkup(createElement(EmptyArt, { icon: 'duas' }))
    const b = renderToStaticMarkup(createElement(EmptyArt, { icon: 'duas' }))
    expect(a).toBe(b)
  })
  it('sonsuz animasiyalar yalnız siçanlı ekranda və hərəkət azaldılmayanda', () => {
    const css = readFileSync('src/styles/EmptyState.css', 'utf8')
    const blocks = css.split('@media').filter((b) => /infinite/.test(b))
    expect(blocks.length).toBeGreaterThan(0)
    for (const b of blocks) {
      expect(b).toMatch(/prefers-reduced-motion: no-preference/)
      expect(b).toMatch(/pointer: fine/)
      expect(b).toMatch(/html:not\(\.a11y-reduce-motion\)/)
    }
  })
})
