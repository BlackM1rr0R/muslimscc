// ═══════════════════════════════════════════════════════
// Peyğəmbərin sıra nömrəsi (data/islamicHistory.js PROPHETS[].num) → /quran-prophets#<id>
// Səhifələr arası keçidlər üçün kiçik cədvəl (quranProphets.js-in locs sətirləri ~30 KB-dır —
// /history və şəcərə onu yükləməsin). tests/unit/prophet-links.test.js QURAN_PROPHETS ilə tutuşdurur.
// Mətn yoxdur — yalnız id-lər.
// ═══════════════════════════════════════════════════════
export const PROPHET_IDS = ['adam', 'idris', 'nuh', 'hud', 'salih', 'ibrahim', 'lut', 'ismail', 'ishaq', 'yaqub',
  'yusuf', 'ayyub', 'shuayb', 'musa', 'harun', 'dhulkifl', 'dawud', 'sulayman', 'ilyas', 'alyasa', 'yunus',
  'zakariyya', 'yahya', 'isa', 'muhammad']

/** num (1–25) → id ('' — tanınmırsa) */
export const prophetIdOf = (num) => PROPHET_IDS[Number(num) - 1] || ''
/** id → num (0 — tanınmırsa) */
export const prophetNumOf = (id) => PROPHET_IDS.indexOf(id) + 1

/** /history-də peyğəmbərin oxu pəncərəsinin heşi: #prophet-6 */
export const prophetHash = (num) => `#prophet-${num}`
/** Heşdən nömrə: '#prophet-6' → 6; uyğun deyilsə 0 */
export function parseProphetHash(hash) {
  const m = /^#prophet-(\d{1,2})$/.exec(String(hash || ''))
  const n = m ? Number(m[1]) : 0
  return n >= 1 && n <= PROPHET_IDS.length ? n : 0
}
