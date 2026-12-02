// ═══════════════════════════════════════════════════════
// /universe-to-kaaba — sürüşmə ilə fasiləsiz yaxınlaşma: kainat → qalaktika → Günəş sistemi → Yer → Ərəbistan →
// Məkkə → Kəbə. Səhnə ekrana yapışır (sticky), səhifə sürüşdükcə u ∈ [0, 6] artır; sürgü, düymələr və oxlar eyni işi görür.
// • Hərəkət azaldılıbsa / alçaq ekranda qab hündür deyil (CSS): sürgü birbaşa dəyişir, SVG göstərilir.
// • Prerender = ilk render: kainat pilləsi, SVG.
// ═══════════════════════════════════════════════════════
import { useLang } from '../../contexts/LangContext'
import Icon from '../Icon'
import Stage3D from '../space3d/Stage3D'
import S3Sources from '../space3d/S3Sources'
import useScrollProgress from '../space3d/useScrollProgress'
import useCurrentInView from '../space3d/useCurrentInView'
import { num } from '../space3d/num'
import UvFallback from './UvFallback'
import { UV_SRC, UV_STAGES, UV_LAST, stageAt, widthAt, widthUnit } from './uvData'

const load = () => import('./universeScene')

export default function UniverseExplore({ t }) {
  const { lang } = useLang()
  const { wrapRef, stickRef, p, setP } = useScrollProgress()
  const u = p * UV_LAST
  const i = stageAt(u), st = UV_STAGES[i], x = t.stages[st.id]
  const stepsRef = useCurrentInView(i)
  const wu = widthUnit(widthAt(u))
  const scale = t.w[wu.unit](num(wu.n, lang))
  const go = (n) => setP(Math.min(UV_LAST, Math.max(0, n)) / UV_LAST, true)
  return (
    <>
    <div className="s3-scroll s3-scroll--uv" ref={wrapRef} data-testid="uv-scroll">
      <figure className="ui-card s3-panel" ref={stickRef} data-testid="uv-explore" data-stage={st.id}>
        <Stage3D load={load} params={{ u }} testId="uv-stage"><UvFallback id={st.id} label={`${x.name}. ${x.text}`} /></Stage3D>
        <div className="s3-readout"><Icon name="search" size={16} /> <span data-testid="uv-scale">{scale}</span></div>
        <input className="s3-range" type="range" min="0" max={UV_LAST} step="0.02" value={u} onChange={(e) => setP(Number(e.target.value) / UV_LAST)}
          aria-label={t.slider} aria-valuetext={`${x.name} — ${scale}`} data-testid="uv-range" />
        <ol className="s3-steps" ref={stepsRef}>
          {UV_STAGES.map((s, k) => (
            <li key={s.id}><button type="button" className="s3-chip" aria-current={k === i ? 'step' : undefined} onClick={() => go(k)} data-testid="uv-step" data-stage={s.id}>{t.stages[s.id].name}</button></li>
          ))}
        </ol>
        <div className="s3-panel__text" aria-live="polite" data-testid="uv-text">
          <h3 className="s3-panel__h">{x.name}</h3>
          <p>{x.text}</p>
          <S3Sources items={st.src.map(id => UV_SRC[id])} title={t.sources} />
        </div>
      </figure>
    </div>
    <p className="s3-cap"><small>{t.schematic}</small></p>
    </>
  )
}
