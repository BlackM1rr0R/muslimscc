// ═══════════════════════════════════════════════════════
// İftar ekranının vəziyyəti (components/ramadan/IftarScreen) — saf, tests/unit/ramadan-round50.test.js
//
//   iftarScreenState(secs, 'HH:MM')   secs — şəhərin saatı ilə gecə yarısından saniyələr
//     { phase: 'wait', secsLeft }  — məğribə qalır
//     { phase: 'iftar' }           — məğrib girib (ilk IFTAR_SECS)
//     { phase: 'passed' }          — bu günün məğribi çoxdan girib (gecə yarısına qədər)
//     { phase: 'unknown' }         — vaxt hələ yüklənməyib
// ═══════════════════════════════════════════════════════
import { toSecs } from './ramadan'

export const IFTAR_SECS = 3600

export function iftarScreenState(secs, maghrib) {
  const m = toSecs(maghrib)
  if (m == null || !Number.isFinite(secs)) return { phase: 'unknown' }
  if (secs < m) return { phase: 'wait', secsLeft: m - secs }
  return { phase: secs - m < IFTAR_SECS ? 'iftar' : 'passed' }
}
