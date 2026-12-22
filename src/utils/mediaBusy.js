// ═══════════════════════════════════════════════════════
// Səs oxunurmu? — interfeys səsləri (utils/uiSound → playUi) qiraətin, azanın, duanın
// üstünə düşməsin deyə.
//
// Saytın pleyerləri DOM-a bağlanmamış new Audio() işlədir — onların "play"/"pause"
// hadisələri sənədə çatmır. Ona görə pleyer öz elementini trackMedia(el) ilə qeyd edir
// (QuranPlayer, MushafRecite, AyahAudio, ReciterCompare, DuaListen, PrayerAudio, azanAudio).
// Əlavə yoxlama: Media Session "playing" və DOM-dakı oxunan <audio>/<video>.
// ═══════════════════════════════════════════════════════

const playing = new Set()
const tracked = typeof WeakSet !== 'undefined' ? new WeakSet() : new Set()

/** Elementin oxuma vəziyyətini izlə (təkrar çağırmaq zərərsizdir) */
export function trackMedia(el) {
  if (!el || typeof el.addEventListener !== 'function' || tracked.has(el)) return el
  tracked.add(el)
  const on = () => playing.add(el)
  const off = () => playing.delete(el)
  el.addEventListener('playing', on)
  for (const t of ['pause', 'ended', 'emptied', 'error', 'abort']) el.addEventListener(t, off)
  return el
}

export function isMediaBusy(win = typeof window !== 'undefined' ? window : null) {
  for (const el of playing) {
    if (!el.paused && !el.ended) return true
    playing.delete(el)
  }
  if (!win) return false
  try { if (win.navigator?.mediaSession?.playbackState === 'playing') return true } catch { /* */ }
  try {
    for (const el of win.document.querySelectorAll('audio, video')) {
      if (!el.paused && !el.ended && !el.muted) return true
    }
  } catch { /* */ }
  return false
}

/** testlər üçün */
export function _resetMediaBusy() { playing.clear() }
