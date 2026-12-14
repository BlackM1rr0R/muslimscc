// Mənbə sətri: [{ label, url, lang }] — mənbə adları <bdi lang> ilə (routes.spec «başqa dilin izi» onları çıxarır).
import Icon from '../Icon'

export default function S3Sources({ items, title, className = '' }) {
  return (
    <p className={`s3-src ui-src ${className}`}>
      <Icon name="learn" size={14} /> <span>{title}:</span>{' '}
      {items.map((s) => (
        <span key={s.url} className="ui-src__i">
          <a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a>
        </span>
      ))}
    </p>
  )
}
