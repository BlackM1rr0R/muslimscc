// ═══════════════════════════════════════════════════════
// Bölmə üzrə irəliləyişi sıfırlamaq (/account → «Mənim məlumatlarım», components/account/ProgressReset)
//
// Hər qrup — bir bölmənin İRƏLİLƏYİŞ açarları (istifadəçinin yazdığı qeydlər — Quran qeydləri, saxlanmış
// ayələr, dua gündəliyi — QƏSDƏN daxil deyil). Silmə:
//   1) bu cihazdan (localStorage; profillər açıqdırsa — aktiv profilin iş nüsxəsi də: afterProfileWrite)
//   2) serverdəki surət — YALNIZ mövcud API-nin dəstəklədiyi yerdə: şifrəli sinxronizasiya açıqdırsa,
//      dəyişiklik dərhal göndərilir (utils/autoSync → push; 3 tərəfli birləşmədə silinmə də ötürülür).
//      Başqa server API-si bu açarları saxlamır (ümmətin xətmindəki anonim say — ümumi hesabdır, toxunulmur).
// Geri qaytarma YOXDUR — ona görə səhifədə təsdiq addımı var (confirm() yox).
// tests/unit/progress-reset.test.js
// ═══════════════════════════════════════════════════════
import { afterProfileWrite } from './userBackup'
import { PROFILE_KEYS } from './profileCore'

export const RESET_GROUPS = {
  quran: ['quran_life_v1', 'quran_stats', 'quran_bookmark', 'mushaf_last_page', 'kahf_fridays_v1'],
  khatm: ['quran_khatm_plan', 'quran_khatm_certs_v1', 'muslim_cc_ramadan_khatm_v1'],
  prayer: ['muslim_cc_prayer_status', 'muslim_cc_prayer_stats', 'daily_tracker'],
  qada: ['muslim_cc_qada_v1', 'muslim_cc_qada'],
  fasts: ['muslim_cc_ramadan_fasts_v1', 'muslim_cc_sunnah_fasts_v1', 'muslim_cc_taraweeh_v1'],
  hifz: ['hifz_progress', 'hifz_srs', 'hifz_dates_v1'],
  dhikr: ['dhikr_count_total', 'dhikr_daily_v1', 'dhikr_free_v1', 'dhikr_session', 'adhkar_done_v1'],
  learn: ['arabic_course_v1', 'learn_progress_v1', 'learn_path_v1', 'nawawi40_learned_v1', 'nawawi40_plan_v1', 'hadith_srs_v1', 'quran_words_v1', 'names99_practice_v1', 'prayer_memo_v1'],
}
export const RESET_IDS = Object.keys(RESET_GROUPS)

const safe = () => { try { return globalThis.localStorage } catch { return null } }

/** Qrupda bu cihazda saxlanmış açarların sayı */
export function groupCount(id, storage = safe()) {
  const keys = RESET_GROUPS[id]
  if (!keys) return 0
  let n = 0
  for (const k of keys) { try { if (storage?.getItem(k) != null) n++ } catch { /* */ } }
  return n
}

/** Bütün qruplar: { id: say } */
export const groupCounts = (storage = safe()) => Object.fromEntries(RESET_IDS.map((id) => [id, groupCount(id, storage)]))

/**
 * Qrupu sil. Qaytarır: silinən açarların sayı (tanınmayan qrup — 0).
 * Profillər açıqdırsa aktiv profilin nüsxəsi də yenilənir; açıq səhifələr hadisələrlə xəbər tutur.
 */
export function resetGroup(id, storage = safe()) {
  const keys = RESET_GROUPS[id]
  if (!keys || !storage) return 0
  let n = 0
  for (const k of keys) {
    try { if (storage.getItem(k) != null) { storage.removeItem(k); n++ } } catch { /* yaddaş bağlıdır */ }
  }
  if (!n) return 0
  try { if (keys.some((k) => PROFILE_KEYS.includes(k))) afterProfileWrite(storage, true) } catch { /* profillər yoxdur */ }
  try {
    const w = globalThis.window
    if (w?.dispatchEvent) {
      // Açıq qalan bölmələr (izləyici, oxuyucu) yenidən oxusun — onların öz hadisələri + ümumi storage
      w.dispatchEvent(new Event('qm-prayer-sync'))
      w.dispatchEvent(new CustomEvent('quran-life-change', { detail: { reset: true } }))
      w.dispatchEvent(new StorageEvent('storage', { key: null }))
    }
  } catch { /* köhnə brauzer / test mühiti */ }
  return n
}

/** Şifrəli sinxronizasiya açıqdırsa dəyişikliyi dərhal göndər (serverdəki surət də sıfırlansın). → status */
export async function pushAfterReset() {
  try {
    const m = await import('./autoSync')
    return await m.autoSyncOnce({ force: true, pushOnly: true })
  } catch { return 'error' }
}
