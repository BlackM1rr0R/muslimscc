// ═══════════════════════════════════════════════════════
// Xəritənin hərəkətsiz görünüşü (Stage3D-nin fonu): relyef şəkli + addımın dəstələri, oxları və yazıları SVG-də.
// Azaldılmış hərəkətdə və WebGL olmayanda bu qalır; 3D yüklənənə qədər də görünür.
// Kadr addımın view sahəsidir; en/hündürlük qabın ölçüsündən (yazı həmişə eyni piksel ölçüsündə olsun).
// ═══════════════════════════════════════════════════════
import { memo, useEffect, useRef, useState } from 'react'
import { WORLD, filmOf, stepSpan, groupAt, dotAt, arrowAt, labelsAt, lightAt, sideColor, clamp } from './choreo'
import { reliefUrl } from './mapData'

export default memo(function MapStill({ id, step, below, words, label }) {
  const ref = useRef(null)
  const [box, setBox] = useState({ w: 640, h: 400 })
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver !== 'function') return undefined
    const ro = new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (w && h) setBox({ w: Math.round(w), h: Math.round(h) }) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const film = filmOf(step.film), t = stepSpan(step).still, asp = box.w / box.h
  const vw = Math.min(WORLD.w, WORLD.h * asp, Math.max(step.view[2], step.view[2] * 0.62 * asp)), vh = vw / asp
  const x0 = clamp(step.view[0] - vw / 2, 0, WORLD.w - vw), y0 = clamp(step.view[1] - vh / 2, 0, WORLD.h - vh)
  const px = vw / box.w, R = clamp(px * 2.6, 8, 13), v = lightAt(film, t)
  const groups = film.groups.filter(g => !step.hide?.includes(g.id)).map(g => ({ g, s: groupAt(g, t) })).filter(q => q.s && (q.s.a ?? 1) > 0.05)

  // Yazılar: üst-üstə düşəni yuxarı / aşağı çək (en — təxmini, simvol sayından)
  const boxes = [], fs = 12.5 * px, labs = []
  for (const l of labelsAt(film, t, step, below)) {
    const text = words[l.text]
    if (!text) continue
    const w = (text.length * 7.4 + 16) * px, h = 23 * px
    if (l.x < x0 || l.x > x0 + vw || l.y < y0 - h || l.y > y0 + vh) continue
    const x = clamp(l.x - w / 2, x0 + 4 * px, x0 + vw - w - 4 * px)
    for (const s of [0, -1, 1, -2]) {
      const y = clamp(l.y - (l.down ? -8 * px : l.flag ? h + 6 * px : h / 2) + s * (h + 3 * px), y0 + 4 * px, y0 + vh - h - 4 * px)
      if (boxes.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1])) continue
      boxes.push([x, y, w, h]); labs.push({ ...l, text, x, y, w, h }); break
    }
  }
  return (
    <svg ref={ref} className="srm-still" viewBox={`${x0.toFixed(1)} ${y0.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} data-testid="srm-still">
      <image href={reliefUrl(id)} x="0" y="0" width={WORLD.w} height={WORLD.h} preserveAspectRatio="none" />
      {v > 0.05 && <rect x="0" y="0" width={WORLD.w} height={WORLD.h} fill={v > 1 ? '#1c2a55' : '#c98a4e'} opacity={(v > 1 ? 0.18 + 0.32 * (v - 1) : 0.18 * v).toFixed(2)} />}
      {film.arrows.map((a, i) => {
        const s = arrowAt(a, t), n = Math.max(3, Math.round(a.line.length * s.k))
        if (s.op < 0.05 || s.k <= 0) return null
        const q = a.line.slice(0, n), [x1, y1] = q[q.length - 1], [xa, ya] = q[q.length - 3], w = a.w, c = sideColor(a.side)
        const d = 'M' + q.map(p => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join('L')
        return (
          <g key={i} opacity={s.op.toFixed(2)} fill="none" strokeLinecap="round" strokeDasharray={a.dashed ? `${w * 1.2} ${w * 1.3}` : undefined}>
            <path d={d} stroke="#22160c" strokeOpacity=".55" strokeWidth={w + 9} /><path d={d} stroke={c} strokeWidth={w} />
            <path d={`M${w * 1.7} 0L${-w * 0.5} ${-w * 1.35}V${w * 1.35}Z`} transform={`translate(${x1.toFixed(0)} ${y1.toFixed(0)}) rotate(${(Math.atan2(y1 - ya, x1 - xa) * 180 / Math.PI).toFixed(1)})`} fill={c} stroke="#22160c" strokeWidth="4" strokeDasharray="none" />
          </g>
        )
      })}
      {groups.map(({ g, s }) => (
        <g key={g.id} fill={sideColor(g.side)} stroke="#1e140a" strokeWidth="2" opacity={s.a ?? 1}>
          {g.offs.map((_, k) => { const [x, y] = dotAt(g, s, k); return <circle key={k} cx={x.toFixed(0)} cy={y.toFixed(0)} r={R.toFixed(1)} /> })}
        </g>
      ))}
      {labs.map(l => (
        <g key={l.key} className="srm-still__lab">
          <rect x={l.x} y={l.y} width={l.w} height={l.h} rx={6 * px} fill={l.flag ? sideColor(l.side) : '#f8eed6'} fillOpacity={l.flag ? 1 : 0.92} stroke="#22160c" strokeOpacity=".5" strokeWidth={px} />
          <text x={l.x + l.w / 2} y={l.y + l.h * 0.69} textAnchor="middle" fontSize={fs} fontWeight="600" fill={l.flag ? '#fff' : '#3b2814'}>{l.text}</text>
        </g>
      ))}
    </svg>
  )
})
