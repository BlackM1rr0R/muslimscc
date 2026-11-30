// ═══════════════════════════════════════════════════════
// Badgirli Yəzd evinin SXEMATİK kəsiyi (SVG, viewBox 0 0 560 340). Ölçülər dəqiq deyil; canlı varlıq yoxdur
// (yalnız bina, su, bitki və hava oxları).
// • Soldan sağa: kəhrizin quyusu → yerin altında tunel (su) → zirzəmiyə qalxan quyu; ev: qalın divarlı yay otağı
//   (talar), altında zirzəmi və pilləkən, damın üstündə dörd tərəfli badgir (iki şaxta, arakəsmə); sağda hovuzlu həyət.
// • Hava yolları badgirData.flowFor()-dan: hər aktiv yol — ox ucluqlu xətt + bərabər aralıqlı «ox» işarələri.
//   Sonsuz hərəkət YALNIZ opacity (işarələr dalğa kimi yanıb-sönür); azaldılmış hərəkətdə statik.
// • Gecə/gündüz yalnız rəng dəyişir (səma, günəş/ay). Küləyə baxan tərəf bağlıdırsa — qapaq və «bağlı» yazısı.
// • Şəkil aria-hidden; eyni məlumat status mətnindədir.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { GROUND, ROUTES, ROUTE_KIND, flowFor, chevrons, ptsD } from './badgirData'

const STARS = [[30, 22], [78, 40], [130, 16], [300, 20], [352, 44], [410, 14], [470, 52], [540, 24]]

export default function BadgirArt({ wind, time, qanat, t }) {
  const uid = useId().replace(/:/g, '')
  const f = flowFor({ wind, time, qanat })
  const night = time === 'night'
  return (
    <svg viewBox="0 0 560 340" className={`bg-svg${night ? ' is-night' : ''}${qanat ? ' is-qanat' : ''}`} aria-hidden="true" focusable="false" direction="ltr" data-testid="bg-svg">
      <defs>
        <marker id={`bgc${uid}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" className="bg-head bg-head--cool" />
        </marker>
        <marker id={`bgw${uid}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" className="bg-head bg-head--warm" />
        </marker>
      </defs>

      <rect width="560" height={GROUND} className="bg-sky" />
      <g className="bg-stars">{STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.4" />)}</g>
      <g className="bg-sun"><circle cx="512" cy="40" r="15" /></g>
      <g className="bg-moon"><path d="M512 26 a15 15 0 1 0 12 24 a12 12 0 1 1 -12 -24 Z" /></g>
      <rect y={GROUND} width="560" height={340 - GROUND} className="bg-earth" />

      {/* Kəhriz: quyu, yerin altında tunel və su, zirzəmiyə qalxan quyu */}
      <g className="bg-qanat" data-testid="bg-qanat">
        <rect x="34" y={GROUND} width="12" height="94" className="bg-shaft" />
        <path d="M28 228 H52" className="bg-collar" />
        <rect x="34" y="304" width="266" height="18" rx="3" className="bg-tunnel" />
        <rect x="36" y="313" width="262" height="8" className="bg-water" />
        <rect x="286" y="288" width="12" height="18" className="bg-shaft" />
        <text x="306" y="318" className="bg-label">{t.art.qanat}</text>
      </g>

      {/* Zirzəmi və pilləkən */}
      <rect x="110" y={GROUND + 2} width="220" height="58" className="bg-room bg-room--base" />
      <path d={`M104 ${GROUND} V292 H336 V${GROUND}`} className="bg-wall" />
      <path d="M128 288 h8 v-12 h8 v-12 h8 v-12 h8 v-12" className="bg-stairs" />
      <text x="240" y="252" textAnchor="middle" className="bg-label">{t.art.basement}</text>

      {/* Yay otağı: qalın sol divar, dam, həyətə açılan tağ */}
      <rect x="112" y="152" width="214" height="76" className="bg-room" />
      <rect x="100" y="144" width="240" height="8" className="bg-roof" />
      <rect x="102" y="152" width="10" height="76" className="bg-thick" />
      <path d="M326 152 V176 M334 152 V176" className="bg-wall bg-wall--thin" />
      <path d={`M112 ${GROUND} H160 M168 ${GROUND} H330`} className="bg-floor" />
      <text x="160" y="182" textAnchor="middle" className="bg-label">{t.art.hall}</text>

      {/* Badgir: iki şaxta, arakəsmə, iki tərəfdə açıqlıq, papaq */}
      <rect x="186" y="36" width="76" height="110" className="bg-shaftin" />
      <path d="M184 146 V92 M184 48 V36 M264 146 V92 M264 48 V36" className="bg-wall" />
      <rect x="222" y="40" width="4" height="106" className="bg-part" />
      <rect x="178" y="28" width="92" height="9" rx="2" className="bg-cap" />
      <path d="M186 48 q-6 0 -6 6 M262 48 q6 0 6 6" className="bg-wall bg-wall--thin" />
      <text x="224" y="20" textAnchor="middle" className="bg-label bg-label--strong">{t.art.tower}</text>
      {f.closed && (
        <g className="bg-closed" data-testid="bg-closed" data-side={f.closed}>
          <rect x={f.closed === 'left' ? 180 : 260} y="48" width="8" height="44" />
          <text x={f.closed === 'left' ? 172 : 276} y="74" textAnchor={f.closed === 'left' ? 'end' : 'start'} className="bg-label">{t.closed}</text>
        </g>
      )}

      {/* Həyət: hovuz, arxa divar, bitki */}
      <rect x="372" y="220" width="64" height="8" rx="2" className="bg-water" />
      <rect x="480" y="150" width="10" height={GROUND - 150} className="bg-thick" />
      <path d="M462 228 V204 M462 210 q-10 -4 -12 -14 q10 0 12 10 M462 206 q10 -6 12 -16 q-10 2 -12 12" className="bg-plant" />
      <text x="408" y="150" textAnchor="middle" className="bg-label">{t.art.court}</text>

      {/* Külək — küləyə baxan tərəfdən üç xətt */}
      {wind !== 'calm' && (
        <g className="bg-wind" data-testid="bg-wind" data-from={wind}>
          {[56, 69, 82].map(y => (
            <path key={y} d={wind === 'left' ? `M16 ${y} H92` : `M544 ${y} H356`} markerEnd={`url(#bgc${uid})`} />
          ))}
          <text x={wind === 'left' ? 20 : 540} y="104" textAnchor={wind === 'left' ? 'start' : 'end'} className="bg-label">{t.art.wind}</text>
        </g>
      )}

      {/* Hava yolları */}
      <g className="bg-flows">
        {f.routes.map(id => {
          const kind = ROUTE_KIND[id]
          const pts = ROUTES[id]
          const faint = f.faint.includes(id)
          return (
            <g key={`${id}-${wind}-${time}-${qanat}`} className={`bg-route bg-route--${kind}${faint ? ' is-faint' : ''}`} data-route={id} data-faint={faint ? 'yes' : undefined} data-testid="bg-route">
              <path d={ptsD(pts)} pathLength={faint ? undefined : 1} className="bg-flow" markerEnd={faint ? undefined : `url(#${kind === 'cool' ? 'bgc' : 'bgw'}${uid})`} />
              {!faint && chevrons(pts).map(c => (
                <path key={c.i} d="M-4 -4 L2 0 L-4 4" transform={`translate(${c.x} ${c.y}) rotate(${c.a})`} className="bg-chev" style={{ '--i': c.i }} />
              ))}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
