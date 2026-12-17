import { useState, useEffect, useRef, useCallback } from 'react'
import { useLang } from '../contexts/LangContext'
import { brandName } from '../config/brand'
import Icon from './Icon'
import {
  isPushSupported,
  getPermissionStatus,
  requestNotificationPermission,
  getStoredToken,
  refreshPushToken,
  watchPushAsr,
  removeOldPushKey,
} from '../api/push'
import { playAzan, stopAzan, onAzanChange, azanKeyFromTag } from '../utils/azanAudio'
import {
  usePromptSlot,
  useBottomInset,
  useAutoHide,
  engagedMs,
  visitCount,
  hasNavigated,
  wasShownThisSession,
  exitDelay,
} from '../utils/promptCoordinator'
import { pushAskSnoozed, snoozePushAsk, PUSH_ASK_SNOOZE, inlineAskActive } from '../utils/pushAsk'
import '../styles/NotificationPrompt.css'
import { pickUi } from '../utils/uiText'

// ═══════════════════════════════════════════════════════
// Bildiriş icazəsi üçün yumşaq təklif + ön planda gələn push toast-u
//
// Sahibinin rəyi ilə sakitləşdirildi:
//   • ilk açılışda brauzerin öz icazə pəncərəsi ARTIQ avtomatik açılmır —
//     yalnız ziyarətçi "Aktivləşdir" basanda soruşulur (istifadəçi jesti);
//   • ilk gəlişdə: başqa səhifəyə keçdikdən VƏ ~30 s görünən vaxtdan sonra;
//     təkrar gəlişdə: ~10 s sonra;
//   • quraşdırma zolağı və elan toast-u ilə eyni anda çıxmır
//     (promptCoordinator); sessiyada ən çox bir dəfə.
//   • 2-ci mərhələ: "Sonra" və ✕ → 7 gün, özü gizləndi → 3 gün göstərilmir
//     (əvvəl özü gizlənəndə heç nə yadda qalmırdı — hər sessiyada yenə çıxırdı);
//     bağlananda yumşaq çıxış animasiyası; görünüş ümumi .ui-toast (ui.css §11).
// ═══════════════════════════════════════════════════════

const LABELS = {
  az: { title:'Bildirişləri aktivləşdir', desc:'Namaz vaxtları, günün ayəsi və elanlar üçün xəbərdarlıqlar alın.', enable:'Aktivləşdir', later:'Sonra', close:'Bağla', stopAzan:'Əzanı dayandır' },
  en: { title:'Enable notifications', desc:'Get alerts for prayer times, verse of the day and announcements.', enable:'Enable', later:'Later', close:'Close', stopAzan:'Stop the adhan' },
  ru: { title:'Включить уведомления', desc:'Получайте оповещения о времени намаза, аяте дня и объявлениях.', enable:'Включить', later:'Позже', close:'Закрыть', stopAzan:'Остановить азан' },
  ar: { title:'تفعيل الإشعارات', desc:'احصل على تنبيهات لأوقات الصلاة وآية اليوم والإعلانات.', enable:'تفعيل', later:'لاحقاً', close:'إغلاق', stopAzan:'إيقاف الأذان' },
  tr: { title:'Bildirimleri etkinleştir', desc:'Namaz vakitleri, günün ayeti ve duyurular için bildirim alın.', enable:'Etkinleştir', later:'Sonra', close:'Kapat', stopAzan:'Ezanı durdur' },
}

// "Sonra" / ✕ / özü gizlənmə — ortaq açar (utils/pushAsk): namaz səhifəsinin "Əzan vaxtı xatırlat" kartı ilə eyni
const SNOOZE_DAYS = PUSH_ASK_SNOOZE
const LEAVE_MS = 220
const FIRST_VISIT_MS = 30000      // ilk gəliş: ~30 s görünən vaxt (+ başqa səhifəyə keçid)
const RETURN_VISIT_MS = 10000     // təkrar gəliş: ~10 s
const AUTO_HIDE_MS = 30000        // toxunulmasa sakitcə gizlənir (sessiyada yenidən çıxmır)
const TOAST_MS = 6000


function dismissedRecently() {
  return pushAskSnoozed()
}

function isEligible() {
  // İcazə bu arada başqa yerdən (bildiriş ayarları paneli) verilibsə soruşma
  if (getPermissionStatus() !== 'default') return false
  // Namaz səhifəsindəki "Əzan vaxtı xatırlat" kartı ekrandadır — ikinci (üzən) təklif çıxmasın
  if (inlineAskActive()) return false
  if (visitCount() >= 2) return engagedMs() >= RETURN_VISIT_MS
  return engagedMs() >= FIRST_VISIT_MS && hasNavigated()
}

export default function NotificationPrompt() {
  const { lang } = useLang()
  const l = pickUi(LABELS, lang)

  const [canAsk, setCanAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [toast, setToast] = useState(null) // { title, body }
  const leaveTimerRef = useRef(null)
  const barRef = useRef(null)
  const toastTimerRef = useRef(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const supported = await isPushSupported()
      if (!alive || !supported) return
      const status = getPermissionStatus()

      if (status === 'granted') {
        // Artıq icazəlidir — sakitcə push abunəliyini yarat
        if (!getStoredToken()) requestNotificationPermission().catch(() => {})
        return
      }
      if (status !== 'default') return // rədd edilib — bezdirməyək
      if (dismissedRecently()) return
      setCanAsk(true)
    })()
    return () => { alive = false }
  }, [])

  const enabled = canAsk && !wasShownThisSession('notif')
  const [shown, hide] = usePromptSlot('notif', isEligible, { ask: true, enabled })

  /** Yumşaq çıxış + qərarı yadda saxla (days = null → yalnız bu sessiya) */
  const close = useCallback((days) => {
    if (days) snoozePushAsk(days)
    setCanAsk(false)
    setLeaving(true)
    clearTimeout(leaveTimerRef.current)
    leaveTimerRef.current = setTimeout(() => {
      setLeaving(false)
      hide()
    }, exitDelay(LEAVE_MS))
  }, [hide])
  useEffect(() => () => clearTimeout(leaveTimerRef.current), [])

  useBottomInset(barRef, shown)
  const autoHide = useCallback(() => close(SNOOZE_DAYS.auto), [close])
  const pauseProps = useAutoHide(shown && !busy && !leaving, AUTO_HIDE_MS, autoHide)

  // Cari dili ref-də saxla — foreground callback bir dəfə qeydiyyatdan keçir,
  // dil dəyişəndə yenidən abunə olmadan aktual brend adını göstərsin
  const langRef = useRef(lang)
  useEffect(() => { langRef.current = lang }, [lang])

  // Əzan oxunurmu — toast "Əzanı dayandır" düyməsini göstərsin və
  // oxunduğu müddətdə özü gizlənməsin
  const [azanPlaying, setAzanPlaying] = useState(false)
  useEffect(() => onAzanChange(setAzanPlaying), [])

  // Ön planda gələn push (service worker → {type:'PUSH'}): bildiriş sistemdə
  // onsuz da göstərilib; burada saytın içində toast + əzan bildirişidirsə əzan səsi.
  // Brauzer push abunəliyini dəyişəndə (PUSH_RESUBSCRIBE) yenidən abunə olunur.
  useEffect(() => {
    const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : null
    if (!sw) return undefined
    const onMsg = (e) => {
      const m = e.data || {}
      if (m.type === 'PUSH_RESUBSCRIBE') { refreshPushToken(); return }
      if (m.type !== 'PUSH') return
      setToast({ title: m.title || brandName(langRef.current), body: m.body || '' })
      clearTimeout(toastTimerRef.current)
      toastTimerRef.current = setTimeout(() => setToast(null), TOAST_MS)
      const key = azanKeyFromTag(m.tag)
      if (key) playAzan(key)
    }
    sw.addEventListener('message', onMsg)
    return () => {
      sw.removeEventListener('message', onMsg)
      clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Əzan bildirişinə klikdən açılıb (?azan=1): əzanı oxut, parametri ünvandan sil
  useEffect(() => {
    try {
      const url = new URL(window.location.href)
      if (url.searchParams.get('azan') !== '1') return
      url.searchParams.delete('azan')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
      playAzan('click', { force: true })
    } catch { /* köhnə brauzer */ }
  }, [])

  // Hər açılışda push abunəliyini təzələ (icazə varsa) — köhnəlmiş abunəlik
  // bildirişlərin səssizcə kəsilməsinin əsas səbəblərindən biri idi.
  // Köhnə bildiriş açarı (əvvəlki push sistemindən) bir dəfəlik silinir.
  useEffect(() => { removeOldPushKey(); refreshPushToken() }, [])

  // Məzhəb (Hənəfi əsri) başqa cihazdan / başqa vərəqdən dəyişibsə və ya abunəlik
  // bu xüsusiyyətdən əvvəl yaranıbsa — serverdəki abunəliyin əsr əmsalı yenilənir
  useEffect(() => watchPushAsr(), [])

  // Bildirişdəki "✅ Qıldım" düyməsi (public/sw.js) qeydi IndexedDB-yə yazır —
  // hansı səhifə açılırsa açılsın, onu cihazdakı namaz izləyicisinə köçür
  // (idempotent; namaz səhifələri bunu özləri də edir). Modul kiçikdir, gec yüklənir.
  useEffect(() => {
    const run = () => import('../utils/prayerTracker').then(m => m.syncPendingCheckins()).catch(() => {})
    run()
    const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : null
    const onMsg = (e) => { if (e.data?.type === 'CHECKIN') run() }
    sw?.addEventListener?.('message', onMsg)
    return () => sw?.removeEventListener?.('message', onMsg)
  }, [])

  const handleEnable = async () => {
    setBusy(true)
    try {
      const result = await requestNotificationPermission()
      if (!result?.ok && result?.reason !== 'denied') {
        console.warn('Notification setup failed:', result)
      }
    } catch (e) {
      console.warn('Notification setup failed:', e?.message || e)
    }
    setBusy(false)
    close(null)
  }

  const handleLater = useCallback(() => close(SNOOZE_DAYS.later), [close])

  return (
    <>
      {/* İcazə təklifi — üzən kart (.ui-toast), məzmunu örtmür */}
      {shown && (
        <div
          ref={barRef}
          className={`qm-notif-prompt ui-toast${leaving ? ' is-leaving' : ''}`}
          role="region"
          aria-label={l.title}
          {...pauseProps}
        >
          <span className="ui-toast__icon qm-notif-prompt-icon" aria-hidden="true"><Icon name="bell" /></span>
          <div className="ui-toast__body">
            <strong className="ui-toast__title">{l.title}</strong>
            <span className="ui-toast__text">{l.desc}</span>
          </div>
          <div className="ui-toast__actions">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={handleLater}>
              {l.later}
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary ui-btn--sm"
              onClick={handleEnable}
              disabled={busy}
              aria-busy={busy || undefined}
            >
              {busy ? <span className="ui-spin" aria-hidden="true" /> : <Icon name="check" size={17} className="ui-btn__icon" />}
              {l.enable}
            </button>
          </div>
          <button
            type="button"
            className="ui-toast__close"
            onClick={handleLater}
            aria-label={l.close}
            title={l.close}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      )}

      {/* Ön planda gələn push bildirişi — başlığın altında */}
      {(toast || azanPlaying) && (
        <div className="qm-push-toast ui-toast ui-toast--top" role="status" aria-live="polite" style={{ '--toast-duration': `${TOAST_MS}ms` }}>
          <span className="ui-toast__icon" aria-hidden="true"><Icon name="bell" /></span>
          <div className="ui-toast__body">
            <strong className="ui-toast__title">{toast?.title || '🕌'}</strong>
            {toast?.body && <span className="ui-toast__text">{toast.body}</span>}
          </div>
          {azanPlaying && (
            <div className="ui-toast__actions">
              <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={stopAzan}>{l.stopAzan}</button>
            </div>
          )}
          <button
            type="button"
            className="ui-toast__close"
            onClick={() => { stopAzan(); setToast(null) }}
            aria-label={l.close}
          >
            <Icon name="close" size={18} />
          </button>
          {!azanPlaying && <span className="ui-toast__progress" aria-hidden="true" />}
        </div>
      )}
    </>
  )
}
