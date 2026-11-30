// Oflayn paketlər (components/OfflinePack.jsx) + service worker-in paket səsləri (public/sw.js)
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import vm from 'node:vm'
import { packUrls, prayerPackUrls, assetUrls, TL_LETTERS, MEANING_EDITIONS, PACK_CACHE, PAGE_CACHE } from '../../src/utils/offlinePacks.js'
import { ZIKR } from '../../src/data/prayerGuide.js'
import { OFFLINE_AUDIO_CACHE } from '../../src/utils/quranAudio.js'

const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const pub = (p) => new URL(`../../public${p}`, import.meta.url)

describe('Quran paketi (dəyişməyib)', () => {
  it('114 surə + Hisn', () => {
    const u = packUrls('az', n => `https://api.alquran.cloud/v1/surah/${n}/editions/x`)
    expect(u).toHaveLength(115)
    expect(u[114]).toBe('/data/hisn/az.json')
  })
})

describe('namaz təlimatı paketi', () => {
  const jobs = prayerPackUrls(ZIKR, 'az', '/prayerguide')
  const urls = jobs.map(j => j.url)

  it('səhifə, zikr səsləri, hərflər, Fatihə + İxlas mənası və qiraəti; təkrar yoxdur', () => {
    expect(urls[0]).toBe('/prayerguide')
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toContain('/audio/prayer/takbir.wav')
    expect(urls).toContain('/audio/prayer/amin.wav')
    expect(urls).toContain('https://api.alquran.cloud/v1/surah/1/az.mammadaliyev')
    expect(urls).toContain('https://api.alquran.cloud/v1/surah/112/az.mammadaliyev')
    const recit = jobs.filter(j => j.cache === OFFLINE_AUDIO_CACHE).map(j => j.url)
    // Fatihə 1–7 + İxlas 1–4 (prayerGuide.js → ZIKR.*.quran)
    expect(recit).toHaveLength(11)
    expect(recit).toContain('https://verses.quran.com/Alafasy/mp3/001001.mp3')
    expect(recit).toContain('https://verses.quran.com/Alafasy/mp3/112004.mp3')
    expect(urls.filter(u => u.startsWith('/audio/arabic/'))).toHaveLength(TL_LETTERS.length)
    // öz fayllarımız paket keşinə
    for (const j of jobs) if (j.url.startsWith('/')) expect(j.cache).toBe(PACK_CACHE)
  })

  it('məna nəşri olmayan dildə (ar) məna sorğusu yoxdur, səs qalır', () => {
    const ar = prayerPackUrls(ZIKR, 'ar', '/ar/prayerguide').map(j => j.url)
    expect(ar[0]).toBe('/ar/prayerguide')
    expect(ar.some(u => u.includes('alquran.cloud'))).toBe(false)
    expect(ar).toContain('/audio/prayer/takbir.wav')
  })

  it('bütün öz səs faylları public/-da var', () => {
    for (const u of urls.filter(x => x.startsWith('/audio/'))) expect(existsSync(pub(u)), u).toBe(true)
  })

  it('hərf siyahısı TranslitKey.jsx-in səsli hərfləri ilə eynidir', () => {
    const used = [...src('src/components/prayer/TranslitKey.jsx').matchAll(/audio: '([a-z0-9]+)'/g)].map(m => m[1])
    expect(used.length).toBeGreaterThan(0)
    expect([...new Set(used)].sort()).toEqual([...TL_LETTERS].sort())
  })

  it('PrayerGuidePage.jsx-in bütün lazy hissələri paketdə yüklənir', () => {
    const page = [...src('src/pages/PrayerGuidePage.jsx').matchAll(/lazy\(\(\) => import\('\.\.\/([^']+)'\)\)/g)].map(m => m[1])
    const pack = src('src/utils/offlinePacks.js')
    expect(page.length).toBeGreaterThan(0)
    for (const m of page) expect(pack, m).toContain(`import('../${m}')`)
  })

  it('məna nəşrləri PrayerGuidePage.jsx → EDITIONS ilə eynidir (keşdəki URL üst-üstə düşsün)', () => {
    const m = /const EDITIONS = (\{[^}]+\})/.exec(src('src/pages/PrayerGuidePage.jsx'))
    expect(m, 'EDITIONS tapılmadı').toBeTruthy()
    expect(new Function(`return ${m[1]}`)()).toEqual(MEANING_EDITIONS)
  })
})

describe('assetUrls', () => {
  it('yalnız öz origin-in /assets/ faylları, təkrarsız', () => {
    const els = [
      { getAttribute: (k) => (k === 'src' ? '/assets/index-a.js' : null) },
      { getAttribute: (k) => (k === 'href' ? 'https://muslims.cc/assets/PrayerGuidePage-b.css' : null) },
      { getAttribute: (k) => (k === 'href' ? 'https://fonts.example.com/assets/x.css' : null) },
      { getAttribute: (k) => (k === 'href' ? '/site.webmanifest' : null) },
    ]
    const doc = { querySelectorAll: () => els }
    const entries = [{ name: 'https://muslims.cc/assets/inter-latin.woff2' }, { name: 'https://muslims.cc/assets/index-a.js' }, { name: 'https://api.aladhan.com/v1/x' }]
    expect(assetUrls(doc, entries, 'https://muslims.cc').sort()).toEqual(['/assets/PrayerGuidePage-b.css', '/assets/index-a.js', '/assets/inter-latin.woff2'])
  })
})

// ── public/sw.js: paket keşi saxlanır, paket səsləri keşdən (Range → 206) ──
function loadSw(store) {
  const listeners = {}
  const fetched = []
  const cacheApi = (name) => ({
    match: async (u) => { const b = store[name]?.[typeof u === 'string' ? u : u.url]; return b ? new Response(b, { headers: { 'Content-Type': 'audio/wav' } }) : undefined },
    put: async () => {}, keys: async () => [], addAll: async () => {},
  })
  const self = {
    location: { origin: 'https://muslims.cc' },
    addEventListener: (t, fn) => { listeners[t] = fn },
    registration: {}, clients: { claim() {} }, skipWaiting() {},
  }
  const ctx = {
    self, URL, Response, Request, Headers, console, setInterval: () => 0, clearInterval() {},
    caches: { open: async (n) => cacheApi(n), match: async () => undefined, keys: async () => [], delete: async () => true },
    fetch: async (r) => { fetched.push(typeof r === 'string' ? r : r.url); return new Response('net', { status: 200 }) },
  }
  vm.createContext(ctx)
  vm.runInContext(src('public/sw.js'), ctx)
  const respond = async (url, headers = {}) => {
    let p = null
    const request = new Request(url, { headers })
    listeners.fetch({ request, respondWith: (x) => { p = x }, waitUntil() {} })
    return p ? await p : null
  }
  return { respond, fetched, ctx }
}

describe('service worker', () => {
  it('paket keşinin adı OfflinePack ilə eynidir və activate onu silmir', () => {
    const sw = src('public/sw.js')
    expect(sw).toContain(`const PACK_CACHE = '${PACK_CACHE}'`)
    expect(/const KEEP_CACHES = \[[^\]]*PACK_CACHE/.test(sw)).toBe(true)
    expect(sw).toContain(`const CACHE_NAME = '${PAGE_CACHE}'`)
  })

  it('/audio/prayer/ keşdədirsə — tam cavab və Range üçün 206', async () => {
    const bytes = new Uint8Array(100).map((_, i) => i)
    const { respond, fetched } = loadSw({ [PACK_CACHE]: { 'https://muslims.cc/audio/prayer/takbir.wav': bytes } })
    const full = await respond('https://muslims.cc/audio/prayer/takbir.wav')
    expect(full.status).toBe(200)
    expect((await full.arrayBuffer()).byteLength).toBe(100)
    const part = await respond('https://muslims.cc/audio/prayer/takbir.wav', { range: 'bytes=10-19' })
    expect(part.status).toBe(206)
    expect(part.headers.get('Content-Range')).toBe('bytes 10-19/100')
    expect(part.headers.get('Content-Type')).toBe('audio/wav')
    expect([...new Uint8Array(await part.arrayBuffer())]).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19])
    expect(fetched).toHaveLength(0)
  })

  it('paket yoxdursa — adi şəbəkə; əzan səsinə (/audio/azan.mp3) SW toxunmur', async () => {
    const { respond, fetched } = loadSw({})
    const r = await respond('https://muslims.cc/audio/arabic/sad.wav', { range: 'bytes=0-' })
    expect(await r.text()).toBe('net')
    expect(fetched).toEqual(['https://muslims.cc/audio/arabic/sad.wav'])
    expect(await respond('https://muslims.cc/audio/azan.mp3')).toBe(null)
  })
})
