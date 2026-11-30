// ═══════════════════════════════════════════════════════
// /badgir — su anbarının (ab-anbar) SXEMATİK kəsiyi (SVG, statik): günbəz, yerin altında qalın divarlı çən və su,
// damın kənarında iki badgir (havanın yolu — statik oxlar), yanda pilləkənli otaq və kran. Canlı varlıq yoxdur.
// Şəkil aria-hidden; məzmun yanındakı nömrəli siyahıdadır (hər bəndin mənbəsi ilə). İranika «Āb-anbār ii».
// ═══════════════════════════════════════════════════════
import BgSources from './BgSources'
import { AB_PARTS, chevrons, ptsD, srcList } from './badgirData'

const G = 110
const AIR_IN = [[118, 34], [130, 34], [130, 104], [168, 104]]
const AIR_OUT = [[232, 104], [270, 104], [270, 34], [282, 34]]
const MARKS = { dome: [200, 72], tank: [200, 176], towers: [150, 50], stairs: [84, 150] }

export default function BadgirCistern({ t }) {
  return (
    <div className="bg-ab">
      <figure className="ui-card bg-ab__fig" data-testid="bg-cistern">
        <svg viewBox="0 0 400 230" className="bg-ab__svg" aria-hidden="true" focusable="false" direction="ltr">
          <rect width="400" height={G} className="bg-sky" />
          <rect y={G} width="400" height={230 - G} className="bg-earth" />
          {/* Çən: qalın divarlar, su */}
          <path d={`M112 ${G} V212 H288 V${G}`} className="bg-thick-line" />
          <rect x="124" y={G} width="152" height="96" className="bg-room bg-room--base" />
          <rect x="124" y="140" width="152" height="66" className="bg-water" />
          {/* Günbəz */}
          <path d={`M124 ${G} Q124 40 200 36 Q276 40 276 ${G}`} className="bg-dome" />
          {/* Badgirlər — damın kənarında */}
          <rect x="122" y="24" width="18" height="86" className="bg-tower" />
          <rect x="260" y="24" width="18" height="86" className="bg-tower" />
          <rect x="118" y="20" width="26" height="6" rx="1" className="bg-cap" />
          <rect x="256" y="20" width="26" height="6" rx="1" className="bg-cap" />
          {/* Pilləkənli otaq və kran */}
          <path d={`M52 ${G} V212 H112`} className="bg-wall" />
          <path d="M56 116 h10 v12 h10 v12 h10 v12 h10 v12 h10 v12 h6" className="bg-stairs" />
          <path d="M104 200 h12 v-4" className="bg-tap" />
          <path d={`M46 ${G} V92 A20 20 0 0 1 86 92 V${G}`} className="bg-wall" />
          {/* Havanın yolu (statik) */}
          {[AIR_IN, AIR_OUT].map((pts, k) => (
            <g key={k} className={`bg-route bg-route--${k ? 'warm' : 'cool'} is-static`}>
              <path d={ptsD(pts)} className="bg-flow" />
              {chevrons(pts, 22).map(c => (
                <path key={c.i} d="M-4 -4 L2 0 L-4 4" transform={`translate(${c.x} ${c.y}) rotate(${c.a})`} className="bg-chev" />
              ))}
            </g>
          ))}
          {AB_PARTS.map((p, i) => {
            const [x, y] = MARKS[p.id]
            return (
              <g key={p.id} className="bg-mark">
                <circle cx={x} cy={y} r="9.5" />
                <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{i + 1}</text>
              </g>
            )
          })}
        </svg>
        <figcaption className="bg-stage__cap">
          <span className="ui-sr-only">{t.abLabel}. </span>
          <small>{t.abCap}</small>
        </figcaption>
      </figure>
      <ol className="bg-ab__list">
        {AB_PARTS.map(p => (
          <li key={p.id} className="ui-card bg-ab__item" data-part={p.id}>
            <h3 className="bg-panel__h">{t.ab[p.id].name}</h3>
            <p>{t.ab[p.id].text}</p>
            <BgSources items={srcList(p.src)} title={t.sources} />
          </li>
        ))}
      </ol>
    </div>
  )
}
