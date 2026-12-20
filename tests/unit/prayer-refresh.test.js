// Periodic Background Sync — namaz vaxtlarının arxa planda təzələnməsi
// (src/utils/prayerRefresh.js + public/sw.js 'mcc-prayer-refresh'); dəstək yoxdursa no-op
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { setupPrayerRefresh, validTemplate, _resetPrayerRefresh, REFRESH_TAG, REFRESH_MSG, TEMPLATE_PREFIX } from '../../src/utils/prayerRefresh.js'

const TPL = `${TEMPLATE_PREFIX}latitude=40.4&longitude=49.8&method=13&timezonestring=Asia%2FBaku`

function fakeNav({ periodic = true, perm = 'granted', active = true } = {}) {
  const posted = [], registered = []
  const reg = {
    active: active ? { postMessage: (m) => posted.push(m) } : null,
    ...(periodic ? { periodicSync: { register: async (tag, o) => { registered.push([tag, o]) } } } : {}),
  }
  return {
    posted, registered,
    nav: {
      serviceWorker: { getRegistration: async () => reg, controller: null },
      permissions: { query: async () => ({ state: perm }) },
    },
  }
}

describe('setupPrayerRefresh (klient)', () => {
  beforeEach(() => _resetPrayerRefresh())
  it('dəstək yoxdursa heç nə etmir', async () => {
    expect(await setupPrayerRefresh(TPL, 'Asia/Baku', {})).toBe('unsupported')
    const f = fakeNav({ periodic: false })
    expect(await setupPrayerRefresh(TPL, 'Asia/Baku', f.nav)).toBe('unsupported')
    expect(f.posted).toHaveLength(0)
  })
  it('icazə yoxdursa — denied, heç nə göndərilmir', async () => {
    const f = fakeNav({ perm: 'prompt' })
    expect(await setupPrayerRefresh(TPL, 'Asia/Baku', f.nav)).toBe('denied')
    expect(f.posted).toHaveLength(0)
    expect(f.registered).toHaveLength(0)
  })
  it('icazə varsa: şablon SW-yə, teq 12 saatlıq; təkrar çağırış — same', async () => {
    const f = fakeNav()
    expect(await setupPrayerRefresh(TPL, 'Asia/Baku', f.nav)).toBe('set')
    expect(f.posted).toEqual([{ type: REFRESH_MSG, payload: { template: TPL, tz: 'Asia/Baku' } }])
    expect(f.registered[0][0]).toBe(REFRESH_TAG)
    expect(f.registered[0][1].minInterval).toBeGreaterThanOrEqual(12 * 3600 * 1000)
    expect(await setupPrayerRefresh(TPL, 'Asia/Baku', f.nav)).toBe('same')
  })
  it('yalnız aladhan şablonu', () => {
    expect(validTemplate(TPL)).toBe(true)
    expect(validTemplate('https://evil.example/{date}')).toBe(false)
    expect(validTemplate(`${TEMPLATE_PREFIX}a={date}`)).toBe(false)
  })
})

// ── SW tərəfi ──
const SW = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
function loadSw() {
  const listeners = {}
  const stores = new Map()
  const open = (n) => {
    if (!stores.has(n)) stores.set(n, new Map())
    const m = stores.get(n)
    const key = (r) => (typeof r === 'string' ? r : r.url)
    return { match: async (r) => { const v = m.get(key(r)); return v ? new Response(v) : undefined }, put: async (r, res) => { m.set(key(r), await res.text()) }, keys: async () => [...m.keys()].map((url) => ({ url })), delete: async (r) => m.delete(key(r)), addAll: async () => {} }
  }
  const fetched = []
  const self = { location: { origin: 'https://muslims.cc' }, addEventListener: (t, fn) => { listeners[t] = fn }, registration: {}, clients: { claim() {} }, skipWaiting() {} }
  const ctx = {
    self, URL, Response, Request, Headers, console, Promise, Intl, Date,
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0,
    caches: { open: async (n) => open(n), match: async () => undefined, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) },
    fetch: async (u) => { fetched.push(u); return new Response(`net:${u}`, { status: 200 }) },
  }
  vm.createContext(ctx)
  vm.runInContext(SW, ctx)
  const fire = async (type, ev) => { const ps = []; listeners[type]({ ...ev, waitUntil: (p) => ps.push(p) }); await Promise.all(ps) }
  return { fire, fetched, stores }
}

describe('public/sw.js — mcc-prayer-refresh', () => {
  it('şablon saxlanır, periodicsync bu gün/sabah/birisi gün ünvanlarını API keşinə yazır', async () => {
    const sw = loadSw()
    await sw.fire('message', { origin: 'https://muslims.cc', data: { type: 'PRAYER_REFRESH_SET', payload: { template: TPL, tz: 'Asia/Baku' } } })
    await sw.fire('periodicsync', { tag: 'mcc-prayer-refresh' })
    expect(sw.fetched).toHaveLength(3)
    for (const u of sw.fetched) expect(u).toMatch(/^https:\/\/api\.aladhan\.com\/v1\/timings\/\d{2}-\d{2}-\d{4}\?latitude=40\.4/)
    expect(new Set(sw.fetched).size).toBe(3)
    const api = [...sw.stores.entries()].find(([n]) => n.startsWith('muslims-cc-api'))
    expect(api[1].size).toBe(3)
  })
  it('yad şablon və ya başqa origin qəbul olunmur; şablon yoxdursa sorğu yoxdur', async () => {
    const sw = loadSw()
    await sw.fire('message', { origin: 'https://muslims.cc', data: { type: 'PRAYER_REFRESH_SET', payload: { template: 'https://evil.example/{date}?x', tz: '' } } })
    await sw.fire('message', { origin: 'https://evil.example', data: { type: 'PRAYER_REFRESH_SET', payload: { template: TPL, tz: '' } } })
    await sw.fire('periodicsync', { tag: 'mcc-prayer-refresh' })
    expect(sw.fetched).toHaveLength(0)
  })
})
