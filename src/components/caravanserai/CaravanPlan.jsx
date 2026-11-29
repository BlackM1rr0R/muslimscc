// ═══════════════════════════════════════════════════════
// /caravanserai — plan: iki sxem (Selcuqlu sultan hanı / Səfəvi dörd eyvanlı), hissə düymələri və izah paneli.
// • Prerender = ilk render: Selcuqlu sxemi, birinci hissə (baş qapı).
// • Sxem dəyişəndə seçim həmin sxemin birinci hissəsinə qayıdır. Panel aria-live ilə elan olunur; boş role=alert yoxdur.
// • Şəkil aria-hidden — klaviatura yolu düymələrdir; şəkildə toxunma da hissəni seçir.
// ═══════════════════════════════════════════════════════
import { useRef, useState } from 'react'
import PlanArt from './PlanArt'
import CvSources from './CvSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { CV_PLANS, CV_VARIANTS, srcList } from './caravanData'

export default function CaravanPlan({ t }) {
  const [variant, setVariant] = useState(CV_VARIANTS[0])
  const parts = CV_PLANS[variant]
  const order = parts.map(p => p.id)
  const [sel, setSel] = useState(order[0])
  const panelRef = useRef(null)
  const cur = parts.find(p => p.id === sel) || parts[0]
  const pt = t.plan[variant][cur.id]

  const pickVariant = (v) => { setVariant(v); setSel(CV_PLANS[v][0].id) }
  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }

  return (
    <div className="cv-planwrap" data-testid="cv-plan" data-variant={variant}>
      <figure className="ui-card cv-stage">
        <div className="ui-segmented cv-variant" role="group" aria-label={t.variantLabel}>
          {CV_VARIANTS.map(v => (
            <button key={v} type="button" aria-pressed={variant === v} onClick={() => pickVariant(v)} data-testid="cv-variant" data-variant={v}>
              {t.variants[v]}
            </button>
          ))}
        </div>
        <div className="cv-stage__art">
          <PlanArt variant={variant} sel={cur.id} onPick={pickFromArt} order={order} />
        </div>
        <figcaption className="cv-stage__cap">
          <span className="ui-sr-only">{t.planLabel[variant]}. </span>
          <small>{t.planLead}</small>
        </figcaption>
      </figure>

      <div className="cv-side">
        <div className="cv-chips" role="group" aria-labelledby="cv-plan-h">
          {parts.map((p, i) => (
            <button key={`${variant}-${p.id}`} type="button" className="cv-chip" aria-pressed={cur.id === p.id} aria-controls="cv-plan-panel"
              onClick={() => setSel(p.id)} data-testid="cv-part" data-part={p.id}>
              <span className="cv-chip__n" aria-hidden="true">{i + 1}</span> {t.plan[variant][p.id].name}
            </button>
          ))}
        </div>
        <div id="cv-plan-panel" ref={panelRef} className="ui-card cv-panel" data-testid="cv-plan-panel" data-part={cur.id}>
          <div aria-live="polite">
            <p className="cv-panel__step">{t.partOf(order.indexOf(cur.id) + 1, order.length)}</p>
            <h3 className="cv-panel__h">{pt.name}</h3>
            <p>{pt.text}</p>
          </div>
          <CvSources items={srcList(cur.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
