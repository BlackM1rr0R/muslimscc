// ═══════════════════════════════════════════════════════
// «Quyudan iki məscidə» — paylama sxemi (/zamzam), addım-addım (zamzamData.ZZ_SUPPLY).
// • Quyu → yeraltı boru (5 km) → Kudai təmizləmə → Kudai anbarı → Məscidül-Həram; Kudai → sisternlər → Mədinə.
// • Sxem coğrafi xəritə DEYİL (mətndə deyilir). Şəkil aria-hidden; klaviatura yolu — addım düymələri.
// • Addım düymələri (aria-pressed) + «Əvvəlki/Növbəti» (aria-disabled — fokus düymədə qalır); panel aria-live.
// • pump=true: borularda su (bir dəfə çəkilir) və axın ştrixləri — sonsuz, YALNIZ transform. Azaldılmış hərəkətdə statik.
//   Prerender = ilk render: birinci addım, nasos dayanıb.
// ═══════════════════════════════════════════════════════
import { useId, useState } from 'react'
import Icon from '../Icon'
import ZzSources from './ZzSources'
import { ZZ_SUPPLY, NODES, SEGMENTS, srcList } from './zamzamData'

function Seg({ s, uid, i }) {
  const horiz = s.y0 === s.y1
  const dir = horiz ? (s.x1 > s.x0 ? 'x' : 'nx') : (s.y1 < s.y0 ? 'up' : 'down')
  const x = Math.min(s.x0, s.x1), y = Math.min(s.y0, s.y1)
  const w = horiz ? Math.abs(s.x1 - s.x0) : 8, h = horiz ? 8 : Math.abs(s.y1 - s.y0)
  const cx = horiz ? x : x - 4, cy = horiz ? y - 4 : y
  const dash = horiz ? `M${x - 20} ${s.y0} H${x + w + 20}` : `M${s.x0} ${y - 20} V${y + h + 20}`
  return (
    <>
      <path d={`M${s.x0} ${s.y0} L${s.x1} ${s.y1}`} className="zz-pipe zz-pipe--thin" />
      <path d={`M${s.x0} ${s.y0} L${s.x1} ${s.y1}`} pathLength="1" className="zz-wline" style={{ '--d': s.d }} />
      <clipPath id={`sg${uid}${i}`}><rect x={cx} y={cy} width={w || 8} height={h || 8} /></clipPath>
      <g clipPath={`url(#sg${uid}${i})`}>
        <g className={`zz-run zz-run--${dir}`} style={{ '--d': s.d + 0.8 }}><path d={dash} className="zz-dash" /></g>
      </g>
    </>
  )
}

function Mosque({ x, y }) {
  // Sadə məscid siluyeti: günbəz, gövdə, minarə (canlı varlıq yoxdur)
  return (
    <g className="zz-node__shape">
      <path d={`M${x - 16} ${y + 12} V${y} H${x + 12} V${y + 12} Z`} className="zz-bld" />
      <path d={`M${x - 10} ${y} A8 8 0 0 1 ${x + 6} ${y} Z`} className="zz-bld" />
      <path d={`M${x + 14} ${y + 12} V${y - 12} l2 -4 l2 4 V${y + 12} Z`} className="zz-bld" />
    </g>
  )
}

export default function SupplyFlow({ t, pump }) {
  const uid = useId().replace(/:/g, '')
  const [step, setStep] = useState(0)
  const n = ZZ_SUPPLY.length
  const cur = ZZ_SUPPLY[step]
  const ct = t.supply[cur.id]
  const nodeCls = (id, i) => `zz-node${i <= step ? ' is-reached' : ''}${i === step ? ' is-on' : ''}`
  const P = NODES
  return (
    <div className="zz-sf" data-testid="zz-supply" data-step={cur.id}>
      <figure className="ui-card zz-sf__fig">
        <svg viewBox="0 0 480 200" className={`zz-sf__svg${pump ? ' is-pump' : ''}`} aria-hidden="true" focusable="false" data-testid="zz-supply-svg">
          <rect width="480" height="200" className="zz-sf__bg" />
          {SEGMENTS.map((s, i) => <Seg key={i} s={s} uid={uid} i={i} />)}
          <path d="M414 158 H436" className="zz-road" />
          {ZZ_SUPPLY.map((s, i) => {
            const { x, y } = P[s.id]
            return (
              <g key={s.id} className={nodeCls(s.id, i)} data-node={s.id} onClick={() => setStep(i)}>
                <rect x={x - 28} y={y - 30} width="56" height="56" className="zz-hit" />
                {s.id === 'well' && <><circle cx={x} cy={y} r="16" className="zz-bld" /><circle cx={x} cy={y} r="9" className="zz-water" /></>}
                {s.id === 'pipe' && <text x={x} y={y - 10} textAnchor="middle" className="zz-label">5 {t.km}</text>}
                {s.id === 'plant' && (
                  <g className="zz-node__shape">
                    <rect x={x - 40} y={y - 24} width="80" height="48" rx="4" className="zz-bld" />
                    {[-24, -8, 8].map(dx => <rect key={dx} x={x + dx - 5} y={y - 14} width="10" height="28" rx="2" className="zz-filter" />)}
                    <rect x={x + 18} y={y - 14} width="12" height="28" rx="2" className="zz-uv" />
                  </g>
                )}
                {s.id === 'reservoir' && (
                  <g className="zz-node__shape">
                    <path d={`M${x - 28} ${y - 16} V${y + 22} H${x + 28} V${y - 16}`} className="zz-bld" />
                    <rect x={x - 26} y={y - 4} width="52" height="24" className="zz-water" />
                  </g>
                )}
                {(s.id === 'haram' || s.id === 'madinah') && <Mosque x={x} y={y - 4} />}
                {s.id === 'tankers' && (
                  <g className="zz-node__shape">
                    <rect x={x - 22} y={y - 10} width="30" height="16" rx="7" className="zz-bld" />
                    <path d={`M${x + 8} ${y + 6} V${y - 6} h8 l6 6 v6 Z`} className="zz-bld" />
                    <circle cx={x - 14} cy={y + 8} r="3.5" className="zz-wheel" />
                    <circle cx={x + 14} cy={y + 8} r="3.5" className="zz-wheel" />
                  </g>
                )}
                <g className="zz-mark zz-mark--node">
                  <circle cx={x} cy={y - (s.id === 'plant' ? 36 : s.id === 'pipe' ? 30 : 28)} r="9" />
                  <text x={x} y={y - (s.id === 'plant' ? 36 : s.id === 'pipe' ? 30 : 28) + 0.5} textAnchor="middle" dominantBaseline="middle">{i + 1}</text>
                </g>
              </g>
            )
          })}
        </svg>
        <figcaption className="zz-stage__cap"><small>{t.supplyNote}</small></figcaption>
      </figure>

      <div className="zz-sf__side">
        <ol className="zz-sf__list" aria-label={t.supplyLabel}>
          {ZZ_SUPPLY.map((w, i) => (
            <li key={w.id} className={`zz-sf__item${i < step ? ' is-done' : ''}${i === step ? ' is-on' : ''}`}>
              <button type="button" className="zz-sf__btn" aria-pressed={i === step} aria-controls="zz-sf-panel"
                onClick={() => setStep(i)} data-testid="zz-supply-step" data-step={w.id}>
                <span className="zz-sf__n" aria-hidden="true">{i + 1}</span>
                <span>{t.supply[w.id].name}</span>
              </button>
            </li>
          ))}
        </ol>
        <div id="zz-sf-panel" className="ui-card zz-panel" data-testid="zz-supply-panel" data-step={cur.id}>
          <div aria-live="polite">
            <p className="zz-panel__step">{t.stepOf(step + 1, n)}</p>
            <h3 className="zz-panel__h">{ct.name}</h3>
            <p>{ct.text}</p>
            {ct.note && <p className="zz-panel__note">{ct.note}</p>}
          </div>
          <ZzSources items={srcList(cur.src)} title={t.sources} />
          <div className="zz-sf__nav">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setStep(s => Math.max(0, s - 1))}
              aria-disabled={step === 0} data-testid="zz-supply-prev">
              <Icon name="chevronLeft" size={16} className="ui-flip-rtl" /> {t.prev}
            </button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setStep(s => Math.min(n - 1, s + 1))}
              aria-disabled={step === n - 1} data-testid="zz-supply-next">
              {t.next} <Icon name="chevron" size={16} className="ui-flip-rtl" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
