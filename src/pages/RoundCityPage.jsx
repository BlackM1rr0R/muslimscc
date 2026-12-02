// ═══════════════════════════════════════════════════════
// /round-city-baghdad — «Bağdadın dairəvi şəhəri (762)»
// Altı addımda sxematik rekonstruksiya (TDV təsviri). Beytül-Hikmə səhifəsi ilə qarşılıqlı keçid.
// Prerender = ilk render: SVG, birinci hal (3D mount-dan sonra, ekrana yaxınlaşanda — space3d/Stage3D).
// ═══════════════════════════════════════════════════════
import { useMemo } from 'react'
import { useLang } from '../contexts/LangContext'
import S3Page from '../components/space3d/S3Page'
import { S3_T } from '../components/space3d/s3Text'
import RoundCityExplore from '../components/roundcity/RoundCityExplore'
import { RC_T } from '../components/roundcity/rcText'
import { RC_SRC, RC_FACTS } from '../components/roundcity/rcData'
import { pickUi } from '../utils/uiText'

const RELATED = [
  { page: 'baytalhikma', title: { az: 'Beytül-Hikmə və tərcümələr', en: 'House of Wisdom & translations', ru: 'Дом мудрости и переводы', ar: 'بيت الحكمة والترجمة', tr: 'Beytülhikme ve tercümeler' },
    text: { az: 'Bağdada və Bağdaddan gedən kitabların yolu', en: 'The paths of books to and from Baghdad', ru: 'Пути книг в Багдад и из Багдада', ar: 'طرق الكتب إلى بغداد ومنها', tr: 'Bağdat’a gelen ve giden kitapların yolu' } },
  { page: 'history', title: { az: 'İslam tarixi', en: 'Islamic history', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    // lang-ok[xətkeşlə]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
    text: { az: 'Tağlar pərgar və xətkeşlə, alimlər və xəritələr', en: 'Arches with compass and ruler, scholars and maps', ru: 'Арки циркулем и линейкой, учёные и карты', ar: 'الأقواس بالفرجار والمسطرة والعلماء والخرائط', tr: 'Pergel ve cetvelle kemerler, âlimler ve haritalar' } },
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Karvan yolunda dayanacaq-dayanacaq', en: 'Stop by stop along a caravan road', ru: 'От стоянки к стоянке по караванному пути', ar: 'محطةً بعد محطة على طريق القوافل', tr: 'Kervan yolunda durak durak' } },
]

export default function RoundCityPage({ setPage }) {
  const { lang } = useLang()
  const common = pickUi(S3_T, lang, 'en'), own = pickUi(RC_T, lang, 'en')
  const t = useMemo(() => ({ ...common, ...own }), [common, own])
  return (
    <S3Page page="roundcity" t={t} setPage={setPage} facts={RC_FACTS} sources={RC_SRC} related={RELATED}>
      <section className="ui-section ui-section--tight" aria-labelledby="rc-explore-h">
        <div className="ui-container">
          <h2 id="rc-explore-h" className="ui-title ui-title--sm">{t.exploreTitle}</h2>
          <RoundCityExplore t={t} />
        </div>
      </section>
    </S3Page>
  )
}
