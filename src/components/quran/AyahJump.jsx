// ═══════════════════════════════════════════════════════
// «Ayəyə keç» paneli (QuranPage → oxuyucunun yapışqan paneli). 2026-12-10
// Əvvəl: rəqəm sahəsi + bütün ayə nömrələrinin düymə şəbəkəsi (Bəqərədə 286 düymə).
// İndi: bir combobox (WAI-ARIA 1.2, «list autocomplete with automatic selection»):
//   • rəqəm yazmaq siyahını süzür («5» → 5, 50–59…), ilk uyğun avtomatik aktivdir, Enter keçir;
//   • siyahı (role=listbox) açılır/bağlanır (düymə, ↓/↑), hər sətir 44 px — barmaqla rahat;
//   • sətirdə nömrə və (mətn artıq yüklənibsə) ayənin ilk sözləri;
//   • ↑/↓, PageUp/PageDown, Enter, Esc (əvvəl siyahını, sonra paneli bağlayır);
//   • ərəb rəqəmləri (٥٠) də qəbul olunur; «Keç» düyməsi əvvəlki kimi yoxlayır (1…N).
// Saf köməkçilər: ./ayahPicker.js
// ═══════════════════════════════════════════════════════
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { ayahMatches, parseAyah, moveActive } from './ayahPicker'

const LIST_ID = 'qp-jump-list'
const optId = (n) => `qp-jump-opt-${n}`

export default function AyahJump({ total, current, labels, onJump, onClose, inputRef, triggerRef, optionLabel, preview, previewLang, arrow }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState(-1)
  const panelRef = useRef(null)
  const listRef = useRef(null)
  const items = useMemo(() => ayahMatches(total, value), [total, value])
  const activeN = open && active >= 0 ? items[active] : undefined
  const listShown = open && items.length > 0

  // Açılanda: sahəyə fokus (səhifə sürüşmədən)
  useEffect(() => { inputRef.current?.focus({ preventScroll: true }) }, [inputRef])

  // Siyahı açılanda cari ayə ortada görünsün (yalnız siyahının öz sürüşməsi — səhifə yerində qalır)
  useLayoutEffect(() => {
    const list = listRef.current
    if (!open || !list || value) return
    const cur = current ? list.querySelector(`#${optId(current)}`) : null
    if (cur) list.scrollTop = cur.offsetTop - list.clientHeight / 2 + cur.offsetHeight / 2
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Aktiv sətir siyahının görünən hissəsində qalsın
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list || activeN === undefined) return
    const el = list.querySelector(`#${optId(activeN)}`)
    if (!el) return
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight
  }, [activeN])

  // Kənara klik / Esc → bağla (Esc-də fokus açan düyməyə qayıdır). Siyahı açıqdırsa Esc-i
  // combobox özü tutur (əvvəl siyahı bağlanır) — bura çatmır
  useEffect(() => {
    const onDown = e => {
      if (panelRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return
      onClose(false)
    }
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); onClose(true) } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [onClose, triggerRef])

  const submit = e => {
    e.preventDefault()
    if (activeN !== undefined) { onJump(activeN); return }
    const n = parseAyah(value, total)
    if (n == null) { setError(true); inputRef.current?.focus(); return }
    onJump(n)
  }

  const onChange = e => {
    const v = e.target.value
    setValue(v)
    setError(false)
    setOpen(true)
    // Yazılıbsa — ilk uyğun avtomatik aktivdir (Enter ona keçir); silinibsə — heç biri
    setActive(v.trim() && ayahMatches(total, v).length ? 0 : -1)
  }

  const onKeyDown = e => {
    if (/^(ArrowDown|ArrowUp|PageDown|PageUp)$/.test(e.key)) {
      e.preventDefault()
      if (!open) setOpen(true)
      setActive(a => {
        // Boş sahədə ilk ↓ cari ayədən başlayır
        if (a < 0 && !value && current) {
          const i = items.indexOf(current)
          if (i >= 0) return i
        }
        return moveActive(a, e.key, items.length)
      })
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      e.stopPropagation()   // panel bağlanmasın — əvvəl siyahı
      setOpen(false)
      setActive(-1)
    }
  }

  const toggle = () => {
    setOpen(o => !o)
    setActive(-1)
    inputRef.current?.focus({ preventScroll: true })
  }

  const hintId = 'qp-jump-hint'
  return (
    <div className="qp-jump ui-enter-drop" ref={panelRef} id="qp-jump" role="dialog" aria-label={labels.jump}>
      <form className="qp-jump__form" onSubmit={submit} noValidate>
        <label className="ui-field__label qp-jump__label" htmlFor="qp-jump-input">{labels.field}</label>
        {/* Rəqəm sahəsi həmişə soldan sağa (ərəbcədə də): «1–286» və ox düyməsi sahənin sonunda */}
        <div className="qp-combo" dir="ltr">
          <input ref={inputRef} id="qp-jump-input" className="ui-input qp-combo__input" type="text"
            role="combobox" aria-expanded={listShown} aria-controls={listShown ? LIST_ID : undefined} aria-autocomplete="list"
            aria-activedescendant={activeN !== undefined ? optId(activeN) : undefined}
            inputMode="numeric" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={4}
            dir="ltr" placeholder={current ? String(current) : '1'}
            value={value} aria-invalid={error || undefined} aria-describedby={hintId}
            onChange={onChange} onKeyDown={onKeyDown} />
          <span className="qp-combo__range ui-num" dir="ltr" aria-hidden="true">1–{total}</span>
          <button type="button" className="qp-combo__toggle" tabIndex={-1} onClick={toggle}
            aria-label={open ? labels.hide : labels.show} aria-expanded={listShown} aria-controls={listShown ? LIST_ID : undefined}>
            <Icon name="chevron" size={18} className={`qp-combo__chev${open ? ' is-open' : ''}`} />
          </button>
        </div>
        <button type="submit" className="ui-btn ui-btn--primary qp-jump__go">
          {labels.go}{arrow}
        </button>
        <span id={hintId} className={`ui-field__hint qp-jump__hint${error ? ' is-error' : ''}`} role={error ? 'alert' : undefined}>
          {labels.range(total)}
        </span>
      </form>
      {listShown && (
        <ul className="qp-combo__list" id={LIST_ID} ref={listRef} role="listbox" aria-label={labels.list}>
          {items.map(n => {
            const text = preview ? preview(n) : ''
            const name = optionLabel(n)
            return (
              <li key={n} id={optId(n)} role="option" aria-selected={n === activeN}
                aria-label={text ? `${name}: ${text}` : name}
                className={`qp-combo__opt${n === current ? ' is-current' : ''}`}
                onClick={() => onJump(n)}>
                <span className="qp-combo__n ui-num" dir="ltr" aria-hidden="true">{n}</span>
                <span className="qp-combo__txt" aria-hidden="true" lang={text ? previewLang : undefined} dir="auto">{text || name}</span>
              </li>
            )
          })}
        </ul>
      )}
      <span className="ui-sr-only" aria-live="polite">{value.trim() ? labels.count(items.length) : ''}</span>
    </div>
  )
}
