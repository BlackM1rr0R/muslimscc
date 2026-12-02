// ═══════════════════════════════════════════════════════
// /water-clock — «Su saatı: əl-Cəzərinin qala saatı»
// • Saat: components/waterclock/WaterClockLab.jsx (kran, tənzimləyici, klapan); model — waterClockModel.js.
// • Fil saatı (components/ElephantClock.jsx, /history) təkrarlanmır — yalnız keçid.
// • Canlı fiqurlar çəkilmir; namaz vaxtı barədə iddia yoxdur.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import PageLink from '../components/PageLink'
import CraftPage, { CraftSection } from '../components/craft/CraftPage'
import CraftSources from '../components/craft/CraftSources'
import WaterClockLab from '../components/waterclock/WaterClockLab'
import { WC_T } from '../components/waterclock/waterClockText'
import { WC_SRC, WC_PARTS, WC_OTHERS, WC_FACTS } from '../components/waterclock/waterClockModel'
import { pickUi } from '../utils/uiText'
import '../styles/WaterClockPage.css'

const RELATED = [
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Fil saatı, hadisələr və dövrlər', en: 'The elephant clock, events and eras', ru: 'Часы-слон, события и эпохи', ar: 'ساعة الفيل وأحداث وعصور', tr: 'Fil saati, olaylar ve dönemler' } },
  { page: 'astrolabe', title: { az: 'Usturlab', en: 'The astrolabe', ru: 'Астролябия', ar: 'الأسطرلاب', tr: 'Usturlap' },
    text: { az: 'Ulduzla vaxtı tapın', en: 'Find the time by a star', ru: 'Узнайте время по звезде', ar: 'اعرف الوقت بنجم', tr: 'Yıldızla saati bulun' } },
  { page: 'nashtifan', title: { az: 'Nəştifan yel dəyirmanları', en: 'The windmills of Nashtifan', ru: 'Ветряные мельницы Наштифана', ar: 'طواحين نشتيفان الهوائية', tr: 'Neştîfân yel değirmenleri' },
    text: { az: 'Şaquli oxlu dəyirman necə işləyir', en: 'How a vertical-axis mill works', ru: 'Как работает мельница с вертикальной осью', ar: 'كيف تعمل الطاحونة ذات المحور الرأسي', tr: 'Düşey eksenli değirmen nasıl çalışır' } },
]

export default function WaterClockPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(WC_T, lang, 'en')
  return (
    <CraftPage page="waterclock" t={t} sources={WC_SRC} facts={WC_FACTS} related={RELATED} setPage={setPage} className="wck-page">
      <CraftSection id="wck-lab-h" title={t.labTitle}><WaterClockLab t={t} /></CraftSection>

      <CraftSection id="wck-parts-h" title={t.partsTitle} lead={t.partsLead}>
        <ol className="crf-cards crf-cards--num" data-testid="wck-parts">
          {WC_PARTS.map(p => (
            <li key={p.id} className="ui-card crf-card">
              <h3>{t.parts[p.id].name}</h3>
              <p>{t.parts[p.id].text}</p>
              <CraftSources items={p.src.map(id => WC_SRC[id])} title={t.sources} />
            </li>
          ))}
        </ol>
      </CraftSection>

      <CraftSection id="wck-others-h" title={t.othersTitle}>
        <ul className="crf-cards" data-testid="wck-others">
          {WC_OTHERS.map(p => (
            <li key={p.id} className="ui-card crf-card">
              <h3>{t.others[p.id].name}</h3>
              <p>{t.others[p.id].text}</p>
              <CraftSources items={p.src.map(id => WC_SRC[id])} title={t.sources} />
            </li>
          ))}
        </ul>
        <p>{t.elephant} <PageLink to="history" setPage={setPage} className="crf-inlink" data-testid="wck-elephant">{t.elephantLink}</PageLink></p>
      </CraftSection>
    </CraftPage>
  )
}
