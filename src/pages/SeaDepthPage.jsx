// ═══════════════════════════════════════════════════════
// /sea-depth — «Dənizin dərinliyi»: okeanın işıq zonalarından (NOAA) eniş, dibdə Nur 24:40
//
// • Eniş: components/seadepth/SeaDescent.jsx; ayə: SeaAyah.jsx (mətn yalnız generatordan).
// • Təsvirdir, ayənin izahı deyil — bu, girişdə və ayənin yanında yazılır. Canlı varlıq yoxdur.
// • Prerender = ilk render: 0 m, işıqlı zona, ayə tam görünür.
// ═══════════════════════════════════════════════════════
import { useRef } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import SeaDescent from '../components/seadepth/SeaDescent'
import SeaAyah from '../components/seadepth/SeaAyah'
import { SEA_T } from '../components/seadepth/seaDepthText'
import { SEA_SRC } from '../components/seadepth/seaDepthData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pickUi } from '../utils/uiText'
import { isReduced } from '../motion/reduced.js'
import '../styles/SeaDepthPage.css'

const RELATED = [
  { page: 'quran', title: { az: 'Quran', en: 'Quran', ru: 'Коран', ar: 'القرآن', tr: 'Kur’an' },
    text: { az: 'Nur surəsini tərcümə ilə oxuyun', en: 'Read Surah an-Nur with a translation', ru: 'Читайте суру «ан-Нур» с переводом', ar: 'اقرأ سورة النور', tr: 'Nûr suresini meal ile okuyun' }, param: 24 },
  { page: 'mosquelamp', title: { az: 'Məmlük məscid lampası', en: 'The Mamluk mosque lamp', ru: 'Мамлюкская мечетная лампа', ar: 'قنديل المسجد المملوكي', tr: 'Memlûk cami kandili' },
    text: { az: 'Lampaların üstündəki Nur ayəsi (24:35)', en: 'The Verse of Light (24:35) on the lamps', ru: 'Аят света (24:35) на лампах', ar: 'آية النور (24:35) على القناديل', tr: 'Kandillerdeki Nûr ayeti (24:35)' } },
]

export default function SeaDepthPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(SEA_T, lang, 'en')
  const headRef = useRef(null)
  const toAyah = () => {
    const el = headRef.current
    if (!el) return
    el.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'center' })
    el.focus({ preventScroll: true })
  }
  return (
    <div className="sd-page">
      <header className="ui-page-hero sd-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('seadepth') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="seadepth" size={16} /> {t.how}</p>
          <p className="sd-hero__ill"><Icon name="info" size={16} /> {t.illustration}</p>
          <button type="button" className="ui-btn ui-btn--secondary sd-skip" onClick={toAyah} data-testid="sd-skip">
            <Icon name="arrowDown" size={18} /> {t.skip}
          </button>
        </div>
      </header>

      <section aria-labelledby="sd-descent-h">
        <h2 id="sd-descent-h" className="ui-sr-only">{t.descentTitle}</h2>
        <SeaDescent t={t} lang={lang} />
      </section>

      <section className="sd-bottom" aria-labelledby="sd-ayah-h">
        <div className="ui-container"><SeaAyah t={t} lang={lang} headingRef={headRef} /></div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sd-src-h">
        <div className="ui-container">
          <h2 id="sd-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="sd-srclist" data-testid="sd-sources">
            {Object.values(SEA_SRC).map(s => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a></li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken sd-about" aria-labelledby="sd-about-h">
            <h2 id="sd-about-h" className="sd-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
            <p>{t.scaleNote}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sd-rel-h">
        <div className="ui-container">
          <h2 id="sd-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
