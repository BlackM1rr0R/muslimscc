// /sea-depth — iddianın altındakı mənbə sətri (başlıqlar orijinal dildə — lang atributu ilə)
export default function SeaSources({ items, title }) {
  return (
    <p className="sd-src ui-src">
      <span>{title}: </span>
      {items.map((s) => (
        <span key={s.url} className="ui-src__i"><a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a></span>
      ))}
    </p>
  )
}
