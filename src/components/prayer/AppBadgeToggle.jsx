// ═══════════════════════════════════════════════════════
// AppBadgeToggle — /prayer-tracker ayarlarında "tətbiq ikonunda nişan" açarı
// (utils/appBadge). Standart: SÖNÜK. Yalnız mount-dan sonra və brauzer
// navigator.setAppBadge-i dəstəkləyəndə görünür (prerender-də heç nə).
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { haptic } from '../../hooks/useHaptic'
import { pickUi } from '../../utils/uiText'
import { badgeSupported, isBadgeEnabled, setBadgeEnabled, BADGE_PREF_EVENT } from '../../utils/appBadge'

const T = {
  az: { label: 'Tətbiq ikonunda nişan', sub: 'Quraşdırılmış tətbiqin ikonunda bu gün vaxtı keçmiş, amma hələ qeyd etmədiyiniz fərz namazlarının sayı. Yalnız bu cihazda hesablanır.' },
  en: { label: 'Badge on the app icon', sub: 'The installed app’s icon shows how many of today’s fard prayers have started but are not marked yet. Counted only on this device.' },
  ru: { label: 'Значок на иконке приложения', sub: 'На иконке установленного приложения — число сегодняшних фард-намазов, время которых наступило, но которые ещё не отмечены. Считается только на этом устройстве.' },
  tr: { label: 'Uygulama simgesinde rozet', sub: 'Yüklü uygulamanın simgesinde bugün vakti girmiş ama henüz işaretlemediğiniz farz namazlarının sayısı. Yalnızca bu cihazda hesaplanır.' },
  ar: { label: 'شارة على أيقونة التطبيق', sub: 'تُظهر أيقونة التطبيق المثبّت عدد صلوات الفرض التي دخل وقتها اليوم ولم تُسجّلها بعد. يُحسب على هذا الجهاز فقط.' },
}

export default function AppBadgeToggle({ lang }) {
  const t = pickUi(T, lang, 'en')
  const [supported, setSupported] = useState(false)
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!badgeSupported()) return undefined
    setSupported(true)
    const read = () => setOn(isBadgeEnabled())
    read()
    window.addEventListener(BADGE_PREF_EVENT, read)
    return () => window.removeEventListener(BADGE_PREF_EVENT, read)
  }, [])

  if (!supported) return null

  const toggle = () => {
    haptic()
    const next = !on
    setOn(next) // optimistik — hadisə onsuz da təsdiqləyir
    setBadgeEnabled(next)
  }

  return (
    <button type="button" className={`pt-switch${on ? ' is-on' : ''}`} role="switch" aria-checked={on}
      onClick={toggle} data-testid="pt-badge-toggle">
      <span className="pt-switch-text">
        <span className="pt-switch-label">{t.label}</span>
        <span className="pt-switch-sub">{t.sub}</span>
      </span>
      <span className="pt-switch-track" aria-hidden="true"><span className="pt-switch-knob" /></span>
    </button>
  )
}
