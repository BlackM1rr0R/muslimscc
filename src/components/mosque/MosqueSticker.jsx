// ═══════════════════════════════════════════════════════
// Məscid stikeri — nümayəndə paneli (/account → MosqueRepSection). Camaat telefonu NFC stikerə toxundurur
// və ya QR kodu oxudur → məscidin ekranı açılır (/mosque-tv?m=<id>&city=…&src=nfc|qr): namaz vaxtları,
// iqamə, elanlar, qarşılama zolağı (MosqueWelcome).
// • Web NFC (Android Chrome, HTTPS, düymə basılanda): bir URL qeydi. makeReadOnly YOXDUR — geri qaytarılmır.
// • Dəstək yoxdursa (iPhone, kompüter): çap üçün dəyirmi / kvadrat QR stiker + NFC tətbiqi ilə yazmaq qaydası.
// Saf hissələr: utils/mosqueSticker.js (ünvan, dəstək, vəziyyət maşını).
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useReducer, useRef, useState } from 'react'
import Icon, { BrandMark } from '../Icon'
import QrImage from '../account/QrImage'
import CopyLink from '../readroom/CopyLink'
import { pickUi } from '../../utils/uiText'
import { brandName } from '../../config/brand'
import { PRAYER_CITIES, COUNTRY_NAMES, getPrayerLocation } from '../../utils/prayerLocation'
import { stickerUrl, nfcSupport, nfcErrorKind, nfcReducer, NFC_INITIAL, writeSticker } from '../../utils/mosqueSticker'
import '../../styles/MosqueSticker.css'

const T = {
  az: {
    // lang-ok[stiker,stikerə]: az-da işlənən söz (stiker)
    title: 'Məscid üçün stiker', lead: 'Camaat telefonunu NFC stikerə toxundurur və ya QR kodu oxudur — məscidinizin səhifəsi açılır: namaz vaxtları, iqamə və elanlar.',
    // lang-ok[stikerə]: az-da işlənən söz (stiker)
    city: 'Namaz vaxtları hansı şəhər üçün', nfc: 'NFC stikerə yaz', write: 'NFC stikerə yaz',
    // lang-ok[Stikeri]: az-da işlənən söz (stiker)
    waiting: 'Stikeri telefonun arxasına, yuxarı hissəsinə yaxınlaşdırın və yazılana qədər tərpətməyin.', cancel: 'Ləğv et',
    // lang-ok[stikerə,stiker]: az-da işlənən söz (stiker)
    written: 'Yazıldı. Yoxlamaq üçün istənilən telefonu stikerə toxundurun.', again: 'Daha bir stiker yaz', retry: 'Yenidən cəhd et',
    err: {
      denied: 'NFC icazəsi verilmədi. Brauzerin ayarlarında bu sayt üçün NFC-yə icazə verin və yenidən cəhd edin.',
      off: 'NFC söndürülüb. Telefonun ayarlarında NFC-ni açıb yenidən cəhd edin.',
      // lang-ok[stikerə]: az-da işlənən söz (stiker)
      incompatible: 'Bu stikerə yazmaq olmur. NDEF dəstəkli stiker götürün (NTAG213, 215 və ya 216).',
      // lang-ok[Stiker]: az-da işlənən söz (stiker)
      io: 'Stiker yazılmamış telefondan uzaqlaşdı. Tərpətmədən tutub yenidən cəhd edin.',
      // lang-ok[Stikerə]: az-da işlənən söz (stiker)
      other: 'Stikerə yazmaq alınmadı. Yenidən cəhd edin.',
    },
    // lang-ok[stikerə]: az-da işlənən söz (stiker)
    unsupported: 'Bu brauzer NFC stikerə yaza bilmir — bu, Android-də Chrome ilə işləyir. Aşağıdakı QR stikeri çap edin və ya keçidi NFC tətbiqi ilə yazın.',
    // lang-ok[stikeri]: az-da işlənən söz (stiker)
    tip: 'NTAG213 stikeri kifayətdir. Stiker kilidlənmir — sonra yeni keçid yaza bilərsiniz.',
    // lang-ok[stiker]: az-da işlənən söz (stiker)
    qr: 'Çap üçün QR stiker', shape: 'Forma', round: 'Dəyirmi', square: 'Kvadrat',
    // lang-ok[Stikeri]: az-da işlənən söz (stiker)
    tagline: 'Namaz vaxtları üçün toxunun və ya oxudun', mosque: 'Məscid', print: 'Stikeri çap et', qrAlt: 'Məscidin səhifəsinin QR kodu',
    // lang-ok[stikeri,Stikeri]: az-da işlənən söz (stiker)
    app: 'NFC tətbiqi ilə yazmaq', steps: ['Telefona pulsuz NFC yazma tətbiqi quraşdırın (məsələn, NFC Tools).', '«Yaz» → «Qeyd əlavə et» → «URL / keçid» seçin.', 'Aşağıdakı keçidi yapışdırın və stikeri telefona yaxınlaşdırın.', 'Stikeri kilidləməyin — yenidən yazıla bilsin.'],
    // lang-ok[stiker]: az-da işlənən söz (stiker)
    link: 'NFC stiker üçün keçid', copy: 'Kopyala', copied: 'Kopyalandı', share: 'Paylaş',
    // lang-ok[Stikerə]: az-da işlənən söz (stiker)
    privacy: 'Stikerə toxunanlar sayılmır və kimin açdığı heç kimə görünmür.',
  },
  en: {
    title: 'Sticker for the mosque', lead: 'Worshippers tap their phone on an NFC sticker or scan the QR code, and your mosque’s page opens: prayer times, iqamah and announcements.',
    city: 'City for prayer times', nfc: 'Write to an NFC sticker', write: 'Write to NFC sticker',
    waiting: 'Hold the sticker against the back of your phone, near the top, and keep it still until it is written.', cancel: 'Cancel',
    written: 'Written. Tap any phone on the sticker to check it.', again: 'Write another sticker', retry: 'Try again',
    err: {
      denied: 'NFC permission was not given. Allow NFC for this site in the browser settings and try again.',
      off: 'NFC is turned off. Turn on NFC in the phone settings and try again.',
      incompatible: 'This sticker can’t be written. Use an NDEF sticker (NTAG213, 215 or 216).',
      io: 'The sticker moved away before it was written. Hold it still and try again.',
      other: 'Couldn’t write the sticker. Try again.',
    },
    unsupported: 'This browser can’t write NFC stickers — that works with Chrome on Android. Print the QR sticker below, or write the link with an NFC app.',
    tip: 'An NTAG213 sticker is enough. The sticker is not locked — you can write a new link later.',
    qr: 'Printable QR sticker', shape: 'Shape', round: 'Round', square: 'Square',
    tagline: 'Tap or scan for prayer times', mosque: 'Mosque', print: 'Print the sticker', qrAlt: 'QR code of the mosque’s page',
    app: 'Writing with an NFC app', steps: ['Install a free NFC writing app on the phone (for example NFC Tools).', 'Choose Write → Add a record → URL / link.', 'Paste the link below and hold the sticker to the phone.', 'Don’t lock the sticker, so it can be rewritten.'],
    link: 'Link for the NFC sticker', copy: 'Copy', copied: 'Copied', share: 'Share',
    privacy: 'Taps are not counted, and no one can see who opened the page.',
  },
  ru: {
    // lang-ok[NFC]: texniki terminlər və məhsul adları
    title: 'Наклейка для мечети', lead: 'Прихожане прикладывают телефон к NFC-наклейке или сканируют QR-код — открывается страница вашей мечети: время намаза, икама и объявления.',
    // lang-ok[NFC]: texniki terminlər və məhsul adları
    city: 'Город для времени намаза', nfc: 'Записать на NFC-наклейку', write: 'Записать на NFC-наклейку',
    waiting: 'Приложите наклейку к задней стороне телефона, ближе к верху, и не двигайте, пока запись не завершится.', cancel: 'Отмена',
    written: 'Записано. Приложите любой телефон к наклейке, чтобы проверить.', again: 'Записать ещё одну', retry: 'Попробовать снова',
    err: {
      // lang-ok[NFC]: texniki terminlər və məhsul adları
      denied: 'Нет разрешения на NFC. Разрешите NFC для этого сайта в настройках браузера и попробуйте снова.',
      // lang-ok[NFC]: texniki terminlər və məhsul adları
      off: 'NFC выключен. Включите NFC в настройках телефона и попробуйте снова.',
      // lang-ok[NDEF,NTAG]: texniki terminlər və məhsul adları
      incompatible: 'На эту наклейку нельзя записать. Возьмите наклейку с NDEF (NTAG213, 215 или 216).',
      io: 'Наклейку убрали раньше, чем запись завершилась. Держите неподвижно и попробуйте снова.',
      other: 'Не удалось записать наклейку. Попробуйте снова.',
    },
    // lang-ok[NFC,Chrome]: texniki terminlər və məhsul adları
    unsupported: 'Этот браузер не умеет записывать NFC-наклейки — это работает в Chrome на Android. Распечатайте QR-наклейку ниже или запишите ссылку через NFC-приложение.',
    // lang-ok[NTAG]: texniki terminlər və məhsul adları
    tip: 'Хватит наклейки NTAG213. Наклейка не блокируется — позже можно записать новую ссылку.',
    qr: 'QR-наклейка для печати', shape: 'Форма', round: 'Круглая', square: 'Квадратная',
    tagline: 'Приложите телефон или сканируйте — время намаза', mosque: 'Мечеть', print: 'Распечатать наклейку', qrAlt: 'QR-код страницы мечети',
    // lang-ok[NFC,Tools]: texniki terminlər və məhsul adları
    app: 'Запись через NFC-приложение', steps: ['Установите бесплатное приложение для записи NFC (например, NFC Tools).', 'Выберите «Запись» → «Добавить запись» → «URL / ссылка».', 'Вставьте ссылку ниже и приложите наклейку к телефону.', 'Не блокируйте наклейку, чтобы её можно было перезаписать.'],
    // lang-ok[NFC]: texniki terminlər və məhsul adları
    link: 'Ссылка для NFC-наклейки', copy: 'Копировать', copied: 'Скопировано', share: 'Поделиться',
    privacy: 'Касания не считаются, и никто не видит, кто открыл страницу.',
  },
  tr: {
    title: 'Cami için etiket', lead: 'Cemaat telefonunu NFC etiketine dokundurur veya QR kodu okutur, caminizin sayfası açılır: namaz vakitleri, kamet ve duyurular.',
    city: 'Namaz vakitleri için şehir', nfc: 'NFC etiketine yaz', write: 'NFC etiketine yaz',
    waiting: 'Etiketi telefonun arkasına, üst kısma yakın tutun ve yazılana kadar oynatmayın.', cancel: 'İptal',
    written: 'Yazıldı. Denemek için herhangi bir telefonu etikete dokundurun.', again: 'Bir etiket daha yaz', retry: 'Tekrar dene',
    err: {
      denied: 'NFC izni verilmedi. Tarayıcı ayarlarında bu site için NFC’ye izin verip tekrar deneyin.',
      off: 'NFC kapalı. Telefon ayarlarından NFC’yi açıp tekrar deneyin.',
      incompatible: 'Bu etikete yazılamıyor. NDEF destekli bir etiket kullanın (NTAG213, 215 veya 216).',
      io: 'Etiket yazılmadan telefondan uzaklaştı. Oynatmadan tutup tekrar deneyin.',
      other: 'Etikete yazılamadı. Tekrar deneyin.',
    },
    unsupported: 'Bu tarayıcı NFC etiketine yazamıyor — bu, Android’de Chrome ile çalışır. Aşağıdaki QR etiketini yazdırın veya bağlantıyı bir NFC uygulamasıyla yazın.',
    tip: 'NTAG213 etiketi yeterlidir. Etiket kilitlenmez — sonra yeni bağlantı yazabilirsiniz.',
    qr: 'Yazdırılabilir QR etiketi', shape: 'Şekil', round: 'Yuvarlak', square: 'Kare',
    tagline: 'Namaz vakitleri için dokunun veya okutun', mosque: 'Cami', print: 'Etiketi yazdır', qrAlt: 'Cami sayfasının QR kodu',
    app: 'NFC uygulamasıyla yazmak', steps: ['Telefona ücretsiz bir NFC yazma uygulaması kurun (örneğin NFC Tools).', '“Yaz” → “Kayıt ekle” → “URL / bağlantı” seçin.', 'Aşağıdaki bağlantıyı yapıştırın ve etiketi telefona yaklaştırın.', 'Etiketi kilitlemeyin, yeniden yazılabilsin.'],
    link: 'NFC etiketi için bağlantı', copy: 'Kopyala', copied: 'Kopyalandı', share: 'Paylaş',
    privacy: 'Dokunuşlar sayılmaz ve sayfayı kimin açtığını kimse göremez.',
  },
  ar: {
    // lang-ok[NFC]: texniki terminlər və məhsul adları
    title: 'ملصق للمسجد', lead: 'يقرّب المصلّون هواتفهم من ملصق NFC أو يمسحون رمز QR فتُفتح صفحة مسجدكم: مواقيت الصلاة والإقامة والإعلانات.',
    // lang-ok[NFC]: texniki terminlər və məhsul adları
    city: 'المدينة لمواقيت الصلاة', nfc: 'اكتب على ملصق NFC', write: 'اكتب على ملصق NFC',
    waiting: 'قرّب الملصق من ظهر الهاتف قرب أعلاه، وأبقِه ثابتًا حتى تتم الكتابة.', cancel: 'إلغاء',
    written: 'تمت الكتابة. قرّب أي هاتف من الملصق للتحقق.', again: 'اكتب ملصقًا آخر', retry: 'حاول مرة أخرى',
    err: {
      // lang-ok[NFC]: texniki terminlər və məhsul adları
      denied: 'لم يُمنح إذن NFC. اسمح بـ NFC لهذا الموقع من إعدادات المتصفح وحاول مرة أخرى.',
      // lang-ok[NFC]: texniki terminlər və məhsul adları
      off: 'خاصية NFC مغلقة. شغّلها من إعدادات الهاتف وحاول مرة أخرى.',
      // lang-ok[NDEF,NTAG]: texniki terminlər və məhsul adları
      incompatible: 'لا يمكن الكتابة على هذا الملصق. استخدم ملصقًا يدعم NDEF (NTAG213 أو 215 أو 216).',
      io: 'ابتعد الملصق قبل اكتمال الكتابة. أبقِه ثابتًا وحاول مرة أخرى.',
      other: 'تعذّرت الكتابة على الملصق. حاول مرة أخرى.',
    },
    // lang-ok[NFC,Chrome]: texniki terminlər və məhsul adları
    unsupported: 'لا يستطيع هذا المتصفح الكتابة على ملصقات NFC — يعمل ذلك في Chrome على Android. اطبع ملصق QR أدناه، أو اكتب الرابط بتطبيق NFC.',
    // lang-ok[NTAG]: texniki terminlər və məhsul adları
    tip: 'يكفي ملصق NTAG213. لا يُقفل الملصق — يمكنك كتابة رابط جديد لاحقًا.',
    qr: 'ملصق QR للطباعة', shape: 'الشكل', round: 'دائري', square: 'مربّع',
    tagline: 'قرّب هاتفك أو امسح الرمز لمواقيت الصلاة', mosque: 'المسجد', print: 'اطبع الملصق', qrAlt: 'رمز QR لصفحة المسجد',
    // lang-ok[NFC,Tools]: texniki terminlər və məhsul adları
    app: 'الكتابة بتطبيق NFC', steps: ['ثبّت تطبيقًا مجانيًا لكتابة NFC على الهاتف (مثل NFC Tools).', 'اختر «كتابة» ← «إضافة سجل» ← «رابط URL».', 'الصق الرابط أدناه وقرّب الملصق من الهاتف.', 'لا تقفل الملصق، ليمكن إعادة الكتابة عليه.'],
    // lang-ok[NFC]: texniki terminlər və məhsul adları
    link: 'رابط ملصق NFC', copy: 'نسخ', copied: 'تم النسخ', share: 'مشاركة',
    privacy: 'لا تُحصى اللمسات، ولا يستطيع أحد معرفة من فتح الصفحة.',
  },
}

const CITY_IDS = new Set(PRAYER_CITIES.map((c) => c.id))

export default function MosqueSticker({ mosqueId, name, lang, siteLang = lang }) {
  const t = pickUi(T, lang, 'en')
  const uid = useId()
  const [city, setCity] = useState('Baku')
  const [shape, setShape] = useState('round')
  const [nfc, dispatch] = useReducer(nfcReducer, NFC_INITIAL)
  const [origin, setOrigin] = useState('https://muslims.cc')
  const ctrl = useRef(null)
  const actionsRef = useRef(null)

  // Mount-dan sonra: cihazın şəhəri (localStorage), Web NFC dəstəyi və saytın ünvanı
  useEffect(() => {
    try { const l = getPrayerLocation(); if (l && CITY_IDS.has(l.id)) setCity(l.id) } catch { /* */ }
    dispatch({ type: 'detect', support: nfcSupport(window) })
    setOrigin(window.location.origin)
    return () => { ctrl.current?.abort() }
  }, [])

  // Vəziyyət dəyişəndə basılan düymə DOM-dan çıxır — fokus yeni düyməyə keçsin (<body>-yə düşməsin)
  useEffect(() => {
    const a = document.activeElement
    if (a && a !== document.body) return
    actionsRef.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [nfc.s])

  const groups = useMemo(() => {
    const m = new Map()
    for (const c of PRAYER_CITIES) { if (!m.has(c.country)) m.set(c.country, []); m.get(c.country).push(c) }
    return [...m.entries()]
  }, [])

  const nfcUrl = stickerUrl({ origin, lang: siteLang, mosqueId, city, src: 'nfc' })
  const qrUrl = stickerUrl({ origin, lang: siteLang, mosqueId, city, src: 'qr' })
  const title = (name || '').trim() || t.mosque

  const start = async () => {
    if (nfc.s === 'waiting') return
    dispatch({ type: 'start' })
    const ac = new AbortController()
    ctrl.current = ac
    try {
      await writeSticker(nfcUrl, { signal: ac.signal })
      if (!ac.signal.aborted) dispatch({ type: 'done' })
    } catch (e) {
      dispatch({ type: 'fail', kind: ac.signal.aborted ? 'aborted' : nfcErrorKind(e) })
    } finally {
      if (ctrl.current === ac) ctrl.current = null
    }
  }
  const cancel = () => { ctrl.current?.abort(); dispatch({ type: 'cancel' }) }

  const print = () => {
    const root = document.documentElement
    root.classList.add('msk-printing')
    const off = () => { root.classList.remove('msk-printing'); window.removeEventListener('afterprint', off) }
    window.addEventListener('afterprint', off)
    try { window.print() } finally { setTimeout(off, 1500) }
  }

  const brand = brandName(lang)
  const status = nfc.s === 'waiting' ? t.waiting : nfc.s === 'written' ? t.written : nfc.s === 'error' ? (t.err[nfc.err] || t.err.other) : ''

  return (
    <section className="msk" aria-labelledby={`${uid}-h`} data-testid="mosque-sticker">
      <h3 id={`${uid}-h`} className="rt-card__title"><Icon name="nfc" size={18} /> {t.title}</h3>
      <p className="rt-note">{t.lead}</p>

      <label className="ui-field">
        <span className="ui-field__label">{t.city}</span>
        <select className="ui-select" value={city} onChange={(e) => setCity(e.target.value)} data-testid="msk-city">
          {groups.map(([cc, list]) => (
            <optgroup key={cc} label={COUNTRY_NAMES[cc]?.[lang] || COUNTRY_NAMES[cc]?.en || cc}>
              {list.map((c) => <option key={c.id} value={c.id}>{pickUi(c.label, lang, 'en')}</option>)}
            </optgroup>
          ))}
        </select>
      </label>

      {/* ── NFC ── */}
      <div className={`msk-nfc msk-nfc--${nfc.s}`} data-state={nfc.s} data-testid="msk-nfc">
        <h4 className="msk-sub">{t.nfc}</h4>
        {nfc.s === 'unsupported' && (
          <p className="msk-note" data-testid="msk-unsupported"><Icon name="phone" size={18} /> <span>{t.unsupported}</span></p>
        )}
        {nfc.s !== 'unsupported' && nfc.s !== 'checking' && (
          <>
            {nfc.s === 'waiting' && (
              <div className="msk-wave" aria-hidden="true"><span /><span /><span /><Icon name="phone" size={34} /></div>
            )}
            <p className={`msk-status${nfc.s === 'error' ? ' msk-status--bad' : nfc.s === 'written' ? ' msk-status--ok' : ''}`}
              role="status" aria-live="polite" data-testid="msk-status">
              {nfc.s === 'written' && <Icon name="check" size={18} />}
              {nfc.s === 'error' && <Icon name="alert" size={18} />}
              <span>{status}</span>
            </p>
            <div className="rt-row" ref={actionsRef}>
              {nfc.s === 'idle' && <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={start} data-testid="msk-write"><Icon name="nfc" className="ui-btn__icon" /> {t.write}</button>}
              {nfc.s === 'waiting' && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={cancel} data-testid="msk-cancel"><Icon name="close" className="ui-btn__icon" /> {t.cancel}</button>}
              {nfc.s === 'written' && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => { dispatch({ type: 'reset' }); }} data-testid="msk-again"><Icon name="nfc" className="ui-btn__icon" /> {t.again}</button>}
              {nfc.s === 'error' && <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => { dispatch({ type: 'reset' }); start() }} data-testid="msk-retry"><Icon name="refresh" className="ui-btn__icon" /> {t.retry}</button>}
            </div>
            <p className="rt-note">{t.tip}</p>
          </>
        )}
      </div>

      {/* ── Çap üçün QR stiker ── */}
      <div className="msk-qr">
        <h4 className="msk-sub">{t.qr}</h4>
        <div className="ui-chips msk-shape" role="group" aria-label={t.shape}>
          {['round', 'square'].map((s) => (
            <button key={s} type="button" className="ui-chip" aria-pressed={shape === s} onClick={() => setShape(s)} data-testid={`msk-shape-${s}`}>{t[s]}</button>
          ))}
        </div>
        <div className="msk-label-wrap">
          <div className={`msk-label msk-label--${shape}`} data-testid="msk-label" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <p className="msk-label__name"><bdi>{title}</bdi></p>
            {qrUrl && <QrImage text={qrUrl} alt={t.qrAlt} className="msk-label__qr" testId="msk-qr" />}
            <p className="msk-label__tag"><Icon name="nfc" size={16} /> {t.tagline}</p>
            <p className="msk-label__brand" dir="ltr"><BrandMark size={16} /> {brand}</p>
          </div>
        </div>
        <div className="rt-row">
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={print} data-testid="msk-print"><Icon name="print" className="ui-btn__icon" /> {t.print}</button>
        </div>
      </div>

      {/* ── NFC tətbiqi ilə ── */}
      <details className="msk-app">
        <summary>{t.app}</summary>
        <ol className="msk-steps">{t.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        <CopyLink link={nfcUrl} label={t.link} copyText={t.copy} copiedText={t.copied} shareText={t.share} title={t.link} testId="msk-link" />
      </details>

      <p className="rt-note msk-privacy"><Icon name="shield" size={14} /> {t.privacy}</p>
    </section>
  )
}
