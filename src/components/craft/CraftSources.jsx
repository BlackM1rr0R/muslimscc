// Mənbə sətri: [{ label, url, lang }] — /water-clock, /nashtifan, /mostar-bridge üçün ortaq.
// Mənbə adları xarici dildədir — lang atributu ilə (routes.spec «başqa dilin izi» testi).
import Icon from '../Icon'

export default function CraftSources({ items, title }) {
  return (
    <p className="crf-src ui-src">
      <Icon name="learn" size={14} /> <span>{title}:</span>{' '}
      {items.map((s) => (
        <span key={s.url} className="ui-src__i">
          <a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a>
        </span>
      ))}
    </p>
  )
}
