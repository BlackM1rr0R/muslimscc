// Menyunun şəxsi hissəsi (utils/navPersonal + SideNav): bərkidilənlər, arxiv, son açılanlar,
// süzgəc (diakritiksiz, 5 dil), sinxronizasiya birləşdiriciləri, profil açarları və
// prerender: ilk render yaddaşdakı şəxsi məlumatdan asılı deyil.
import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest'
import React, { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'

const mem = new Map()
const storage = {
  get length() { return mem.size }, key: (i) => [...mem.keys()][i] ?? null,
  getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), clear: () => mem.clear(),
}
globalThis.localStorage = storage
if (typeof globalThis.CustomEvent !== 'function') globalThis.CustomEvent = class extends Event { constructor(t, o) { super(t); this.detail = o?.detail } }

const N = await import('../../src/utils/navPersonal.js')
const { runMerger, hasMerger } = await import('../../src/utils/syncMergers.js')
const { PROFILE_KEYS } = await import('../../src/utils/profileCore.js')
const { isBackupKey } = await import('../../src/utils/userBackup.js')
const { NAV_ITEMS } = await import('../../src/data/navigation.js')

beforeEach(() => mem.clear())

describe('bərkidilənlər', () => {
  it('bərkit, sıra, ↑/↓, götür', () => {
    let p = N.emptyPrefs()
    p = N.setPinned(p, 'quran', true, 100)
    p = N.setPinned(p, 'hadith', true, 200)
    p = N.setPinned(p, 'duas', true, 300)
    expect(N.pinnedList(p)).toEqual(['quran', 'hadith', 'duas'])
    p = N.movePinned(p, 'duas', -1, 400)
    expect(N.pinnedList(p)).toEqual(['quran', 'duas', 'hadith'])
    // kənarda — dəyişmir
    expect(N.pinnedList(N.movePinned(p, 'quran', -1, 500))).toEqual(['quran', 'duas', 'hadith'])
    expect(N.pinnedList(N.movePinned(p, 'hadith', 1, 500))).toEqual(['quran', 'duas', 'hadith'])
    p = N.setPinned(p, 'duas', false, 600)
    expect(N.pinnedList(p)).toEqual(['quran', 'hadith'])
    // silinmə izi qalır (sinxronizasiyada "sonra dəyişən" üçün)
    expect(p.p.duas).toEqual({ on: false, t: 600 })
  })

  it('təkrar bərkitmə dublikat yaratmır; limit MAX_PINS', () => {
    let p = N.setPinned(N.emptyPrefs(), 'quran', true, 1)
    p = N.setPinned(p, 'quran', true, 2)
    expect(N.pinnedList(p)).toEqual(['quran'])
    let q = N.emptyPrefs()
    for (let i = 0; i < N.MAX_PINS; i++) q = N.setPinned(q, `k${i}`, true, i + 1)
    const full = N.setPinned(q, 'extra', true, 999)
    expect(full).toBe(q)
    expect(N.pinnedList(full)).toHaveLength(N.MAX_PINS)
  })

  it('pis məlumat təmizlənir', () => {
    const s = N.sanitizePrefs('{"p":{"quran":{"on":true,"t":5},"<x>":{"on":true,"t":1},"a":{"on":true}},"o":["quran","quran",7],"ot":"x"}')
    expect(s).toEqual({ v: 1, p: { quran: { on: true, t: 5 } }, a: {}, o: ['quran'], ot: 0 })
    expect(N.sanitizePrefs('not json')).toEqual(N.emptyPrefs())
  })
})

describe('arxiv', () => {
  it('arxivə atılan bərkidilmiş bölmə bərkidilənlərdən çıxır; qaytarılır', () => {
    let p = N.setPinned(N.emptyPrefs(), 'quranhistory', true, 10)
    p = N.setArchived(p, 'quranhistory', true, 20)
    expect(N.archivedSet(p).has('quranhistory')).toBe(true)
    expect(N.pinnedList(p)).toEqual([])
    p = N.setArchived(p, 'quranhistory', false, 30)
    expect(N.archivedSet(p).size).toBe(0)
    expect(N.isEmptyPrefs(N.emptyPrefs())).toBe(true)
  })
})

describe('son açılanlar', () => {
  it('təkrar yoxdur, ən təzəsi əvvəl, ən çox MAX_RECENT; cari səhifə çıxılır', () => {
    let r = N.emptyRecent()
    for (const [i, k] of ['quran', 'hadith', 'quran', 'duas'].entries()) r = N.addRecent(r, k, (i + 1) * 10)
    expect(r.l.map(x => x.k)).toEqual(['duas', 'quran', 'hadith'])
    for (let i = 0; i < 20; i++) r = N.addRecent(r, `p${i}`, 100 + i)
    expect(r.l).toHaveLength(N.MAX_RECENT)
    expect(N.recentKeys(r, new Set(['p19']), 3)).toEqual(['p18', 'p17', 'p16'])
  })
})

describe('süzgəc', () => {
  const index = N.buildFilterIndex(NAV_ITEMS)
  it('diakritiksiz: ə/ı/ş/ç/ğ/ö/ü ↔ sadə latın, böyük/kiçik hərf', () => {
    expect(N.foldText('Şəxsi ÇÖĞÜ İman ılıq')).toBe('sexsi cogu iman iliq')
    expect(N.filterKeys(index, 'hedis')).toContain('hadith')
    expect(N.filterKeys(index, 'HƏDİS')).toContain('hadith')
    expect(N.filterKeys(index, 'namaz vaxt')).toContain('prayer')
    expect(N.filterKeys(index, 'qumda yazi')).toContain('sandwriting')
  })
  it('5 dilin adları: en / ru / tr / ar', () => {
    expect(N.filterKeys(index, 'prayer times')).toContain('prayer')
    expect(N.filterKeys(index, 'время')).toContain('prayer')
    expect(N.filterKeys(index, 'kuran')).toContain('quran')
    expect(N.filterKeys(index, 'مواقيت')).toContain('prayer')
    // ərəb: əlif formaları birləşir (الأدعية ↔ الادعيه)
    expect(N.filterKeys(index, 'الادعيه')).toContain('duas')
  })
  it('boş sorğu — heç nə; tapılmayan — boş', () => {
    expect(N.filterKeys(index, '   ')).toEqual([])
    expect(N.filterKeys(index, 'zzzqqq')).toEqual([])
  })
})

describe('sinxronizasiya və profil', () => {
  it('açarlar profilə aiddir, ehtiyat nüsxəyə düşür, birləşdiricisi var', () => {
    for (const k of [N.NAV_PREFS_KEY, N.NAV_RECENT_KEY]) {
      expect(PROFILE_KEYS).toContain(k)
      expect(isBackupKey(k)).toBe(true)
      expect(hasMerger(k)).toBe(true)
    }
  })

  it('bərkidilən / arxiv: birlik, eyni bölmədə sonra dəyişən qalır, sıra — sonra dəyişdirilən', () => {
    let a = N.setPinned(N.emptyPrefs(), 'quran', true, 100)
    a = N.setPinned(a, 'hadith', true, 110)
    a = N.setArchived(a, 'zakat', true, 120)
    let b = N.setPinned(N.emptyPrefs(), 'duas', true, 105)
    b = N.setPinned(b, 'quran', true, 90)
    b = N.setPinned(b, 'quran', false, 130)          // o biri cihaz sonra götürüb
    b = N.setArchived(b, 'qibla', true, 125)
    const out = JSON.parse(runMerger(N.NAV_PREFS_KEY, JSON.stringify(a), JSON.stringify(b)))
    const s = N.sanitizePrefs(out)
    expect(N.pinnedList(s).sort()).toEqual(['duas', 'hadith'])
    expect([...N.archivedSet(s)].sort()).toEqual(['qibla', 'zakat'])
    // simmetrikdir (hansı cihazda birləşsə də nəticə eyni bölmələr)
    const rev = N.sanitizePrefs(JSON.parse(runMerger(N.NAV_PREFS_KEY, JSON.stringify(b), JSON.stringify(a))))
    expect(N.pinnedList(rev).sort()).toEqual(['duas', 'hadith'])
    expect([...N.archivedSet(rev)].sort()).toEqual(['qibla', 'zakat'])
  })

  it('profilin ad sahəsindəki açar da eyni birləşdirici ilə', () => {
    const a = JSON.stringify(N.setPinned(N.emptyPrefs(), 'quran', true, 1))
    const b = JSON.stringify(N.setPinned(N.emptyPrefs(), 'hadith', true, 2))
    const out = runMerger(`mcc_profile:pabc123:${N.NAV_PREFS_KEY}`, a, b)
    expect(N.pinnedList(N.sanitizePrefs(out)).sort()).toEqual(['hadith', 'quran'])
  })

  it('son açılanlar: bölmə üzrə ən təzə vaxt, ən təzələr əvvəl', () => {
    const a = JSON.stringify({ v: 1, l: [{ k: 'quran', t: 50 }, { k: 'hadith', t: 10 }] })
    const b = JSON.stringify({ v: 1, l: [{ k: 'hadith', t: 60 }, { k: 'duas', t: 5 }] })
    const out = JSON.parse(runMerger(N.NAV_RECENT_KEY, a, b))
    expect(out.l.map(x => x.k)).toEqual(['hadith', 'quran', 'duas'])
    expect(out.l[0].t).toBe(60)
  })

  it('oxunmayan JSON — ziddiyyət (istifadəçi seçir)', () => {
    expect(typeof runMerger(N.NAV_PREFS_KEY, '{', '{}')).toBe('symbol')
  })
})

describe('yaddaş', () => {
  it('yazılır, hadisə göndərilir; boş vəziyyət açarı silir', () => {
    const seen = []
    const w = new EventTarget()
    const prevWin = globalThis.window
    globalThis.window = w
    w.addEventListener(N.NAV_PREFS_EVENT, (e) => seen.push(e.detail.key))
    try {
      N.writePrefs(N.setPinned(N.emptyPrefs(), 'quran', true, 1))
      expect(N.pinnedList(N.readPrefs())).toEqual(['quran'])
      N.writePrefs(N.emptyPrefs())
      expect(mem.has(N.NAV_PREFS_KEY)).toBe(false)
      N.writeRecent(N.addRecent(null, 'hadith', 5))
      expect(N.readRecent().l[0].k).toBe('hadith')
      expect(seen).toEqual([N.NAV_PREFS_KEY, N.NAV_PREFS_KEY, N.NAV_RECENT_KEY])
    } finally {
      globalThis.window = prevWin
    }
  })
  it('bloklanmış yaddaş xəta atmır', () => {
    const bad = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => { throw new Error('x') } }
    expect(N.readPrefs(bad)).toEqual(N.emptyPrefs())
    expect(() => N.writeRecent(N.addRecent(null, 'quran', 1), bad)).not.toThrow()
  })
})

// ── Prerender: SideNav serverdə render olunur və yaddaşdakı şəxsi bloklardan asılı deyil ──
describe('SideNav — SSR', () => {
  let LangProvider, SideNav
  const origError = console.error
  beforeAll(async () => {
    globalThis.React = React
    console.error = (...a) => { if (String(a[0]).includes('useLayoutEffect does nothing on the server')) return; origError(...a) }
    ;({ LangProvider } = await import('../../src/contexts/LangContext.jsx'))
    SideNav = (await import('../../src/components/SideNav.jsx')).default
  })
  afterAll(() => { console.error = origError })
  const render = (url, mode = 'rail') => renderToString(
    h(MemoryRouter, { initialEntries: [url] }, h(LangProvider, null, h(SideNav, { mode, id: 'd', currentPage: 'quran', setPage: () => {} }))),
  )

  it('yaddaşda bərkidilən / arxiv / son açılan olsa da ilk HTML eynidir; süzgəc sahəsi var', () => {
    const win = globalThis.window
    delete globalThis.window
    try {
      for (const mode of ['rail', 'drawer']) {
        mem.clear()
        const empty = render('/quran', mode)
        // Sadə menyuda yan paneldə süzgəc yoxdur (yalnız axtarış düyməsi) — telefon menyusunda qalır
        if (mode === 'drawer') expect(empty).toContain('qm-sn-filter')
        else expect(empty).not.toContain('qm-sn-filter')
        expect(empty).not.toContain('qm-sn-shelf')
        // Yüngül yan panel: əməliyyat düymələri yalnız aktiv sətirdə (ilk HTML-də heç biri yoxdur)
        expect(empty).not.toContain('qm-sn-item-act')
        mem.set(N.NAV_PREFS_KEY, JSON.stringify(N.setArchived(N.setPinned(N.emptyPrefs(), 'hadith', true, 1), 'zakat', true, 2)))
        mem.set(N.NAV_RECENT_KEY, JSON.stringify(N.addRecent(null, 'duas', 3)))
        expect(render('/quran', mode)).toBe(empty)
      }
    } finally {
      if (win) globalThis.window = win
    }
  })

  it('5 dildə və ərəbcə (rtl) render olunur', () => {
    for (const l of ['', '/en', '/ru', '/tr', '/ar']) {
      const html = render(`${l}/quran`, 'drawer')
      expect(html).toContain('qm-sn-filter')
      if (l === '/ar') expect(html).toContain('dir="rtl"')
    }
  })
})

// ── Aktiv sətir anbarı: siçan / fokus / açıq sətir dəyişəndə yalnız 2 sətrin bayrağı dəyişir ──
describe('navRowStore', () => {
  it('yalnız əvvəlki və yeni sətrin bayrağı dəyişir; eyni dəyər bildiriş göndərmir', async () => {
    const { createRowStore, ACTIVE, OPEN } = await import('../../src/utils/navRowStore.js')
    const st = createRowStore()
    const rows = NAV_ITEMS.map(it => `g:${it.key}`)
    let calls = 0
    const off = st.subscribe(() => { calls++ })
    const snap = () => rows.map(r => st.flags(r))
    const a = snap()
    st.setHover('g:quran')
    const b = snap()
    expect(b.filter((v, i) => v !== a[i])).toHaveLength(1)
    st.setHover('g:hadith')
    const c = snap()
    expect(c.filter((v, i) => v !== b[i])).toHaveLength(2)
    expect(st.flags('g:hadith')).toBe(ACTIVE)
    const n = calls
    st.setHover('g:hadith')
    expect(calls).toBe(n)
    st.setOpen('g:duas', true)
    expect(st.flags('g:duas')).toBe(ACTIVE | OPEN)
    expect(st.takeFocus('g:duas')).toBe(true)
    expect(st.takeFocus('g:duas')).toBe(false)
    st.setFocus('g:zakat')
    st.setHover(null)
    expect(st.flags('g:zakat')).toBe(ACTIVE)
    expect(st.flags('g:hadith')).toBe(0)
    st.setOpen(null)
    expect(st.getOpen()).toBe(null)
    off()
    expect(st.size()).toBe(0)
  })
})
