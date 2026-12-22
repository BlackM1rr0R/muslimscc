// ═══════════════════════════════════════════════════════
// İnterfeys səsləri (istəyə görə; susmaya görə SÖNÜLÜ)
//
//   bead — təsbeh muncuğu "tıqqıltısı"      page — mushafda vərəq səsi
//   done — hədəf tamamlandı (yumşaq zəng)
//
// Səs faylı YOXDUR — hamısı WebAudio ilə sintez olunur (0 bayt trafik).
// Seçim: localStorage 'muslim_cc_sounds' = '1'. "Hərəkəti azalt"dan asılı deyil.
// AudioContext yalnız ilk istifadəçi jestində yaradılır (brauzer siyasəti).
//
// İnterfeys səsləri (ayrıca seçim, susmaya görə SÖNÜLÜ — Əlçatanlıq paneli):
//   open / close — dialoq və vərəq açılır / bağlanır   toggle — açar   confirm — yumşaq təsdiq
// Hamısı "sakit tıqqıltı"dan yüksək deyil (UI_PEAK). Qiraət, azan və ya dua səsi oxunanda
// heç vaxt çalınmır (utils/mediaBusy). Seçim: 'muslim_cc_ui_sounds' = '1'.
// Avtomatik qoşulma (dialoq, açar, forma) — utils/uiSoundFx.js (yalnız seçim açıq olanda yüklənir).
// ═══════════════════════════════════════════════════════
import { isMediaBusy } from './mediaBusy'
import { uiSoundsOn, writeUiSounds } from './uiSoundPref'

export { UI_SOUND_KEY, uiSoundsOn, onUiSoundsChange } from './uiSoundPref'

export const SOUND_KEY = 'muslim_cc_sounds'
const EVT = 'qm-sounds-change'
/** İnterfeys səsinin ən yüksək həcmi (muncuq "tık"ı 0.35-dir) */
export const UI_PEAK = 0.05
let ctx = null

export function soundsOn() {
  try { return localStorage.getItem(SOUND_KEY) === '1' } catch { return false }
}
export function setSoundsOn(on) {
  try { localStorage.setItem(SOUND_KEY, on ? '1' : '0') } catch { /* */ }
  try { window.dispatchEvent(new Event(EVT)) } catch { /* */ }
  if (on) playSound('bead')     // açanda nümunə
}
export function onSoundsChange(fn) {
  const h = () => fn(soundsOn())
  window.addEventListener(EVT, h)
  window.addEventListener('storage', h)
  return () => { window.removeEventListener(EVT, h); window.removeEventListener('storage', h) }
}

function audio() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  try { ctx = new AC() } catch { ctx = null }
  return ctx
}

function noiseBuffer(ac, seconds) {
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds))
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  return buf
}

/** AudioContext-i istifadəçi jestində hazırla (sonrakı avtomatik zəng — məs. xatırlatma — səssiz qalmasın) */
export function unlockAudio() {
  const ac = audio()
  try { if (ac?.state === 'suspended') ac.resume?.() } catch { /* */ }
}

/**
 * Səsi çal (söndürülübsə — heç nə).
 * force — səhifənin öz səs seçimi var (məs. /on-the-road, /focus): qlobal seçimdən asılı deyil.
 */
export function playSound(kind, force = false) {
  if (!force && !soundsOn()) return
  const ac = audio()
  if (!ac) return
  if (ac.state === 'suspended') ac.resume?.()
  const t = ac.currentTime
  const out = ac.createGain()
  out.connect(ac.destination)

  if (kind === 'bead') {
    // Taxta/daş muncuq: qısa rezonanslı "tık" — iki sinus + çox qısa küy
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(0.35, t + 0.004)
    out.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
    for (const [f, g] of [[1850, 0.6], [2950, 0.25]]) {
      const o = ac.createOscillator(), og = ac.createGain()
      o.type = 'sine'; o.frequency.setValueAtTime(f * (0.97 + Math.random() * 0.06), t)
      og.gain.value = g
      o.connect(og).connect(out); o.start(t); o.stop(t + 0.1)
    }
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter()
    n.buffer = noiseBuffer(ac, 0.02); bp.type = 'bandpass'; bp.frequency.value = 4000; bp.Q.value = 2
    n.connect(bp).connect(out); n.start(t)
  } else if (kind === 'page') {
    // Kağız vərəq: süzgəcdən keçən küy, tezlik yuxarı "sürüşür"
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter()
    n.buffer = noiseBuffer(ac, 0.45)
    bp.type = 'bandpass'; bp.Q.value = 0.8
    bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.32)
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(0.22, t + 0.06)
    out.gain.exponentialRampToValueAtTime(0.0001, t + 0.42)
    n.connect(bp).connect(out); n.start(t); n.stop(t + 0.45)
  } else if (kind === 'done') {
    // Yumşaq zəng: beşlik interval, uzun sönmə
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
    for (const [f, g, dl] of [[660, 0.5, 0], [990, 0.35, 0.08], [1320, 0.15, 0.16]]) {
      const o = ac.createOscillator(), og = ac.createGain()
      o.type = 'sine'; o.frequency.value = f; og.gain.value = g
      o.connect(og).connect(out); o.start(t + dl); o.stop(t + 1.7)
    }
  }
}

// ── İnterfeys səsləri ──

export function setUiSoundsOn(on) {
  writeUiSounds(on)
  if (on) playUi('toggle')     // açanda nümunə
}

/**
 * Səsin "reseptı" (saf): peak — ən yüksək həcm (≤ UI_PEAK), dur — saniyə,
 * tones — [tezlik Hz, nisbi həcm, gecikmə s, son tezlik Hz]
 */
export function uiSoundSpec(kind) {
  switch (kind) {
    // Yuxarı qalxan yumşaq "pıt" — açılış
    case 'open': return { peak: 0.04, dur: 0.14, tones: [[520, 1, 0, 780]] }
    // Aşağı enən — bağlanış
    case 'close': return { peak: 0.035, dur: 0.12, tones: [[700, 1, 0, 470]] }
    // Qısa taxta tıqqıltısı — açar
    case 'toggle': return { peak: 0.045, dur: 0.06, tones: [[1500, 0.7, 0, 1500], [2400, 0.3, 0, 2400]] }
    // İki notlu yumşaq təsdiq (kvarta)
    case 'confirm': return { peak: 0.05, dur: 0.38, tones: [[660, 0.6, 0, 660], [880, 0.5, 0.09, 880]] }
    default: return null
  }
}

let lastUi = 0
export const UI_GAP_MS = 90

/** İnterfeys səsi: seçim açıqdırsa, səs oxunmursa və son səsdən UI_GAP_MS keçibsə */
export function playUi(kind, now = Date.now()) {
  if (!uiSoundsOn() || isMediaBusy()) return false
  const spec = uiSoundSpec(kind)
  if (!spec || now - lastUi < UI_GAP_MS) return false
  const ac = audio()
  if (!ac) return false
  lastUi = now
  try {
    if (ac.state === 'suspended') ac.resume?.()
    const t = ac.currentTime
    const out = ac.createGain()
    out.connect(ac.destination)
    const peak = Math.min(UI_PEAK, spec.peak)
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(peak, t + 0.006)
    out.gain.exponentialRampToValueAtTime(0.0001, t + spec.dur)
    for (const [f, g, dl, f2] of spec.tones) {
      const o = ac.createOscillator(), og = ac.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(f, t + dl)
      if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dl + spec.dur * 0.8)
      og.gain.value = g
      o.connect(og).connect(out); o.start(t + dl); o.stop(t + dl + spec.dur + 0.05)
    }
  } catch { return false }
  return true
}

/** testlər üçün */
export function _resetUiSound() { lastUi = 0 }
