// ═══════════════════════════════════════════════════════
// DayStories — «Bu gün 5 dəqiqə» (2026-12-21): bir ayə → bir hədis → bir zikr → «bu günlük bəsdir»
//
// Əvvəlki «Günün hekayələri» baxışının (v5.9) yerinə: eyni tam ekran baxış, amma sakit —
// avtomatik keçid yoxdur, sonda BİTİR: növbəti təklif, sıra (streak), say və ya bildiriş yoxdur.
//
// • Məzmun — «Günün oxusu» blokunun öz elementləri (components/home/DailyRead → buildDailyRead),
//   burada kəsilmədən, bütöv; mənbə sətri və HadeethEnc istinadı ilə. Yeni dini mətn YOXDUR.
// • Zikr — həmin blokun sayğacı (eyni yaddaş): say hər iki yerdə eynidir; hədəfə çatmaq şərt deyil.
// • Brauzerin <dialog>-u: fokus tələsi, Esc; telefonda Geri bağlayır (utils/useBackToClose).
// • Bu gün bitibsə, girişdəki düymədə ✓ ('five_min_v1' = günün nömrəsi; yalnız bu cihaz).
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import AyahAudio from '../AyahAudio'
import { HeCredit } from '../HeCredit'
import { pickUi } from '../../utils/uiText'
import { localizeSource } from '../../utils/sourceNames'
import { useBackToClose } from '../../utils/useBackToClose'
import '../../styles/DayStories.css'

const T = {
  az: {
    title: 'Bu gün 5 dəqiqə', close: 'Bağla', next: 'Növbəti', back: 'Geri', finish: 'Bitir', step: (a, b) => `${a} / ${b}`,
    kind: { ayah: 'Günün ayəsi', hadith: 'Günün hədisi', dhikr: 'Günün zikri' },
    tap: 'Saymaq üçün toxunun', endTitle: 'Bu günlük bəsdir', endText: 'Bir ayə, bir hədis və bir zikr — günün payı tamamdır. Allah qəbul etsin.', endTextNoHadith: 'Bir ayə və bir zikr — günün payı tamamdır. Allah qəbul etsin.', endClose: 'Bağla',
  },
  en: {
    title: '5 minutes today', close: 'Close', next: 'Next', back: 'Back', finish: 'Finish', step: (a, b) => `${a} of ${b}`,
    kind: { ayah: 'Verse of the day', hadith: 'Hadith of the day', dhikr: 'Dhikr of the day' },
    tap: 'Tap to count', endTitle: 'That is enough for today', endText: 'One verse, one hadith and one dhikr — today’s portion is complete. May Allah accept it.', endTextNoHadith: 'One verse and one dhikr — today’s portion is complete. May Allah accept it.', endClose: 'Close',
  },
  ru: {
    title: '5 минут сегодня', close: 'Закрыть', next: 'Далее', back: 'Назад', finish: 'Завершить', step: (a, b) => `${a} из ${b}`,
    kind: { ayah: 'Аят дня', hadith: 'Хадис дня', dhikr: 'Зикр дня' },
    tap: 'Нажмите, чтобы считать', endTitle: 'На сегодня достаточно', endText: 'Один аят, один хадис и один зикр — доля этого дня завершена. Да примет Аллах.', endTextNoHadith: 'Один аят и один зикр — доля этого дня завершена. Да примет Аллах.', endClose: 'Закрыть',
  },
  ar: {
    title: '5 دقائق اليوم', close: 'إغلاق', next: 'التالي', back: 'رجوع', finish: 'إنهاء', step: (a, b) => `${a} من ${b}`,
    kind: { ayah: 'آية اليوم', hadith: 'حديث اليوم', dhikr: 'ذكر اليوم' },
    tap: 'اضغط للعدّ', endTitle: 'هذا يكفي لليوم', endText: 'آية وحديث وذكر — اكتمل نصيب هذا اليوم. تقبّل الله منك.', endTextNoHadith: 'آية وذكر — اكتمل نصيب هذا اليوم. تقبّل الله منك.', endClose: 'إغلاق',
  },
  tr: {
    title: 'Bugün 5 dakika', close: 'Kapat', next: 'Sonraki', back: 'Geri', finish: 'Bitir', step: (a, b) => `${a} / ${b}`,
    kind: { ayah: 'Günün ayeti', hadith: 'Günün hadisi', dhikr: 'Günün zikri' },
    tap: 'Saymak için dokunun', endTitle: 'Bugünlük bu kadar yeter', endText: 'Bir ayet, bir hadis ve bir zikir — bugünün payı tamamlandı. Allah kabul etsin.', endTextNoHadith: 'Bir ayet ve bir zikir — bugünün payı tamamlandı. Allah kabul etsin.', endClose: 'Kapat',
  },
}
const KINDS = ['ayah', 'hadith', 'dhikr']
const ICON = { ayah: 'quran', hadith: 'hadith', dhikr: 'dhikr' }

/**
 * items — buildDailyRead nəticəsi; count / target / onTap — DailyRead-in zikr sayğacı;
 * onDone — sona çatanda (bir dəfə); onClose — bağlananda.
 */
export default function DayStories({ items, lang, trLang = lang, count, target, onTap, onDone, onClose }) {
  const t = pickUi(T, lang, 'en')
  const ref = useRef(null)
  const headRef = useRef(null)
  const bodyRef = useRef(null)
  const [i, setI] = useState(0)
  // Hansı elementlər var — açılış anında (hədis chunk-ı yüklənməyibsə o addım yoxdur).
  // 2026-12-24: bu dildə tərcüməsi olmayan hədis addımı da yoxdur (ərəbcədən başqa dildə mətn şərtdir)
  const [kinds] = useState(() => KINDS.filter((k) => items[k] && (k !== 'hadith' || lang === 'ar' || items[k].text)))
  const end = i >= kinds.length
  const kind = kinds[i]
  const it = end ? null : items[kind]
  useBackToClose(true, onClose)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) { try { d.showModal() } catch { d.setAttribute('open', '') } }
    const onCancel = (e) => { e.preventDefault(); onClose() }
    d?.addEventListener('cancel', onCancel)
    return () => d?.removeEventListener('cancel', onCancel)
  }, [onClose])

  // Hər addımda fokus başlığa (ekran oxuyucu yeni məzmunu oxusun), mətn yuxarıdan başlasın
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    headRef.current?.focus({ preventScroll: true })
  }, [i])

  const next = () => {
    if (i + 1 >= kinds.length) onDone?.()
    setI(i + 1)
  }

  return (
    <dialog ref={ref} className="ui-dialog dst" aria-labelledby="dst-ttl" data-testid="five-minutes" data-step={end ? 'end' : kind}>
      <header className="dst__top">
        <p className="dst__name"><Icon name="clock" size={18} /> {t.title}</p>
        {!end && <span className="dst__count ui-num">{t.step(i + 1, kinds.length)}</span>}
        <button type="button" className="ui-icon-btn dst__x" onClick={onClose} aria-label={t.close} title={t.close}><Icon name="close" size={20} /></button>
      </header>
      <div className="dst__bars" aria-hidden="true">
        {kinds.map((k, n) => <span key={k} className={n < i || end ? 'is-done' : n === i ? 'is-on' : ''} />)}
      </div>
      <div className="dst__body" ref={bodyRef}>
        {end ? (
          <div className="dst__end" data-testid="five-end">
            <span className="dst__end-ic" aria-hidden="true"><Icon name="moonStar" size={34} /></span>
            <h2 id="dst-ttl" ref={headRef} tabIndex={-1} className="dst__end-ttl">{t.endTitle}</h2>
            <p className="dst__end-tx">{kinds.includes('hadith') ? t.endText : t.endTextNoHadith}</p>
            <button type="button" className="ui-btn ui-btn--primary" onClick={onClose} data-testid="five-close">{t.endClose}</button>
          </div>
        ) : (
          <article className="dst__item" key={kind}>
            <h2 id="dst-ttl" ref={headRef} tabIndex={-1} className="dst__kind"><Icon name={ICON[kind]} size={18} /> {t.kind[kind]}</h2>
            {it.name && kind === 'hadith' && <p className="dst__sub">{it.name}</p>}
            {it.ar && <p className="ui-arabic dst__ar" lang="ar" dir="rtl">{it.ar}</p>}
            {it.name && kind === 'dhikr' && <p className="dst__sub">{it.name}</p>}
            {it.text && <p className="dst__tx">{it.text}</p>}
            {it.source && <p className="dst__src">— {localizeSource(it.source, lang)}</p>}
            {kind === 'hadith' && lang !== 'ar' && it.he && it.text && (
              <HeCredit lang={lang} trLang={trLang} id={it.he} className="dst__credit" />)}
            {kind === 'ayah' && <AyahAudio refText={it.source} className="dst__listen" />}
            {kind === 'dhikr' && (
              <button type="button" className="dst__tap" onClick={onTap} data-testid="five-tap">
                <b className="ui-num">{target ? `${count} / ${target}` : count}</b> <span>{t.tap}</span>
              </button>
            )}
          </article>
        )}
      </div>
      {!end && (
        <footer className="dst__foot">
          {i > 0 && <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setI(i - 1)} data-testid="five-back">{t.back}</button>}
          <button type="button" className="ui-btn ui-btn--primary dst__next" onClick={next} data-testid="five-next">{i + 1 >= kinds.length ? t.finish : t.next}</button>
        </footer>
      )}
    </dialog>
  )
}
