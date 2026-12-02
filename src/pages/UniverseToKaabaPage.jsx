// ═══════════════════════════════════════════════════════
// /universe-to-kaaba — «Kainatdan Kəbəyə»
// Yeddi miqyas bir sürüşmədə; globus QiblaGlobe-un xəritəsindən, Kəbə Kaaba3D modelindən. «Mərkəz» iddiası və ayə yoxdur.
// Prerender = ilk render: SVG, birinci hal (3D mount-dan sonra, ekrana yaxınlaşanda — space3d/Stage3D).
// ═══════════════════════════════════════════════════════
import { useMemo } from 'react'
import { useLang } from '../contexts/LangContext'
import S3Page from '../components/space3d/S3Page'
import { S3_T } from '../components/space3d/s3Text'
import UniverseExplore from '../components/universe/UniverseExplore'
import { UV_T } from '../components/universe/uvText'
import { UV_SRC, UV_FACTS } from '../components/universe/uvData'
import { pickUi } from '../utils/uiText'

const RELATED = [
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal yerler' },
    text: { az: 'Məscidül-Haramın 3D modeli', en: 'The 3D model of Masjid al-Haram', ru: 'Трёхмерная модель Заповедной мечети', ar: 'نموذج المسجد الحرام الثلاثي الأبعاد', tr: 'Mescid-i Haram’ın 3D modeli' } },
  { page: 'qibla', title: { az: 'Qiblə', en: 'Qibla', ru: 'Кибла', ar: 'القبلة', tr: 'Kıble' },
    text: { az: 'Qlobusda Kəbəyə ən qısa yol', en: 'The shortest path to the Kaaba on the globe', ru: 'Кратчайший путь к Каабе на глобусе', ar: 'أقصر طريق إلى الكعبة على الكرة', tr: 'Kürede Kâbe’ye en kısa yol' } },
  { page: 'kaabadoor', title: { az: 'Kəbənin qapısı və açarı', en: 'The Kaaba door and key', ru: 'Дверь и ключ Каабы', ar: 'باب الكعبة ومفتاحها', tr: 'Kâbe’nin kapısı ve anahtarı' },
    text: { az: 'Qapının quruluşu və tarixi', en: 'The door, its parts and its history', ru: 'Устройство и история двери', ar: 'أجزاء الباب وتاريخه', tr: 'Kapının yapısı ve tarihi' } },
]

export default function UniverseToKaabaPage({ setPage }) {
  const { lang } = useLang()
  const common = pickUi(S3_T, lang, 'en'), own = pickUi(UV_T, lang, 'en')
  const t = useMemo(() => ({ ...common, ...own }), [common, own])
  return (
    <S3Page page="universetokaaba" t={t} setPage={setPage} facts={UV_FACTS} sources={UV_SRC} related={RELATED}>
      <section className="ui-section ui-section--tight" aria-labelledby="uv-explore-h">
        <div className="ui-container">
          <h2 id="uv-explore-h" className="ui-title ui-title--sm">{t.exploreTitle}</h2>
          <UniverseExplore t={t} />
        </div>
      </section>
    </S3Page>
  )
}
