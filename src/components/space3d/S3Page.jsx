// Dörd 3D səhifənin ortaq gövdəsi: başlıq, səhnə (children), faktlar, mənbələr, əlaqəli bölmələr.
import { useLang } from '../../contexts/LangContext'
import HeroOrnament from '../HeroOrnament'
import Breadcrumb from '../Breadcrumb'
import Icon from '../Icon'
import RelatedLinks from '../media/RelatedLinks'
import S3Sources from './S3Sources'
import { navGroupLabel, navGroupOf } from '../../data/navigation'
import '../../styles/Space3D.css'

export default function S3Page({ page, t, setPage, children, facts, sources, related }) {
  const { lang } = useLang()
  const all = Object.values(sources)
  return (
    <div className={`s3-page s3-page--${page}`}>
      <header className="ui-page-hero s3-hero">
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

      <section className="ui-section ui-section--tight" aria-labelledby="s3-facts-h">
        <div className="ui-container">
          <h2 id="s3-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="s3-facts" data-testid="s3-facts">
            {facts.map(f => (
              <li key={f.id} className="ui-card s3-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <S3Sources items={f.src.map(id => sources[id])} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="s3-src-h">
        <div className="ui-container">
          <h2 id="s3-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="s3-srclist" data-testid="s3-sources">
            {all.map(s => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a></li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken s3-about" aria-labelledby="s3-about-h">
            <h2 id="s3-about-h" className="s3-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="s3-rel-h">
        <div className="ui-container">
          <h2 id="s3-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={related} />
        </div>
      </section>
    </div>
  )
}
