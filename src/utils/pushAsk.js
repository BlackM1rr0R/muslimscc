// ═══════════════════════════════════════════════════════
// Bildiriş icazəsi təklifinin ORTAQ yaddaşı — üzən kart (components/NotificationPrompt) və
// namaz səhifəsindəki "Əzan vaxtı xatırlat" kartı (components/prayer/AdhanReminderCard).
//
// • "Sonra" / ✕ — hər iki yerdə EYNİ açar (muslim_cc_push_prompt_dismissed) yatır:
//   biri bağlananda o biri də həmin müddət görünmür (iki rəqib təklif yoxdur).
// • Namaz səhifəsinin kartı ekranda olanda üzən kart çıxmır (inlineAskActive).
// tests/unit/push-ask.test.js
// ═══════════════════════════════════════════════════════
import { snoozePrompt, isSnoozed } from './promptCoordinator'

export const PUSH_ASK_DISMISS_KEY = 'muslim_cc_push_prompt_dismissed'
export const PUSH_ASK_SNOOZE = { later: 7, auto: 3 }
const LEGACY_DAYS = 1      // köhnə qeydlər (bağlanma anı) 24 saat sayılırdı
export const INLINE_ASK_EVENT = 'qm-inline-ask'

export function pushAskSnoozed() {
  return isSnoozed(PUSH_ASK_DISMISS_KEY, LEGACY_DAYS)
}
export function snoozePushAsk(days) {
  snoozePrompt(PUSH_ASK_DISMISS_KEY, days)
}

// Səhifədəki (inline) təklif — sayğac: bir neçə nüsxə olsa da düzgün işləsin
let inline = 0
export function setInlineAsk(on) {
  inline = Math.max(0, inline + (on ? 1 : -1))
  try { window.dispatchEvent(new CustomEvent(INLINE_ASK_EVENT, { detail: inline > 0 })) } catch { /* SSR */ }
}
export const inlineAskActive = () => inline > 0
