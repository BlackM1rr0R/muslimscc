// ═══════════════════════════════════════════════════════
// /cordoba-mosque — «Kordova: sütunlar meşəsi»
// İkiqat tağların altında gəzinti, dörd mərhələ (TDV). Nal tağının qurulması ArchBuilder-dədir (/history) — təkrar yoxdur.
// Prerender = ilk render: SVG, birinci hal (3D mount-dan sonra, ekrana yaxınlaşanda — space3d/Stage3D).
// ═══════════════════════════════════════════════════════
import { useMemo } from 'react'
import { useLang } from '../contexts/LangContext'
import S3Page from '../components/space3d/S3Page'
import { S3_T } from '../components/space3d/s3Text'
import CordobaExplore from '../components/cordoba/CordobaExplore'
import { CORD_T } from '../components/cordoba/cordobaText'
import { CB_SRC, CB_FACTS } from '../components/cordoba/cordobaData'
import { pickUi } from '../utils/uiText'

const RELATED = [
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    // lang-ok[xətkeşlə]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
    text: { az: 'Tağlar pərgar və xətkeşlə, alimlər və xəritələr', en: 'Arches with compass and ruler, scholars and maps', ru: 'Арки циркулем и линейкой, учёные и карты', ar: 'الأقواس بالفرجار والمسطرة والعلماء والخرائط', tr: 'Pergel ve cetvelle kemerler, âlimler ve haritalar' } },
  { page: 'mihrab', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Mehrabı addım-addım qurun', en: 'Build a mihrab step by step', ru: 'Постройте михраб шаг за шагом', ar: 'ابنِ المحراب خطوة خطوة', tr: 'Mihrabı adım adım kurun' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Günbəzə keçidin pillələri', en: 'The steps of the transition to the dome', ru: 'Ступени перехода к куполу', ar: 'درجات الانتقال إلى القبّة', tr: 'Kubbeye geçişin basamakları' } },
]

export default function CordobaPage({ setPage }) {
  const { lang } = useLang()
  const common = pickUi(S3_T, lang, 'en'), own = pickUi(CORD_T, lang, 'en')
  const t = useMemo(() => ({ ...common, ...own }), [common, own])
  return (
    <S3Page page="cordoba" t={t} setPage={setPage} facts={CB_FACTS} sources={CB_SRC} related={RELATED}>
      <section className="ui-section ui-section--tight" aria-labelledby="cb-explore-h">
        <div className="ui-container">
          <h2 id="cb-explore-h" className="ui-title ui-title--sm">{t.exploreTitle}</h2>
          <CordobaExplore t={t} />
        </div>
      </section>
    </S3Page>
  )
}
