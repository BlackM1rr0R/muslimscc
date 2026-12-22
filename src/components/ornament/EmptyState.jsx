import Icon from '../Icon'
import { mihrabPath } from '../../utils/archShape'
import '../../styles/EmptyState.css'

// ═══════════════════════════════════════════════════════
// Boş vəziyyət — həndəsi illüstrasiya ilə (.ui-empty üzərində)
//
// İllüstrasiya: mehrab tağının çərçivəsi, yavaş fırlanan 8 guşəli ulduz həlqəsi
// (iki kvadrat + nöqtə dairəsi) və ortada xətti ikon. Canlı varlıq YOXDUR.
// Hərəkət yalnız transform/opacity ilədir və bütöv <svg> qatında (kompozitorda;
// SVG daxilindəki elementlər animasiya olunmur). Siçanlı ekranda sonsuz yavaş fırlanma,
// toxunma ekranında bir dəfəlik açılış; hərəkət azaldılıbsa — statik (EmptyState.css).
//
//   <EmptyState icon="hifz" title="…" text="…" action={<button …/>} card role="status" />
// Mətnlər çağıran komponentdən gəlir (öz 5 dilli obyekti ilə).
// ═══════════════════════════════════════════════════════

// 8 guşəli ulduz (Rub əl-hizb): iki kvadrat, mərkəz (60, 60)
const sq = (rot, r) => Array.from({ length: 4 }, (_, i) => {
  const a = rot + (i * Math.PI) / 2
  return `${+(60 + r * Math.cos(a)).toFixed(2)},${+(60 + r * Math.sin(a)).toFixed(2)}`
}).join(' ')
// Mehrab tağı (utils/archShape — ayırıcı və kart başı ilə eyni forma): xarici və daxili xətt
const ARCH_OUT = mihrabPath(76, 108)
const ARCH_IN = mihrabPath(60, 96)
const STAR_A = sq(0, 34)
const STAR_B = sq(Math.PI / 4, 34)
const DOTS = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8
  return [+(60 + 46 * Math.cos(a)).toFixed(2), +(60 + 46 * Math.sin(a)).toFixed(2)]
})

export function EmptyArt({ icon }) {
  return (
    <span className="es-art" aria-hidden="true">
      {/* Arxa: mehrab tağı (statik) */}
      <svg className="es-art__arch" viewBox="0 0 120 120" focusable="false">
        <path d={ARCH_OUT} transform="translate(22 8)" />
        <path className="es-art__arch-in" d={ARCH_IN} transform="translate(30 20)" />
      </svg>
      {/* Fırlanan qat: ulduz + nöqtə həlqəsi */}
      <svg className="es-art__rot" viewBox="0 0 120 120" focusable="false">
        <polygon points={STAR_A} />
        <polygon points={STAR_B} />
        <circle cx="60" cy="60" r="22" />
        {DOTS.map(([x, y], i) => <circle key={i} className="es-art__dot" cx={x} cy={y} r={i % 2 ? 1.1 : 1.8} />)}
      </svg>
      {/* Nəfəs alan işıq (yalnız opacity/scale) */}
      <span className="es-art__glow" />
      {icon && <span className="es-art__icon"><Icon name={icon} size={24} /></span>}
    </span>
  )
}

/** compact — kiçik illüstrasiya (siyahının altındakı ikinci boş vəziyyət üçün) */
export default function EmptyState({ icon, title, text, action, card = false, compact = false, className = '', role, testId, children, ...rest }) {
  return (
    <div {...rest} className={`ui-empty ui-empty--art${compact ? ' ui-empty--art-sm' : ''}${card ? ' ui-empty--card' : ''}${className ? ` ${className}` : ''}`} role={role} data-testid={testId}>
      <EmptyArt icon={icon} />
      {title && <strong>{title}</strong>}
      {text && <p>{text}</p>}
      {children}
      {action}
    </div>
  )
}
