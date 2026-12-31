// ═══════════════════════════════════════════════════════
// Məscid plakatı (/prayer): şəhər seç → A4 / A3 plakat, QR kod həmin şəhərin namaz vaxtlarına aparır
//
// • Brauzerdə çəkilir (utils/mosquePoster) — heç nə göndərilmir və saxlanmır. PNG yükləmə və çap.
// • Məscid nümayəndəsinin stikerindən (components/mosque/MosqueSticker) fərqi: hesab lazım deyil, istənilən şəhər üçündür.
// • Çap: şəkil <body>-nin sonuna qoyulur, @media print yalnız onu göstərir (MosquePoster.css, adlı səhifə mp-a4 / mp-a3).
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLang } from '../../contexts/LangContext'
import { pickUi } from '../../utils/uiText'
import { prayerCity, cityName, PRAYER_CITY_T } from '../../seo/prayerCity'
import { SHEETS, NAME_MAX, posterUrl, posterCities, slugOfLocation, drawPoster } from '../../utils/mosquePoster'
import { cleanLine } from '../../utils/imsakiyya'
import Icon from '../Icon'
import './MosquePoster.css'

const T = {
  // lang-ok[kamerası]: az-da işlənən söz (kamera)
  az: { title: 'Məscid üçün QR plakat', lead: 'Məscidin lövhəsinə asmaq üçün plakat. Telefonun kamerası ilə oxudan adam seçdiyiniz şəhərin namaz vaxtlarını açır.', city: 'Şəhər', inAz: 'Azərbaycan', world: 'Dünya', name: 'Məscidin adı (istəyə bağlı)', size: 'Kağız', scan: 'Namaz vaxtları üçün telefonun kamerası ilə oxudun', png: 'PNG yüklə', print: 'Çap et', link: 'QR kodun açdığı ünvan', preview: (c) => `Plakatın görünüşü: ${c}`, note: 'Plakat bu brauzerdə hazırlanır, yazdığınız ad heç yerə göndərilmir. Asmazdan əvvəl kodu telefonla yoxlayın.', done: 'Plakat yükləndi.', fail: 'Plakatı hazırlamaq alınmadı. Yenidən cəhd edin.' },
  en: { title: 'QR poster for a mosque', lead: 'A poster for the mosque notice board. Anyone who scans it with a phone camera opens the prayer times for the city you choose.', city: 'City', inAz: 'Azerbaijan', world: 'World', name: 'Name of the mosque (optional)', size: 'Paper', scan: 'Scan with your phone camera for prayer times', png: 'Download PNG', print: 'Print', link: 'Address the QR code opens', preview: (c) => `Poster preview: ${c}`, note: 'The poster is made in this browser and the name you type is not sent anywhere. Check the code with a phone before you put it up.', done: 'The poster was downloaded.', fail: 'Couldn’t make the poster. Please try again.' },
  ru: { title: 'QR-плакат для мечети', lead: 'Плакат для доски объявлений в мечети. Кто наведёт на него камеру телефона, откроет время намаза выбранного вами города.', city: 'Город', inAz: 'Азербайджан', world: 'Мир', name: 'Название мечети (необязательно)', size: 'Бумага', scan: 'Наведите камеру телефона, чтобы узнать время намаза', png: 'Скачать PNG', print: 'Печать', link: 'Адрес, который открывает QR-код', preview: (c) => `Вид плаката: ${c}`, note: 'Плакат создаётся в этом браузере, введённое название никуда не отправляется. Перед тем как повесить, проверьте код телефоном.', done: 'Плакат скачан.', fail: 'Не удалось создать плакат. Попробуйте ещё раз.' },
  tr: { title: 'Cami için QR afişi', lead: 'Caminin panosuna asmak için afiş. Telefon kamerasıyla okutan kişi, seçtiğiniz şehrin namaz vakitlerini açar.', city: 'Şehir', inAz: 'Azerbaycan', world: 'Dünya', name: 'Caminin adı (isteğe bağlı)', size: 'Kâğıt', scan: 'Namaz vakitleri için telefon kameranızla okutun', png: 'PNG indir', print: 'Yazdır', link: 'QR kodun açtığı adres', preview: (c) => `Afişin görünümü: ${c}`, note: 'Afiş bu tarayıcıda hazırlanır, yazdığınız ad hiçbir yere gönderilmez. Asmadan önce kodu telefonla deneyin.', done: 'Afiş indirildi.', fail: 'Afiş hazırlanamadı. Tekrar deneyin.' },
  ar: { title: 'ملصق QR للمسجد', lead: 'ملصق للوحة إعلانات المسجد. من يمسحه بكاميرا الهاتف تُفتح له مواقيت الصلاة في المدينة التي تختارها.', city: 'المدينة', inAz: 'أذربيجان', world: 'العالم', name: 'اسم المسجد (اختياري)', size: 'الورق', scan: 'امسح الرمز بكاميرا هاتفك لمعرفة مواقيت الصلاة', png: 'تنزيل PNG', print: 'طباعة', link: 'العنوان الذي يفتحه رمز QR', preview: (c) => `معاينة الملصق: ${c}`, note: 'يُصنع الملصق في هذا المتصفح ولا يُرسل الاسم الذي تكتبه إلى أي مكان. جرّب الرمز بهاتف قبل تعليقه.', done: 'نُزّل الملصق.', fail: 'تعذّر إعداد الملصق. حاول مرة أخرى.' },
}
const PREVIEW_W = 620

export default function MosquePoster({ location }) {
  const { lang, siteLang = lang } = useLang()
  const t = pickUi(T, lang, 'en')
  const uid = useId()
  const [picked, setSlug] = useState('')
  const slug = picked || slugOfLocation(location) || 'baku'     // seçilənə qədər — səhifənin şəhəri
  const [name, setName] = useState('')
  const [size, setSize] = useState('a4')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const canvas = useRef(null)
  const cities = useMemo(() => posterCities(lang), [lang])

  const city = cityName(prayerCity(slug), lang)
  const url = posterUrl(siteLang, slug)
  const o = useMemo(() => ({
    url, title: pickUi(PRAYER_CITY_T, lang, 'en').h1(city), scan: t.scan, name: cleanLine(name, NAME_MAX), rtl: lang === 'ar',
  }), [url, city, lang, name, t.scan])
  const family = () => { try { return getComputedStyle(document.body).fontFamily } catch { return '' } }

  useEffect(() => {
    let on = true
    const draw = () => {
      const c = canvas.current, ctx = c?.getContext('2d')
      if (on && ctx) drawPoster(ctx, c.width, c.height, { ...o, family: family() })
    }
    draw()
    document.fonts?.ready?.then(draw)      // sayt şrifti gec gəlsə, yenidən çək
    return () => { on = false }
  }, [o])

  const blobOf = async () => {
    await document.fonts?.ready
    const [w, h] = SHEETS[size]
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    drawPoster(c.getContext('2d'), w, h, { ...o, family: family() })
    const b = await new Promise((r) => c.toBlob(r, 'image/png'))
    c.width = c.height = 0                  // iOS kətan yaddaşını dərhal buraxsın
    if (!b) throw new Error('blob')
    return b
  }
  const run = async (fn) => {
    setBusy(true); setMsg('')
    try { await fn(await blobOf()) } catch { setMsg(t.fail) } finally { setBusy(false) }
  }
  const download = () => run((b) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(b)
    a.download = `muslims-cc-${slug}-${size}.png`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    setMsg(t.done)
  })
  const print = () => run(async (b) => {
    const src = URL.createObjectURL(b)
    const box = document.createElement('div')
    box.className = `mpo-print mpo-print--${size}`
    const img = document.createElement('img')
    img.alt = ''; img.src = src
    box.appendChild(img); document.body.appendChild(box)
    const root = document.documentElement
    const end = () => { window.removeEventListener('afterprint', end); clearTimeout(timer); root.classList.remove('mpo-printing'); box.remove(); URL.revokeObjectURL(src) }
    const timer = setTimeout(end, 120000)   // afterprint göndərməyən brauzerlər
    try {
      await img.decode()
      root.classList.add('mpo-printing')
      window.addEventListener('afterprint', end)
      window.print()
    } catch (e) { end(); throw e }
  })

  return (
    <section className="ui-card mpo" id="mosque-poster" aria-labelledby={`${uid}-h`} data-testid="mosque-poster">
      <div className="mpo__form">
        <h3 className="mpo__title" id={`${uid}-h`}>{t.title}</h3>
        <p className="mpo__lead">{t.lead}</p>
        <label className="ui-field" htmlFor={`${uid}-c`}>
          <span className="ui-field__label">{t.city}</span>
          <select id={`${uid}-c`} className="ui-select" value={slug} onChange={(e) => setSlug(e.target.value)} data-testid="mpo-city">
            <optgroup label={t.inAz}>{cities.az.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup>
            <optgroup label={t.world}>{cities.world.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup>
          </select>
        </label>
        <label className="ui-field" htmlFor={`${uid}-n`}>
          <span className="ui-field__label">{t.name}</span>
          <input id={`${uid}-n`} className="ui-input" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} dir="auto" data-testid="mpo-name" />
        </label>
        <fieldset className="mpo__sizes">
          <legend className="ui-field__label">{t.size}</legend>
          {['a4', 'a3'].map((k) => (
            <label key={k}><input type="radio" name={`${uid}-s`} value={k} checked={size === k} onChange={() => setSize(k)} data-testid={`mpo-${k}`} /> <span>{k.toUpperCase()}</span></label>
          ))}
        </fieldset>
        <div className="mpo__btns">
          <button type="button" className="ui-btn ui-btn--primary" onClick={download} disabled={busy} data-testid="mpo-png"><Icon name="download" className="ui-btn__icon" /> {t.png}</button>
          <button type="button" className="ui-btn ui-btn--secondary" onClick={print} disabled={busy} data-testid="mpo-print"><Icon name="print" className="ui-btn__icon" /> {t.print}</button>
        </div>
        <p className="mpo__msg" role="status">{msg}</p>
        <p className="mpo__note">{t.link}: <a className="ui-link" href={url} target="_blank" rel="noopener noreferrer" dir="ltr" data-testid="mpo-url">{url.replace('https://', '')}</a></p>
        <p className="mpo__note">{t.note}</p>
      </div>
      <canvas ref={canvas} className="mpo__preview" width={PREVIEW_W} height={Math.round(PREVIEW_W * Math.SQRT2)} role="img" aria-label={t.preview(o.title)} data-testid="mpo-canvas" />
    </section>
  )
}
