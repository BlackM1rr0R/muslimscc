// ═══════════════════════════════════════════════════════
// PrayerPip — /prayer: növbəti namazın geri sayımını kiçik, həmişə üstdə
// qalan pəncərədə aç (utils/prayerPip.js: Document PiP → video PiP).
//
// • Düymə yalnız mount-dan SONRA, brauzer dəstəkləyəndə görünür (prerender
//   və ilk render-də heç nə — hidratasiya uyğunsuzluğu olmasın).
// • Məlumat səhifənin öz usePrayerTimes → next-dən gəlir (at, adhan) —
//   vaxt burada yenidən hesablanmır. next dəyişəndə pəncərə yenilənir.
// • Komponent silinəndə (səhifədən çıxanda) pəncərə bağlanır.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { openPrayerPip, pipSupport, prepareVideoPip } from '../../utils/prayerPip'
import '../../styles/PrayerPip.css'

const T = {
  az: { open: 'Geri sayımı kiçik pəncərədə aç', close: 'Kiçik pəncərəni bağla', short: 'Kiçik pəncərə', opened: 'Geri sayım kiçik pəncərədə açıldı', closed: 'Kiçik pəncərə bağlandı', failed: 'Kiçik pəncərə açılmadı' },
  en: { open: 'Open the countdown in a floating window', close: 'Close the floating window', short: 'Floating window', opened: 'Countdown opened in a floating window', closed: 'Floating window closed', failed: 'Could not open the floating window' },
  ru: { open: 'Открыть отсчёт в плавающем окне', close: 'Закрыть плавающее окно', short: 'Плавающее окно', opened: 'Отсчёт открыт в плавающем окне', closed: 'Плавающее окно закрыто', failed: 'Не удалось открыть плавающее окно' },
  tr: { open: 'Geri sayımı küçük pencerede aç', close: 'Küçük pencereyi kapat', short: 'Küçük pencere', opened: 'Geri sayım küçük pencerede açıldı', closed: 'Küçük pencere kapandı', failed: 'Küçük pencere açılamadı' },
  ar: { open: 'افتح العدّ التنازلي في نافذة عائمة', close: 'أغلق النافذة العائمة', short: 'نافذة عائمة', opened: 'فُتح العدّ التنازلي في نافذة عائمة', closed: 'أُغلقت النافذة العائمة', failed: 'تعذّر فتح النافذة العائمة' },
}

/**
 * Props: lang, label ("Növbəti namaz"), name (namazın adı, "· sabah" daxil),
 * time ('HH:MM'), remaining ("qalıb"), at (epoch ms — usePrayerTimes next.at).
 */
export default function PrayerPip({ lang, label, name, time, remaining, at }) {
  const t = pickUi(T, lang, 'en')
  const [kind, setKind] = useState(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('')
  const ctrl = useRef(null)
  const prepared = useRef(null)
  const busy = useRef(false)

  // Pəncərə hər saniyə buradan oxuyur — ən son props
  const data = useRef({})
  data.current = { label, name, time, remaining, at, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', title: `${name} ${time}` }
  const getData = useRef(() => data.current).current

  // Dəstək yalnız mount-dan sonra yoxlanır
  useEffect(() => { setKind(pipSupport()) }, [])

  // Növbəti namaz dəyişəndə (azan keçdi, şəhər dəyişdi) pəncərəni dərhal yenilə
  useEffect(() => { ctrl.current?.refresh() }, [name, time, at, label, remaining])

  // Səhifədən çıxanda — təmiz bağla
  useEffect(() => () => {
    ctrl.current?.close()
    ctrl.current = null
    prepared.current?.dispose()
    prepared.current = null
  }, [])

  if (!kind) return null

  // Video PiP: toxunuşda videonu hazırla ki, klikdə dərhal açılsın (Safari jest tələbi)
  const prepare = () => {
    if (kind !== 'video' || open || prepared.current) return
    let p = null
    try { p = prepareVideoPip(getData) } catch { p = null }
    prepared.current = p
    // Toxunuş klikə çevrilmədisə (sürüşdürmə) — hazırlanan videonu 8 s sonra burax
    if (p) setTimeout(() => { if (prepared.current === p) { p.dispose(); prepared.current = null } }, 8000)
  }

  const toggle = async () => {
    if (busy.current) return
    if (open && ctrl.current) {
      ctrl.current.close()
      return
    }
    busy.current = true
    try {
      if (kind === 'video') prepare()
      const p = prepared.current
      prepared.current = null
      ctrl.current = await openPrayerPip({
        getData,
        prepared: p,
        onClose: () => { ctrl.current = null; setOpen(false); setStatus(t.closed) },
      })
      setOpen(true)
      setStatus(t.opened)
    } catch {
      ctrl.current = null
      setOpen(false)
      setStatus(t.failed)
    } finally {
      busy.current = false
    }
  }

  return (
    <div className="pp-pip">
      <button type="button" className={`pp-pip-btn${open ? ' is-on' : ''}`} onClick={toggle}
        onPointerDown={prepare} aria-label={open ? t.close : t.open}
        title={open ? t.close : t.open} data-testid="pp-pip-btn" data-pip-kind={kind}>
        <Icon name="pip" size={18} />
        <span className="pp-pip-text">{t.short}</span>
      </button>
      <span className="ui-sr-only" aria-live="polite" data-testid="pp-pip-status">{status}</span>
    </div>
  )
}
