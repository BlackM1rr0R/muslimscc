// ═══════════════════════════════════════════════════════
// /mostar-bridge — «Mostar körpüsü: tağı daş-daş qurun»
// • Qurucu: components/mostar/MostarBuilder.jsx (qaydalar və statika — mostarModel.js).
// • Tağ yükü necə daşıyır — 4 qısa izah; tarix — TDV və Vikipediya. Dağıdılma barədə bir neytral cümlə.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import CraftPage, { CraftSection } from '../components/craft/CraftPage'
import CraftSources from '../components/craft/CraftSources'
import MostarBuilder from '../components/mostar/MostarBuilder'
import { MB_T } from '../components/mostar/mostarText'
import { MB_SRC, MB_HOW, MB_HISTORY, MB_FACTS } from '../components/mostar/mostarModel'
import { pickUi } from '../utils/uiText'
import '../styles/MostarPage.css'

const RELATED = [
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Karvan yolunda dayanacaq-dayanacaq', en: 'Stop by stop along a caravan road', ru: 'От стоянки к стоянке по караванному пути', ar: 'محطةً بعد محطة على طريق القوافل', tr: 'Kervan yolunda durak durak' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Planı çəkin, pilləli tağ aşağıdan qalxsın', en: 'Draw the plan and watch the stepped vault rise', ru: 'Начертите план — ступенчатый свод поднимется', ar: 'ارسم المسقط وشاهد القبو المدرّج يرتفع', tr: 'Planı çizin, basamaklı tonoz yükselsin' } },
  { page: 'sebil', title: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' },
    text: { az: 'Osmanlı su çeşməsi və vəqf', en: 'An Ottoman water fountain and its waqf', ru: 'Османский фонтан и вакф', ar: 'سبيل ماء عثماني ووقفه', tr: 'Osmanlı su yapısı ve vakfı' } },
]

export default function MostarBridgePage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(MB_T, lang, 'en')
  return (
    <CraftPage page="mostarbridge" t={t} sources={MB_SRC} facts={MB_FACTS} related={RELATED} setPage={setPage} className="mbr-page">
      <CraftSection id="mbr-build-h" title={t.buildTitle} lead={t.buildLead}><MostarBuilder t={t} /></CraftSection>

      <CraftSection id="mbr-how-h" title={t.howTitle}>
        <ol className="crf-cards crf-cards--num" data-testid="mbr-how">
          {MB_HOW.map(p => (
            <li key={p.id} className="ui-card crf-card">
              <h3>{t.hows[p.id].name}</h3>
              <p>{t.hows[p.id].text}</p>
              <CraftSources items={p.src.map(id => MB_SRC[id])} title={t.sources} />
            </li>
          ))}
        </ol>
      </CraftSection>

      <CraftSection id="mbr-hist-h" title={t.histTitle}>
        <ol className="mbr-hist" data-testid="mbr-history">
          {MB_HISTORY.map(x => (
            <li key={x.id} className="ui-card">
              <b className="ui-num">{x.year}</b>
              <p>{t.history[x.id]}</p>
              <CraftSources items={x.src.map(id => MB_SRC[id])} title={t.sources} />
            </li>
          ))}
        </ol>
      </CraftSection>
    </CraftPage>
  )
}
