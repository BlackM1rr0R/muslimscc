// ═══════════════════════════════════════════════════════
// Öz Core Web Vitals ölçümümüz — LCP, CLS, INP (server/webVitals.js) (2026-12-20)
//
// Açılışların ~10%-i (təsadüfi, hər açılışda yenidən; heç nə saxlanmır) ölçülür: PerformanceObserver ilə
// LCP, CLS (sessiya pəncərəsi: 1 s fasilə / 5 s), INP (ən uzun qarşılıqlı təsir, hər 50-dən biri atılır —
// web-vitals kitabxanasının qaydası). Səhifə İLK dəfə gizlənəndə (sekmə dəyişir, bağlanır, tətbiq fona keçir)
// bir mayak: POST /api/v { g: <marşrut qrupu>, m: { LCP, CLS, INP } } (sendBeacon, kukisiz).
// Göndərilmir: ID, URL, referrer, vaxt damğası. DNT / Global Privacy Control, avtomat brauzer, iframe,
// localhost, /admin — ölçülmür. Marşrut qrupu = açılış səhifəsinin açarı (routes.js), detalda ":d"
// ("quran:d"). SPA daxili keçidlər ölçülmür (yalnız açılış səhifəsi — sahə məlumatının ən dəqiq hissəsi).
// Məxfilik siyasəti: PrivacyPage → "Sayt sürəti ölçümü".
// ═══════════════════════════════════════════════════════
import { parsePath } from '../seo/routes'

const ENDPOINT = '/api/v'

/** Bu açılış ölçülə bilərmi? (məxfilik + mühit; ~10% nümunə main.jsx-dədir — chunk yalnız onda yüklənir) */
export function shouldMeasure() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || typeof PerformanceObserver !== 'function') return false
  const n = navigator
  if (n.doNotTrack === '1' || window.doNotTrack === '1' || n.globalPrivacyControl === true || n.webdriver) return false
  try { if (window.top !== window.self) return false } catch { return false }
  const h = window.location.hostname
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.local')) return false
  return !/^\/(?:[a-z]{2}\/)?(?:admin|account\/panel)/.test(window.location.pathname)
}

/** Yol → marşrut qrupu: "quran", detalda "quran:d"; naməlum — "notfound" */
export function routeGroup(pathname) {
  const p = parsePath(pathname)
  if (!p.known) return 'notfound'
  return p.param != null ? `${p.key}:d` : p.key
}

/** CLS: sessiya pəncərələri (fasilə < 1 s, uzunluq ≤ 5 s) — ən böyük pəncərənin cəmi. entries: [{ startTime, value, hadRecentInput }] */
export function clsFrom(entries) {
  let max = 0, cur = 0, first = 0, last = 0
  for (const e of entries) {
    if (e.hadRecentInput) continue
    if (cur && e.startTime - last < 1000 && e.startTime - first < 5000) cur += e.value
    else { cur = e.value; first = e.startTime }
    last = e.startTime
    if (cur > max) max = cur
  }
  return max
}

/** INP: qarşılıqlı təsirlər (interactionId → ən uzun müddət); hər 50 təsirdən biri atılır. Təsir yoxdursa — null. */
export function inpFrom(durations) {
  if (!durations.length) return null
  const sorted = [...durations].sort((a, b) => b - a)
  return sorted[Math.min(sorted.length - 1, Math.floor(durations.length / 50))]
}

let started = false

export function initWebVitals() {
  if (started) return
  started = true
  const group = routeGroup(window.location.pathname)
  let lcp = null
  const shifts = []
  const inter = new Map() // interactionId → ən uzun müddət
  const obs = []
  const observe = (type, cb, extra) => {
    try {
      const o = new PerformanceObserver((l) => cb(l.getEntries()))
      o.observe({ type, buffered: true, ...extra })
      obs.push([o, cb])
    } catch { /* brauzer bu növü dəstəkləmir */ }
  }
  observe('largest-contentful-paint', (list) => { const e = list[list.length - 1]; if (e) lcp = e.startTime })
  observe('layout-shift', (list) => { for (const e of list) shifts.push({ startTime: e.startTime, value: e.value, hadRecentInput: e.hadRecentInput }) })
  const onEvent = (list) => {
    for (const e of list) {
      if (!e.interactionId) continue
      inter.set(e.interactionId, Math.max(inter.get(e.interactionId) || 0, e.duration))
    }
  }
  observe('event', onEvent, { durationThreshold: 40 })
  observe('first-input', onEvent)

  // LCP ilk qarşılıqlı təsirdən sonra dəyişmir (brauzer də yeni namizəd vermir)
  let sent = false
  const send = () => {
    if (sent) return
    sent = true
    // Hələ çatdırılmamış qeydlər də sayılsın
    for (const [o, cb] of obs) { try { const rest = o.takeRecords?.() || []; if (rest.length) cb(rest); o.disconnect() } catch { /* */ } }
    const m = {}
    if (lcp != null) m.LCP = Math.round(lcp)
    m.CLS = Math.round(clsFrom(shifts) * 1000) / 1000
    const inp = inpFrom([...inter.values()])
    if (inp != null) m.INP = Math.round(inp)
    const body = JSON.stringify({ g: group, m })
    try {
      if (!navigator.sendBeacon?.(ENDPOINT, body)) {
        fetch(ENDPOINT, { method: 'POST', body, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(() => {})
      }
    } catch { /* ölçüm vacib deyil */ }
  }
  const onHide = () => { if (document.visibilityState === 'hidden') send() }
  document.addEventListener('visibilitychange', onHide, { capture: true })
  window.addEventListener('pagehide', send, { capture: true, once: true })
}
