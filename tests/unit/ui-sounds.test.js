// İnterfeys səsləri (src/utils/uiSound.js + uiSoundPref.js + mediaBusy.js):
// susmaya görə sönülü, sakit, səs oxunanda susur, saxlanır
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

function memStorage() {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear() }
}

let created
class FakeParam { setValueAtTime() {} exponentialRampToValueAtTime() {} set value(v) { this.v = v } }
class FakeNode { constructor() { this.gain = new FakeParam(); this.frequency = new FakeParam() } connect(n) { return n || this } start() {} stop() {} }
class FakeAC {
  constructor() { this.currentTime = 0; this.state = 'running'; this.destination = new FakeNode(); this.sampleRate = 8000; created.push(this); this.osc = 0 }
  createGain() { return new FakeNode() }
  createOscillator() { this.osc++; return new FakeNode() }
  createBufferSource() { return new FakeNode() }
  createBiquadFilter() { const n = new FakeNode(); n.Q = new FakeParam(); return n }
  createBuffer(c, len) { return { getChannelData: () => new Float32Array(len) } }
}

beforeEach(() => {
  vi.resetModules()
  created = []
  globalThis.localStorage = memStorage()
  globalThis.window = { AudioContext: FakeAC, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true }, navigator: {}, document: { querySelectorAll: () => [] } }
  globalThis.Event = class { constructor(t) { this.type = t } }
})
afterEach(() => {
  delete globalThis.window
  delete globalThis.localStorage
})

describe('seçim', () => {
  it('susmaya görə SÖNÜLÜ və heç nə çalmır', async () => {
    const s = await import('../../src/utils/uiSound.js')
    expect(s.uiSoundsOn()).toBe(false)
    expect(s.playUi('open')).toBe(false)
    expect(created.length).toBe(0)
  })
  it('açanda saxlanır (muslim_cc_ui_sounds) və nümunə səsi çalır', async () => {
    const s = await import('../../src/utils/uiSound.js')
    s.setUiSoundsOn(true)
    expect(localStorage.getItem('muslim_cc_ui_sounds')).toBe('1')
    expect(s.uiSoundsOn()).toBe(true)
    expect(created.length).toBe(1)
    s.setUiSoundsOn(false)
    expect(localStorage.getItem('muslim_cc_ui_sounds')).toBe('0')
    expect(s.playUi('open', Date.now() + 1000)).toBe(false)
  })
  it('köhnə "Səs" seçimindən (muncuq/vərəq) asılı deyil', async () => {
    const s = await import('../../src/utils/uiSound.js')
    s.setSoundsOn(true)
    expect(s.uiSoundsOn()).toBe(false)
  })
  it('yaddaş bağlıdırsa xəta atmır', async () => {
    globalThis.localStorage = { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } }
    const p = await import('../../src/utils/uiSoundPref.js')
    expect(p.uiSoundsOn()).toBe(false)
    expect(() => p.writeUiSounds(true)).not.toThrow()
  })
  it('sinxron cihaz tərcihidir', async () => {
    const { PERSONAL_PREFERENCE_KEYS } = await import('../../src/utils/syncMergersPersonal.js')
    expect(PERSONAL_PREFERENCE_KEYS).toContain('muslim_cc_ui_sounds')
  })
})

describe('səslər', () => {
  it('hamısı "sakit tıqqıltı"dan yüksək deyil', async () => {
    const s = await import('../../src/utils/uiSound.js')
    for (const k of ['open', 'close', 'toggle', 'confirm']) {
      const spec = s.uiSoundSpec(k)
      expect(spec.peak).toBeLessThanOrEqual(s.UI_PEAK)
      expect(spec.dur).toBeLessThan(0.5)
      for (const [f, g] of spec.tones) { expect(f).toBeGreaterThan(200); expect(g).toBeLessThanOrEqual(1) }
    }
    expect(s.UI_PEAK).toBeLessThanOrEqual(0.05)
    expect(s.uiSoundSpec('nope')).toBe(null)
  })
  it('ardıcıl səslər arasında fasilə', async () => {
    const s = await import('../../src/utils/uiSound.js')
    localStorage.setItem('muslim_cc_ui_sounds', '1')
    expect(s.playUi('open', 10_000)).toBe(true)
    expect(s.playUi('close', 10_000 + s.UI_GAP_MS - 1)).toBe(false)
    expect(s.playUi('close', 10_000 + s.UI_GAP_MS + 1)).toBe(true)
  })
})

describe('qiraət / azan oxunanda susur', () => {
  it('izlənən element oxuyursa', async () => {
    const s = await import('../../src/utils/uiSound.js')
    const mb = await import('../../src/utils/mediaBusy.js')
    localStorage.setItem('muslim_cc_ui_sounds', '1')
    const h = {}
    const el = { paused: false, ended: false, addEventListener: (t, f) => { h[t] = f } }
    mb.trackMedia(el)
    h.playing()
    expect(mb.isMediaBusy()).toBe(true)
    expect(s.playUi('open', 1e6)).toBe(false)
    el.paused = true; h.pause()
    expect(mb.isMediaBusy()).toBe(false)
    expect(s.playUi('open', 2e6)).toBe(true)
  })
  it('Media Session "playing" olanda', async () => {
    const mb = await import('../../src/utils/mediaBusy.js')
    globalThis.window.navigator = { mediaSession: { playbackState: 'playing' } }
    expect(mb.isMediaBusy()).toBe(true)
    globalThis.window.navigator = { mediaSession: { playbackState: 'paused' } }
    expect(mb.isMediaBusy()).toBe(false)
  })
  it('trackMedia təkrar çağırılanda dinləyici təkrarlanmır', async () => {
    const mb = await import('../../src/utils/mediaBusy.js')
    let n = 0
    const el = { paused: true, ended: false, addEventListener: () => { n++ } }
    mb.trackMedia(el); mb.trackMedia(el)
    expect(n).toBe(6)
  })
})
