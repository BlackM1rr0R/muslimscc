// ═══════════════════════════════════════════════════════
// Qulaqlıq düyməsi ilə zikr — saf köməkçilər (komponent: ./HeadphoneDhikr.jsx)
//
// • Media Session yalnız səhifədə OXUNAN səs olanda qulaqlıq düyməsini səhifəyə verir. Ona görə
//   istifadəçi «Başla»-ya basanda (jest) demək olar ki, səssiz, dövri WAV oxunur: 16 bit, 8 kHz,
//   ±1 vahid (≈ −90 dBFS — eşidilmir). Tam sıfır deyil: bəzi brauzerlər tam səssizliyi «səs yoxdur» sayır.
//   6 saniyə — Android-də media bildirişi qısa (< 5 s) səslərə göstərilmir.
// • Fayl yoxdur, şəbəkə yoxdur: bayt massivi yaddaşda qurulur (≈ 96 KB), Blob URL dayananda buraxılır.
// ═══════════════════════════════════════════════════════

export const ACTIONS = ['play', 'pause', 'nexttrack', 'previoustrack']

/** Brauzer Media Session verirmi? (setActionHandler olmalıdır) */
export function mediaSessionSupported(nav = typeof navigator !== 'undefined' ? navigator : null) {
  try { return !!(nav && nav.mediaSession && typeof nav.mediaSession.setActionHandler === 'function') } catch { return false }
}

/** Demək olar ki, səssiz mono WAV (PCM 16 bit) */
export function makeQuietWav(seconds = 6, rate = 8000) {
  const n = Math.max(1, Math.round(seconds * rate))
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE')
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  str(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, i % 2 ? 1 : -1, true)
  return new Uint8Array(buf)
}

/**
 * Bu sayda zəng çalınsınmı? Hər 33-də və hədəfdə. 'done' — hədəf (iki tonlu), 'round' — 33-lük dövrə.
 * @returns {'done'|'round'|null}
 */
export function chimeFor(count, target) {
  if (!(count > 0)) return null
  if (count === target) return 'done'
  if (count % 33 === 0) return 'round'
  return null
}

/** Yumşaq, qısa zəng (WebAudio): dövrə — bir ton, hədəf — iki ton. ac — AudioContext */
export function playChime(ac, kind) {
  if (!ac || !kind) return
  try {
    if (ac.state === 'suspended') ac.resume?.()
    const t0 = ac.currentTime + 0.02
    const tones = kind === 'done' ? [[659.25, 0], [987.77, 0.22]] : [[880, 0]]
    for (const [f, d] of tones) {
      const o = ac.createOscillator(), g = ac.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t0 + d)
      g.gain.exponentialRampToValueAtTime(0.16, t0 + d + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.7)
      o.connect(g); g.connect(ac.destination)
      o.start(t0 + d); o.stop(t0 + d + 0.75)
    }
  } catch { /* səs yoxdur — say yenə işləyir */ }
}
