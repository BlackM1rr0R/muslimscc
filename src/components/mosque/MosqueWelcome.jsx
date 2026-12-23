// Məscid stikerindən (NFC / QR) gələn ziyarətçiyə qarşılama zolağı — /mosque-tv?m=<id>&src=nfc|qr.
// MosqueTvPage src-i mount-dan SONRA oxuyur (prerender ilə ilk render eyni qalsın) və ünvandan silir.
// Heç nə sayılmır və serverə göndərilmir: kimin toxunduğu bilinmir (utils/mosqueSticker.js).
import { useEffect, useRef } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import '../../styles/MosqueSticker.css'

const T = {
  az: { welcome: (n) => `${n} — xoş gəlmisiniz`, welcomePlain: 'Xoş gəlmisiniz', region: 'Məscidə xoş gəlmisiniz', next: 'Növbəti namaz', tomorrow: 'sabah', adhan: 'Azan', iqamah: 'İqamə', privacy: 'Bu səhifəni kimin açdığı heç kimə görünmür.', close: 'Bağla' },
  en: { welcome: (n) => `Welcome to ${n}`, welcomePlain: 'Welcome', region: 'Welcome to the mosque', next: 'Next prayer', tomorrow: 'tomorrow', adhan: 'Adhan', iqamah: 'Iqamah', privacy: 'No one can see who opened this page.', close: 'Close' },
  ru: { welcome: (n) => `Добро пожаловать: ${n}`, welcomePlain: 'Добро пожаловать', region: 'Добро пожаловать в мечеть', next: 'Следующий намаз', tomorrow: 'завтра', adhan: 'Азан', iqamah: 'Икама', privacy: 'Никто не видит, кто открыл эту страницу.', close: 'Закрыть' },
  tr: { welcome: (n) => `${n} — hoş geldiniz`, welcomePlain: 'Hoş geldiniz', region: 'Camiye hoş geldiniz', next: 'Sonraki namaz', tomorrow: 'yarın', adhan: 'Ezan', iqamah: 'Kamet', privacy: 'Bu sayfayı kimin açtığını kimse göremez.', close: 'Kapat' },
  ar: { welcome: (n) => `أهلًا بكم في ${n}`, welcomePlain: 'أهلًا وسهلًا', region: 'أهلًا بكم في المسجد', next: 'الصلاة القادمة', tomorrow: 'غدًا', adhan: 'الأذان', iqamah: 'الإقامة', privacy: 'لا يستطيع أحد معرفة من فتح هذه الصفحة.', close: 'إغلاق' },
}

/**
 * name — məscidin adı (qoşulu rejimdə serverdən; yoxdursa ümumi salam)
 * next — { name, adhan, iqamah, tomorrow } | null
 */
export default function MosqueWelcome({ lang, name, next, onClose }) {
  const t = pickUi(T, lang, 'en')
  const wasFocused = useRef(false)
  // Bağlananda fokus <body>-yə düşməsin: zolaq yox olanda fokus ekranın başlığına keçir
  useEffect(() => () => {
    if (!wasFocused.current) return
    const h = document.querySelector('.mtv-name')
    if (!h) return
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1')
    h.focus({ preventScroll: true })
  }, [])
  return (
    <section className="mwel" aria-label={t.region} data-testid="mosque-welcome">
      <span className="mwel__icon" aria-hidden="true"><Icon name="nfc" size={22} /></span>
      <div className="mwel__body">
        <p className="mwel__title">{name ? <bdi>{t.welcome(name)}</bdi> : t.welcomePlain}</p>
        {next && (
          <p className="mwel__next" data-testid="mosque-welcome-next">
            <span>{t.next}: <strong>{next.name}</strong>{next.tomorrow ? ` (${t.tomorrow})` : ''}</span>
            <span className="mwel__times">
              <span>{t.adhan} <bdi className="ui-num">{next.adhan}</bdi></span>
              {next.iqamah && <span>{t.iqamah} <bdi className="ui-num">{next.iqamah}</bdi></span>}
            </span>
          </p>
        )}
        <p className="mwel__privacy"><Icon name="shield" size={14} /> {t.privacy}</p>
      </div>
      <button type="button" className="ui-icon-btn mwel__close" aria-label={t.close} title={t.close}
        onFocus={() => { wasFocused.current = true }} onBlur={() => { wasFocused.current = false }}
        onClick={onClose} data-testid="mosque-welcome-close">
        <Icon name="close" size={18} />
      </button>
    </section>
  )
}
