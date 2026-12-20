// public/widget.js — data-size (sm | md | lg): CSS zoom sinfi, 6 KB həddi saxlanır
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(__dirname, '../..')
const code = fs.readFileSync(path.join(ROOT, 'public/widget.js'), 'utf8')
const src = fs.readFileSync(path.join(ROOT, 'src/widget/widget.src.js'), 'utf8')
const page = fs.readFileSync(path.join(ROOT, 'src/pages/WidgetPage.jsx'), 'utf8')

describe('widget data-size', () => {
  it('qurulmuş fayl ölçü siniflərini daşıyır və 6 KB-dan kiçikdir', () => {
    expect(code).toContain('.s{zoom:.8}')
    expect(code).toContain('.g{zoom:1.2}')
    expect(Buffer.byteLength(code)).toBeLessThan(6 * 1024)
  })
  it('mənbədə size yalnız sm/lg ilə sinif verir (atribut mətni HTML-ə düşmür)', () => {
    expect(src).toMatch(/o\.size == 'sm' \? ' s' : o\.size == 'lg' \? ' g' : ''/)
  })
  it('konfiqurator: data-size kodda, cədvəldə və seçimdə', () => {
    expect(page).toContain("'theme', 'size'")
    expect(page).toContain("{ key: 'size', code: 'data-size'")
    expect(page).toContain('data-testid="wg-size"')
  })
})
