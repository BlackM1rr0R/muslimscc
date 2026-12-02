// ═══════════════════════════════════════════════════════
// Nəştifan dəyirmanının SXEMATİK planı (yuxarıdan) və kəsiyi (iki mərtəbə). Canlı varlıq yoxdur.
// • Plan: yuxarıda giriş açıqlığı (sağ yarı), sol yarıda yarımdivar; çarx 8 pərli. Külək oxları bucaqla dönür.
// • Kəsik: küləyin çıxdığı tərəfdən baxış — plan ilə eyni x oxu; üstdə çarx, altda daşlar.
// • Fırlanma: useFrames → atributlar birbaşa yazılır (React render yoxdur); ilk kadr sabitdir (REST).
// • Şəkillər aria-hidden; eyni məlumat status mətnindədir.
// ═══════════════════════════════════════════════════════
import { useId, useRef } from 'react'
import { useFrames } from '../craft/useFrames'
import { BLADES, REST, blade, dirAngle, stateFor, turnRate } from './nashtifanModel'

const K = Array.from({ length: BLADES }, (_, k) => k)
const R = 52
const SR = 58

export default function NashtifanArt({ wind, reduced, t }) {
  const uid = useId().replace(/:/g, '')
  const box = useRef(null)
  const rotor = useRef(null)
  const stone = useRef(null)
  const sails = useRef([])
  const angle = useRef(REST)
  const state = stateFor(wind)
  const rate = turnRate(wind)
  const turning = rate > 0

  useFrames(box, turning && !reduced, (dt) => {
    angle.current = (angle.current + dt * rate * 360) % 360
    const a = angle.current
    rotor.current?.setAttribute('transform', `rotate(${a.toFixed(1)} 130 130)`)
    K.forEach(k => {
      const b = blade(a, k, SR)
      const el = sails.current[k]
      if (!el) return
      el.setAttribute('x', (150 + b.x - 5).toFixed(1))
      el.setAttribute('opacity', b.z > 0 ? '1' : '0.45')
    })
    const s = blade(a, 0, 40)
    stone.current?.setAttribute('x', (150 + s.x - 4).toFixed(1))
    stone.current?.setAttribute('opacity', s.z > 0 ? '1' : '0')
  })

  const mark = (n, x, y) => <g className="crf-mark" transform={`translate(${x} ${y})`}><circle r="10" /><text textAnchor="middle" y="4.2">{n}</text></g>

  return (
    <div ref={box} className="nst-arts" data-testid="nst-art" data-state={state} data-turning={turning ? 'yes' : 'no'}>
      <div className="nst-art">
        <p className="nst-art__t">{t.planTitle}</p>
        <svg viewBox="0 0 260 260" className="crf-svg" aria-hidden="true" focusable="false" direction="ltr">
          <defs>
            <marker id={`nsw${uid}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" className="nst-head" /></marker>
          </defs>
          <rect width="260" height="260" className="nst-ground" />
          <rect x="72" y="62" width="116" height="136" className="nst-floor" />
          <path d="M66 58 V202 M194 58 V202" className="nst-wall" />
          <path d="M66 58 H130" className="nst-wall" />
          {wind.mat !== 'open' && <path d={wind.mat === 'half' ? 'M130 58 H162' : 'M130 58 H194'} className="nst-mat" data-testid="nst-mat" />}
          <g ref={rotor} transform={`rotate(${REST} 130 130)`}>
            {K.map(k => {
              const b = blade(0, k, R)
              return <path key={k} d={`M130 130 L${130 + b.x} ${130 + +(R * b.z).toFixed(1)}`} className={`nst-sail${k === 0 ? ' is-first' : ''}`} />
            })}
            <circle cx="130" cy="130" r="8" className="nst-hub" />
          </g>
          {turning && (
            <g className="nst-flow">
              <path d="M162 40 V118" markerEnd={`url(#nsw${uid})`} />
              <path d="M162 150 V228" markerEnd={`url(#nsw${uid})`} />
            </g>
          )}
          {turning && <path d="M184 96 A64 64 0 0 1 184 164" className="nst-turn" markerEnd={`url(#nsw${uid})`} data-testid="nst-turn" />}
          {wind.speed > 0 && (
            <g transform={`rotate(${dirAngle(wind.dir)} 130 130)`} className="nst-wind" data-testid="nst-wind" data-dir={wind.dir}>
              {[104, 130, 156].map(x => <path key={x} d={`M${x} 4 V${(16 + wind.speed * 0.16).toFixed(1)}`} markerEnd={`url(#nsw${uid})`} />)}
            </g>
          )}
          {mark(1, 178, 58)}
          {mark(2, 92, 176)}
          {mark(6, 144, 40)}
        </svg>
      </div>
      <div className="nst-art">
        <p className="nst-art__t">{t.sectionTitle}</p>
        <svg viewBox="0 0 300 340" className="crf-svg" aria-hidden="true" focusable="false" direction="ltr">
          <rect width="300" height="340" className="nst-sky" />
          <rect y="318" width="300" height="22" className="nst-ground" />
          {/* Üst mərtəbə: divarlar, uzun tir, ox, pərlər */}
          <path d="M66 44 V196 M234 44 V196" className="nst-wall nst-wall--up" />
          <path d="M52 40 H248" className="nst-beam" />
          {K.map(k => {
            const b = blade(REST, k, SR)
            return <rect key={k} ref={(el) => { sails.current[k] = el }} x={150 + b.x - 5} y="62" width="10" height="118" opacity={b.z > 0 ? 1 : 0.45} className="nst-reed" />
          })}
          <path d="M92 76 H208 M92 120 H208 M92 166 H208" className="nst-spoke" />
          <path d="M150 36 V262" className="nst-shaft" />
          {/* Alt mərtəbə: tağlı otaq, daşlar, un */}
          <path d="M40 196 H260 V318 H40 Z" className="nst-room" />
          <path d="M40 196 H260" className="nst-wall" />
          <path d="M40 196 V318 M260 196 V318" className="nst-wall" />
          <path d="M150 196 V262" className="nst-shaft" />
          <rect x="106" y="262" width="88" height="16" rx="3" className="nst-stone" data-testid="nst-stone" />
          <rect ref={stone} x={150 + blade(REST, 0, 40).x - 4} y="264" width="8" height="12" className="nst-notch" />
          <rect x="102" y="281" width="96" height="18" rx="3" className="nst-stone nst-stone--low" />
          <path d="M96 318 V299 H204 V318 Z" className="nst-base" />
          {turning && <path d="M84 318 Q94 304 102 318 Z M198 318 Q206 304 216 318 Z" className="nst-flour" data-testid="nst-flour" />}
          {mark(2, 92, 92)}
          {mark(3, 150, 222)}
          {mark(4, 222, 40)}
          {mark(5, 222, 284)}
        </svg>
      </div>
    </div>
  )
}
