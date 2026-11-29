// ═══════════════════════════════════════════════════════
// /sebil — interaktiv kəsik: «Suyu aç», su/şərbət seçimi, hissə düymələri və izah paneli.
// • Prerender = ilk render: su bağlı, birinci hissə seçilib, «su» seçilib. Azaldılmış hərəkət mount-dan sonra
//   yoxlanır (yalnız qeyd mətni üçün; şəklin statik olmasını CSS özü təmin edir).
// • Status (role=status) suyun vəziyyətini elan edir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import SebilArt from './SebilArt'
import SbSources from './SbSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { SB_PARTS, srcList } from './sebilData'

const ORDER = SB_PARTS.map(p => p.id)

export default function SebilExplore({ t }) {
  const [sel, setSel] = useState(ORDER[0])
  const [flow, setFlow] = useState(false)
  const [sherbet, setSherbet] = useState(false)
  const [reduced, setReduced] = useState(false)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const part = SB_PARTS.find(p => p.id === sel)
  const pt = t.parts[sel]

  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }
  const status = !flow ? t.statusOff : sherbet ? t.statusSherbet : t.statusOn

  return (
    <div className="sb-explore">
      <figure className="ui-card sb-stage" data-testid="sb-art" data-flow={flow ? 'on' : 'off'} data-drink={sherbet ? 'sherbet' : 'water'}>
        <div className="sb-controls">
          <button type="button" className={`ui-btn ${flow ? 'ui-btn--secondary' : 'ui-btn--primary'} sb-flowbtn`}
            aria-pressed={flow} onClick={() => setFlow(f => !f)} data-testid="sb-flow">
            <Icon name={flow ? 'stop' : 'drop'} size={18} /> {flow ? t.flowOff : t.flowOn}
          </button>
          <div className="ui-segmented sb-drink-seg" role="group" aria-label={t.drinkLabel}>
            <button type="button" aria-pressed={!sherbet} onClick={() => setSherbet(false)} data-testid="sb-drink-water">{t.water}</button>
            <button type="button" aria-pressed={sherbet} onClick={() => setSherbet(true)} data-testid="sb-drink-sherbet">{t.sherbet}</button>
          </div>
        </div>
        <div className="sb-stage__art">
          <SebilArt sel={sel} onPick={pickFromArt} order={ORDER} flow={flow} sherbet={sherbet} />
        </div>
        <p className="sb-status" role="status" data-testid="sb-status">{status}</p>
        <figcaption className="sb-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="sb-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="sb-side">
        <h2 id="sb-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
        <div className="sb-chips" role="group" aria-labelledby="sb-parts-h">
          {SB_PARTS.map((p, i) => (
            <button key={p.id} type="button" className="sb-chip" aria-pressed={sel === p.id} aria-controls="sb-panel"
              onClick={() => setSel(p.id)} data-testid="sb-chip" data-part={p.id}>
              <span className="sb-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[p.id].name}
            </button>
          ))}
        </div>
        <div id="sb-panel" ref={panelRef} className="ui-card sb-panel" data-testid="sb-panel" data-part={sel}>
          <div aria-live="polite">
            <p className="sb-panel__step">{t.partOf(ORDER.indexOf(sel) + 1, ORDER.length)}</p>
            <h3 className="sb-panel__h">{pt.name}</h3>
            <p>{pt.text}</p>
            {pt.note && <p className="sb-panel__note">{pt.note}</p>}
          </div>
          <SbSources items={srcList(part.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
