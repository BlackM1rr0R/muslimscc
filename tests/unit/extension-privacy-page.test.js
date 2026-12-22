// Brauzer əlavəsinin məxfilik bəyanatı saytda açıq ünvandadır (Chrome Web Store tələbi): /extension/privacy
// Mətn extension/store/PRIVACY.md ilə eyni qalmalıdır
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'

const md = fs.readFileSync('extension/store/PRIVACY.md', 'utf8').replace(/\r\n/g, '\n')
const page = fs.readFileSync('public/extension/privacy/index.html', 'utf8')
const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ')

describe('/extension/privacy', () => {
  it('PRIVACY.md-nin hər bəndi səhifədədir (en və az)', () => {
    const bullets = md.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).replace(/\*\*/g, '').replace(/\s+/g, ' '))
    expect(bullets.length).toBeGreaterThanOrEqual(12)
    const text = plain(page)
    for (const b of bullets) expect(text, b.slice(0, 60)).toContain(b)
  })
  it('indekslənmir, kənar skript yoxdur', () => {
    expect(page).toContain('<meta name="robots" content="noindex">')
    expect(page).not.toMatch(/<script/i)
  })
})
