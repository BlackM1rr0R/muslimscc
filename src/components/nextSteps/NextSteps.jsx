// ═══════════════════════════════════════════════════════
// "Növbəti addım" — hər səhifənin sonunda (footer-dən əvvəl) 2–3 əlaqəli bölmə.
//
// App.jsx bunu MƏRKƏZDƏN qoşur (143 səhifəyə ayrıca yazılmır). Hansı keçidlərin
// göstərildiyi src/data/nextSteps.js-dədir (TƏK mənbə; prerender-in statik bloku da
// oradan oxuyur). Öz "Əlaqəli bölmələr" siyahısı olan səhifədə zolaq yoxdur (OWN_RELATED).
// Keçidlər həqiqi <a href>-dir: adi klik SPA ilə (setPage — View Transition, preload),
// Ctrl/orta klik yeni tabda. Sağda "Saytda axtar" — telefonda başlıq sürüşəndə gizlənir,
// səhifənin sonunda axtarış bir toxunuşla açılsın (Header.jsx "qm-open-search" dinləyir).
// Dəyişən vəziyyət yoxdur, localStorage oxunmur — ilk render həmişə eynidir.
// ═══════════════════════════════════════════════════════
import { useLang } from '../../contexts/LangContext'
import { pathFor } from '../../seo/routes'
import { navLabel, navGroupOf, navGroupLabel } from '../../data/navigation'
import { nextStepsFor } from '../../data/nextSteps'
import { isPlainClick } from '../PageLink'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { NEXT_T } from './nextStepsText'
import '../../styles/NextSteps.css'

const OPEN_SEARCH_EVENT = 'qm-open-search'

export default function NextSteps({ page, setPage }) {
  const { lang } = useLang()
  const keys = nextStepsFor(page)
  if (!keys.length) return null
  const t = pickUi(NEXT_T, lang, 'en')
  const openSearch = () => window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT, { detail: { q: '' } }))

  return (
    <nav className="ui-section ui-section--tight qm-next" aria-labelledby="qm-next-h" data-testid="next-steps">
      <div className="ui-container">
        <div className="qm-next__head">
          <div className="qm-next__titles">
            <span className="ui-eyebrow">{t.eyebrow}</span>
            <h2 id="qm-next-h" className="ui-title ui-title--sm">{t.title}</h2>
          </div>
          <button type="button" className="ui-btn ui-btn--ghost qm-next__search" onClick={openSearch} aria-haspopup="dialog">
            <Icon name="search" size={18} className="ui-btn__icon" /> {t.search}
          </button>
        </div>
        <ul className="ui-list ui-list--tiles qm-next__list">
          {keys.map((k) => {
            const href = pathFor(k, lang)
            const g = navGroupOf(k)
            // Alt sətir — bölmənin qrupu ('Əsas' və 'Digər' heç nə demir — yazılmır)
            const sub = g && g !== 'main' && g !== 'other' ? navGroupLabel(g, lang) : ''
            return (
              <li key={k}>
                <a className="ui-list__item" href={href} data-next={k}
                  onClick={(e) => {
                    if (!isPlainClick(e) || typeof setPage !== 'function') return
                    e.preventDefault()
                    setPage(k)
                  }}>
                  <Icon name={k} size={20} fallback={<Icon name="compass" size={20} />} />
                  <span><span data-vt-title="">{navLabel(k, lang)}</span>{sub && <small>{sub}</small>}</span>
                  <Icon name="chevron" size={18} className="ui-list__chev ui-flip-rtl" />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
