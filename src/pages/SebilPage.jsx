// ═══════════════════════════════════════════════════════
// /sebil — «Səbil: Osmanlı su çeşməsi»
//
// • Kəsik: components/sebil/SebilExplore.jsx + SebilArt.jsx — «Suyu aç»: su maksemdən sarnıca, oradan
//   səbilçinin pəncərəsinə axır; hissə düymələri izah panelini açır (mənbə ilə).
// • Vəqf: components/sebil/WaqfFlow.jsx — vaqifdən yoldan keçənə qədər addım-addım.
// • Xəritə: components/sebil/SebilMap.jsx — sxematik SVG İstanbul, yalnız mənbəli yerlər.
// • Məlumat və mənbələr: components/sebil/sebilData.js; mətnlər: sebilText.js (5 əsas dil).
// • Hədis: mətn/dərəcə YAZILMIR — yalnız istinad (saytdakı hədis səhifəsi + sunnah.com), content-review gözləyir.
// • Prerender = ilk render: su bağlı, birinci hissə, birinci addım, birinci yer.
// ═══════════════════════════════════════════════════════
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import RelatedLinks from '../components/media/RelatedLinks'
import SebilExplore from '../components/sebil/SebilExplore'
import WaqfFlow from '../components/sebil/WaqfFlow'
import SebilMap from '../components/sebil/SebilMap'
import SbSources from '../components/sebil/SbSources'
import { SB_T } from '../components/sebil/sebilText'
import { SB_SRC, SB_FACTS, SB_SHOW_HADITH_REF, SB_HADITH_ID, SB_HADITH_LINKS, srcList } from '../components/sebil/sebilData'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { pickUi } from '../utils/uiText'
import '../styles/SebilPage.css'

const ALL_SRC = Object.values(SB_SRC)

const RELATED = [
  { page: 'jariyah', title: { az: 'Davamlı sədəqə', en: 'Ongoing charity', ru: 'Непрерывная милостыня', ar: 'الصدقة الجارية', tr: 'Sadaka-i câriye' },
    text: { az: 'Davamlı sədəqələrin şəxsi qeydi', en: 'A private record of your ongoing charity', ru: 'Личный учёт непрерывной милостыни', ar: 'سجل خاص لصدقاتك الجارية', tr: 'Sadaka-i câriyelerinizin kişisel kaydı' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Eyni azan üç məkanda', en: 'The same adhan in three spaces', ru: 'Один азан в трёх пространствах', ar: 'الأذان نفسه في ثلاثة أماكن', tr: 'Aynı ezan üç mekânda' } },
  { page: 'kiswa', title: { az: 'Kəbənin örtüyü', en: 'The Kaaba’s covering', ru: 'Покров Каабы', ar: 'كسوة الكعبة', tr: 'Kâbe’nin örtüsü' },
    text: { az: 'Kisva yaxından, hissə-hissə', en: 'The kiswa up close, part by part', ru: 'Кисва вблизи, по частям', ar: 'الكسوة عن قرب جزءًا جزءًا', tr: 'Yakından kisve, bölüm bölüm' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Elm və ixtiralar, işləyən usturlab', en: 'Science and inventions, a working astrolabe', ru: 'Наука и изобретения, работающая астролябия', ar: 'العلوم والاختراعات وأسطرلاب يعمل', tr: 'Bilim ve icatlar, çalışan usturlap' } },
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Vəqf binası: yolçular üç gün pulsuz qonaq', en: 'A waqf building: travellers were guests for three days, free', ru: 'Вакуфное здание: путники три дня гостили бесплатно', ar: 'بناء وقفي: المسافرون ضيوف ثلاثة أيام بلا أجر', tr: 'Vakıf yapısı: yolcular üç gün ücretsiz misafir' } },
  { page: 'hammam', title: { az: 'Hamam', en: 'The hammam', ru: 'Хаммам', ar: 'الحمّام', tr: 'Hamam' },
    text: { az: 'Külhanı yandırın: isti hava döşəmənin altından axır', en: 'Light the furnace: hot air flows under the floor', ru: 'Разожгите топку: горячий воздух идёт под полом', ar: 'أشعل الموقد: يجري الهواء الساخن تحت الأرضية', tr: 'Külhanı yakın: sıcak hava zeminin altından akar' } },
  { page: 'charbagh', title: { az: 'Çahar bağ', en: 'Chahar bagh — the four-part garden', ru: 'Чахар-баг — сад из четырёх частей', ar: 'الجهار باغ — الحديقة الرباعية', tr: 'Çarbağ — dört bölümlü bahçe' },
    text: { az: 'Suyu açın: Əlhəmra, Tac Mahal və Fin bağı üslubunda', en: 'Turn on the water: plans in the style of the Alhambra, the Taj Mahal and Fin', ru: 'Откройте воду: планы в духе Альгамбры, Тадж-Махала и Фина', ar: 'افتح الماء: مخططات على طراز الحمراء وتاج محل وفين', tr: 'Suyu açın: Elhamra, Tac Mahal ve Fin tarzında planlar' } },
  { page: 'bimaristan', title: { az: 'Bimaristan', en: 'The bimaristan', ru: 'Бимаристан', ar: 'البيمارستان', tr: 'Bîmâristan' },
    text: { az: 'Vəqfin saxladığı xəstəxanalar', en: 'Hospitals kept by a waqf', ru: 'Больницы, которые содержал вакф', ar: 'مستشفيات يقوم عليها الوقف', tr: 'Vakfın yaşattığı hastaneler' } },
]

export default function SebilPage({ setPage }) {
  const { lang } = useLang()
  const navigate = useNavigate()
  const t = pickUi(SB_T, lang, 'en')
  const hadithHref = SB_HADITH_ID ? pathFor('hadith', lang, SB_HADITH_ID) : null
  return (
    <div className="sb-page">
      <header className="ui-page-hero sb-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('sebil') || 'knowledge', lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.lead}</p>
          <p className="ui-page-hero__how"><Icon name="drop" size={16} /> {t.how}</p>
        </div>
      </header>

      <section className="ui-section ui-section--tight" aria-labelledby="sb-parts-h">
        <div className="ui-container">
          <SebilExplore t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sb-waqf-h">
        <div className="ui-container">
          <h2 id="sb-waqf-h" className="ui-title ui-title--sm">{t.waqfTitle}</h2>
          <p className="sb-lead">{t.waqfLead}</p>
          <WaqfFlow t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sb-map-h">
        <div className="ui-container">
          <h2 id="sb-map-h" className="ui-title ui-title--sm">{t.mapTitle}</h2>
          <p className="sb-lead">{t.mapLead}</p>
          <SebilMap t={t} />
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sb-facts-h">
        <div className="ui-container">
          <h2 id="sb-facts-h" className="ui-title ui-title--sm">{t.factsTitle}</h2>
          <ul className="sb-facts" data-testid="sb-facts">
            {SB_FACTS.map(f => (
              <li key={f.id} className="ui-card sb-fact" data-fact={f.id}>
                <p>{t.facts[f.id]}</p>
                <SbSources items={srcList(f.src)} title={t.sources} />
              </li>
            ))}
          </ul>

          {SB_SHOW_HADITH_REF && (
            <aside className="ui-card ui-card--sunken sb-about" aria-labelledby="sb-hadith-h" data-testid="sb-hadith">
              <h2 id="sb-hadith-h" className="sb-about__h"><Icon name="hadith" size={18} /> {t.hadithTitle}</h2>
              <p>{t.hadithText}</p>
              {hadithHref && (
                <p>
                  <a href={hadithHref} className="sb-link" data-testid="sb-hadith-link"
                    onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); navigate(hadithHref) } }}>
                    <Icon name="hadith" size={16} /> {t.hadithSite}
                  </a>
                </p>
              )}
              <SbSources items={SB_HADITH_LINKS} title={t.sources} />
            </aside>
          )}
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sb-src-h">
        <div className="ui-container">
          <h2 id="sb-src-h" className="ui-title ui-title--sm">{t.allSourcesTitle}</h2>
          <ul className="sb-srclist" data-testid="sb-sources">
            {ALL_SRC.map(s => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><Icon name="external" size={14} /> <bdi lang={s.lang}>{s.label}</bdi></a>
              </li>
            ))}
          </ul>
          <aside className="ui-card ui-card--sunken sb-about" aria-labelledby="sb-about-h">
            <h2 id="sb-about-h" className="sb-about__h"><Icon name="info" size={18} /> {t.noteTitle}</h2>
            <p>{t.note}</p>
          </aside>
        </div>
      </section>

      <section className="ui-section ui-section--tight" aria-labelledby="sb-rel-h">
        <div className="ui-container">
          <h2 id="sb-rel-h" className="ui-title ui-title--sm">{t.relTitle}</h2>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}
