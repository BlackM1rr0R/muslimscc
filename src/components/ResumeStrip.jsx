// ═══════════════════════════════════════════════════════
// "Davam et" zolağı — qayıdan ziyarətçiyə (hesabsız da) yarımçıq qalan yeri bir dəfə təklif edir:
//   "Davam et: Quran · Əl-Bəqərə — ayə 50"  [✕]
//
// • Mənbə: utils/continueItems (bu cihazın tərəqqisi); seçim — utils/resumeStrip.pickResume
//   (yalnız yarımçıq yer, ana səhifədə yox, elə həmin bölmədə yox, bağlanan yer bir daha yox).
// • Sessiyada BİR dəfə, yalnız qayıdan ziyarətçiyə (promptCoordinator.visitCount ≥ 2).
// • Promptlar üst-üstə düşmür: ortaq slot ('resume', promptCoordinator) — quraşdırma / bildiriş /
//   elan kartı açıqdırsa gözləyir; zolaq gedəndə slot boşalır. Başqa səhifəyə keçəndə özü gedir.
// • Prerender-təhlükəsiz: App.jsx onu boş vaxtda tənbəl yükləyir, yaddaş yalnız mount-dan sonra oxunur.
// tests/unit/resume-strip.test.js · tests/e2e/retention-b.spec.js
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLang } from '../contexts/LangContext'
import { pickUi } from '../utils/uiText'
import { pathFor, parsePath } from '../seo/routes'
import { isPlainClick } from './PageLink'
import Icon from './Icon'
import { buildContinueItems, continueHref } from '../utils/continueItems'
import { CONT_TXT, describe } from './continueText'
import { pickResume, resumeSig, readDismissed, addDismissed, shownThisSession, markShown } from '../utils/resumeStrip'
import { usePromptSlot, visitCount, exitDelay } from '../utils/promptCoordinator'
import '../styles/ResumeStrip.css'

const T = {
  az: { cont: (x) => `Davam et: ${x}`, close: 'Bağla', region: 'Qaldığınız yer' },
  en: { cont: (x) => `Continue: ${x}`, close: 'Close', region: 'Where you left off' },
  ru: { cont: (x) => `Продолжить: ${x}`, close: 'Закрыть', region: 'Где вы остановились' },
  tr: { cont: (x) => `Devam et: ${x}`, close: 'Kapat', region: 'Kaldığınız yer' },
  ar: { cont: (x) => `تابِع: ${x}`, close: 'إغلاق', region: 'حيث توقفت' },
}
const LEAVE_MS = 200

const safeLs = () => { try { return globalThis.localStorage } catch { return null } }

export default function ResumeStrip() {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(T, lang, 'en')
  const l = pickUi(CONT_TXT, lang, 'en')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [item, setItem] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const firstPath = useRef(null)

  // Bir dəfə (mount): qayıdan ziyarətçidirsə və bu sessiyada göstərilməyibsə — yer seç
  useEffect(() => {
    if (shownThisSession() || visitCount() < 2) return
    const it = pickResume(buildContinueItems(safeLs()), { route: parsePath(window.location.pathname), dismissed: readDismissed() })
    if (it) { firstPath.current = window.location.pathname; setItem(it) }
  }, [])

  const enabled = Boolean(item) && !shownThisSession()
  const [shown, hide] = usePromptSlot('resume', () => window.location.pathname === firstPath.current, { enabled })
  useEffect(() => { if (shown) markShown() }, [shown])

  const leaveTimer = useRef(0)
  const close = useCallback((dismiss) => {
    if (dismiss && item) addDismissed(resumeSig(item))
    setLeaving(true)
    clearTimeout(leaveTimer.current)
    leaveTimer.current = setTimeout(() => { setLeaving(false); setItem(null); hide() }, exitDelay(LEAVE_MS))
  }, [item, hide])
  useEffect(() => () => clearTimeout(leaveTimer.current), [])

  // Başqa səhifəyə keçdi — zolaq həmin səhifəyə aid idi, gedir (sessiyada yenidən çıxmır)
  useEffect(() => {
    if (!item || firstPath.current == null || pathname === firstPath.current) return
    setItem(null)
    hide()
  }, [pathname, item, hide])

  if (!shown || !item) return null
  const { title, sub } = describe(item, l, lang, null)
  const label = sub ? `${title} — ${sub}` : title
  const href = continueHref(item, pathFor, siteLang)
  const go = (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(href)
    if (!item.hash) window.scrollTo(0, 0)
  }
  return (
    <div className={`qm-resume ui-toast ui-toast--top${leaving ? ' is-leaving' : ''}`} role="region" aria-label={t.region} data-testid="resume-strip">
      <span className="qm-resume__ic" aria-hidden="true"><Icon name={item.icon} size={18} /></span>
      <a className="qm-resume__link" href={href} onClick={go} data-kind={item.key}>
        <span className="qm-resume__txt">{t.cont(label)}</span>
        <Icon name="chevron" size={16} className="qm-resume__chev ui-flip-rtl" />
      </a>
      <button type="button" className="qm-resume__close" onClick={() => close(true)} aria-label={t.close} title={t.close}>
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}
