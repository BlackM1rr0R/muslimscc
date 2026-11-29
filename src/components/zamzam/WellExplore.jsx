// ═══════════════════════════════════════════════════════
// /zamzam — interaktiv kəsik: «Nasosu işə sal», hissə/lay düymələri və izah paneli.
// • Nasosun vəziyyəti səhifədədir (pump, setPump) — paylama sxemi də ondan asılıdır.
// • Prerender = ilk render: nasos dayanıb, birinci hissə seçilib. Azaldılmış hərəkət mount-dan sonra
//   yoxlanır (yalnız qeyd mətni üçün; şəklin statik olmasını CSS özü təmin edir).
// • Status (role=status) nasosun vəziyyətini elan edir; boş role=alert yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import WellArt from './WellArt'
import ZzSources from './ZzSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { ZZ_PARTS, srcList } from './zamzamData'

const ORDER = ZZ_PARTS.map(p => p.id)

export default function WellExplore({ t, lang, pump, setPump }) {
  const [sel, setSel] = useState(ORDER[0])
  const [reduced, setReduced] = useState(false)
  const panelRef = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  const part = ZZ_PARTS.find(p => p.id === sel)
  const pt = t.parts[sel]

  // Şəkildə toxunma: hissəni seç; telefonda panel şəklin altındadır — görünmürsə ona sürüşdür
  const pickFromArt = (id) => {
    setSel(id)
    const el = panelRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight - 80) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }

  return (
    <div className="zz-explore">
      <figure className="ui-card zz-stage" data-testid="zz-art" data-pump={pump ? 'on' : 'off'}>
        <div className="zz-controls">
          <button type="button" className={`ui-btn ${pump ? 'ui-btn--secondary' : 'ui-btn--primary'} zz-pumpbtn`}
            aria-pressed={pump} onClick={() => setPump(p => !p)} data-testid="zz-pump">
            <Icon name={pump ? 'stop' : 'drop'} size={18} /> {pump ? t.pumpOff : t.pumpOn}
          </button>
        </div>
        <div className="zz-stage__art">
          <WellArt sel={sel} onPick={pickFromArt} order={ORDER} pump={pump} lang={lang} t={t} />
        </div>
        <p className="zz-status" role="status" data-testid="zz-status">{pump ? t.statusOn : t.statusOff}</p>
        <figcaption className="zz-stage__cap">
          <span className="ui-sr-only">{t.artLabel}. </span>
          <small>{t.schematic}</small>
          <small>{t.depthNote}</small>
          {reduced && <small data-testid="zz-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="zz-side">
        <h2 id="zz-parts-h" className="ui-title ui-title--sm">{t.partsTitle}</h2>
        <div className="zz-chips" role="group" aria-labelledby="zz-parts-h">
          {ZZ_PARTS.map((p, i) => (
            <button key={p.id} type="button" className="zz-chip" aria-pressed={sel === p.id} aria-controls="zz-panel"
              onClick={() => setSel(p.id)} data-testid="zz-chip" data-part={p.id}>
              <span className="zz-chip__n" aria-hidden="true">{i + 1}</span> {t.parts[p.id].name}
            </button>
          ))}
        </div>
        <div id="zz-panel" ref={panelRef} className="ui-card zz-panel" data-testid="zz-panel" data-part={sel}>
          <div aria-live="polite">
            <p className="zz-panel__step">{t.partOf(ORDER.indexOf(sel) + 1, ORDER.length)}</p>
            <h3 className="zz-panel__h">{pt.name}</h3>
            {part.history && <p className="zz-badge" data-testid="zz-historical"><Icon name="books" size={14} /> {t.historical}</p>}
            <p>{pt.text}</p>
            {pt.note && <p className="zz-panel__note">{pt.note}</p>}
          </div>
          <ZzSources items={srcList(part.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
