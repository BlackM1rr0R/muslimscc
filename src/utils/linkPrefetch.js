// ═══════════════════════════════════════════════════════
// Keçiddən əvvəl səhifə chunk-ının başladılması — YALNIZ niyyət olanda (2026-12-21)
//
// Daxili linkin üstündə siçan dayananda, klaviatura fokusu gələndə və ya siçan düyməsi basılanda həmin
// marşrutun tənbəl modulu (App.jsx → lazy().prefetch) yüklənməyə başlayır; klik gələndə artıq yoldadır.
// Bir dinləyici dəsti bütün sayt üçün (delegasiya) — link komponentlərinə toxunulmur.
//
// Qaydalar:
//   • Hər niyyət BİR marşrut; eyni anda ən çox MAX_IN_FLIGHT yükləmə (menyu üzərindən keçən siçan 20 səhifə yükləməsin).
//   • Siçan HOVER_MS, fokus FOCUS_MS dayanmalıdır.
//   • Trafikə qənaət, 2G/3G və oflayn — heç nə. Zəif cihazda (utils/liteDevice) yalnız basılanda: siçanın/fokusun
//     ehtimalı üçün prosessor işi görülmür, basılan link isə onsuz da indi açılacaq.
//   • Yalnız öz saytımızın kodu; məlumat API-ləri (o cümlədən üçüncü tərəf) əvvəlcədən ÇAĞIRILMIR.
//   • Yükləmə alınmasa — səssiz (səhifə yenilənmir, xəta yazılmır); klik adi yolla davam edir.
//
// Ölçü (lokal build, soyuq keş, klik → yeni H1, 5 təkrar median; 10 Mbit/s, 40 ms RTT, CPU ×2, siçan 300 ms link üstündə):
//   /duas 0.74 → 0.45 s · /hadith 1.23 → 0.78 s · /zakat 0.66 → 0.62 s
// QOŞULMAYANLAR (ölçülüb, fayda görünmədi):
//   • Toxunma (touchstart/pointerdown): barmaq linkdə cəmi ~90 ms qalır; yavaş 4G + CPU ×4-də fərq ölçü xətasının içindədir,
//     sürüşdürməyə başlayan barmaq isə boş yerə trafik xərcləyərdi.
//   • Boş vaxtda "ehtimal olunan" 1–2 səhifə: chunk tam hazır olsa belə zəif telefonda qazanc kiçikdir (/duas 1.28 → 1.03 s,
//     /zakat-da fərq yoxdur — vaxtı render aparır), hər ziyarətdə isə 50–320 KB xərc dəqiqdir. Üstəlik
//     hansı səhifənin növbəti açıldığına dair məlumatımız yoxdur (fərdi keçid zənciri qəsdən saxlanmır).
//   • Speculation Rules API: brauzerə HTML-i əvvəlcədən aldırır/açdırır, saytın daxili keçidi isə SPA-dır və HTML istəmir —
//     faydası olmaz, 45 min HTML-dən əlavə sorğu yaradar.
// ═══════════════════════════════════════════════════════
import { isLiteDevice } from './liteDevice'

export const HOVER_MS = 80
export const FOCUS_MS = 160
const MAX_IN_FLIGHT = 2

/** Bağlantı imkan verirmi? Network Information API yoxdursa (Safari, Firefox) — bəli. */
function connectionAllows(nav) {
  if (nav.onLine === false) return false
  const c = nav.connection
  return !(c && (c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || '')))
}

/** Hadisənin hədəfi → bu tabda açılacaq daxili linkin yolu | null */
function linkPath(target) {
  const a = target instanceof Element ? target.closest('a[href]') : null
  if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return null
  if (a.origin !== window.location.origin || a.pathname === window.location.pathname) return null
  return a.pathname
}

/**
 * @param {(pathname: string) => (null | { loaded?: boolean, prefetch?: () => Promise<unknown> })} resolve
 *   yol → tənbəl səhifə komponenti (naməlum və ya cari səhifə → null)
 * @returns {() => void} dinləyiciləri götürən funksiya
 */
export function initLinkPrefetch(resolve) {
  let timer = 0
  let armed = null        // gözləyən yol
  let inFlight = 0

  const cancel = () => { clearTimeout(timer); armed = null }
  const run = (path) => {
    armed = null
    if (inFlight >= MAX_IN_FLIGHT || !connectionAllows(navigator)) return
    const page = resolve(path)
    if (!page || page.loaded || !page.prefetch) return
    inFlight++
    page.prefetch().catch(() => {}).then(() => { inFlight-- })
  }
  const arm = (path, ms) => {
    if (path === armed) return
    cancel()
    if (!path) return
    armed = path
    timer = setTimeout(run, ms, path)
  }

  const onOver = (e) => {
    if (e.pointerType === 'mouse' && !isLiteDevice()) arm(linkPath(e.target), HOVER_MS)
  }
  const onFocus = (e) => {
    if (isLiteDevice()) return
    // Yalnız klaviatura: kliklə gələn fokus onsuz da pointerdown ilə tutulur
    let kbd = false
    try { kbd = e.target.matches(':focus-visible') } catch { /* köhnə brauzer */ }
    if (kbd) arm(linkPath(e.target), FOCUS_MS)
  }
  const onDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const path = linkPath(e.target)
    if (path) { cancel(); run(path) }
  }

  const opt = { capture: true, passive: true }
  const list = [['pointerover', onOver], ['focusin', onFocus], ['pointerdown', onDown]]
  for (const [t, f] of list) document.addEventListener(t, f, opt)
  return () => { cancel(); for (const [t, f] of list) document.removeEventListener(t, f, opt) }
}
