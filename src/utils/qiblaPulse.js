// ═══════════════════════════════════════════════════════
// Qiblə "nəbzi" (/qibla) — telefon qibləyə yaxınlaşdıqca titrəmə tezləşir,
// düz qibləyə (±5°) tutanda yumşaq zəng. Ekrana baxmadan istiqamət tapmaq üçün.
// ═══════════════════════════════════════════════════════

/** Sapma bucağı (0…180°) → iki titrəmə arası (ms); 90°-dən uzaqda — null (sakit) */
export function pulseInterval(off) {
  if (!Number.isFinite(off) || off > 90) return null
  if (off <= 5) return 0                       // tuşlanıb — zəng
  const t = (off - 5) / 85                     // 0 (yaxın) … 1 (uzaq)
  return Math.round(220 + t * t * 1180)        // 220 … 1400 ms, yaxında sürətlə tezləşir
}

/** Yumşaq zəng (Web Audio, fayl yoxdur) */
export function chime(ctx) {
  if (!ctx) return
  const now = ctx.currentTime
  for (const [f, d, g] of [[880, 0, 0.18], [1320, 0.12, 0.1]]) {
    const o = ctx.createOscillator(), v = ctx.createGain()
    o.type = 'sine'; o.frequency.value = f
    v.gain.setValueAtTime(0, now + d)
    v.gain.linearRampToValueAtTime(g, now + d + 0.02)
    v.gain.exponentialRampToValueAtTime(0.0001, now + d + 1.2)
    o.connect(v).connect(ctx.destination)
    o.start(now + d); o.stop(now + d + 1.3)
  }
}

// ═══════════════════════════════════════════════════════
// v7.4: Ekrana baxmadan qiblə (components/QiblaFinder.jsx) — səs + titrəmə + ekran oxuyucu.
// Saf məntiq: sapma → nəbz aralığı, tonun tezliyi, səs mənbəyinin tərəfi, elan (tests/unit/qibla-pulse.test.js)
// ═══════════════════════════════════════════════════════

export const ALIGN_DEG = 3        // ±3° — qibləyə üz tutulub
export const RELEASE_DEG = 6      // tuşlanmadan çıxmaq üçün (titrəyən sensorda zəng təkrarlanmasın)

/** İşarəli sapma (−180…180): + — sağa dönün (saat əqrəbi ilə), − — sola */
export function signedOff(qibla, heading) {
  if (!Number.isFinite(qibla) || !Number.isFinite(heading)) return null
  const d = ((((qibla - heading) % 360) + 540) % 360) - 180
  return d === -180 ? 180 : d
}

/** Tuşlanma vəziyyəti (histerezis ilə): içəri ±3°, çıxış ±6°-dən sonra */
export function nextAligned(was, off) {
  if (!Number.isFinite(off)) return false
  const a = Math.abs(off)
  return a <= ALIGN_DEG || (was && a <= RELEASE_DEG)
}

/** Sapma (0…180°) → iki nəbz arası (ms): tuşlanıb — 0; 180° → 1400 ms, 3° yaxınında → ~150 ms */
export function guideGap(off) {
  if (!Number.isFinite(off)) return null
  const a = Math.min(180, Math.abs(off))
  if (a <= ALIGN_DEG) return 0
  const t = (a - ALIGN_DEG) / (180 - ALIGN_DEG)       // 0 (yaxın) … 1 (arxada)
  return Math.round(150 + Math.pow(t, 0.8) * 1250)
}

/** Sapma → tonun tezliyi (Hz): arxada 220 Hz (A3), qiblədə 880 Hz (A5) — iki oktava, eşitmə üçün bərabər addımlar */
export function toneHz(off) {
  if (!Number.isFinite(off)) return null
  const k = 1 - Math.min(180, Math.abs(off)) / 180
  return Math.round(220 * Math.pow(2, 2 * k))
}

/** Qulaqlıqda səs dönüləcək tərəfdən gəlsin: −0.6 (sol) … 0.6 (sağ) */
export function tonePan(signed) {
  if (!Number.isFinite(signed)) return 0
  return Math.max(-0.6, Math.min(0.6, (signed / 90) * 0.6))
}

/** Nəbzin titrəmə müddəti (ms): uzaqda yumşaq, yaxında qısa və sıx; tuşlananda bir uzun nəbz */
export function guideVibe(off) {
  const g = guideGap(off)
  if (g == null) return 0
  if (g === 0) return 420
  return g < 320 ? 22 : 35
}

/**
 * Elan üçün işarə: { kind: 'aligned' } | { kind: 'left'|'right', deg } | { kind: 'behind', deg: 180 }.
 * Dərəcə 5°-ə yuvarlaqlaşdırılır (ən azı 5°) — oxuyucu hər dərəcəni demir.
 */
export function guideCue(signed, aligned = false) {
  if (!Number.isFinite(signed)) return null
  if (aligned) return { kind: 'aligned', deg: 0 }
  const a = Math.abs(signed)
  if (a >= 165) return { kind: 'behind', deg: 180 }
  const deg = Math.min(180, Math.max(5, Math.round(a / 5) * 5))
  return { kind: signed > 0 ? 'right' : 'left', deg }
}

/**
 * Elan edilsinmi (ekran oxuyucu üçün seyrəltmə). prev — son elan { kind, deg, at } və ya null.
 * • ilk elan və tuşlanma başlayanda / bitəndə — dərhal;
 * • tərəf dəyişəndə və ya 15°-lik pillə keçiləndə — son elandan 0.6 s sonra;
 * • eyni mətn — heç vaxt; qalan hallar — 2 s-dən bir.
 */
export function shouldAnnounce(prev, cue, now, { gap = 2000, step = 15, min = 600 } = {}) {
  if (!cue) return false
  if (!prev) return true
  if (prev.kind === cue.kind && prev.deg === cue.deg) return false
  const dt = now - prev.at
  if ((cue.kind === 'aligned') !== (prev.kind === 'aligned')) return true
  if (dt < min) return false
  if (prev.kind !== cue.kind) return true
  if (Math.floor(prev.deg / step) !== Math.floor(cue.deg / step)) return true
  return dt >= gap
}

/** Qısa yumşaq ton (Web Audio): tezlik, tərəf, səs səviyyəsi — fayl yoxdur, sərt hücum yoxdur */
export function blip(ctx, hz, pan = 0, gain = 0.07) {
  if (!ctx || !Number.isFinite(hz)) return
  const now = ctx.currentTime
  const o = ctx.createOscillator(), v = ctx.createGain()
  o.type = 'sine'; o.frequency.setValueAtTime(hz, now)
  v.gain.setValueAtTime(0.0001, now)
  v.gain.exponentialRampToValueAtTime(gain, now + 0.025)
  v.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
  let out = v
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner(); p.pan.setValueAtTime(pan, now); v.connect(p); out = p
  }
  o.connect(v); out.connect(ctx.destination)
  o.start(now); o.stop(now + 0.25)
}
