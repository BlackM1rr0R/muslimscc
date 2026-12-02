// ═══════════════════════════════════════════════════════
// /nashtifan — «Nəştifan yel dəyirmanları»: məlumat və saf model (dildən asılı olmayan hissə).
// QAYDA: hər iddianın mənbəsi var (NS_SRC); Nehdəki ölçülər Nəştifana aid edilmir. İnsan və canlı çəkilmir.
//
// MODEL (sadələşdirilmiş): dəyirman sabitdir, giriş açıqlığı bir tərəfdədir (rəsmdə yuxarı — şimal; Nehdəki kimi),
// girişin sol yarısını yarımdivar bağlayır → külək yalnız çarxın sağ yarısını itələyir → çarx saat əqrəbi
// istiqamətində dönür. Təsir edən külək = sürət × cos(bucaq) × həsirin açıqlığı; arxadan əsən külək çarxı döndərmir
// (real dəyirmanda burulğanlar ola bilər — modeldə yoxdur). Daşı yerindən tərpətmək üçün hədd var.
// Dövr sayı rəqəmlə göstərilmir: mənbə vermir. Fırlanma sürəti yalnız görüntüdür.
// ═══════════════════════════════════════════════════════

export const NS_SRC = {
  asbad: { label: 'ویکی‌پدیا — آسباد', lang: 'fa', url: 'https://fa.wikipedia.org/wiki/%D8%A2%D8%B3%D8%A8%D8%A7%D8%AF' },
  town: { label: 'ویکی‌پدیا — نشتیفان', lang: 'fa', url: 'https://fa.wikipedia.org/wiki/%D9%86%D8%B4%D8%AA%DB%8C%D9%81%D8%A7%D9%86' },
  townEn: { label: 'Wikipedia — Nashtifan', lang: 'en', url: 'https://en.wikipedia.org/wiki/Nashtifan' },
  nasa: { label: 'D. G. Shepherd — Historical Development of the Windmill (NASA CR-4337, 1990)', lang: 'en', url: 'https://ntrs.nasa.gov/citations/19910012312' },
  wind: { label: 'Wikipedia — 120-day wind', lang: 'en', url: 'https://en.wikipedia.org/wiki/120-day_wind' },
  panemone: { label: 'Wikipedia — Panemone windmill', lang: 'en', url: 'https://en.wikipedia.org/wiki/Panemone_windmill' },
}

// ── İdarəetmə ──
export const DIRS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] // küləyin əsdiyi tərəf
export const MATS = ['open', 'half', 'closed']
export const MAX_WIND = 100 // km/saat
export const START_AT = 10 // daşı yerindən tərpədən hədd (model)
const MAT_F = { open: 1, half: 0.5, closed: 0 }

export const dirAngle = (dir) => Math.max(0, DIRS.indexOf(dir)) * 45

/** Çarxa təsir edən külək (km/saat ilə eyni miqyasda) */
export function drive({ dir = 'n', speed = 35, mat = 'open' } = {}) {
  const c = Math.cos(dirAngle(dir) * Math.PI / 180)
  return c > 1e-6 ? +(Math.max(0, speed) * c * (MAT_F[mat] ?? 1)).toFixed(2) : 0
}

/** Status açarı (nashtifanText.status) */
export function stateFor(o = {}) {
  const { dir = 'n', speed = 35, mat = 'open' } = o
  if (!(speed > 0)) return 'calm'
  if (mat === 'closed') return 'closed'
  if (Math.cos(dirAngle(dir) * Math.PI / 180) <= 1e-6) return dir === 'e' || dir === 'w' ? 'side' : 'behind'
  const p = drive({ dir, speed, mat })
  if (p < START_AT) return 'weak'
  if (p < 25) return 'slow'
  if (p < 50) return 'steady'
  return 'fast'
}

/** Görüntüdə dövr/saniyə (yalnız animasiya üçün) */
export function turnRate(o) {
  const p = drive(o)
  return p < START_AT ? 0 : +(0.03 + p * 0.005).toFixed(3)
}

// ── Çarx: 8 pər, plan və kəsik (φ saat əqrəbi istiqamətində, x sağa, y aşağı) ──
export const BLADES = 8
export const blade = (deg, k, r) => {
  const a = (deg + k * (360 / BLADES)) * Math.PI / 180
  return { x: +(r * Math.cos(a)).toFixed(1), z: +Math.sin(a).toFixed(2) }
}
export const REST = 12 // ilk render bucağı

export const NS_PARTS = [
  { id: 'opening', src: ['nasa', 'asbad'] },
  { id: 'sails', src: ['asbad', 'nasa'] },
  { id: 'shaft', src: ['asbad', 'nasa'] },
  { id: 'beam', src: ['asbad'] },
  { id: 'stones', src: ['asbad'] },
  { id: 'mat', src: ['asbad'] },
]
export const NS_FACTS = [
  { id: 'place', src: ['townEn', 'town'] },
  { id: 'age', src: ['asbad'] },
  { id: 'first', src: ['nasa'] },
  { id: 'wind', src: ['wind', 'nasa'] },
  { id: 'storeys', src: ['asbad', 'nasa'] },
  { id: 'neh', src: ['nasa'] },
  { id: 'village', src: ['asbad'] },
  { id: 'drag', src: ['panemone', 'nasa'] },
]
