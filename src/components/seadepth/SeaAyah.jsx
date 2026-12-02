// ═══════════════════════════════════════════════════════
// /sea-depth — 24:40 (domerock/DrAyahs.jsx ilə eyni quruluş, KhShared.css görünüşü).
// • Ərəbcə: data/seaDepthAyahs.gen.js (generator; prerender-də də var).
// • Tərcümə: public/data/seadepth-ayah/<dil>.json — saytın Quran oxuyucusundakı nəşr; yalnız mount-dan sonra.
// • «İşıqlanma»: səhifənin dibində ayə ekrana girəndə parlayır. Yalnız hərəkətə icazə olanda və blok ekrandan
//   kənarda ikən «söndürülür» — JS-siz, azaldılmış hərəkətdə və fokusda ayə həmişə tam görünür.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { SEA_AR } from '../../data/seaDepthAyahs.gen'
import { SEA_REF } from './seaDepthData'
import { arNum, rangeLabel } from '../kiswa/khRefs'
import { pathFor } from '../../seo/routes'
import { uiDictLang } from '../../utils/uiText'
import { useReduced } from '../../motion/reduced.js'
import '../../styles/KhShared.css'

const cache = new Map()
function load(f) {
  if (!cache.has(f)) {
    cache.set(f, fetch(`/data/seadepth-ayah/${f}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .catch(e => { cache.delete(f); throw e }))
  }
  return cache.get(f)
}

export default function SeaAyah({ t, lang, headingRef }) {
  const navigate = useNavigate()
  const reduced = useReduced()
  const rootRef = useRef(null)
  const [tr, setTr] = useState(null)
  const [err, setErr] = useState(false)
  const [lit, setLit] = useState(true)

  useEffect(() => {
    if (lang === 'ar') { setTr(null); return undefined }
    let alive = true
    const f = (lang === 'en' && uiDictLang()) || lang
    setErr(false)
    load(f).catch(() => load('en')).then(d => { if (alive) setTr(d) }).catch(() => { if (alive) setErr(true) })
    return () => { alive = false }
  }, [lang])

  useEffect(() => {
    const el = rootRef.current
    if (reduced || !el || typeof IntersectionObserver === 'undefined') { setLit(true); return undefined }
    const io = new IntersectionObserver(([e]) => {
      setLit(e.isIntersecting)
      if (e.isIntersecting) io.disconnect()
    }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])

  const [s, a] = SEA_REF.split(':').map(Number)
  const link = (ayah) => ({
    href: `${pathFor('quran', lang, s)}?a=${ayah}`,
    onClick: (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(`${pathFor('quran', lang, s)}?a=${ayah}`) } },
  })

  return (
    <div ref={rootRef} className={`sd-ayah${lit ? ' is-lit' : ''}`} data-testid="sd-ayah" data-lit={lit}>
      <h2 id="sd-ayah-h" ref={headingRef} tabIndex={-1} className="ui-title ui-title--sm sd-ayah__h">{t.ayahTitle}</h2>
      <p className="sd-ayah__ill" data-testid="sd-illustration"><Icon name="info" size={16} /> {t.illustration}</p>
      <figure className="kh-ayah sd-ayah__fig">
        <p className="ui-arabic kh-ayah__ar" lang="ar" dir="rtl">{SEA_AR[SEA_REF]} <span className="kh-ayah__n">﴿{arNum(a)}﴾</span></p>
        {lang !== 'ar' && (
          tr
            ? <div className="kh-ayah__tr"><p><b>{a}.</b> {tr.tr?.[SEA_REF]}</p><small>{t.trOf(tr.by)}</small></div>
            : (err ? <p className="kh-ayah__wait" role="status">{t.loadErr}</p> : <p className="kh-ayah__wait" aria-hidden="true">{t.loading}</p>)
        )}
        <figcaption>
          <a className="kh-ayah__ref" {...link(a)}>
            <Icon name="quran" size={16} /> <bdi>{rangeLabel(SEA_REF, lang)}</bdi><span className="ui-sr-only"> — {t.openQuran}</span>
          </a>
        </figcaption>
      </figure>
      <p className="sd-ayah__lead">{t.ayahLead}</p>
      <a className="kh-ayah__ref" data-testid="sd-prev" {...link(a - 1)}><Icon name="quran" size={16} /> {t.readWithPrev}</a>
    </div>
  )
}
