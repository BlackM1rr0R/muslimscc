// ═══════════════════════════════════════════════════════
// /tawheed — «Lə iləhə illəllah»ın şərtləri: 8 kart (7 — Hafiz əl-Hakəmi, 8-ci — İbn Baz).
// Kart: ərəbcə ad, məna, əksi, hədis istinadı (yalnız nömrə, saytın kitabxanasına), mənbələr;
// dəlil ayə «göstər» düyməsi ilə açılır (aria-expanded). Prerender = ilk render: hamısı bağlı.
// Dərin keçid: /tawheed#tw-cond-<id> (ana səhifənin «Bu günün şərti» kartı) — yalnız mount-dan sonra
// həmin kartın ayəsi açılır və kart görünən yerə gətirilir.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { isPlainClick } from '../PageLink'
import { TwAyahRange } from './TwAyahs'
import TwSources from './TwSources'
import { TW_CONDS, TW_HADITH, srcList } from './tawheedData'
import { pathFor } from '../../seo/routes'
import { localizeSource } from '../../utils/sourceNames'
import { arNum } from '../kiswa/khRefs'

export default function CondCards({ t, lang, tr, err }) {
  const [open, setOpen] = useState(() => new Set())
  const navigate = useNavigate()
  const lib = pathFor('hadithbooks', lang)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  const flip = (id) => setOpen(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const num = (i) => (lang === 'ar' ? arNum(i + 1) : String(i + 1))
  useEffect(() => {
    const m = /^#tw-cond-([a-z]+)$/.exec(window.location.hash)
    if (!m || !TW_CONDS.some(c => c.id === m[1])) return undefined
    setOpen(s => new Set(s).add(m[1]))
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const id = requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById(`tw-cond-${m[1]}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }))
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <ol className="tw-conds" data-testid="tw-conds">
      {TW_CONDS.map((c, i) => {
        const ct = t.conds[c.id]
        const isOpen = open.has(c.id)
        const pid = `tw-cond-ayah-${c.id}`
        return (
          <li key={c.id} id={`tw-cond-${c.id}`} className={`ui-card tw-cond${c.extra ? ' tw-cond--extra' : ''}`} data-testid="tw-cond" data-cond={c.id}>
            <div className="tw-cond__top">
              <span className="tw-cond__n" aria-hidden="true">{num(i)}</span>
              <span className="tw-cond__ar ui-arabic" lang="ar" dir="rtl">{c.ar}</span>
            </div>
            <h3 className="tw-cond__h">
              {ct.name}
              {lang !== 'ar' && <small className="tw-cond__tl"> · <i>{c.tl}</i></small>}
            </h3>
            {c.extra && <p className="ui-badge ui-badge--accent tw-cond__extra" data-testid="tw-cond-extra">{t.clbl.extra}</p>}
            <p className="tw-cond__text">{ct.text}</p>
            {ct.opp && <p className="tw-cond__opp"><Icon name="close" size={14} /> <b>{t.clbl.opp}:</b> {ct.opp}</p>}
            {c.hadith.length > 0 && (
              <p className="tw-cond__hadith">
                <span>{t.clbl.hadith}:</span>{' '}
                {c.hadith.map(id => {
                  const h = TW_HADITH[id]
                  const href = `${lib}#${h.book}/${h.sec}/${h.n}`
                  return (
                    <a key={id} href={href} onClick={go(href)} className="tw-hlink" data-testid="tw-hadith-link">
                      <Icon name="hadithbooks" size={14} /> <span>{localizeSource(h.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
                    </a>
                  )
                })}
              </p>
            )}
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm tw-cond__toggle" data-testid="tw-cond-toggle"
              aria-expanded={isOpen} aria-controls={pid} onClick={() => flip(c.id)}>
              <Icon name={isOpen ? 'minus' : 'quran'} size={16} className="ui-btn__icon" /> {isOpen ? t.clbl.hide : t.clbl.show}
            </button>
            <div id={pid} hidden={!isOpen}>
              {isOpen && <TwAyahRange range={c.ref} lang={lang} tr={tr} err={err} t={t} />}
            </div>
            <TwSources items={srcList(c.src)} title={t.sources} />
          </li>
        )
      })}
    </ol>
  )
}
