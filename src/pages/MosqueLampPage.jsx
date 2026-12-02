// ═══════════════════════════════════════════════════════
// /mosque-lamp — «Məmlük məscid lampası — qəndil»
//
// • Emalatxana: components/mosquelamp/LampWorkshop.jsx + LampArt.jsx (SVG, həndəsə — lampGeom.js):
//   şüşəni üfürmək → qızıl → mina → sobada bişirmək → yandırmaq; işıq minadan divara və döşəməyə düşür.
// • Nur ayəsi (24:35): yalnız saytın Quran mətni və tərcüməsi (MlAyahs.jsx, generator
//   scripts/build-mosquelamp-ayah.mjs); hansı lampada olduğu — yalnız muzey qeydi deyirsə (V&A 323-1900).
// • Muzey lampaları, faktlar, mənbələr — data/mosquelamp.js; mətnlər — components/mosquelamp/mosqueLampText.js.
// • Hədis yoxdur. Şəkildə canlı varlıq və həqiqi yazı yoxdur.
// • Prerender = ilk render: birinci addım, birinci nişan; tərcümə mount-dan sonra yüklənir.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import LampWorkshop from '../components/mosquelamp/LampWorkshop'
import { MlAyahRange, useMlTranslation } from '../components/mosquelamp/MlAyahs'
import { KhSources } from '../components/kiswa/KhAyahs'
import { jumpToLamp, lampCardId } from '../components/mosquelamp/jump'
import { ML_T } from '../components/mosquelamp/mosqueLampText'
import { ML_LAMPS, ML_FACTS, ML_SRC, ML_LIGHT_VERSE, ML_LIGHT_VERSE_LAMPS, mlSrcList } from '../data/mosquelamp'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import '../styles/MosqueLampPage.css'

const ALL_SRC = Object.values(ML_SRC)

const RELATED = [
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Plandan pilləli tağa', en: 'From a plan to a tiered vault', ru: 'От плана к ярусному своду', ar: 'من المسقط إلى القبو المتدرّج', tr: 'Plandan kademeli kemere' } },
  { page: 'manuscript', title: { az: 'Əlyazma Quran necə hazırlanırdı', en: 'How a manuscript Quran was made', ru: 'Как создавался рукописный Коран', ar: 'كيف كان يُصنع المصحف المخطوط', tr: 'Yazma Mushaf nasıl hazırlanırdı' },
    text: { az: 'Mürəkkəb, qələm, təzhib və cild', en: 'Ink, pen, illumination and binding', ru: 'Чернила, калам, иллюминирование и переплёт', ar: 'الحبر والقلم والتذهيب والتجليد', tr: 'Mürekkep, kalem, tezhip ve cilt' } },
  { page: 'seadepth', title: { az: 'Dənizin dərinliyi', en: 'The depth of the sea', ru: 'Глубина моря', ar: 'عمق البحر', tr: 'Denizin derinliği' },
    text: { az: 'Okeanın işıq zonaları və Nur surəsinin 40-cı ayəsi', en: 'The ocean’s light zones and an-Nur 24:40', ru: 'Световые зоны океана и аят 24:40', ar: 'مناطق الضوء في المحيط والنور 24:40', tr: 'Okyanusun ışık bölgeleri ve Nûr 24:40' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan üç məkanda', en: 'The same adhan in three spaces', ru: 'Один азан в трёх пространствах', ar: 'الأذان نفسه في ثلاثة أماكن', tr: 'Aynı ezan üç mekânda' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm və ixtiralar, işləyən usturlab', en: 'Science and inventions, a working astrolabe', ru: 'Наука и изобретения, работающая астролябия', ar: 'العلوم والاختراعات وأسطرلاب يعمل', tr: 'Bilim ve icatlar, çalışan usturlap' } },
]

export default function MosqueLampPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(ML_T, lang, 'en')
  const { tr, err } = useMlTranslation(lang)
  const verseLamps = ML_LAMPS.filter(l => ML_LIGHT_VERSE_LAMPS.includes(l.id))
  return (
    <div className="ml-page">
      <header className="ui-page-hero ml-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('mosquelamp') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="sparkle" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="ml-steps-h">
        <div className="ui-container">
          <LampWorkshop t={t} />
        </div>
      </section>

      {/* ── Nur ayəsi ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="ml-verse-h">
        <div className="ui-container ml-verse" data-testid="ml-verse">
          <h2 id="ml-verse-h" className="ui-title ui-title--sm">{t.verseTitle}</h2>
          <p className="ml-lead">{t.verseLead}</p>
          <MlAyahRange range={ML_LIGHT_VERSE} lang={lang} tr={tr} err={err} t={t} testId="ml-light-verse" />
          <div className="ui-card ml-verse__lamps">
            <h3 className="ml-sub">{t.verseLampsLabel}</h3>
            <ul data-testid="ml-verse-lamps">
              {verseLamps.map(l => (
                <li key={l.id}>
                  <a href={`#${lampCardId(l.id)}`} className="ml-link" onClick={jumpToLamp(l.id)} data-testid="ml-verse-lamp"><Icon name="arrowDown" size={16} /> {t.lamps[l.id].name}</a>
                  {' '}<span className="ml-muted">— {t.museum[l.museum]}, {t.invNo(l.no)}</span>
                </li>
              ))}
            </ul>
            <p className="ml-muted">{t.verseBeginning}</p>
            <p>{t.verseOther}</p>
            <KhSources items={mlSrcList(['vamHasan', 'wLamp'])} title={t.sources} />
          </div>
        </div>
      </section>

      {/* ── Muzey lampaları ── */}
      <section className="ui-section ui-section--tight" aria-labelledby="ml-lamps-h">
        <div className="ui-container">
          <h2 id="ml-lamps-h" className="ui-title ui-title--sm">{t.lampsTitle}</h2>
          <p className="ml-lead">{t.lampsLead}</p>
          <ol className="ml-tl" data-testid="ml-lamps">
            {ML_LAMPS.map(l => {
              const lt = t.lamps[l.id]
              const verse = (l.refs || []).includes(ML_LIGHT_VERSE)
              return (
                <li key={l.id} id={lampCardId(l.id)} tabIndex={-1} className="ml-tl__item" data-id={l.id} data-testid="ml-lamp">
                  <span className="ml-tl__dot" aria-hidden="true" />
                  <div className="ui-card ml-tl__card">
                    <p className="ml-tl__when">{lt.when}</p>
                    <h3 className="ml-tl__h">{lt.name}{verse && <span className="ui-badge ui-badge--accent ml-badge">{t.lightVerseBadge}</span>}</h3>
                    <p className="ml-muted">{t.museum[l.museum]} · <bdi>{t.invNo(l.no)}</bdi></p>
                    <p>{lt.text}</p>
                    {l.refs && !verse && (
                      <details className="ml-details">
                        <summary>{t.showAyah}</summary>
                        {l.refs.map(r => <MlAyahRange key={r} range={r} lang={lang} tr={tr} err={err} t={t} />)}
                      </details>
                    )}
                    <KhSources items={mlSrcList(l.src)} title={t.sources} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ml-facts-h">
        <div className="ui-container">
          <h2 id="ml-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="ml-facts" data-testid="ml-facts">
            {ML_FACTS.map(f => (
              <li key={f.id} className="ui-card ml-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <KhSources items={mlSrcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ml-src-h">
        <div className="ui-container">
          <h2 id="ml-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="ml-srclist" data-testid="ml-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken ml-about" aria-labelledby="ml-about-h">
            <h2 id="ml-about-h" className="ml-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="ml-rel-h">
        <div className="ui-container">
          <h2 id="ml-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
