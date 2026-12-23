// ═══════════════════════════════════════════════════════
// /quran-places — seçilmiş yerin paneli: yer barədə qeyd (niyə orada göstərilib) və adının keçdiyi ayələr.
// • Ərəbcə: data/quranPlacesAyahs.gen.js (saytın Osmani mətni, generator; prerender-də də var).
//   Adın keçdiyi söz <mark> ilə vurğulanır (qpGeo → markForms; mətn dəyişmir).
// • Tərcümə: public/data/quranplaces-ayah/<dil>.json — saytın Quran oxuyucusundakı nəşr; yalnız mount-dan
//   sonra yüklənir (prerender = ilk render). Ərəbcə interfeysdə tərcümə yoxdur.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { QP_AR } from '../../data/quranPlacesAyahs.gen'
import { placeRefs, partName } from '../../data/quranPlaces'
import { markForms } from './qpGeo'
import { arNum, rangeLabel } from '../kiswa/khRefs'
import { pathFor } from '../../seo/routes'
import { pickUi, uiDictLang } from '../../utils/uiText'
import '../../styles/KhShared.css'

const cache = new Map()
function load(f) {
  if (!cache.has(f)) {
    cache.set(f, fetch(`/data/quranplaces-ayah/${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { cache.delete(f); throw e }))
  }
  return cache.get(f)
}

/** Tərcümə faylı: { by, tr: { '2:198': '…' } } | null; xəta — true */
export function useQpTranslation(lang) {
  const [tr, setTr] = useState(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (lang === 'ar') { setTr(null); return undefined }
    let alive = true
    const f = (lang === 'en' && uiDictLang()) || lang
    setErr(false)
    load(f).catch(() => load('en')).then(d => { if (alive) setTr(d) }).catch(() => { if (alive) setErr(true) })
    return () => { alive = false }
  }, [lang])
  return { tr, err }
}

function Ayah({ r, forms, lang, tr, err, t }) {
  const navigate = useNavigate()
  const [s, a] = r.split(':').map(Number)
  const href = `${pathFor('quran', lang, s)}?a=${a}`
  return (
    <figure className="kh-ayah qp-ayah" data-testid="qp-ayah" data-ref={r}>
      <p className="ui-arabic kh-ayah__ar" lang="ar" dir="rtl">
        {markForms(QP_AR[r], forms).map((x, i) => (x.mark ? <mark key={i} className="qp-ayah__name">{x.text}</mark> : <span key={i}>{x.text}</span>))}
        {' '}<span className="kh-ayah__n">﴿{arNum(a)}﴾</span>
      </p>
      {lang !== 'ar' && (
        tr
          ? <div className="kh-ayah__tr"><p>{tr.tr?.[r]}</p><small>{t.trOf(tr.by)}</small></div>
          : (err ? <p className="kh-ayah__wait" role="status">{t.loadErr}</p> : <p className="kh-ayah__wait" aria-hidden="true">{t.loading}</p>)
      )}
      <figcaption>
        <a href={href} className="kh-ayah__ref" onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>
          <Icon name="quran" size={16} /> <bdi>{rangeLabel(r, lang)}</bdi><span className="ui-sr-only"> — {t.openQuran}</span>
        </a>
      </figcaption>
    </figure>
  )
}

export default function QpPanel({ place, t, lang, tr, err, onClose }) {
  const N = (o) => pickUi(o, lang, 'en')
  const badge = place.loc === 'exact' ? t.legendExact : place.loc === 'area' ? t.legendArea : t.noPin
  return (
    <article className="ui-card qp-panel" data-testid="qp-panel" data-place={place.id}>
      <header className="qp-panel__head">
        <h2 className="qp-panel__title" id="qp-panel-h"><Icon name="pin" size={20} /> {N(place.name)}</h2>
        <span className="qp-panel__meta">
          <span className={`qp-badge qp-badge--${place.loc}`}>{badge}</span>
          {place.disputed && <span className="qp-badge qp-badge--disputed" data-testid="qp-disputed">{t.legendDisputed}</span>}
          <span>{t.ayahs(placeRefs(place).length)}</span>
        </span>
        <button type="button" className="qp-panel__x" onClick={onClose} aria-label={t.close}><Icon name="close" size={18} /></button>
      </header>
      <p className="qp-panel__note"><strong>{t.why}:</strong> {N(place.note)}</p>
      {place.parts.map(part => (
        <section key={part.id} className="qp-part" aria-labelledby={`qp-part-${part.id}`}>
          <h3 className="qp-part__h" id={`qp-part-${part.id}`}>
            <span className="ui-arabic" lang="ar" dir="rtl">{part.ar}</span>
            {lang !== 'ar' && <span> · {N(partName(place, part))}</span>}
            <small> · {t.ayahs(part.refs.length)}</small>
          </h3>
          {part.refs.map(r => <Ayah key={r} r={r} forms={part.forms} lang={lang} tr={tr} err={err} t={t} />)}
        </section>
      ))}
    </article>
  )
}
