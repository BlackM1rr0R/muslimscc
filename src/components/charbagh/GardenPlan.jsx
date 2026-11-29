// ═══════════════════════════════════════════════════════
// Bağın SXEMATİK planı — yuxarıdan görünüş (SVG, viewBox 0 0 400 400). Canlı varlıq yoxdur: ağaclar
// mücərrəd dairələr, Aslanlı həyətin çeşməsi sadə hovuzdur.
// • flow=false: su yoxdur (prerender = ilk render). flow=true: su xətləri bir dəfə «çəkilir» (stroke-dashoffset),
//   hovuzlar dolur (transform: scale), sonra axın ştrixləri və fəvvarələr sonsuz hərəkət edir — YALNIZ
//   transform/opacity (check-motion). Azaldılmış hərəkətdə hamısı statik son vəziyyətdir (CSS).
// • Nümunə dəyişəndə məzmun yenidən qurulur (key) — su yolu yenidən çəkilir.
// • Ləkə toxunma → onBed(i). Klaviatura yolu — səhifədəki lək düymələridir (şəkil aria-hidden).
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import {
  VB, layoutOf, dirOf, channelRect, polyPoints, ptsPath, bedTrees, bedSubPath, jetDelay, runLine, TREE_R,
} from './charbaghGeom'

function PoolShape({ p, className, inset = 0 }) {
  if (p.kind === 'rect') return <rect x={p.cx - p.w / 2 + inset} y={p.cy - p.h / 2 + inset} width={p.w - 2 * inset} height={p.h - 2 * inset} rx="1.5" className={className} />
  if (p.kind === 'round') return <circle cx={p.cx} cy={p.cy} r={p.r - inset} className={className} />
  return <polygon points={polyPoints(p.cx, p.cy, p.r - inset, p.kind === 'oct' ? 8 : 12)} className={className} />
}

function Pavilion({ v }) {
  const x = v.cx - v.w / 2, y = v.cy - v.h / 2
  if (v.kind === 'portico') {
    const n = Math.max(3, Math.round(v.w / 18))
    return (
      <g className="cb-pav" data-pav={v.id}>
        <rect x={x} y={y} width={v.w} height={v.h} rx="1.5" className="cb-roof" />
        {Array.from({ length: n }, (_, i) => <circle key={i} cx={x + (v.w * (i + 0.5)) / n} cy={v.cy} r="1.6" className="cb-col" />)}
      </g>
    )
  }
  if (v.kind === 'tomb') {
    // Türbə: kvadrat platforma, künclərdə 4 minarə (dairə), ortada kəsik künclü gövdə və günbəz
    const s = 26
    return (
      <g className="cb-pav" data-pav={v.id}>
        <rect x={x} y={y} width={v.w} height={v.h} className="cb-plinth" />
        {[[x + 8, y + 8], [x + v.w - 8, y + 8], [x + 8, y + v.h - 8], [x + v.w - 8, y + v.h - 8]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" className="cb-roof" />)}
        <polygon points={`${v.cx - s + 8},${v.cy - s} ${v.cx + s - 8},${v.cy - s} ${v.cx + s},${v.cy - s + 8} ${v.cx + s},${v.cy + s - 8} ${v.cx + s - 8},${v.cy + s} ${v.cx - s + 8},${v.cy + s} ${v.cx - s},${v.cy + s - 8} ${v.cx - s},${v.cy - s + 8}`} className="cb-roof" />
        <circle cx={v.cx} cy={v.cy} r="13" className="cb-dome" />
        <circle cx={v.cx} cy={v.cy} r="2" className="cb-col" />
      </g>
    )
  }
  // Köşk: yuxarıdan dördüzlü dam — kvadrat və diaqonallar
  return (
    <g className="cb-pav" data-pav={v.id}>
      <rect x={x} y={y} width={v.w} height={v.h} rx="1.5" className="cb-roof" />
      <path d={`M${x} ${y} L${x + v.w} ${y + v.h} M${x + v.w} ${y} L${x} ${y + v.h}`} className="cb-ridge" />
      <circle cx={v.cx} cy={v.cy} r="2" className="cb-col" />
    </g>
  )
}

function Source({ s }) {
  if (s.kind === 'qanat') {
    // Kəhriz: quyu ağzı və ona doğru düzülmüş xidmət quyuları (nöqtələr)
    return (
      <g className="cb-source" data-source="qanat">
        {[0, 1, 2].map(i => <circle key={i} cx={s.x + 28 + i * 18} cy={s.y} r="2.6" className="cb-shaft" />)}
        <circle cx={s.x} cy={s.y} r="6" className="cb-well" />
      </g>
    )
  }
  if (s.kind === 'spring') {
    return (
      <g className="cb-source" data-source="spring">
        <circle cx={s.x} cy={s.y} r="7" className="cb-well" />
        <circle cx={s.x} cy={s.y} r="3" className="cb-shaft" />
      </g>
    )
  }
  if (s.kind === 'river') return null
  return <g className="cb-source" data-source={s.kind}><rect x={s.x - 4} y={s.y - 4} width="8" height="8" rx="1.5" className="cb-well" /></g>
}

export default function GardenPlan({ preset, flow, trees, jets, pavilion, beds, onBed }) {
  const uid = useId().replace(/:/g, '')
  const L = layoutOf(preset)
  const W = L.wall
  const jd = jetDelay(L)
  const svgCls = `cb-svg${flow ? ' is-flow' : ''}${jets ? ' is-jets' : ''}`
  return (
    <svg viewBox={`0 0 ${VB} ${VB}`} className={svgCls} aria-hidden="true" focusable="false" data-testid="cb-svg" data-preset={preset}>
      <defs>
        <clipPath id={`cbc${uid}`}>
          {L.channels.map(c => { const r = channelRect(c); return <rect key={c.id} x={r.x} y={r.y} width={r.w} height={r.h} /> })}
        </clipPath>
      </defs>
      <g key={preset}>
        {/* Ətraf və (Tac) çay */}
        <rect x="0" y="0" width={VB} height={VB} className="cb-ground" />
        {L.river && <rect x="0" y={L.river.y} width={VB} height={L.river.h} className="cb-river" />}

        {/* Hasar, bürclər, qalereya */}
        <rect x={W.x} y={W.y} width={W.w} height={W.h} className={`cb-floor${W.paved ? ' cb-floor--paved' : ''}`} />
        {W.arcade && <rect x={W.x + 10} y={W.y + 10} width={W.w - 20} height={W.h - 20} className="cb-arcade" />}
        {W.arcade && Array.from({ length: 13 }, (_, i) => W.x + 10 + ((W.w - 20) * i) / 12).flatMap(x => [
          <circle key={`t${x}`} cx={x} cy={W.y + 10} r="1.8" className="cb-col" />,
          <circle key={`b${x}`} cx={x} cy={W.y + W.h - 10} r="1.8" className="cb-col" />,
        ])}
        <rect x={W.x} y={W.y} width={W.w} height={W.h} className="cb-wall" />
        {W.towers && [[W.x, W.y], [W.x + W.w, W.y], [W.x, W.y + W.h], [W.x + W.w, W.y + W.h]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="11" className="cb-tower" />)}
        {L.gate && <rect x={L.gate.cx - L.gate.w / 2} y={L.gate.cy - L.gate.h / 2} width={L.gate.w} height={L.gate.h} rx="1.5" className="cb-roof" />}

        {/* Ləklər — toxunanda əkilir/boşalır */}
        {L.beds.map((b, i) => (
          <g key={i} className={`cb-bed${beds[i] ? ' is-planted' : ''}`} data-bed={i} onClick={() => onBed(i)}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={L.plant === 'hedge' ? 8 : 2} className="cb-bedbg" />
            {b.sub && <path d={bedSubPath(b)} className="cb-subwalk" />}
          </g>
        ))}

        {/* Arxların daş yatağı və hovuzların kənarı */}
        {L.channels.map(c => <path key={c.id} d={`M${c.x1} ${c.y1} L${c.x2} ${c.y2}`} className="cb-chan" style={{ strokeWidth: c.w + 4 }} />)}
        {L.feeds.map(f => <path key={f.id} d={ptsPath(f.pts)} className={`cb-feedbed${f.under ? ' is-under' : ''}`} />)}
        {L.pools.map(p => <PoolShape key={p.id} p={p} className="cb-basin" />)}

        {/* Su: bir dəfə «çəkilən» xətlər və dolan hovuzlar (son vəziyyət — tam görünür) */}
        <g className="cb-water">
          {L.feeds.map(f => <path key={f.id} d={ptsPath(f.pts)} pathLength="1" className={`cb-wline cb-wline--feed${f.under ? ' is-under' : ''}`} style={{ '--d': f.delay }} data-w={f.id} />)}
          {L.channels.map(c => <path key={c.id} d={`M${c.x1} ${c.y1} L${c.x2} ${c.y2}`} pathLength="1" className="cb-wline" style={{ '--d': c.delay, strokeWidth: c.w - 3 }} data-w={c.id} />)}
          {L.pools.map(p => <g key={p.id} className="cb-fill" style={{ '--d': p.delay }}><PoolShape p={p} inset={1.5} className="cb-pool" /></g>)}
        </g>
        {/* Axın ştrixləri — yalnız hərəkətə icazə varsa, transform ilə */}
        <g clipPath={`url(#cbc${uid})`}>
          {L.channels.map(c => (
            <g key={c.id} className={`cb-run cb-run--${dirOf(c)}`} style={{ '--d': c.delay + 0.6 }}>
              <path d={runLine(c)} className="cb-dash" />
            </g>
          ))}
        </g>

        {/* Ağaclar — əkilmiş ləklərdə, mücərrəd dairələr */}
        {trees && L.beds.map((b, i) => beds[i] && (
          <g key={i} className={`cb-trees cb-trees--${L.plant}`} data-trees={i}>
            {bedTrees(b, L.plant).map(p => <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={TREE_R[L.plant]} className="cb-tree" />)}
          </g>
        ))}

        {/* Fəvvarələr — su açıq və fəvvarələr seçilibsə */}
        {jets && L.jets.map(j => (
          <g key={`${j.x}-${j.y}`} className="cb-jet" style={{ '--d': jd }}>
            <circle cx={j.x} cy={j.y} r="3.2" className="cb-spray" />
            <circle cx={j.x} cy={j.y} r="1.3" className="cb-nozzle" />
          </g>
        ))}

        {/* Köşk / eyvan / türbə */}
        {pavilion && L.pavilions.map(v => <Pavilion key={v.id} v={v} />)}

        <Source s={L.source} />

        {/* Lək nömrələri — aşağıdakı düymələrlə eyni */}
        <g className="cb-marks">
          {L.beds.map((b, i) => (
            <g key={i} className="cb-mark">
              <circle cx={b.x + 11} cy={b.y + 11} r="8.5" />
              <text x={b.x + 11} y={b.y + 11.5} textAnchor="middle" dominantBaseline="middle">{i + 1}</text>
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

