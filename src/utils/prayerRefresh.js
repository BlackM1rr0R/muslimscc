// ═══════════════════════════════════════════════════════
// Periodic Background Sync — keşdəki namaz vaxtlarını arxa planda təzələmək (yalnız dəstəklənəndə)
//
// Brauzer icazə veribsə (Chromium; adətən quraşdırılmış PWA — permissions 'periodic-background-sync'
// = 'granted') service worker-ə şəhərin aladhan sorğusunun ŞABLONU göndərilir və 'mcc-prayer-refresh'
// teqi qeydə alınır (minInterval 12 saat — brauzer özü tənzimləyir). public/sw.js periodicsync
// hadisəsində bu gün / sabah / birisi gün üçün həmin ünvanları çəkib API keşinə yazır —
// internetsiz açılışda da vaxtlar hazır olur.
// Dəstək yoxdursa (Safari, Firefox, icazə yox, SW yox) — heç nə etmir, xəta atmır (no-op).
// Şəxsi məlumat serverə getmir: sorğu yalnız brauzerdən aladhan.com-a (səhifənin özü kimi).
// tests/unit/prayer-refresh.test.js
// ═══════════════════════════════════════════════════════

export const REFRESH_TAG = 'mcc-prayer-refresh'
export const REFRESH_MSG = 'PRAYER_REFRESH_SET'
export const MIN_INTERVAL = 12 * 3600 * 1000
// SW yalnız bu prefikslə başlayan şablonu qəbul edir (public/sw.js ilə eyni)
export const TEMPLATE_PREFIX = 'https://api.aladhan.com/v1/timings/{date}?'

/** Şablon düzgündürmü: aladhan, {date} yer tutucusu bir dəfə, uzunluq məhdud */
export function validTemplate(t) {
  return typeof t === 'string' && t.length < 600 && t.startsWith(TEMPLATE_PREFIX) && t.split('{date}').length === 2
}

/** Dəstək: SW qeydiyyatında periodicSync var (yalnız xüsusiyyət yoxlaması, icazə ayrıca) */
export const supportsPeriodicSync = (reg) => Boolean(reg && reg.periodicSync && typeof reg.periodicSync.register === 'function')

let lastSent = ''

/**
 * Şablonu SW-yə göndər və teqi qeydə al. Qaytarır: 'set' | 'same' | 'unsupported' | 'denied' | 'error'
 * nav — testlər üçün (susmaya görə globalThis.navigator)
 */
export async function setupPrayerRefresh(template, tz = '', nav = globalThis.navigator) {
  try {
    if (!validTemplate(template)) return 'error'
    const sw = nav?.serviceWorker
    if (!sw || typeof sw.getRegistration !== 'function') return 'unsupported'
    // ready yox, getRegistration: SW yoxdursa (e2e, ilk açılış) gözləmə ilişib qalmır
    const reg = await sw.getRegistration()
    if (!supportsPeriodicSync(reg)) return 'unsupported'
    try {
      const st = await nav.permissions?.query?.({ name: 'periodic-background-sync' })
      if (!st || st.state !== 'granted') return 'denied'
    } catch { return 'unsupported' }
    const key = `${template}|${tz}`
    if (key === lastSent) return 'same'
    const target = reg.active || sw.controller
    if (!target || typeof target.postMessage !== 'function') return 'unsupported'
    target.postMessage({ type: REFRESH_MSG, payload: { template, tz: String(tz || '') } })
    await reg.periodicSync.register(REFRESH_TAG, { minInterval: MIN_INTERVAL })
    lastSent = key
    return 'set'
  } catch {
    return 'error'
  }
}

/** testlər üçün */
export function _resetPrayerRefresh() { lastSent = '' }
