// /nabawi-expansions — mənbə sətri: [{ label, url, lang }]. Mənbə adları xarici dildədir — lang atributu ilə
// (routes.spec «başqa dilin izi» testi onları səhifə mətnindən çıxarır). /sebil-dəki SbSources ilə eyni görünüş.
import Icon from '../Icon'

export default function NxSources({ items, title, className = '' }) {
  return (
    <p className={`nx-src ${className}`}>
      <Icon name="learn" size={14} /> <span>{title}:</span>{' '}
      {items.map((s, i) => (
        <span key={s.url}>
          {i > 0 && ' · '}
          <a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a>
        </span>
      ))}
    </p>
  )
}
