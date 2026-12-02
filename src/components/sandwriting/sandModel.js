// ═══════════════════════════════════════════════════════
// /sand-writing — saf hesablar və kətana çəkmə (koordinatlar vərəqin eninə nisbidir: en = 1, hündürlük = ASPECT).
// Göstəricinin hamarlanması və təzyiq — utils/qalam.js (QalamPen ilə ortaq: smoothPoint, pressureScale).
// ═══════════════════════════════════════════════════════

export const ASPECT = 0.78
export const EXPORT_W = 1080
export const WIDTHS = [{ id: 's', w: 0.016 }, { id: 'm', w: 0.028 }, { id: 'l', w: 0.044 }]
export const WIND_MS = 1800
export const FADE_HOLD_MS = 12000 // bu qədər toxunulmaz qalır
export const FADE_MS = 10000      // sonra bu müddətdə yavaşca itir
export const KEY_STEP = 0.02

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const clampPoint = (p) => ({ ...p, x: clamp(p.x, 0.01, 0.99), y: clamp(p.y, 0.01, ASPECT - 0.01) })

/** Yazının görünmə dərəcəsi (1 → 0) yaşına görə */
export function fadeAlpha(ageMs) {
  return clamp(1 - (ageMs - FADE_HOLD_MS) / FADE_MS, 0, 1)
}

/**
 * İzin hazırda görünən dərəcəsi. auto — yavaş silinmə açıqdır; söndürülübsə iz olduğu yerdə qalır (st.alpha).
 * reduced — azaldılmış hərəkət: tədricən zəifləmir (vaxtı çatanda birdən silinir).
 */
export function strokeAlpha(st, now, auto, reduced = false) {
  if (reduced) return 1
  return auto ? fadeAlpha(now - st.at) : st.alpha ?? 1
}

/** Yavaş silinmə söndü: izlər indiki dərəcədə donur */
export function freeze(st, now, reduced = false) {
  st.alpha = strokeAlpha(st, now, true, reduced)
}

/** Yavaş silinmə açıldı: iz donduğu dərəcədən davam edir, tam iz isə vaxtını başdan sayır */
export function thaw(st, now) {
  const a = st.alpha ?? 1
  st.at = now - (a < 1 ? FADE_HOLD_MS + (1 - a) * FADE_MS : 0)
}

/** Küləyin payı 0…1 → yazı qatının şəffaflığı və sürüşməsi (enin payı) */
export function windFrame(p) {
  const x = clamp(p, 0, 1)
  return { alpha: 1 - x * x, shift: 0.05 * x * x }
}

// Sabit toxumlu təsadüf — hər cihazda eyni qum
function rng(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
}

/** Qumun səthi: dənələr + yumşaq ləpələr (bir dəfə ayrıca kətana çəkilir) */
export function paintSand(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#e9cf9f')
  g.addColorStop(1, '#d9b87f')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  const rnd = rng(11)
  const n = Math.min(9000, Math.round((w * h) / 60))
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(120, 84, 36, 0.16)' : 'rgba(255, 246, 222, 0.28)'
    ctx.fillRect(rnd() * w, rnd() * h, 1.4, 1.4)
  }
  ctx.lineWidth = Math.max(1, w * 0.004)
  for (let k = 0; k < 9; k++) {
    const y = h * ((k + 0.5) / 9)
    ctx.strokeStyle = k % 2 ? 'rgba(255, 244, 214, 0.22)' : 'rgba(130, 92, 44, 0.12)'
    ctx.beginPath()
    for (let i = 0; i <= 24; i++) {
      const x = (w * i) / 24
      const yy = y + Math.sin(x / w * 7 + k * 1.7) * h * 0.018
      if (i === 0) ctx.moveTo(x, yy)
      else ctx.lineTo(x, yy)
    }
    ctx.stroke()
  }
}

/** Bir iz: kənarda işıqlı tirə, içəridə kölgəli şırım */
export function paintStroke(ctx, st, S) {
  const p = st.pts
  if (!p.length) return
  const trace = (dx, dy) => {
    ctx.beginPath()
    ctx.moveTo(p[0].x * S + dx, p[0].y * S + dy)
    if (p.length === 1) ctx.lineTo(p[0].x * S + dx + 0.01, p[0].y * S + dy)
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x * S + dx, p[i].y * S + dy)
    ctx.stroke()
  }
  const w = st.w * S
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(255, 246, 222, 0.85)'
  ctx.lineWidth = w * 1.35
  trace(w * 0.1, w * 0.12)
  ctx.strokeStyle = 'rgba(150, 108, 54, 0.9)'
  ctx.lineWidth = w
  trace(0, 0)
  ctx.strokeStyle = 'rgba(104, 70, 30, 0.75)'
  ctx.lineWidth = w * 0.5
  trace(-w * 0.08, -w * 0.1)
}
