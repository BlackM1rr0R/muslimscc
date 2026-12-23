// ═══════════════════════════════════════════════════════
// /haram-scale — «Məscidül-Haram sənin şəhərinin üstündə»: OSM konturunun (data/haramOutline.json,
// scripts/build-haram-outline.mjs) həqiqi miqyasla seçilmiş şəhərin xəritəsi üstündə göstərilməsi.
// • components/haramscale/*: HaramMap (kafellər + SVG), HaramScale (idarə və ölçülər), haramText, haramPresets.
// • Dini mətn yoxdur — yalnız saytda olan yer adları.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import HeritageShell, { HrSection } from '../components/heritage/HeritageShell'
import HaramScale from '../components/haramscale/HaramScale'
import { HS_T, HS_SOURCES } from '../components/haramscale/haramText'
import { pickUi } from '../utils/uiText'
import '../styles/HaramScalePage.css'

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds', en: 'Makkah, Medina and Jerusalem', ru: 'Мекка, Медина и Иерусалим', ar: 'مكة والمدينة والقدس', tr: 'Mekke, Medine ve Kudüs' } },
  { page: 'makkahthennow', title: { az: 'Məkkə: o zaman və indi', en: 'Makkah then and now', ru: 'Мекка тогда и сейчас', ar: 'مكة بين الأمس واليوم', tr: 'Mekke: dün ve bugün' },
    text: { az: '1889 və 2012 fotoları yan-yana', en: 'Photos from 1889 and 2012 side by side', ru: 'Фото 1889 и 2012 годов рядом', ar: 'صورتا ١٨٨٩ و٢٠١٢ جنبًا إلى جنب', tr: '1889 ve 2012 fotoğrafları yan yana' } },
  { page: 'kaabadoor', title: { az: 'Kəbənin qapısı və açarı', en: 'The door and key of the Kaaba', ru: 'Дверь и ключ Каабы', ar: 'باب الكعبة ومفتاحها', tr: 'Kâbe’nin kapısı ve anahtarı' },
    text: { az: 'Qapılar tarixi və Bəni Şeybə', en: 'The history of the doors and Bani Shaybah', ru: 'История дверей и Бану Шейба', ar: 'تاريخ الأبواب وبنو شيبة', tr: 'Kapıların tarihi ve Benî Şeybe' } },
  { page: 'qibla', title: { az: 'Qiblə istiqaməti', en: 'Qibla direction', ru: 'Направление киблы', ar: 'اتجاه القبلة', tr: 'Kıble yönü' },
    text: { az: 'Olduğunuz yerdən Kəbəyə', en: 'From where you are to the Kaaba', ru: 'От вашего места до Каабы', ar: 'من مكانك إلى الكعبة', tr: 'Bulunduğunuz yerden Kâbe’ye' } },
]

export default function HaramScalePage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(HS_T, lang, 'en')
  return (
    <HeritageShell setPage={setPage} page="haramscale" className="hs-page" t={t} allSources={HS_SOURCES} related={RELATED}>
      <HrSection id="hs-map" title={t.mapTitle}><HaramScale t={t} lang={lang} /></HrSection>
    </HeritageShell>
  )
}
