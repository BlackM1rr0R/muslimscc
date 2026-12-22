// ═══════════════════════════════════════════════════════
// İnterfeys səsləri seçimi — kiçik modul (App.jsx UiSoundHost əsas paketdə yalnız bunu oxuyur;
// səs mühərriki utils/uiSound.js, qoşulma utils/uiSoundFx.js tənbəl yüklənir).
// Susmaya görə SÖNÜLÜ. localStorage 'muslim_cc_ui_sounds' = '1' (try/catch; sinxron cihaz tərcihi —
// utils/syncMergersPersonal.js PERSONAL_PREFERENCE_KEYS).
// ═══════════════════════════════════════════════════════

export const UI_SOUND_KEY = 'muslim_cc_ui_sounds'
export const UI_SOUND_EVENT = 'qm-ui-sounds-change'

export function uiSoundsOn() {
  try { return localStorage.getItem(UI_SOUND_KEY) === '1' } catch { return false }
}

/** Saxla və xəbər ver (nümunə səsi — uiSound.setUiSoundsOn) */
export function writeUiSounds(on) {
  try { localStorage.setItem(UI_SOUND_KEY, on ? '1' : '0') } catch { /* yaddaş bağlıdır */ }
  try { window.dispatchEvent(new Event(UI_SOUND_EVENT)) } catch { /* */ }
}

export function onUiSoundsChange(fn) {
  const h = (e) => { if (!e || e.type === UI_SOUND_EVENT || e.key === UI_SOUND_KEY || e.key == null) fn(uiSoundsOn()) }
  window.addEventListener(UI_SOUND_EVENT, h)
  window.addEventListener('storage', h)
  return () => { window.removeEventListener(UI_SOUND_EVENT, h); window.removeEventListener('storage', h) }
}
