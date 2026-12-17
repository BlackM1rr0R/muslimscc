// "Davam et" zolağı: hansı yer təklif olunur (utils/resumeStrip) + "Əzan vaxtı xatırlat" ortaq yaddaşı
// (utils/pushAsk) + vərəq başlığında geri sayım (utils/titleCountdown) + "Surənin sonu" siqnalı (quranAudioStore)
import { describe, it, expect } from 'vitest'
import { pickResume, isMidway, resumeSig, readDismissed, addDismissed, RESUME_DISMISSED_KEY } from '../../src/utils/resumeStrip.js'
import { buildContinueItems } from '../../src/utils/continueItems.js'
import { hmLeft, countdownLabel } from '../../src/utils/titleCountdown.js'
import { setInlineAsk, inlineAskActive } from '../../src/utils/pushAsk.js'
import { markSurahFinished, clearFinished, getFinished, publishPlayer, finishVisible } from '../../src/utils/quranAudioStore.js'

function mem(init = {}) {
  const m = new Map(Object.entries(init))
  return {
    get length() { return m.size }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m,
  }
}
const NOW = 1_800_000_000_000
const route = (key, known = true) => ({ key, known })

describe('isMidway — yalnız yarımçıq yerlər', () => {
  it('surə: ayə ilə və son ayə deyilsə', () => {
    expect(isMidway({ key: 'quran', vars: { surah: 2, ayah: 50 } })).toBe(true)
    expect(isMidway({ key: 'quran', vars: { surah: 2, ayah: null } })).toBe(false)
    expect(isMidway({ key: 'quran', vars: { surah: 1, ayah: 7 } })).toBe(false)   // Fatihə bitib
    expect(isMidway({ key: 'quran', vars: { surah: 2, ayah: 286 } })).toBe(false)
  })
  it('mushaf 1-ci səhifədən sonra; hifz və zikr sayğacı təklif olunmur', () => {
    expect(isMidway({ key: 'mushaf', vars: { page: 12 } })).toBe(true)
    expect(isMidway({ key: 'mushaf', vars: { page: 1 } })).toBe(false)
    expect(isMidway({ key: 'hifz', vars: {} })).toBe(false)
    expect(isMidway({ key: 'dhikr', vars: { count: 33 } })).toBe(false)
    expect(isMidway({ key: 'lesson', vars: { slug: 'wudu' } })).toBe(true)
  })
})

describe('pickResume', () => {
  const s = mem({
    quran_bookmark: JSON.stringify({ surah: 2, ayah: 50, name: 'Al-Baqarah', time: NOW - 3600e3 }),
    learn_progress_v1: JSON.stringify({ last: 'wudu', read: ['wudu'] }),
  })
  const items = buildContinueItems(s)

  it('ən təzə yarımçıq yer; ana səhifədə və 404-də heç nə', () => {
    expect(pickResume(items, { route: route('hadith'), now: NOW })?.key).toBe('quran')
    expect(pickResume(items, { route: route('home'), now: NOW })).toBe(null)
    expect(pickResume(items, { route: route('home', false), now: NOW })).toBe(null)
  })
  it('elə həmin bölmədədirsə — növbəti yer', () => {
    expect(pickResume(items, { route: route('quran'), now: NOW })?.key).toBe('lesson')
    expect(pickResume(items, { route: route('learn'), now: NOW })?.key).toBe('quran')
  })
  it('bağlanan yer bir daha təklif olunmur; 60 gündən köhnə tarixli yer — yox', () => {
    const q = items.find((x) => x.key === 'quran')
    expect(pickResume(items, { route: route('prayer'), dismissed: [resumeSig(q)], now: NOW })?.key).toBe('lesson')
    expect(pickResume(items, { route: route('prayer'), now: NOW + 61 * 86400e3 })?.key).toBe('lesson')
    expect(pickResume([], { route: route('prayer'), now: NOW })).toBe(null)
  })
  it('bağlananların siyahısı: təkrarsız, ≤ 20, pozuq yaddaş — boş', () => {
    const st = mem()
    for (let i = 0; i < 25; i++) addDismissed(`k${i}`, st)
    addDismissed('k24', st)
    const list = readDismissed(st)
    expect(list.length).toBe(20)
    expect(list.at(-1)).toBe('k24')
    expect(new Set(list).size).toBe(20)
    expect(readDismissed(mem({ [RESUME_DISMISSED_KEY]: '{bad' }))).toEqual([])
  })
})

describe('vərəq başlığında geri sayım', () => {
  it('dəqiqə yuxarı yuvarlaqlaşır', () => {
    expect(hmLeft(59_000)).toBe('0:01')
    expect(hmLeft(85 * 60_000)).toBe('1:25')
    expect(hmLeft(85 * 60_000 - 1)).toBe('1:25')
    expect(hmLeft(-5)).toBe('0:00')
  })
  it('bütöv ifadə hər dildə; ad yoxdursa boş', () => {
    expect(countdownLabel('Asr', 85 * 60_000, 'en')).toBe('Asr: 1:25 left')
    expect(countdownLabel('Əsr', 85 * 60_000, 'az')).toBe('Əsr: 1:25 qaldı')
    expect(countdownLabel('Аср', 60_000, 'ru')).toBe('Аср: осталось 0:01')
    expect(countdownLabel('Asr', 60_000, 'id')).toBe('Asr: 0:01 left')
    expect(countdownLabel('', 60_000, 'en')).toBe('')
    expect(countdownLabel('Asr', NaN, 'en')).toBe('')
  })
})

describe('səhifədəki bildiriş təklifi (pushAsk)', () => {
  it('sayğac: açıq olduqca üzən kart çıxmır', () => {
    expect(inlineAskActive()).toBe(false)
    setInlineAsk(true); setInlineAsk(true)
    expect(inlineAskActive()).toBe(true)
    setInlineAsk(false)
    expect(inlineAskActive()).toBe(true)
    setInlineAsk(false); setInlineAsk(false)
    expect(inlineAskActive()).toBe(false)
  })
})

describe('"Surənin sonu" siqnalı', () => {
  it('qeyd olunur, yeni dinləmədə təmizlənir; pozuq surə rədd edilir', () => {
    clearFinished()
    markSurahFinished(0)
    expect(getFinished()).toBe(null)
    markSurahFinished(36)
    expect(getFinished()?.surah).toBe(36)
    publishPlayer({ surah: 36, current: null, status: 'idle' })
    expect(getFinished()?.surah).toBe(36)
    publishPlayer({ surah: 37, current: 1, status: 'loading' })
    expect(getFinished()).toBe(null)
    publishPlayer(null)
  })
  it('üzən kart: həmin surənin oxuyucusunda və sessiya varkən gizli', () => {
    const f = { surah: 36, at: 1 }
    expect(finishVisible({ finished: f, player: null, binding: null, onQuran: false })).toBe(true)
    expect(finishVisible({ finished: f, player: null, binding: { surah: 36 }, onQuran: true })).toBe(false)
    expect(finishVisible({ finished: f, player: null, binding: { surah: null }, onQuran: true })).toBe(true)
    expect(finishVisible({ finished: f, player: { surah: 1, current: 2, status: 'playing' }, binding: null, onQuran: false })).toBe(false)
    expect(finishVisible({ finished: f, player: null, binding: null, onQuran: false, bare: true })).toBe(false)
    expect(finishVisible({ finished: null, player: null, binding: null, onQuran: false })).toBe(false)
  })
})
