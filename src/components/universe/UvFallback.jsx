// /universe-to-kaaba — statik SVG (WebGL yoxdursa və ya hərəkət azaldılıbsa): seçilmiş pillənin sxemi. Canlı təsviri yoxdur.
const STARS = Array.from({ length: 70 }, (_, i) => [((i * 137.5) % 640), ((i * 83.3 + (i % 7) * 19) % 360), 0.7 + (i % 3) * 0.5])

function Scene({ id }) {
  if (id === 'cosmos') return <g className="uv-cosmos">{STARS.map(([x, y], i) => <ellipse key={i} cx={(x * 1.7) % 640} cy={(y * 1.3) % 360} rx={2 + (i % 4)} ry={1.2 + (i % 2)} transform={`rotate(${i * 37} ${(x * 1.7) % 640} ${(y * 1.3) % 360})`} />)}</g>
  if (id === 'galaxy') return (
    <g className="uv-galaxy" transform="translate(320 180) scale(1 .55)">
      {[0, 90, 180, 270].map(a => <path key={a} transform={`rotate(${a})`} d="M20 0C60 60 10 130-70 130-170 130-220 40-190-40" />)}
      <circle r="26" className="uv-core" /><circle cx="118" cy="0" r="6" className="uv-sun" />
    </g>
  )
  if (id === 'solar') return (
    <g transform="translate(320 180)">
      {[26, 42, 60, 78, 110, 146, 184, 222].map((r, i) => <g key={r}><ellipse rx={r * 1.3} ry={r * 0.72} className={i === 2 ? 'uv-orbit is-earth' : 'uv-orbit'} /><circle cx={r * 1.3 * Math.cos(0.9 + i * 1.7)} cy={r * 0.72 * Math.sin(0.9 + i * 1.7)} r={i === 2 ? 6 : 4} className={i === 2 ? 'uv-earth' : 'uv-planet'} /></g>)}
      <circle r="13" className="uv-sun" />
    </g>
  )
  if (id === 'earth') return (
    <g transform="translate(320 180)">
      <circle r="140" className="uv-sea" />
      {[-90, -45, 0, 45, 90].map(y => <ellipse key={y} cy={y} rx={Math.sqrt(140 * 140 - y * y)} ry="8" className="uv-grat" />)}
      {[0, 50, 100].map(x => <ellipse key={x} rx={x} ry="140" className="uv-grat" />)}
      <circle cx="0" cy="-50" r="9" className="uv-pin" /><circle cx="0" cy="-50" r="3" className="uv-dot" />
    </g>
  )
  if (id === 'arabia') return (
    <g>
      <rect width="640" height="360" className="uv-sea" />
      <path className="uv-land" d="M0 0H640V120L470 108 420 60 385 70 420 130 500 150 470 220 330 300 300 296 262 210 190 80 176 52 120 60 0 40z" />
      <path className="uv-land" d="M0 60 110 70 150 110 235 260 290 330 360 345 330 360H0z" />
      <circle cx="244" cy="172" r="9" className="uv-pin" /><circle cx="244" cy="172" r="3" className="uv-dot" />
    </g>
  )
  if (id === 'makkah') return (
    <g>
      <rect width="640" height="360" className="uv-sand" />
      <path className="uv-hill" d="M0 230 90 110 170 200 240 130 300 220V360H0z" /><path className="uv-hill is-2" d="M640 240 560 100 480 190 410 120 350 220V360H640z" />
      <ellipse cx="320" cy="290" rx="90" ry="28" className="uv-marble" /><rect x="310" y="266" width="20" height="22" className="uv-dot" />
    </g>
  )
  return (
    <g>
      <rect width="640" height="360" className="uv-sky" />
      <ellipse cx="320" cy="290" rx="280" ry="62" className="uv-marble" />
      {[250, 200, 150].map(r => <ellipse key={r} cx="320" cy="290" rx={r} ry={r * 0.22} className="uv-ringline" />)}
      <path className="uv-kaaba" d="M236 130 320 112V296L236 276z" /><path className="uv-kaaba is-2" d="M404 130 320 112V296L404 276z" />
      <path className="uv-belt" d="M236 170 320 160V178L236 187zM404 170 320 160V178L404 187z" />
    </g>
  )
}

export default function UvFallback({ id, label }) {
  const dark = ['cosmos', 'galaxy', 'solar', 'earth'].includes(id)
  return (
    <svg className="s3-svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} data-testid="uv-svg" data-stage={id}>
      {dark && <><rect width="640" height="360" className="uv-night" />{STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} className="uv-star" />)}</>}
      <Scene id={id} />
    </svg>
  )
}
