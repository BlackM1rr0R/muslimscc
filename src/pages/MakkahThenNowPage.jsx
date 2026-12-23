// ═══════════════════════════════════════════════════════
// /makkah-then-now — «Məkkə: o zaman və indi»: 1889-cu il fotosu ilə müasir fotonun müqayisə sürgüsü.
// • components/makkahthennow/PhotoCompare.jsx; fotolar lokaldır (scripts/fetch-makkah-photos.mjs), lisenziyası yoxlanıb.
// • İki kadr eyni nöqtədən deyil — səhifədə açıq yazılır. Yaşıl günbəz və qəbir şəkli yoxdur.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeritageShell, { HrSection, HrFacts } from '../components/heritage/HeritageShell'
import PhotoCompare from '../components/makkahthennow/PhotoCompare'
import { MTN_T } from '../components/makkahthennow/mtnText'
import { MTN_SRC, MTN_CHANGES, MTN_PHOTO_FACTS, srcList } from '../components/makkahthennow/mtnData'
import { pickUi } from '../utils/uiText'
import '../styles/MakkahThenNowPage.css'

const ALL_SRC = Object.values(MTN_SRC)

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Medina and Jerusalem', ru: 'Мекка, Медина и Иерусалим', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
  { page: 'haramscale', title: { az: 'Məscidül-Haram şəhərinin üstündə', en: 'Al-Masjid al-Haram over your city', ru: 'Заповедная мечеть над вашим городом', ar: 'المسجد الحرام فوق مدينتك', tr: 'Mescid-i Haram şehrinin üstünde' },
    text: { az: 'Bugünkü kontur sizin şəhərin xəritəsində', en: 'Today’s outline on a map of your city', ru: 'Сегодняшний контур на карте вашего города', ar: 'مخطط اليوم على خريطة مدينتك', tr: 'Bugünkü çizgi şehrinizin haritasında' } },
  { page: 'kaabadoor', title: { az: 'Kəbənin qapısı və açarı', en: 'The door and key of the Kaaba', ru: 'Дверь и ключ Каабы', ar: 'باب الكعبة ومفتاحها', tr: 'Kâbe’nin kapısı ve anahtarı' },
    text: { az: 'Qapılar tarixi və Bəni Şeybə', en: 'The history of the doors and Bani Shaybah', ru: 'История дверей и Бану Шейба', ar: 'تاريخ الأبواب وبنو شيبة', tr: 'Kapıların tarihi ve Benî Şeybe' } },
  { page: 'zamzam', title: { az: 'Zəmzəm quyusu', en: 'The well of Zamzam', ru: 'Колодец Замзам', ar: 'بئر زمزم', tr: 'Zemzem kuyusu' },
    text: { az: 'Quyunun kəsiyi və tarixi', en: 'A section of the well and its history', ru: 'Разрез колодца и его история', ar: 'مقطع البئر وتاريخها', tr: 'Kuyunun kesiti ve tarihi' } },
  { page: 'nabawiexpansion', title: { az: 'Məscidi-Nəbəvinin genişlənməsi', en: 'Expansions of the Prophet’s Mosque', ru: 'Расширения Мечети Пророка', ar: 'توسعات المسجد النبوي', tr: 'Mescid-i Nebevî’nin genişlemeleri' },
    text: { az: 'Dövr-dövr plan', en: 'A plan period by period', ru: 'План по эпохам', ar: 'مخطط عصرًا بعد عصر', tr: 'Dönem dönem plan' } },
]

export default function MakkahThenNowPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(MTN_T, lang, 'en')
  return (
    <HeritageShell setPage={setPage} page="makkahthennow" className="mtn-page" t={t} allSources={ALL_SRC} related={RELATED}>
      <HrSection id="mtn-cmp" title={t.sliderTitle}><PhotoCompare t={t} /></HrSection>
      <HrSection id="mtn-chg" title={t.changesTitle}><HrFacts items={MTN_CHANGES} texts={t.changes} srcList={srcList} sources={t.sources} testid="mtn-changes" /></HrSection>
      <HrSection id="mtn-ph" title={t.photosTitle}><HrFacts items={MTN_PHOTO_FACTS} texts={t.photos} srcList={srcList} sources={t.sources} testid="mtn-photos" /></HrSection>
    </HeritageShell>
  )
}
