// ═══════════════════════════════════════════════════════
// Böyük açar və onun tikməli kisəsi — SXEMATİK, ümumi forma (müəyyən bir açarın və ya kisənin surəti deyil).
// • Açar kisənin arxasında çəkilir; «kisəyə qoy» → açar yalnız transform (translateY) ilə aşağı enir və
//   kisənin ön üzü onu örtür. Azaldılmış hərəkətdə keçidsizdir (CSS).
// • Kisədəki qızılı xətlər YAZI DEYİL — mücərrəd bəzəkdir (kiswa/KiswaArt.abstractStroke). Canlı varlıq yoxdur.
// • Şəkil aria-hidden; idarə — səhifədəki düymə.
// ═══════════════════════════════════════════════════════
import { useId } from 'react'
import { abstractStroke } from '../kiswa/KiswaArt'

export default function KeyArt({ inBag }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 240 300" className={`kd-keysvg${inBag ? ' is-in' : ''}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`k${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3a1" />
          <stop offset=".5" stopColor="#d4a640" />
          <stop offset="1" stopColor="#8f6820" />
        </linearGradient>
        <linearGradient id={`b${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c6a4c" />
          <stop offset="1" stopColor="#173d2b" />
        </linearGradient>
      </defs>
      {/* Açar: halqa (bəzəkli), boyun, gövdə, diş */}
      <g className="kd-key">
        <g fill={`url(#k${uid})`} className="kd-key__metal">
          <circle cx="120" cy="34" r="24" />
          <rect x="114" y="56" width="12" height="10" rx="2" />
          <rect x="116" y="64" width="8" height="82" rx="3" />
          <path d="M124 118 h24 v8 h-6 v6 h6 v8 h-24 z" />
        </g>
        <circle cx="120" cy="34" r="13" className="kd-key__hole" />
        <circle cx="120" cy="34" r="18.5" className="kd-key__orn" />
        {[0, 1, 2, 3].map(i => {
          const a = (i * Math.PI) / 2 + Math.PI / 4
          return <circle key={i} cx={(120 + Math.cos(a) * 24).toFixed(1)} cy={(34 + Math.sin(a) * 24).toFixed(1)} r="4" fill={`url(#k${uid})`} className="kd-key__lobe" />
        })}
        <path d="M116 80 h8 M116 96 h8" className="kd-key__orn" />
      </g>
      {/* Kisə: ön üz açarın üstündədir */}
      <g className="kd-bag">
        <path d="M70 160 Q70 150 80 150 H160 Q170 150 170 160 L176 262 Q178 288 150 290 H90 Q62 288 64 262 Z" fill={`url(#b${uid})`} className="kd-bag__body" />
        <path d="M70 166 H170" className="kd-bag__gold" />
        <path d="M72 174 H168" className="kd-bag__gold kd-thin" />
        <rect x="90" y="188" width="60" height="70" rx="6" className="kd-bag__gold" />
        <path d={abstractStroke(94, 52, 200, 16, 1)} className="kd-bag__gold kd-script" />
        <path d={abstractStroke(94, 52, 226, 16, 3)} className="kd-bag__gold kd-script" />
        <path d="M80 150 Q120 140 160 150" className="kd-bag__cord" />
        {[96, 108, 120, 132, 144].map(x => <path key={x} d={`M${x} 290 v8`} className="kd-bag__gold kd-thin" />)}
      </g>
    </svg>
  )
}
