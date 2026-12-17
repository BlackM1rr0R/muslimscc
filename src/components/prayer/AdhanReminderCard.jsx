// ═══════════════════════════════════════════════════════
// "Əzan vaxtı xatırlat" — namaz səhifəsində push bildirişi olmayanlar üçün sakit təklif
//
// • YENİ prompt deyil: eyni push axını (api/push → requestNotificationPermission — server
//   abunəliyi, prefs.azan susmaya görə açıqdır) və eyni "Sonra" yaddaşı (utils/pushAsk —
//   üzən NotificationPrompt ilə ortaq açar). Kart ekrandadırsa üzən kart çıxmır; üzən kart
//   artıq açıqdırsa bu kart gizlənir — iki təklif heç vaxt yan-yana olmur.
// • Yalnız: brauzer push-u dəstəkləyir, icazə hələ soruşulmayıb ('default'), yatmır.
// • Prerender və ilk render — heç nə (icazə yalnız brauzerdə bilinir).
// tests/e2e/retention-b.spec.js
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { isPushSupported, getPermissionStatus, requestNotificationPermission } from '../../api/push'
import { pushAskSnoozed, snoozePushAsk, PUSH_ASK_SNOOZE, setInlineAsk } from '../../utils/pushAsk'
import { getActivePrompt, PROMPT_CHANGE_EVENT } from '../../utils/promptCoordinator'
import '../../styles/AdhanReminderCard.css'

const T = {
  az: {
    title: 'Əzan vaxtı xatırlat', desc: 'Hər namaz vaxtı girəndə bildiriş alın — sayt bağlı olanda da.',
    go: 'Xatırlat', later: 'İndi yox',
    done: 'Hazırdır — hər əzan vaxtı bildiriş gələcək.',
    blocked: 'Bildirişlər brauzerdə bağlıdır — saytın ayarlarından icazə verin.',
    failed: 'Bildiriş qoşulmadı. Bir az sonra yenidən cəhd edin.',
  },
  en: {
    title: 'Remind me at adhan', desc: 'Get a notification when each prayer time begins — even when the site is closed.',
    go: 'Remind me', later: 'Not now',
    done: 'Done — you will get a notification at each adhan time.',
    blocked: 'Notifications are blocked in your browser — allow them in the site settings.',
    failed: 'Notifications could not be set up. Please try again later.',
  },
  ru: {
    title: 'Напоминать при азане', desc: 'Получайте уведомление, когда наступает время каждого намаза, — даже когда сайт закрыт.',
    go: 'Напоминать', later: 'Не сейчас',
    done: 'Готово — уведомление будет приходить к каждому азану.',
    blocked: 'Уведомления заблокированы в браузере — разрешите их в настройках сайта.',
    failed: 'Не удалось включить уведомления. Попробуйте позже.',
  },
  tr: {
    title: 'Ezan vaktinde hatırlat', desc: 'Her namaz vakti girdiğinde bildirim alın — site kapalıyken de.',
    go: 'Hatırlat', later: 'Şimdi değil',
    done: 'Hazır — her ezan vaktinde bildirim gelecek.',
    blocked: 'Bildirimler tarayıcıda engellenmiş — site ayarlarından izin verin.',
    failed: 'Bildirimler açılamadı. Biraz sonra tekrar deneyin.',
  },
  ar: {
    title: 'ذكّرني عند الأذان', desc: 'احصل على إشعار عند دخول وقت كل صلاة — حتى والموقع مغلق.',
    go: 'ذكّرني', later: 'ليس الآن',
    done: 'تم — سيصلك إشعار عند كل أذان.',
    blocked: 'الإشعارات محظورة في المتصفح — اسمح بها من إعدادات الموقع.',
    failed: 'تعذّر تفعيل الإشعارات. حاول لاحقًا.',
  },
}

export default function AdhanReminderCard({ lang, className = '' }) {
  const t = pickUi(T, lang, 'en')
  // null — göstərilmir; 'ask' | 'busy' | 'done' | 'blocked' | 'failed'
  const [st, setSt] = useState(null)
  const [floatOpen, setFloatOpen] = useState(false)

  useEffect(() => {
    let alive = true
    isPushSupported().then((ok) => {
      if (!alive || !ok) return
      if (getPermissionStatus() !== 'default' || pushAskSnoozed()) return
      setSt('ask')
    }).catch(() => {})
    return () => { alive = false }
  }, [])

  // Üzən bildiriş kartı artıq açıqdırsa — bu kart gözləyir (iki təklif yan-yana olmasın)
  useEffect(() => {
    const read = () => setFloatOpen(getActivePrompt() === 'notif')
    read()
    window.addEventListener(PROMPT_CHANGE_EVENT, read)
    return () => window.removeEventListener(PROMPT_CHANGE_EVENT, read)
  }, [])

  const asking = st === 'ask' || st === 'busy'
  const visible = st != null && !(asking && floatOpen)
  // Kart ekrandadırsa üzən NotificationPrompt çıxmasın (utils/pushAsk)
  useEffect(() => {
    if (!visible || !asking) return undefined
    setInlineAsk(true)
    return () => setInlineAsk(false)
  }, [visible, asking])

  if (!visible) return null

  const enable = async () => {
    setSt('busy')
    let res = null
    try { res = await requestNotificationPermission() } catch { res = null }
    if (res?.ok) setSt('done')
    else if (res?.reason === 'denied' || getPermissionStatus() === 'denied') setSt('blocked')
    else setSt('failed')
  }
  const later = () => { snoozePushAsk(PUSH_ASK_SNOOZE.later); setSt(null) }

  const msg = st === 'done' ? t.done : st === 'blocked' ? t.blocked : st === 'failed' ? t.failed : ''
  return (
    <section className={`adhan-ask ui-card ${className}`} aria-labelledby="adhan-ask-ttl" data-testid="adhan-ask" data-state={st}>
      <span className="ui-icon-tile ui-icon-tile--sm ui-icon-tile--accent adhan-ask__ic" aria-hidden="true">
        <Icon name={st === 'done' ? 'check' : 'bell'} />
      </span>
      <div className="adhan-ask__b">
        <h2 className="adhan-ask__t" id="adhan-ask-ttl">{t.title}</h2>
        {asking && <p className="adhan-ask__d">{t.desc}</p>}
        <p className="adhan-ask__msg" role="status" aria-live="polite">{msg}</p>
        {asking && (
          <div className="adhan-ask__acts">
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={enable} disabled={st === 'busy'} aria-busy={st === 'busy' || undefined}>
              {st === 'busy' ? <span className="ui-spin" aria-hidden="true" /> : <Icon name="bell" size={16} className="ui-btn__icon" />}
              {t.go}
            </button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={later}>{t.later}</button>
          </div>
        )}
      </div>
    </section>
  )
}
