// /cordoba-mosque — SVG: (1) ikiqat tağların sxemi (3D-nin əvəzi), (2) plan — mərhələlər və gəzənin yeri. Canlı təsviri yoxdur.
import { CB_PHASES } from './cordobaData'

const arc = (cx, cy, r, a0, a1) => `${cx + Math.cos(a0) * r} ${cy - Math.sin(a0) * r}A${r} ${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} 0 ${cx + Math.cos(a1) * r} ${cy - Math.sin(a1) * r}`
function Arch({ cx, cy, r, t, below, n }) {
  const from = -below, s = (Math.PI + 2 * below) / n
  return Array.from({ length: n }, (_, i) => {
    const a = from + i * s, b = a + s
    const R = r + t
    return <path key={i} className={i % 2 ? 'cb-white' : 'cb-red'} d={`M${arc(cx, cy, r, a, b)}L${cx + Math.cos(b) * R} ${cy - Math.sin(b) * R}A${R} ${R} 0 0 1 ${cx + Math.cos(a) * R} ${cy - Math.sin(a) * R}z`} />
  })
}

export function ArchesSvg({ label }) {
  return (
    <svg className="s3-svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} data-testid="cb-svg">
      <rect width="640" height="360" className="cb-dark" /><rect y="318" width="640" height="42" className="cb-floor" />
      {[-40, 120, 280, 440, 600].map(x => (
        <g key={x}>
          <rect x={x + 69} y="205" width="22" height="115" className="cb-col" /><path d={`M${x + 60} 182h40l-8 23h-24z`} className="cb-cap" /><rect x={x + 62} y="92" width="36" height="92" className="cb-pier" />
        </g>
      ))}
      {[-40, 120, 280, 440].map(x => <g key={x}><Arch cx={x + 160} cy={168} r={56} t={22} below={0.38} n={13} /><Arch cx={x + 160} cy={94} r={60} t={26} below={0} n={15} /></g>)}
    </svg>
  )
}

/** Plan: şimal yuxarıda, qiblə divarı aşağıda; şərq sağda. pos — nefin uzunluğu boyunca 0..1 */
export function CordobaPlan({ phase, pos, label }) {
  const ph = CB_PHASES[phase], U = 6, X0 = 24, Y0 = 16
  const blocks = [
    { id: 'rahman1', x: 0, y: 0, w: 11, h: 12 }, { id: 'rahman2', x: 0, y: 12, w: 11, h: 8 },
    { id: 'hakam', x: 0, y: 20, w: 11, h: 12 }, { id: 'mansur', x: 11, y: 0, w: 8, h: 32 },
  ]
  return (
    <svg className="cb-plan" viewBox="0 0 170 224" role="img" aria-label={label} data-testid="cb-plan" data-phase={ph.id}>
      {blocks.map((b, i) => (
        <g key={b.id} className={`cb-block cb-block--${i}${i <= phase ? ' is-on' : ''}`} data-on={i <= phase ? 'yes' : 'no'}>
          <rect x={X0 + b.x * U} y={Y0 + b.y * U} width={b.w * U} height={b.h * U} />
          {i <= phase && Array.from({ length: b.w - 1 }, (_, k) => <line key={k} x1={X0 + (b.x + k + 1) * U} x2={X0 + (b.x + k + 1) * U} y1={Y0 + b.y * U} y2={Y0 + (b.y + b.h) * U} />)}
        </g>
      ))}
      <line className="cb-qibla" x1={X0} x2={X0 + 11 * U} y1={Y0 + ph.bays * U} y2={Y0 + ph.bays * U} />
      <circle className="cb-me" cx={X0 + 5.5 * U} cy={Y0 + pos * ph.bays * U} r="5" data-testid="cb-me" />
    </svg>
  )
}
