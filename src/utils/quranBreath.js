// ═══════════════════════════════════════════════════════
// «Tilavətin nəfəsi» — qarinin canlı səs gücü (WebAudio AnalyserNode) → oxunan ayənin
// ərəb mətninin arxasında yumşaq işıq + altında sağdan sola axan nazik lent
// (components/quran/QuranBreath.jsx). Mətnə, hərflərə toxunulmur — yalnız ayrıca işıq qatı.
//
// CORS (2026-11-28 curl ilə yoxlanılıb, Origin + Range başlıqları ilə):
//   • verses.quran.com — 200/206 cavabında «Access-Control-Allow-Origin: *» var.
//   • cdn.islamic.network — CORS başlığı YOXDUR. Belə elementi WebAudio-ya qoşmaq
//     onu SUSDURUR (brauzer «tainted» səsi sıfırla əvəz edir).
//   Qayda: element YALNIZ quran.com ünvanını crossOrigin='anonymous' ilə yükləyibsə
//   qrafa qoşulur. Qoşulmuş element sonra CORS-suz fayl oxumalı olsa — pleyer onu
//   TƏZƏ, qoşulmamış elementlə əvəz edir (QuranPlayer.jsx → load/freshEl). Effekt
//   sadəcə sönük qalır, səs heç vaxt kəsilmir.
// • Eyni fayl: əl-Əfasi, əs-Südeys, əl-Minşavi, əş-Şatiri, ər-Rifai üçün iki CDN-dəki
//   fayl BAYT-BAYT eyni ölçüdədir (Content-Range: 001001 → 146830, 002255 → 909322 …).
//   Effekt açıq olanda yalnız bu qarilərdə quran.com ünvanı birinci sınanır (preferCors);
//   qalan ehtiyat mənbələr eyni sırada qalır. Əbdülbasit və əş-Şureymdə fayllar fərqlidir —
//   onların sırası dəyişmir (effekt yalnız oflayn saxlanmış surədə işləyir).
// • Apple WebKit (iOS-un bütün brauzerləri, Safari) — söndürülüb: orada AudioContext
//   ekran kilidlənəndə dayanır və qoşulmuş element səssiz qalardı (kilid ekranında dinləmə vacibdir).
// • AudioContext yalnız istifadəçinin toxunuşu anında yaradılır (navigator.userActivation) —
//   konsolda «AudioContext was not allowed to start» xəbərdarlığı çıxmır.
// • Səs yazılmır, saxlanmır, heç yerə göndərilmir: analizator hər kadrda ölçülüb atılır.
// • Seçim cihaz səviyyəsindədir (quranAtmos kimi) — profil/sinxron açarı DEYİL; susmaya görə açıq.
// ═══════════════════════════════════════════════════════

export const BREATH_KEY = 'quran_breath'

/** Bu ünvan CORS başlığı ilə gəlirmi (WebAudio-ya qoşmaq təhlükəsizdirmi) */
export const isCorsAudioUrl = (url) => typeof url === 'string' && url.startsWith('https://verses.quran.com/')

// Hər iki CDN-də faylı eyni olan qarilər (yuxarıdakı yoxlama)
const SAME_FILE = new Set(['alafasy', 'sudais', 'minshawi', 'shatri', 'rifai'])

/**
 * Effekt açıq olanda mənbə sırası: eyni faylın CORS-lu nüsxəsi birinci, qalanları əvvəlki sırada.
 * Saf funksiya — siyahını dəyişmir, yenisini qaytarır.
 */
export function preferCors(list, reciterId) {
  if (!Array.isArray(list) || !SAME_FILE.has(reciterId)) return list
  const i = list.findIndex(isCorsAudioUrl)
  if (i <= 0) return list
  return [list[i], ...list.slice(0, i), ...list.slice(i + 1)]
}

// ── Seçim (yaddaş bağlıdırsa — açıq) ──
const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }
export function readBreathOn() {
  try { return safeStorage()?.getItem(BREATH_KEY) !== '0' } catch { return true }
}
export function writeBreathOn(on) {
  try { safeStorage()?.setItem(BREATH_KEY, on ? '1' : '0') } catch { /* yaddaş bağlıdır */ }
}

// ── Mühit ──
/** Apple WebKit (iOS, Safari): kilid ekranında AudioContext dayanır → effekt yoxdur */
export function isAppleWebKit(nav = globalThis.navigator) {
  if (!nav) return false
  return /Apple/.test(nav.vendor || '') || /iP(hone|ad|od)/.test(nav.userAgent || '')
}
export function breathSupported() {
  if (typeof window === 'undefined') return false
  const AC = window.AudioContext || window.webkitAudioContext
  return typeof AC === 'function' && !isAppleWebKit()
}
/** Hərəkəti azalt (sistem və ya saytın seçimi, html.a11y-reduce-motion daxil) */
export function motionReduced() {
  if (typeof window === 'undefined') return true
  try {
    const c = document.documentElement.classList
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || c.contains('a11y-reduce-motion') || c.contains('a11y-motion-user')
  } catch { return true }
}

// ── Səs qrafı: element → mənbə → analizator → dinamik (səs dəyişmədən keçir) ──
let ctx = null
let analyser = null
const stateSubs = new Set()

/** Kontekst işləyirmi (qoşulmuş element yalnız bu halda eşidilir) */
export const breathRunning = () => ctx?.state === 'running'
export const getAnalyser = () => (breathRunning() ? analyser : null)

/** İstifadəçinin toxunuşu anında çağırılır: kontekst yaradılır / oyadılır. */
export function primeBreath() {
  if (!breathSupported()) return
  const active = globalThis.navigator?.userActivation?.isActive
  if (!active) return
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      ctx = new AC()
      analyser = ctx.createAnalyser()
      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0
      analyser.connect(ctx.destination)
      ctx.addEventListener?.('statechange', () => stateSubs.forEach((fn) => { try { fn(ctx.state) } catch { /* */ } }))
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  } catch { ctx = null; analyser = null }
}

/** Kontekstin vəziyyəti dəyişəndə (dayandı / işə düşdü) */
export function onBreathState(fn) {
  stateSubs.add(fn)
  return () => stateSubs.delete(fn)
}

/**
 * Elementi analizatora qoş (bir dəfə; geri qaytarmaq mümkün deyil).
 * Şərt: crossOrigin ilə CORS-lu ünvan yüklənib və kontekst işləyir. Uğur → true.
 */
export function routeElement(el) {
  if (!el || el._routed) return Boolean(el?._routed)
  if (!el._cors || !breathRunning()) return false
  try {
    ctx.createMediaElementSource(el).connect(analyser)
    el._routed = true
    return true
  } catch { return false }
}

// ── Saf riyaziyyat (tests/unit/quran-breath.test.js) ──
/** Səs dalğasının RMS-i (Float32 −1…1) */
export function frameRms(frame) {
  const n = frame?.length || 0
  if (!n) return 0
  let s = 0
  for (let i = 0; i < n; i++) s += frame[i] * frame[i]
  return Math.sqrt(s / n)
}
/** RMS → 0…1 (səssizlik 0; qiraətin adi gücü ~0.6–0.9) */
export function rmsToLevel(v, floor = 0.01, ceil = 0.3) {
  if (!(v > floor)) return 0
  const t = Math.min(1, (v - floor) / (ceil - floor))
  return Math.sqrt(t)
}
/** Zərf izləyici: səs güclənəndə tez qalxır, zəifləyəndə yavaş enir (nəfəs kimi) */
export function follow(prev, target, dtMs, attackMs = 70, releaseMs = 420) {
  const p = Number.isFinite(prev) ? prev : 0
  const t = Number.isFinite(target) ? target : 0
  const tau = t > p ? attackMs : releaseMs
  const k = 1 - Math.exp(-Math.max(0, dtMs) / tau)
  return p + (t - p) * k
}
/**
 * İşıq qatının şəffaflığı: qiraətin adi gücü (~0.5) ortaya düşsün deyə kontrast əyrisi (smoothstep 0.2…0.85);
 * heç vaxt tam sönmür — oxunan ayə yenə seçilir. Real qiraətdə ölçülüb: səviyyə ~0.25–0.75 arasında gəzir.
 */
export function glowOpacity(level) {
  const x = Math.max(0, Math.min(1, ((Number(level) || 0) - 0.2) / 0.65))
  return Math.round((0.12 + 0.88 * x * x * (3 - 2 * x)) * 1000) / 1000
}

/** Kanvas üçün rəng: '#rgb' / '#rrggbb' / 'rgb(a)(…)' → 'rgba(r,g,b,a)' (keçid boz olmasın — 'transparent' qara deməkdir) */
export function withAlpha(color, a) {
  const s = String(color || '').trim()
  let r, g, b
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, c => c + c) : hex[1]
    r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16)
  } else {
    const m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
    if (!m) return `rgba(201,162,39,${a})`
    r = Math.round(+m[1]); g = Math.round(+m[2]); b = Math.round(+m[3])
  }
  return `rgba(${r},${g},${b},${a})`
}
