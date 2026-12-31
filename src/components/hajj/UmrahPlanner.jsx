// ═══════════════════════════════════════════════════════
// Ümrə planı (/hajjguide#umrah-plan) — günlər, çamadan siyahısı, büdcə
//
// • Yalnız bu cihaz (utils/umrahPlan → umrah_plan_v1); DeferRender + lazy — prerender-də yoxdur, yaddaş mount-da oxunur.
// • Ayinlər burada TƏSVİR OLUNMUR: "Ümrəni bu gün edirəm" seçilən gündə səhifənin öz ümrə addımlarına düymələr
//   çıxır (steps = UMRAH_STEPS, onStep → bələdçi). Ətirsiz / ihram əşyaları "İhram" bölməsinə keçid verir.
// • Büdcə istifadəçinin öz rəqəmləridir; qiymət və məzənnə yoxdur.
// ═══════════════════════════════════════════════════════
import { useId, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { pathFor } from '../../seo/routes'
import { fmtNum } from '../../utils/localeFormat'
import { cleanAmountInput } from '../../utils/parseAmount'
import { CURRENCIES } from '../../utils/debtLedger'
import { Confirm, fmtDay } from '../p3/p3Ui'
import Icon from '../Icon'
import {
  readPlan, writePlan, clearPlan, emptyPlan, isEmpty, normPlan, dayDate, totals, nextId,
  PLACES, PACKING, PACK_IDS, IHRAM_ITEMS, BUDGET_IDS, MAX_DAYS, MAX_CUSTOM, NOTE_MAX, ITEM_MAX,
} from '../../utils/umrahPlan'
import { UP } from './umrahText'
import './UmrahPlanner.css'

const TABS = ['days', 'pack', 'budget']
const DAY_COUNTS = Array.from({ length: MAX_DAYS }, (_, i) => i + 1)

export default function UmrahPlanner({ steps, onStep }) {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(UP, lang, 'en')
  const uid = useId()
  const [plan, setPlan] = useState(readPlan)
  const [tab, setTab] = useState('days')
  const [msg, setMsg] = useState(null)       // { tone, text }
  const tabsRef = useRef(null)
  const save = (patch) => {
    const next = normPlan({ ...plan, ...patch })
    setPlan(next)
    setMsg(writePlan(next) ? null : { tone: 'bad', text: t.saveErr })
  }
  const wipe = () => { clearPlan(); setPlan(emptyPlan()); setMsg({ tone: 'ok', text: t.cleared }) }
  // Tab-lar: ox düymələri (ərəbcədə güzgülənir), Home/End
  const onTabKey = (e) => {
    const i = TABS.indexOf(tab)
    const rtl = document.documentElement.dir === 'rtl'
    const d = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key]
    const j = d ? (i + d + TABS.length) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1
    if (j < 0) return
    e.preventDefault()
    e.stopPropagation()
    setTab(TABS[j])
    tabsRef.current?.children[j]?.focus()
  }
  const p = { t, lang, siteLang, uid, plan, save }

  return (
    <div className="ump ui-card" data-testid="umrah-planner">
      <p className="ump__note"><Icon name="lock" size={16} /> <span>{t.privacy}</span></p>
      <div className="ump__tabs" role="tablist" aria-label={t.title} ref={tabsRef} onKeyDown={onTabKey}>
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" id={`${uid}-t-${k}`} aria-selected={tab === k} aria-controls={`${uid}-p`} tabIndex={tab === k ? 0 : -1}
            className="ui-chip ump__tab" onClick={() => setTab(k)} data-testid={`ump-tab-${k}`}>{t.tabs[k]}</button>
        ))}
      </div>
      <div role="tabpanel" id={`${uid}-p`} aria-labelledby={`${uid}-t-${tab}`} className="ump__panel">
        {tab === 'days' && <Days {...p} steps={steps} onStep={onStep} />}
        {tab === 'pack' && <Packing {...p} />}
        {tab === 'budget' && <Budget {...p} />}
      </div>
      <p className={`ump__msg${msg?.tone === 'bad' ? ' is-bad' : ''}`} aria-live="polite">{msg?.text || ''}</p>
      {!isEmpty(plan) && <div><Confirm label={t.clear} ask={t.clearAsk} yes={t.yes} cancel={t.cancel} onYes={wipe} testId="ump-clear" /></div>}
    </div>
  )
}

function Days({ t, lang, siteLang, uid, plan, save, steps, onStep }) {
  const setDay = (i, patch) => save({ days: plan.days.map((d, j) => (j === i ? { ...d, ...patch } : d)) })
  return (
    <>
      <div className="ump__top">
        <label className="ump__field"><span>{t.start}</span>
          <input type="date" className="ui-input" value={plan.d} onChange={(e) => save({ d: e.target.value })} data-testid="ump-start" />
        </label>
        <label className="ump__field"><span>{t.count}</span>
          <select className="ui-select" value={plan.n} onChange={(e) => save({ n: Number(e.target.value) })} data-testid="ump-count">
            <option value={0}>{t.countNone}</option>
            {DAY_COUNTS.map((n) => <option key={n} value={n}>{t.days(n)}</option>)}
          </select>
        </label>
      </div>
      {plan.n === 0 ? <p className="ump__empty">{t.daysEmpty}</p> : (
        <ol className="ump__days">
          {plan.days.map((d, i) => {
            const id = `${uid}-d${i}`
            const isU = plan.u === i
            return (
              <li key={i} className={`ump__day${isU ? ' is-umrah' : ''}`} data-testid="ump-day">
                <h3 className="ump__day-h"><bdi>{t.day(i + 1)}</bdi> {plan.d && <bdi className="ump__date">{fmtDay(dayDate(plan.d, i), lang)}</bdi>}</h3>
                <div className="ump__row">
                  <label className="ump__field"><span>{t.place}</span>
                    <select className="ui-select" value={d.p} onChange={(e) => setDay(i, { p: e.target.value })}>
                      <option value="">{t.placeNone}</option>
                      {PLACES.map((x) => <option key={x} value={x}>{t.places[x]}</option>)}
                    </select>
                  </label>
                  <label className="ump__field ump__field--grow"><span>{t.note}</span>
                    <input className="ui-input" value={d.t} maxLength={NOTE_MAX} placeholder={i === 0 ? t.notePh : undefined} onChange={(e) => setDay(i, { t: e.target.value })} dir="auto" />
                  </label>
                </div>
                <label className="ump__check" htmlFor={id}>
                  <input id={id} type="checkbox" checked={isU} onChange={(e) => save({ u: e.target.checked ? i : -1 })} data-testid={`ump-umrah-${i}`} />
                  <span>{t.umrahDay}</span>
                </label>
                {isU && (
                  <div className="ump__steps" role="group" aria-label={t.umrahSteps}>
                    <p className="ump__hint">{t.umrahSteps}</p>
                    <div className="ump__chips">
                      {steps.map((s, k) => (
                        <button key={s.id} type="button" className="ui-chip" onClick={() => onStep(k)} data-testid={`ump-step-${s.id}`}>
                          <span className="ui-num">{k + 1}.</span> {pickUi(s.name, lang, 'en')}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {plan.days.some((d) => d.p === 'makkah' || d.p === 'madinah') && <p><a className="ui-link" href={pathFor('holyplaces', siteLang)}>{t.placeLink} <Icon name="arrow" size={14} className="ui-flip-rtl" /></a></p>}
    </>
  )
}

function Packing({ t, siteLang, uid, plan, save }) {
  const [text, setText] = useState('')
  const inputRef = useRef(null)
  const has = new Set(plan.k)
  const toggle = (id) => save({ k: has.has(id) ? plan.k.filter((x) => x !== id) : [...plan.k, id] })
  const all = [...PACK_IDS, ...plan.x.map((x) => x.i)]
  const add = (e) => {
    e.preventDefault()
    const v = text.trim()
    if (!v || plan.x.length >= MAX_CUSTOM) return
    save({ x: [...plan.x, { i: nextId(plan.x), t: v }] })
    setText('')
  }
  const remove = (id) => { save({ x: plan.x.filter((x) => x.i !== id), k: plan.k.filter((x) => x !== id) }); inputRef.current?.focus() }
  const row = (id, label, own) => (
    <li key={id} className="ump__item">
      <label className="ump__check" htmlFor={`${uid}-k-${id}`}>
        <input id={`${uid}-k-${id}`} type="checkbox" checked={has.has(id)} onChange={() => toggle(id)} data-testid={`ump-pack-${id}`} />
        <span dir={own ? 'auto' : undefined}>{label}</span>
      </label>
      {own && <button type="button" className="ump__x" onClick={() => remove(id)} aria-label={t.remove(label)}><Icon name="close" size={16} /></button>}
    </li>
  )
  return (
    <>
      <p className="ump__count" aria-live="polite" data-testid="ump-packed">{t.packed(all.filter((id) => has.has(id)).length, all.length)}</p>
      <div className="ump__groups">
        {PACKING.map((g) => (
          <section key={g.id} aria-labelledby={`${uid}-g-${g.id}`}>
            <h3 id={`${uid}-g-${g.id}`} className="ump__h">{t.groups[g.id]}</h3>
            <ul className="ump__list">{g.items.map((id) => row(id, t.items[id], false))}</ul>
            {g.items.some((id) => IHRAM_ITEMS.includes(id)) && <a className="ui-link ump__more" href="#hg-ihram-h">{t.ihramLink}</a>}
          </section>
        ))}
        <section aria-labelledby={`${uid}-g-mine`}>
          <h3 id={`${uid}-g-mine`} className="ump__h">{t.mine}</h3>
          {plan.x.length > 0 && <ul className="ump__list">{plan.x.map((x) => row(x.i, x.t, true))}</ul>}
          <form className="ump__add" onSubmit={add}>
            <input ref={inputRef} className="ui-input" value={text} maxLength={ITEM_MAX} onChange={(e) => setText(e.target.value)} aria-label={t.addItem} placeholder={t.addItem} dir="auto" data-testid="ump-add-item" />
            <button type="submit" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={!text.trim() || plan.x.length >= MAX_CUSTOM}>{t.add}</button>
          </form>
        </section>
      </div>
      <p><a className="ui-link" href={pathFor('travelkit', siteLang)}>{t.kitLink} <Icon name="arrow" size={14} className="ui-flip-rtl" /></a></p>
    </>
  )
}

function Budget({ t, lang, uid, plan, save }) {
  const [text, setText] = useState('')
  const inputRef = useRef(null)
  const cur = plan.c || (lang === 'az' ? 'AZN' : lang === 'tr' ? 'TRY' : lang === 'ru' ? 'RUB' : lang === 'ar' ? 'SAR' : 'USD')
  const of = (id) => plan.b.find((r) => r.i === id) || { i: id, t: '', p: '', s: '' }
  const own = plan.b.filter((r) => !BUDGET_IDS.includes(r.i))
  const put = (row) => {
    const rest = plan.b.filter((r) => r.i !== row.i)
    const keep = !BUDGET_IDS.includes(row.i) || row.p || row.s
    // Sıra sabit qalsın: mövcud sətir öz yerində dəyişir
    save({ c: cur, b: plan.b.some((r) => r.i === row.i) && keep ? plan.b.map((r) => (r.i === row.i ? row : r)) : keep ? [...rest, row] : rest })
  }
  const add = (e) => {
    e.preventDefault()
    const v = text.trim()
    if (!v || own.length >= MAX_CUSTOM) return
    save({ b: [...plan.b, { i: nextId(plan.b), t: v, p: '', s: '' }] })
    setText('')
  }
  const sum = totals(plan.b)
  const money = (n) => `${fmtNum(n, lang, { maximumFractionDigits: 2 })} ${cur}`
  const row = (r, label, isOwn) => (
    <div key={r.i} className="ump__cost" role="group" aria-label={label}>
      <span className="ump__cost-name" dir={isOwn ? 'auto' : undefined}>{label}
        {isOwn && <button type="button" className="ump__x" onClick={() => { save({ b: plan.b.filter((x) => x.i !== r.i) }); inputRef.current?.focus() }} aria-label={t.remove(label)}><Icon name="close" size={16} /></button>}
      </span>
      {['p', 's'].map((k) => (
        <label key={k} className="ump__field"><span>{k === 'p' ? t.planned : t.spent}</span>
          <input className="ui-input ui-num" inputMode="decimal" autoComplete="off" dir="ltr" value={r[k]} onChange={(e) => put({ ...r, [k]: cleanAmountInput(e.target.value) })} data-testid={`ump-${k}-${r.i}`} />
        </label>
      ))}
    </div>
  )
  return (
    <>
      <div className="ump__top">
        <label className="ump__field"><span>{t.cur}</span>
          <select className="ui-select" value={cur} onChange={(e) => save({ c: e.target.value })} data-testid="ump-cur">
            {(CURRENCIES.includes(cur) ? CURRENCIES : [cur, ...CURRENCIES]).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <p className="ump__hint">{t.budgetNote}</p>
      </div>
      <div className="ump__costs">
        {BUDGET_IDS.map((id) => row(of(id), t.budget[id], false))}
        {own.map((r) => row(r, r.t, true))}
      </div>
      <form className="ump__add" onSubmit={add}>
        <input ref={inputRef} className="ui-input" value={text} maxLength={ITEM_MAX} onChange={(e) => setText(e.target.value)} aria-label={t.addRow} placeholder={t.addRow} dir="auto" id={`${uid}-addcost`} data-testid="ump-add-cost" />
        <button type="submit" className="ui-btn ui-btn--secondary ui-btn--sm" disabled={!text.trim() || own.length >= MAX_CUSTOM}>{t.add}</button>
      </form>
      <dl className="ump__sum" data-testid="ump-sum">
        <div><dt>{t.planned}</dt><dd className="ui-num"><bdi>{money(sum.planned)}</bdi></dd></div>
        <div><dt>{t.spent}</dt><dd className="ui-num"><bdi>{money(sum.spent)}</bdi></dd></div>
        <div className={sum.left < 0 ? 'is-over' : undefined}><dt>{sum.left < 0 ? t.over : t.left}</dt><dd className="ui-num"><bdi>{money(Math.abs(sum.left))}</bdi></dd></div>
      </dl>
    </>
  )
}
