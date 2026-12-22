import { mihrabPath } from '../../utils/archShape'

// ═══════════════════════════════════════════════════════
// İncə bölmə ayırıcısı: iki tərəfdə xətt, ortada kiçik mehrab tağı (utils/archShape —
// Osmanlı «pencî» kemeri) və içində 8 guşəli ulduz (iki kvadrat). Yalnız bəzəkdir
// (aria-hidden), animasiya yoxdur, simmetrikdir — RTL-də eynidir. Stil: styles/arch.css.
//   align="start" — başlığın üstündə başlanğıca düzlənmiş qısa variant
// ═══════════════════════════════════════════════════════

// Forma sabitdir — modul yüklənəndə bir dəfə hesablanır (prerender ilə eyni nəticə)
const MIHRAB = mihrabPath(14, 21)
const star = (cx, cy, r) => {
  const sq = (rot) => Array.from({ length: 4 }, (_, i) => {
    const a = rot + (i * Math.PI) / 2
    return `${+(cx + r * Math.cos(a)).toFixed(2)},${+(cy + r * Math.sin(a)).toFixed(2)}`
  }).join(' ')
  return [sq(0), sq(Math.PI / 4)]
}
const STAR = star(23, 14.5, 3.4)

export default function ArchDivider({ align = 'center', className = '' }) {
  return (
    <div className={`ui-arch-div${align === 'start' ? ' ui-arch-div--start' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg viewBox="0 0 46 24" focusable="false">
        <path d={MIHRAB} transform="translate(16 2)" />
        <polygon className="ui-arch-div__star" points={STAR[0]} />
        <polygon className="ui-arch-div__star" points={STAR[1]} />
      </svg>
    </div>
  )
}
