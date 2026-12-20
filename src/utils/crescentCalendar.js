// ═══════════════════════════════════════════════════════
// Hilal təqvimi — növbəti 3 hicri ayın başlanğıcı üçün hilalın görünmə PROQNOZU
// (components/CrescentCalendar.jsx, /calendar). Hesab utils/crescentVis.js-dəndir (Odeh 2004 meyarı) —
// burada yeni astronomiya yoxdur: hər birləşmədən sonrakı 3 axşamda verilmiş nöqtələr üçün zona.
// Bu ASTRONOMİK PROQNOZDUR — ru’yəti (hökmü) əvəz etmir; ayın başlanğıcını yerli qurum elan edir.
// Ayın adı: birləşmədən 5 gün sonrakı tarixin hicri ayı (Ümmül-Qura / arifmetik təqvim) — həmin vaxt
// yeni ay hər iki təqvimdə artıq başlamış olur; yalnız ad üçündür, başlanğıc günü iddia edilmir.
// tests/unit/crescent-calendar.test.js
// ═══════════════════════════════════════════════════════
import { nextConjunction } from './lunar'
import { makeEphemeris, crescentAt, utcDay } from './crescentVis'
import { gregorianToHijri } from './hijri'

const HOUR = 3600000, DAY = 86400000

/** Məkkə (Kəbə) — müqayisə nöqtəsi */
export const MAKKAH = { lat: 21.4225, lng: 39.8262 }

/** Növbəti n birləşmə: indidən 3 gün əvvəldən başlayaraq (xəritə ilə eyni qayda — crescentEvenings) */
export function nextConjunctions(now = Date.now(), n = 3) {
  const out = []
  let from = now - 3 * DAY
  for (let i = 0; i < n; i++) {
    const c = nextConjunction(from)
    if (c == null) break
    out.push(c)
    from = c + 20 * DAY   // sinodik ay ~29.5 gün: növbəti birləşmə bundan sonradır
  }
  return out
}

/** Birləşmədən sonra başlayan hicri ay (yalnız ad üçün) → { year, month } */
export function hijriMonthAfter(conj) {
  const d = new Date(conj + 5 * DAY)
  const h = gregorianToHijri({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() })
  return { year: h.year, month: h.month }
}

/**
 * points: { id: { lat, lng } } → [{ conj, hijri, evenings: [{ day, z: { id: { zone, why } } }] }]
 * day — axşamın UTC günü (epoch ms, xəritə ilə eyni)
 */
export function crescentMonths(points, now = Date.now(), n = 3) {
  const ids = Object.keys(points || {}).filter((k) => Number.isFinite(points[k]?.lat) && Number.isFinite(points[k]?.lng))
  return nextConjunctions(now, n).map((conj) => {
    const d0 = utcDay(conj)
    const eph = makeEphemeris(d0 - 2 * HOUR, d0 + 2 * DAY + 38 * HOUR)
    const evenings = [d0, d0 + DAY, d0 + 2 * DAY].map((day) => {
      const z = {}
      for (const id of ids) {
        const r = crescentAt(eph, conj, day, points[id].lat, points[id].lng)
        z[id] = { zone: r.zone, why: r.why || null }
      }
      return { day, z }
    })
    return { conj, hijri: hijriMonthAfter(conj), evenings }
  })
}

/** Nöqtə üçün gözlə görünən (A) ilk axşamın indeksi; yoxdursa -1 */
export const firstNakedEye = (month, id) => month.evenings.findIndex((e) => e.z[id]?.zone === 'A')
