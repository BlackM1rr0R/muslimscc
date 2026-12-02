// /under-the-dome — SVG: qübbəyə aşağıdan baxış sxemi (3D-nin əvəzi). Baxış bucağı ilə fırlanır. Yazı və canlı təsviri yoxdur.
import { UD_DOMES } from './udData'

export default function UdFallback({ dome, yaw, label }) {
  const d = UD_DOMES.find(x => x.id === dome) || UD_DOMES[0]
  const n = d.windows
  return (
    <svg className={`s3-svg ud-svg ud-svg--${d.id}`} viewBox="0 0 360 360" role="img" aria-label={label} data-testid="ud-svg" data-dome={d.id}>
      <rect width="360" height="360" className="ud-wall" />
      <g transform={`rotate(${yaw} 180 180)`}>
        {d.id === 'suleymaniye'
          ? <><path d="M60 100a120 100 0 0 1 240 0zM60 260a120 100 0 0 0 240 0z" className="ud-half" /><rect x="60" y="60" width="240" height="240" className="ud-square" />{[[46, 46], [290, 46], [46, 290], [290, 290]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="24" height="24" className="ud-pier" />)}</>
          : <>{[45, 135, 225, 315].map(a => <ellipse key={a} cx="180" cy="46" rx="44" ry="34" transform={`rotate(${a} 180 180)`} className="ud-half" />)}<ellipse cx="180" cy="40" rx="42" ry="32" className="ud-half" />{[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(a => <circle key={a} cx="180" cy="46" r="13" transform={`rotate(${a} 180 180)`} className="ud-pier" />)}</>}
        <circle cx="180" cy="180" r="120" className="ud-dome" />
        {Array.from({ length: n }, (_, i) => (
          <g key={i} transform={`rotate(${(i * 360) / n} 180 180)`}>
            <line x1="180" y1="60" x2="180" y2="154" className="ud-rib" /><rect x="186" y="65" width="9" height="17" rx="4.5" className="ud-win" transform="rotate(4 190 74)" />
            <path d="M180 92q7 12 0 30q-7-18 0-30z" className={i % 2 ? 'ud-leaf' : 'ud-leaf is-2'} />
          </g>
        ))}
        <circle cx="180" cy="180" r="94" className="ud-band" /><circle cx="180" cy="180" r="26" className="ud-apex" />
      </g>
    </svg>
  )
}
