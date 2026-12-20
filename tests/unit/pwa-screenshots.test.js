// Round 44 / 36: manifest ekran görüntüləri — fayl var, ölçü və növ düzgündür, cəmi həcm kiçikdir
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import sharp from 'sharp'

const mf = JSON.parse(fs.readFileSync(new URL('../../public/site.webmanifest', import.meta.url), 'utf8'))

describe('site.webmanifest — screenshots', () => {
  it('dar və geniş görüntülər var, hamısı webp', () => {
    const forms = mf.screenshots.map(s => s.form_factor)
    expect(forms.filter(f => f === 'narrow').length).toBeGreaterThanOrEqual(3)
    expect(forms.filter(f => f === 'wide').length).toBeGreaterThanOrEqual(1)
    for (const s of mf.screenshots) {
      expect(s.type).toBe('image/webp')
      expect(s.label).toBeTruthy()
      expect(s.src).toMatch(/^\/screenshots\/[a-z-]+\.webp$/)
    }
  })

  it('fayllar mövcuddur, ölçülər manifestə uyğundur, cəmi < 600 KB', async () => {
    let total = 0
    for (const s of mf.screenshots) {
      const file = new URL('../../public' + s.src, import.meta.url)
      const buf = fs.readFileSync(file)
      total += buf.length
      const meta = await sharp(buf).metadata()
      expect(meta.format).toBe('webp')
      expect(`${meta.width}x${meta.height}`).toBe(s.sizes)
    }
    expect(total).toBeLessThan(600 * 1024)
  })
})
