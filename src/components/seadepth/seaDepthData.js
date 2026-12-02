// ═══════════════════════════════════════════════════════
// /sea-depth — «Dənizin dərinliyi» — məlumat və saf hesablar (dildən asılı olmayan hissə).
// • Zonaların sərhədləri NOAA National Ocean Service səhifəsindəndir: işıqlı zona 0–200 m, alatoran 200–1000 m,
//   1000 m-dən aşağı günəş işığı çatmır (gecəyarısı 1000–4000, abissal 4000–6000, hadal 6000 m-dən dərin).
// • Son dərinlik — Çelencer çökəkliyi, təxminən 10 935 m (NOAA, «How deep is the ocean?»).
// • lightAt — yalnız şəklin parlaqlığıdır (zonalara uyğun çəkilib), ölçü deyil.
// Ayə (24:40) yalnız generatordandır: scripts/build-seadepth-ayah.mjs.
// ═══════════════════════════════════════════════════════

export const SEA_REF = '24:40'

export const SEA_SRC = {
  light: { label: 'NOAA National Ocean Service — How far does light travel in the ocean?', lang: 'en', url: 'https://oceanservice.noaa.gov/facts/light_travel.html' },
  depth: { label: 'NOAA National Ocean Service — How deep is the ocean?', lang: 'en', url: 'https://oceanservice.noaa.gov/facts/oceandepth.html' },
}

export const SEA_ZONES = [
  { id: 'sunlight', from: 0, to: 200, src: ['light'] },
  { id: 'twilight', from: 200, to: 1000, src: ['light'] },
  { id: 'midnight', from: 1000, to: 4000, src: ['light', 'depth'] },
  { id: 'abyss', from: 4000, to: 6000, src: ['light'] },
  { id: 'hadal', from: 6000, to: 10935, src: ['light', 'depth'] },
]
export const MAX_DEPTH = SEA_ZONES[SEA_ZONES.length - 1].to

export const srcList = (ids) => ids.map(id => SEA_SRC[id])

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** Sürüşmənin payı (0…1) → dərinlik, metr. Hər zona sürüşmənin eyni payını tutur (miqyas xətti deyil). */
export function depthAt(p) {
  const x = clamp01(p) * SEA_ZONES.length
  const i = Math.min(SEA_ZONES.length - 1, Math.floor(x))
  const z = SEA_ZONES[i]
  return Math.round(z.from + (z.to - z.from) * (x - i))
}

/** Dərinlik → zonanın sıra nömrəsi (sərhəddəki metr alt zonaya aiddir) */
export function zoneIndexAt(d) {
  const i = SEA_ZONES.findIndex(z => d < z.to)
  return i < 0 ? SEA_ZONES.length - 1 : i
}

/** Şəklin parlaqlığı 0…1: 200 m-ə qədər sürətlə azalır, 1000 m-də sıfırdır */
export function lightAt(d) {
  if (d <= 0) return 1
  if (d >= 1000) return 0
  if (d <= 200) return 1 - 0.8 * (d / 200)
  return 0.2 * (1 - (d - 200) / 800) ** 2
}

/** 10935 → "10 935" / "10,935" / "10.935" (Intl lazım deyil — hər kadrda çağırılır) */
export function fmtMeters(n, lang) {
  const sep = lang === 'en' || lang === 'ar' ? ',' : lang === 'tr' ? '.' : ' '
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep)
}
