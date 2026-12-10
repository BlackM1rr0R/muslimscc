// Quran — oxuma yeri (components/quran/readingPlace.js, QuranPage.jsx). Şikayət 2026-12-10:
// «50-ci ayədə qalmışdım, sabah davam edəndə 7 deyir». Bu testlər köhnə davranışda düşürdü.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createPlaceSaver, placeUrl } from '../../src/components/quran/readingPlace.js'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')

/** Brauzerin ünvanı + əlfəcin + saat — oxuyucunun yazı yolunun modeli */
function world(start = '/quran/2-al-baqara?a=7') {
  const u = new URL(start, 'https://muslims.cc')
  const loc = { pathname: u.pathname, search: u.search, hash: u.hash }
  const bm = { ayah: 7 }
  let t = 0
  const timers = []
  const saver = createPlaceSaver({
    save: (s, n) => { bm.surah = s; bm.ayah = n },
    readerSurah: () => { const m = loc.pathname.match(/^\/(?:[a-z]{2}\/)?quran\/(\d+)-/); return m ? Number(m[1]) : null },
    syncUrl: (s, n) => { const nu = new URL(placeUrl(loc, n), 'https://muslims.cc'); loc.search = nu.search },
    now: () => t,
    setTimer: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length },
    clearTimer: (id) => { if (timers[id - 1]) timers[id - 1].fn = null },
  })
  const advance = (ms) => {
    t += ms
    for (const x of timers) if (x.fn && x.at <= t) { const f = x.fn; x.fn = null; f() }
  }
  return { loc, bm, saver, advance }
}

/** Yenidən açılış (reload, bərpa olunan tab, Geri/İrəli): ünvandakı ?a=N əlfəcinə yazılır */
const reopen = (w) => {
  const a = Number(new URLSearchParams(w.loc.search).get('a'))
  if (a >= 1) w.bm.ayah = a
  return a
}

describe('placeUrl', () => {
  it('?a=N qoyur/dəyişir, 1-ci ayədə silir, digər parametrləri və hash-i saxlayır', () => {
    expect(placeUrl({ pathname: '/quran/2-al-baqara', search: '?a=7' }, 50)).toBe('/quran/2-al-baqara?a=50')
    expect(placeUrl({ pathname: '/quran/2-al-baqara', search: '' }, 50)).toBe('/quran/2-al-baqara?a=50')
    expect(placeUrl({ pathname: '/quran/2-al-baqara', search: '?a=7' }, 1)).toBe('/quran/2-al-baqara')
    expect(placeUrl({ pathname: '/en/quran/2-al-baqara', search: '?x=1&a=7', hash: '#h' }, 60)).toBe('/en/quran/2-al-baqara?x=1&a=60#h')
  })
})

describe('oxuma yeri — dünən 50-yə qədər oxunub, sabah yenidən açılır', () => {
  it('oxuduqca ünvan da yeni yerə keçir: yenidən açılış 50-ni açır, əlfəcin 50 qalır (köhnə ?a=7 deyil)', () => {
    const w = world('/quran/2-al-baqara?a=7')            // dünən «Davam et» ?a=7 açdı
    for (let n = 8; n <= 50; n++) { w.saver.queue(2, n); w.advance(400) }
    w.advance(2000)
    expect(w.bm).toMatchObject({ surah: 2, ayah: 50 })
    expect(w.loc.search).toBe('?a=50')                    // köhnə kodda ?a=7 qalırdı
    expect(reopen(w)).toBe(50)
    expect(w.bm.ayah).toBe(50)
  })

  it('yazı saniyədə ən çox bir dəfədir, sonuncu dəyər itmir', () => {
    const w = world('/quran/2-al-baqara')
    let saves = 0
    const s2 = createPlaceSaver({ save: () => { saves++ }, readerSurah: () => 2, now: () => 0, setTimer: () => 1, clearTimer: () => {} })
    s2.queue(2, 10); s2.queue(2, 11); s2.queue(2, 12)
    expect(saves).toBe(1)
    expect(s2.pending).toEqual({ s: 2, n: 12 })
    s2.flush()
    expect(saves).toBe(2)
    expect(w.saver.flush()).toBe(false)                   // boş növbə — heç nə yazılmır
  })

  it('başqa səhifəyə keçiddə (oxuyucu hələ ekrandaykən scrollTo(0,0)) surənin başı yazılmır', () => {
    const w = world('/quran/2-al-baqara')
    w.saver.queue(2, 50); w.advance(1500)
    expect(w.bm.ayah).toBe(50)
    w.saver.queue(2, 51)                                 // keçiddən əvvəl növbəyə düşən həqiqi yer
    w.loc.pathname = '/hadith'; w.loc.search = ''        // marşrutlayıcı ünvanı dəyişdi
    expect(w.saver.queue(2, 3)).toBe(false)              // App-in scrollTo(0,0)-ı → 3-cü ayə görünür
    w.saver.flush()                                      // oxuyucunun təmizliyi
    expect(w.bm.ayah).toBe(51)
    expect(w.loc.search).toBe('')                        // yeni səhifənin ünvanına toxunulmur
  })

  it('üst qatın bağlanması (popstate, ünvan eyni qalır) yer yazmanı söndürmür', () => {
    const w = world('/quran/2-al-baqara?a=7')
    w.saver.queue(2, 7); w.advance(1500)
    // menyu açılıb bağlandı — ünvan dəyişmir; sonra 50-yə qədər oxunur
    for (let n = 8; n <= 50; n++) { w.saver.queue(2, n); w.advance(300) }
    w.advance(1500)
    expect(w.bm.ayah).toBe(50)
  })

  it('cancel: açıq seçim (Ayəyə keç) növbədəki köhnə yerin altında qalmır', () => {
    const w = world('/quran/2-al-baqara')
    w.saver.queue(2, 40); w.saver.queue(2, 41)           // 41 növbədə
    w.saver.cancel()
    w.bm.ayah = 90                                       // goToAyah(90) birbaşa yazır
    w.advance(2000)
    expect(w.bm.ayah).toBe(90)
  })
})

describe('QuranPage — yer yazan yol', () => {
  const src = read('src/pages/QuranPage.jsx')
  it('popstate yer yazmanı həmişəlik söndürmür (köhnə «leaving» bayrağı yoxdur)', () => {
    expect(src).not.toMatch(/leaving = true/)
    expect(src).toContain('createPlaceSaver({')
  })
  it('sürüşmə özü yazmanı silahlandırmır — yalnız real giriş (təkər, toxunuş, düymə, zolaq)', () => {
    const onScroll = src.slice(src.indexOf('const onScroll = () => {'), src.indexOf('const onInput = () => {'))
    expect(onScroll).not.toContain('armedRef.current = true')
    expect(onScroll).toContain('if (!armedRef.current ||')
  })
  it('açıq keçidlər (Ayəyə keç, ayə nömrəsi) növbədəki köhnə yeri ləğv edir; surə dəyişəndə növbə əvvəl yazılır', () => {
    expect(src.match(/placeSaverRef\.current\.cancel\(\)/g)).toHaveLength(2)
    expect(src).toMatch(/const openSurah = \(num, ayah\) => \{\n\s+if \(!num\) return\n[^\n]*\n\s+flushSave\(\)/)
  })
})
