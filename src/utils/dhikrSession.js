// ═══════════════════════════════════════════════════════
// Zikr sayğacının sessiyası — 'dhikr_session' (pages/DhikrPage.jsx yazır/oxuyur)
//   { count, selIdx, log: [{ id, idx, name, count, time }] }  (jurnal — son 10 dövrə)
// Ana səhifənin «Günün zikri» kartı (components/home/DailyRead.jsx) eyni yaddaşı işlədir:
// orada sayılan /dhikr-də eyni yerdən davam edir. Saf funksiyalar — tests/unit/daily-read.test.js
// ═══════════════════════════════════════════════════════
export const SESSION_KEY = 'dhikr_session'

/** Saxlanmış sessiya (pozuq / yoxdursa null) */
export function readSession(storage = globalThis.localStorage) {
  try {
    const d = JSON.parse(storage?.getItem(SESSION_KEY) || 'null')
    return d && typeof d === 'object' && !Array.isArray(d) ? d : null
  } catch { return null }
}

/** Bu zikr üçün saxlanmış say (sessiyada başqa zikr seçilibsə — 0); hədəfdən böyük olmur */
export function sessionCount(session, idx, target) {
  if (!session || !Number.isInteger(idx) || Number(session.selIdx) !== idx) return 0
  return Math.max(0, Math.min(Number(session.count) || 0, target || Infinity))
}

/**
 * Toxunuşdan sonra yeni sessiya. Hədəfə ÇATAN toxunuş jurnala bir dövrə yazır, hədəfdən
 * sonrakı toxunuş yeni dövrə başlayır (1 / hədəf) — DhikrPage.handleTap ilə eyni qayda.
 * Başqa zikr seçilmişdisə say 0-dan başlayır (səhifədə zikri dəyişmək kimi), jurnal qalır.
 * @param {object|null} session
 * @param {number} idx     — DHIKRS indeksi
 * @param {number} target  — hədəf say
 * @param {{id,name,time}} [entry] — tamamlanan dövrənin jurnal sətri
 */
export function nextSession(session, idx, target, entry) {
  const prev = sessionCount(session, idx, target)
  const count = target && prev >= target ? 1 : prev + 1
  const log = Array.isArray(session?.log) ? session.log.slice(0, 10) : []
  const out = { count, selIdx: idx, log }
  if (target && count === target && entry) out.log = [{ ...entry, idx, count: target }, ...log.slice(0, 9)]
  return out
}

/** Sessiyanı yaz (yaddaş bağlıdırsa — səssizcə) */
export function writeSession(session, storage = globalThis.localStorage) {
  try { storage?.setItem(SESSION_KEY, JSON.stringify(session)) } catch { /* yaddaş bağlıdır */ }
}
