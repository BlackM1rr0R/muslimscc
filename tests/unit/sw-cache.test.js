// public/sw.js — keş strategiyası və həddləri (SW v7, 2026-12-14):
//   /data/ əvvəl şəbəkə (oflayn — DATA_CACHE), xarici API-lər ayrıca API_CACHE-də, səhifə keşi 150 ilə
//   kəsilir (Quran paketinin cavablarına toxunmadan), /assets/ həddi ana səhifənin 128 chunk-ını tutur,
//   kəsmə toplu və gecikməlidir.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const SW = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
const ORIGIN = 'https://muslims.cc'

// Cache Storage-in sıralı (əlavə sırası; put eyni URL-i sona keçirir) saxta versiyası
function fakeCaches() {
  const stores = new Map()
  const open = (name) => {
    if (!stores.has(name)) stores.set(name, new Map())
    const m = stores.get(name)
    const key = (r) => (typeof r === 'string' ? new URL(r, ORIGIN).href : r.url)
    return {
      match: async (r) => { const v = m.get(key(r)); return v ? new Response(v) : undefined },
      put: async (r, res) => { const k = key(r); m.delete(k); m.set(k, await res.text()) },
      keys: async () => [...m.keys()].map((url) => ({ url })),
      delete: async (r) => m.delete(key(r)),
      addAll: async () => {},
    }
  }
  return {
    stores,
    api: {
      open: async (n) => open(n),
      match: async (r) => { for (const n of stores.keys()) { const hit = await open(n).match(r); if (hit) return hit } return undefined },
      keys: async () => [...stores.keys()],
      delete: async (n) => stores.delete(n),
    },
    seed: (name, urls) => { const c = open(name); return Promise.all(urls.map((u) => c.put(u, new Response('old')))) },
  }
}

function loadSw({ online = true } = {}) {
  const listeners = {}
  const fetched = []
  const timers = []
  const cs = fakeCaches()
  const net = { online }
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (t, fn) => { listeners[t] = fn },
    registration: {}, clients: { claim() {} }, skipWaiting() {},
  }
  const ctx = {
    self, URL, Response, Request, Headers, console, Promise,
    setInterval: () => 0, clearInterval() {},
    setTimeout: (fn) => { timers.push(fn); return timers.length },
    caches: cs.api,
    fetch: async (r) => {
      const u = typeof r === 'string' ? r : r.url
      fetched.push(u)
      if (!net.online) throw new TypeError('offline')
      return new Response(`net:${u}`, { status: 200 })
    },
  }
  vm.createContext(ctx)
  vm.runInContext(SW, ctx)
  const respond = async (url) => {
    let p = null
    listeners.fetch({ request: new Request(url), respondWith: (x) => { p = x }, waitUntil() {}, preloadResponse: Promise.resolve(undefined) })
    return p ? await p : null
  }
  const tick = () => new Promise((r) => setTimeout(r, 0))
  // Gecikmiş kəsmələri işə sal (TRIM_DELAY)
  const flushTimers = async () => {
    for (let i = 0; i < 5; i++) { await tick(); while (timers.length) timers.shift()(); await tick() }
  }
  return { respond, fetched, cs, net, ctx, flushTimers, timers }
}

const constant = (name) => Number((new RegExp(`const ${name} = (\\d+)`).exec(SW) || [])[1])
const str = (name) => (new RegExp(`const ${name} = '([^']+)'`).exec(SW) || [])[1]

describe('service worker v7 — keşlər', () => {
  it('yeni keşlər activate-də silinmir; səhifə keşinin adı (Quran paketi) dəyişməyib', () => {
    expect(SW).toMatch(/const KEEP_CACHES = \[[^\]]*\bAPI_CACHE\b[^\]]*\bDATA_CACHE\b/)
    expect(str('CACHE_NAME')).toBe('muslims-cc-v6')
    expect(str('API_CACHE')).not.toBe(str('CACHE_NAME'))
    expect(str('DATA_CACHE')).not.toBe(str('CACHE_NAME'))
  })

  it('həddlər: /assets/ ana səhifənin 128 chunk-ını rahat tutur, səhifə ~150, API kiçik', () => {
    expect(constant('ASSET_CACHE_MAX')).toBeGreaterThanOrEqual(128 * 3)
    expect(constant('PAGE_CACHE_MAX')).toBe(150)
    expect(constant('API_CACHE_MAX')).toBeLessThanOrEqual(60)
    expect(constant('DATA_CACHE_MAX')).toBeGreaterThan(0)
  })

  it('/data/ — əvvəl şəbəkə (təzə cavab), DATA_CACHE-ə yazılır; oflayn — keşdən', async () => {
    const sw = loadSw()
    await sw.cs.seed(str('DATA_CACHE'), [`${ORIGIN}/data/hisn/az.json`])
    const r = await sw.respond(`${ORIGIN}/data/hisn/az.json`)
    expect(await r.text()).toBe(`net:${ORIGIN}/data/hisn/az.json`)
    expect(sw.fetched).toEqual([`${ORIGIN}/data/hisn/az.json`])
    await sw.flushTimers()
    expect([...sw.cs.stores.get(str('DATA_CACHE')).values()]).toEqual([`net:${ORIGIN}/data/hisn/az.json`])
    sw.net.online = false
    const off = await sw.respond(`${ORIGIN}/data/hisn/az.json`)
    expect(await off.text()).toBe(`net:${ORIGIN}/data/hisn/az.json`)
  })

  it('xarici API — API_CACHE-ə (səhifə keşinə yox), oflayn — son cavab; köhnə v6 cavabı da tapılır', async () => {
    const sw = loadSw()
    const u = 'https://api.aladhan.com/v1/timings?x=1'
    await sw.respond(u)
    await sw.flushTimers()
    expect(sw.cs.stores.get(str('API_CACHE')).has(u)).toBe(true)
    expect(sw.cs.stores.get(str('CACHE_NAME'))?.has(u) ?? false).toBe(false)
    sw.net.online = false
    expect(await (await sw.respond(u)).text()).toBe(`net:${u}`)
    const legacy = 'https://api.alquran.cloud/v1/surah/2/az.mammadaliyev'
    await sw.cs.seed(str('CACHE_NAME'), [legacy])
    expect(await (await sw.respond(legacy)).text()).toBe('old')
  })

  it('API keşi həddə qədər kəsilir (ən köhnələr silinir), kəsmə toplu — bir taymer', async () => {
    const sw = loadSw()
    const max = constant('API_CACHE_MAX')
    for (let i = 0; i < max + 10; i++) await sw.respond(`https://api.open-meteo.com/v1/forecast?i=${i}`)
    await new Promise((r) => setTimeout(r, 0))
    expect(sw.timers.length).toBeLessThanOrEqual(1)
    await sw.flushTimers()
    const keys = [...sw.cs.stores.get(str('API_CACHE')).keys()]
    expect(keys).toHaveLength(max)
    expect(keys[0]).toBe('https://api.open-meteo.com/v1/forecast?i=10')
  })

  it('səhifə keşi 150-yə kəsilir, amma Quran paketinin cavablarına (alquran, /data/) toxunulmur', async () => {
    const sw = loadSw()
    const pack = [...Array.from({ length: 114 }, (_, i) => `https://api.alquran.cloud/v1/surah/${i + 1}/az.mammadaliyev`), `${ORIGIN}/data/hisn/az.json`]
    await sw.cs.seed(str('CACHE_NAME'), pack)
    // naviqasiya kimi SWR (öz statik faylları) də səhifə keşinə yazır
    for (let i = 0; i < 170; i++) await sw.respond(`${ORIGIN}/quran/${i}`)
    await sw.flushTimers()
    const keys = [...sw.cs.stores.get(str('CACHE_NAME')).keys()]
    for (const u of pack) expect(keys).toContain(u)
    const own = keys.filter((k) => k.startsWith(ORIGIN) && !k.startsWith(`${ORIGIN}/data/`))
    expect(own).toHaveLength(150)
    expect(own[0]).toBe(`${ORIGIN}/quran/20`)
  })

  it('/assets/ — əvvəl keş; ilk yükləmədə 128 chunk-ın hamısı keşdə qalır', async () => {
    const sw = loadSw()
    for (let i = 0; i < 128; i++) await sw.respond(`${ORIGIN}/assets/c${i}-abc.js`)
    await sw.flushTimers()
    expect(sw.cs.stores.get(str('ASSET_CACHE')).size).toBe(128)
    sw.fetched.length = 0
    await sw.respond(`${ORIGIN}/assets/c0-abc.js`)
    expect(sw.fetched).toHaveLength(0)
  })
})
