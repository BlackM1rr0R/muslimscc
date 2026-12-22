// ═══════════════════════════════════════════════════════
// Mushafda vərəq səsi (/mushaf, istəyə görə; susmaya görə SÖNÜLÜ) — vərəq çevrilib başa çatanda.
// Səs faylı YOXDUR: utils/ambient.js kimi WebAudio ilə sintez olunur (süzgəcli küy partlayışları):
//   1) "xışıltı" — zolaq süzgəcli küy, tezlik yuxarı sürüşür (kağız havada)
//   2) "çırtıltı" — 2–3 çox qısa yüksək tezlikli küy (kağızın kənarı)
//   3) "oturma" — aşağı tezlikli yumşaq zərbə (vərəq o biri vərəqin üstünə düşür)
// Seçim: localStorage 'mushaf_page_sound' — yalnız "1" açıqdır (istifadəçinin öz seçimi).
// "Hərəkəti azalt" açıq olanda da səs yalnız istifadəçi özü açıbsa çalınır — susmaya görə səs yoxdur.
// Saytın ümumi "Səs" çipindəki vərəq səsi (utils/uiSound 'page') bu seçim açıq olanda çalınmır (iki səs yox).
// tests/unit/page-turn-sound.test.js
// ═══════════════════════════════════════════════════════

export const PAGE_SOUND_KEY = 'mushaf_page_sound'

const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }

/** Yaddaşdakı dəyər → açıqdırmı. Yalnız açıq "1" — istifadəçi özü açıb; boş/başqa — sönülü */
export function pageSoundOn(stored) { return stored === '1' }
export function readPageSound() {
  try { return pageSoundOn(safeStorage()?.getItem(PAGE_SOUND_KEY)) } catch { return false }
}
export function writePageSound(on) {
  try { safeStorage()?.setItem(PAGE_SOUND_KEY, on ? '1' : '0') } catch { /* yaddaş bağlıdır */ }
}

/**
 * Səsin planı (saf): speed — barmaqla atma sürəti (px/ms, 0 — düymə), rnd — 0..1 təsadüf.
 * → { dur, sweep: [başla Hz, bitir Hz], gain, ticks: [{ at, f }], thump: { at, f, gain } }
 * Sürətli atma — qısa və bir az parlaq; yavaş — uzun və yumşaq. Səs heç vaxt ucadan çalınmır.
 */
export function pageTurnPlan(speed = 0, rnd = 0.5) {
  const v = Math.min(1, Math.max(0, Math.abs(Number(speed) || 0) / 2.5))
  const r = Math.min(1, Math.max(0, Number(rnd) || 0))
  const dur = +(0.34 - v * 0.1 + r * 0.04).toFixed(3)
  const sweep = [Math.round(650 + r * 200), Math.round(2600 + v * 900 + r * 300)]
  const gain = +(0.14 + v * 0.05).toFixed(3)
  const ticks = [0.32, 0.55, 0.78].slice(0, 2 + (r > 0.5 ? 1 : 0))
    .map((k, i) => ({ at: +(dur * k).toFixed(3), f: Math.round(4200 + i * 900 + r * 600) }))
  const thump = { at: +(dur * 0.88).toFixed(3), f: Math.round(220 + r * 60), gain: +(0.09 + v * 0.03).toFixed(3) }
  return { dur, sweep, gain, ticks, thump }
}

let ctx = null
function audio() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  try { ctx = new AC() } catch { ctx = null }
  return ctx
}
let noiseBuf = null
function noise(ac) {
  if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf
  const len = Math.floor(ac.sampleRate * 0.5)
  noiseBuf = ac.createBuffer(1, len, ac.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  return noiseBuf
}

/** Vərəq səsini çal (seçimi çağıran yoxlayır). İlk çağırış istifadəçi jestindən gəlir. */
export function playPageTurn(speed = 0) {
  const ac = audio()
  if (!ac) return false
  try { if (ac.state === 'suspended') ac.resume?.() } catch { /* */ }
  const p = pageTurnPlan(speed, Math.random())
  const t = ac.currentTime + 0.005
  const out = ac.createGain()
  out.gain.value = 1
  out.connect(ac.destination)
  const burst = (type, f, q, at, len, peak, offset = 0) => {
    const s = ac.createBufferSource(), bq = ac.createBiquadFilter(), g = ac.createGain()
    s.buffer = noise(ac); bq.type = type; bq.frequency.value = f; bq.Q.value = q
    g.gain.setValueAtTime(0.0001, t + at)
    g.gain.exponentialRampToValueAtTime(peak, t + at + Math.min(0.012, len / 3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + at + len)
    s.connect(bq); bq.connect(g); g.connect(out)
    s.start(t + at, offset); s.stop(t + at + len + 0.02)
    return bq
  }
  // 1) xışıltı — tezlik yuxarı sürüşür
  const sw = burst('bandpass', p.sweep[0], 0.9, 0, p.dur, p.gain, Math.random() * 0.1)
  sw.frequency.setValueAtTime(p.sweep[0], t)
  sw.frequency.exponentialRampToValueAtTime(p.sweep[1], t + p.dur * 0.8)
  // 2) çırtıltılar
  for (const k of p.ticks) burst('highpass', k.f, 0.7, k.at, 0.025, p.gain * 0.45, Math.random() * 0.3)
  // 3) yumşaq oturma
  burst('lowpass', p.thump.f, 0.8, p.thump.at, 0.09, p.thump.gain, Math.random() * 0.3)
  setTimeout(() => { try { out.disconnect() } catch { /* */ } }, (p.dur + 0.4) * 1000)
  return true
}
