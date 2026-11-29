// ═══════════════════════════════════════════════════════
// Oxuyucunun hissə-hissə render-i (QuranPage.jsx) — PERFORMANS (2026-11-29)
//
// CPU ×4 telefonda Bəqərənin 286 kartı bir dəfəyə ~1 s render + ~1.2 s commit (məcburi
// üslub/düzülüş) + ~1.1 s ilk kadr idi: ayələr toxunuşdan 2.4–4.5 s sonra görünürdü.
// İndi əvvəl ilk ekranın kartları (və gözlənilən ?a=N ayəsinə qədər olanlar) çəkilir,
// qalanları hər kadrdan sonra kiçik dəstələrlə əlavə olunur. Hələ qurulmamış ayəyə
// keçid (Ayəyə keç, ritm, səs) bütün surəni dərhal qurur.
// ═══════════════════════════════════════════════════════

/** İlk render-dəki kart sayı (telefonun ilk ekranından çox) */
export const FIRST_AYAHS = 12
/** Hər növbəti dəstənin ölçüsü */
export const AYAH_CHUNK = 24

/** İlk say: gözlənilən ayə (davam et, ?a=N) və ondan sonrakı bir neçə kart da daxil */
export function initialAyahCount(pending) {
  const p = Number(pending) || 0
  return Math.max(FIRST_AYAHS, p + 4)
}

/** Növbəti dəstədən sonrakı say (surənin uzunluğunu keçmir) */
export function nextAyahCount(shown, total) {
  return Math.min(Math.max(0, total), shown + AYAH_CHUNK)
}

/** n-ci ayə hələ qurulmayıb, amma surədə var — bütün surə dərhal qurulmalıdır */
export function needsFullRender(n, shown, total) {
  return Number.isInteger(n) && n > shown && n <= total
}
