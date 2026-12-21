// ═══════════════════════════════════════════════════════
// Çap olunan imsakiyyə (/ramadan): məscidin adı + qısa sətir, çap başlığı, paylaşma keçidi
//
//   <SheetForm …/>     — sahələr, "Çap et" və keçid (yalnız ekranda). Yazılan mətn yalnız bu cihazda qalır
//                        (utils/imsakiyya → IMS_KEY) və ya paylaşılan keçidin #hissəsində gedir — serverə yox.
//   <SheetHead …/>     — yalnız çapda: ad, sətir, hesablama metodu, hilal qeydi
//   <SharedNotice …/>  — paylaşılan keçidlə açılanda: başlığı kimin yazdığı deyilir + "Öz şəhərim"
//
// Mətn React-in adi mətnidir (HTML yaranmır); uzunluq və simvollar utils/imsakiyya-da süzülür.
// ═══════════════════════════════════════════════════════
import { useId, useState } from 'react'
import Icon from '../Icon'
import CopyLink from '../readroom/CopyLink'
import { pickUi } from '../../utils/uiText'
import { cleanLine, LINE_MAX, NAME_MAX, sheetHash } from '../../utils/imsakiyya'

const T = {
  az: {
    title: 'İmsakiyyəni məscidiniz üçün çap edin', lead: 'Bütün ay bir A4 vərəqdə. İstəsəniz, yuxarısına məscidin adını və qısa bir sətir yazın.',
    name: 'Məscidin adı (istəyə bağlı)', line: 'Qısa sətir (istəyə bağlı)', lineHint: 'Məsələn, ünvan və ya telefon.',
    private: 'Yazdıqlarınız yalnız bu cihazda qalır; paylaşsanız, keçidin içində gedir — serverimizə göndərilmir.',
    print: 'Bir vərəqdə çap et', link: 'Paylaşma keçidi', copy: 'Kopyala', copied: 'Kopyalandı', share: 'Paylaş',
    method: 'Hesablama metodu', abubakr: 'Bakı, Əbu Bəkr məscidi (sübh 18.5°, işa +90 dəq)', diyanet: 'Diyanət (sübh 18°, işa 17°)', hanafi: 'Əsr — Hənəfi (kölgə 2×)',
    moon: 'Ayın başlanğıcı hilalın görülməsinə bağlıdır. Tarixlər Ümmül-Qura təqvimi ilə hesablanıb və yerli elandan bir gün fərqlənə bilər.',
    shared: (c) => `Bu imsakiyyə sizinlə paylaşılıb: ${c}`, sharedBy: 'Başlıqdakı ad və sətri keçidi göndərən şəxs yazıb, sayt onu yoxlamayıb.', own: 'Öz şəhərimi göstər',
  },
  en: {
    title: 'Print the timetable for your mosque', lead: 'The whole month on one A4 page. You can add your mosque’s name and a short line at the top.',
    name: 'Mosque name (optional)', line: 'Short line (optional)', lineHint: 'For example, an address or phone number.',
    private: 'What you type stays on this device; if you share it, it travels inside the link and is not sent to our server.',
    print: 'Print on one page', link: 'Link to share', copy: 'Copy', copied: 'Copied', share: 'Share',
    method: 'Calculation method', abubakr: 'Baku, Abu Bakr mosque (Fajr 18.5°, Isha +90 min)', diyanet: 'Diyanet (Fajr 18°, Isha 17°)', hanafi: 'Asr — Hanafi (shadow 2×)',
    moon: 'The start of the month depends on the sighting of the moon. The dates are calculated with the Umm al-Qura calendar and may differ from the local announcement by a day.',
    shared: (c) => `This timetable was shared with you: ${c}`, sharedBy: 'The name and line in the heading were written by the person who sent the link; the site has not checked them.', own: 'Show my own city',
  },
  ru: {
    title: 'Распечатайте расписание для вашей мечети', lead: 'Весь месяц на одном листе А4. Сверху можно указать название мечети и короткую строку.',
    name: 'Название мечети (необязательно)', line: 'Короткая строка (необязательно)', lineHint: 'Например, адрес или телефон.',
    private: 'Введённое остаётся на этом устройстве; если вы поделитесь, текст передаётся внутри ссылки и на наш сервер не отправляется.',
    print: 'Распечатать на одном листе', link: 'Ссылка для отправки', copy: 'Копировать', copied: 'Скопировано', share: 'Поделиться',
    method: 'Метод расчёта', abubakr: 'Баку, мечеть Абу Бакр (фаджр 18,5°, иша +90 мин)', diyanet: 'Диянет (фаджр 18°, иша 17°)', hanafi: 'Аср — ханафитский (тень 2×)',
    moon: 'Начало месяца зависит от видения молодого месяца. Даты рассчитаны по календарю Умм аль-Кура и могут отличаться от местного объявления на день.',
    shared: (c) => `Этим расписанием с вами поделились: ${c}`, sharedBy: 'Название и строку в заголовке написал отправитель ссылки, сайт их не проверял.', own: 'Показать мой город',
  },
  ar: {
    title: 'اطبع الإمساكية لمسجدك', lead: 'الشهر كله في ورقة واحدة. ويمكنك كتابة اسم المسجد وسطر قصير في أعلاها.',
    name: 'اسم المسجد (اختياري)', line: 'سطر قصير (اختياري)', lineHint: 'مثل العنوان أو رقم الهاتف.',
    private: 'ما تكتبه يبقى على هذا الجهاز، وإن شاركته انتقل داخل الرابط ولا يُرسل إلى خادمنا.',
    print: 'اطبع في ورقة واحدة', link: 'رابط المشاركة', copy: 'نسخ', copied: 'نُسخ', share: 'مشاركة',
    method: 'طريقة الحساب', abubakr: 'باكو، مسجد أبي بكر (الفجر 18.5°، العشاء +90 دقيقة)', diyanet: 'رئاسة الشؤون الدينية التركية (الفجر 18°، العشاء 17°)', hanafi: 'العصر — الحنفي (الظل مثلان)',
    moon: 'بداية الشهر مرتبطة برؤية الهلال. والتواريخ محسوبة بتقويم أم القرى وقد تختلف عن الإعلان المحلي بيوم.',
    shared: (c) => `شُوركت معك هذه الإمساكية: ${c}`, sharedBy: 'الاسم والسطر في العنوان كتبهما مُرسل الرابط ولم يتحقق منهما الموقع.', own: 'اعرض مدينتي',
  },
  tr: {
    title: 'İmsakiyeyi caminiz için yazdırın', lead: 'Bütün ay tek bir A4 sayfada. İsterseniz üstüne caminin adını ve kısa bir satır yazın.',
    name: 'Caminin adı (isteğe bağlı)', line: 'Kısa satır (isteğe bağlı)', lineHint: 'Örneğin adres veya telefon.',
    private: 'Yazdıklarınız yalnızca bu cihazda kalır; paylaşırsanız bağlantının içinde gider, sunucumuza gönderilmez.',
    print: 'Tek sayfada yazdır', link: 'Paylaşım bağlantısı', copy: 'Kopyala', copied: 'Kopyalandı', share: 'Paylaş',
    method: 'Hesap yöntemi', abubakr: 'Bakü, Ebu Bekir Camii (imsak 18,5°, yatsı +90 dk)', diyanet: 'Diyanet (imsak 18°, yatsı 17°)', hanafi: 'İkindi — Hanefi (gölge 2×)',
    moon: 'Ayın başlangıcı hilalin görülmesine bağlıdır. Tarihler Ümmü’l-Kurâ takvimiyle hesaplanmıştır ve yerel duyurudan bir gün farklı olabilir.',
    shared: (c) => `Bu imsakiye sizinle paylaşıldı: ${c}`, sharedBy: 'Başlıktaki adı ve satırı bağlantıyı gönderen kişi yazdı, site doğrulamadı.', own: 'Kendi şehrimi göster',
  },
}
export const imsText = (lang) => pickUi(T, lang, 'en')

/** Hesablama metodunun yazısı (saytda iki metod işlənir; başqası — aladhan nömrəsi ilə) */
export function methodText(loc, lang) {
  const t = imsText(lang)
  const m = Number(loc?.method)
  const base = m === 99 ? t.abubakr : m === 13 ? t.diyanet : `aladhan.com · ${m}`
  return Number(loc?.asr) === 2 ? `${base}; ${t.hanafi}` : base
}

export function SheetHead({ sheet, loc, lang, dates }) {
  const t = imsText(lang)
  return (
    <div className="rp-sheet-head" data-testid="ims-print-head">
      {sheet.n && <p className="rp-sheet-name" dir="auto">{sheet.n}</p>}
      {sheet.l && <p className="rp-sheet-line" dir="auto">{sheet.l}</p>}
      {dates && <p className="rp-sheet-line">{dates}</p>}
      <p className="rp-sheet-meta"><b>{t.method}:</b> {methodText(loc, lang)}. {t.moon}</p>
    </div>
  )
}

export function SharedNotice({ sheet, city, lang, onOwn }) {
  const t = imsText(lang)
  return (
    <div className="ui-card rp-shared" data-testid="ims-shared">
      <Icon name="share" size={20} />
      <div className="rp-shared__text">
        <p className="rp-shared__h">{t.shared(city)}</p>
        {sheet.n && <p className="rp-shared__name" dir="auto">{sheet.n}</p>}
        {sheet.l && <p dir="auto">{sheet.l}</p>}
        {(sheet.n || sheet.l) && <p className="rp-shared__by">{t.sharedBy}</p>}
      </div>
      <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={onOwn}>{t.own}</button>
    </div>
  )
}

export function SheetForm({ sheet, onChange, loc, city, path, lang, disabled, onPrint, title }) {
  const t = imsText(lang)
  const id = useId()
  // Yazılarkən sondakı boşluq silinməsin — sahələrin xam mətni ayrıca saxlanır, yuxarı təmizi gedir
  const [raw, setRaw] = useState(sheet)
  const edit = (k, max) => (e) => {
    const v = e.target.value.slice(0, max)
    const next = { ...raw, [k]: v }
    setRaw(next)
    onChange({ n: cleanLine(next.n, NAME_MAX), l: cleanLine(next.l, LINE_MAX) })
  }
  const link = `${window.location.origin}${path}#${sheetHash(sheet, loc, city)}`
  return (
    <section className="ui-card rp-sheet" id="imsakiyya-print" aria-labelledby={`${id}-h`} data-testid="ims-form">
      <h3 id={`${id}-h`} className="rp-sheet__title" tabIndex={-1}><Icon name="mosques" size={20} /> {t.title}</h3>
      <p className="rp-sheet__lead">{t.lead}</p>
      <div className="rp-sheet__fields">
        <label className="ui-field" htmlFor={`${id}-n`}>
          <span className="ui-field__label">{t.name}</span>
          <input id={`${id}-n`} className="ui-input" type="text" dir="auto" autoComplete="off" maxLength={NAME_MAX} value={raw.n} onChange={edit('n', NAME_MAX)} />
        </label>
        <label className="ui-field" htmlFor={`${id}-l`}>
          <span className="ui-field__label">{t.line}</span>
          <input id={`${id}-l`} className="ui-input" type="text" dir="auto" autoComplete="off" maxLength={LINE_MAX} value={raw.l} onChange={edit('l', LINE_MAX)} aria-describedby={`${id}-lh`} />
          <span id={`${id}-lh`} className="ui-field__hint">{t.lineHint}</span>
        </label>
      </div>
      <div className="rp-sheet__row">
        <button type="button" className="ui-btn ui-btn--primary" onClick={onPrint} disabled={disabled} data-testid="ims-print">
          <Icon name="print" className="ui-btn__icon" /> {t.print}
        </button>
      </div>
      <CopyLink link={link} label={t.link} copyText={t.copy} copiedText={t.copied} shareText={t.share} title={title} testId="ims-link" />
      <p className="rp-sheet__note"><Icon name="shield" size={14} /> {t.private}</p>
      <p className="rp-sheet__note">{t.method}: {methodText(loc, lang)}. {t.moon}</p>
    </section>
  )
}
