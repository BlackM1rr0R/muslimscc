// /round-city-baghdad — SVG plan (3D-nin əvəzi və mətn alternativi): addım-addım. Şimal yuxarıda. Canlı təsviri yoxdur.
import { RC, RC_GATES, atAz, ringSlots } from './rcData'

const K = 13, C = 180
const xy = (az, r) => { const [x, z] = atAz(az, r); return [C + x * K, C + z * K] }
const HOUSES = ringSlots(64, 5)

export default function RcFallback({ step, yaw, label, gates }) {
  const on = (i) => step >= i
  return (
    <svg className="s3-svg s3-svg--plan" viewBox="0 0 360 360" role="img" aria-label={label} data-testid="rc-svg" data-step={step}>
      <rect width="360" height="360" className="rc-ground" />
      <g transform={`rotate(${yaw} ${C} ${C})`}>
        {on(1) && <circle cx={C} cy={C} r={(RC.moatIn + RC.moatOut) / 2 * K} className="rc-moat" data-part="moat" />}
        <circle cx={C} cy={C} r={RC.main * K} className="rc-plan" />
        <circle cx={C} cy={C} r={RC.inner * K} className="rc-trace" /><circle cx={C} cy={C} r={3 * K} className="rc-trace" />
        {RC_GATES.map(g => { const [a, b] = xy(g.az, 1.6), [c, d] = xy(g.az, on(3) ? RC.moatOut : RC.main); return <line key={g.id} x1={a} y1={b} x2={c} y2={d} className="rc-road" /> })}
        {on(2) && <g data-part="walls"><circle cx={C} cy={C} r={RC.wall1 * K} className="rc-wall is-thin" /><circle cx={C} cy={C} r={RC.main * K} className="rc-wall" /></g>}
        {on(4) && <g data-part="ring">{HOUSES.map(az => <g key={az}>{[RC.ringIn + 0.4, RC.ringOut - 0.4].map(r => { const [x, y] = xy(az, r); return <rect key={r} x={x - 4} y={y - 4} width="8" height="8" transform={`rotate(${az} ${x} ${y})`} className="rc-house" /> })}</g>)}<circle cx={C} cy={C} r={RC.inner * K} className="rc-wall is-thin" /></g>}
        {on(3) && RC_GATES.map(g => { const [x, y] = xy(g.az, RC.main); return <rect key={g.id} x={x - 10} y={y - 10} width="20" height="20" transform={`rotate(${g.az} ${x} ${y})`} className="rc-gate" data-testid="rc-gate" data-gate={g.id} /> })}
        {on(5) && <g data-part="centre"><rect x={C - 20} y={C - 20} width="40" height="40" className="rc-palace" /><circle cx={C} cy={C} r="11" className="rc-dome" /><rect x={C + 24} y={C - 12} width="24" height="24" className="rc-mosque" /></g>}
      </g>
      {on(3) && RC_GATES.map(g => { const [x, y] = xy(g.az + yaw, 9.2); return <text key={g.id} x={x} y={y} textAnchor="middle" className="rc-label">{gates[g.id].short}</text> })}
    </svg>
  )
}
