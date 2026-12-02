// ═══════════════════════════════════════════════════════
// /ulugh-beg-observatory — «Uluğbəy rəsədxanası»: meridian qövsü (tarix ↔ günorta hündürlüyü), Zic-i Sultani, tarix.
// • Təcrübə: components/ulughbeg/ArcLab.jsx + MeridianArc.jsx; riyaziyyat astrolabe/astroMath.js-dəndir.
// • Prerender = ilk render: yaz bərabərliyi, sekstant (bugünkü tarixdən asılı deyil). Canlı təsvir yoxdur.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeritageShell, { HrSection, HrFacts } from '../components/heritage/HeritageShell'
import ArcLab from '../components/ulughbeg/ArcLab'
import { UB_T } from '../components/ulughbeg/ulughText'
import { UB_SRC, UB_ARC_FACTS, UB_ZIJ_FACTS, UB_HISTORY, srcList } from '../components/ulughbeg/ulughData'
import { pickUi } from '../utils/uiText'
import '../styles/UlughBegPage.css'

const ALL_SRC = Object.values(UB_SRC)

const RELATED = [
  { page: 'astrolabe', title: { az: 'Usturlab', en: 'The astrolabe', ru: 'Астролябия', ar: 'الأسطرلاب', tr: 'Usturlap' },
    text: { az: 'Ulduzla vaxtı tapmaq', en: 'Telling the time by a star', ru: 'Узнать время по звезде', ar: 'معرفة الوقت بالنجم', tr: 'Yıldızla vakti bulmak' } },
  { page: 'sinequadrant', title: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' },
    text: { az: 'Müvəqqitin aləti: əsr addım-addım', en: 'The timekeeper’s instrument: Asr step by step', ru: 'Инструмент муваккита: аср шаг за шагом', ar: 'أداة الموقّت: العصر خطوة خطوة', tr: 'Muvakkitin aleti: ikindi adım adım' } },
  { page: 'silkroad', title: { az: 'İpək yolu', en: 'The Silk Road', ru: 'Шёлковый путь', ar: 'طريق الحرير', tr: 'İpek Yolu' },
    text: { az: 'Səmərqənd və başqa dayanacaqlar xəritədə', en: 'Samarkand and other stops on the map', ru: 'Самарканд и другие остановки на карте', ar: 'سمرقند ومحطات أخرى على الخريطة', tr: 'Haritada Semerkant ve diğer duraklar' } },
]

export default function UlughBegPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(UB_T, lang, 'en')
  return (
    <HeritageShell setPage={setPage} page="ulughbeg" className="ulg-page" t={t} allSources={ALL_SRC} related={RELATED}>
      <HrSection id="ulg-lab" title={t.labTitle}><ArcLab t={t} /></HrSection>
      <HrSection id="ulg-arc" title={t.arcFactsTitle}><HrFacts items={UB_ARC_FACTS} texts={t.arcFacts} srcList={srcList} sources={t.sources} testid="ulg-facts" /></HrSection>
      <HrSection id="ulg-zij" title={t.zijTitle} lead={t.zijLead}><HrFacts items={UB_ZIJ_FACTS} texts={t.zij} srcList={srcList} sources={t.sources} testid="ulg-zij" /></HrSection>
      <HrSection id="ulg-hist" title={t.histTitle}><HrFacts items={UB_HISTORY} texts={t.hist} srcList={srcList} sources={t.sources} testid="ulg-hist" /></HrSection>
    </HeritageShell>
  )
}
