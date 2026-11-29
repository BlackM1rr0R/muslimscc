// ═══════════════════════════════════════════════════════
// /minbar — «Minbərə pillə-pillə çıxın»: forma seçimi (Peyğəmbərin ﷺ minbəri / Kutubiyyə / Osmanlı),
// «Bir pillə yuxarı / aşağı» (aria-disabled — fokus düymədə qalır), hissə düymələri (aria-pressed) —
// düymə nişançını həmin hissənin pilləsinə aparır; izah paneli aria-live ilə, status role=status ilə.
// • Prerender = ilk render: Osmanlı forması, pillə 0 (minbərin önü), birinci hissə.
// • Azaldılmış hərəkət mount-dan sonra yoxlanır (yalnız qeyd üçün; nişançının keçidini CSS söndürür).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import MinbarArt from './MinbarArt'
import MbSources from './MbSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { MB_FORMS, partAt, srcList } from './minbarData'

const DEFAULT = 'ottoman'

export default function MinbarClimb({ t }) {
  const [formId, setFormId] = useState(DEFAULT)
  const [k, setK] = useState(0)
  const [reduced, setReduced] = useState(false)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const form = MB_FORMS.find(f => f.id === formId)
  const part = partAt(form, k)
  const pt = t.parts[formId][part.id]
  const ft = t.forms[formId]
  const where = k === 0 ? t.atFloor : t.stepOf(k, form.steps)
  const status = `${where} — ${pt.name}`

  const chooseForm = (id) => { setFormId(id); setK(0) }
  const pickPart = (id) => {
    const p = form.parts.find(x => x.id === id)
    if (p) setK(p.at)
  }
  const pickFromArt = (id) => {
    pickPart(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }

  return (
    <div className="mb-climb">
      <figure className="ui-card mb-stage" data-testid="mb-art" data-form={formId} data-k={k} data-part={part.id}>
        <div className="ui-segmented mb-form-seg" role="group" aria-label={t.formLabel}>
          {MB_FORMS.map(f => (
            <button key={f.id} type="button" aria-pressed={formId === f.id} onClick={() => chooseForm(f.id)}
              data-testid="mb-form" data-form={f.id}>{t.forms[f.id].name}</button>
          ))}
        </div>
        <div className="mb-stage__art">
          <MinbarArt form={formId} k={k} sel={part.id} onPick={pickFromArt} />
        </div>
        <div className="mb-climbnav">
          <button type="button" className="ui-btn ui-btn--secondary mb-climbnav__btn" aria-disabled={k === 0}
            onClick={() => setK(x => Math.max(0, x - 1))} data-testid="mb-down">
            <Icon name="arrowDown" size={18} /> {t.down}
          </button>
          <button type="button" className="ui-btn ui-btn--primary mb-climbnav__btn" aria-disabled={k === form.steps}
            onClick={() => setK(x => Math.min(form.steps, x + 1))} data-testid="mb-up">
            <Icon name="arrowUp" size={18} /> {t.up}
          </button>
        </div>
        <p className="mb-status" role="status" data-testid="mb-status">{status}</p>
        <figcaption className="mb-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="mb-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="mb-side">
        <h2 id="mb-climb-h" className="ui-title ui-title--sm">{t.climbTitle}</h2>
        <div className="ui-card ui-card--sunken mb-formcard" data-testid="mb-formcard" data-form={formId}>
          <h3 className="mb-panel__h">{ft.name}</h3>
          <p>{ft.text}</p>
          <MbSources items={srcList(form.src)} title={t.sources} />
        </div>
        <div className="mb-chips" role="group" aria-label={t.partsLabel}>
          {form.parts.map((p, i) => (
            <button key={p.id} type="button" className="mb-chip" aria-pressed={part.id === p.id} aria-controls="mb-panel"
              onClick={() => pickPart(p.id)} data-testid="mb-chip" data-part={p.id}>
              <span className="mb-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[formId][p.id].name}
            </button>
          ))}
        </div>
        <div id="mb-panel" ref={panelRef} className="ui-card mb-panel" data-testid="mb-panel" data-part={part.id}>
          <div aria-live="polite">
            <p className="mb-panel__step">{where}</p>
            <h3 className="mb-panel__h">{pt.name}</h3>
            <p>{pt.text}</p>
            {pt.note && <p className="mb-panel__note">{pt.note}</p>}
          </div>
          <MbSources items={srcList(form.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
