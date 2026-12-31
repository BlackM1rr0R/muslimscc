// ═══════════════════════════════════════════════════════
// LovedPlaces — «Yaxınlarım harada» (/prayer): uzaqdakı yaxınların şəhərində saat neçədir, hansı namazdır
//
//   <LovedPlaces lang={lang} />
//
// • Sərbəst ad («Anam») + şəhər (CityPicker, onPick — saytın namaz şəhərini DƏYİŞMİR). Ən çox 8.
// • Yalnız bu cihazda (utils/lovedPlaces); vaxtlar yerli hesablanır — şəbəkə sorğusu yoxdur.
// • Şəhərin tarixi istifadəçinin tarixindən fərqlidirsə, saatın altında o yerin tarixi yazılır.
// • Yaddaş və saat yalnız mount-dan sonra oxunur (DeferRender içindədir).
// tests/unit/loved-places.test.js, tests/e2e/loved-places.spec.js
// ═══════════════════════════════════════════════════════
import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../Icon'
import CityPicker from '../CityPicker'
import { pickUi } from '../../utils/uiText'
import { dateFormatter } from '../../utils/localeFormat'
import { usePrayerLocation } from '../../utils/prayerLocation'
import { PRAYER_NAMES } from '../../hooks/usePrayerTimes'
import { LOVED_KEY, LOVED_MAX, LOVED_NAME_MAX, readLoved, writeLoved, addLoved, lovedLocation, lovedStatus } from '../../utils/lovedPlaces'
import '../../styles/LovedPlaces.css'

const T = {
  az: {
    title: 'Yaxınlarım harada', lead: 'Uzaqdakı yaxınlarınızın şəhərində saat neçədir və hansı namazın vaxtıdır. Siyahı yalnız bu cihazda qalır.',
    name: 'Ad', namePh: 'Məsələn, Anam', city: 'Şəhər', add: 'Yaxın adam əlavə et', save: 'Əlavə et', cancel: 'Ləğv et',
    now: (p) => `İndi: ${p}`, inH: (h, m) => `${h} saat ${m} dəq sonra`, inM: (m) => `${m} dəq sonra`,
    remove: (n) => `Sil: ${n}`, added: (n) => `Əlavə olundu: ${n}`, removed: (n) => `Silindi: ${n}`,
    full: 'Siyahı doludur: ən çox 8 yer.', noTimes: 'Bu gün üçün namaz vaxtları hesablanmır.', noSave: 'Brauzer yaddaşı bağlıdır, siyahı səhifə bağlananda silinəcək.',
  },
  en: {
    title: 'Where my loved ones are', lead: 'What time it is where your loved ones live, and which prayer it is there. The list stays on this device only.',
    name: 'Name', namePh: 'For example, Mum', city: 'City', add: 'Add a loved one', save: 'Add', cancel: 'Cancel',
    now: (p) => `Now: ${p}`, inH: (h, m) => `in ${h} h ${m} min`, inM: (m) => `in ${m} min`,
    remove: (n) => `Remove: ${n}`, added: (n) => `Added: ${n}`, removed: (n) => `Removed: ${n}`,
    full: 'The list is full: 8 places at most.', noTimes: 'Prayer times cannot be calculated here today.', noSave: 'Browser storage is blocked, so the list will be lost when you close the page.',
  },
  ru: {
    title: 'Где мои близкие', lead: 'Который час в городе ваших близких и время какого намаза там сейчас. Список хранится только на этом устройстве.',
    name: 'Имя', namePh: 'Например, мама', city: 'Город', add: 'Добавить близкого', save: 'Добавить', cancel: 'Отмена',
    now: (p) => `Сейчас: ${p}`, inH: (h, m) => `через ${h} ч ${m} мин`, inM: (m) => `через ${m} мин`,
    remove: (n) => `Удалить: ${n}`, added: (n) => `Добавлено: ${n}`, removed: (n) => `Удалено: ${n}`,
    full: 'Список заполнен: не более 8 мест.', noTimes: 'На сегодня время намаза здесь не рассчитывается.', noSave: 'Память браузера закрыта: список исчезнет, когда вы закроете страницу.',
  },
  ar: {
    title: 'أين أحبّتي', lead: 'كم الساعة الآن في مدينة أحبّتك، ووقت أي صلاة عندهم. تبقى القائمة على هذا الجهاز فقط.',
    name: 'الاسم', namePh: 'مثلًا: أمي', city: 'المدينة', add: 'أضف أحد أحبّتك', save: 'إضافة', cancel: 'إلغاء',
    now: (p) => `الآن: ${p}`, inH: (h, m) => `بعد ${h} س ${m} د`, inM: (m) => `بعد ${m} د`,
    remove: (n) => `حذف: ${n}`, added: (n) => `أُضيف: ${n}`, removed: (n) => `حُذف: ${n}`,
    full: 'القائمة ممتلئة: 8 أماكن كحدّ أقصى.', noTimes: 'لا يمكن حساب مواقيت الصلاة هنا اليوم.', noSave: 'تخزين المتصفح مغلق، لذا ستُمحى القائمة عند إغلاق الصفحة.',
  },
  tr: {
    title: 'Sevdiklerim nerede', lead: 'Sevdiklerinizin şehrinde saat kaç ve hangi namazın vakti. Liste yalnızca bu cihazda kalır.',
    name: 'Ad', namePh: 'Örneğin, Annem', city: 'Şehir', add: 'Bir yakınınızı ekleyin', save: 'Ekle', cancel: 'İptal',
    now: (p) => `Şimdi: ${p}`, inH: (h, m) => `${h} sa ${m} dk sonra`, inM: (m) => `${m} dk sonra`,
    remove: (n) => `Sil: ${n}`, added: (n) => `Eklendi: ${n}`, removed: (n) => `Silindi: ${n}`,
    full: 'Liste dolu: en fazla 8 yer.', noTimes: 'Bugün için namaz vakitleri burada hesaplanamıyor.', noSave: 'Tarayıcı depolaması kapalı; sayfayı kapatınca liste silinir.',
  },
}
const DATE_LANG = { en: 'en-GB', ru: 'ru-RU', tr: 'tr-TR', ar: 'ar-u-ca-gregory-nu-latn' }
const TICK_MS = 15000

function Row({ e, now, myDay, t, lang, onRemove }) {
  const loc = lovedLocation(e)
  const city = pickUi(loc.city, lang, 'en')
  const s = lovedStatus(loc, now)
  const nm = (k) => pickUi(PRAYER_NAMES[k], lang, 'en')
  const left = s.next && (s.next.leftMin >= 60 ? t.inH(Math.floor(s.next.leftMin / 60), s.next.leftMin % 60) : t.inM(s.next.leftMin))
  return (
    <li className="lvp__item" data-testid="loved-item">
      <span className="lvp__who">
        <span className="lvp__name"><bdi>{e.name || city}</bdi></span>
        {e.name && <span className="lvp__city">{city}</span>}
      </span>
      <span className="lvp__clock">
        <span className="lvp__time ui-num" dir="ltr">{s.hhmm}</span>
        {s.dateUtc !== myDay && (
          <span className="lvp__date" data-testid="loved-date">
            {dateFormatter(DATE_LANG[lang] || lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(s.dateUtc))}
          </span>
        )}
      </span>
      <button type="button" className="ui-icon-btn lvp__del" aria-label={t.remove(e.name || city)} onClick={() => onRemove(e, e.name || city)}>
        <Icon name="trash" size={16} />
      </button>
      <p className="lvp__pray">
        {s.current && <span>{t.now(nm(s.current))}</span>}
        {s.next ? <span><b>{nm(s.next.key)} <span className="ui-num" dir="ltr">{s.next.hhmm}</span></b> · {left}</span> : <span>{t.noTimes}</span>}
      </p>
    </li>
  )
}

export default function LovedPlaces({ lang }) {
  const t = pickUi(T, lang, 'en')
  usePrayerLocation()   // məzhəb (əsr əmsalı) dəyişəndə yenidən hesablansın
  const uid = useId().replace(/:/g, '')
  const [list, setList] = useState(null)
  const [now, setNow] = useState(0)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [loc, setLoc] = useState(null)
  const [msg, setMsg] = useState('')
  const addRef = useRef(null)
  const nameRef = useRef(null)
  const titleRef = useRef(null)
  const focusNext = useRef('')

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const onVisible = () => { if (document.visibilityState === 'visible') tick() }
    const onStorage = (e) => { if (e.key === LOVED_KEY || e.key === null) setList(readLoved()) }
    setList(readLoved())
    tick()
    const id = setInterval(tick, TICK_MS)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('storage', onStorage)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('storage', onStorage) }
  }, [])

  // Forma açılanda — ada; bağlananda / siləndə — düyməyə (siyahı doludursa düymə yoxdur → başlığa)
  useEffect(() => {
    const to = focusNext.current
    focusNext.current = ''
    if (to === 'name') nameRef.current?.focus()
    else if (to === 'add') (addRef.current || titleRef.current)?.focus()
  }, [open, list])

  const save = (next, text) => {
    setList(next)
    setMsg(writeLoved(next) ? text : t.noSave)
  }
  const openForm = () => { focusNext.current = 'name'; setName(''); setLoc(null); setMsg(''); setOpen(true) }
  const closeForm = () => { focusNext.current = 'add'; setOpen(false) }
  const submit = (e) => {
    e.preventDefault()
    if (!loc) return
    save(addLoved(list, { name, loc }), t.added(name.trim() || pickUi(loc.city, lang, 'en')))
    closeForm()
  }
  const remove = (e, label) => {
    focusNext.current = 'add'
    save(list.filter((x) => x.id !== e.id), t.removed(label))
  }

  const d = new Date(now)
  const myDay = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const full = (list?.length || 0) >= LOVED_MAX

  return (
    <div className="ui-card lvp" role="group" aria-labelledby={`${uid}-h`} data-testid="loved-places">
      <div className="lvp__head">
        <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name="globe" /></span>
        <div>
          <h2 className="lvp__title" id={`${uid}-h`} ref={titleRef} tabIndex={-1}>{t.title}</h2>
          <p className="lvp__lead">{t.lead}</p>
        </div>
      </div>
      {list?.length > 0 && now > 0 && (
        <ul className="lvp__list" role="list">
          {list.map((e) => <Row key={e.id} e={e} now={now} myDay={myDay} t={t} lang={lang} onRemove={remove} />)}
        </ul>
      )}
      {open ? (
        <form className="lvp__form" onSubmit={submit} data-testid="loved-form">
          <div className="ui-field">
            <label className="ui-field__label" htmlFor={`${uid}-n`}>{t.name}</label>
            <input id={`${uid}-n`} ref={nameRef} className="ui-input" dir="auto" autoComplete="off" maxLength={LOVED_NAME_MAX}
              placeholder={t.namePh} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="ui-field">
            <span className="ui-field__label">{t.city}</span>
            <CityPicker onPick={setLoc} label={loc ? pickUi(loc.city, lang, 'en') : ''} />
          </div>
          <div className="lvp__acts">
            <button type="submit" className="ui-btn ui-btn--primary ui-btn--sm" disabled={!loc}>{t.save}</button>
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={closeForm}>{t.cancel}</button>
          </div>
        </form>
      ) : list && !full && (
        <button type="button" ref={addRef} className="ui-btn ui-btn--secondary ui-btn--sm lvp__add" onClick={openForm} data-testid="loved-add">
          <Icon name="plus" size={16} /> {t.add}
        </button>
      )}
      {full && !open && <p className="lvp__msg">{t.full}</p>}
      <p className="lvp__msg" role="status" aria-live="polite">{msg}</p>
    </div>
  )
}
