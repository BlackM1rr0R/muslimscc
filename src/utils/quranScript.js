// ═══════════════════════════════════════════════════════
// Quran oxuyucusunun yazı seçimi: Osmani (susmaya görə) və ya Hind-Pakistan (IndoPak)
//
//   readQuranScript() / writeQuranScript(v)  — cihaz səviyyəsində görünüş (şrift ölçüsü və
//                                              təcvid kimi; profil/sinxron açarı DEYİL)
//   indopakSupported(surah)                  — Fatihədə yoxdur (aşağıda)
//   indopakRows(data, surah, total)          — public/data/quran-indopak/<n>.json yoxlanışı
//   fetchIndopak(surah, total, signal)       — surənin IndoPak ayələri (yalnız seçiləndə)
//
// MƏNBƏ: DigitalKhatt IndoPak mətni (CC BY 4.0) və şrifti (OFL 1.1) — scripts/build-quran-indopak.mjs,
// public/data/quran-indopak/SOURCE.txt. Hərflər dəyişdirilmir; skript yalnız ayələrə bölür.
// Fatihə: həmin mushafda Bəsmələ nömrəsiz başlıqdır və ayələr Kufə sayından fərqli nömrələnib —
// açarları özümüz dəyişmirik, Fatihə Osmani yazısında qalır.
// tests/unit/quranScript.test.js
// ═══════════════════════════════════════════════════════

export const SCRIPT_KEY = 'quran_script'
export const SCRIPTS = ['uthmani', 'indopak']
export const DEFAULT_SCRIPT = 'uthmani'

const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }

/** Yadda saxlanmış seçim; naməlum/boş dəyər → 'uthmani'. Mount-dan SONRA oxunur (prerender ilə eyni ilk render) */
export function readQuranScript() {
  try {
    const v = safeStorage()?.getItem(SCRIPT_KEY)
    return SCRIPTS.includes(v) ? v : DEFAULT_SCRIPT
  } catch { return DEFAULT_SCRIPT }
}

export function writeQuranScript(v) {
  const next = SCRIPTS.includes(v) ? v : DEFAULT_SCRIPT
  try { safeStorage()?.setItem(SCRIPT_KEY, next) } catch { /* yaddaş bağlıdır */ }
  return next
}

/** IndoPak mətni olan surələr: 2–114 (Fatihə — fərqli nömrələmə) */
export const indopakSupported = (surah) => Number.isInteger(surah) && surah >= 2 && surah <= 114

export const indopakUrl = (surah) => `/data/quran-indopak/${surah}.json`

/**
 * Faylın yoxlanışı: surə nömrəsi və ayə sayı gözlənilən kimi olmalıdır, hər ayə boş olmayan mətn.
 * Uyğunsuzluq → xəta (oxuyucu Osmani mətnlə qalır). Qaytarır: { basmala, ayahs }
 */
export function indopakRows(data, surah, total) {
  if (!data || data.s !== surah || !Array.isArray(data.ayahs)) throw new Error('indopak-shape')
  if (data.ayahs.length !== total) throw new Error('indopak-count')
  if (!data.ayahs.every(a => typeof a === 'string' && a.trim())) throw new Error('indopak-empty')
  return { basmala: typeof data.basmala === 'string' ? data.basmala : '', ayahs: data.ayahs }
}

const TIMEOUT = 15000
export async function fetchIndopak(surah, total, signal) {
  if (!indopakSupported(surah)) throw new Error('indopak-unsupported')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
  const onAbort = () => ctrl.abort()
  signal?.addEventListener('abort', onAbort)
  try {
    const r = await fetch(indopakUrl(surah), { signal: ctrl.signal })
    if (!r.ok) throw new Error(`indopak-${r.status}`)
    return indopakRows(await r.json(), surah, total)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
