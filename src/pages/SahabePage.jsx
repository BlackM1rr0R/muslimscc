import { useState, useMemo, useRef, useEffect, useLayoutEffect, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import SahabaNarrations from '../components/SahabaNarrations'
// Profil hədislərinin tərcüməsi: HadeethEnc (istinadla) və ya AI (etiketlə) — data/sahabaHadiths.js
import { HadithTr } from '../components/HeCredit'
import { hasOwnTr } from '../utils/hadithMt'
import HeroOrnament from '../components/HeroOrnament'
import { useLang } from '../contexts/LangContext'
import { localizeSource } from '../utils/sourceNames'
import { txt } from '../utils/uiText'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import { parsePath, pathFor } from '../seo/routes'
import useChipIntoView from '../hooks/useChipIntoView'
// Profillər (məlumat) — src/data/sahaba.js: prerender (Node) də oxuyur
import { SAHABA, slugOf } from '../data/sahaba'
// Xəttatlıq lövhəsi (ərəbcə ad + رضي الله عنه/عنها) — canlı təsvir yoxdur
import CalligraphyPlaque from '../components/media/CalligraphyPlaque'
import LifespanChart from '../components/media/LifespanChart'
import DeferRender from '../components/DeferRender'
// v6.0: ailə və yaxınlıq ağacı — yalnız kartlarda yazılan əlaqələr (bölməyə yaxınlaşanda)
const SahabaTree = lazy(() => import('../components/SahabaTree'))
// v6.3: ən çox hədis rəvayət edən 9 səhabə — ulduz qalaktikası
const NarratorGalaxy = lazy(() => import('../components/NarratorGalaxy'))
const SahabaAlbum = lazy(() => import('../components/SahabaAlbum'))
import { SahabaNumbers } from '../components/numbers/PeopleNumbers'
import SpotlightCard from '../motion/SpotlightCard'
import PressedGlide from '../components/pagefx/PressedGlide'
import RelatedLinks from '../components/media/RelatedLinks'
import { ChartFigure } from '../components/viz'
import { SAHABA_DEATH, RASHIDUN_SPAN } from '../data/sahabaYears'
import StarButton from '../components/collect/StarButton'
import useStarred from '../components/collect/useStarred'
import '../styles/SahabePage.css'
import { pickUi } from '../utils/uiText'
import { fmtNum } from '../utils/localeFormat'

// ── v3.2: sıralama, seçilmişlər, təsadüfi səhabə (5 dil) ──
const S32 = {
  az: { sort: 'Sırala', sList: 'Siyahı sırası', sAz: 'Əlifba', sDeath: 'Vəfat ili', favs: 'Seçilmişlər', favAdd: 'Seçilmişlərə əlavə et', random: 'Təsadüfi səhabə', favNone: 'Hələ seçilmiş səhabə yoxdur — kartdakı ulduza toxunun.' },
  en: { sort: 'Sort', sList: 'Default order', sAz: 'A–Z', sDeath: 'Year of death', favs: 'Saved', favAdd: 'Save', random: 'Random companion', favNone: 'No saved companions yet — tap the star on a card.' },
  ru: { sort: 'Сортировка', sList: 'По списку', sAz: 'А–Я', sDeath: 'Год смерти', favs: 'Избранное', favAdd: 'В избранное', random: 'Случайный сподвижник', favNone: 'В избранном пока никого нет — нажмите звёздочку на карточке.' },
  ar: { sort: 'الترتيب', sList: 'ترتيب القائمة', sAz: 'أبجديًا', sDeath: 'سنة الوفاة', favs: 'المحفوظون', favAdd: 'احفظ', random: 'صحابي عشوائي', favNone: 'لا يوجد محفوظون بعد — اضغط النجمة على البطاقة.' },
  tr: { sort: 'Sırala', sList: 'Liste sırası', sAz: 'Alfabe', sDeath: 'Vefat yılı', favs: 'Kaydedilenler', favAdd: 'Kaydet', random: 'Rastgele sahabe', favNone: 'Henüz kaydedilen sahabe yok — karttaki yıldıza dokunun.' },
}

/* ── Etiketlər (UI mətnləri, 5 dil) ── */
const LABELS = {
  az: {
    how:'Kartı seçin — səhabənin həyatı, əsas faktlar və onun haqqında hədislər mənbəsi ilə açılır.',
    statCompanions:'səhabə', statCaliphs:'raşid xəlifə', statWomen:'qadın səhabə', statHadiths:'hədis və rəvayət', toTimeline:'Vəfat illəri',
    tlEyebrow:'Bir baxışda', tlTitle:'Səhabələrin vəfat illəri', tlLead:'Hər nöqtə bir səhabənin vəfat ilidir (hicri). Qızılı zolaq — raşid xəlifələrin dövrü.',
    tlFig:'Vəfat ili', tlSub:'hicri il üzrə; 0 — hicrət', band:'Raşid xəlifələr (h. 11–40)', mHijra:'Hicrət və Peyğəmbərin ﷺ vəfatı (h. 0, 11)',
    tlNote:'Boş dairə — alimlər ili ixtilaf edib, ən məşhur il göstərilib. Mənbə: İbn Həcər, «Təqribut-Təhzib» və «əl-İsabə»; əz-Zəhəbi, «Siyəru əlamin-nubəla».',
    died:'Vəfatı', relEyebrow:'Davamı', relTitle:'Əlaqəli bölmələr',
    eyebrow:'Hədis və bilik', clear:'Axtarışı təmizlə', title:'Səhabələr', subtitle:'Peyğəmbərin ﷺ əshabı', search:'Səhabə axtar...',
    bio:'Həyatı', facts:'Əsas faktlar', hadiths:'Hədislər və rəvayətlər', noResults:'Nəticə tapılmadı', hadithLabel:'Hədis',
    all:'Bütün səhabələr', glance:'Bir baxışda', role:'Rolu', islam:'İslamı qəbulu', caliphate:'Xilafət dövrü', narrated:'Rəvayət etdiyi hədis',
    lifespan:'Ömrü', knownAs:'Ləqəbi', tidings:'Müjdə', onPage:'Bu səhifədə', nFacts:'fakt', nHadiths:'hədis', nSources:'mənbə',
    sources:'Mənbələr', sourcesNote:'Bu səhifədəki hədis və rəvayətlərin götürüldüyü əsərlər.', contents:'İçindəkilər',
    prev:'Əvvəlki səhabə', next:'Növbəti səhabə', share:'Paylaş', copied:'Keçid kopyalandı', copyFail:'Keçidi kopyalamaq alınmadı',
    filter:'Filtr', fAll:'Hamısı', fCaliphs:'Raşid xəlifələr', fWomen:'Qadın səhabələr', fNarrators:'Hədis raviləri', read:'Həyatını oxu',
    years:(n) => `${n} il`, age:(n) => `${n} yaş`, hadithN:(n) => `${n} hədis`,
  },
  en: {
    how:'Pick a card to open the companion’s life, key facts and hadiths about them, with sources.',
    statCompanions:'companions', statCaliphs:'rightly guided caliphs', statWomen:'women companions', statHadiths:'hadiths and narrations', toTimeline:'Years of death',
    tlEyebrow:'At a glance', tlTitle:'When the companions passed away', tlLead:'Each dot is the year a companion died (Hijri). The gold band is the era of the rightly guided caliphs.',
    tlFig:'Year of death', tlSub:'by Hijri year; 0 = the Hijrah', band:'Rightly guided caliphs (11–40 AH)', mHijra:'The Hijrah and the Prophet’s ﷺ death (0, 11 AH)',
    tlNote:'Hollow dot — scholars differ on the year; the best-known one is shown. Sources: Ibn Hajar, Taqrib at-Tahdhib and al-Isabah; adh-Dhahabi, Siyar A‘lam an-Nubala’.',
    died:'Died', relEyebrow:'Continue', relTitle:'Related sections',
    eyebrow:'Hadith & knowledge', clear:'Clear search', title:'Companions', subtitle:'Companions of the Prophet ﷺ', search:'Search companions...',
    bio:'Biography', facts:'Key facts', hadiths:'Hadiths and narrations', noResults:'No results found', hadithLabel:'Hadith',
    all:'All companions', glance:'At a glance', role:'Role', islam:'Acceptance of Islam', caliphate:'Caliphate', narrated:'Hadiths narrated',
    lifespan:'Lifespan', knownAs:'Known as', tidings:'Glad tidings', onPage:'On this page', nFacts:'facts', nHadiths:'hadiths', nSources:'sources',
    sources:'Sources', sourcesNote:'Works from which the hadiths and narrations on this page are taken.', contents:'Contents',
    prev:'Previous companion', next:'Next companion', share:'Share', copied:'Link copied', copyFail:'Could not copy the link',
    filter:'Filter', fAll:'All', fCaliphs:'Rightly guided caliphs', fWomen:'Women companions', fNarrators:'Hadith narrators', read:'Read biography',
    years:(n) => (n === 1 ? '1 year' : `${n} years`), age:(n) => `${n} years`, hadithN:(n) => (n === 1 ? '1 hadith' : `${n} hadiths`),
  },
  ru: {
    how:'Выберите карточку — откроются жизнь сподвижника, ключевые факты и хадисы о нём с источниками.',
    statCompanions:'сахабов', statCaliphs:'праведных халифа', statWomen:'сподвижницы', statHadiths:'хадисов и преданий', toTimeline:'Годы кончины',
    tlEyebrow:'Коротко', tlTitle:'Когда скончались сподвижники', tlLead:'Каждая точка — год кончины сподвижника (по хиджре). Золотая полоса — эпоха праведных халифов.',
    tlFig:'Год кончины', tlSub:'по годам хиджры; 0 — хиджра', band:'Праведные халифы (11–40 г. х.)', mHijra:'Хиджра и кончина Пророка ﷺ (0 и 11 г. х.)',
    tlNote:'Пустой кружок — учёные расходятся в годе, показан самый известный. Источники: Ибн Хаджар, «Такриб ат-Тахзиб» и «аль-Исаба»; аз-Захаби, «Сияр а‘лям ан-нубаля».',
    died:'Кончина', relEyebrow:'Дальше', relTitle:'Связанные разделы',
    eyebrow:'Хадисы и знание', clear:'Очистить поиск', title:'Сахабы', subtitle:'Сподвижники Пророка ﷺ', search:'Поиск сахабов...',
    bio:'Биография', facts:'Ключевые факты', hadiths:'Хадисы и предания', noResults:'Результаты не найдены', hadithLabel:'Хадис',
    all:'Все сахабы', glance:'Коротко', role:'Роль', islam:'Принятие ислама', caliphate:'Халифат', narrated:'Передал хадисов',
    lifespan:'Прожил', knownAs:'Прозвище', tidings:'Благая весть', onPage:'На этой странице', nFacts:'фактов', nHadiths:'хадисов', nSources:'источников',
    sources:'Источники', sourcesNote:'Труды, из которых взяты хадисы и предания на этой странице.', contents:'Содержание',
    prev:'Предыдущий сахаба', next:'Следующий сахаба', share:'Поделиться', copied:'Ссылка скопирована', copyFail:'Не удалось скопировать ссылку',
    filter:'Фильтр', fAll:'Все', fCaliphs:'Праведные халифы', fWomen:'Сподвижницы', fNarrators:'Передатчики хадисов', read:'Читать биографию',
    years:(n) => `${n} ${ruPlural(n, 'год', 'года', 'лет')}`, age:(n) => `${n} ${ruPlural(n, 'год', 'года', 'лет')}`,
    hadithN:(n) => `${n} ${ruPlural(n, 'хадис', 'хадиса', 'хадисов')}`,
  },
  ar: {
    how:'اختر بطاقة لتفتح سيرة الصحابي وأبرز الحقائق والأحاديث الواردة فيه مع مصادرها.',
    statCompanions:'صحابيًا', statCaliphs:'خلفاء راشدون', statWomen:'صحابيات', statHadiths:'حديثًا وأثرًا', toTimeline:'سنوات الوفاة',
    tlEyebrow:'لمحة سريعة', tlTitle:'متى توفي الصحابة', tlLead:'كل نقطة سنةُ وفاة صحابي (بالهجري)، والشريط الذهبي عهد الخلفاء الراشدين.',
    tlFig:'سنة الوفاة', tlSub:'بالسنة الهجرية؛ 0 = الهجرة', band:'الخلفاء الراشدون (11–40 هـ)', mHijra:'الهجرة ووفاة النبي ﷺ (0 و11 هـ)',
    tlNote:'الدائرة المفرّغة: اختلف العلماء في السنة، والمعروض أشهر الأقوال. المصادر: ابن حجر «تقريب التهذيب» و«الإصابة»؛ الذهبي «سير أعلام النبلاء».',
    died:'الوفاة', relEyebrow:'للمتابعة', relTitle:'أقسام ذات صلة',
    eyebrow:'الحديث والعلم', clear:'مسح البحث', title:'الصحابة', subtitle:'أصحاب النبي ﷺ', search:'ابحث عن صحابي...',
    bio:'السيرة', facts:'حقائق أساسية', hadiths:'الأحاديث والآثار', noResults:'لم يتم العثور على نتائج', hadithLabel:'حديث',
    all:'جميع الصحابة', glance:'لمحة سريعة', role:'المكانة', islam:'إسلامه', caliphate:'مدة الخلافة', narrated:'الأحاديث المروية',
    lifespan:'العمر', knownAs:'لقبه', tidings:'البشارة', onPage:'في هذه الصفحة', nFacts:'حقائق', nHadiths:'أحاديث', nSources:'مصادر',
    sources:'المصادر', sourcesNote:'المصادر التي نُقلت منها الأحاديث والآثار في هذه الصفحة.', contents:'المحتويات',
    prev:'الصحابي السابق', next:'الصحابي التالي', share:'مشاركة', copied:'تم نسخ الرابط', copyFail:'تعذّر نسخ الرابط',
    filter:'تصفية', fAll:'الكل', fCaliphs:'الخلفاء الراشدون', fWomen:'الصحابيات', fNarrators:'رواة الحديث', read:'اقرأ السيرة',
    years:(n) => arYears(n), age:(n) => arYears(n), hadithN:(n) => `${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'أحاديث' : 'حديثًا'}`,
  },
  tr: {
    how:'Bir kart seçin — sahabenin hayatı, temel bilgiler ve hakkındaki hadisler kaynaklarıyla açılır.',
    statCompanions:'sahabe', statCaliphs:'râşid halife', statWomen:'kadın sahabe', statHadiths:'hadis ve rivayet', toTimeline:'Vefat yılları',
    tlEyebrow:'Bir bakışta', tlTitle:'Sahabelerin vefat yılları', tlLead:'Her nokta bir sahabenin vefat yılıdır (hicri). Altın renkli şerit râşid halifeler dönemidir.',
    tlFig:'Vefat yılı', tlSub:'hicri yıla göre; 0 — hicret', band:'Râşid halifeler (h. 11–40)', mHijra:'Hicret ve Peygamber’in ﷺ vefatı (h. 0, 11)',
    tlNote:'Boş daire — âlimler yılda ihtilaf etmiştir, en meşhur yıl gösterilir. Kaynak: İbn Hacer, «Takrîbü’t-Tehzîb» ve «el-İsâbe»; Zehebî, «Siyeru a‘lâmi’n-nübelâ».',
    died:'Vefatı', relEyebrow:'Devamı', relTitle:'İlgili bölümler',
    eyebrow:'Hadis ve ilim', clear:'Aramayı temizle', title:'Sahabeler', subtitle:'Peygamberimizin ﷺ ashabı', search:'Sahabe ara...',
    bio:'Hayatı', facts:'Temel bilgiler', hadiths:'Hadisler ve rivayetler', noResults:'Sonuç bulunamadı', hadithLabel:'Hadis',
    all:'Tüm sahabeler', glance:'Bir bakışta', role:'Rolü', islam:"İslam'ı kabulü", caliphate:'Halifelik dönemi', narrated:'Rivayet ettiği hadis',
    lifespan:'Ömrü', knownAs:'Lakabı', tidings:'Müjde', onPage:'Bu sayfada', nFacts:'bilgi', nHadiths:'hadis', nSources:'kaynak',
    sources:'Kaynaklar', sourcesNote:'Bu sayfadaki hadis ve rivayetlerin alındığı eserler.', contents:'İçindekiler',
    prev:'Önceki sahabe', next:'Sonraki sahabe', share:'Paylaş', copied:'Bağlantı kopyalandı', copyFail:'Bağlantı kopyalanamadı',
    filter:'Filtre', fAll:'Tümü', fCaliphs:'Raşid halifeler', fWomen:'Kadın sahabeler', fNarrators:'Hadis ravileri', read:'Hayatını oku',
    years:(n) => `${n} yıl`, age:(n) => `${n} yaş`, hadithN:(n) => `${n} hadis`,
  },
}

// Rus dilində say ilə isim uzlaşması: 1 год · 2 года · 5 лет
function ruPlural(n, one, few, many) {
  const a = n % 10, b = n % 100
  if (a === 1 && b !== 11) return one
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few
  return many
}
// Ərəb dilində "il" sözü saya görə: 2 → سنتان, 3–10 → سنوات, qalanları → سنة
// Hero-dakı "5 fakt · 3 hədis · 2 mənbə" sətri — say ilə isim uzlaşması.
// Əvvəl ru-da həmişə "фактов/хадисов/источников" ("1 источников"), en-də
// "1 sources", ar-da həmişə cəm forma ("1 مصادر") yazılırdı.
// 2026-12-24: hədis / mənbə sayı 0-dırsa (bu dildə tərcüməsi olan hədis yoxdur) həmin hissə yazılmır
function heroMeta(lang, f, h, src, L) {
  const join = (parts) => parts.filter(Boolean).join(' · ')
  if (lang === 'ru') {
    return join([
      `${f} ${ruPlural(f, 'факт', 'факта', 'фактов')}`,
      h > 0 && `${h} ${ruPlural(h, 'хадис', 'хадиса', 'хадисов')}`,
      src > 0 && `${src} ${ruPlural(src, 'источник', 'источника', 'источников')}`,
    ])
  }
  if (lang === 'en') {
    // txt — əlavə dillərdə bütöv ifadə lüğətlə tərcümə olunur (extract-ui-strings txt(...) arqumentini də toplayır)
    return join([txt(f === 1 ? '1 fact' : `${f} facts`), h > 0 && txt(h === 1 ? '1 hadith' : `${h} hadiths`), src > 0 && txt(src === 1 ? '1 source' : `${src} sources`)])
  }
  if (lang === 'ar') {
    // 1 → مفرد، 2 → مثنى، 3–10 → جمع، 11+ → مفرد منصوب
    const ar = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`)
    return join([
      ar(f, 'حقيقة واحدة', 'حقيقتان', 'حقائق', 'حقيقةً'),
      h > 0 && ar(h, 'حديث واحد', 'حديثان', 'أحاديث', 'حديثًا'),
      src > 0 && ar(src, 'مصدر واحد', 'مصدران', 'مصادر', 'مصدرًا'),
    ])
  }
  return join([`${f} ${L.nFacts}`, h > 0 && `${h} ${L.nHadiths}`, src > 0 && `${src} ${L.nSources}`])
}

function arYears(n) {
  if (n === 2) return 'سنتان'
  if (n % 100 >= 3 && n % 100 <= 10) return `${n} سنوات`
  return `${n} سنة`
}

/* ══════════════════════════════════════════════════════════════════
   KÖMƏKÇİLƏR — hamısı yalnız yuxarıdakı SAHABA məlumatını YENİDƏN
   TƏQDİM edir: yeni tarix, fakt və ya hədis əlavə olunmur.
   ══════════════════════════════════════════════════════════════════ */

// Dilə görə sahə (yoxdursa ingiliscə)
const pick = (obj, lang) => (obj && (pickUi(obj, lang, 'en'))) || ''

// Profilin ünvanı: /sahaba/<slug> ("Abu Bakr as-Siddiq" → abu-bakr-as-siddiq).
// Köhnə /sahaba?id=<slug|rəqəm> keçidlərini App.jsx yeni ünvana çevirir.
const BY_SLUG = new Map(SAHABA.map(s => [slugOf(s), s]))
// Qrafik: vəfat ilinə görə sıralanmış (eyni ildə — siyahı sırası)
const BY_DEATH = SAHABA.filter(s => SAHABA_DEATH[slugOf(s)])
  .sort((a, b) => SAHABA_DEATH[slugOf(a)].h - SAHABA_DEATH[slugOf(b)].h)

// Kateqoriyalar — yalnız məlumatdan çıxarılır:
//   xəlifələr: dörd raşid xəlifə (id 1–4, vəzifə sahəsində "xəlifə")
//   qadınlar: adda "bint" (qızı) olanlar
//   hədis raviləri: faktlarda rəvayət etdiyi hədis sayı göstərilənlər
const isCaliph = (s) => s.id <= 4
const isWoman = (s) => /\bbint\b/i.test(s.name.en)
function narratedOf(s) {
  for (const f of s.facts) {
    const m = /Narrated (over )?([\d,]+) hadiths/i.exec(f.en || '')
    if (m) return { n: Number(m[2].replace(/,/g, '')), over: Boolean(m[1]) }
  }
  return null
}
const FILTERS = [
  { key: 'all', label: 'fAll', test: () => true },
  { key: 'caliphs', label: 'fCaliphs', test: isCaliph },
  { key: 'women', label: 'fWomen', test: isWoman },
  { key: 'narrators', label: 'fNarrators', test: (s) => Boolean(narratedOf(s)) },
]

// Vəfat ili mətni: "h. 13 · m. 634"; hicrətdən əvvəl — "hicrətdən 3 il əvvəl"
const DEATH_FMT = {
  az: { h: (y) => (y < 0 ? `hicrətdən ${-y} il əvvəl` : `h. ${y}`), g: (y) => `m. ${y}`, c: 'təq.' },
  en: { h: (y) => (y < 0 ? `${-y} years before the Hijrah` : `${y} AH`), g: (y) => `${y} CE`, c: 'c.' },
  ru: { h: (y) => (y < 0 ? `за ${-y} года до хиджры` : `${y} г. х.`), g: (y) => `${y} г.`, c: 'ок.' },
  ar: { h: (y) => (y < 0 ? `قبل الهجرة بـ${-y} سنوات` : `${y} هـ`), g: (y) => `${y} م`, c: 'نحو' },
  tr: { h: (y) => (y < 0 ? `hicretten ${-y} yıl önce` : `h. ${y}`), g: (y) => `m. ${y}`, c: 'yak.' },
}
function deathText(s, lang) {
  const d = SAHABA_DEATH[slugOf(s)]
  if (!d) return ''
  const F = pickUi(DEATH_FMT, lang, 'en')
  return `${d.approx ? `${F.c} ` : ''}${F.h(d.h)} · ${F.g(d.g)}`
}

// "Əlaqəli bölmələr" — məzmunu təkrarlamırıq, keçid veririk
const RELATED = [
  { page: 'scholars', title: { az: 'Alimlər', en: 'Scholars', ru: 'Учёные', ar: 'العلماء', tr: 'Âlimler' },
    text: { az: 'Səhabələrdən elm alan tabiinlər və sonrakı imamlar', en: 'The Tabi‘un who learned from them and the imams after', ru: 'Табиины, учившиеся у них, и последующие имамы', ar: 'التابعون الذين أخذوا عنهم والأئمة من بعدهم', tr: 'Onlardan ilim alan tâbiîn ve sonraki imamlar' } },
  { page: 'history', title: { az: 'İslami tarix', en: 'Islamic history', ru: 'Исламская история', ar: 'التاريخ الإسلامي', tr: 'İslam tarihi' },
    text: { az: 'Siyərin hadisələri, xəritələr və dövrlər', en: 'Events of the Sirah, maps and eras', ru: 'События сиры, карты и эпохи', ar: 'أحداث السيرة والخرائط والعصور', tr: 'Siyer olayları, haritalar ve dönemler' } },
  { page: 'hadith', title: { az: 'Hədislər', en: 'Hadith', ru: 'Хадисы', ar: 'الأحاديث', tr: 'Hadisler' },
    text: { az: 'Səhabələrin rəvayət etdiyi səhih hədislər', en: 'Authentic hadiths narrated by the companions', ru: 'Достоверные хадисы, переданные сподвижниками', ar: 'الأحاديث الصحيحة التي رواها الصحابة', tr: 'Sahabelerin rivayet ettiği sahih hadisler' } },
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds — fotolar və tarix', en: 'Makkah, Madinah and Jerusalem — photos and history', ru: 'Мекка, Медина и Иерусалим — фото и история', ar: 'مكة والمدينة والقدس — صور وتاريخ', tr: 'Mekke, Medine ve Kudüs — fotoğraflar ve tarih' } },
]

// Mətni cümlələrə böl; "Hz." kimi qısaltmalardan sonra bölmə
function sentencesOf(text) {
  const out = []
  for (const p of String(text || '').split(/(?<=[.!?؟])\s+/)) {
    const prev = out[out.length - 1]
    if (prev && /(^|[\s(])\p{L}{1,2}\.$/u.test(prev)) out[out.length - 1] = `${prev} ${p}`
    else if (p) out.push(p)
  }
  return out
}

// Həyatı: birinci cümlə hero-da xülasədir, qalanı "kitab" mətnidir —
// iki cümləlik abzaslar; dırnaqlı (sitatlı) cümlə ayrıca çıxarış olur
function proseOf(s, lang) {
  const all = sentencesOf(pick(s.bio, lang))
  const summary = all.length >= 2 ? all[0] : ''
  const body = all.length >= 2 ? all.slice(1) : all
  const blocks = []
  let cur = []
  let pulled = false
  const flush = () => { if (cur.length) blocks.push({ p: cur.join(' ') }); cur = [] }
  body.forEach((t, i) => {
    // Çıxarış yalnız mətnin ortasında və bir dəfə (ilk abzasdan sonra)
    if (!pulled && i > 0 && /["«“„]/.test(t)) { flush(); blocks.push({ pull: t }); pulled = true; return }
    cur.push(t)
    if (cur.length >= 2) flush()
  })
  flush()
  return { summary, blocks }
}

// "Bir baxışda" — məlumatda NƏ VARSA; olmayan sətir göstərilmir
function glanceOf(s, lang, L) {
  const rows = [{ key: 'role', label: L.role, value: pick(s.title, lang) }]
  const fact = (re) => s.facts.find(f => re.test(f.en || ''))
  const match = (re) => s.facts.map(f => re.exec(f.en || '')).find(Boolean)

  const islam = fact(/accept(ed)? Islam/i)
  if (islam) rows.push({ key: 'islam', label: L.islam, value: pick(islam, lang), wide: true })

  const cal = match(/Caliph for (\d+) years? \((\d{3,4})-(\d{3,4})\)/i)
  if (cal) rows.push({ key: 'caliphate', label: L.caliphate, value: `${cal[2]}–${cal[3]}`, note: L.years(Number(cal[1])), num: true })

  const nar = narratedOf(s)
  if (nar) {
    const v = fmtNum(nar.n, lang, undefined, lang === 'ar' ? 'en' : lang)
    rows.push({ key: 'narrated', label: L.narrated, value: nar.over ? `${v}+` : v, count: nar.n, num: true })
  }

  const age = match(/\bage (?:of )?(\d+)/i)
  if (age) rows.push({ key: 'lifespan', label: L.lifespan, value: L.age(Number(age[1])), num: true })

  const known = fact(/title "|called him "|name "|^"/i)
  if (known) rows.push({ key: 'known', label: L.knownAs, value: pick(known, lang), wide: true })

  const died = deathText(s, lang)
  if (died) rows.push({ key: 'died', label: L.died, value: died })

  const tidings = fact(/promised Paradise/i)
  if (tidings) rows.push({ key: 'tidings', label: L.tidings, value: pick(tidings, lang), wide: true })
  return rows
}

// Hədis tərcüməsinin dili — saytın real dili (trL = siteLang; əlavə dildə lang interfeys dilidir).
// 2026-12-24 (sahibin qərarı): profil yalnız bu dildə öz tərcüməsi olan hədisləri göstərir (HE və ya etiketli AI);
// başqa dilin tərcüməsinə (məs. /de-də ingiliscə) düşülmür. Saylar, mənbələr, içindəkilər də buna görədir.
const shownHadiths = (s, lang, trL) => s.hadiths.filter(h => hasOwnTr(h, lang, trL || lang))

// Mənbələr: göstərilən hədislərin mənbəyi əsər üzrə qruplaşdırılır ("Buxari — 3654, 3093")
const sourceText = (h, lang) => (typeof h.source === 'object' ? pick(h.source, lang) : localizeSource(h.source, lang))
function sourcesOf(hadiths, lang) {
  const map = new Map()
  for (const h of hadiths) {
    const label = sourceText(h, lang)
    const m = /^(.*?)[\s,]+(\d[\d/:-]*)$/.exec(label)
    const name = m ? m[1] : label
    if (!map.has(name)) map.set(name, [])
    if (m && !map.get(name).includes(m[2])) map.get(name).push(m[2])
  }
  return [...map].map(([name, nums]) => ({ name, nums }))
}

/* ── Medalyon (monoqram) ──
   Adın ilk hərfi display şriftində, arxada incə 8 guşəli ulduz; dörd
   raşid xəlifə qızılı, qalanları zümrüd — rəng yalnız tokenlərdən. */
const initialOf = (name) => {
  // "Əbu …", "Abu …" kimi künyələrdə də ilk hərf; ərəbcədə "أبو" → "أ"
  const str = String(name || '').trim()
  return str ? [...str][0].toLocaleUpperCase() : '·'
}
const Medal = ({ s, name, size = 'md' }) => (
  <span className={`sp-medal sp-medal--${size}${isCaliph(s) ? ' sp-medal--gold' : ''}`} aria-hidden="true">
    <span className="sp-medal__star" />
    <span className="sp-medal__letter">{initialOf(name)}</span>
  </span>
)

const prefersReduced = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return true }
}

/* Siyahı → profil keçidi (View Transitions API).
   Köhnə vəziyyətdə yalnız basılan kartın medalyonu "sp-medal" adını daşıyır;
   yeni vəziyyətdə hero medalyonu (html.sp-vt-in) — brauzer onu kartın yerindən
   hero-ya "uçurur". API yoxdursa və ya hərəkət azaldılıbsa — adi keçid
   (profil öz CSS girişi ilə solaraq açılır). */
let morphing = false   // keçid gedir: yeni profil medalyon girişini təkrarlamasın
function withTransition(update, fromEl, slug) {
  const root = document.documentElement
  if (prefersReduced() || typeof document.startViewTransition !== 'function') { update(); return }
  if (fromEl) fromEl.style.viewTransitionName = 'sp-medal'
  root.classList.add('sp-vt')
  const done = () => {
    root.classList.remove('sp-vt', 'sp-vt-in')
    morphing = false
    if (fromEl) fromEl.style.viewTransitionName = ''
  }
  try {
    const vt = document.startViewTransition(() => new Promise((resolve) => {
      if (fromEl) fromEl.style.viewTransitionName = ''
      root.classList.add('sp-vt-in')
      morphing = true
      update()
      // React yeni profili çəkənə qədər gözlə (ən çox ~450ms).
      // rAF yox, setTimeout: keçid zamanı kadr çəkilişi dayandırılır.
      const t0 = performance.now()
      const tick = () => {
        if (document.querySelector(`[data-sp-id="${slug}"]`) || performance.now() - t0 > 450) resolve()
        else setTimeout(tick, 16)
      }
      tick()
    }))
    vt.finished.then(done, done)
  } catch {
    done()
    update()
  }
}

export default function SahabePage() {
  const { lang, siteLang } = useLang()
  const trL = siteLang || lang
  // Hər səhabənin bu dildə göstərilən hədis sayı (kart, hero statistikası)
  const hadithCount = useMemo(() => new Map(SAHABA.map(s => [s.id, shownHadiths(s, lang, trL).length])), [lang, trL])
  const totalHadiths = useMemo(() => [...hadithCount.values()].reduce((a, b) => a + b, 0), [hadithCount])
  const L = pickUi(LABELS, lang, 'en')
  const isAr = lang === 'ar'
  const location = useLocation()
  const routerNavigate = useNavigate()
  const { key: routeKey, param } = parsePath(location.pathname)
  const selected = routeKey === 'sahaba' && param ? BY_SLUG.get(param) || null : null

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('list')
  const X = pickUi(S32, lang, 'en')
  const star = useStarred('sahaba:favs')
  const chipsRef = useRef(null)

  const filtered = useMemo(() => {
    const f = filter === 'fav' ? { test: s => star.list.includes(slugOf(s)) } : (FILTERS.find(x => x.key === filter) || FILTERS[0])
    const q = search.trim().toLowerCase()
    const list = SAHABA.filter(s => {
      if (!f.test(s)) return false
      if (!q) return true
      return pick(s.name, lang).toLowerCase().includes(q) || s.name.ar.includes(q) ||
        pick(s.title, lang).toLowerCase().includes(q) || s.name.en.toLowerCase().includes(q)
    })
    if (sort === 'az') {
      const coll = new Intl.Collator(lang === 'ru' ? 'ru' : lang === 'ar' ? 'ar' : lang === 'tr' ? 'tr' : lang === 'az' ? 'az' : 'en', { sensitivity: 'base' })
      return [...list].sort((a, b) => coll.compare(pick(a.name, lang), pick(b.name, lang)))
    }
    if (sort === 'death') {
      const y = (s) => SAHABA_DEATH[slugOf(s)]?.h ?? 9999
      return [...list].sort((a, b) => y(a) - y(b))
    }
    return list
  }, [search, filter, lang, sort, star.list])
  const openRandom = (e) => {
    const pool = filtered.length ? filtered : SAHABA
    const s = pool[Math.floor(Math.random() * pool.length)]
    listY.current = window.scrollY
    e?.preventDefault?.()
    routerNavigate(pathFor('sahaba', lang, slugOf(s)), { state: { spList: true } })
  }

  /* ── Sürüşmə: profil yuxarıdan açılır, siyahıya qayıdanda əvvəlki yer ── */
  const listY = useRef(0)
  const prevSel = useRef(null)
  // Dil dəyişimi profili yolda saxlayır (/en/sahaba/<slug>) — sürüşmə yerində qalır
  useLayoutEffect(() => {
    const was = prevSel.current
    prevSel.current = selected
    if (selected && selected !== was) {
      window.scrollTo(0, 0)
    } else if (!selected && was) {
      const y = listY.current
      window.scrollTo(0, y)
      // Brauzerin öz bərpası (popstate) bizi üstələməsin
      requestAnimationFrame(() => window.scrollTo(0, y))
    }
  }, [selected])

  // Profil: /sahaba/<slug> (tarixçəyə yeni giriş) — "geri" siyahıya qaytarır.
  // Kart və qonşu profil linkləri <a href>-dir: adi klik SPA ilə (medalyon
  // keçidi ilə), Ctrl/orta klik — yeni tabda.
  const openProfile = (s, e) => {
    if (e && !isPlainClick(e)) return
    e?.preventDefault()
    listY.current = window.scrollY
    const medal = e?.currentTarget?.querySelector('.sp-medal') || null
    withTransition(() => routerNavigate(pathFor('sahaba', lang, slugOf(s)), { state: { spList: true } }), medal, slugOf(s))
  }
  // Əvvəlki / növbəti: girişi əvəz et — "geri" yenə siyahıya aparsın
  const goSibling = (s, e) => {
    if (e && !isPlainClick(e)) return
    e?.preventDefault()
    const medal = e?.currentTarget?.querySelector('.sp-medal') || null
    withTransition(() => routerNavigate(pathFor('sahaba', lang, slugOf(s)), { replace: true, state: window.history.state?.usr ?? null }), medal, slugOf(s))
  }
  // "Bütün səhabələr": siyahıdan gəlmişiksə tarixçədə geri (yer bərpa olunur),
  // paylaşılan keçidlə birbaşa gəlmişiksə siyahını yeni giriş kimi aç
  const backToList = () => {
    if (window.history.state?.usr?.spList) window.history.back()
    else routerNavigate(pathFor('sahaba', lang))
  }

  if (selected) {
    return <Profile key={selected.id} s={selected} L={L} lang={lang} trL={trL} isAr={isAr} onBack={backToList} onSibling={goSibling}
      starOn={star.has(slugOf(selected))} onStar={() => star.toggle(slugOf(selected))} starLabel={X.favAdd} />
  }

  const counts = Object.fromEntries(FILTERS.map(f => [f.key, SAHABA.filter(f.test).length]))

  return (
    <div className="sahabe-page sp-list">
      <header className="ui-page-hero sahabe-hero">
        <HeroOrnament />
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
        <div className="ui-container">
          <span className="ui-eyebrow">{L.eyebrow}</span>
          <h1 className="ui-display">{L.title}</h1>
          {!isAr && <p className="sahabe-hero__ar ui-arabic" lang="ar" dir="rtl" aria-hidden="true">الصحابة الكرام</p>}
          <p className="ui-lead">{L.subtitle}</p>
          <p className="ui-page-hero__how"><Icon name="info" size={16} /> {L.how}</p>
          <ul className="ui-page-hero__stats">
            <li><b className="ui-num">{SAHABA.length}</b><span>{L.statCompanions}</span></li>
            <li><b className="ui-num">{counts.caliphs}</b><span>{L.statCaliphs}</span></li>
            <li><b className="ui-num">{counts.women}</b><span>{L.statWomen}</span></li>
            {totalHadiths > 0 && <li><b className="ui-num">{totalHadiths}</b><span>{L.statHadiths}</span></li>}
            <li className="sahabe-hero__jump"><a className="ui-link" href="#sp-timeline" onClick={(e) => { e.preventDefault(); document.getElementById('sp-timeline')?.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' }) }}>
              <Icon name="history" size={16} /> {L.toTimeline} <Icon name="arrowDown" size={14} />
            </a></li>
          </ul>
        </div>
      </header>

      <div className="ui-section ui-section--tight sahabe-list-sec">
        <div className="ui-container">
          <div className="sp-toolbar">
            <div className="sahabe-search-wrap">
              <Icon name="search" size={19} className="sahabe-search-icon" />
              <input
                className="ui-input sahabe-search"
                type="search"
                aria-label={L.search}
                placeholder={L.search}
                enterKeyHint="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" className="ui-icon-btn sahabe-search-clear" onClick={() => setSearch('')} aria-label={L.clear} title={L.clear}>
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>
            {/* Filtr çipləri — yalnız məlumatda olan kateqoriyalar */}
            <div className="sp-chips pfx-glide-host" role="group" aria-label={L.filter} ref={chipsRef}>
              <PressedGlide containerRef={chipsRef} deps={[filter, lang, star.count]} />
              {FILTERS.filter(f => counts[f.key] > 0).map(f => (
                <button key={f.key} type="button" className="ui-chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
                  {L[f.label]} <span className="sp-chip__n ui-num">{counts[f.key]}</span>
                </button>
              ))}
              <button type="button" className="ui-chip sp-fav-chip" aria-pressed={filter === 'fav'} onClick={() => setFilter(filter === 'fav' ? 'all' : 'fav')}>
                <Icon name="star" size={14} /> {X.favs} <span className="sp-chip__n ui-num">{star.count}</span>
              </button>
            </div>
          </div>
          <div className="sp-subbar">
            <div className="ui-segmented sp-sort" role="group" aria-label={X.sort}>
              {[['list', X.sList], ['az', X.sAz], ['death', X.sDeath]].map(([k, lbl]) => (
                <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)}>{lbl}</button>
              ))}
            </div>
            <span className="sp-count ui-num" aria-live="polite">{filtered.length} / {SAHABA.length}</span>
            <a className="ui-btn ui-btn--secondary ui-btn--sm sp-random" href={pathFor('sahaba', lang)} onClick={openRandom}>
              <Icon name="refresh" className="ui-btn__icon" /> {X.random}
            </a>
          </div>

          {filtered.length === 0 ? (
            <div className="ui-card ui-card--sunken sahabe-no-results" data-reveal="scale">
              <span className="ui-icon-tile ui-icon-tile--lg ui-icon-tile--neutral"><Icon name="search" /></span>
              <p>{filter === 'fav' && !star.count ? X.favNone : L.noResults}</p>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => { setSearch(''); setFilter('all') }}>
                <Icon name="close" className="ui-btn__icon" /> {L.clear}
              </button>
            </div>
          ) : (
            /* Bir siyahı: kompüterdə kart şəbəkəsi, telefonda (<768px) üfüqi
               sətir-kartlar (CSS). Kart əsl <button>-dur — klaviatura və ekran
               oxuyucu ilə açılır; düymənin içində yalnız <span> var. */
            <ul className="sahabe-grid" data-reveal="stagger-zoom" key={`${filter}|${search ? 'q' : 'all'}|${sort}`}>
              {filtered.map(s => {
                const n = pick(s.name, lang)
                const line = sentencesOf(pick(s.bio, lang))[0]
                return (
                  <li key={s.id} className="sp-cell">
                    <StarButton className="sp-card-star" on={star.has(slugOf(s))} onToggle={() => star.toggle(slugOf(s))} label={`${X.favAdd}: ${n}`} />
                    <SpotlightCard as="a" tone="accent" className="ui-card ui-card--interactive sahabe-card" href={pathFor('sahaba', lang, slugOf(s))} onClick={(e) => openProfile(s, e)}>
                      {/* Kompüterdə kartın üstü — xəttatlıq lövhəsi; telefonda (sətir-kart) gizlidir */}
                      <CalligraphyPlaque ar={s.name.ar} female={isWoman(s)} className="sahabe-card-cq" />
                      <Medal s={s} name={n} />
                      <span className="sahabe-card-body">
                        {!isAr && <span className="sahabe-card-arabic ui-arabic" lang="ar" dir="rtl">{s.name.ar}</span>}
                        <span className="sahabe-card-name">{n}</span>
                        <span className="sahabe-card-title">{pick(s.title, lang)}</span>
                        <span className="sahabe-card-line">{line}</span>
                      </span>
                      <span className="sahabe-card-foot">
                        {/* Bu dildə hədis yoxdursa say yazılmır (boş span qalır — «Oxu» sağda qalsın) */}
                        <span className="sahabe-card-meta">{hadithCount.get(s.id) > 0 && <><Icon name="hadith" size={15} /> {L.hadithN(hadithCount.get(s.id))}</>}</span>
                        <span className="sahabe-card-read">{L.read} <Icon name="arrow" size={16} className="ui-link__arrow ui-flip-rtl" /></span>
                      </span>
                      <Icon name="chevron" size={18} className="sahabe-card-chev ui-flip-rtl" />
                    </SpotlightCard>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <DeferRender height="760px" idle={false} rootMargin="400px 0px">
        <Suspense fallback={<div style={{ minHeight: 760 }} />}>
          <SahabaTree sahaba={SAHABA} lang={lang} nameOf={(s) => pickUi(s.name, lang, 'en')} hrefOf={(s) => pathFor('sahaba', lang, slugOf(s))} onOpen={openProfile} />
        </Suspense>
      </DeferRender>

      <DeferRender height="700px" idle={false} rootMargin="400px 0px">
        <Suspense fallback={<div style={{ minHeight: 700 }} />}>
          <NarratorGalaxy lang={lang} hrefOf={(slug) => pathFor('sahaba', lang, slug)} />
        </Suspense>
      </DeferRender>

      {/* v7.4: səhabə kartları albomu — profil oxuduqca kart açılır */}
      <DeferRender height="760px" idle={false} rootMargin="400px 0px">
        <Suspense fallback={<div style={{ minHeight: 760 }} />}>
          <section className="ui-section ui-section--tight"><div className="ui-container"><SahabaAlbum /></div></section>
        </Suspense>
      </DeferRender>

      {/* Vəfat illəri — nöqtə qrafiki (hicri il), fonda raşid xəlifələr dövrü */}
      <section id="sp-timeline" className="ui-section ui-section--alt sp-timeline" aria-labelledby="sp-timeline-h">
        <div className="ui-container">
          <div className="ui-section-head" data-reveal>
            <span className="ui-eyebrow">{L.tlEyebrow}</span>
            <h2 id="sp-timeline-h" className="ui-title">{L.tlTitle}</h2>
            <p className="ui-lead">{L.tlLead}</p>
          </div>
          <ChartFigure title={L.tlFig} sub={L.tlSub} note={L.tlNote}>
            <LifespanChart
              label={L.tlFig}
              min={-5} max={95}
              ticks={[0, 20, 40, 60, 80].map(v => ({ v, label: String(v) }))}
              bands={[{ ...RASHIDUN_SPAN, label: L.band }]}
              markers={[{ v: 0, label: L.mHijra }, { v: 11 }]}
              rows={BY_DEATH.map(s => {
                const d = SAHABA_DEATH[slugOf(s)]
                return {
                  key: slugOf(s),
                  name: pick(s.name, lang),
                  sub: deathText(s, lang),
                  href: pathFor('sahaba', lang, slugOf(s)),
                  onClick: (e) => openProfile(s, e),
                  end: d.h,
                  approx: d.approx,
                  tone: isCaliph(s) ? 2 : 1,
                }
              })}
            />
          </ChartFigure>
        </div>
      </section>

      {/* v5.9: "Səhabələr rəqəmlərlə" — viz v2 bento (vəfat illəri: data/sahabaYears.js) */}
      <SahabaNumbers lang={lang} band={RASHIDUN_SPAN}
        rows={BY_DEATH.map(s => ({ key: slugOf(s), name: pick(s.name, lang), h: SAHABA_DEATH[slugOf(s)].h }))} />

      <section className="ui-section ui-section--tight sp-related" aria-labelledby="sp-rel-h">
        <div className="ui-container">
          <div className="ui-section-head" data-reveal>
            <span className="ui-eyebrow">{L.relEyebrow}</span>
            <h2 id="sp-rel-h" className="ui-title ui-title--sm">{L.relTitle}</h2>
          </div>
          <RelatedLinks items={RELATED} />
        </div>
      </section>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════
   PROFİL — "kitab səhifəsi": hero (medalyon, ad, ərəbcə ad, vəzifə,
   xülasə, paylaş) → Bir baxışda → Həyatı → Əsas faktlar (xətt) →
   Hədislər → Mənbələr → Əvvəlki / Növbəti. Geniş ekranda yan tərəfdə
   yapışqan "İçindəkilər" (aktiv bölmə vurğulanır).
   ══════════════════════════════════════════════════════════════════ */
function Profile({ s, L, lang, trL, isAr, onBack, onSibling, starOn, onStar, starLabel }) {
  const n = pick(s.name, lang)
  const slug = slugOf(s)
  // v7.4: profil oxundu — səhabə kartı albuma düşür (yalnız bu cihazda)
  useEffect(() => { import('../utils/sahabaAlbum').then(m => m.markSahabaSeen(slug)).catch(() => {}) }, [slug])
  const { summary, blocks } = proseOf(s, lang)
  const glance = glanceOf(s, lang, L)
  const hadiths = useMemo(() => shownHadiths(s, lang, trL), [s, lang, trL])
  const sources = sourcesOf(hadiths, lang)
  const idx = SAHABA.indexOf(s)
  const prev = idx > 0 ? SAHABA[idx - 1] : null
  const next = idx < SAHABA.length - 1 ? SAHABA[idx + 1] : null
  const [featured, ...restHadiths] = hadiths
  const [morph] = useState(() => morphing)

  const sections = [
    { id: 'sp-glance', label: L.glance, icon: 'info' },
    blocks.length ? { id: 'sp-life', label: L.bio, icon: 'user' } : null,
    { id: 'sp-facts', label: L.facts, icon: 'bulb' },
    hadiths.length ? { id: 'sp-hadiths', label: L.hadiths, icon: 'hadith' } : null,
    sources.length ? { id: 'sp-sources', label: L.sources, icon: 'books' } : null,
  ].filter(Boolean)

  /* ── Aktiv bölmə (İçindəkilər vurğusu) ── */
  const [active, setActive] = useState(sections[0].id)
  // Sürüşmə mövqeyinə görə: başlanğıcı ekranın yuxarı 30%-dən yuxarıda qalan
  // SON bölmə aktivdir; heç biri hələ çatmayıbsa — birincisi. Əvvəl
  // IntersectionObserver yalnız "zolağa girən" bölməni yazırdı: səhifənin
  // başına qayıdanda heç bir bölmə zolaqda olmurdu və vurğu sonuncuda
  // ("Mənbələr") ilişib qalırdı. Səhifənin sonunda — sonuncu bölmə.
  useEffect(() => {
    const ids = sections.map(x => x.id)
    let raf = 0
    const update = () => {
      raf = 0
      const line = window.innerHeight * 0.3
      let cur = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) cur = id
      }
      const doc = document.documentElement
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 4) cur = ids[ids.length - 1]
      setActive(cur)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id, lang])
  const tocRef = useRef(null)
  useChipIntoView(tocRef, active)

  const jump = (e, id) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })
    setActive(id)
    // Klaviatura istifadəçisi üçün fokus bölmə başlığına keçsin (URL-ə # yazmadan)
    el.querySelector('h2')?.focus({ preventScroll: true })
  }

  /* ── Paylaş: Web Share API; yoxdursa keçidi kopyala + sakit toast ── */
  const [toast, setToast] = useState(null)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const flash = (text, ok) => {
    timers.current.forEach(clearTimeout)
    setToast({ text, ok, leaving: false })
    timers.current = [
      setTimeout(() => setToast(t => t && { ...t, leaving: true }), 2400),
      setTimeout(() => setToast(null), prefersReduced() ? 2400 : 2600),
    ]
  }
  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try { await navigator.share({ title: `${n} — Muslims.cc`, url }); return } catch (err) {
        if (err && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      flash(L.copied, true)
    } catch {
      flash(L.copyFail, false)
    }
  }

  return (
    <div className={`sahabe-page sp-profile${morph ? ' sp-morph' : ''}`}>
      {/* Oxu irəliləyişi — yalnız scroll-timeline dəstəklənəndə (CSS) */}
      <div className="sp-progress" aria-hidden="true"></div>

      <header className="ui-page-hero sp-hero" data-sp-id={slug}>
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
        <div className="ui-container">
          <nav className="ui-page-hero__crumbs sp-crumbs sp-in" aria-label={L.title}>
            <button type="button" className="sp-crumb-btn" onClick={onBack}>
              <Icon name="arrow" size={15} className="sp-back-ic" /> {L.all}
            </button>
          </nav>

          <div className="sp-hero__grid">
            <Medal s={s} name={n} size="lg" />
            <div className="sp-hero__text">
              <span className="ui-eyebrow sp-in" style={{ '--i': 1 }}>{pick(s.title, lang)}</span>
              <h1 className="ui-display sp-hero__name sp-in" style={{ '--i': 2 }}>{n}</h1>
              {/* Ərəbcədə h1 onsuz da ərəbcə addır — təkrar etməyək */}
              {!isAr && <p className="sp-hero__ar ui-arabic sp-in" style={{ '--i': 3 }} lang="ar" dir="rtl">{s.name.ar}</p>}
              {summary && <p className="ui-lead sp-hero__lead sp-in" style={{ '--i': 4 }}>{summary}</p>}
              <div className="sp-hero__actions sp-in" style={{ '--i': 5 }}>
                <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={share}>
                  <Icon name="share" className="ui-btn__icon" /> {L.share}
                </button>
                {onStar && <StarButton on={starOn} onToggle={onStar} label={starLabel} />}
                <span className="sp-hero__meta ui-num">
                  {heroMeta(lang, s.facts.length, hadiths.length, sources.length, L)}
                </span>
              </div>
            </div>
            {/* Xəttatlıq lövhəsi: ərəbcə ad + dua (bəzək, aria-hidden) */}
            <div className="sp-hero__cq">
              <CalligraphyPlaque ar={s.name.ar} female={isWoman(s)} variant="hero" />
            </div>
          </div>
        </div>
      </header>

      <div className="ui-section sp-body">
        <div className="ui-container sp-layout">
          {/* İçindəkilər: bütün enlərdə yuxarıda yapışqan üfüqi çip zolağı (v3.1) */}
          <aside className="sp-toc">
            <nav aria-label={L.contents}>
              <p className="sp-toc__title">{L.contents}</p>
              <ol className="sp-toc__list" ref={tocRef}>
                {sections.map(x => (
                  <li key={x.id}>
                    <a href={`#${x.id}`} className="sp-toc__link" aria-current={active === x.id ? 'true' : undefined} onClick={(e) => jump(e, x.id)}>
                      <Icon name={x.icon} size={16} /> <span>{x.label}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="sp-article">
            {/* Bir baxışda */}
            <section id="sp-glance" className="sp-sec ui-card sp-glance" aria-labelledby="sp-glance-h">
              <h2 id="sp-glance-h" className="sp-sec__title" tabIndex={-1}>{L.glance}</h2>
              <dl className="sp-glance__grid" data-reveal="stagger">
                {glance.map(r => (
                  <div key={r.key} className={`sp-glance__item${r.wide ? ' sp-glance__item--wide' : ''}${r.num ? ' sp-glance__item--num' : ''}`}>
                    <dt>{r.label}</dt>
                    <dd>
                      {/* Rəqəmli dəyər ərəbcədə də soldan sağa ("632–634" tərsinə dönməsin) */}
                      {r.num
                        ? <span className="sp-glance__v" dir={r.key === 'caliphate' ? 'ltr' : undefined} data-count={r.count || undefined}>{r.value}</span>
                        : r.value}
                      {r.note && <span className="sp-glance__note">{r.note}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Həyatı — oxunaqlı mətn, böyük ilk hərf, sitat çıxarışı */}
            {blocks.length > 0 && (
              <section id="sp-life" className="sp-sec" aria-labelledby="sp-life-h">
                <h2 id="sp-life-h" className="sp-sec__title" tabIndex={-1} data-reveal>{L.bio}</h2>
                <div className={`sp-prose${/^\p{L}/u.test(blocks[0].p || '') ? '' : ' sp-prose--nocap'}`} data-reveal="fade">
                  {blocks.map((b, i) => (b.pull
                    ? <blockquote key={i} className="sp-pull">{b.pull}</blockquote>
                    : <p key={i}>{b.p}</p>))}
                </div>
                <div className="ui-ornament" data-reveal aria-hidden="true"><span className="ui-ornament__star"></span></div>
              </section>
            )}

            {/* Əsas faktlar — şaquli xətt sürüşdükcə "çəkilir" */}
            <section id="sp-facts" className="sp-sec" aria-labelledby="sp-facts-h">
              <h2 id="sp-facts-h" className="sp-sec__title" tabIndex={-1} data-reveal>{L.facts}</h2>
              <ol className="sp-line" data-reveal="stagger">
                {s.facts.map((f, i) => (
                  <li key={i} className="sp-line__item">
                    <span className="sp-line__dot ui-num" aria-hidden="true">{i + 1}</span>
                    <p className="sp-line__text">{pick(f, lang)}</p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Hədislər — birincisi böyük, qalanları ui-quote siyahısı (bu dildə tərcüməsi olan hədis yoxdursa bölmə yoxdur) */}
            {featured && <section id="sp-hadiths" className="sp-sec" aria-labelledby="sp-hadiths-h">
              <h2 id="sp-hadiths-h" className="sp-sec__title" tabIndex={-1} data-reveal>{L.hadiths}</h2>
              {featured && (
                <figure className="ui-quote sp-quote sp-quote--featured" data-reveal="blur">
                  <span className="sp-quote__num ui-num">{L.hadithLabel} 1</span>
                  <blockquote>
                    <p className="ui-quote__ar ui-arabic sp-quote__ar" lang="ar" dir="rtl">{featured.ar}</p>
                    <HadithTr h={featured} lang={lang} trLang={trL} className="ui-quote__text" />
                  </blockquote>
                  <figcaption className="ui-quote__src">— {sourceText(featured, lang)}</figcaption>
                </figure>
              )}
              <div className="sp-quotes" data-reveal="stagger-left">
                {restHadiths.map((h, i) => (
                  <figure key={i} className="ui-quote sp-quote">
                    <span className="sp-quote__num ui-num">{L.hadithLabel} {i + 2}</span>
                    <blockquote>
                      <p className="ui-quote__ar ui-arabic sp-quote__ar" lang="ar" dir="rtl">{h.ar}</p>
                      <HadithTr h={h} lang={lang} trLang={trL} className="sp-quote__text" />
                    </blockquote>
                    <figcaption className="ui-quote__src">— {sourceText(h, lang)}</figcaption>
                  </figure>
                ))}
              </div>
            </section>}

            {/* v6.9: saytdakı hədislərdən bu səhabənin rəvayətləri */}
            <SahabaNarrations slug={slug} lang={lang} />

            {/* Mənbələr (göstərilən hədislərin) */}
            {sources.length > 0 && <section id="sp-sources" className="sp-sec ui-card ui-card--sunken sp-sources" aria-labelledby="sp-sources-h">
              <h2 id="sp-sources-h" className="sp-sec__title" tabIndex={-1}>{L.sources}</h2>
              <p className="sp-sources__note">{L.sourcesNote}</p>
              <ul className="sp-sources__list" data-reveal="stagger-fade">
                {sources.map(src => (
                  <li key={src.name}>
                    <Icon name="books" size={16} />
                    <span><strong>{src.name}</strong>{src.nums.length > 0 && <span className="ui-num"> — {src.nums.join(', ')}</span>}</span>
                  </li>
                ))}
              </ul>
            </section>}
          </article>
        </div>

        {/* Əvvəlki / Növbəti + Bütün səhabələr */}
        <div className="ui-container sp-pager-wrap">
          <nav className="sp-pager" aria-label={L.title} data-reveal="stagger">
            {prev ? (
              <a className="ui-card ui-card--interactive sp-pager__card sp-pager__card--prev" href={pathFor('sahaba', lang, slugOf(prev))} onClick={(e) => onSibling(prev, e)}>
                <span className="sp-pager__dir"><Icon name="arrow" size={15} className="sp-back-ic" /> {L.prev}</span>
                <span className="sp-pager__who">
                  <Medal s={prev} name={pick(prev.name, lang)} size="sm" />
                  <span className="sp-pager__name">{pick(prev.name, lang)}</span>
                </span>
              </a>
            ) : <span className="sp-pager__empty" aria-hidden="true"></span>}
            {next ? (
              <a className="ui-card ui-card--interactive sp-pager__card sp-pager__card--next" href={pathFor('sahaba', lang, slugOf(next))} onClick={(e) => onSibling(next, e)}>
                <span className="sp-pager__dir">{L.next} <Icon name="arrow" size={15} className="ui-flip-rtl" /></span>
                <span className="sp-pager__who">
                  <Medal s={next} name={pick(next.name, lang)} size="sm" />
                  <span className="sp-pager__name">{pick(next.name, lang)}</span>
                </span>
              </a>
            ) : <span className="sp-pager__empty" aria-hidden="true"></span>}
          </nav>
          <div className="sp-all">
            <button type="button" className="ui-btn ui-btn--ghost" onClick={onBack}>
              <Icon name="sahaba" className="ui-btn__icon" /> {L.all}
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`ui-toast sp-toast${toast.leaving ? ' is-leaving' : ''}`} role="status" style={toast.ok ? undefined : { '--toast-accent': 'var(--bad)' }}>
          <span className="ui-toast__icon"><Icon name={toast.ok ? 'check' : 'alert'} /></span>
          <div className="ui-toast__body"><strong className="ui-toast__title">{toast.text}</strong></div>
        </div>
      )}
    </div>
  )
}
