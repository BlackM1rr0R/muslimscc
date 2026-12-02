// ═══════════════════════════════════════════════════════
// Tarix/memarlıq səhifələrinin ortaq çərçivəsi: hero, bölmə (HrSection), fakt kartları (HrFacts),
// bütün mənbələr, qeyd və əlaqəli bölmələr. İşlədən: /ulugh-beg-observatory, /silk-road,
// /makkah-then-now, /earthen-mosques. Stillər: styles/Heritage.css (hrt-*).
// ═══════════════════════════════════════════════════════
import { useLang } from '../../contexts/LangContext'
import HeroOrnament from '../HeroOrnament'
import Breadcrumb from '../Breadcrumb'
import Icon from '../Icon'
import RelatedLinks from '../media/RelatedLinks'
import HrSources from './HrSources'
import { navGroupLabel, navGroupOf } from '../../data/navigation'
import '../../styles/Heritage.css'

export function HrSection({ id, title, lead, children }) {
  return (
    <section className="ui-section ui-section--tight" aria-labelledby={`${id}-h`}>
      <div className="ui-container">
        <h2 id={`${id}-h`} className="ui-title ui-title--sm">{title}</h2>
        {lead && <p className="hrt-lead">{lead}</p>}
        {children}
      </div>
    </section>
  )
}

/** items: [{ id, src: [...] }], texts: { id: 'mətn' | { name, text } }, srcList: (ids) => [...] */
export function HrFacts({ items, texts, srcList, sources, testid }) {
  return (
    <ul className="hrt-facts" data-testid={testid}>
      {items.map(f => {
        const x = texts[f.id]
        return (
          <li key={f.id} className="ui-card hrt-fact" data-fact={f.id}>
            {x.name && <h3 className="hrt-fact__h">{x.name}</h3>}
            <p>{x.name ? x.text : x}</p>
            <HrSources items={srcList(f.src)} title={sources} />
          </li>
        )
      })}
    </ul>
  )
}

export default function HeritageShell({ setPage, page, icon, className, t, allSources, related, children }) {
  const { lang } = useLang()
  return (
    <div className={`hrt-page ${className}`}>
      <header className="ui-page-hero hrt-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf(page) || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name={icon || page} size={16} /> {t.how}</p>
        </div>
      </header>

      {children}

      <HrSection id={`${page}-src`} title={t.allSourcesTitle}>
        <ul className="hrt-srclist" data-testid="hrt-sources">
          {allSources.map(s => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
            </li>
          ))}
        </ul>
        <aside className="ui-card ui-card--sunken hrt-about" aria-labelledby={`${page}-about-h`}>
          <h2 id={`${page}-about-h`} className="hrt-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
          <p>{t.note}</p>
        </aside>
      </HrSection>

      <HrSection id={`${page}-rel`} title={t.relTitle}>
        <RelatedLinks items={related} />
      </HrSection>
    </div>
  )
}
