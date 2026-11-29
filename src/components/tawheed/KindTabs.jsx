// ═══════════════════════════════════════════════════════
// /tawheed — tövhidin üç növü: sekmələr (role="tablist", ox düymələri, RTL-də istiqamət tərsdir).
// Panel: tərif, nələri əhatə edir, dəlil ayələr (generator), əksi (bu növdə şirk), qeyd, lüğət keçidləri.
// Prerender = ilk render: birinci sekmə (rübubiyyət).
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { isPlainClick } from '../PageLink'
import { TwAyahRange } from './TwAyahs'
import TwSources from './TwSources'
import { TW_KINDS, srcList } from './tawheedData'
import { pathFor } from '../../seo/routes'

export default function KindTabs({ t, lang, tr, err }) {
  const [active, setActive] = useState(0)
  const tabs = useRef([])
  const navigate = useNavigate()
  const k = TW_KINDS[active]
  const kt = t.kinds[k.id]
  const rtl = lang === 'ar'

  const onKey = (e) => {
    const n = TW_KINDS.length
    let i = null
    if (e.key === 'ArrowRight') i = rtl ? active - 1 : active + 1
    else if (e.key === 'ArrowLeft') i = rtl ? active + 1 : active - 1
    else if (e.key === 'Home') i = 0
    else if (e.key === 'End') i = n - 1
    if (i == null) return
    e.preventDefault()
    i = (i + n) % n
    setActive(i)
    tabs.current[i]?.focus()
  }

  return (
    <div className="tw-kinds" data-testid="tw-kinds">
      <div className="tw-tabs" role="tablist" aria-label={t.tabsLabel} onKeyDown={onKey}>
        {TW_KINDS.map((x, i) => (
          <button key={x.id} type="button" role="tab" id={`tw-tab-${x.id}`} aria-controls="tw-kind-panel"
            aria-selected={i === active} tabIndex={i === active ? 0 : -1}
            ref={el => { tabs.current[i] = el }}
            className={`tw-tab${i === active ? ' is-on' : ''}`} data-testid="tw-tab" data-kind={x.id}
            onClick={() => setActive(i)}>
            <span className="tw-tab__n" aria-hidden="true">{i + 1}</span>
            <span className="tw-tab__txt">
              <span className="tw-tab__ar" lang="ar" dir="rtl">{x.ar}</span>
              {!rtl && <span className="tw-tab__nm">{t.kinds[x.id].name}</span>}
            </span>
          </button>
        ))}
      </div>

      <div className="ui-card tw-panel" role="tabpanel" id="tw-kind-panel" aria-labelledby={`tw-tab-${k.id}`}
        data-testid="tw-kind-panel" data-kind={k.id} tabIndex={0}>
        <div key={k.id} className="tw-panel__in">
          <header className="tw-panel__head">
            <h3 className="tw-panel__h">{kt.name}</h3>
            <p className="tw-panel__short">{kt.short}</p>
          </header>
          <div className="tw-panel__grid">
            <section className="tw-block">
              <h4 className="tw-block__h"><Icon name="info" size={16} /> {t.lbl.def}</h4>
              <p>{kt.def}</p>
              <h4 className="tw-block__h"><Icon name="list" size={16} /> {t.lbl.inc}</h4>
              <ul className="tw-inc">{kt.inc.map(x => <li key={x}>{x}</li>)}</ul>
            </section>
            <section className="tw-block tw-block--opp" data-testid="tw-opp">
              <h4 className="tw-block__h"><Icon name="shield" size={16} /> {t.lbl.opp}</h4>
              <p>{kt.opp}</p>
              <h4 className="tw-block__h"><Icon name="learn" size={16} /> {t.lbl.note}</h4>
              <p>{kt.note}</p>
            </section>
          </div>
          <h4 className="tw-block__h tw-block__h--ev"><Icon name="quran" size={16} /> {t.lbl.ev}</h4>
          <div className="tw-ayahs">
            {k.refs.map(r => <TwAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
          </div>
          <p className="tw-gloss">
            <span className="tw-gloss__lbl">{t.lbl.gloss}:</span>
            {k.gloss.map(g => {
              const href = pathFor('glossary', lang, g)
              return (
                <a key={g} href={href} className="ui-chip tw-chip" data-testid="tw-gloss-link"
                  onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>{t.gloss[g]}</a>
              )
            })}
          </p>
          <TwSources items={srcList(k.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
