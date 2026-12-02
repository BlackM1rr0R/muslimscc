// /sea-depth — iddianın altındakı mənbə sətri (başlıqlar orijinal dildə — lang atributu ilə)
export default function SeaSources({ items, title }) {
  return (
    <p className="sd-src">
      <span>{title}: </span>
      {items.map((s, i) => (
        <span key={s.url}>{i > 0 && ' · '}<a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a></span>
      ))}
    </p>
  )
}
