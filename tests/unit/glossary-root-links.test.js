// /quran-roots → lüğət terminləri (data/glossaryRoots) — keçidlər həqiqi /glossary/<id> səhifələrinə aparır
import { describe, it, expect } from 'vitest'
import { GLOSSARY_ROOTS } from '../../src/data/glossaryRoots.js'
import { pathFor, isDetailParam } from '../../src/seo/routes.js'

describe('kök → lüğət keçidləri', () => {
  it('hər termin id-si mövcud lüğət detal səhifəsidir', () => {
    for (const id of Object.keys(GLOSSARY_ROOTS)) {
      expect(isDetailParam('glossary', id), id).toBe(true)
      expect(pathFor('glossary', 'en', id)).toBe(`/en/glossary/${id}`)
    }
  })
  it('bir kökün bir neçə termini ola bilər (hamısı göstərilir)', () => {
    const m = new Map()
    for (const [id, [root]] of Object.entries(GLOSSARY_ROOTS)) m.set(root, [...(m.get(root) || []), id])
    expect(m.size).toBeGreaterThan(10)
  })
})
