// ═══════════════════════════════════════════════════════
// /muqarnas — «Müqərnəs qurucusu»: planı çək, pillə-pillə qalxan tağa bax
//
// • Alət: components/muqarnas/MuqarnasBuilder.jsx (plan + canvas görünüş, saf həndəsə muqarnasGeom.js).
// • Mətnlər: components/muqarnas/muqarnasText.js (5 əsas dil; əlavə dillər lüğətlə).
// • Tarix bölməsi: hər abzasın mənbə nömrələri ([n] → mənbə siyahısı); dini mətn yoxdur.
// • Canlı varlıq təsviri, xarici şəkil və şəbəkə sorğusu yoxdur — bütün təsvir generasiya olunur.
// ═══════════════════════════════════════════════════════
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import RelatedLinks from '../components/media/RelatedLinks'
import MuqarnasBuilder from '../components/muqarnas/MuqarnasBuilder'
import { MQ_SOURCES, MQ_T } from '../components/muqarnas/muqarnasText'
import { navGroupLabel } from '../data/navigation'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { isReduced } from '../motion/reduced.js'
import '../styles/Muqarnas.css'

const RELATED = [
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Tağlar pərgarla: beş tağ növü addım-addım', en: 'Arches with compass and ruler: five arch types step by step', ru: 'Арки циркулем: пять видов арок шаг за шагом', ar: 'الأقواس بالفرجار: خمسة أنواع خطوة خطوة', tr: 'Pergelle kemerler: beş kemer türü adım adım' } },
  { page: 'mosques', title: { az: 'Məscidlər', en: 'Mosques', ru: 'Мечети', ar: 'المساجد', tr: 'Camiler' },
    text: { az: 'Məscidi qur: günbəz, müqərnəs və minarə yerinə oturur', en: 'Build a mosque: the dome, the muqarnas and the minaret fall into place', ru: 'Соберите мечеть: купол, мукарнасы и минарет встают на место', ar: 'ابنِ مسجدًا: القبة والمقرنصات والمئذنة تأخذ أماكنها', tr: 'Camiyi kur: kubbe, mukarnas ve minare yerine oturur' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Azan həyətdə, kiçik məsciddə və böyük günbəz altında', en: 'The adhan in a courtyard, a small mosque and under a great dome', ru: 'Азан во дворе, в малой мечети и под большим куполом', ar: 'الأذان في الصحن والمسجد الصغير وتحت القبة الكبيرة', tr: 'Ezan avluda, küçük mescitte ve büyük kubbenin altında' } },
  { page: 'sinequadrant', title: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' },
    text: { az: 'Müvəqqitin aləti ilə bugünkü əsr vaxtı', en: 'Today’s Asr with the muwaqqit’s instrument', ru: 'Сегодняшний аср инструментом муваккита', ar: 'عصر اليوم بآلة الموقّت', tr: 'Muvakkitin aletiyle bugünkü ikindi vakti' } },
  { page: 'mihrab', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Qiblə tarixdə necə tapılırdı', en: 'How the qibla was found in history', ru: 'Как киблу находили в истории', ar: 'كيف كانت القبلة تُعرف عبر التاريخ', tr: 'Kıble tarihte nasıl bulunurdu' } },
  { page: 'mosquelamp', title: { az: 'Məmlük məscid lampası', en: 'The Mamluk mosque lamp', ru: 'Мамлюкская мечетная лампа', ar: 'قنديل المسجد المملوكي', tr: 'Memlûk cami kandili' },
    text: { az: 'Minalı şüşə lampanı düzəldin və yandırın', en: 'Make an enamelled glass lamp and light it', ru: 'Соберите эмалированную лампу и зажгите её', ar: 'اصنع قنديلًا مموّهًا بالمينا وأشعله', tr: 'Mineli cam kandili yapın ve yakın' } },
]

// Mətndəki [n] istinadı — mənbə siyahısındakı sətrə keçid (fokus da ora)
function goSrc(e, id) {
  e.preventDefault()
  const el = document.getElementById(`mq-src-${id}`)
  if (!el) return
  el.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'center' })
  el.focus({ preventScroll: true })
}

export default function MuqarnasPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(MQ_T, lang, 'en')
  return (
    <div className="mq-page">
      <header className="ui-page-hero mq-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel('knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="touch" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <MuqarnasBuilder t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight">
        <div className="ui-container">
          <aside className="ui-card ui-card--sunken mq-hist" aria-labelledby="mq-hist-h">
            <h2 id="mq-hist-h" className="mq-hist__h"><Icon name="history" size={18} /> {t.histTitle}</h2>
            {t.hist.map((h, i) => (
              <p key={i}>
                {h.p}
                {h.src.map((id) => (
                  <sup key={id} className="mq-ref">
                    <a href={`#mq-src-${id}`} onClick={(e) => goSrc(e, id)} aria-label={t.srcRef(id)}>[{id}]</a>
                  </sup>
                ))}
              </p>
            ))}
            <h3 className="mq-hist__sh" id="mq-src-h">{t.sources}</h3>
            <ol className="mq-src" aria-labelledby="mq-src-h" data-testid="mq-sources">
              {MQ_SOURCES.map((s) => (
                <li key={s.id} id={`mq-src-${s.id}`} tabIndex={-1}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer"><bdi lang="en">{s.label}</bdi></a>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="mq-rel-h">
        <div className="ui-container">
          <h2 id="mq-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
