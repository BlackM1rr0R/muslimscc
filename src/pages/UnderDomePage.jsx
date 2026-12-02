// ═══════════════════════════════════════════════════════
// /under-the-dome — «Günbəzin altında»
// Səlimiyyə və Süleymaniyyə — həndəsi rekonstruksiya, yazısız. Səs — /dome-acoustics səhifəsində.
// Prerender = ilk render: SVG, birinci hal (3D mount-dan sonra, ekrana yaxınlaşanda — space3d/Stage3D).
// ═══════════════════════════════════════════════════════
import { useMemo } from 'react'
import { useLang } from '../contexts/LangContext'
import S3Page from '../components/space3d/S3Page'
import { S3_T } from '../components/space3d/s3Text'
import UnderDomeExplore from '../components/underdome/UnderDomeExplore'
import { UD_T } from '../components/underdome/udText'
import { UD_SRC, UD_FACTS } from '../components/underdome/udData'
import { pickUi } from '../utils/uiText'

const RELATED = [
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Dome acoustics', ru: 'Акустика купола', ar: 'صوتيات القبّة', tr: 'Kubbenin akustiği' },
    text: { az: 'Azan günbəz altında necə səslənir', en: 'How the adhan sounds under a dome', ru: 'Как звучит азан под куполом', ar: 'كيف يُسمع الأذان تحت القبّة', tr: 'Ezan kubbe altında nasıl duyulur' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Günbəzə keçidin pillələri', en: 'The steps of the transition to the dome', ru: 'Ступени перехода к куполу', ar: 'درجات الانتقال إلى القبّة', tr: 'Kubbeye geçişin basamakları' } },
  { page: 'minbar', title: { az: 'Minbər', en: 'The minbar', ru: 'Минбар', ar: 'المنبر', tr: 'Minber' },
    text: { az: 'Süleymaniyyə və Səlimiyyə minbərləri', en: 'The Süleymaniye and Selimiye minbars', ru: 'Минбары Сулеймание и Селимие', ar: 'منبرا السليمانية والسليمية', tr: 'Süleymaniye ve Selimiye minberleri' } },
]

export default function UnderDomePage({ setPage }) {
  const { lang } = useLang()
  const common = pickUi(S3_T, lang, 'en'), own = pickUi(UD_T, lang, 'en')
  const t = useMemo(() => ({ ...common, ...own }), [common, own])
  return (
    <S3Page page="underdome" t={t} setPage={setPage} facts={UD_FACTS} sources={UD_SRC} related={RELATED}>
      <section className="ui-section ui-section--tight" aria-labelledby="ud-explore-h">
        <div className="ui-container">
          <h2 id="ud-explore-h" className="ui-title ui-title--sm">{t.exploreTitle}</h2>
          <UnderDomeExplore t={t} />
        </div>
      </section>
    </S3Page>
  )
}
