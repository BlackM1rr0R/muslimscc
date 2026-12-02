// ═══════════════════════════════════════════════════════
// /cordoba-mosque — sütunlar arasında gəzinti: səhifə sürüşdükcə irəli, üfüqi sürüşdürmə / düymə ilə baxışı döndərmək.
// Mərhələ düymələri zalı böyüdür (TDV: 12 → 20 → 32 tağ gözü, 11 → 19 nef). Planda yer nöqtə ilə.
// • Klaviatura: səhnə qabında ↑ / ↓ irəli-geri, ← / → baxış. Prerender = ilk render: birinci mərhələ, giriş, SVG.
// ═══════════════════════════════════════════════════════
import { useCallback, useState } from 'react'
import Icon from '../Icon'
import Stage3D from '../space3d/Stage3D'
import S3Sources from '../space3d/S3Sources'
import useScrollProgress from '../space3d/useScrollProgress'
import { ArchesSvg, CordobaPlan } from './CordobaArt'
import { CB_PHASES, columnCount, srcList } from './cordobaData'

const load = () => import('./cordobaScene')
const norm = (a) => ((a + 540) % 360) - 180

export default function CordobaExplore({ t }) {
  const { wrapRef, stickRef, p, setP } = useScrollProgress()
  const [phase, setPhase] = useState(0)
  const [yaw, setYaw] = useState(0)
  const ph = CB_PHASES[phase], x = t.phases[ph.id]
  const turn = useCallback((d) => setYaw(a => norm(a + d)), [])
  const walk = (d) => setP(p + d, true)
  const onKey = (e) => {
    const k = { ArrowUp: () => walk(0.06), ArrowDown: () => walk(-0.06), ArrowLeft: () => turn(15), ArrowRight: () => turn(-15) }[e.key]
    if (k) { e.preventDefault(); k() }
  }
  const pct = Math.round(p * 100)
  return (
    <>
    <div className="s3-scroll s3-scroll--cb" ref={wrapRef} data-testid="cb-scroll">
      <figure className="ui-card s3-panel" ref={stickRef} data-testid="cb-explore" data-phase={ph.id} data-yaw={yaw}>
        <div className="s3-focus" tabIndex={0} role="group" aria-label={t.stageLabel} onKeyDown={onKey} data-testid="cb-keys">
          <Stage3D load={load} params={{ p, phase, yaw, onYaw: turn }} testId="cb-stage"><ArchesSvg label={t.artLabel} /></Stage3D>
        </div>
        <div className="cb-under">
          <CordobaPlan phase={phase} pos={p} label={t.planLabel(x.name)} />
          <div className="cb-ctrl">
            <div className="s3-seg" role="group" aria-label={t.phaseLabel}>
              {CB_PHASES.map((f, k) => <button key={f.id} type="button" className="s3-chip" aria-pressed={k === phase} onClick={() => setPhase(k)} data-testid="cb-phase" data-phase={f.id}>{t.phases[f.id].name}</button>)}
            </div>
            <label className="s3-label"><span>{t.walk}</span>
              <input className="s3-range" type="range" min="0" max="100" step="1" value={pct} onChange={(e) => setP(Number(e.target.value) / 100)} aria-valuetext={t.walked(pct)} data-testid="cb-range" />
            </label>
            <div className="s3-btns">
              <span className="s3-pair" dir="ltr">
                <button type="button" className="s3-btn" onClick={() => turn(30)} aria-label={t.left} data-testid="cb-left"><Icon name="chevronLeft" size={18} /></button>
                <button type="button" className="s3-btn" onClick={() => turn(-30)} aria-label={t.right} data-testid="cb-right"><Icon name="chevron" size={18} /></button>
              </span>
              <button type="button" className="s3-btn s3-btn--text" onClick={() => setYaw(0)} data-testid="cb-ahead">{t.ahead}</button>
            </div>
          </div>
        </div>
        <div className="s3-panel__text" aria-live="polite" data-testid="cb-text">
          <h3 className="s3-panel__h">{x.name} · <span className="ui-num">{ph.year}</span></h3>
          <p>{x.text} {t.modelCols(columnCount(ph))}</p>
          <S3Sources items={srcList(ph.src)} title={t.sources} />
        </div>
      </figure>
    </div>
    <p className="s3-cap"><small>{t.schematic}</small></p>
    </>
  )
}
