// ═══════════════════════════════════════════════════════
// Quran oxuyucusu — oxuma yerinin yazılması (QuranPage.jsx). DÜZƏLİŞ 2026-12-10
//
// Şikayət: «50-ci ayədə qalmışdım, sabah davam edəndə 7 deyir». Kök səbəblər:
//  1) Ünvandakı ?a=N yalnız keçiddə (davam et, Ayəyə keç, ayə nömrəsi) yazılırdı, oxuduqca yox.
//     Dünən «davam et» ?a=7 açdı, 50-yə qədər oxundu — ünvan ?a=7 qaldı. Sabah həmin ünvan
//     (yenidən yükləmə, bərpa olunan tab, PWA, Geri/İrəli) açılanda ?a=7 «yeni yer» sayılıb
//     əlfəcinə yazılırdı — 50 silinirdi. İndi hər yazı ünvanı da (replaceState) yeniləyir.
//  2) Başqa səhifəyə keçid (menyu, loqo) oxuyucu hələ ekrandaykən window.scrollTo(0, 0) edir.
//     Bu sürüşmə «oxuma» sayılıb surənin başındakı ayəni yazırdı (Geri üçün popstate qoruyucusu
//     vardı, irəli keçid üçün yox). İndi ünvan artıq bu surənin oxuyucusu deyilsə yer yazılmır.
//  3) Yer yazma istənilən scroll hadisəsi ilə «silahlanırdı» (brauzerin sürüşmə bərpası, panel,
//     şrift) — indi yalnız istifadəçinin real girişi ilə (QuranPage → onInput).
// tests/unit/quran-reading-place.test.js · tests/e2e/quran.spec.js
// ═══════════════════════════════════════════════════════

/** ?a=N ilə yeni ünvan (digər parametrlər və hash qalır); n ≤ 1 → a silinir (surənin əvvəli) */
export function placeUrl(loc, n) {
  const params = new URLSearchParams(loc?.search || '')
  if (Number.isInteger(n) && n > 1) params.set('a', String(n)); else params.delete('a')
  const q = params.toString()
  return `${loc?.pathname || '/'}${q ? `?${q}` : ''}${loc?.hash || ''}`
}

/**
 * Yer yazan növbə: ən çox `wait` ms-də bir dəfə, sonuncu dəyər itmir.
 *   save(s, n)       — əlfəcinə yaz
 *   syncUrl(s, n)    — ünvanı yenilə (yalnız oxuyucu hələ açıqdırsa — çağıran yoxlayır)
 *   readerSurah()    — ünvana görə hazırda açıq olan surə (yoxdursa null)
 * queue(s, n): ünvan artıq bu surənin oxuyucusu deyilsə (başqa səhifəyə keçid) RƏDD olunur —
 * keçiddən əvvəlki (həqiqi) yer növbədə qalır və flush-da yazılır.
 */
export function createPlaceSaver({
  save, syncUrl, readerSurah,
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (t) => clearTimeout(t),
  wait = 1000,
}) {
  let pending = null
  let timer = null
  let last = -Infinity

  function flush() {
    if (timer != null) clearTimer(timer)
    timer = null
    const p = pending
    if (!p) return false
    pending = null
    last = now()
    save(p.s, p.n)
    if (syncUrl && readerSurah() === p.s) syncUrl(p.s, p.n)
    return true
  }

  function queue(s, n) {
    if (!s || !Number.isInteger(n) || n < 1) return false
    if (readerSurah() !== s) return false
    pending = { s, n }
    const w = wait - (now() - last)
    if (w <= 0) flush()
    else if (timer == null) timer = setTimer(flush, w)
    return true
  }

  /** Növbədəki yazını at (yazılmadan) */
  function cancel() {
    if (timer != null) clearTimer(timer)
    timer = null
    pending = null
  }

  return { queue, flush, cancel, get pending() { return pending } }
}
