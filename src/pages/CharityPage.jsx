import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import { haptic } from '../hooks/useHaptic'
import '../styles/CharityPage.css'
import '../styles/ToolsMotion.css'
import Sparkle from '../components/prayer/Sparkle'
import Breadcrumb from '../components/Breadcrumb'
import Icon from '../components/Icon'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import { exitDelay } from '../utils/promptCoordinator'
import PageLink, { isPlainClick } from '../components/PageLink'
import LessonBlocks, { pick } from '../components/lesson/LessonBlocks'
import { useNavigate } from 'react-router-dom'
import { pathFor } from '../seo/routes'
import { CHARITY_GUIDE, CHARITY_GUIDE_LINKS } from '../data/pageGuides/CharityPage'
import '../styles/LessonsPage.css'
import { StatTile } from '../components/viz'
import CharityInsights from '../components/insights/CharityInsights'
import { pickUi } from '../utils/uiText'
import NumberTicker from '../motion/NumberTicker'
import ShineButton from '../motion/ShineButton'
import DeferRender from '../components/DeferRender'
import { fmtNum } from '../utils/localeFormat'
// vE: illik sədəqə hesabatı — aylar, növlər, Ramazan payı, PNG / CSV (məbləğ gizlədilə bilər)
const CharityReport = lazy(() => import('../components/charity/CharityReport'))

// Əməl növləri. icon — Icon.jsx adı (emoji əvəzinə: rəngi tokendən,
// bütün sistemlərdə eyni). Dəqiq ikonu olmayanlar üçün ən yaxın:
// yemək → leaf, gülüş → kids (təbəssüm), geyim → gift
const DEED_TYPES = [
  { key:'money', icon:'zakat', az:'Pul', en:'Money', ru:'Деньги', ar:'مال', tr:'Para' },
  { key:'food', icon:'leaf', az:'Yemək', en:'Food', ru:'Еда', ar:'طعام', tr:'Yemek' },
  { key:'smile', icon:'kids', az:'Gülüş', en:'Smile', ru:'Улыбка', ar:'ابتسامة', tr:'Gülümseme' },
  { key:'knowledge', icon:'books', az:'Elm', en:'Knowledge', ru:'Знание', ar:'علم', tr:'İlim' },
  { key:'dua', icon:'duas', az:'Dua', en:'Dua', ru:'Дуа', ar:'دعاء', tr:'Dua' },
  { key:'helping', icon:'jamaat', az:'Kömək', en:'Helping', ru:'Помощь', ar:'مساعدة', tr:'Yardım' },
  { key:'clothing', icon:'gift', az:'Geyim', en:'Clothing', ru:'Одежда', ar:'ملابس', tr:'Giyim' },
  { key:'other', icon:'sparkle', az:'Digər', en:'Other', ru:'Другое', ar:'أخرى', tr:'Diğer' },
]

// İkon kafelinin variantı: pul — qızılı, qalanları — brend (bir vurğu rəngi)
const tileClass = (key) => `ui-icon-tile${key === 'money' ? ' ui-icon-tile--accent' : ''}`

const LABELS = {
  az: { to:'Kimə (istəyə bağlı)', toPh:'Məs.: qonşu, yetimxana, məscid', toLbl:'Kimə', years:'İllər üzrə', yearsSub:'əməl sayı və məbləğ — yalnız bu cihazda', deeds:(n)=>`${n} əməl`, title:'Sədəqə gündəliyi', subtitle:'Gündəlik xeyir əməllərinizi qeyd edin', heroArabic:'صَدَقَة', total:'Ümumi əməl', totalAmount:'Ümumi məbləğ', streak:'Ardıcıl gün', addTitle:'Yeni əməl əlavə et', date:'Tarix', type:'Növ', amount:'Məbləğ (istəyə bağlı)', description:'Təsvir', add:'Əlavə et', entries:'Qeydlər', noEntries:'Hələ heç bir qeyd yoxdur', delete:'Sil', all:'Hamısı', filterBy:'Süzgəc', descPh:'Məs.: qonşuya yemək apardım', added:'Əlavə edildi', guideMore:'Ətraflı', how:'Hər xeyir əməlini — pul, yemək, kömək, dua — tarixi ilə yazın. Qeydlər yalnız bu cihazda saxlanılır.', actAdd:'Əməl əlavə et', actWhat:'Nələr sədəqədir?', ovEy:'Xülasə', ovTitle:'Əməlləriniz bir baxışda', ovLead:'Qrafiklər yalnız sizin qeydlərinizdən qurulur.', monthsTitle:'Son 6 ay', monthsSub:'ayda əməl sayı', typesTitle:'Növlərə görə', typesSub:'əməl sayı', noData:'İlk əməlinizi əlavə edin — burada aylıq qrafik və növlər görünəcək.', guideEy:'Bələdçi', addEy:'Gündəlik' },
  en: { to:'To whom (optional)', toPh:'E.g. a neighbour, an orphanage, the mosque', toLbl:'To', years:'By year', yearsSub:'number of deeds and amount — on this device only', deeds:(n)=>`${n} deeds`, title:'Charity Diary', subtitle:'Track your daily good deeds', heroArabic:'صَدَقَة', total:'Total Deeds', totalAmount:'Total Amount', streak:'Day Streak', addTitle:'Add New Deed', date:'Date', type:'Type', amount:'Amount (optional)', description:'Description', add:'Add', entries:'Entries', noEntries:'No entries yet', delete:'Delete', all:'All', filterBy:'Filter', descPh:'E.g. took food to a neighbour', added:'Added', guideMore:'Read more', how:'Log every good deed — money, food, help, dua — with its date. Entries are stored only on this device.', actAdd:'Add a deed', actWhat:'What counts as charity?', ovEy:'Overview', ovTitle:'Your deeds at a glance', ovLead:'The charts are built only from your own entries.', monthsTitle:'Last 6 months', monthsSub:'deeds per month', typesTitle:'By type', typesSub:'number of deeds', noData:'Add your first deed — a monthly chart and the types will appear here.', guideEy:'Guide', addEy:'Journal' },
  ru: { to:'Кому (необязательно)', toPh:'Напр.: соседу, в детский дом, в мечеть', toLbl:'Кому', years:'По годам', yearsSub:'число дел и сумма — только на этом устройстве', deeds:(n)=>`дел: ${n}`, title:'Дневник садаки', subtitle:'Записывайте ваши ежедневные добрые дела', heroArabic:'صَدَقَة', total:'Всего дел', totalAmount:'Общая сумма', streak:'Дней подряд', addTitle:'Добавить дело', date:'Дата', type:'Тип', amount:'Сумма (необязательно)', description:'Описание', add:'Добавить', entries:'Записи', noEntries:'Пока нет записей', delete:'Удалить', all:'Все', filterBy:'Фильтр', descPh:'Напр.: отнёс еду соседу', added:'Добавлено', guideMore:'Подробнее', how:'Записывайте каждое доброе дело — деньги, еду, помощь, дуа — с датой. Записи хранятся только на этом устройстве.', actAdd:'Добавить дело', actWhat:'Что считается милостыней?', ovEy:'Обзор', ovTitle:'Ваши дела с первого взгляда', ovLead:'Графики строятся только по вашим записям.', monthsTitle:'Последние 6 месяцев', monthsSub:'дел в месяц', typesTitle:'По типам', typesSub:'количество дел', noData:'Добавьте первое дело — здесь появятся график по месяцам и типы.', guideEy:'Руководство', addEy:'Дневник' },
  ar: { to:'لمن (اختياري)', toPh:'مثال: جار، دار أيتام، المسجد', toLbl:'إلى', years:'حسب السنة', yearsSub:'عدد الأعمال والمبلغ — على هذا الجهاز فقط', deeds:(n)=>`${n} عملًا`, title:'يوميات الصدقة', subtitle:'سجّل أعمالك الخيرية اليومية', heroArabic:'صَدَقَة', total:'إجمالي الأعمال', totalAmount:'المبلغ الإجمالي', streak:'أيام متتالية', addTitle:'أضف عملاً جديداً', date:'التاريخ', type:'النوع', amount:'المبلغ (اختياري)', description:'الوصف', add:'أضف', entries:'السجلات', noEntries:'لا توجد سجلات بعد', delete:'حذف', all:'الكل', filterBy:'تصفية', descPh:'مثال: أخذت طعاماً إلى الجار', added:'تمت الإضافة', guideMore:'للمزيد', how:'سجّل كل عمل خير — مالًا أو طعامًا أو عونًا أو دعاءً — بتاريخه. تُحفظ السجلات على هذا الجهاز فقط.', actAdd:'أضف عملًا', actWhat:'ما يُعدّ صدقة', ovEy:'ملخص', ovTitle:'أعمالك في لمحة', ovLead:'تُبنى الرسوم من سجلاتك أنت فقط.', monthsTitle:'آخر ٦ أشهر', monthsSub:'عدد الأعمال في الشهر', typesTitle:'حسب النوع', typesSub:'عدد الأعمال', noData:'أضف أول عمل لك لتظهر هنا الرسوم الشهرية والأنواع.', guideEy:'دليل', addEy:'السجل' },
  tr: { to:'Kime (isteğe bağlı)', toPh:'Örn.: komşu, yetimhane, cami', toLbl:'Kime', years:'Yıllara göre', yearsSub:'iş sayısı ve tutar — yalnızca bu cihazda', deeds:(n)=>`${n} iş`, title:'Sadaka Günlüğü', subtitle:'Günlük hayır işlerinizi kaydedin', heroArabic:'صَدَقَة', total:'Toplam İş', totalAmount:'Toplam Tutar', streak:'Ardışık Gün', addTitle:'Yeni İş Ekle', date:'Tarih', type:'Tür', amount:'Tutar (isteğe bağlı)', description:'Açıklama', add:'Ekle', entries:'Kayıtlar', noEntries:'Henüz kayıt yok', delete:'Sil', all:'Tümü', filterBy:'Filtre', descPh:'Örn.: komşuya yemek götürdüm', added:'Eklendi', guideMore:'Daha fazlası', how:'Her hayır işini — para, yemek, yardım, dua — tarihiyle yazın. Kayıtlar yalnızca bu cihazda saklanır.', actAdd:'İş ekle', actWhat:'Neler sadakadır?', ovEy:'Özet', ovTitle:'İşleriniz bir bakışta', ovLead:'Grafikler yalnızca sizin kayıtlarınızdan oluşur.', monthsTitle:'Son 6 ay', monthsSub:'ayda iş sayısı', typesTitle:'Türlere göre', typesSub:'iş sayısı', noData:'İlk işinizi ekleyin — burada aylık grafik ve türler görünecek.', guideEy:'Rehber', addEy:'Günlük' },
}

// Yerli tarix (YYYY-MM-DD). toISOString() UTC-dir — Bakıda (UTC+4) gecə
// 00:00–03:59 arası forma dünənki tarixlə açılırdı.
function localDateKey(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

function getToday() {
  return localDateKey()
}

// Qeyd tarixini dilə uyğun göstər. Chrome-un yığcam ICU-sunda "az" lokalı
// yoxdur ("2026 M09 19" çıxır) — ona görə azərbaycanca ay adları əl ilə yazılır.
const AZ_MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek']
const DATE_LOCALES = { en: 'en-GB', ru: 'ru-RU', ar: 'ar-u-nu-latn', tr: 'tr-TR' }

// Məbləğ saytın dilinə görə (Zəkat kalkulyatoru ilə eyni lokallar; ərəbcədə latın rəqəmləri)
const NUM_LOCALES = { az: 'az-AZ', en: 'en-US', ru: 'ru-RU', tr: 'tr-TR', ar: 'ar-u-nu-latn' }
function formatAmount(v, lang) {
  const x = Number.isFinite(v) ? v : 0
  // az: ortaq köməkçi — "0,00", "1 250,00" (Chromium-da 'az' lokalı yoxdur, "0.00" yazırdı)
  try { return fmtNum(x, lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, NUM_LOCALES[lang] || 'en-US') } catch { return x.toFixed(2) }
}

function formatEntryDate(key, lang) {
  const [y, m, d] = String(key || '').split('-').map(Number)
  if (!y || !m || !d) return key || ''
  if (lang === 'az' || !DATE_LOCALES[lang]) return `${d} ${AZ_MONTHS_SHORT[m - 1]} ${y}`
  try {
    return new Date(y, m - 1, d).toLocaleDateString(DATE_LOCALES[lang], { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return key
  }
}

function calcStreak(entries) {
  if (!entries.length) return 0
  const uniqueDays = [...new Set(entries.map(e => e.date))].sort().reverse()
  const today = getToday()
  const yesterday = localDateKey(new Date(Date.now() - 86400000))
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0
  let streak = 1
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1])
    const curr = new Date(uniqueDays[i])
    const diff = (prev - curr) / 86400000
    if (diff === 1) streak++
    else break
  }
  return streak
}

export default function CharityPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(LABELS, lang)
  const navigate = useNavigate()
  // Dərsə keçid — həqiqi <a href>, adi klikdə SPA ilə
  const openLesson = (e, slug) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(pathFor('learn', lang, slug))
    window.scrollTo(0, 0)
  }

  // Yaddaşdakı qeydlər yoxlanılır: pozuq/köhnə forma ({}, "x", null element,
  // mətn məbləğ) əvvəl səhifəni tam ağ ekrana çevirirdi (reduce/toFixed xətası)
  const [entries, setEntries] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('charity_log'))
      if (!Array.isArray(raw)) return []
      return raw
        .filter(e => e && typeof e === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(e.date)))
        .map((e, i) => {
          const amt = parseFloat(e.amount)
          return {
            id: Number.isFinite(Number(e.id)) ? Number(e.id) : i + 1,
            date: e.date,
            type: DEED_TYPES.some(d => d.key === e.type) ? e.type : 'other',
            amount: Number.isFinite(amt) && amt > 0 ? amt : null,
            description: typeof e.description === 'string' ? e.description : '',
            to: typeof e.to === 'string' ? e.to.slice(0, 80) : '',
          }
        })
    } catch { return [] }
  })

  const [date, setDate] = useState(getToday())
  const [type, setType] = useState('money')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [recipient, setRecipient] = useState('')
  const [filterType, setFilterType] = useState('all')
  // Əlavə təsdiqi: hər əlavədə yeni açar (mesaj animasiyası yenidən başlayır), 2.4 san. sonra gizlənir
  const [justAdded, setJustAdded] = useState(0)
  const addedTimer = useRef(0)
  useEffect(() => () => clearTimeout(addedTimer.current), [])

  useEffect(() => {
    try { localStorage.setItem('charity_log', JSON.stringify(entries)) } catch { /* yaddaş bağlıdır */ }
  }, [entries])

  const stats = useMemo(() => {
    const total = entries.length
    const totalAmount = entries.reduce((s, e) => s + (parseFloat(e.amount) || 0), 0)
    const streak = calcStreak(entries)
    // İllər üzrə cəm (yeni il yuxarıda)
    const byYear = new Map()
    for (const e of entries) {
      const y = e.date.slice(0, 4)
      const r = byYear.get(y) || { year: y, n: 0, amount: 0 }
      r.n++; r.amount += parseFloat(e.amount) || 0
      byYear.set(y, r)
    }
    const years = [...byYear.values()].sort((a, b) => b.year.localeCompare(a.year))
    return { total, totalAmount, streak, years }
  }, [entries])

  const filteredEntries = useMemo(() => {
    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    if (filterType === 'all') return sorted
    return sorted.filter(e => e.type === filterType)
  }, [entries, filterType])

  const handleAdd = (e) => {
    e.preventDefault()
    if (!date || !type) return
    const entry = {
      id: Date.now(),
      date,
      type,
      // Yalnız sonlu, müsbət məbləğ ("1e999" → Infinity, mənfi — saxlanmır)
      amount: Number.isFinite(parseFloat(amount)) && parseFloat(amount) > 0 ? parseFloat(amount) : null,
      description: description.trim(),
      to: recipient.trim(),
    }
    setEntries(prev => [...prev, entry])
    setAmount('')
    setDescription('')
    setRecipient('')
    haptic()
    setJustAdded(entry.id)
    clearTimeout(addedTimer.current)
    addedTimer.current = setTimeout(() => setJustAdded(0), 2400)
  }

  // Silmə: sətir əvvəl yumşaq sönür (yalnız transform/opacity), sonra siyahıdan çıxır.
  // Fokus itməsin deyə növbəti (yoxdursa əvvəlki) sətrin "Sil" düyməsinə, siyahı
  // boşalırsa başlığa keçir — əvvəl fokus <body>-yə düşürdü.
  const [leaving, setLeaving] = useState(() => new Set())
  const entriesTitleRef = useRef(null)
  const leaveTimers = useRef([])
  useEffect(() => () => leaveTimers.current.forEach(clearTimeout), [])
  const handleDelete = (id, ev) => {
    if (leaving.has(id)) return
    const li = ev?.currentTarget?.closest('li')
    const sib = li?.nextElementSibling || li?.previousElementSibling
    setLeaving(prev => new Set(prev).add(id))
    leaveTimers.current.push(setTimeout(() => {
      setEntries(prev => prev.filter(e => e.id !== id))
      setLeaving(prev => { const n = new Set(prev); n.delete(id); return n })
      const next = sib?.isConnected && sib.querySelector('.ch-entry-delete')
      if (next) next.focus({ preventScroll: true })
      else entriesTitleRef.current?.focus({ preventScroll: true })
    }, exitDelay(220)))
  }

  const getDeedType = (key) => DEED_TYPES.find(d => d.key === key) || DEED_TYPES[7]

  const amountText = stats.totalAmount > 0 && Number.isFinite(stats.totalAmount) ? formatAmount(stats.totalAmount, lang) : '0'

  return (
    <div className="ch-page">
      {/* Hero — v3: kompakt; eyebrow · h1 · bir cümlə · necə işlədilir · 2 düymə */}
      <header className="ui-page-hero ch-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container" data-reveal="stagger">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('charity'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          <p className="ui-lead">{t.subtitle}</p>
          <p className="ui-page-hero__how"><Icon name="info" size={16} /> {t.how}</p>
          <div className="ui-page-hero__actions">
            <ShineButton as="a" size="sm" href="#ch-add" icon={<Icon name="plus" className="ui-btn__icon" />}> {t.actAdd}</ShineButton>
            <a className="ui-btn ui-btn--secondary ui-btn--sm" href="#ch-what-counts">{t.actWhat}</a>
          </div>
        </div>
      </header>

      <section className="ui-section ui-section--tight">
        <div className="ui-container ch-container">

          {/* Statistika — üç rəqəm kafeli */}
          <div className="ui-stats ch-stats" data-reveal="stagger">
            {/* key: dəyər dəyişəndə rəqəm bir dəfə yumşaq "döyünür" (CharityPage.css → .ch-bump);
                v6: say və silsilə NumberTicker ilə köhnədən yeniyə yayla sayır */}
            <StatTile icon="charity" label={t.total} value={<NumberTicker value={stats.total} lang={lang} />} />
            <StatTile icon="zakat" label={t.totalAmount} tone="accent" value={<span className="ch-bump" key={stats.totalAmount}>{amountText}</span>} />
            <StatTile icon="bolt" label={t.streak} tone="brand" value={<NumberTicker value={stats.streak} lang={lang} />} />
          </div>

          {stats.years.length > 0 && (
            <div className="ch-years" data-testid="charity-years">
              <h2 className="ch-years__title">{t.years} <small>{t.yearsSub}</small></h2>
              <ul className="ch-years__list">
                {stats.years.map(y => (
                  <li key={y.year} className="ch-year">
                    <b className="ch-year__y">{y.year}</b>
                    <span className="ch-year__n">{t.deeds(y.n)}</span>
                    {y.amount > 0 && Number.isFinite(y.amount) && <span className="ch-year__a ui-num">{formatAmount(y.amount, lang)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="ch-layout">
            {/* Əlavə forması (genişdə yan sütunda yapışqan) */}
            <div id="ch-add" className="ui-card ch-form-card" data-reveal="">
              <h2 className="ch-form-title">{t.addTitle}</h2>
              <form className="ch-form" onSubmit={handleAdd}>
                <div className="ch-form-row">
                  <label className="ui-field" htmlFor="ch-date">
                    <span className="ui-field__label">{t.date}</span>
                    <input
                      id="ch-date"
                      type="date"
                      className="ui-input"
                      value={date}
                      onChange={e => setDate(e.target.value)}
                      required
                    />
                  </label>
                  <label className="ui-field" htmlFor="ch-amount">
                    <span className="ui-field__label">{t.amount}</span>
                    <input
                      id="ch-amount"
                      type="number"
                      inputMode="decimal"
                      className="ui-input"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      placeholder={formatAmount(0, lang)}
                      min="0"
                      step="0.01"
                    />
                  </label>
                </div>

                <div className="ui-field">
                  <span className="ui-field__label" id="ch-type-label">{t.type}</span>
                  <div className="ch-type-grid" role="group" aria-labelledby="ch-type-label">
                    {DEED_TYPES.map(dt => (
                      <button
                        key={dt.key}
                        type="button"
                        className="ch-type-btn"
                        aria-pressed={type === dt.key}
                        onClick={() => setType(dt.key)}
                      >
                        <Icon name={dt.icon} size={18} />
                        <span>{pickUi(dt, lang, 'en')}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="ui-field" htmlFor="ch-desc">
                  <span className="ui-field__label">{t.description}</span>
                  <input
                    id="ch-desc"
                    type="text"
                    className="ui-input"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder={t.descPh}
                    maxLength={200}
                  />
                </label>

                <label className="ui-field" htmlFor="ch-to">
                  <span className="ui-field__label">{t.to}</span>
                  <input
                    id="ch-to"
                    type="text"
                    className="ui-input"
                    value={recipient}
                    onChange={e => setRecipient(e.target.value)}
                    placeholder={t.toPh}
                    maxLength={80}
                  />
                </label>

                <div className="ch-form-foot">
                  <button type="submit" className="ui-btn ui-btn--primary ch-add-btn">
                    {justAdded > 0 && <Sparkle key={justAdded} count={8} radius={44} />}
                    <Icon name="plus" className="ui-btn__icon" /> {t.add}
                  </button>
                  {/* Əlavə olunanda qısa təsdiq (ekran oxuyucusu da eşidir) */}
                  <span className="ch-added" role="status" aria-live="polite">
                    {justAdded > 0 && <span key={justAdded} className="ch-added-msg"><Icon name="check" size={16} /> {t.added}</span>}
                  </span>
                </div>
              </form>
            </div>

            <div className="ch-main">
              {/* Süzgəc — telefonda bir sətirdə üfüqi sürüşən çiplər, genişdə sarınır */}
              <div className="ch-filter">
                <span className="ch-filter-label" id="ch-filter-label">{t.filterBy}</span>
                <div className="chip-scroll wrap-desktop ch-chips" role="group" aria-labelledby="ch-filter-label">
                  <button
                    type="button"
                    className="ui-chip"
                    aria-pressed={filterType === 'all'}
                    onClick={() => setFilterType('all')}
                  >
                    {t.all}
                  </button>
                  {DEED_TYPES.map(dt => (
                    <button
                      key={dt.key}
                      type="button"
                      className="ui-chip"
                      aria-pressed={filterType === dt.key}
                      onClick={() => setFilterType(dt.key)}
                    >
                      <Icon name={dt.icon} size={15} /> {pickUi(dt, lang, 'en')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Qeydlər — yeni əlavə olunan sətir yumşaq "açılır" */}
              <div className="ch-entries">
                <h2 className="ch-entries-title" ref={entriesTitleRef} tabIndex={-1}>
                  {t.entries} <span className="ui-badge ui-num">{filteredEntries.length}</span>
                </h2>
                {filteredEntries.length === 0 && (
                  <div className="ui-empty ch-empty" data-reveal="fade">
                    <span className="ui-icon-tile ui-icon-tile--lg ui-icon-tile--neutral"><Icon name="charity" /></span>
                    <p>{t.noEntries}</p>
                  </div>
                )}
                {filteredEntries.length > 0 && (
                  <ul className="ch-entry-list" data-reveal="stagger">
                    {filteredEntries.map(entry => {
                      const dt = getDeedType(entry.type)
                      return (
                        <li key={entry.id} className={`ch-entry${entry.id === justAdded ? ' is-new' : ''}${leaving.has(entry.id) ? ' is-leaving' : ''}`}>
                          <div className="ch-entry-card">
                            <span className={`${tileClass(dt.key)} ui-icon-tile--sm`}><Icon name={dt.icon} /></span>
                            <div className="ch-entry-body">
                              <div className="ch-entry-top">
                                <span className="ch-entry-type">{pickUi(dt, lang, 'en')}</span>
                                <time className="ch-entry-date" dateTime={entry.date}>{formatEntryDate(entry.date, lang)}</time>
                              </div>
                              {entry.description && (
                                <p className="ch-entry-desc">{entry.description}</p>
                              )}
                              {entry.to && (
                                <p className="ch-entry-to"><span>{t.toLbl}:</span> {entry.to}</p>
                              )}
                            </div>
                            {entry.amount != null && entry.amount > 0 && (
                              <span className="ch-entry-amount ui-num">{formatAmount(entry.amount, lang)}</span>
                            )}
                            <button
                              type="button"
                              className="ui-icon-btn ch-entry-delete"
                              onClick={(ev) => handleDelete(entry.id, ev)}
                              title={t.delete}
                              aria-label={t.delete}
                            >
                              <Icon name="trash" size={18} />
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ Xülasə (viz v2): KPI, dinamika, növlər, təqvim, həftə günləri — əvvəlki 6 ay sütunları + növlər zolağı əvəzinə ══ */}
      <CharityInsights className="ch-overview" entries={entries} today={getToday()} lang={lang}
        types={DEED_TYPES.map(dt => ({ key: dt.key, icon: dt.icon, label: pickUi(dt, lang, 'en') }))} />

      <section className="ui-section ui-section--tight" id="charity-report">
        <div className="ui-container">
          <DeferRender height="760px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div style={{ minHeight: 760 }} />}>
              <CharityReport lang={lang} entries={entries} />
            </Suspense>
          </DeferRender>
        </div>
      </section>

      {/* ══ "Nələr sədəqədir?" — gündəlikdəki növlərin dəlili (LessonBlocks formatı) ══ */}
      <section className="ui-section ch-guide ui-cv" style={{ '--cv-h': '1800px' }}>
        <div className="ui-container">
          {CHARITY_GUIDE.map(sec => (
            <section key={sec.id} id={`ch-${sec.id}`} className="ch-guide-sec" aria-labelledby={`ch-${sec.id}-title`}>
              <div className="ui-section-head" data-reveal>
                <span className="ui-eyebrow">{t.guideEy}</span>
                <h2 id={`ch-${sec.id}-title`} className="ui-title">{pick(sec.title, lang)}</h2>
              </div>
              <LessonBlocks blocks={sec.blocks} lang={lang} />
            </section>
          ))}
          <nav className="ch-guide-links" aria-label={t.guideMore}>
            <h2 className="ui-title ui-title--sm">{t.guideMore}</h2>
            <ul className="ui-list">
              {CHARITY_GUIDE_LINKS.map((l, i) => (
                <li key={i}>
                  {l.learn
                    ? <a className="ui-list__item" href={pathFor('learn', lang, l.learn)} onClick={(e) => openLesson(e, l.learn)}><Icon name="learn" /><span>{pick(l.label, lang)}</span><Icon name="chevron" className="ui-list__chev ui-flip-rtl" /></a>
                    : <PageLink className="ui-list__item" to={l.to} setPage={setPage} onNavigate={() => window.scrollTo(0, 0)}><Icon name={l.to} /><span>{pick(l.label, lang)}</span><Icon name="chevron" className="ui-list__chev ui-flip-rtl" /></PageLink>}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>
    </div>
  )
}
