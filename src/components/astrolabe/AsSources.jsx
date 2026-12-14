// /astrolabe — mənbə sətri: [{ label, url, lang }]. Mənbə adları xarici dildədir — lang atributu ilə
// (routes.spec «başqa dilin izi» testi onları səhifə mətnindən çıxarır). /caravanserai-dəki CvSources ilə eyni görünüş.
import Icon from '../Icon'

export default function AsSources({ items, title, className = '' }) {
  return (
    <p className={`as-src ui-src ${className}`}>
      <Icon name="learn" size={14} /> <span>{title}:</span>{' '}
      {items.map((s) => (
        <span key={s.url} className="ui-src__i">
          <a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a>
        </span>
      ))}
    </p>
  )
}
