// ═══════════════════════════════════════════════════════
// /charbagh — kəhrizin (qanatın) SXEMATİK kəsiyi (SVG, statik): dağ ətəyindəki yeraltı su, ana quyu,
// xidmət quyuları, maili tunel, suyun bağa çıxdığı yer. Şaquli miqyas böyüdülüb. Canlı varlıq yoxdur.
// Şəkil aria-hidden; məzmun yanındakı nömrəli siyahıdadır (mənbələrlə).
// ═══════════════════════════════════════════════════════
import CbSources from './CbSources'
import { QANAT, qanatShafts, ptsPath } from './charbaghGeom'
import { CB_QANAT, srcList } from './charbaghData'

const [[TX0, TY0], [TX1, TY1]] = QANAT.tunnel

function Mark({ x, y, n }) {
  return (
    <g className="cb-mark">
      <circle cx={x} cy={y} r="9.5" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

export default function QanatProfile({ t }) {
  const shafts = qanatShafts()
  const groundD = `${ptsPath(QANAT.ground)} L${QANAT.w} ${QANAT.h} L0 ${QANAT.h} Z`
  return (
    <div className="cb-qanat">
      <figure className="ui-card cb-qanat__fig" data-testid="cb-qanat">
        <svg viewBox={`0 0 ${QANAT.w} ${QANAT.h}`} className="cb-qanat__svg" aria-hidden="true" focusable="false">
          <rect x="0" y="0" width={QANAT.w} height={QANAT.h} className="cb-sky" />
          <path d={groundD} className="cb-earth" />
          <path d={QANAT.aquifer} className="cb-aquifer" />
          <path d={ptsPath(QANAT.ground)} className="cb-surface" />
          {/* Ana quyu */}
          <path d={`M${TX0} ${QANAT.ground[1][1]} V${TY0}`} className="cb-shaftline cb-shaftline--mother" />
          {/* Xidmət quyuları və ağızlarındakı torpaq yığını */}
          {shafts.map(s => (
            <g key={s.x}>
              <path d={`M${s.x} ${s.top} V${s.bottom}`} className="cb-shaftline" />
              <path d={`M${s.x - 7} ${s.top} Q${s.x - 5} ${s.top - 5} ${s.x - 2} ${s.top - 1} M${s.x + 2} ${s.top - 1} Q${s.x + 5} ${s.top - 5} ${s.x + 7} ${s.top}`} className="cb-spoil" />
            </g>
          ))}
          {/* Tunel və içindəki su */}
          <path d={`M${TX0} ${TY0} L${TX1} ${TY1}`} className="cb-tunnel" />
          <path d={`M${TX0} ${TY0} L${TX1} ${TY1} H${TX1 + 18}`} className="cb-tunnel-water" />
          {/* Bağ: hovuz və mücərrəd ağaclar */}
          <rect x={TX1 + 14} y={TY1 - 1} width="50" height="6" rx="1.5" className="cb-pool" />
          {[426, 452].map(x => (
            <g key={x} className="cb-tree-side">
              <path d={`M${x} ${TY1 - 1} V${TY1 - 16}`} />
              <circle cx={x} cy={TY1 - 22} r="8" />
            </g>
          ))}
          <Mark x={22} y={150} n={1} />
          <Mark x={140} y={42} n={2} />
          <Mark x={250} y={152} n={3} />
          <Mark x={410} y={118} n={4} />
        </svg>
        <figcaption className="cb-stage__cap">
          <span className="ui-sr-only">{t.qanatLabel}. </span>
          <small>{t.qanatCap}</small>
        </figcaption>
      </figure>
      <ol className="cb-qlist" data-testid="cb-qanat-list">
        {CB_QANAT.map((q, i) => (
          <li key={q.id} className="ui-card cb-qitem" data-part={q.id}>
            <h3 className="cb-qitem__h"><span className="cb-chip__n" aria-hidden="true">{i + 1}</span> {t.qanat[q.id].name}</h3>
            <p>{t.qanat[q.id].text}</p>
            <CbSources items={srcList(q.src)} title={t.sources} />
          </li>
        ))}
      </ol>
    </div>
  )
}
