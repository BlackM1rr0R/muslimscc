// Sayt qaydası: sənətdə canlı təsviri yoxdur — heyvan / insan emojisi menyuda, uşaq bölməsində,
// Quran heyvanlarında və fil saatında göstərilmir (round 44, F/15–16).
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { QURAN_ANIMALS } from '../../src/data/quranAnimals'
import { NAV_ITEMS } from '../../src/data/navigation'

// Heyvan, insan, insan üzü və bədən fiqurları (əl jestləri 🤲 🤝 buraya daxil deyil)
const LIVING = /[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}\u{1F466}-\u{1F487}\u{1F9D1}-\u{1F9DF}\u{1F574}-\u{1F57A}\u{1F3C2}-\u{1F3C4}\u{1F3C7}\u{1F3CA}-\u{1F3CC}\u{1F6B4}-\u{1F6B6}\u{1F645}-\u{1F64B}\u{1F64D}-\u{1F64E}\u{1F54A}\u{1F577}\u{1FAB0}-\u{1FABF}\u{1F930}-\u{1F931}\u{1F934}-\u{1F93E}\u{1F47C}\u{1F385}\u{1F600}-\u{1F637}\u{1F642}-\u{1F644}]/u

describe('canlı təsviri yoxdur', () => {
  it('menyu ikonlarının ehtiyat emojisi canlı deyil', () => {
    const bad = NAV_ITEMS.filter(i => typeof i.icon === 'string' && LIVING.test(i.icon)).map(i => `${i.key} ${i.icon}`)
    expect(bad).toEqual([])
  })
  it('Quran heyvanlarında emoji yoxdur, medalyon üçün kök var', () => {
    for (const a of QURAN_ANIMALS) {
      expect(a.emoji, a.id).toBeUndefined()
      expect([...a.root].length, a.id).toBeGreaterThan(1)
    }
  })
  for (const f of ['src/components/QuranAnimals.jsx', 'src/data/quranAnimals.js', 'src/pages/KidsPage.jsx', 'src/components/ElephantClock.jsx', 'src/pages/CalendarPage.jsx', 'src/data/navigation.js']) {
    it(`${f}: heyvan / insan emojisi yoxdur`, () => {
      const lines = fs.readFileSync(f, 'utf8').split('\n').filter(l => LIVING.test(l))
      expect(lines).toEqual([])
    })
  }
})
