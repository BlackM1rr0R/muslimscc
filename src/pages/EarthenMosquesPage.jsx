// ═══════════════════════════════════════════════════════
// /earthen-mosques — «Timbuktu və Cenne: torpaqdan məscidlər»: divarı qat-qat qurmaq, il dövrü, gecə-gündüz istiliyi.
// • components/earthenmosques/EarthLab.jsx + EarthWall.jsx (SVG). Mübahisəli tarix hər iki rəylə; insan təsviri yoxdur.
// • Prerender = ilk render: «divarı qurun», tam divar.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeritageShell, { HrSection, HrFacts } from '../components/heritage/HeritageShell'
import EarthLab from '../components/earthenmosques/EarthLab'
import { EM_T } from '../components/earthenmosques/earthText'
import { EM_SRC, EM_MOSQUES, EM_FACTS, srcList } from '../components/earthenmosques/earthData'
import { pickUi } from '../utils/uiText'
import '../styles/EarthenMosquesPage.css'

const ALL_SRC = Object.values(EM_SRC)

const RELATED = [
  { page: 'badgir', title: { az: 'Badgir — küləyi tutan qüllə', en: 'The badgir — wind catcher', ru: 'Бадгир — ловец ветра', ar: 'البادكير — ملقف الهواء', tr: 'Bâdgîr — rüzgâr kulesi' },
    text: { az: 'İsti iqlimdə sərin ev', en: 'A cool house in a hot climate', ru: 'Прохладный дом в жарком климате', ar: 'بيت بارد في مناخ حار', tr: 'Sıcak iklimde serin ev' } },
  { page: 'mihrab', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Qiblə tarixdə necə tapılırdı', en: 'How the qibla was found in history', ru: 'Как определяли киблу в истории', ar: 'كيف عُرفت القبلة في التاريخ', tr: 'Kıble tarihte nasıl bulunurdu' } },
  { page: 'manuscript', title: { az: 'Əlyazma Quran necə hazırlanırdı', en: 'How a manuscript Quran was made', ru: 'Как создавался рукописный Коран', ar: 'كيف كان يُصنع المصحف المخطوط', tr: 'Yazma Mushaf nasıl hazırlanırdı' },
    text: { az: 'Kağız, mürəkkəb, təzhib', en: 'Paper, ink and illumination', ru: 'Бумага, чернила, украшение', ar: 'الورق والحبر والتذهيب', tr: 'Kâğıt, mürekkep, tezhip' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'İbn Bəttutə Malidə', en: 'Ibn Battuta in Mali', ru: 'Ибн Баттута в Мали', ar: 'ابن بطوطة في مالي', tr: 'İbn Battûta Mali’de' } },
]

export default function EarthenMosquesPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(EM_T, lang, 'en')
  return (
    <HeritageShell setPage={setPage} page="earthenmosques" className="emq-page" t={t} allSources={ALL_SRC} related={RELATED}>
      <HrSection id="emq-lab" title={t.labTitle}><EarthLab t={t} /></HrSection>
      <HrSection id="emq-mos" title={t.mosquesTitle}><HrFacts items={EM_MOSQUES} texts={t.mosques} srcList={srcList} sources={t.sources} testid="emq-mosques" /></HrSection>
      <HrSection id="emq-facts" title={t.factsTitle}><HrFacts items={EM_FACTS} texts={t.facts} srcList={srcList} sources={t.sources} testid="emq-facts" /></HrSection>
    </HeritageShell>
  )
}
