// ═══════════════════════════════════════════════════════
// /hourglass — saf hesablar (unit testli). Vaxtlar usePrayerTimes-dan gəlir, burada HESABLANMIR.
// ═══════════════════════════════════════════════════════

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** Yuxarıda qalan qumun payı 0…1; əvvəlki azan bilinmirsə null */
export function remainingShare(now, at, prevAt) {
  if (!Number.isFinite(at) || !Number.isFinite(prevAt) || at <= prevAt) return null
  return clamp01((at - now) / (at - prevAt))
}

/** Qalan vaxt → { h, m }: dəqiqə yuxarı yuvarlaqlanır (vaxt çatanda 0) */
export function splitLeft(ms) {
  const total = Math.max(0, Math.ceil((Number(ms) || 0) / 60000))
  return { h: Math.floor(total / 60), m: total % 60 }
}

// Şüşənin yarısı konusa yaxındır: qumun həcmi hündürlüyün kubu ilə artır.
/** Yuxarı qabda səthin hündürlüyü (0 — boyun, 1 — dolu) */
export const topLevel = (share) => Math.cbrt(clamp01(share))
/** Aşağı qabda səthin hündürlüyü (0 — dib, 1 — dolu) */
export const bottomLevel = (share) => 1 - Math.cbrt(clamp01(share))

/**
 * Telefonun əyilməsindən (beta, dərəcə) çevrilib-çevrilmədiyi. Histerezis: aradakı bucaqda vəziyyət dəyişmir.
 * angle — screen.orientation.angle: ekran özü 180° dönübsə istiqamət tərsinə oxunur; üfüqi vəziyyətdə (90/270) dəyişmir.
 */
export function flipFromBeta(beta, prev = false, angle = 0) {
  if (!Number.isFinite(beta) || (angle !== 0 && angle !== 180)) return prev
  const b = angle === 180 ? -beta : beta
  if (b < -35 && b > -145) return true
  if (b > 20 && b < 160) return false
  return prev
}
