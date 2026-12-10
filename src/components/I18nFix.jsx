// ═══════════════════════════════════════════════════════
// "Tərcüməni düzəlt" — seçim rejimi + təklif pəncərəsi (tənbəl chunk; I18nFixHost açır)
//
// Yalnız 44 əlavə dildə (lüğət yüklənəndə). Ziyarətçi səhifədə bir yazıya toxunur (və ya
// klaviaturada fokuslanmış düymə/keçiddə Enter) → ingiliscə mənbə + cari tərcümə + öz variantı
// → POST /api/i18n/suggest { lang, key, text } (server/i18nSuggest.js). Baş admin təsdiqləyir.
// Seçim rejimində səhifənin klikləri (keçid, düymə) tutulur — heç nə açılmır / göndərilmir.
// Xəritə qaydası və məhdudiyyətlər: src/utils/i18nFix.js. Hesab, IP, cihaz məlumatı göndərilmir.
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../contexts/LangContext'
import Icon from './Icon'
import { apiFetch } from '../api/http'
import { pickUi, uiDictLang, uiDictData } from '../utils/uiText'
import { useBackToClose } from '../utils/useBackToClose'
import { buildReverse, findTarget, checkSuggestion, placeholdersOf } from '../utils/i18nFix'
import { EXTRA_LANGS } from '../seo/langs'
import '../styles/I18nFix.css'

const L = {
  az: {
    bar: 'Daha yaxşı tərcümə etmək istədiyiniz yazıya toxunun.', done: 'Bitir',
    miss: 'Bu yazını burada dəyişmək olmur: o, interfeys lüğətində deyil (məsələn, Quran, hədis və dua mətnləri, rəqəmlə qurulan yazılar).',
    title: 'Daha yaxşı tərcümə təklif edin', which: 'Bu tərcümə bir neçə ingiliscə yazıda işlənir. Hansını nəzərdə tutursunuz?',
    orig: 'İngiliscə orijinal', current: 'Cari tərcümə', yours: 'Sizin tərcüməniz',
    keep: (list) => `${list} hissəsini olduğu kimi saxlayın — ora rəqəm və ya ad qoyulur.`,
    privacy: 'Yalnız dil, ingiliscə yazı və təklifiniz göndərilir. Hesab, IP ünvanı və cihaz məlumatı saxlanmır. Hər təklifi sayta düşməzdən əvvəl redaktor yoxlayır.',
    send: 'Göndər', sending: 'Göndərilir…', cancel: 'Ləğv et', close: 'Bağla',
    thanks: 'Təşəkkür edirik! Redaktor təklifinizi yoxlayacaq.', another: 'Başqa yazı seç',
    errors: {
      empty: 'Tərcüməni yazın.', unchanged: 'Mətn cari tərcümə ilə eynidir.', too_long: 'Tərcümə çox uzundur.',
      html: 'HTML və xüsusi işarələr olmadan yazın.', link: 'Keçid əlavə etməyin.', placeholders: 'Mötərizədəki işarələr ({0} və s.) olduğu kimi qalmalıdır.',
      arabic: 'Ərəbcə hissə və ﷺ olduğu kimi qalmalıdır.', unknown_key: 'Bu yazı üçün hələ təklif qəbul olunmur.', markup: 'Link və qalın yazı işarələri ([…](…), **) olduğu kimi qalmalıdır.', full: 'Bu dildə yoxlanılmağı gözləyən təklif çoxdur. Sonra yenidən cəhd edin.', key_full: 'Bu yazı üçün artıq bir neçə təklif yoxlanılmağı gözləyir.',
      rate_limited: 'Çox təklif göndərildi. Bir az sonra yenidən cəhd edin.', other: 'Göndərmək alınmadı. Bir az sonra yenidən cəhd edin.',
    },
  },
  en: {
    bar: 'Tap the text you want to translate better.', done: 'Done',
    miss: 'This text can’t be changed here: it isn’t part of the interface dictionary (for example Quran, hadith and dua texts, or text built from numbers).',
    title: 'Suggest a better translation', which: 'This translation is used for several English texts. Which one do you mean?',
    orig: 'English original', current: 'Current translation', yours: 'Your translation',
    keep: (list) => `Keep ${list} exactly as it is — a number or a name is inserted there.`,
    privacy: 'Only the language, the English text and your suggestion are sent. No account, IP address or device details are stored. An editor checks every suggestion before it appears on the site.',
    send: 'Send', sending: 'Sending…', cancel: 'Cancel', close: 'Close',
    thanks: 'Thank you! An editor will review your suggestion.', another: 'Pick another text',
    errors: {
      empty: 'Please write the translation.', unchanged: 'The text is the same as the current translation.', too_long: 'The translation is too long.',
      html: 'Please write it without HTML or special codes.', link: 'Please don’t add links.', placeholders: 'The marks in braces ({0} and so on) must stay as they are.',
      arabic: 'The Arabic part and ﷺ must stay as they are.', unknown_key: 'Suggestions for this text are not accepted yet.', markup: 'Link and bold marks ([…](…), **) must stay as they are.', full: 'Too many suggestions in this language are waiting for review. Please try again later.', key_full: 'Several suggestions for this text are already waiting for review.',
      rate_limited: 'Too many suggestions sent. Please try again a little later.', other: 'Could not send. Please try again a little later.',
    },
  },
  ru: {
    bar: 'Нажмите на текст, перевод которого хотите улучшить.', done: 'Готово',
    miss: 'Этот текст здесь изменить нельзя: его нет в словаре интерфейса (например, тексты Корана, хадисов и дуа или строки с числами).',
    title: 'Предложите лучший перевод', which: 'Этот перевод используется для нескольких английских текстов. Какой из них вы имеете в виду?',
    orig: 'Английский оригинал', current: 'Текущий перевод', yours: 'Ваш перевод',
    keep: (list) => `Оставьте ${list} без изменений — туда подставляется число или название.`,
    privacy: 'Отправляются только язык, английский текст и ваше предложение. Аккаунт, сетевой адрес и данные устройства не сохраняются. Каждое предложение проверяет редактор, прежде чем оно появится на сайте.',
    send: 'Отправить', sending: 'Отправка…', cancel: 'Отмена', close: 'Закрыть',
    thanks: 'Спасибо! Редактор проверит ваше предложение.', another: 'Выбрать другой текст',
    errors: {
      empty: 'Напишите перевод.', unchanged: 'Текст совпадает с текущим переводом.', too_long: 'Перевод слишком длинный.',
      html: 'Пишите без HTML и специальных кодов.', link: 'Не добавляйте ссылки.', placeholders: 'Метки в фигурных скобках ({0} и т. д.) должны остаться без изменений.',
      arabic: 'Арабская часть и ﷺ должны остаться без изменений.', unknown_key: 'Предложения для этого текста пока не принимаются.', markup: 'Разметка ссылок и жирного текста ([…](…), **) должна остаться без изменений.', full: 'На этом языке слишком много предложений ждут проверки. Попробуйте позже.', key_full: 'Для этого текста уже ждут проверки несколько предложений.',
      rate_limited: 'Отправлено слишком много предложений. Попробуйте чуть позже.', other: 'Не удалось отправить. Попробуйте чуть позже.',
    },
  },
  ar: {
    bar: 'انقر على النص الذي تريد تحسين ترجمته.', done: 'تم',
    miss: 'لا يمكن تغيير هذا النص هنا: فهو ليس من قاموس الواجهة (مثل نصوص القرآن والحديث والدعاء، أو النصوص المبنية من أرقام).',
    title: 'اقترح ترجمة أفضل', which: 'تُستخدم هذه الترجمة لعدة نصوص إنجليزية. أيها تقصد؟',
    orig: 'الأصل الإنجليزي', current: 'الترجمة الحالية', yours: 'ترجمتك',
    keep: (list) => `اترك ${list} كما هو تمامًا — يوضع هناك رقم أو اسم.`,
    privacy: 'لا يُرسل إلا اللغة والنص الإنجليزي واقتراحك. لا نحفظ حسابًا ولا عنوان الشبكة ولا بيانات الجهاز. يراجع محرر كل اقتراح قبل ظهوره في الموقع.',
    send: 'إرسال', sending: 'جارٍ الإرسال…', cancel: 'إلغاء', close: 'إغلاق',
    thanks: 'جزاك الله خيرًا! سيراجع المحرر اقتراحك.', another: 'اختر نصًا آخر',
    errors: {
      empty: 'اكتب الترجمة.', unchanged: 'النص مطابق للترجمة الحالية.', too_long: 'الترجمة طويلة جدًا.',
      html: 'اكتبها دون HTML أو رموز خاصة.', link: 'لا تضف روابط.', placeholders: 'يجب أن تبقى العلامات بين الأقواس ({0} وغيرها) كما هي.',
      arabic: 'يجب أن يبقى الجزء العربي و ﷺ كما هما.', unknown_key: 'لا تُقبل اقتراحات لهذا النص بعد.', markup: 'يجب أن تبقى علامات الروابط والخط العريض ([…](…)، **) كما هي.', full: 'اقتراحات كثيرة بهذه اللغة تنتظر المراجعة. حاول لاحقًا.', key_full: 'توجد بالفعل عدة اقتراحات لهذا النص تنتظر المراجعة.',
      rate_limited: 'أُرسلت اقتراحات كثيرة. حاول مرة أخرى بعد قليل.', other: 'تعذّر الإرسال. حاول مرة أخرى بعد قليل.',
    },
  },
  tr: {
    bar: 'Daha iyi çevirmek istediğiniz yazıya dokunun.', done: 'Bitir',
    miss: 'Bu yazı burada değiştirilemez: arayüz sözlüğünde yok (örneğin Kur’an, hadis ve dua metinleri veya sayılarla oluşturulan yazılar).',
    title: 'Daha iyi bir çeviri önerin', which: 'Bu çeviri birkaç İngilizce metinde kullanılıyor. Hangisini kastediyorsunuz?',
    orig: 'İngilizce asıl metin', current: 'Mevcut çeviri', yours: 'Sizin çeviriniz',
    keep: (list) => `${list} kısmını olduğu gibi bırakın — oraya bir sayı veya ad gelir.`,
    privacy: 'Yalnızca dil, İngilizce metin ve öneriniz gönderilir. Hesap, IP adresi ve cihaz bilgisi saklanmaz. Her öneriyi sitede görünmeden önce bir editör inceler.',
    send: 'Gönder', sending: 'Gönderiliyor…', cancel: 'Vazgeç', close: 'Kapat',
    thanks: 'Teşekkürler! Bir editör önerinizi inceleyecek.', another: 'Başka bir yazı seç',
    errors: {
      empty: 'Lütfen çeviriyi yazın.', unchanged: 'Metin mevcut çeviriyle aynı.', too_long: 'Çeviri çok uzun.',
      html: 'HTML veya özel kodlar olmadan yazın.', link: 'Bağlantı eklemeyin.', placeholders: 'Süslü parantezdeki işaretler ({0} vb.) olduğu gibi kalmalı.',
      arabic: 'Arapça kısım ve ﷺ olduğu gibi kalmalı.', unknown_key: 'Bu yazı için henüz öneri kabul edilmiyor.', markup: 'Bağlantı ve kalın yazı işaretleri ([…](…), **) olduğu gibi kalmalı.', full: 'Bu dilde incelenmeyi bekleyen çok fazla öneri var. Daha sonra tekrar deneyin.', key_full: 'Bu yazı için zaten birkaç öneri incelenmeyi bekliyor.',
      rate_limited: 'Çok fazla öneri gönderildi. Biraz sonra tekrar deneyin.', other: 'Gönderilemedi. Biraz sonra tekrar deneyin.',
    },
  },
}

const UI_ATTR = 'data-i18nfix-ui'
const isUi = (el) => Boolean(el && el.closest && el.closest(`[${UI_ATTR}]`))
const FOCUSABLE = 'a[href], button:not([disabled]), textarea, input:not([disabled]), [tabindex]:not([tabindex="-1"])'
const HL = 'i18nfix-hl'

export default function I18nFix({ onClose }) {
  const { lang } = useLang()
  const l = pickUi(L, lang)
  const code = uiDictLang()
  const dict = uiDictData()
  const rev = useMemo(() => buildReverse(dict), [dict])
  const langName = (code && EXTRA_LANGS[code]?.name) || code || ''
  useBackToClose(true, onClose)

  // pick: null — seçim rejimi; { keys, shown, key } — pəncərə
  const [pick, setPick] = useState(null)
  const [miss, setMiss] = useState(false)
  const hlRef = useRef(null)

  const clearHl = () => { hlRef.current?.classList.remove(HL); hlRef.current = null }

  const resolve = useCallback((el) => {
    const hit = findTarget(el, rev, isUi)
    clearHl()
    if (!hit) { setMiss(true); return }
    setMiss(false)
    setPick({ keys: hit.keys, shown: hit.shown, key: hit.keys.length === 1 ? hit.keys[0] : '' })
  }, [rev])

  // Seçim rejimi: səhifənin klikləri tutulur (capture, window — React kökündən əvvəl)
  useEffect(() => {
    if (pick) return undefined
    const swallow = (e) => { if (!isUi(e.target)) e.stopPropagation() }
    const onClick = (e) => {
      if (isUi(e.target)) return
      e.preventDefault()
      e.stopPropagation()
      e.stopImmediatePropagation()
      resolve(e.target)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Enter' || isUi(e.target)) return
      const el = document.activeElement
      if (!el || el === document.body) return
      e.preventDefault()
      e.stopPropagation()
      resolve(el)
    }
    const onOver = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      if (isUi(e.target)) { clearHl(); return }
      const hit = findTarget(e.target, rev, isUi)
      if (hit?.el === hlRef.current) return
      clearHl()
      if (hit) { hit.el.classList.add(HL); hlRef.current = hit.el }
    }
    window.addEventListener('pointerdown', swallow, true)
    window.addEventListener('mousedown', swallow, true)
    window.addEventListener('click', onClick, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerover', onOver, true)
    document.documentElement.classList.add('i18nfix-picking')
    return () => {
      window.removeEventListener('pointerdown', swallow, true)
      window.removeEventListener('mousedown', swallow, true)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerover', onOver, true)
      document.documentElement.classList.remove('i18nfix-picking')
      clearHl()
    }
  }, [pick, rev, resolve, onClose])

  if (!code || !dict) return null

  return createPortal(
    <>
      {!pick && (
        <div className="i18nfix-bar" {...{ [UI_ATTR]: '' }} data-testid="i18nfix-bar" role="region" aria-label={l.title}>
          <Icon name="edit" size={18} className="i18nfix-bar__ic" />
          <p className="i18nfix-bar__msg" aria-live="polite" data-testid="i18nfix-msg">{miss ? l.miss : l.bar}</p>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={onClose}>{l.done}</button>
        </div>
      )}
      {pick && (
        <SuggestDialog l={l} code={code} langName={langName} dict={dict} pick={pick} setPick={setPick}
          onBack={() => { setPick(null); setMiss(false) }} onClose={onClose} />
      )}
    </>,
    document.body,
  )
}

function SuggestDialog({ l, code, langName, dict, pick, setPick, onBack, onClose }) {
  const id = useId()
  const panelRef = useRef(null)
  const key = pick.key
  const current = key ? dict[key] : ''
  const [text, setText] = useState(current || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const holders = key ? placeholdersOf(key) : []

  // Açar dəyişəndə (bir neçə açar arasında seçim) mətn cari tərcümədən başlayır
  useEffect(() => { setText(key ? dict[key] || '' : ''); setError('') }, [key, dict])

  // Fokus, Esc (seçimə qayıt), Tab tələsi
  useEffect(() => {
    const prev = document.activeElement
    requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }))
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onBack(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (prev && document.contains(prev)) prev.focus?.({ preventScroll: true })
    }
  }, [onBack])

  const submit = async (e) => {
    e.preventDefault()
    if (!key || busy) return
    const bad = checkSuggestion(key, text, current)
    if (bad) { setError(bad); return }
    setBusy(true)
    setError('')
    try {
      await apiFetch('/api/i18n/suggest', { method: 'POST', body: { lang: code, key, text }, headers: { 'X-Requested-With': 'fetch' } })
      setSent(true)
    } catch (err) {
      const c = err && err.code
      setError(err && err.status === 429 ? 'rate_limited' : (c && l.errors[c] ? c : 'other'))
    } finally {
      setBusy(false)
    }
  }

  const errText = error ? (l.errors[error] || l.errors.other) : ''

  return (
    <div className="ui-dialog-backdrop i18nfix-backdrop" {...{ [UI_ATTR]: '' }} onMouseDown={(e) => { if (e.target === e.currentTarget) onBack() }}>
      <div ref={panelRef} className="ui-dialog ui-dialog--sheet i18nfix" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} tabIndex={-1} data-testid="i18nfix-dialog">
        <div className="ui-dialog__head">
          <div className="i18nfix__titles">
            <span className="ui-eyebrow">{langName}</span>
            <h2 id={`${id}-t`} className="ui-dialog__title">{l.title}</h2>
          </div>
          <button type="button" className="ui-icon-btn" onClick={onClose} aria-label={l.close} title={l.close}><Icon name="close" /></button>
        </div>
        {sent ? (
          <div className="ui-dialog__body i18nfix__body">
            <p className="i18nfix__thanks" role="status" data-testid="i18nfix-thanks"><Icon name="check" size={20} /> {l.thanks}</p>
            <div className="i18nfix__actions">
              <button type="button" className="ui-btn ui-btn--secondary" onClick={onBack} data-testid="i18nfix-another">{l.another}</button>
              <button type="button" className="ui-btn ui-btn--primary" onClick={onClose} data-testid="i18nfix-done">{l.done}</button>
            </div>
          </div>
        ) : (
          <form className="ui-dialog__body i18nfix__body" onSubmit={submit} noValidate>
            {pick.keys.length > 1 && (
              <fieldset className="i18nfix__which">
                <legend className="ui-field__label">{l.which}</legend>
                {pick.keys.map((k) => (
                  <label key={k} className="i18nfix__opt">
                    <input type="radio" name={`${id}-k`} checked={key === k} onChange={() => setPick({ ...pick, key: k })} />
                    <span lang="en" dir="ltr">{k}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {key && (
              <>
                <div className="i18nfix__src">
                  <span className="ui-field__label">{l.orig}</span>
                  <p lang="en" dir="ltr" data-testid="i18nfix-en">{key}</p>
                </div>
                <div className="i18nfix__src">
                  <span className="ui-field__label">{l.current}</span>
                  <p lang={code} dir="auto" data-testid="i18nfix-current">{current}</p>
                </div>
                <label className="ui-field">
                  <span className="ui-field__label">{l.yours}</span>
                  <textarea className="ui-input" lang={code} dir="auto" rows={3} value={text} maxLength={2000}
                    aria-invalid={error ? 'true' : undefined} aria-describedby={`${id}-h`}
                    onChange={(e) => { setText(e.target.value); if (error) setError('') }} data-testid="i18nfix-text" />
                  <span id={`${id}-h`} className="ui-field__hint">
                    {holders.length > 0 && <>{l.keep(holders.join(' '))} </>}
                  </span>
                </label>
                {errText && <p className="i18nfix__err" role="alert">{errText}</p>}
              </>
            )}
            <p className="i18nfix__privacy"><Icon name="shield" size={16} /> {l.privacy}</p>
            <div className="i18nfix__actions">
              <button type="button" className="ui-btn ui-btn--secondary" onClick={onBack}>{l.cancel}</button>
              <button type="submit" className="ui-btn ui-btn--primary" disabled={!key || busy} data-testid="i18nfix-send">{busy ? l.sending : l.send}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
