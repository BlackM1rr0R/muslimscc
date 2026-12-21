// Linkə niyyət → səhifə chunk-ının əvvəlcədən yüklənməsi (src/utils/linkPrefetch.js)
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

class FakeEl {
  constructor(href, attrs = {}) {
    const u = new URL(href, 'https://muslims.cc')
    Object.assign(this, { origin: u.origin, pathname: u.pathname, target: attrs.target || '', attrs, kbd: attrs.kbd !== false })
  }
  closest() { return this }
  hasAttribute(n) { return n in this.attrs }
  matches() { return this.kbd }
}

function setup({ connection, onLine = true, cores = 8 } = {}) {
  const on = new Map()
  vi.stubGlobal('Element', FakeEl)
  vi.stubGlobal('window', { location: { origin: 'https://muslims.cc', pathname: '/' } })
  vi.stubGlobal('localStorage', { getItem: () => null })
  vi.stubGlobal('navigator', { onLine, connection, hardwareConcurrency: cores, deviceMemory: 8 })
  vi.stubGlobal('document', { addEventListener: (t, f) => on.set(t, f), removeEventListener: (t) => on.delete(t) })
  return { on, fire: (t, target, o = {}) => on.get(t)?.({ type: t, target, button: 0, pointerType: 'mouse', ...o }) }
}
const load = async () => { vi.resetModules(); return import('../../src/utils/linkPrefetch.js') }
/** Hər yol üçün ayrıca saxta səhifə; prefetch vədi əllə bitirilir */
function pages() {
  const calls = []
  const done = []
  return { calls, done, resolve: (p) => (p === '/known-404' ? null : { prefetch: () => { calls.push(p); return new Promise((r) => done.push(r)) } }) }
}

describe('linkPrefetch', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('siçan 80 ms dayananda yükləyir; üstündən keçəndə yox', async () => {
    const e = setup()
    const { initLinkPrefetch, HOVER_MS } = await load()
    const p = pages()
    const off = initLinkPrefetch(p.resolve)
    e.fire('pointerover', new FakeEl('/quran'))
    vi.advanceTimersByTime(HOVER_MS - 20)
    e.fire('pointerover', new FakeEl('/duas'))
    vi.advanceTimersByTime(HOVER_MS - 20)
    e.fire('pointerover', {})                    // linkdən çıxdı
    vi.advanceTimersByTime(500)
    expect(p.calls).toEqual([])
    e.fire('pointerover', new FakeEl('/zakat'))
    vi.advanceTimersByTime(HOVER_MS)
    expect(p.calls).toEqual(['/zakat'])
    off()
    expect(e.on.size).toBe(0)
  })

  it('siçan düyməsi basılanda dərhal; toxunma və sağ düymə — heç nə', async () => {
    const e = setup()
    const { initLinkPrefetch } = await load()
    const p = pages()
    initLinkPrefetch(p.resolve)
    e.fire('pointerdown', new FakeEl('/a'))
    e.fire('pointerdown', new FakeEl('/b'), { pointerType: 'touch' })
    e.fire('pointerover', new FakeEl('/b'), { pointerType: 'touch' })
    e.fire('pointerdown', new FakeEl('/c'), { button: 2 })
    vi.advanceTimersByTime(1000)
    expect(p.calls).toEqual(['/a'])
  })

  it('eyni anda ən çox 2 yükləmə', async () => {
    const e = setup()
    const { initLinkPrefetch } = await load()
    const p = pages()
    initLinkPrefetch(p.resolve)
    for (const x of ['/a', '/b', '/c']) e.fire('pointerdown', new FakeEl(x))
    expect(p.calls).toEqual(['/a', '/b'])
    p.done[0]()
    await vi.runAllTimersAsync()
    e.fire('pointerdown', new FakeEl('/c'))
    expect(p.calls).toEqual(['/a', '/b', '/c'])
  })

  it('xarici, yeni tab, yükləmə linki, cari və naməlum ünvan — heç nə', async () => {
    const e = setup()
    const { initLinkPrefetch } = await load()
    const p = pages()
    initLinkPrefetch(p.resolve)
    for (const el of [new FakeEl('https://example.com/quran'), new FakeEl('/quran', { target: '_blank' }), new FakeEl('/f.zip', { download: '' }), new FakeEl('/'), new FakeEl('/known-404')]) e.fire('pointerdown', el)
    expect(p.calls).toEqual([])
  })

  it('trafikə qənaət, 2G/3G, oflayn — heç nə; zəif cihazda yalnız basılanda', async () => {
    for (const o of [{ connection: { saveData: true, effectiveType: '4g' } }, { connection: { effectiveType: '3g' } }, { connection: { effectiveType: 'slow-2g' } }, { onLine: false }]) {
      const e = setup(o)
      const { initLinkPrefetch } = await load()
      const p = pages()
      initLinkPrefetch(p.resolve)
      e.fire('pointerdown', new FakeEl('/a'))
      expect(p.calls, JSON.stringify(o)).toEqual([])
    }
    const e = setup({ cores: 4 })
    const { initLinkPrefetch } = await load()
    const p = pages()
    initLinkPrefetch(p.resolve)
    e.fire('pointerover', new FakeEl('/a'))
    e.fire('focusin', new FakeEl('/a'))
    vi.advanceTimersByTime(1000)
    expect(p.calls).toEqual([])
    e.fire('pointerdown', new FakeEl('/a'))
    expect(p.calls).toEqual(['/a'])
  })

  it('fokus yalnız klaviatura ilə (:focus-visible)', async () => {
    const e = setup()
    const { initLinkPrefetch, FOCUS_MS } = await load()
    const p = pages()
    initLinkPrefetch(p.resolve)
    e.fire('focusin', new FakeEl('/a', { kbd: false }))
    vi.advanceTimersByTime(1000)
    expect(p.calls).toEqual([])
    e.fire('focusin', new FakeEl('/a'))
    vi.advanceTimersByTime(FOCUS_MS)
    expect(p.calls).toEqual(['/a'])
  })
})
