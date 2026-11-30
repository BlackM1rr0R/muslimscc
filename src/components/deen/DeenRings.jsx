// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — üç mərtəbə iç-içə dairələr kimi: İslam ⊃ İman ⊃ İhsan.
// • İdarə: sekmələr (role="tablist", ox düymələri, RTL-də istiqamət tərsdir). SVG dekorativdir
//   (aria-hidden) — siçanla dairəyə basmaq da sekməni seçir (klaviatura üçün sekmələr var).
// • Panellər eyni xanada üst-üstə durur (grid-area 1/1): hündürlük həmişə ən uzun paneldir —
//   sekmə dəyişəndə səhifə tullanmır; seçilməyən panellər visibility:hidden (fokus və oxuyucu görmür).
// • Prerender = ilk render: 1-ci sekmə (İslam).
// Hərəkət: yalnız rəng keçidi; azaldılmış hərəkətdə yoxdur (CSS).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import Icon from '../Icon'
import TwSources from '../tawheed/TwSources'
import { DlAyahRange } from './DlAyahs'
import { GlossChips } from './DlLinks'
import { DL_LEVELS, srcList } from './deenData'

// viewBox 320×320; dairələr alt nöqtədə toxunur (y = 312) — «biri digərinin içində»
const GEO = { islam: { r: 150, cy: 162, ly: 46 }, iman: { r: 104, cy: 208, ly: 138 }, ihsan: { r: 58, cy: 254, ly: 260 } }

function jumpTo(e, id) {
  const el = typeof document !== 'undefined' && document.getElementById(id)
  if (!el || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}

export default function DeenRings({ t, lang, tr, err }) {
  const [active, setActive] = useState(0)
  const tabs = useRef([])
  const rtl = lang === 'ar'
  const cur = DL_LEVELS[active].id

  const onKey = (e) => {
    const n = DL_LEVELS.length
    let i = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = (e.key === 'ArrowRight' && rtl) ? active - 1 : active + 1
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = (e.key === 'ArrowLeft' && rtl) ? active + 1 : active - 1
    else if (e.key === 'Home') i = 0
    else if (e.key === 'End') i = n - 1
    if (i == null) return
    e.preventDefault()
    i = (i + n) % n
    setActive(i)
    tabs.current[i]?.focus()
  }

  return (
    <div className="dl-rings" data-testid="dl-rings" data-level={cur}>
      <div className="dl-rings__viz">
        <svg className="dl-rings__svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
          {DL_LEVELS.map((l, i) => {
            const g = GEO[l.id]
            return (
              <g key={l.id} className={`dl-ring dl-ring--${l.id}${i === active ? ' is-on' : ''}`} data-ring={l.id}
                onClick={() => setActive(i)}>
                <circle cx="160" cy={g.cy} r={g.r} />
                <text x="160" y={g.ly} textAnchor="middle" className="dl-ring__name">{t.levels[l.id].name}</text>
                {!rtl && <text x="160" y={g.ly + 20} textAnchor="middle" className="dl-ring__ar" lang="ar">{l.ar}</text>}
              </g>
            )
          })}
        </svg>
        <p className="dl-rings__cap"><Icon name="info" size={14} /> {t.circleNote}</p>
      </div>

      <div className="dl-rings__side">
        <div className="dl-tabs" role="tablist" aria-label={t.ringsLabel} onKeyDown={onKey}>
          {DL_LEVELS.map((l, i) => (
            <button key={l.id} type="button" role="tab" id={`dl-tab-${l.id}`} aria-controls={`dl-panel-${l.id}`}
              aria-selected={i === active} tabIndex={i === active ? 0 : -1}
              ref={el => { tabs.current[i] = el }}
              className={`dl-tab dl-tab--${l.id}${i === active ? ' is-on' : ''}`} data-testid="dl-tab" data-level={l.id}
              onClick={() => setActive(i)}>
              <span className="dl-tab__n" aria-hidden="true">{i + 1}</span>
              <span className="dl-tab__txt">
                <span className="dl-tab__nm">{t.levels[l.id].name}</span>
                <span className="dl-tab__ct">{t.levels[l.id].count}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="dl-panels">
          {DL_LEVELS.map((l, i) => {
            const lt = t.levels[l.id]
            const on = i === active
            return (
              <div key={l.id} className="ui-card dl-panel" role="tabpanel" id={`dl-panel-${l.id}`} aria-labelledby={`dl-tab-${l.id}`}
                data-testid="dl-panel" data-level={l.id} data-on={on ? 'true' : 'false'} tabIndex={on ? 0 : -1}
                aria-hidden={on ? undefined : 'true'}>
                <header className="dl-panel__head">
                  <h3 className="dl-panel__h">{lt.name} <span className="dl-panel__ar ui-arabic" lang="ar" dir="rtl">{l.ar}</span></h3>
                  <p className="dl-panel__short"><span className="ui-badge ui-badge--accent">{lt.count}</span> {lt.short}</p>
                </header>
                <p className="dl-panel__text">{lt.text}</p>
                <h4 className="dl-block__h"><Icon name="quran" size={16} /> {t.lvl.ev}</h4>
                <div className="dl-ayahs">
                  {l.refs.map(r => <DlAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
                </div>
                <GlossChips ids={l.gloss} lang={lang} t={t} />
                <p className="dl-more">
                  <a href={`#dl-${l.id}-h`} className="ui-link" data-testid="dl-go" onClick={(e) => jumpTo(e, `dl-${l.id}-h`)}>
                    {t.lvl.go} <Icon name="chevron" size={16} className="ui-link__arrow ui-flip-rtl" />
                  </a>
                </p>
                <TwSources items={srcList(l.src)} title={t.sources} />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
