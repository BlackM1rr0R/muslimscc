// Öz WebAudio pleyeri başlayanda saytın qalan səsləri dayansın — mövcud pleyerlərin qaydası ilə:
//   • Quran pleyerləri — «claim» hadisəsi (components/QuranPlayer.jsx → CLAIM_EVENT, fasilə verirlər);
//   • azan (utils/azanAudio) və fon səsi (utils/ambient) — öz stop funksiyaları; səhifədəki <audio>/<video> — pause.
import { stopAzan, onAzanChange } from './azanAudio'
import { stopAmbient, onAmbientChange } from './ambient'

const CLAIM_EVENT = 'qm-quran-audio-claim'

export function pauseOtherAudio(owner) {
  try { window.dispatchEvent(new CustomEvent(CLAIM_EVENT, { detail: owner })) } catch { /* köhnə brauzer */ }
  stopAzan()
  stopAmbient()
  document.querySelectorAll('audio, video').forEach((m) => { try { if (!m.muted) m.pause() } catch { /* */ } })
}

/** Başqa səs başlayanda `stop` çağırılır; abunəlikdən çıxma funksiyası qaytarır. */
export function onOtherAudio(owner, stop) {
  const onClaim = (e) => { if (e.detail !== owner) stop() }
  const onPlay = (e) => { if (e.target instanceof HTMLMediaElement && !e.target.muted) stop() }
  window.addEventListener(CLAIM_EVENT, onClaim)
  document.addEventListener('play', onPlay, true)
  const offAzan = onAzanChange((playing) => { if (playing) stop() })
  const offAmbient = onAmbientChange((kind) => { if (kind) stop() })
  return () => {
    window.removeEventListener(CLAIM_EVENT, onClaim)
    document.removeEventListener('play', onPlay, true)
    offAzan()
    offAmbient()
  }
}
