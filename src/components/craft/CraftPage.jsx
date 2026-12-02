// ═══════════════════════════════════════════════════════
// Üç səhifənin (/water-clock, /nashtifan, /mostar-bridge) ortaq çərçivəsi: başlıq, bölmələr,
// faktlar (hər biri öz mənbəsi ilə), bütün mənbələr, «necə hazırlanıb» qeydi, əlaqəli bölmələr.
// Mətnlər hər səhifənin öz *Text.js faylındadır; burada dil mətni yoxdur.
// ═══════════════════════════════════════════════════════
import { useLang } from '../../contexts/LangContext'
import HeroOrnament from '../HeroOrnament'
import Breadcrumb from '../Breadcrumb'
import Icon from '../Icon'
import RelatedLinks from '../media/RelatedLinks'
import CraftSources from './CraftSources'
import { navGroupLabel, navGroupOf } from '../../data/navigation'
import '../../styles/CraftPage.css'

export function CraftSection({ id, title, lead, children }) {
  return (
    <section className="ui-section ui-section--tight" aria-labelledby={id}>
      <div className="ui-container">
        <h2 id={id} className="ui-title ui-title--sm">{title}</h2>
        {lead && <p className="crf-lead">{lead}</p>}
        {children}
      </div>
    </section>
  )
}

export default function CraftPage({ page, t, sources, facts, related, setPage, className = '', children }) {
  const { lang } = useLang()
  const all = Object.values(sources)
  return (
    <div className={`crf-page ${className}`}>
      <header className="ui-page-hero crf-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf(page) || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="bolt" size={16} /> {t.how}</p>
        </div>
      </header>

      {children}

      <CraftSection id="crf-facts-h" title={t.factsTitle}>
        <ul className="crf-facts" data-testid="crf-facts">
          {facts.map(f => (
            <li key={f.id} className="ui-card crf-fact" data-fact={f.id}>
              <p>{t.facts[f.id]}</p>
              <CraftSources items={f.src.map(id => sources[id])} title={t.sources} />
            </li>
          ))}
        </ul>
      </CraftSection>

      <CraftSection id="crf-src-h" title={t.allSourcesTitle}>
        <ul className="crf-srclist" data-testid="crf-sources">
          {all.map(s => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
            </li>
          ))}
        </ul>
        <aside className="ui-card ui-card--sunken crf-about" aria-labelledby="crf-about-h">
          <h2 id="crf-about-h" className="crf-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
          <p>{t.note}</p>
        </aside>
      </CraftSection>

      <CraftSection id="crf-rel-h" title={t.relTitle}>
        <RelatedLinks items={related} />
      </CraftSection>
    </div>
  )
}
