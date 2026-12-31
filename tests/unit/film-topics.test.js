// /videos «Bizim filmlər»: filmin mövzusu yalnız bildiyimiz sahələrdən çıxır
import { describe, it, expect } from 'vitest'
import { FILM_TOPICS, filmTopic } from '../../src/utils/siteVideos.js'

describe('filmTopic', () => {
  it('hadisə → siyər, xəritə → peyğəmbərlər, toplu → mövzu, qalan → ayə', () => {
    expect(filmTopic({ kind: 'short', title: 'The Battle of Badr | Quran 8:9 | Animated Seerah Map', eventId: 'badr' })).toBe('seerah')
    expect(filmTopic({ kind: 'short', title: 'Musa and the Parting of the Sea | Quran 26:63 | Animated Map', eventId: null })).toBe('prophets')
    expect(filmTopic({ kind: 'long', title: 'Gratitude in the Quran | 6 Ayahs with Tafsir Ibn Kathir', eventId: null })).toBe('themes')
    expect(filmTopic({ kind: 'short', title: 'Surah Al-Mulk 67:15 | Quran Recitation & Translation', eventId: null })).toBe('ayah')
    expect(FILM_TOPICS).toHaveLength(4)
  })
})
