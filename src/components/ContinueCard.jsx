// ═══════════════════════════════════════════════════════
// "Davam et" kartı — qaldığınız yerlər: Quran, Mushaf, hədis, ərəb kursu, dərs, hifz,
// həcc bələdçisi, uşaq kitabları, zikr, kitabxanada oxunan kitab (H3). Hər element birbaşa həmin yerə aparır.
//
// Məlumat yalnız bu cihazın yaddaşındandır (utils/continueItems) — hesabsız da işləyir;
// hesabla daxil olanda sinxronlanmış məlumatı göstərir (bərpadan sonra özü yenilənir).
// Ana səhifədə tənbəl (DeferRender) — tərəqqi yoxdursa heç nə göstərmir.
// <ContinueCard />           — ana səhifə bölməsi
// <ContinueCard bare />      — yalnız siyahı (hesab səhifəsinin kartında)
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { pathFor } from '../seo/routes'
import { isPlainClick } from './PageLink'
import Icon from './Icon'
import { buildContinueItems, continueHref } from '../utils/continueItems'
import { CONT_TXT, describe } from './continueText'
import '../styles/ContinueCard.css'

const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }

export { CONT_TXT }

const isLinkedToAccount = () => {
  try { return Boolean(JSON.parse(safeStorage()?.getItem('muslim_cc_sync') || 'null')?.acct) } catch { return false }
}

export default function ContinueCard({ bare = false, max = 6 }) {
  const { lang, siteLang = lang } = useLang()
  const l = pickUi(CONT_TXT, lang, 'en')
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [linked, setLinked] = useState(false)
  const [books, setBooks] = useState(null)

  // Yaddaş yalnız brauzerdə; hesabdan bərpa / başqa cihazdan gələn məlumatdan sonra yenidən oxunur
  useEffect(() => {
    const read = () => { setItems(buildContinueItems(safeStorage())); setLinked(isLinkedToAccount()) }
    read()
    const onSync = (e) => { const t = e.detail?.status || e.detail?.type; if (t === 'restored' || t === 'pulled' || t === 'linked') read() }
    window.addEventListener('mcc-acctsync', onSync)
    window.addEventListener('qm-autosync', onSync)
    window.addEventListener('storage', read)
    return () => {
      window.removeEventListener('mcc-acctsync', onSync)
      window.removeEventListener('qm-autosync', onSync)
      window.removeEventListener('storage', read)
    }
  }, [])
  // Hədis kitabxanasının kitab adları — yalnız lazım olanda (kiçik statik modul)
  const needBooks = Boolean(items?.some((it) => it.key === 'hadith' && it.vars.book))
  useEffect(() => {
    if (!needBooks || books) return undefined
    let alive = true
    import('../data/hadithLibrary').then((m) => { if (alive) setBooks(m.BOOKS) }).catch(() => {})
    return () => { alive = false }
  }, [needBooks, books])

  if (items === null) return null
  const shown = items.slice(0, max)
  if (!shown.length) return bare ? <p className="cc-empty">{l.empty}</p> : null

  const go = (href) => (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(href)
    window.scrollTo(0, 0)
  }

  const list = (
    <ul className="cc-grid" data-testid="continue-list">
      {shown.map((it) => {
        const { title, sub } = describe(it, l, lang, books)
        const href = continueHref(it, pathFor, siteLang)
        return (
          <li key={it.key}>
            <a className="ui-card cc-item" href={href} onClick={go(href)} data-kind={it.key}>
              <span className="ui-icon-tile cc-item__ic" aria-hidden="true"><Icon name={it.icon} /></span>
              <span className="cc-item__b">
                <span className="cc-item__t">{title}</span>
                <span className="cc-item__s ui-num">{sub}</span>
              </span>
              <Icon name="chevron" size={16} className="cc-item__chev ui-flip-rtl" />
            </a>
          </li>
        )
      })}
    </ul>
  )
  if (bare) return list

  return (
    <section className="ui-section ui-section--tight cc" aria-labelledby="cc-ttl" data-testid="continue-card">
      <div className="ui-container">
        <div className="cc-head">
          <div>
            <span className="ui-eyebrow">{l.ey}</span>
            <h2 id="cc-ttl" className="ui-title cc-title">{l.title}</h2>
            <p className="ui-lead cc-sub">{l.sub}</p>
          </div>
          {linked && <span className="ui-badge ui-badge--ok cc-synced"><Icon name="refresh" size={14} /> {l.synced}</span>}
        </div>
        {list}
      </div>
    </section>
  )
}
