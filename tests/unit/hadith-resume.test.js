// Hədis — «harada qaldım» və təsadüfi hədis (2026-12-10).
// 1) Kitabxanada kartlarda tam mətn var, çoxu sürüşdürərək oxuyur; «son oxunan» yalnız pəncərə
//    açılanda yazılırdı (7-ni açıb 50-yə qədər oxuyan sabah 7 görürdü).
// 2) Təsadüfi hədis /hadith/<id>-ə keçib aşağıdakı fokus kartına sürüşürdü — indi yerində.
import { describe, it, expect, beforeEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { recordHadithRead, readHadithLast, _resetHadithLast } from '../../src/utils/hadithLastRead.js'
import { buildContinueItems } from '../../src/utils/continueItems.js'

const ROOT = path.resolve(import.meta.dirname, '..', '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } }

describe('kitabxana: sürüşdürərək oxunan yer «Davam et»-ə düşür', () => {
  beforeEach(() => _resetHadithLast())

  it('7 açılıb, sonra sürüşmə ilə 50 → son oxunan 50, «Davam et» #book/sec/50', () => {
    const st = mem()
    recordHadithRead({ src: 'lib', book: 'abudawud', sec: 1, n: 7, lang: 'az' }, { storage: st, immediate: true, now: 1 })
    // sürüşmə yazısı (HadithLibraryPage → flush) — eyni API
    recordHadithRead({ src: 'lib', book: 'abudawud', sec: 1, n: '50', lang: 'az' }, { storage: st, immediate: true, now: 2 })
    expect(readHadithLast(st)).toMatchObject({ src: 'lib', book: 'abudawud', sec: 1, n: 50 })
    const it = buildContinueItems(st).find((x) => x.key === 'hadith')
    expect(it.hash).toBe('#abudawud/1/50')
  })

  it('HadithLibraryPage bölmədə ekranın yuxarısındakı kartı yazır — yalnız real girişdən sonra, pəncərə açıq deyilkən', () => {
    const src = read('src/pages/HadithLibraryPage.jsx')
    const eff = src.slice(src.indexOf('// ── Oxuma yeri: bölmədə sürüşdükcə'), src.indexOf('const translationSelect'))
    expect(eff).toContain("new IntersectionObserver(")
    expect(eff).toContain("recordHadithRead({ src: 'lib', ...v, lang: langRef.current })")
    expect(eff).toContain('writeJSON(LAST_KEY, v)')
    // proqram sürüşməsi (pəncərənin bağlanması → kart «nearest»), başqa səhifəyə keçid sayılmır
    expect(eff).toContain('!scrollArmedRef.current')
    expect(eff).toContain('window.location.pathname !== path')
    expect(eff).toContain('routeNRef.current != null')
    expect(eff).toMatch(/window\.addEventListener\('wheel', onInput/)
    expect(eff).not.toMatch(/addEventListener\('scroll', onInput/)
    expect(src).toMatch(/<ol className="hl-grid" ref=\{gridRef\}>/)
    expect(src).toContain('data-n={h.n}')
    // Regressiya (e2e 2026-12-10): `list` hər render-də yeni massivdir (useStarred) — effekt ondan asılı
    // olsa sürüşərkən yüzlərlə dəfə yenidən qurulur, təmizlikdəki setLast yeni render doğurur, yer geri qalırdı
    const deps = eff.match(/\}, \[view, ready, route\.book, route\.sec, ([^\]]*)\]\)/)[1]
    expect(deps.split(/,\s*/)).not.toContain('list')
    expect(eff).toContain('setLast(prev => (JSON.stringify(prev) === JSON.stringify(v) ? prev : v))')
    expect(eff).toContain('compareDocumentPosition')
  })
})

describe('təsadüfi hədis yerində', () => {
  const src = read('src/pages/HadithPage.jsx')
  it('keçid və sürüşmə yoxdur; kart düymənin altında, elan polite canlı sahədə', () => {
    const fn = src.slice(src.indexOf('const showRandom = useCallback('), src.indexOf('const randomSaid'))
    expect(fn).not.toContain('navigateTo(')
    expect(fn).not.toContain('scrollIntoView')
    expect(fn).toContain('setRandomId(id)')
    const block = src.slice(src.indexOf('<div className="hadith-random">'), src.indexOf('<div className="hadith-search">'))
    expect(block).toContain('data-testid="hadith-random-card"')
    expect(block).toContain('aria-live="polite"')
    expect(block).not.toContain('role="alert"')
    // düymə kartdan ƏVVƏL gəlir — yeni kart düymənin yerini dəyişmir
    expect(block.indexOf('data-testid="hadith-random"')).toBeLessThan(block.indexOf('data-testid="hadith-random-card"'))
  })
})
