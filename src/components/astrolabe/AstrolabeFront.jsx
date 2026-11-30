// ═══════════════════════════════════════════════════════
// /astrolabe — usturlabın ön üzü (SVG): ana gövdə + kənar şkala, lövhə (enliyə görə), örümçək, xətkeş.
// • Lövhə xətləri yalnız φ-dən asılıdır (useMemo); örümçək və xətkeş CSS transform: rotate() ilə fırlanır
//   (yalnız transform — layout yoxdur). Keçid yalnız «anim» sinfində və azaldılmış hərəkətdə yoxdur (CSS).
// • Barmaqla/siçanla sürükləmə: onDrag(Δbucaq) — valideyn örümçəyi və ya xətkeşi fırladır.
// • Ulduz adları fırlanmayan qatda (oxunaqlı); bürc fiqurları yoxdur — yalnız göstəricilər.
// ═══════════════════════════════════════════════════════
import { useMemo, useRef } from 'react'
import {
  R_EQ, R_CAN, R_CAP, ECLIPTIC, RAD, polar, almucantar, zenithPt, azimuthPath, eclPt, retePt, rotPt,
} from './astroMath'
import { AS_STARS } from './astroData'

const LIMB_IN = R_CAP + 2       // şkalanın daxili kənarı
const LIMB_OUT = R_CAP + 34     // ana gövdənin xarici kənarı
const VB = { x: -190, y: -230, w: 380, h: 420 }
const f1 = (n) => n.toFixed(1)

// Kənar şkala: 5°-dən bir kiçik, 15°-dən (saat) uzun xətt — statik
const TICKS = (() => {
  const out = []
  for (let a = 0; a < 360; a += 5) {
    const long = a % 15 === 0
    const [x1, y1] = polar(a, LIMB_IN)
    const [x2, y2] = polar(a, LIMB_IN + (long ? 11 : 6))
    out.push({ a, long, d: `M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}` })
  }
  return out
})()
// Saatlar: yuxarı 12 (günorta), sağ 18, aşağı 24, sol 6
const HOURS = Array.from({ length: 24 }, (_, i) => {
  const h = i + 1
  const [x, y] = polar((h - 12) * 15, LIMB_IN + 21)
  return { h, x: f1(x), y: f1(y + 3.5) }
})

// Örümçək — örümçəyin öz koordinatında (LST = 0), statik
const RETE = (() => {
  const ticks = []
  for (let lon = 0; lon < 360; lon += 30) {
    const [x, y] = eclPt(lon)
    const dx = x - ECLIPTIC.cx, dy = y, len = Math.hypot(dx, dy)
    const ux = dx / len, uy = dy / len
    ticks.push(`M${f1(x - ux * 5)} ${f1(y - uy * 5)}L${f1(x + ux * 5)} ${f1(y + uy * 5)}`)
  }
  const stars = AS_STARS.map(s => {
    const [x, y] = retePt(s.ra, s.dec)
    const r = Math.hypot(x, y)
    // Göstərici: ucu ulduzda, gövdəsi mərkəzə (xaricdəkilər) və ya kənara (daxildəkilər) doğru
    const out = r < R_EQ * 0.9 ? 1 : -1
    const ux = (x / r) * out, uy = (y / r) * out
    const bx = x + ux * 15, by = y + uy * 15            // göstəricinin əsası
    const px = -uy * 4, py = ux * 4                      // perpendikulyar
    const ptr = `M${f1(x)} ${f1(y)}L${f1(bx + px)} ${f1(by + py)}Q${f1(bx + ux * 4)} ${f1(by + uy * 4)} ${f1(bx - px)} ${f1(by - py)}Z`
    // Dayaq: göstəricinin əsasından ən yaxın halqaya (radial)
    const toR = out > 0 ? R_CAP : Math.max(16, r - 34)
    const strut = `M${f1(bx)} ${f1(by)}L${f1((x / r) * toR)} ${f1((y / r) * toR)}`
    return { id: s.id, x, y, ptr, strut }
  })
  return { ticks, stars }
})()

export default function AstrolabeFront({ phi, lst, rule, sunLon, target, starId, labels, ariaLabel, anim, onDrag, t }) {
  const svg = useRef(null)
  const drag = useRef(null)

  const plate = useMemo(() => {
    const almu = [10, 20, 30, 40, 50, 60, 70, 80].map(a => almucantar(a, phi))
    const azi = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(az => azimuthPath(az, phi))
    return { almu, azi, horizon: almucantar(0, phi), twilight: almucantar(-18, phi), zenith: zenithPt(phi) }
  }, [phi])
  const tgt = useMemo(() => (target == null ? null : almucantar(target, phi)), [target, phi])
  const sun = useMemo(() => eclPt(sunLon), [sunLon])

  // Sürükləmə: göstəricinin mərkəzə görə bucağı (dərəcə, yuxarıdan saat əqrəbi ilə)
  const angleAt = (e) => {
    const r = svg.current.getBoundingClientRect()
    const cx = r.left + (-VB.x / VB.w) * r.width
    const cy = r.top + (-VB.y / VB.h) * r.height
    return Math.atan2(e.clientX - cx, -(e.clientY - cy)) / RAD
  }
  const onDown = (e) => {
    if (!onDrag) return
    drag.current = angleAt(e)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e) => {
    if (drag.current == null) return
    const a = angleAt(e)
    let d = a - drag.current
    if (d > 180) d -= 360
    if (d < -180) d += 360
    drag.current = a
    if (d) onDrag(d)
  }
  const onUp = () => { drag.current = null }

  return (
    <svg ref={svg} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className={`as-front${anim ? ' is-anim' : ''}`}
      role="img" aria-label={ariaLabel} data-testid="as-front" direction="ltr"
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <defs>
        <radialGradient id="as-brass" cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#f3d98f" /><stop offset="55%" stopColor="#c99a3c" /><stop offset="100%" stopColor="#7d5a1d" />
        </radialGradient>
        <radialGradient id="as-platefill" cx="42%" cy="36%" r="80%">
          <stop offset="0%" stopColor="#f7e7b5" /><stop offset="100%" stopColor="#d3ab57" />
        </radialGradient>
        <clipPath id="as-clip"><circle r={R_CAP} /></clipPath>
      </defs>
      {/* Tac (kürsü) və asma halqası — həndəsi */}
      <circle cx="0" cy={-LIMB_OUT - 30} r="9" className="as-ring" />
      <path d={`M-30 ${-LIMB_OUT + 6} Q-24 ${-LIMB_OUT - 22} 0 ${-LIMB_OUT - 21} Q24 ${-LIMB_OUT - 22} 30 ${-LIMB_OUT + 6} Z`} className="as-throne" />
      <path d={`M-12 ${-LIMB_OUT - 4} L0 ${-LIMB_OUT - 15} L12 ${-LIMB_OUT - 4} L0 ${-LIMB_OUT + 6} Z`} className="as-throne__star" />
      {/* Ana gövdə və şkala */}
      <circle r={LIMB_OUT} className="as-mater" />
      <circle r={LIMB_IN} className="as-limb-in" />
      <g className="as-ticks">{TICKS.map(k => <path key={k.a} d={k.d} className={k.long ? 'is-long' : undefined} />)}</g>
      <g className="as-hours">{HOURS.map(h => <text key={h.h} x={h.x} y={h.y} textAnchor="middle">{h.h}</text>)}</g>

      {/* Lövhə */}
      <g clipPath="url(#as-clip)">
        <circle r={R_CAP} className="as-plate" />
        <g className="as-azi">{plate.azi.map((d, i) => <path key={i} d={d} />)}</g>
        <circle r={R_CAN} className="as-trop" />
        <circle r={R_EQ} className="as-eq" />
        <path d={`M0 ${-R_CAP}V${R_CAP}M${-R_CAP} 0H${R_CAP}`} className="as-mer" />
        <g className="as-almu">{plate.almu.map((c, i) => <circle key={i} cy={f1(c.cy)} r={f1(c.r)} />)}</g>
        <circle cy={f1(plate.twilight.cy)} r={f1(plate.twilight.r)} className="as-twi" />
        <circle cy={f1(plate.horizon.cy)} r={f1(plate.horizon.r)} className="as-hor" />
        {tgt && <circle cy={f1(tgt.cy)} r={f1(tgt.r)} className="as-target" data-testid="as-target" />}
        <circle cx="0" cy={f1(plate.zenith[1])} r="2.6" className="as-zen" />
        <text x={-R_EQ + 3} y="13" className="as-dir" textAnchor="start">{t.eastLabel}</text>
        <text x={R_EQ - 3} y="13" className="as-dir" textAnchor="end">{t.westLabel}</text>
      </g>

      {/* Örümçək — LST qədər fırlanır */}
      <g className="as-rete" style={{ transform: `rotate(${lst}deg)` }} data-testid="as-rete">
        <circle r={R_CAP - 3} className="as-rete__rim" />
        <path d={`M0 ${-(R_CAP - 3)}V${R_CAP - 3}`} className="as-rete__bar" />
        <circle cx={f1(ECLIPTIC.cx)} r={f1(ECLIPTIC.r)} className="as-rete__ecl" />
        <circle cx={f1(ECLIPTIC.cx)} r={f1(ECLIPTIC.r - 7)} className="as-rete__ecl2" />
        <g className="as-rete__ticks">{RETE.ticks.map((d, i) => <path key={i} d={d} />)}</g>
        {RETE.stars.map(s => (
          <g key={s.id} className={`as-ptr${s.id === starId ? ' is-on' : ''}`} data-star={s.id}>
            <path d={s.strut} className="as-ptr__strut" />
            <path d={s.ptr} className="as-ptr__blade" />
            <circle cx={f1(s.x)} cy={f1(s.y)} r="1.8" className="as-ptr__tip" />
          </g>
        ))}
        <g transform={`translate(${f1(sun[0])} ${f1(sun[1])})`} className="as-sun" data-testid="as-sun">
          {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
            const [x1, y1] = polar(a, 6.5), [x2, y2] = polar(a, 10)
            return <path key={a} d={`M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`} className="as-sun__ray" />
          })}
          <circle r="5" className="as-sun__disc" />
        </g>
        <circle r="7" className="as-pin" />
      </g>

      {/* Ulduz adları — fırlanmayan qat */}
      <g className="as-names" clipPath="url(#as-clip)">
        {RETE.stars.map(s => {
          const [x, y] = rotPt([s.x, s.y], lst)
          const right = x < R_CAP - 46
          return (
            <text key={s.id} x={f1(x + (right ? 5 : -5))} y={f1(y - 5)} textAnchor={right ? 'start' : 'end'}
              className={s.id === starId ? 'is-on' : undefined} lang={labels.lang}>{labels.names[s.id]}</text>
          )
        })}
      </g>

      {/* Xətkeş (rule) */}
      <g className="as-rule" style={{ transform: `rotate(${rule}deg)` }} data-testid="as-rule">
        <path d={`M-4 ${R_CAP * 0.55}L-3 ${-LIMB_IN + 2}L0 ${-LIMB_IN - 12}L3 ${-LIMB_IN + 2}L4 ${R_CAP * 0.55}Z`} className="as-rule__bar" />
        <path d={`M0 ${R_CAP * 0.5}V${-LIMB_IN - 10}`} className="as-rule__fid" />
      </g>
      <circle r="3" className="as-pin__head" />
    </svg>
  )
}
