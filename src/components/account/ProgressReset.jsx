// ═══════════════════════════════════════════════════════
// /account → «Mənim məlumatlarım» → «İrəliləyişi sıfırla» — bölmə üzrə (utils/progressReset)
//
// • Hər bölmə: neçə açar saxlanıb + «Sıfırla…» düyməsi. Düymə səhifənin İÇİNDƏ təsdiq addımını açır
//   (confirm() yox): xəbərdarlıq + «Bəli, sıfırla» / «Ləğv et». Eyni anda yalnız bir təsdiq açıqdır.
// • Fokus: təsdiq açılanda xəbərdarlığa, bağlananda (ləğv / sıfırlandı) həmin bölmənin düyməsinə qayıdır.
// • Nəticə aria-live sahəsində (boş role="alert" yoxdur). Escape — ləğv.
// • Serverdəki surət yalnız şifrəli sinxronizasiya ilə (mövcud API) — avtomatik sinxron açıqdırsa dərhal.
// ═══════════════════════════════════════════════════════
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import Icon from '../Icon'
import { RESET_IDS, groupCounts, resetGroup, pushAfterReset } from '../../utils/progressReset'

const T = {
  az: {
    title: 'İrəliləyişi sıfırla', lead: 'Bir bölmənin irəliləyişini sıfırdan başlamaq üçün. Qeydləriniz (Quran qeydləri, dua gündəliyi) silinmir.',
    g: { quran: 'Quran oxusu (oxu mozaikası, qaldığınız yer)', khatm: 'Xətm planı və şəhadətnamələr', prayer: 'Namaz izləyicisi və gündəlik ibadət', qada: 'Qəza namazları və orucları', fasts: 'Ramazan, sünnə orucları və təravih', hifz: 'Hifz (əzbər surələr, təkrar kartları)', dhikr: 'Zikr sayğacları', learn: 'Dərslər, ərəb kursu və əzbərləmə kartları' },
    saved: (n) => `Saxlanıb: ${n}`, nothing: 'Saxlanmış heç nə yoxdur', reset: 'Sıfırla…',
    warn: (g) => `«${g}» bu cihazdan silinəcək. Avtomatik sinxronizasiya açıqdırsa, serverdəki şifrəli surətdən də. Bunu geri qaytarmaq olmur.`,
    yes: 'Bəli, sıfırla', cancel: 'Ləğv et', done: (g) => `«${g}» sıfırlandı.`, doneSync: (g) => `«${g}» sıfırlandı — serverdəki şifrəli surət də yeniləndi.`,
  },
  en: {
    title: 'Reset progress', lead: 'Start a section’s progress from zero. Your own entries (Quran notes, dua journal) are not deleted.',
    g: { quran: 'Quran reading (reading mosaic, where you left off)', khatm: 'Khatm plan and certificates', prayer: 'Prayer tracker and daily worship', qada: 'Qada prayers and fasts', fasts: 'Ramadan, sunnah fasts and taraweeh', hifz: 'Hifz (memorised surahs, review cards)', dhikr: 'Dhikr counters', learn: 'Lessons, Arabic course and memorisation cards' },
    saved: (n) => `Saved: ${n}`, nothing: 'Nothing saved', reset: 'Reset…',
    warn: (g) => `“${g}” will be deleted from this device — and from the encrypted copy on the server if automatic sync is on. This cannot be undone.`,
    yes: 'Yes, reset', cancel: 'Cancel', done: (g) => `“${g}” has been reset.`, doneSync: (g) => `“${g}” has been reset — the encrypted copy on the server was updated too.`,
  },
  ru: {
    title: 'Сбросить прогресс', lead: 'Чтобы начать прогресс раздела с нуля. Ваши записи (заметки к Корану, дневник дуа) не удаляются.',
    g: { quran: 'Чтение Корана (мозаика чтения, место остановки)', khatm: 'План хатма и сертификаты', prayer: 'Трекер намазов и ежедневный ибадат', qada: 'Каза-намазы и посты', fasts: 'Рамадан, сунна-посты и таравих', hifz: 'Хифз (выученные суры, карточки повторения)', dhikr: 'Счётчики зикра', learn: 'Уроки, курс арабского и карточки заучивания' },
    saved: (n) => `Сохранено: ${n}`, nothing: 'Ничего не сохранено', reset: 'Сбросить…',
    warn: (g) => `«${g}» будет удалено с этого устройства — и из зашифрованной копии на сервере, если включена автоматическая синхронизация. Отменить это нельзя.`,
    yes: 'Да, сбросить', cancel: 'Отмена', done: (g) => `«${g}» сброшено.`, doneSync: (g) => `«${g}» сброшено — зашифрованная копия на сервере тоже обновлена.`,
  },
  ar: {
    title: 'إعادة ضبط التقدّم', lead: 'لبدء تقدّم قسمٍ من الصفر. لا تُحذف مدوّناتك (ملاحظات القرآن، دفتر الدعاء).',
    g: { quran: 'قراءة القرآن (فسيفساء القراءة، موضع التوقف)', khatm: 'خطة الختم والشهادات', prayer: 'متابعة الصلاة والعبادات اليومية', qada: 'صلوات وصيام القضاء', fasts: 'رمضان وصيام السنة والتراويح', hifz: 'الحفظ (السور المحفوظة، بطاقات المراجعة)', dhikr: 'عدّادات الذكر', learn: 'الدروس ودورة العربية وبطاقات الحفظ' },
    saved: (n) => `المحفوظ: ${n}`, nothing: 'لا شيء محفوظ', reset: 'إعادة ضبط…',
    warn: (g) => `سيُحذف «${g}» من هذا الجهاز — ومن النسخة المشفّرة على الخادم إن كانت المزامنة التلقائية مفعّلة. لا يمكن التراجع عن ذلك.`,
    yes: 'نعم، أعد الضبط', cancel: 'إلغاء', done: (g) => `تمت إعادة ضبط «${g}».`, doneSync: (g) => `تمت إعادة ضبط «${g}» — وحُدّثت النسخة المشفّرة على الخادم أيضًا.`,
  },
  tr: {
    title: 'İlerlemeyi sıfırla', lead: 'Bir bölümün ilerlemesini sıfırdan başlatmak için. Kendi kayıtlarınız (Kur’an notları, dua günlüğü) silinmez.',
    g: { quran: 'Kur’an okuma (okuma mozaiği, kaldığınız yer)', khatm: 'Hatim planı ve belgeler', prayer: 'Namaz takibi ve günlük ibadet', qada: 'Kaza namazları ve oruçları', fasts: 'Ramazan, sünnet oruçları ve teravih', hifz: 'Hıfz (ezber sureler, tekrar kartları)', dhikr: 'Zikir sayaçları', learn: 'Dersler, Arapça kursu ve ezber kartları' },
    saved: (n) => `Kayıtlı: ${n}`, nothing: 'Kayıtlı bir şey yok', reset: 'Sıfırla…',
    warn: (g) => `“${g}” bu cihazdan silinecek — otomatik eşitleme açıksa sunucudaki şifreli kopyadan da. Bu geri alınamaz.`,
    yes: 'Evet, sıfırla', cancel: 'Vazgeç', done: (g) => `“${g}” sıfırlandı.`, doneSync: (g) => `“${g}” sıfırlandı — sunucudaki şifreli kopya da güncellendi.`,
  },
}

export default function ProgressReset() {
  const { lang } = useLang()
  const t = pickUi(T, lang, 'en')
  const [counts, setCounts] = useState(null)   // mount-dan sonra
  const [ask, setAsk] = useState(null)         // təsdiqi açıq qrup
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const btnRefs = useRef({})
  const warnRef = useRef(null)

  useEffect(() => {
    const load = () => setCounts(groupCounts())
    load()
    window.addEventListener('storage', load)
    return () => window.removeEventListener('storage', load)
  }, [])
  // Təsdiq açılanda fokus xəbərdarlığa (ekran oxuyucusu əvvəl nəyin silinəcəyini eşitsin)
  useEffect(() => { if (ask) warnRef.current?.focus() }, [ask])

  const close = (id) => {
    setAsk(null)
    requestAnimationFrame(() => btnRefs.current[id]?.focus())
  }
  const confirm = async (id) => {
    setBusy(true)
    resetGroup(id)
    setCounts(groupCounts())
    const st = await pushAfterReset()
    setBusy(false)
    setMsg((st === 'pushed' || st === 'merged' ? t.doneSync : t.done)(t.g[id]))
    close(id)
  }

  return (
    <div className="acc-reset" data-testid="progress-reset">
      <h3 className="acc-sec-h3"><Icon name="refresh" size={18} /> {t.title}</h3>
      <p className="acc-empty">{t.lead}</p>
      <ul className="acc-reset__list">
        {RESET_IDS.map((id) => {
          const n = counts ? counts[id] : 0
          const open = ask === id
          return (
            <li key={id} className="acc-reset__item" data-testid={`reset-${id}`}>
              <div className="acc-reset__row">
                <span className="acc-reset__name">{t.g[id]}</span>
                <span className="acc-reset__n">{counts && (n ? t.saved(n) : t.nothing)}</span>
                <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" ref={(el) => { btnRefs.current[id] = el }}
                  disabled={!counts || !n || busy || (ask && !open)} aria-expanded={open} aria-controls={`acc-reset-${id}`}
                  onClick={() => { setMsg(''); setAsk(open ? null : id) }}>
                  {t.reset}
                </button>
              </div>
              {open && (
                <div className="ui-callout ui-callout--warn acc-reset__confirm" id={`acc-reset-${id}`}
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close(id) } }}>
                  <p ref={warnRef} tabIndex={-1} className="acc-reset__warn">{t.warn(t.g[id])}</p>
                  <div className="acc-reset__btns">
                    <button type="button" className="ui-btn ui-btn--sm acc-btn-danger" onClick={() => confirm(id)} disabled={busy} data-testid={`reset-yes-${id}`}>
                      <Icon name="trash" className="ui-btn__icon" /> {t.yes}
                    </button>
                    <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => close(id)} disabled={busy}>{t.cancel}</button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="acc-empty acc-reset__status" role="status" aria-live="polite" data-testid="reset-status">{msg}</p>
    </div>
  )
}
