// ═══════════════════════════════════════════════════════
// Zəmzəm quyusunun SXEMATİK kəsiyi (SVG, viewBox 0 0 480 360). Canlı varlıq yoxdur, foto yoxdur.
// • Şaquli miqyas real (zamzamData.ART.k px/m, laylar SGS-dən), üfüqi miqyas böyüdülüb.
// • Hissələr (şəkildəki nömrə sırası): ağız və boyunluq (1), allüvium (2), aşınmış qaya (3), diorit və çatlar (4),
//   nasos (5), Əzraqinin üç bulağı — tarixi təsvir (6).
// • pump=false: su öz səviyyəsində, borular boş (prerender = ilk render). pump=true: su borudan «qalxır»
//   (stroke-dashoffset, bir dəfə), quyudakı səviyyə bir az enir (transform, bir dəfə), sonra axın ştrixləri və
//   daxilolma oxları sonsuz hərəkət edir — YALNIZ transform (check-motion). Azaldılmış hərəkətdə statik son vəziyyət.
// • Su səviyyəsi və hədd xətti ŞƏRTİDİR (mənbədə rəqəm yoxdur) — başlıqda deyilir.
// • Toxunma: hissəyə klik → onPick(id). Klaviatura yolu — səhifədəki düymələrdir (şəkil aria-hidden).
// • SVG direction: ltr (CSS) — ərəbcədə də text-anchor eyni işləyir, şəkil güzgülənmir.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { ART, LEVEL, ZZ_NUM, depthY, layerBands, fmtNum } from './zamzamData'

const SX0 = ART.shaftX - ART.shaftW / 2
const SX1 = ART.shaftX + ART.shaftW / 2
const BOTTOM = depthY(ZZ_NUM.alluvium + ZZ_NUM.weathered + ZZ_NUM.bedrock)
const PIPE_X = SX1 - 10
const PIPE_END = depthY(LEVEL.pipeEnd)
const ROOM_Y = ART.surface + 2
const PUMP = { x: 240, y: 46, w: 40, h: ART.top - 46 }
const PIPE_Y = 56

// Su xətləri: { d, delay (san) } — sıra suyun yoluna uyğundur (quyudan → nasosa → Kudaiyə)
export const WATER_PATHS = {
  riser: { d: `M${PIPE_X} ${PIPE_END} V${PIPE_Y} H${PUMP.x}`, delay: 0.2 },
  outlet: { d: `M${PUMP.x + PUMP.w} ${PIPE_Y} H476`, delay: 1.1 },
}
// Nasos işləyəndə səviyyənin enməsi (px) — CSS dəyişəni ilə
export const DRAWDOWN_PX = LEVEL.drawdown * ART.k

function Marker({ x, y, n }) {
  return (
    <g className="zz-mark">
      <circle cx={x} cy={y} r="9.5" />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="middle">{n}</text>
    </g>
  )
}

export default function WellArt({ sel, onPick, order, pump, lang, t }) {
  const uid = useId().replace(/:/g, '')
  const num = (id) => order.indexOf(id) + 1
  const pick = (id) => () => onPick(id)
  const cls = (id) => `zz-part${sel === id ? ' is-on' : ''}`
  const bands = Object.fromEntries(layerBands().map(b => [b.id, b]))
  const al = bands.alluvium, we = bands.weathered, br = bands.bedrock
  const weY = (we.y0 + we.y1) / 2
  const m = (x) => `${fmtNum(x, lang)} ${t.unitM}`
  // Daş hörgü: allüvium və aşınmış qaya hissəsində divar boyunca kərpiclər
  const bricks = []
  for (let y = depthY(ZZ_NUM.collar); y < we.y1 - 1; y += 6) {
    const h = Math.min(6, we.y1 - y)
    bricks.push(<rect key={`l${y}`} x={SX0 - 5} y={y} width="5" height={h} className="zz-brick" />)
    bricks.push(<rect key={`r${y}`} x={SX1} y={y} width="5" height={h} className="zz-brick" />)
  }
  return (
    <svg viewBox={`0 0 ${ART.w} ${ART.h}`} className={`zz-svg${pump ? ' is-pump' : ''}`} aria-hidden="true" focusable="false"
      data-testid="zz-svg" style={{ '--zz-dd': `${DRAWDOWN_PX}px` }}>
      <defs>
        <clipPath id={`sh${uid}`}><rect x={SX0} y={ART.top} width={ART.shaftW} height={BOTTOM - ART.top} /></clipPath>
        <clipPath id={`rs${uid}`}><rect x={PIPE_X - 4} y={PIPE_Y - 4} width="8" height={PIPE_END - PIPE_Y + 4} /></clipPath>
        <clipPath id={`ou${uid}`}><rect x={PUMP.x + PUMP.w} y={PIPE_Y - 4} width={476 - PUMP.x - PUMP.w} height="8" /></clipPath>
        <pattern id={`sand${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="3" r="0.9" className="zz-grain" /><circle cx="7" cy="8" r="0.8" className="zz-grain" />
        </pattern>
      </defs>

      {/* Səma (mətafın üstü) və ətraf təpələr, yağış */}
      <rect x="0" y="0" width={ART.w} height={ART.surface} className="zz-sky" />
      <path d={`M0 ${ART.surface} V14 Q20 6 40 14 L80 ${ART.surface} Z`} className="zz-hill" />
      <path d={`M480 ${ART.surface} V12 Q458 4 436 14 L396 ${ART.surface} Z`} className="zz-hill" />
      <g className="zz-rain">
        {[12, 28, 44, 420, 438, 456].map(x => <path key={x} d={`M${x} 0 l-3 6`} />)}
      </g>

      {/* 2. Allüvium — Vadi İbrahimin qumlu çöküntüləri (mətafın altından quyunun 13,5 m-nə qədər) */}
      <g className={cls('alluvium')} data-part="alluvium" onClick={pick('alluvium')}>
        <rect x="0" y={ART.surface} width={ART.w} height={al.y1 - ART.surface} className="zz-alluvium" />
        <rect x="0" y={ART.surface} width={ART.w} height={al.y1 - ART.surface} fill={`url(#sand${uid})`} />
        {/* yağışın hopması və təpələrdən axım */}
        <path d={`M56 26 L84 ${ART.surface + 6}`} className="zz-arrow" />
        <path d={`M424 26 L396 ${ART.surface + 6}`} className="zz-arrow" />
        {[70, 110, 380, 420].map(x => <path key={x} d={`M${x} ${ART.top + 10} v26`} className="zz-arrow zz-arrow--soft" />)}
        <rect x="2" y={ART.top + 2} width={SX0 - 8} height={al.y1 - ART.top - 4} rx="6" className="zz-hl" />
      </g>

      {/* 4. Diorit qayası və çatları */}
      <g className={cls('bedrock')} data-part="bedrock" onClick={pick('bedrock')}>
        <rect x="0" y={br.y0} width={ART.w} height={ART.h - br.y0} className="zz-bedrock" />
        <path d={`M24 ${br.y0 + 34} L64 ${br.y0 + 52} L98 ${br.y0 + 46} L134 ${br.y0 + 70} L${SX0 - 2} ${br.y0 + 78}`} className="zz-crack" />
        <path d={`M40 ${br.y0 + 120} L80 ${br.y0 + 110} L120 ${br.y0 + 128} L${SX0 - 2} ${br.y0 + 122}`} className="zz-crack" />
        <path d={`M470 ${br.y0 + 60} L420 ${br.y0 + 72} L384 ${br.y0 + 64} L300 ${br.y0 + 92} L${SX1 + 2} ${br.y0 + 98}`} className="zz-crack" />
        <path d={`M${SX0 - 10} ${br.y0 + 74} l8 4 l-8 4`} className="zz-arrow zz-arrow--soft" />
        <path d={`M${SX1 + 10} ${br.y0 + 94} l-8 4 l8 4`} className="zz-arrow zz-arrow--soft" />
        <rect x="2" y={br.y0 + 6} width={SX0 - 8} height={BOTTOM - br.y0 - 6} rx="6" className="zz-hl" />
      </g>

      {/* 3. Aşınmış qaya qatı — nazik, suyu yaxşı keçirir; əsas daxilolma (toxunma sahəsi böyük) */}
      <g className={cls('weathered')} data-part="weathered" onClick={pick('weathered')}>
        <rect x="0" y={weY - 9} width={ART.w} height="18" className="zz-hit" />
        <rect x="0" y={we.y0} width={ART.w} height={we.y1 - we.y0} className="zz-weathered" />
        <g className="zz-in zz-in--r"><path d={`M110 ${weY} H${SX0 - 8} m-6 -4 l6 4 l-6 4`} className="zz-arrow zz-arrow--in" /></g>
        <g className="zz-in zz-in--l"><path d={`M290 ${weY} H${SX1 + 8} m6 -4 l-6 4 l6 4`} className="zz-arrow zz-arrow--in" /></g>
        <rect x="2" y={weY - 8} width={ART.w - 4} height="16" rx="6" className="zz-hl" />
      </g>

      {/* Quyunun gövdəsi: boşluq, su (şərti səviyyə), daş hörgü, beton boyunluq */}
      <rect x={SX0} y={ART.top} width={ART.shaftW} height={BOTTOM - ART.top} className="zz-shaft" />
      <g clipPath={`url(#sh${uid})`}>
        <g className="zz-level">
          <rect x={SX0} y={depthY(LEVEL.rest)} width={ART.shaftW} height={ART.h} className="zz-water" />
          <path d={`M${SX0} ${depthY(LEVEL.rest)} H${SX1}`} className="zz-surface" />
        </g>
      </g>
      {bricks}
      <path d={`M${SX0} ${ART.top} V${BOTTOM} H${SX1} V${ART.top}`} className="zz-wall" />
      {/* hədd xətti (şərti) */}
      <path d={`M${SX0 - 6} ${depthY(LEVEL.threshold)} H${SX1 + 6}`} className="zz-threshold" />
      <text x={SX1 + 10} y={depthY(LEVEL.threshold) + 3} className="zz-label zz-label--sm">{t.threshold}</text>
      <text x={SX1 + 10} y={ART.top + 18} className="zz-label zz-label--sm">⌀ {fmtNum(ZZ_NUM.diaMin, lang)}–{m(ZZ_NUM.diaMax)}</text>

      {/* 1. Quyunun ağzı: mətafın altındakı otaq, şüşə arakəsmələr, beton boyunluq */}
      <g className={cls('opening')} data-part="opening" onClick={pick('opening')}>
        <rect x="130" y={ROOM_Y - 2} width={PUMP.x - 134} height={ART.top - ROOM_Y + 2} className="zz-hit" />
        <rect x="128" y={ROOM_Y} width="176" height={ART.top - ROOM_Y} className="zz-room" />
        <path d={`M0 ${ART.surface} H${ART.w}`} className="zz-slab" />
        <path d={`M${SX0 - 8} ${ROOM_Y + 4} V${ART.top} M${SX1 + 8} ${ROOM_Y + 4} V${ART.top}`} className="zz-glass" />
        <rect x={SX0 - 5} y={ART.top} width="5" height={ZZ_NUM.collar * ART.k} className="zz-collar" />
        <rect x={SX1} y={ART.top} width="5" height={ZZ_NUM.collar * ART.k} className="zz-collar" />
        <rect x="126" y={ROOM_Y - 4} width={PUMP.x - 128} height={ART.top - ROOM_Y + 4 + ZZ_NUM.collar * ART.k + 4} rx="6" className="zz-hl" />
      </g>

      {/* 6. Əzraqinin təsvirindəki üç bulaq — quyunun dibində (tarixi təsvir) */}
      <g className={cls('springs')} data-part="springs" onClick={pick('springs')}>
        <rect x={SX0 - 6} y={BOTTOM - 14} width={ART.shaftW + 12} height="22" className="zz-hit" />
        {[-12, 0, 12].map(dx => <circle key={dx} cx={ART.shaftX + dx} cy={BOTTOM - 5} r="3.2" className="zz-spring" />)}
        <rect x={SX0 - 6} y={BOTTOM - 14} width={ART.shaftW + 12} height="20" rx="6" className="zz-hl" />
      </g>

      {/* 5. Nasos və borular (boş boru — həmişə; su — yalnız nasos işləyəndə) */}
      <g className={cls('pump')} data-part="pump" onClick={pick('pump')}>
        <path d={`M${PIPE_X} ${PIPE_END} V${PIPE_Y} H${PUMP.x}`} className="zz-hit zz-hit--line" />
        <path d={`M${PIPE_X} ${PIPE_END} V${PIPE_Y} H${PUMP.x}`} className="zz-pipe" />
        <path d={`M${PUMP.x + PUMP.w} ${PIPE_Y} H476`} className="zz-pipe" />
        <rect x={PUMP.x} y={PUMP.y} width={PUMP.w} height={PUMP.h} rx="3" className="zz-pump" />
        <circle cx={PUMP.x + PUMP.w / 2} cy={PUMP.y + PUMP.h / 2} r="6" className="zz-pump__fan" />
        <path d={`M${PUMP.x + PUMP.w / 2 - 4} ${PUMP.y + PUMP.h / 2} h8 M${PUMP.x + PUMP.w / 2} ${PUMP.y + PUMP.h / 2 - 4} v8`} className="zz-pump__fan zz-pump__x" />
        <rect x={PUMP.x - 4} y={PUMP.y - 4} width={PUMP.w + 8} height={PUMP.h + 8} rx="6" className="zz-hl" />
      </g>
      <text x="474" y={PIPE_Y + 18} textAnchor="end" className="zz-label zz-label--kudai">{t.toKudai} →</text>

      {/* Su: bir dəfə «çəkilən» xətlər (son vəziyyət — tam görünür) */}
      <g className="zz-flow">
        {Object.entries(WATER_PATHS).map(([k, w]) => (
          <path key={k} d={w.d} pathLength="1" className="zz-wline" style={{ '--d': w.delay }} data-w={k} />
        ))}
      </g>
      {/* Axın ştrixləri — yalnız hərəkətə icazə varsa, transform ilə */}
      <g clipPath={`url(#rs${uid})`}>
        <g className="zz-run zz-run--up" style={{ '--d': 1 }}><path d={`M${PIPE_X} ${PIPE_END + 20} V${PIPE_Y - 20}`} className="zz-dash" /></g>
      </g>
      <g clipPath={`url(#ou${uid})`}>
        <g className="zz-run zz-run--x" style={{ '--d': 1.8 }}><path d={`M${PUMP.x + PUMP.w - 20} ${PIPE_Y} H490`} className="zz-dash" /></g>
      </g>

      {/* Dərinlik xətkeşi (m) — laylar SGS-dən */}
      <g className="zz-ruler">
        <path d={`M344 ${ART.top} V${BOTTOM}`} />
        {[0, ZZ_NUM.alluvium, ZZ_NUM.alluvium + ZZ_NUM.weathered, ZZ_NUM.alluvium + ZZ_NUM.weathered + ZZ_NUM.bedrock].map(d => (
          <path key={d} d={`M340 ${depthY(d)} H348`} />
        ))}
      </g>
      <text x="352" y={ART.top + 4} className="zz-label zz-label--sm">{m(0)}</text>
      <text x="352" y={al.y1 - 6} className="zz-label zz-label--sm">{m(ZZ_NUM.alluvium)}</text>
      <text x="352" y={we.y1 + 13} className="zz-label zz-label--sm">{m(ZZ_NUM.alluvium + ZZ_NUM.weathered)}</text>
      <text x="352" y={BOTTOM - 2} className="zz-label zz-label--sm">{m(ZZ_NUM.alluvium + ZZ_NUM.weathered + ZZ_NUM.bedrock)}</text>

      {/* Nömrələr — aşağıdakı düymələrlə eyni */}
      <g className="zz-marks">
        <Marker x={150} y={22} n={num('opening')} />
        <Marker x={96} y={124} n={num('alluvium')} />
        <Marker x={60} y={weY} n={num('weathered')} />
        <Marker x={96} y={br.y0 + 150} n={num('bedrock')} />
        <Marker x={PUMP.x + PUMP.w / 2} y={22} n={num('pump')} />
        <Marker x={SX1 + 22} y={BOTTOM - 6} n={num('springs')} />
      </g>
    </svg>
  )
}
