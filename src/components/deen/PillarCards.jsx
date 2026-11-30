// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — rükn kartları (İslamın 5, imanın 6 rüknü).
// Kart: sıra, ərəbcə ad, ad, izah (mənbəli), lüğət keçidi, mənbələr; dəlil ayə «göstər» düyməsi ilə
// açılır (aria-expanded). Prerender = ilk render: hamısı bağlı.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import Icon from '../Icon'
import TwSources from '../tawheed/TwSources'
import { DlAyahRange } from './DlAyahs'
import { useGo } from './DlLinks'
import { srcList } from './deenData'
import { arNum } from '../kiswa/khRefs'
import { pathFor } from '../../seo/routes'

export default function PillarCards({ items, texts, kind, t, lang, tr, err }) {
  const [open, setOpen] = useState(() => new Set())
  const go = useGo()
  const flip = (id) => setOpen(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const num = (i) => (lang === 'ar' ? arNum(i + 1) : String(i + 1))
  return (
    <ol className={`dl-pillars dl-pillars--${kind}`} data-testid={`dl-pillars-${kind}`}>
      {items.map((p, i) => {
        const pt = texts[p.id]
        const isOpen = open.has(p.id)
        const pid = `dl-ayah-${kind}-${p.id}`
        const gHref = pathFor('glossary', lang, p.gloss)
        return (
          <li key={p.id} id={`dl-p-${p.id}`} className="ui-card dl-pillar" data-testid="dl-pillar" data-pillar={p.id}>
            <div className="dl-pillar__top">
              <span className="dl-pillar__n" aria-hidden="true">{num(i)}</span>
              <span className="dl-pillar__ar ui-arabic" lang="ar" dir="rtl">{p.ar}</span>
            </div>
            <h3 className="dl-pillar__h">{pt.name}</h3>
            <p className="dl-pillar__text">{pt.text}</p>
            <p className="dl-pillar__links">
              <a href={gHref} onClick={go(gHref)} className="ui-chip dl-chip" data-testid="dl-gloss-link">
                <Icon name="glossary" size={14} /> {t.gloss[p.gloss]}
              </a>
            </p>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm dl-pillar__toggle" data-testid="dl-pillar-toggle"
              aria-expanded={isOpen} aria-controls={pid} onClick={() => flip(p.id)}>
              <Icon name={isOpen ? 'minus' : 'quran'} size={16} className="ui-btn__icon" /> {isOpen ? t.clbl.hide : t.clbl.show}
            </button>
            <div id={pid} hidden={!isOpen}>
              {isOpen && <DlAyahRange range={p.ref} lang={lang} tr={tr} err={err} t={t} />}
            </div>
            {p.src.length > 0 && <TwSources items={srcList(p.src)} title={t.sources} />}
          </li>
        )
      })}
    </ol>
  )
}
