// Avtomatik sinxronizasiya: göndərmənin CAVABI İTİR (vərəq bağlanır / yenilənir — visibilitychange
// 'hidden' → push; PUT serverə çatır, amma sənəd artıq yoxdur, cavab yazılmır). Növbəti açılışda bu
// cihaz köhnə versiya ilə göndərir → 409. Əvvəl: öz blokuna qarşı "birləşmə" + ARTIQ PUT (versiya
// sıçrayır, o biri cihazın birləşməsindən əvvəl v3 yalnız bu cihazın məlumatı ilə yaranırdı —
// e2e sync.spec.js:125 axını: puts [2,2], A-da 'AQ==' v3-də), birləşdiricisiz açar sonradan
// dəyişibsə — öz məlumatı ilə saxta ZİDDİYYƏT. İndi: göndərilən blokun heşi (sync.pend) yadda
// saxlanılır; 409-da serverdəki blok elə odursa — öz göndərməmizdir, baza = o blok.
import { describe, it, expect, beforeEach, vi } from 'vitest'

const devices = { A: new Map(), B: new Map() }
let mem = devices.A
globalThis.localStorage = {
  get length() { return mem.size }, key: (i) => [...mem.keys()][i] ?? null,
  getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), clear: () => mem.clear(),
}
globalThis.window = new EventTarget()
const events = []
globalThis.window.addEventListener('qm-autosync', (e) => events.push(e.detail))

const server = { blobs: new Map(), puts: [], loseNext: false }
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
globalThis.fetch = vi.fn(async (path, init = {}) => {
  const method = init.method || 'GET'
  const body = init.body ? JSON.parse(init.body) : null
  const m = /^\/api\/sync\/([0-9a-f]{64})$/.exec(path)
  if (!m) return json(404, { error: 'not_found' })
  const row = server.blobs.get(m[1])
  if (method === 'GET') return row ? json(200, { blob: row.blob, version: row.version, updatedAt: row.updatedAt }) : json(404, { error: 'not_found' })
  if (method === 'PUT') {
    const cur = row ? row.version : 0
    server.puts.push(body.version)
    if ((body.version || 0) !== cur) return json(409, { version: cur })
    server.blobs.set(m[1], { blob: body.blob, version: cur + 1, updatedAt: Date.now() })
    if (server.loseNext) { server.loseNext = false; throw new TypeError('Failed to fetch') }   // server yazdı, cavab itdi
    return json(200, { version: cur + 1, updatedAt: Date.now() })
  }
  return json(405, {})
})

const { autoSyncOnce, _resetAutoSync } = await import('../../src/utils/autoSync.js')
const sync = await import('../../src/utils/userSync.js')
const { _setBaseBackend, memoryBaseBackend } = await import('../../src/utils/syncBase.js')
const { LIFE_KEY, sanitizeLife } = await import('../../src/utils/quranLife.js')

const bases = { A: memoryBaseBackend(), B: memoryBaseBackend() }
function use(name) { mem = devices[name]; _setBaseBackend(bases[name]); _resetAutoSync() }   // = səhifənin yenidən açılması
const tick = (o = {}) => autoSyncOnce({ force: true, ...o })
const serverVersion = () => [...server.blobs.values()][0].version
const lifeE = () => JSON.parse(localStorage.getItem(LIFE_KEY)).e

// e2e ilə eyni məlumat: A — ayə 1:1 (bayt 0), B — ayə 2:2 (bayt 1)
const lifeA = { v: 1, e: 'AQ==', c: 'AQ==', r: '2026-11-10', k: 0, d: { 1: ['2026-11-10', '2026-11-10'] } }
const lifeB = { v: 1, e: 'AAE=', c: 'AAE=', r: '2026-11-09', k: 0, d: { 2: ['2026-11-09', '2026-11-09'] } }

describe('autoSync — itən cavab (öz göndərməmiz) ziddiyyət və artıq versiya yaratmır', () => {
  beforeEach(() => { events.length = 0 })

  it('e2e axını: B-nin bağlanışdakı göndərməsinin cavabı itir → B yenidən PUT etmir; A birləşdirir → v3 = birlik', async () => {
    use('A')
    localStorage.setItem('dua_favs', '[1]')
    const { code } = await sync.enable()                         // v1
    use('B')
    await sync.link(await sync.fetchRemote(code))
    expect(sanitizeLife(lifeB)).toBeTruthy()

    localStorage.setItem(LIFE_KEY, JSON.stringify(lifeB)); localStorage.setItem('dua_favs', '[1,2]')
    use('A'); localStorage.setItem(LIFE_KEY, JSON.stringify(lifeA)); localStorage.setItem('dua_favs', '[1,3]')

    // B yenilənir: gizlənəndə göndərir — server v2 yazır, cavab itir
    use('B'); server.loseNext = true
    expect(await tick({ pushOnly: true })).toBe('error')
    expect(serverVersion()).toBe(2)
    expect(sync.readSync().version).toBe(1)                     // cavab yazılmayıb

    // B-nin yeni səhifəsi: 409 → serverdəki öz blokudur → yalnız versiyanı qəbul edir, PUT yoxdur
    use('B')
    const putsBefore = server.puts.length
    expect(await tick()).toBe('pushed')
    expect(server.puts.length - putsBefore).toBe(1)               // yalnız 409 alan ilk cəhd
    expect(serverVersion()).toBe(2)
    expect(sync.readSync().version).toBe(2)
    expect(sync.readSync().hash).toBe(sync.dataHash())
    expect(sync.readSync().pend).toBeUndefined()
    expect(events.some((e) => e.type === 'merged' || e.type === 'conflict')).toBe(false)

    // A: 409 → birləşmə → v2 ilə → v3
    use('A')
    expect(await tick()).toBe('merged')
    expect(server.puts.slice(-2)).toEqual([1, 2])
    expect(serverVersion()).toBe(3)
    expect(lifeE()).toBe('AQE=')
    expect(JSON.parse(localStorage.getItem('dua_favs')).sort()).toEqual([1, 2, 3])

    use('B')
    expect(await tick()).toBe('pulled')
    expect(lifeE()).toBe('AQE=')
  })

  it('cavab itəndən sonra bu cihaz birləşdiricisiz açarı yenə dəyişib → ziddiyyət yox, göndərilir', async () => {
    use('B')
    localStorage.setItem('mergerless_test_v1', 'B1')
    server.loseNext = true
    expect(await tick({ pushOnly: true })).toBe('error')
    const v = serverVersion()
    use('B')
    localStorage.setItem('mergerless_test_v1', 'B2')                 // öz dəyişikliyi davam edir
    expect(await tick()).toBe('merged')                          // baza = öz blokumuz → yalnız bizim dəyişiklik
    expect(events.at(-1)).toEqual({ type: 'merged', changed: 0 })  // bu cihaza heç nə yazılmayıb (bildiriş yox)
    expect(events.some((e) => e.type === 'conflict')).toBe(false)
    expect(serverVersion()).toBe(v + 1)
    expect(sync.readSync().version).toBe(v + 1)
    expect(sync.readSync().hash).toBe(sync.dataHash())
    use('A')
    expect(await tick()).toBe('pulled')
    expect(localStorage.getItem('mergerless_test_v1')).toBe('B2')
  })

  it('409 cavabı ALINIBSA pend silinir (server qəbul etməyib — öz bloku sayılmır)', async () => {
    use('B')
    localStorage.setItem('mergerless_test_v1', 'B3'); expect(await tick()).toBe('pushed')
    use('A')
    localStorage.setItem('mergerless_test_v1', 'A3')
    expect(await tick()).toBe('conflict')                         // həqiqi ziddiyyət — dəyişməyib
    expect(sync.readSync().pend).toBeUndefined()
  })
})
