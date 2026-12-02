// ═══════════════════════════════════════════════════════
// /nashtifan — «Nəştifan yel dəyirmanları» (İran, Xorasan-Rəzəvi)
// • Dəyirman: components/nashtifan/NashtifanLab.jsx (külək, həsir) + NashtifanArt.jsx (plan və kəsik).
// • Badgir (/badgir) təkrarlanmır — yalnız keçid. İnsan və canlı çəkilmir.
// ═══════════════════════════════════════════════════════
import { useLang } from '../contexts/LangContext'
import PageLink from '../components/PageLink'
import CraftPage, { CraftSection } from '../components/craft/CraftPage'
import CraftSources from '../components/craft/CraftSources'
import NashtifanLab from '../components/nashtifan/NashtifanLab'
import { NS_T } from '../components/nashtifan/nashtifanText'
import { NS_SRC, NS_PARTS, NS_FACTS } from '../components/nashtifan/nashtifanModel'
import { pickUi } from '../utils/uiText'
import '../styles/NashtifanPage.css'

const RELATED = [
  { page: 'badgir', title: { az: 'Badgir', en: 'The badgir', ru: 'Бадгир', ar: 'البادكير', tr: 'Bâdgîr' },
    text: { az: 'Küləyi tutub evi sərinlədən qüllə', en: 'A tower that catches the wind and cools the house', ru: 'Башня, которая ловит ветер и охлаждает дом', ar: 'برج يلتقط الريح ويبرّد البيت', tr: 'Rüzgârı tutup evi serinleten kule' } },
  { page: 'waterclock', title: { az: 'Su saatı', en: 'The water clock', ru: 'Водяные часы', ar: 'الساعة المائية', tr: 'Su saati' },
    text: { az: 'Əl-Cəzərinin qala saatı necə vururdu', en: 'How al-Jazari’s castle clock struck the hours', ru: 'Как били часы-замок аль-Джазари', ar: 'كيف كانت ساعة القلعة للجزري تدق', tr: 'Cezerî’nin kale saati nasıl çalardı' } },
  { page: 'charbagh', title: { az: 'Çahar bağ', en: 'Chahar bagh', ru: 'Чахар-баг', ar: 'الجهار باغ', tr: 'Çarbağ' },
    text: { az: 'Bağın planı, su axını və kəhriz', en: 'The garden plan, the water flow and the qanat', ru: 'План сада, ток воды и кяриз', ar: 'مخطط الحديقة وجريان الماء والقناة', tr: 'Bahçenin planı, su akışı ve kanat' } },
]

export default function NashtifanPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(NS_T, lang, 'en')
  return (
    <CraftPage page="nashtifan" t={t} sources={NS_SRC} facts={NS_FACTS} related={RELATED} setPage={setPage} className="nst-page">
      <CraftSection id="nst-lab-h" title={t.labTitle}>
        <NashtifanLab t={t} />
        <p className="nst-more">{t.badgir} <PageLink to="badgir" setPage={setPage} className="crf-inlink" data-testid="nst-badgir">{t.badgirLink}</PageLink></p>
      </CraftSection>

      <CraftSection id="nst-parts-h" title={t.partsTitle} lead={t.partsLead}>
        <ol className="crf-cards crf-cards--num" data-testid="nst-parts">
          {NS_PARTS.map(p => (
            <li key={p.id} className="ui-card crf-card">
              <h3>{t.parts[p.id].name}</h3>
              <p>{t.parts[p.id].text}</p>
              <CraftSources items={p.src.map(id => NS_SRC[id])} title={t.sources} />
            </li>
          ))}
        </ol>
      </CraftSection>
    </CraftPage>
  )
}
