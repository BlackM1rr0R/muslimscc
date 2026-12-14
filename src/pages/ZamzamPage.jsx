// ═══════════════════════════════════════════════════════
// /zamzam — «Zəmzəm quyusu»
//
// • Kəsik: components/zamzam/WellExplore.jsx + WellArt.jsx — quyunun gövdəsi, laylar (SGS), «Nasosu işə sal».
// • Paylama: components/zamzam/SupplyFlow.jsx — quyu → Kudai (təmizləmə, anbar) → Məscidül-Həram / Mədinə.
//   Nasosun vəziyyəti burada saxlanır: hər iki sxem ondan asılıdır.
// • Tarix və faktlar: zamzamData.js (mənbələr), mətnlər zamzamText.js (5 əsas dil).
// • Hədis: mətn/dərəcə YAZILMIR — Hacər və İsmail üçün bir sətirlik istinad + saytın hədis kitabxanası
//   (Buxari 3364) və sunnah.com; content-review gözləyir. Fiqh (içmə qaydası) YOXDUR.
// • Kəbə, kisva, qapı və Həcc burada təkrarlanmır — əlaqəli bölmələrə keçid var.
// • Prerender = ilk render: nasos dayanıb, birinci hissə, birinci addım.
// ═══════════════════════════════════════════════════════
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import WellExplore from '../components/zamzam/WellExplore'
import SupplyFlow from '../components/zamzam/SupplyFlow'
import ZzSources from '../components/zamzam/ZzSources'
import { ZZ_T } from '../components/zamzam/zamzamText'
import { ZZ_SRC, ZZ_HISTORY, ZZ_FACTS, ZZ_HADITH, ZZ_HADITH_LINKS, srcList } from '../components/zamzam/zamzamData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { localizeSource } from '../utils/sourceNames'
import { pickUi } from '../utils/uiText'
import '../styles/ZamzamPage.css'

const ALL_SRC = Object.values(ZZ_SRC)

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Üçölçülü Kəbə və Məscidül-Həram', en: 'The Kaaba in 3D and al-Masjid al-Haram', ru: 'Трёхмерная Кааба и Заповедная мечеть', ar: 'الكعبة ثلاثية الأبعاد والمسجد الحرام', tr: '3B Kâbe ve Mescid-i Haram' } },
  { page: 'kaabadoor', title: { az: 'Kəbənin qapısı və açarı', en: 'The Kaaba door and key', ru: 'Дверь и ключ Каабы', ar: 'باب الكعبة ومفتاحها', tr: 'Kâbe’nin kapısı ve anahtarı' },
    text: { az: 'Qızıl qapı, tarixi və Bəni Şeybə', en: 'The golden door, its history and Banu Shayba', ru: 'Золотая дверь, её история и Бану Шайба', ar: 'الباب الذهبي وتاريخه وبنو شيبة', tr: 'Altın kapı, tarihi ve Benî Şeybe' } },
  { page: 'sebil', title: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' },
    text: { az: 'Osmanlı su çeşməsi kəsikdə', en: 'An Ottoman water fountain in cross-section', ru: 'Османский фонтан в разрезе', ar: 'سقاية عثمانية في مقطع', tr: 'Kesitte bir Osmanlı sebili' } },
  { page: 'hajjguide', title: { az: 'Həcc və ümrə bələdçisi', en: 'Hajj & Umrah guide', ru: 'Хадж и умра', ar: 'دليل الحج والعمرة', tr: 'Hac ve umre rehberi' },
    text: { az: 'Ziyarətin addımları', en: 'The steps of the pilgrimage', ru: 'Этапы паломничества', ar: 'خطوات النسك', tr: 'Ziyaretin adımları' } },
  { page: 'makkahthennow', title: { az: 'Məkkə: o zaman və indi', en: 'Makkah then and now', ru: 'Мекка тогда и сейчас', ar: 'مكة بين الأمس واليوم', tr: 'Mekke: dün ve bugün' },
    text: { az: '1889-cu il fotosu ilə müqayisə', en: 'Compared with a photograph of 1889', ru: 'Сравнение с фотографией 1889 года', ar: 'مقارنة مع صورة من سنة 1889', tr: '1889 fotoğrafıyla karşılaştırma' } },
]

export default function ZamzamPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(ZZ_T, lang, 'en')
  const [pump, setPump] = useState(false)
  const go = (href) => (e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(href) } }
  return (
    <div className="zz-page">
      <header className="ui-page-hero zz-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('zamzam') || 'hajj', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="drop" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="zz-parts-h">
        <div className="ui-container">
          <WellExplore t={t} lang={lang} pump={pump} setPump={setPump} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="zz-supply-h">
        <div className="ui-container">
          <h2 id="zz-supply-h" className="ui-title ui-title--sm">{t.supplyTitle}</h2>
          <p className="zz-lead">{t.supplyLead}</p>
          <SupplyFlow t={t} pump={pump} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="zz-hist-h">
        <div className="ui-container">
          <h2 id="zz-hist-h" className="ui-title ui-title--sm">{t.histTitle}</h2>
          <p className="zz-lead">{t.histLead}</p>
          <ol className="zz-tl" data-testid="zz-history">
            {ZZ_HISTORY.map(h => {
              const ht = t.history[h.id]
              return (
                <li key={h.id} className="zz-tl__item" data-id={h.id} data-testid="zz-hist">
                  <span className="zz-tl__dot" aria-hidden="true" />
                  <div className="ui-card zz-tl__card">
                    <p className="zz-tl__when">{ht.when}</p>
                    <h3 className="zz-tl__h">{ht.title}</h3>
                    {h.reported && <p className="zz-badge" data-testid="zz-reported"><Icon name="books" size={14} /> {t.reported}</p>}
                    <p>{ht.text}</p>
                    {ht.note && <p className="zz-panel__note">{ht.note}</p>}
                    {h.hadith && (
                      <p className="zz-hadith">
                        {h.hadith.map(id => {
                          const hd = ZZ_HADITH[id]
                          const href = `${pathFor('hadithbooks', lang)}#${hd.book}/${hd.sec}/${hd.n}`
                          return (
                            <a key={id} href={href} onClick={go(href)} className="zz-more" data-testid="zz-hadith-link">
                              <Icon name="hadithbooks" size={16} /> <span>{localizeSource(hd.label, lang)}</span><span className="ui-sr-only"> — {t.readHadith}</span>
                            </a>
                          )
                        })}
                      </p>
                    )}
                    {/* Bir kartda bir "Mənbələr:" sətri — hədis keçidi ilə ensiklopedik mənbələr birlikdə */}
                    <ZzSources items={h.hadith ? [...ZZ_HADITH_LINKS, ...srcList(h.src)] : srcList(h.src)} title={t.sources} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="zz-facts-h">
        <div className="ui-container">
          <h2 id="zz-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="zz-facts" data-testid="zz-facts">
            {ZZ_FACTS.map(f => (
              <li key={f.id} className="ui-card zz-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <ZzSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="zz-src-h">
        <div className="ui-container">
          <h2 id="zz-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="zz-srclist" data-testid="zz-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken zz-about" aria-labelledby="zz-about-h">
            <h2 id="zz-about-h" className="zz-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="zz-rel-h">
        <div className="ui-container">
          <h2 id="zz-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
