// ═══════════════════════════════════════════════════════
// /kiswa və /hilye üçün ortaq ayə bloku + tərcümə yükləyicisi.
// • Ərəbcə: data/kiswaHilyeAyahs.gen.js (saytın Osmani mətni, generator; prerender-də də var).
// • Tərcümə: public/data/kiswa-hilye-ayah/<dil>.json — saytın Quran oxuyucusundakı nəşr; yalnız mount-dan
//   sonra yüklənir (prerender = ilk render). Ərəbcə interfeysdə tərcümə yoxdur.
// • Mətn olduğu kimi göstərilir (az nəşrinin mötərizəli şərhi də daxil) — heç nə kəsilmir.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { KH_AR } from '../../data/kiswaHilyeAyahs.gen'
import { expandRange } from '../../data/kiswaHilye'
import { arNum, rangeLabel } from './khRefs'
import { pathFor } from '../../seo/routes'
import { uiDictLang } from '../../utils/uiText'
import '../../styles/KhShared.css'

const cache = new Map()
function load(f) {
  if (!cache.has(f)) {
    cache.set(f, fetch(`/data/kiswa-hilye-ayah/${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { cache.delete(f); throw e }))
  }
  return cache.get(f)
}

/** Tərcümə faylı: { by, tr: { '3:95': '…' } } | null; xəta — true */
export function useKhTranslation(lang) {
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

/** Bir ayə aralığı: ərəbcə (﴿n﴾ nömrəli), tərcümə, nəşrin adı və Quran oxuyucusuna keçid */
export function KhAyahRange({ range, lang, tr, err, t, testId }) {
  const navigate = useNavigate()
  const refs = expandRange(range)
  const [s, a0] = refs[0].split(':').map(Number)
  const href = `${pathFor('quran', lang, s)}?a=${a0}`
  const label = rangeLabel(range, lang)
  return (
    <figure className="kh-ayah" data-testid={testId || 'kh-ayah'} data-range={range}>
      <p className="ui-arabic kh-ayah__ar" lang="ar" dir="rtl">
        {refs.map(r => <span key={r}>{KH_AR[r]} <span className="kh-ayah__n">﴿{arNum(r.split(':')[1])}﴾</span>{' '}</span>)}
      </p>
      {lang !== 'ar' && (
        tr
          ? <div className="kh-ayah__tr">
              {refs.map(r => <p key={r}><b>{r.split(':')[1]}.</b> {tr.tr?.[r]}</p>)}
              <small>{t.trOf(tr.by)}</small>
            </div>
          : (err ? <p className="kh-ayah__wait" role="status">{t.loadErr}</p> : <p className="kh-ayah__wait" aria-hidden="true">{t.loading}</p>)
      )}
      <figcaption>
        <a href={href} className="kh-ayah__ref" onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }}>
          <Icon name="quran" size={16} /> <bdi>{label}</bdi><span className="ui-sr-only"> — {t.openQuran}</span>
        </a>
      </figcaption>
    </figure>
  )
}

/** Mənbə siyahısı: [{ label, url? }] */
export function KhSources({ items, title, className = '' }) {
  return (
    <p className={`kh-src ${className}`}>
      <Icon name="learn" size={14} /> <span>{title}:</span>{' '}
      {items.map((s, i) => (
        <span key={s.label}>
          {i > 0 && ' · '}
          {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang={s.lang}>{s.label}</bdi></a> : <bdi lang={s.lang}>{s.label}</bdi>}
        </span>
      ))}
    </p>
  )
}
