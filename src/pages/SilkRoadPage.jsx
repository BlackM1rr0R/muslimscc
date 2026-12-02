// ═══════════════════════════════════════════════════════
// /silk-road — «İpək yolu»: bir xəritədə şəhərlər, məscidlər, karvansaralar; yollar və dayanacaqlar.
// • Xəritə: components/silkroad/SilkExplore.jsx + SilkMap.jsx (silkMap.gen.js — Natural Earth, scripts/build-silkroad-map.mjs).
// • Karvansara, Beytül-Hikmə, Uluğbəy və İbn Bəttutə təkrar olunmur — yalnız keçid.
// • Prerender = ilk render: hamısı, əsas yol, Sian. Canlı təsvir yoxdur.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeritageShell, { HrSection, HrFacts } from '../components/heritage/HeritageShell'
import SilkExplore from '../components/silkroad/SilkExplore'
import { SR_T } from '../components/silkroad/silkText'
import { SR_SRC, SR_FACTS, srcList } from '../components/silkroad/silkData'
import { pickUi } from '../utils/uiText'
import '../styles/SilkRoadPage.css'

const ALL_SRC = Object.values(SR_SRC)

const RELATED = [
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Plan, vəqf və Konya–Aksaray yolu', en: 'Plan, endowment and the Konya–Aksaray road', ru: 'План, вакф и дорога Конья — Аксарай', ar: 'المخطط والوقف وطريق قونية–أقسراي', tr: 'Plan, vakıf ve Konya–Aksaray yolu' } },
  { page: 'baytalhikma', title: { az: 'Beytül-Hikmə', en: 'The House of Wisdom', ru: 'Дом мудрости', ar: 'بيت الحكمة', tr: 'Beytülhikme' },
    text: { az: 'Kitabların tərcümə yolları', en: 'How books travelled in translation', ru: 'Пути переводов книг', ar: 'طرق ترجمة الكتب', tr: 'Kitapların tercüme yolları' } },
  { page: 'ulughbeg', title: { az: 'Uluğbəy rəsədxanası', en: 'Ulugh Beg’s observatory', ru: 'Обсерватория Улугбека', ar: 'مرصد أولغ بك', tr: 'Uluğ Bey Rasathanesi' },
    text: { az: 'Səmərqənddə meridian qövsü', en: 'The meridian arc in Samarkand', ru: 'Меридианная дуга в Самарканде', ar: 'قوس الزوال في سمرقند', tr: 'Semerkant’ta meridyen yayı' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'İbn Bəttutənin səyahəti qlobusda', en: 'Ibn Battuta’s journey on a globe', ru: 'Путешествие Ибн Баттуты на глобусе', ar: 'رحلة ابن بطوطة على الكرة الأرضية', tr: 'İbn Battûta’nın seyahati küre üzerinde' } },
]

export default function SilkRoadPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(SR_T, lang, 'en')
  return (
    <HeritageShell setPage={setPage} page="silkroad" className="slk-page" t={t} allSources={ALL_SRC} related={RELATED}>
      <HrSection id="slk-map" title={t.mapTitle}><SilkExplore t={t} setPage={setPage} /></HrSection>
      <HrSection id="slk-facts" title={t.factsTitle}><HrFacts items={SR_FACTS} texts={t.facts} srcList={srcList} sources={t.sources} testid="slk-facts" /></HrSection>
    </HeritageShell>
  )
}
