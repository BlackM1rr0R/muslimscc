// Klient: axtarışda tapılmayan sorğunun anonim mayakı (src/api/searchMiss.js) + hərf səhvi süzgəci (utils/didYouMean → isNearMiss)
import { describe, it, expect, afterEach, vi } from 'vitest'
import { createRequire } from 'node:module'
import { buildTerms, isNearMiss } from '../../src/utils/didYouMean.js'
import { INDEXABLE, LANGS } from '../../src/seo/routes.js'
import { navLabel } from '../../src/data/navigation.js'

const server = createRequire(import.meta.url)('../../server/searchMisses.js')

function env({ hostname = 'muslims.cc', pathname = '/quran', nav = {}, framed = false } = {}) {
  const sent = []
  const win = { location: { hostname, host: hostname, pathname } }
  win.self = win
  win.top = framed ? {} : win
  vi.stubGlobal('window', win)
  vi.stubGlobal('navigator', { sendBeacon: (url, body) => { sent.push([url, JSON.parse(body)]); return true }, ...nav })
  return sent
}
const load = async () => { vi.resetModules(); return import('../../src/api/searchMiss.js') }
afterEach(() => vi.unstubAllGlobals())

describe('reportSearchMiss', () => {
  it('yalnız normallaşdırılmış sorğu və dil gedir; eyni sorğu təkrarlanmır', async () => {
    const sent = env()
    const { reportSearchMiss } = await load()
    expect(reportSearchMiss('  İstixarə Namazı? ', 'az')).toBe(true)
    expect(reportSearchMiss('istixarə namazı', 'az')).toBe(false)
    expect(sent).toHaveLength(1)
    expect(sent[0][0]).toBe('/api/q')
    expect(Object.keys(sent[0][1]).sort()).toEqual(['l', 'q'])
    expect(sent[0][1].q).toMatch(/^istixar. namazi$/)
  })

  it('statistika ilə eyni imtina qaydaları: DNT, GPC, avtomat brauzer, iframe, localhost, admin paneli', async () => {
    for (const o of [{ nav: { doNotTrack: '1' } }, { nav: { globalPrivacyControl: true } }, { nav: { webdriver: true } }, { framed: true },
      { hostname: 'localhost' }, { pathname: '/account/panel' }, { pathname: '/en/account/panel' }]) {
      const sent = env(o)
      const { reportSearchMiss } = await load()
      expect(reportSearchMiss('istixarə', 'az'), JSON.stringify(o)).toBe(false)
      expect(sent).toEqual([])
    }
  })

  it('şəxsi ola bilən mətn brauzerdən çıxmır; bir açılışda ən çox 10 sorğu', async () => {
    const sent = env()
    const { reportSearchMiss } = await load()
    for (const q of ['ali@example.com', '+994 50 123 45 67', 'sayt.az', 'AZE12345', 'ab', 'x'.repeat(60), 'bir iki uc dord bes alti yeddi']) expect(reportSearchMiss(q, 'az')).toBe(false)
    expect(sent).toEqual([])
    for (let i = 0; i < 15; i++) reportSearchMiss('soz' + 'abcdefghijklmno'[i], 'az')
    expect(sent).toHaveLength(10)
  })

  it('şəxsi məlumat qaydası serverlə eynidir; göndərilən hər sorğunu server qəbul edir', async () => {
    env()
    const { isPersonal, missQuery } = await load()
    const samples = ['ali@example.com', 'ali gmail', 'www x', 'http', 'sayt.az', 's.a.v', 'buxari 1234', '12345', 'AZE12345', '5fgh12k', 'covid19', 'surə 2:255', '٠٥٠١٢', 'صلاة الضحى', '礼拜', 'təhəccüd', '']
    for (const s of samples) {
      expect(isPersonal(s), s).toBe(server.isPersonal(s))
      const q = missQuery(s)
      if (q) expect(server.cleanQuery(q), s).toBe(q)
    }
  })
})

describe('isNearMiss — hərf səhvi "tapılmayan" sayılmır', () => {
  const pages = buildTerms(INDEXABLE.map((p) => ({ key: p.key, texts: [...LANGS.map((l) => navLabel(p.key, l)), p.path] })))
  it('səhv yazılmış bölmə adı', () => {
    for (const q of ['zakaat', 'namz', 'qurann', 'ramadann']) expect(isNearMiss(q, pages), q).toBe(true)
  })
  it('həqiqi tapılmayan söz', () => {
    for (const q of ['istixare', 'bitcoin', 'zakat bitcoin', 'xyzxyz', '']) expect(isNearMiss(q, pages), q).toBe(false)
  })
})
