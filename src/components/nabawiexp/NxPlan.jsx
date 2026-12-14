// ═══════════════════════════════════════════════════════
// /nabawi-expansions — «Dövrbədövr böyüyən plan»: zaman sürgüsü (input range, aria-valuetext), «Əvvəlki /
// Oynat / Növbəti», dövr düymələri (aria-pressed), izah paneli (aria-live), status (role=status).
// • Plan SXEMATİKDİR: forma sahəyə uyğundur (nxData.js); kamera hər dövrdə yeni sahəni kadra sığdırır
//   (yalnız transform keçidi; azaldılmış hərəkətdə ani).
// • İşarələr: 1 — Hücrə (yalnız mövqe nöqtəsi; günbəz çəkilmir, foto yoxdur), 2 — minbər, 3 — Rövzə.
// • Prerender = ilk render: 1-ci dövr (Peyğəmbərin ﷺ məscidi), oynatma dayanıb.
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../Icon'
import NxSources from './NxSources'
import { reducedMotion } from '../kiswa/useArtPlay'
import { NX_ERAS, NX_MARKS, VIEW, frameFor, scaleBar, eraIndex, hujrahInside, fmtNum, srcList } from './nxData'

const N = NX_ERAS.length
const { W, H } = VIEW
const STEP_MS = 2200

const d = (poly) => `M${poly.map(([x, y]) => `${x} ${y}`).join('L')}Z`

export default function NxPlan({ t, lang }) {
  const [i, setI] = useState(0)
  const [play, setPlay] = useState(false)
  const [reduced, setReduced] = useState(false)
  const uid = useId()
  const timer = useRef(null)
  useEffect(() => { setReduced(reducedMotion()) }, [])
  useEffect(() => {
    if (!play) return undefined
    timer.current = setInterval(() => {
      setI(x => {
        if (x >= N - 1) { setPlay(false); return x }
        return x + 1
      })
    }, STEP_MS)
    return () => clearInterval(timer.current)
  }, [play])

  const e = NX_ERAS[i]
  const et = t.eras[e.id]
  const { s, tx, ty } = frameFor(i)
  const L = scaleBar(s)
  const r = 7 / s
  // uzaq kadrda (1 m < 1 px) işarələr üst-üstə düşür — yalnız Hücrə nöqtəsi qalır
  const crowded = s < 1
  const status = `${t.eraOf(i + 1, N)} — ${et.name} (${et.when})`
  const valueText = `${et.name}, ${et.when}`
  const set = (v) => { setPlay(false); setI(Math.max(0, Math.min(N - 1, v))) }
  const togglePlay = () => {
    if (play) { setPlay(false); return }
    if (i >= N - 1) setI(0)
    setPlay(true)
  }
  const showMinbar = i >= eraIndex(NX_MARKS.minbar.from)
  const inside = hujrahInside(i)
  const times = Math.round(e.area / NX_ERAS[0].area)

  return (
    <div className="nx-build">
      <figure className="ui-card nx-stage" data-testid="nx-art" data-era={e.id} data-i={i}>
        <div className="nx-stage__art">
          <svg className="nx-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.planLabel(et.name)} dir="ltr" data-testid="nx-svg">
            <defs>
              <pattern id={`nx-hatch-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" className="nx-hatch" />
              </pattern>
            </defs>
            <rect className="nx-bg" width={W} height={H} rx="14" />
            <g className="nx-zoom" style={{ transform: `matrix(${s},0,0,${s},${tx},${ty})` }}>
              {e.extra && (
                <path className={`nx-extra nx-extra--${e.extra.kind}`} d={d(e.extra.poly)} fill={`url(#nx-hatch-${uid})`}
                  vectorEffect="non-scaling-stroke" data-testid="nx-extra" />
              )}
              <path key={e.id} className="nx-cur" d={d(e.poly)} vectorEffect="non-scaling-stroke" data-testid="nx-cur" />
              {/* əvvəlki dövrlərin konturları cari sahənin üstündə (dolğu onları örtməsin) */}
              {NX_ERAS.slice(0, i).map((o, j) => (
                <path key={o.id} className="nx-old" d={d(o.poly)} vectorEffect="non-scaling-stroke" style={{ opacity: 0.45 + (0.5 * (j + 1)) / (i + 1) }} />
              ))}
              {showMinbar && (
                <path className="nx-rawdah" d={d(NX_MARKS.rawdah.poly)} vectorEffect="non-scaling-stroke" data-testid="nx-rawdah" />
              )}
              <g className={`nx-mark nx-mark--hujrah${inside ? ' is-in' : ''}`} data-testid="nx-hujrah" data-inside={inside ? 'yes' : 'no'}>
                <circle cx={NX_MARKS.hujrah.x} cy={NX_MARKS.hujrah.y} r={r} vectorEffect="non-scaling-stroke" />
                <text x={NX_MARKS.hujrah.x} y={NX_MARKS.hujrah.y} fontSize={r * 1.3} dy={r * 0.45} textAnchor="middle">1</text>
              </g>
              {showMinbar && !crowded && (
                <g className="nx-mark nx-mark--minbar" data-testid="nx-minbar">
                  <circle cx={NX_MARKS.minbar.x} cy={NX_MARKS.minbar.y} r={r} vectorEffect="non-scaling-stroke" />
                  <text x={NX_MARKS.minbar.x} y={NX_MARKS.minbar.y} fontSize={r * 1.3} dy={r * 0.45} textAnchor="middle">2</text>
                </g>
              )}
              {showMinbar && !crowded && (
                <g className="nx-mark nx-mark--rawdah">
                  <circle cx={-11} cy={-7.5} r={r} vectorEffect="non-scaling-stroke" />
                  <text x={-11} y={-7.5} fontSize={r * 1.3} dy={r * 0.45} textAnchor="middle">3</text>
                </g>
              )}
            </g>
            <g className="nx-north" transform={`translate(${W - 26},30)`} aria-hidden="true">
              <path d="M0 -14L6 4L0 0L-6 4Z" /><text y="18" textAnchor="middle">{t.north}</text>
            </g>
            <g className="nx-scale" transform={`translate(16,${H - 18})`} aria-hidden="true">
              <line x1="0" y1="0" x2={s * L} y2="0" />
              <line x1="0" y1="-4" x2="0" y2="4" /><line x1={s * L} y1="-4" x2={s * L} y2="4" />
              <text x={s * L + 6} y="4">{L} {t.unit}</text>
            </g>
          </svg>
        </div>

        <div className="nx-slider">
          <label htmlFor={`nx-range-${uid}`} className="nx-slider__lbl">{t.sliderLabel}</label>
          <input id={`nx-range-${uid}`} type="range" min="0" max={N - 1} step="1" value={i}
            onChange={(ev) => set(Number(ev.target.value))} aria-valuetext={valueText} data-testid="nx-range" />
          <div className="nx-slider__ends" aria-hidden="true"><span>{t.eras[NX_ERAS[0].id].when}</span><span>{t.eras[NX_ERAS[N - 1].id].when}</span></div>
        </div>
        <div className="nx-ctrl">
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" aria-disabled={i === 0} onClick={() => set(i - 1)} data-testid="nx-prev">
            <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
          </button>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" aria-pressed={play} onClick={togglePlay} data-testid="nx-play">
            <Icon name={play ? 'pause' : 'play'} size={16} /> {play ? t.pause : t.play}
          </button>
          <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" aria-disabled={i === N - 1} onClick={() => set(i + 1)} data-testid="nx-next">
            {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
          </button>
        </div>
        <p className="nx-status" role="status" data-testid="nx-status">{status}</p>
        <figcaption className="nx-stage__cap">
          <ul className="nx-legend">
            <li><span className="nx-key nx-key--cur" aria-hidden="true" /> {t.legendCur}</li>
            <li><span className="nx-key nx-key--old" aria-hidden="true" /> {t.legendOld}</li>
            <li><span className="nx-key nx-key--n" aria-hidden="true">1</span> {inside ? t.hujrahIn : t.hujrahOut}</li>
            <li><span className="nx-key nx-key--n" aria-hidden="true">2</span> {t.minbar}</li>
            <li><span className="nx-key nx-key--n" aria-hidden="true">3</span> {t.rawdah}</li>
          </ul>
          <small>{t.schematic}</small>
          {reduced && <small data-testid="nx-reduced">{t.reduced}</small>}
        </figcaption>
      </figure>

      <div className="nx-side">
        <h2 id="nx-plan-h" className="ui-title ui-title--sm">{t.planTitle}</h2>
        <ol className="nx-eras" aria-label={t.erasLabel}>
          {NX_ERAS.map((o, j) => (
            <li key={o.id} className={`nx-eras__item${j < i ? ' is-done' : ''}${j === i ? ' is-on' : ''}`}>
              <button type="button" className="nx-era" aria-pressed={j === i} aria-controls="nx-panel"
                onClick={() => set(j)} data-testid="nx-era" data-era={o.id}>
                <span className="nx-era__n" aria-hidden="true">{j + 1}</span>
                <span className="nx-era__txt"><b>{t.eras[o.id].name}</b><small>{t.eras[o.id].when}{t.eras[o.id].nameNote ? ` · ${t.eras[o.id].nameNote}` : ''}</small></span>
              </button>
            </li>
          ))}
        </ol>
        <div id="nx-panel" className="ui-card nx-panel" data-testid="nx-panel" data-era={e.id}>
          <div aria-live="polite">
            <p className="nx-panel__step">{t.eraOf(i + 1, N)} · {et.when}{et.nameNote ? ` · ${et.nameNote}` : ''}</p>
            <h3 className="nx-panel__h">{et.name}</h3>
            <p className="nx-area" data-testid="nx-area">
              <span className="nx-area__n">{t.area(fmtNum(e.area, lang))}</span>
              {e.areaAlt && <span className="nx-area__alt"> {t.areaAlt(fmtNum(e.areaAlt, lang))}</span>}
              {e.extra && <span className="nx-area__alt"> {t.extra[e.extra.kind](fmtNum(e.extra.area, lang))}</span>}
            </p>
            {i > 0 && times >= 2 && <p className="nx-times">{t.times(times)}</p>}
            <p>{et.text}</p>
          </div>
          <NxSources items={srcList(e.src)} title={t.sources} />
        </div>
      </div>
    </div>
  )
}
