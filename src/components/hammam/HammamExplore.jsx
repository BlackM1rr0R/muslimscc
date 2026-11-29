// ═══════════════════════════════════════════════════════
// /hammam — interaktiv kəsik: «Külhanı yandır», hissə düymələri və izah paneli.
// • Prerender = ilk render: külhan sönük, birinci hissə (külhan) seçilib. Azaldılmış hərəkət mount-dan sonra
//   yoxlanır (yalnız qeyd mətni üçün; şəklin statik olmasını CSS özü təmin edir).
// • Status (role=status) istiliyin vəziyyətini elan edir — həmişə mətnlidir; boş role=alert yoxdur.
// • Termin (külhan, camekân …) türkcədir — <bdi lang="tr">.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import HammamArt from './HammamArt'
import HmSources from './HmSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { HM_PARTS, srcList } from './hammamData'

const ORDER = HM_PARTS.map(p => p.id)

export default function HammamExplore({ t }) {
  const [sel, setSel] = useState(ORDER[0])
  const [lit, setLit] = useState(false)
  const [reduced, setReduced] = useState(false)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const part = HM_PARTS.find(p => p.id === sel)
  const pt = t.parts[sel]

  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }

  return (
    <div className="hm-explore">
      <figure className="ui-card hm-stage" data-testid="hm-art" data-lit={lit ? 'on' : 'off'}>
        <div className="hm-controls">
          <button type="button" className={`ui-btn ${lit ? 'ui-btn--secondary' : 'ui-btn--primary'} hm-litbtn`}
            aria-pressed={lit} onClick={() => setLit(v => !v)} data-testid="hm-light">
            <Icon name={lit ? 'stop' : 'bolt'} size={18} /> {lit ? t.lightOff : t.lightOn}
          </button>
        </div>
        <div className="hm-stage__art">
          <HammamArt sel={sel} onPick={pickFromArt} order={ORDER} lit={lit} t={t} />
        </div>
        <p className="hm-status" role="status" data-testid="hm-status">{lit ? t.statusOn : t.statusOff}</p>
        <figcaption className="hm-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="hm-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="hm-side">
        <h2 id="hm-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
        <div className="hm-chips" role="group" aria-labelledby="hm-parts-h">
          {HM_PARTS.map((p, i) => (
            <button key={p.id} type="button" className="hm-chip" aria-pressed={sel === p.id} aria-controls="hm-panel"
              onClick={() => setSel(p.id)} data-testid="hm-chip" data-part={p.id}>
              <span className="hm-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[p.id].name}
            </button>
          ))}
        </div>
        <div id="hm-panel" ref={panelRef} className="ui-card hm-panel" data-testid="hm-panel" data-part={sel}>
          <div aria-live="polite">
            <p className="hm-panel__step">{t.partOf(ORDER.indexOf(sel) + 1, ORDER.length)}</p>
            <h3 className="hm-panel__h">{pt.name}</h3>
            <p className="hm-term">{t.termLabel}: <bdi lang="tr">{part.term}</bdi></p>
            <p>{pt.text}</p>
            {pt.note && <p className="hm-panel__note">{pt.note}</p>}
          </div>
          <HmSources items={srcList(part.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
