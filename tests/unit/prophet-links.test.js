// Peyğəmbərlər arası keçidlər (data/prophetIds) — QURAN_PROPHETS və islamicHistory PROPHETS ilə uyğunluq
import { describe, it, expect } from 'vitest'
import { PROPHET_IDS, prophetIdOf, prophetNumOf, prophetHash, parseProphetHash } from '../../src/data/prophetIds.js'
import { QURAN_PROPHETS } from '../../src/data/quranProphets.js'
import { PROPHETS } from '../../src/data/islamicHistory.js'
import { TREE_NODES } from '../../src/data/prophetTree.js'

describe('prophetIds', () => {
  it('num → id cədvəli QURAN_PROPHETS ilə eynidir', () => {
    expect(PROPHET_IDS).toHaveLength(QURAN_PROPHETS.length)
    for (const p of QURAN_PROPHETS) {
      expect(prophetIdOf(p.num)).toBe(p.id)
      expect(prophetNumOf(p.id)).toBe(p.num)
    }
  })
  it('/history PROPHETS-in hər nömrəsinin /quran-prophets id-si var; şəcərə düyünləri də', () => {
    for (const p of PROPHETS) expect(prophetIdOf(p.num), String(p.num)).toBeTruthy()
    for (const n of Object.values(TREE_NODES)) if (n.num) expect(prophetIdOf(n.num)).toBeTruthy()
  })
  it('heş: #prophet-N', () => {
    expect(prophetHash(6)).toBe('#prophet-6')
    expect(parseProphetHash('#prophet-6')).toBe(6)
    expect(parseProphetHash('#prophet-26')).toBe(0)
    expect(parseProphetHash('#prophet-x')).toBe(0)
    expect(parseProphetHash('')).toBe(0)
    expect(prophetIdOf(99)).toBe('')
  })
})
