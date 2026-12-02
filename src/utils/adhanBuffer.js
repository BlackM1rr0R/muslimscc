// Saytın azanı WebAudio üçün (AudioBuffer) — /dome-acoustics, /adhan-reach və /spatial-adhan birlikdə işlədir.
// Bir dəfə yüklənib açılır (AudioBuffer kontekstlər arasında işlənə bilir). Yalnız istifadəçi basanda çağırın.
import { AZAN_URL } from './azanAudio'

let adhanPromise = null
export function loadAdhan(ctx) {
  if (!adhanPromise) {
    adhanPromise = fetch(AZAN_URL)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() })
      .then((b) => ctx.decodeAudioData(b))
      .catch((e) => { adhanPromise = null; throw e })
  }
  return adhanPromise
}
