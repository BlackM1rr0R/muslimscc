// ═══════════════════════════════════════════════════════
// /universe-to-kaaba — «Kainatdan Kəbəyə»: miqyas məlumatı və saf hesab (dildən asılı olmayan hissə).
// • Enlər (m) — göstərilən obyektin ölçüsü: mənbələr UV_SRC. Ərəbistan və Məkkə görünüşünün eni mənbədən deyil,
//   səhnənin öz (sxematik) enidir — mətn bunu deyir.
// • Kəbə / Məkkə üçün «fiziki mərkəz» iddiası YOXDUR; ayə və hədis yoxdur.
// Mətnlər: uvText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════
export const UV_SRC = {
  wObs: { label: 'Wikipedia — Observable universe', lang: 'en', url: 'https://en.wikipedia.org/wiki/Observable_universe' },
  nasaMw: { label: 'NASA — The Milky Way Galaxy', lang: 'en', url: 'https://imagine.gsfc.nasa.gov/features/cosmic/milkyway_info.html' },
  nasaNep: { label: 'NASA — Neptune: Facts', lang: 'en', url: 'https://science.nasa.gov/neptune/neptune-facts/' },
  nasaEarth: { label: 'NASA — Earth: Facts', lang: 'en', url: 'https://science.nasa.gov/earth/facts/' },
  wArabia: { label: 'Wikipedia — Arabian Peninsula', lang: 'en', url: 'https://en.wikipedia.org/wiki/Arabian_Peninsula' },
  tdvMekke: { label: 'TDV İslâm Ansiklopedisi — Mekke', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/mekke' },
  wMecca: { label: 'Wikipedia — Mecca', lang: 'en', url: 'https://en.wikipedia.org/wiki/Mecca' },
  tdvKabe: { label: 'TDV İslâm Ansiklopedisi — Kâbe', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kabe' },
  wKaaba: { label: 'Wikipedia — Kaaba', lang: 'en', url: 'https://en.wikipedia.org/wiki/Kaaba' },
}

export const LY = 9.4607e15   // işıq ili, metrlə
// w — görünüşün eni (m). Mənbədən: universe, galaxy, solar (Neptunun orbiti: 2 × 4,5 mlrd km), earth.
export const UV_STAGES = [
  { id: 'cosmos', w: 93e9 * LY, src: ['wObs'] },
  { id: 'galaxy', w: 1e5 * LY, src: ['nasaMw'] },
  { id: 'solar', w: 9e12, src: ['nasaNep'] },
  { id: 'earth', w: 1.2756e7, src: ['nasaEarth'] },
  { id: 'arabia', w: 2.6e6, src: ['wArabia'] },
  { id: 'makkah', w: 1.2e4, src: ['tdvMekke', 'wMecca'] },
  { id: 'kaaba', w: 120, src: ['tdvKabe', 'wKaaba'] },
]
export const UV_LAST = UV_STAGES.length - 1
export const UV_FACTS = [
  { id: 'sun', src: ['nasaMw'] },
  { id: 'light', src: ['nasaNep'] },
  { id: 'kaabaSize', src: ['tdvKabe', 'wKaaba'] },
  { id: 'valley', src: ['tdvMekke'] },
]
export const MAKKAH = { lat: 21.4225, lon: 39.82333 }

/** u ∈ [0, 6] → görünüşün eni (m): pillələr arası loqarifmik. */
export function widthAt(u) {
  const x = Math.min(UV_LAST, Math.max(0, u))
  const i = Math.min(UV_LAST - 1, Math.floor(x)), f = x - i
  return Math.exp(Math.log(UV_STAGES[i].w) * (1 - f) + Math.log(UV_STAGES[i + 1].w) * f)
}
export const stageAt = (u) => Math.min(UV_LAST, Math.max(0, Math.round(u)))

/** Metr → { unit, n }: vahid mətnin açarıdır (uvText → w[unit]). */
export function widthUnit(m) {
  if (m >= 1e9 * LY) return { unit: 'bly', n: m / (1e9 * LY) }
  if (m >= 1e6 * LY) return { unit: 'mly', n: m / (1e6 * LY) }
  if (m >= LY) return { unit: 'ly', n: m / LY }
  if (m >= 1e12) return { unit: 'bkm', n: m / 1e12 }
  if (m >= 1e9) return { unit: 'mkm', n: m / 1e9 }
  if (m >= 1000) return { unit: 'km', n: m / 1000 }
  return { unit: 'm', n: m }
}
