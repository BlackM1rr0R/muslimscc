// ═══════════════════════════════════════════════════════
// Admin paneli — ümumi axtarış (Ctrl K / ⌘K, menyudakı "Axtar…", telefonda alt panel)
//
// Nə axtarılır:
//   • bölmələr (menyu adları) — yalnız bu rola görünənlər;
//   • istifadəçilər — server (GET /api/admin/users?q=, admin+; 50-lik səhifə, burada ilk nəticələr + "hamısını göstər");
//   • hədislər, dualar, elanlar, hadisələr — klient indeksi: panelin onsuz da yüklədiyi siyahılar
//     (data/adminContent → /api/content, keşlənir). Bütün dillərin mətni + mənbə üzrə, diakritikasız.
// Hər qrupda 5 nəticə, "Daha çox" +10 (səhifələmə). Klaviatura: ↑ ↓ seçmək, Enter açmaq, Esc bağlamaq.
// ARIA: dialog (aria-modal) + combobox → listbox (aria-activedescendant); nəticə sayı aria-live.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import { adminListUsers } from '../../api/userAuth'
import { getCustomHadiths, getCustomDuas, getAnnouncements, getCustomEvents } from '../../data/adminContent'
import { norm, buildIndex, matches } from '../../utils/adminSearch'

const LABELS = {
  az: {
    title: 'Paneldə axtar', ph: 'Bölmə, istifadəçi, hədis, dua, elan…', close: 'Bağla', results: 'Nəticələr',
    gTabs: 'Bölmələr', gUsers: 'İstifadəçilər', hadiths: 'Hədislər', duas: 'Dualar', announcements: 'Elanlar', events: 'Hadisələr',
    more: (n) => `Daha çox göstər (${n} qalıb)`, allUsers: (q) => `«${q}» üzrə bütün istifadəçiləri aç`, empty: 'Heç nə tapılmadı', typeMore: 'Axtarmaq üçün ən azı 2 hərf yazın',
    loading: 'Axtarılır…', count: (n) => `${n} nəticə`, hint: '↑ ↓ seçmək · Enter açmaq · Esc bağlamaq', usersFailed: 'İstifadəçiləri yükləmək alınmadı', // lang-ok[Enter,Esc]: klaviatura düymələrinin adları
  },
  en: {
    title: 'Search the panel', ph: 'Section, user, hadith, dua, announcement…', close: 'Close', results: 'Results',
    gTabs: 'Sections', gUsers: 'Users', hadiths: 'Hadiths', duas: 'Duas', announcements: 'Announcements', events: 'Events',
    more: (n) => `Show more (${n} left)`, allUsers: (q) => `Open all users matching “${q}”`, empty: 'Nothing found', typeMore: 'Type at least 2 letters to search',
    loading: 'Searching…', count: (n) => (n === 1 ? '1 result' : `${n} results`), hint: '↑ ↓ to choose · Enter to open · Esc to close', usersFailed: 'Could not load users',
  },
  ru: {
    title: 'Поиск по панели', ph: 'Раздел, пользователь, хадис, дуа, объявление…', close: 'Закрыть', results: 'Результаты',
    gTabs: 'Разделы', gUsers: 'Пользователи', hadiths: 'Хадисы', duas: 'Дуа', announcements: 'Объявления', events: 'События',
    more: (n) => `Показать ещё (осталось: ${n})`, allUsers: (q) => `Открыть всех пользователей по запросу «${q}»`, empty: 'Ничего не найдено', typeMore: 'Введите хотя бы 2 буквы',
    loading: 'Поиск…', count: (n) => `Результатов: ${n}`, hint: '↑ ↓ — выбор · Enter — открыть · Esc — закрыть', usersFailed: 'Не удалось загрузить пользователей', // lang-ok[Enter,Esc]: klaviatura düymələrinin adları
  },
  ar: {
    title: 'ابحث في اللوحة', ph: 'قسم، مستخدم، حديث، دعاء، إعلان…', close: 'إغلاق', results: 'النتائج',
    gTabs: 'الأقسام', gUsers: 'المستخدمون', hadiths: 'الأحاديث', duas: 'الأدعية', announcements: 'الإعلانات', events: 'الأحداث',
    more: (n) => `عرض المزيد (المتبقي: ${n})`, allUsers: (q) => `افتح كل المستخدمين المطابقين لـ «${q}»`, empty: 'لم يُعثر على شيء', typeMore: 'اكتب حرفين على الأقل للبحث',
    loading: 'جارٍ البحث…', count: (n) => `عدد النتائج: ${n}`, hint: '↑ ↓ للاختيار · Enter للفتح · Esc للإغلاق', usersFailed: 'تعذّر تحميل المستخدمين', // lang-ok[Enter,Esc]: klaviatura düymələrinin adları
  },
  tr: {
    title: 'Panelde ara', ph: 'Bölüm, kullanıcı, hadis, dua, duyuru…', close: 'Kapat', results: 'Sonuçlar',
    gTabs: 'Bölümler', gUsers: 'Kullanıcılar', hadiths: 'Hadisler', duas: 'Dualar', announcements: 'Duyurular', events: 'Olaylar',
    more: (n) => `Daha fazla göster (${n} kaldı)`, allUsers: (q) => `“${q}” ile eşleşen tüm kullanıcıları aç`, empty: 'Hiçbir şey bulunamadı', typeMore: 'Aramak için en az 2 harf yazın',
    loading: 'Aranıyor…', count: (n) => `${n} sonuç`, hint: '↑ ↓ seç · Enter aç · Esc kapat', usersFailed: 'Kullanıcılar yüklenemedi',
  },
}

const FIRST = 5
const STEP = 10

export default function AdminSearch({ onClose, onPick, tabs = [], canUsers = false }) {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)
  const [q, setQ] = useState('')
  const [index, setIndex] = useState(null)
  const [users, setUsers] = useState({ q: '', list: [], total: 0, busy: false, failed: false })
  const [limits, setLimits] = useState({})
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const dialogRef = useRef(null)
  const listRef = useRef(null)
  const opener = useRef(typeof document !== 'undefined' ? document.activeElement : null)

  // Məzmun indeksi — açılanda bir dəfə (siyahılar data/adminContent-də keşlənir)
  useEffect(() => {
    let alive = true
    Promise.all([getCustomHadiths(), getCustomDuas(), getAnnouncements(), getCustomEvents()].map((p) => p.catch(() => [])))
      .then(([hadiths, duas, announcements, events]) => { if (alive) setIndex(buildIndex({ hadiths, duas, announcements, events }, lang)) })
    return () => { alive = false }
  }, [lang])

  // İstifadəçilər — serverdə (250 ms gecikmə ilə, köhnə cavab yenisini əzmir)
  const term = q.trim()
  useEffect(() => {
    if (!canUsers || term.length < 2) { setUsers({ q: '', list: [], total: 0, busy: false, failed: false }); return undefined }
    let alive = true
    setUsers((u) => ({ ...u, busy: true }))
    const t = setTimeout(() => {
      adminListUsers({ q: term }).then(
        (r) => { if (alive) setUsers({ q: term, list: (r && r.users) || [], total: (r && r.total) || 0, busy: false, failed: false }) },
        () => { if (alive) setUsers({ q: term, list: [], total: 0, busy: false, failed: true }) },
      )
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [term, canUsers])

  // Fokus: açılanda sahəyə; bağlananda açan düyməyə qayıdır
  useEffect(() => {
    inputRef.current && inputRef.current.focus()
    const back = opener.current
    return () => { if (back && typeof back.focus === 'function' && document.contains(back)) back.focus() }
  }, [])

  useEffect(() => { setLimits({}); setActive(0) }, [term])

  const groups = useMemo(() => {
    const out = []
    const lim = (id) => limits[id] || FIRST
    const push = (id, label, hits) => {
      if (!hits.length) return
      const n = lim(id)
      out.push({ id, label, hits: hits.slice(0, n), rest: Math.max(0, hits.length - n) })
    }
    if (!term) {
      push('tabs', l.gTabs, tabs.map((t) => ({ type: 'tab', tab: t.key, title: t.label, icon: t.icon })))
      return out
    }
    push('tabs', l.gTabs, tabs.filter((t) => matches(norm(t.label), term)).map((t) => ({ type: 'tab', tab: t.key, title: t.label, icon: t.icon })))
    if (canUsers && users.q === term && users.list.length) {
      const hits = users.list.map((u) => ({ type: 'user', id: u.id, email: u.email, title: u.email, sub: u.displayName || '', icon: 'user' }))
      out.push({ id: 'users', label: l.gUsers, hits: hits.slice(0, lim('users')), rest: Math.max(0, hits.length - lim('users')), all: users.total > 0 ? { type: 'users', q: term, title: l.allUsers(term), icon: 'arrow' } : null })
    }
    if (index && term.length >= 2) {
      const icon = { hadiths: 'hadith', duas: 'duas', announcements: 'announcements', events: 'calendar' }
      for (const tab of ['hadiths', 'duas', 'announcements', 'events']) {
        if (!tabs.some((t) => t.key === tab)) continue
        push(tab, l[tab], index.filter((x) => x.tab === tab && matches(x.hay, term)).map((x) => ({ ...x, icon: icon[tab] })))
      }
    }
    return out
  }, [term, tabs, users, index, limits, canUsers, l])

  // Düz siyahı (klaviatura üçün): nəticələr + "daha çox" + "hamısını aç"
  const flat = useMemo(() => {
    const f = []
    for (const g of groups) {
      for (const h of g.hits) f.push({ kind: 'hit', g: g.id, hit: h })
      if (g.rest > 0) f.push({ kind: 'more', g: g.id, rest: g.rest })
      if (g.all) f.push({ kind: 'hit', g: g.id, hit: g.all })
    }
    return f
  }, [groups])
  const total = groups.reduce((n, g) => n + g.hits.length + g.rest, 0)
  const activeIdx = Math.min(active, Math.max(0, flat.length - 1))
  const optId = (i) => `admin-search-opt-${i}`

  const choose = useCallback((entry) => {
    if (!entry) return
    if (entry.kind === 'more') { setLimits((x) => ({ ...x, [entry.g]: (x[entry.g] || FIRST) + STEP })); return }
    onPick(entry.hit)
  }, [onPick])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (flat.length ? (Math.min(i, flat.length - 1) + 1) % flat.length : 0)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (flat.length ? (Math.min(i, flat.length - 1) - 1 + flat.length) % flat.length : 0)) }
    else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); setActive(0) }
    else if (e.key === 'End' && e.ctrlKey) { e.preventDefault(); setActive(Math.max(0, flat.length - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(flat[activeIdx]) }
    else if (e.key === 'Tab') {
      // Fokus dialoqdan çıxmasın: sahə ↔ bağla düyməsi
      const f = dialogRef.current ? [...dialogRef.current.querySelectorAll('input, button')] : []
      if (!f.length) return
      const i = f.indexOf(document.activeElement)
      const next = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1)
      e.preventDefault()
      f[next].focus()
    }
  }

  // Aktiv sətir görünən sahədə qalsın
  useEffect(() => {
    const el = listRef.current && listRef.current.querySelector(`#${optId(activeIdx)}`)
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' })
  }, [activeIdx])

  let i = -1
  const status = term.length === 1 ? l.typeMore : users.busy || (term && !index) ? l.loading : term ? (total ? l.count(total) : l.empty) : ''

  return createPortal(
    <div className="admin-search" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={dialogRef} className="admin-search__dialog" role="dialog" aria-modal="true" aria-labelledby="admin-search-title" onKeyDown={onKeyDown} data-testid="admin-search">
        <h2 id="admin-search-title" className="ui-sr-only">{l.title}</h2>
        <div className="admin-search__bar">
          <Icon name="search" size={20} />
          <input
            ref={inputRef}
            className="admin-search__input"
            type="text"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls="admin-search-list"
            aria-autocomplete="list"
            aria-activedescendant={flat.length ? optId(activeIdx) : undefined}
            aria-label={l.title}
            placeholder={l.ph}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          <button type="button" className="admin-search__close" onClick={onClose} aria-label={l.close}><Icon name="close" size={18} /></button>
        </div>
        <div ref={listRef} id="admin-search-list" className="admin-search__list" role="listbox" aria-label={l.results}>
          {groups.map((g) => (
            <div key={g.id} role="group" aria-labelledby={`admin-search-g-${g.id}`} className="admin-search__group">
              <div id={`admin-search-g-${g.id}`} className="admin-search__glabel" role="presentation">{g.label}</div>
              {g.hits.map((h) => {
                i++
                const idx = i
                return (
                  <div key={`${h.type}-${h.tab || ''}-${h.id ?? h.tab}`} id={optId(idx)} role="option" aria-selected={idx === activeIdx}
                    className={`admin-search__opt${idx === activeIdx ? ' is-active' : ''}`}
                    onMouseMove={() => { if (activeIdx !== idx) setActive(idx) }} onClick={() => choose(flat[idx])} data-type={h.type}>
                    <Icon name={h.icon || 'arrow'} size={18} />
                    <span className="admin-search__txt">
                      <span className="admin-search__t"><bdi>{h.title}</bdi></span>
                      {h.sub && <span className="admin-search__s"><bdi>{h.sub}</bdi></span>}
                    </span>
                  </div>
                )
              })}
              {g.rest > 0 && (() => {
                i++
                const idx = i
                return (
                  <div id={optId(idx)} role="option" aria-selected={idx === activeIdx} className={`admin-search__opt admin-search__more${idx === activeIdx ? ' is-active' : ''}`}
                    onMouseMove={() => { if (activeIdx !== idx) setActive(idx) }} onClick={() => choose(flat[idx])}>
                    <Icon name="plus" size={18} /><span className="admin-search__txt"><span className="admin-search__t">{l.more(g.rest)}</span></span>
                  </div>
                )
              })()}
              {g.all && (() => {
                i++
                const idx = i
                return (
                  <div id={optId(idx)} role="option" aria-selected={idx === activeIdx} className={`admin-search__opt admin-search__more${idx === activeIdx ? ' is-active' : ''}`}
                    onMouseMove={() => { if (activeIdx !== idx) setActive(idx) }} onClick={() => choose(flat[idx])} data-type="users">
                    <Icon name="arrow" size={18} className="ui-flip-rtl" /><span className="admin-search__txt"><span className="admin-search__t"><bdi>{g.all.title}</bdi></span></span>
                  </div>
                )
              })()}
            </div>
          ))}
        </div>
        {users.failed && term.length >= 2 && <p className="admin-search__note">{l.usersFailed}</p>}
        <div className="admin-search__foot">
          <span aria-live="polite" className="admin-search__status">{status}</span>
          <span className="admin-search__hint" aria-hidden="true">{l.hint}</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
