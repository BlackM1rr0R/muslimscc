import { useState, useMemo, useEffect, useRef } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import { brandName } from '../config/brand'
import { T } from '../data/i18n'
import { DUAS_DATA } from '../data/duas'
import { subscribeToDuas } from '../data/adminContent'
import { localizeSource } from '../utils/sourceNames'
import { normArabic, normText } from '../utils/uniqueHadiths'
import { haptic } from '../hooks/useHaptic'
import Icon from '../components/Icon'
import DuaListen from '../components/DuaListen'
import MoodDuas from '../components/MoodDuas'
import DuaDeck from '../components/DuaDeck'
import Breadcrumb from '../components/Breadcrumb'
import { navGroupLabel, navGroupOf } from '../data/navigation'
import '../styles/DuasPage.css'
import { pickLang } from '../utils/pickLang'
import { pathFor } from '../seo/routes'
import { HISN_DUA_IDS } from '../seo/hisnIds'
import { copyText, dayIndex, shareOrCopy } from '../components/reader/share'
import { pickUi } from '../utils/uiText'
// Dizayn v6 (src/motion): hero rəqəmləri sayğacla (kartların girişi data-reveal-dadır, toxunulmur)
import NumberTicker from '../motion/NumberTicker'
import { EmptyArt } from '../components/ornament/EmptyState'
import ArchDivider from '../components/ornament/ArchDivider'

// ── Kateqoriya tərcümələri ──────────────────────────────
const CAT_LABELS = {
  All:        { az:'Hamısı',     en:'All',          ru:'Все',           ar:'الكل',         tr:'Hepsi'        },
  Morning:    { az:'Səhər',      en:'Morning',      ru:'Утро',          ar:'الصباح',       tr:'Sabah'        },
  Evening:    { az:'Axşam',      en:'Evening',      ru:'Вечер',         ar:'المساء',       tr:'Akşam'        },
  Eating:     { az:'Yemək',      en:'Eating',       ru:'Еда',           ar:'الطعام',       tr:'Yemek'        },
  Sleeping:   { az:'Yatmaq',     en:'Sleeping',     ru:'Сон',           ar:'النوم',        tr:'Uyku'         },
  'Waking Up':{ az:'Oyanmaq',    en:'Waking Up',    ru:'Пробуждение',   ar:'الاستيقاظ',   tr:'Uyanış'       },
  Forgiveness:{ az:'Bağışlanma', en:'Forgiveness',  ru:'Прощение',      ar:'المغفرة',      tr:'Bağışlanma'   },
  Anxiety:    { az:'Narahatlıq', en:'Anxiety',      ru:'Тревога',       ar:'القلق',        tr:'Endişe'       },
  Gratitude:  { az:'Şükür',      en:'Gratitude',    ru:'Благодарность', ar:'الشكر',        tr:'Şükür'        },
  Prayer:     { az:'Namaz',      en:'Prayer',       ru:'Молитва',       ar:'الصلاة',       tr:'Namaz'        },
  Travel:     { az:'Səfər',      en:'Travel',       ru:'Путешествие',   ar:'السفر',        tr:'Seyahat'      },
  Health:     { az:'Sağlamlıq',  en:'Health',       ru:'Здоровье',      ar:'الصحة',        tr:'Sağlık'       },
  Rizq:       { az:'Ruzi',       en:'Provision',    ru:'Пропитание',    ar:'الرزق',        tr:'Rızık'        },
  Guidance:   { az:'Hidayət',    en:'Guidance',     ru:'Руководство',   ar:'الهداية',      tr:'Hidayet'      },
  Family:     { az:'Ailə',       en:'Family',       ru:'Семья',         ar:'الأسرة',       tr:'Aile'         },
  Knowledge:  { az:'Elm',        en:'Knowledge',    ru:'Знание',        ar:'العلم',        tr:'İlim'         },
  Protection: { az:'Qorunma',    en:'Protection',   ru:'Защита',        ar:'الحماية',      tr:'Korunma'      },
  Repentance: { az:'Tövbə',      en:'Repentance',   ru:'Покаяние',      ar:'التوبة',       tr:'Tövbe'        },
  Hardship:   { az:'Çətinlik',   en:'Hardship',     ru:'Трудности',     ar:'الشدة',        tr:'Zorluk'       },
  Salawat:    { az:'Salavat',    en:'Salawat',      ru:'Салават',       ar:'الصلاة على النبي', tr:'Salavat' },
  Dhikr:      { az:'Zikr',       en:'Dhikr',        ru:'Зикр',          ar:'الذكر',        tr:'Zikir'        },
  Misc:       { az:'Digər',      en:'Other',        ru:'Другое',        ar:'متنوع',        tr:'Diğer'        },
}

const EN_CATS = Object.keys(CAT_LABELS)

const FAV_LABELS = { az:'Sevimlilər', en:'Favorites', ru:'Избранные', ar:'المفضلة', tr:'Favoriler' }

// ── Səhifənin kiçik mətnləri (5 dil) ──
const UI = {
  az: { share:'Paylaş', favAdd:'Sevimlilərə əlavə et', favRemove:'Sevimlilərdən çıxar', copied:'Kopyalandı!', more:'Daha çox göstər', emptyFav:'Hələ sevimli dua yoxdur — kartdakı ürək düyməsinə toxunun', notFound:'Dua tapılmadı', search:'Dua axtar', cats:'Kateqoriyalar', clear:'Təmizlə', count:'dua' },
  en: { share:'Share', favAdd:'Add to favourites', favRemove:'Remove from favourites', copied:'Copied!', more:'Show more', emptyFav:'No favourite duas yet — tap the heart on a card', notFound:'No duas found', search:'Search duas', cats:'Categories', clear:'Clear', count:'duas' },
  ru: { share:'Поделиться', favAdd:'Добавить в избранное', favRemove:'Убрать из избранного', copied:'Скопировано!', more:'Показать ещё', emptyFav:'Пока нет избранных дуа — нажмите на сердечко на карточке', notFound:'Дуа не найдены', search:'Поиск дуа', cats:'Категории', clear:'Очистить', count:'дуа' },
  ar: { share:'مشاركة', favAdd:'أضف إلى المفضلة', favRemove:'إزالة من المفضلة', copied:'تم النسخ!', more:'عرض المزيد', emptyFav:'لا توجد أدعية مفضلة بعد — اضغط على رمز القلب في البطاقة', notFound:'لم يتم العثور على أدعية', search:'ابحث عن دعاء', cats:'الفئات', clear:'مسح', count:'دعاء' },
  tr: { share:'Paylaş', favAdd:'Favorilere ekle', favRemove:'Favorilerden çıkar', copied:'Kopyalandı!', more:'Daha fazla göster', emptyFav:'Henüz favori dua yok — karttaki kalp simgesine dokunun', notFound:'Dua bulunamadı', search:'Dua ara', cats:'Kategoriler', clear:'Temizle', count:'dua' },
}

// ── v3: hero izahı, "hansı halda" kafelləri, peyğəmbərlərin Qurandakı duaları, əlaqəli bölmələr ──
// v3.2: kopyala düyməsi və «Günün duası» — 5 dil
const DX = {
  az: { copy: 'Kopyala', today: 'Günün duası', todayLead: 'Hər gün siyahıdan bir dua — tarixə görə seçilir.', show: 'Siyahıda göstər' },
  en: { copy: 'Copy', today: 'Dua of the day', todayLead: 'One dua from the list each day — chosen by the date.', show: 'Show in the list' },
  ru: { copy: 'Копировать', today: 'Дуа дня', todayLead: 'Каждый день — одно дуа из списка, выбранное по дате.', show: 'Показать в списке' },
  ar: { copy: 'نسخ', today: 'دعاء اليوم', todayLead: 'دعاء من القائمة كل يوم، يُختار بحسب التاريخ.', show: 'اعرضه في القائمة' },
  tr: { copy: 'Kopyala', today: 'Günün duası', todayLead: 'Her gün listeden bir dua — tarihe göre seçilir.', show: 'Listede göster' },
}

// Hisnul-Müslim mənbə keçidi (2026-12-20): duanın ərəb mətni kitabda hərfi tapılıbsa (duas.js → hisnId,
// scripts/build-dua-hisn.mjs) və o bəndin yoxlanmış ərəbcə səhifəsi varsa — /ar/hisnul-muslim/<fəsil>-<bənd>
const HISN_PAGES = new Set(HISN_DUA_IDS)
const HISN_LINK = {
  az: (n) => `Hisnul-Müslim, fəsil ${n} — ərəbcə mətn`,
  en: (n) => `Hisn al-Muslim, chapter ${n} — Arabic text`,
  ru: (n) => `Хиснуль-муслим, глава ${n} — арабский текст`,
  ar: (n) => `حصن المسلم، الباب ${n}`,
  tr: (n) => `Hısnu’l-Müslim, bölüm ${n} — Arapça metin`,
}

const PAGE_TXT = {
  az: { how: 'Vəziyyəti seçin (məs. «Yatmaq») və ya axtarın. Hər kartda ərəb mətni, oxunuşu, mənası və mənbəyi var; ürək düyməsi duanı sevimlilərə əlavə edir.', duas: 'dua', cats: 'mövzu', favs: 'sevimli', occTitle: 'Hansı halda?', occLead: 'Ən çox axtarılan hallar — birinə toxunun, uyğun dualar aşağıda açılır.', listTitle: 'Bütün dualar', prophetsTitle: 'Peyğəmbərlərin Qurandakı duaları', prophetsLead: 'Allahın Kitabında peyğəmbərlərin dilindən gələn dualar — mətn və tərcümə Quran API-sindən gəlir.', related: 'Əlaqəli bölmələr', seeAll: 'Hamısı' },
  en: { how: 'Pick a situation (e.g. “Sleeping”) or search. Each card has the Arabic text, transliteration, meaning and source; the heart saves a dua to your favourites.', duas: 'duas', cats: 'topics', favs: 'favourites', occTitle: 'Which occasion?', occLead: 'The most searched situations — tap one and the matching duas open below.', listTitle: 'All duas', prophetsTitle: 'Duas of the Prophets in the Quran', prophetsLead: 'Supplications on the tongues of the Prophets in the Book of Allah — text and translation come from the Quran API.', related: 'Related sections', seeAll: 'All' },
  ru: { how: 'Выберите ситуацию (например, «Сон») или воспользуйтесь поиском. В каждой карточке — арабский текст, транслитерация, смысл и источник; сердечко добавляет дуа в избранное.', duas: 'дуа', cats: 'тем', favs: 'в избранном', occTitle: 'В какой ситуации?', occLead: 'Самые частые ситуации — нажмите, и нужные дуа откроются ниже.', listTitle: 'Все дуа', prophetsTitle: 'Мольбы пророков в Коране', prophetsLead: 'Мольбы, которые Книга Аллаха передаёт из уст пророков, — текст и перевод загружаются из API Корана.', related: 'Связанные разделы', seeAll: 'Все' },
  ar: { how: 'اختر الموقف (مثل «النوم») أو ابحث. في كل بطاقة النص العربي والنطق والمعنى والمصدر، وزر القلب يضيف الدعاء إلى المفضلة.', duas: 'دعاء', cats: 'موضوعًا', favs: 'في المفضلة', occTitle: 'في أي موقف؟', occLead: 'أكثر المواقف بحثًا — اضغط على أحدها لتظهر الأدعية المناسبة في الأسفل.', listTitle: 'جميع الأدعية', prophetsTitle: 'أدعية الأنبياء في القرآن', prophetsLead: 'أدعية جاءت على ألسنة الأنبياء في كتاب الله — يُجلب النص من واجهة القرآن.', related: 'أقسام ذات صلة', seeAll: 'الكل' },
  tr: { how: 'Bir durum seçin (ör. «Uyku») ya da arayın. Her kartta Arapça metin, okunuş, anlam ve kaynak var; kalp düğmesi duayı favorilere ekler.', duas: 'dua', cats: 'konu', favs: 'favori', occTitle: 'Hangi durumda?', occLead: 'En çok aranan durumlar — birine dokunun, uygun dualar aşağıda açılır.', listTitle: 'Tüm dualar', prophetsTitle: 'Peygamberlerin Kur’an’daki duaları', prophetsLead: 'Allah’ın Kitabında peygamberlerin dilinden gelen dualar — metin ve meal Kur’an API’sinden gelir.', related: 'İlgili bölümler', seeAll: 'Hepsi' },
}
// "Hansı halda?" — kateqoriyalardan ən çox lazım olanlar (ikonla)
const OCCASIONS = [
  { cat: 'Morning', icon: 'sunrise' }, { cat: 'Evening', icon: 'sunset' }, { cat: 'Sleeping', icon: 'moon' },
  { cat: 'Waking Up', icon: 'sun' }, { cat: 'Eating', icon: 'leaf' }, { cat: 'Travel', icon: 'compass' },
  { cat: 'Anxiety', icon: 'shield' }, { cat: 'Forgiveness', icon: 'refresh' }, { cat: 'Health', icon: 'drop' },
  { cat: 'Family', icon: 'group' }, { cat: 'Knowledge', icon: 'learn' }, { cat: 'Protection', icon: 'hisn' },
]
// Peyğəmbərlərin duaları — yalnız ayə istinadı; mətn api.alquran.cloud-dan gəlir (yaddaşdan yazılmır)
const PROPHET_DUAS = [
  { ref: '7:23',  name: { az: 'Adəm və Həvva', en: 'Adam and Hawwa', ru: 'Адам и Хавва', ar: 'آدم وحواء', tr: 'Âdem ve Havva' }, about: { az: 'Tövbə və bağışlanma', en: 'Repentance and forgiveness', ru: 'Покаяние и прощение', ar: 'التوبة والمغفرة', tr: 'Tövbe ve bağışlanma' } },
  { ref: '71:28', name: { az: 'Nuh', en: 'Nuh', ru: 'Нух', ar: 'نوح', tr: 'Nuh' }, about: { az: 'Özü, valideynləri və möminlər üçün', en: 'For himself, his parents and the believers', ru: 'За себя, родителей и верующих', ar: 'له ولوالديه وللمؤمنين', tr: 'Kendisi, anne-babası ve müminler için' } },
  { ref: '14:40', name: { az: 'İbrahim', en: 'Ibrahim', ru: 'Ибрахим', ar: 'إبراهيم', tr: 'İbrahim' }, about: { az: 'Namazı qılan nəsil', en: 'Offspring who establish prayer', ru: 'Потомство, совершающее намаз', ar: 'ذرية مقيمة للصلاة', tr: 'Namazı kılan nesil' } },
  { ref: '28:24', name: { az: 'Musa', en: 'Musa', ru: 'Муса', ar: 'موسى', tr: 'Musa' }, about: { az: 'Ehtiyac və ruzi', en: 'Need and provision', ru: 'Нужда и удел', ar: 'الحاجة والرزق', tr: 'İhtiyaç ve rızık' } },
  { ref: '21:83', name: { az: 'Əyyub', en: 'Ayyub', ru: 'Аюб', ar: 'أيوب', tr: 'Eyyûb' }, about: { az: 'Xəstəlik və səbir', en: 'Illness and patience', ru: 'Болезнь и терпение', ar: 'المرض والصبر', tr: 'Hastalık ve sabır' } },
  { ref: '21:87', name: { az: 'Yunus', en: 'Yunus', ru: 'Юнус', ar: 'يونس', tr: 'Yûnus' }, about: { az: 'Sıxıntı və qəmdən çıxış', en: 'Relief from distress and grief', ru: 'Избавление от беды и печали', ar: 'الخروج من الكرب والغم', tr: 'Sıkıntı ve kederden kurtuluş' } },
]
const RELATED = [
  { page: 'rabbana', icon: 'rabbana', t: { az: 'Rabbanā duaları', en: 'Rabbanā duas', ru: 'Дуа «Раббана»', ar: 'أدعية «ربنا»', tr: 'Rabbenâ duaları' }, s: { az: 'Quranda «Rəbbimiz» ilə başlayan dualar və dua küpü', en: 'Quranic duas that begin with “Our Lord”, and the dua jar', ru: 'Мольбы из Корана со словами «Господь наш» и кувшин дуа', ar: 'الأدعية القرآنية المبدوءة بـ«ربنا» وجرّة الدعاء', tr: 'Kur’an’da «Rabbimiz» ile başlayan dualar ve dua küpü' } },
  { page: 'hisn', icon: 'hisn', t: { az: 'Hisnul-Müslim', en: 'Hisn al-Muslim', ru: 'Хиснуль-муслим', ar: 'حصن المسلم', tr: 'Hısnu’l-Müslim' }, s: { az: 'Kitab tam: 133 fəsil, hər vəziyyət üçün zikr', en: 'The complete book: 133 chapters for every situation', ru: 'Полная книга: 133 главы на любую ситуацию', ar: 'الكتاب كاملًا: 133 بابًا لكل موقف', tr: 'Kitabın tamamı: her durum için 133 bölüm' } },
  { page: 'duajournal', icon: 'duajournal', t: { az: 'Dua gündəliyi', en: 'Dua journal', ru: 'Дневник дуа', ar: 'دفتر الدعاء', tr: 'Dua günlüğü' }, s: { az: 'Duanın ədəbi və qəbul olunma vaxtları', en: 'Etiquette of dua and times of acceptance', ru: 'Этикет дуа и время принятия', ar: 'آداب الدعاء وأوقات الإجابة', tr: 'Duanın edebi ve kabul vakitleri' } },
  { page: 'dhikr', icon: 'dhikr', t: { az: 'Zikr sayğacı', en: 'Dhikr counter', ru: 'Счётчик зикра', ar: 'عداد الذكر', tr: 'Zikir sayacı' }, s: { az: 'Təsbeh, namazdan sonrakı zikrlər', en: 'Tasbih and after-prayer adhkar', ru: 'Тасбих и зикры после намаза', ar: 'التسبيح وأذكار ما بعد الصلاة', tr: 'Tesbih ve namaz sonrası zikirler' } },
  { page: 'names', icon: 'names', t: { az: 'Allahın 99 adı', en: 'The 99 Names of Allah', ru: '99 имён Аллаха', ar: 'أسماء الله الحسنى', tr: 'Allah’ın 99 ismi' }, s: { az: 'Allaha gözəl adları ilə dua edin (Əraf 7:180)', en: 'Call on Allah by His beautiful names (al-A‘raf 7:180)', ru: 'Взывайте к Аллаху Его прекрасными именами (7:180)', ar: 'ولله الأسماء الحسنى فادعوه بها (الأعراف 180)', tr: 'Allah’a güzel isimleriyle dua edin (A‘râf 7:180)' } },
]
const QURAN_L = { az: 'Quran', en: 'Quran', ru: 'Коран', ar: 'القرآن', tr: 'Kur’an' }
const plainClick = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

// "Hərəkəti azalt" seçilibsə sürüşmə dərhal olsun (animasiyasız)
const scrollBehavior = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' } catch { return 'auto' }
}

// Bir dəfəyə göstərilən kart sayı ("Daha çox göstər" hər dəfə bu qədər açır)
const PAGE_SIZE = 15

const lk = (lang) => ['az','ru','ar','tr'].includes(lang) ? lang : 'en'

// Ərəbcə AXTARIŞ üçün: hərəkələr, Quran işarələri və boşluqlar atılır
// (dublikat açarı isə utils/uniqueHadiths → normArabic — hədislərlə eyni qayda)
const normAr = (s) => String(s || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '')

// Latın axtarışı üçün: kiçik hərf + diakritiksiz (ā → a, ṣ → s, İ → i, ə → e)
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/ə/g, 'e')
const HAS_ARABIC = /[؀-ۿ]/

// Kartın bütün id-ləri (birləşdirilmiş dublikatda həm admin, həm yerli id)
const idsOf = (dua) => dua._ids || [dua.id]

// ── Ayə: api.alquran.cloud-dan gətirilir (mətn yaddaşdan yazılmır) ──
// Nəşrlər QuranPage.jsx-dəki xəritə ilə eynidir; ərəbcədə yalnız Osmani mətn.
const VERSE_EDITIONS = { az:'az.mammadaliyev', en:'en.asad', ru:'ru.kuliev', tr:'tr.diyanet' }
const ARABIC_EDITION = 'quran-uthmani'
// JamaatPage ilə eyni keş açarı və forması — bir səhifədə gətirilən ayə o birində də hazırdır
const VERSE_CACHE_PREFIX = 'qm_ayah_'
const BANNER_REF = '40:60'
const BANNER_SOURCE = 'Ğafir 40:60'

function readVerse(key) {
  try {
    const d = JSON.parse(sessionStorage.getItem(VERSE_CACHE_PREFIX + key) || 'null')
    return d && typeof d.ar === 'string' && d.ar ? d : null
  } catch { return null }
}

function writeVerse(key, data) {
  try { sessionStorage.setItem(VERSE_CACHE_PREFIX + key, JSON.stringify(data)) } catch { /* yaddaş bağlıdır */ }
}

/** Ayəni ərəbcə + cari dilin tərcüməsi ilə qaytarır: { data, loading }.
 *  data — yüklənənə və ya xəta olanda null; loading — sorğu hələ gedir
 *  (skelet göstərilir). Xəta olanda hər ikisi boşdur — banner gizlənir. */
function useVerse(ref, lang) {
  const edition = lang === 'ar' ? '' : (pickUi(VERSE_EDITIONS, lang, 'en'))
  const key = `${ref}_${edition || 'ar'}`
  const [state, setState] = useState(() => ({ key, data: readVerse(key), failed: false }))

  useEffect(() => {
    const cached = readVerse(key)
    if (cached) { setState({ key, data: cached, failed: false }); return undefined }
    setState({ key, data: null, failed: false })

    let alive = true
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 15000)
    const eds = edition ? `${ARABIC_EDITION},${edition}` : ARABIC_EDITION
    fetch(`https://api.alquran.cloud/v1/ayah/${ref}/editions/${eds}`, { signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(json => {
        const list = Array.isArray(json?.data) ? json.data : []
        const arabic = list.find(a => a?.edition?.identifier === ARABIC_EDITION)
        const trans = edition ? list.find(a => a?.edition?.identifier === edition) : null
        if (!arabic?.text || (edition && !trans?.text)) throw new Error('bad response')
        const data = {
          ar: arabic.text,
          text: trans?.text || '',
          tname: trans ? (lang === 'en' ? trans.edition?.englishName : trans.edition?.name) || '' : '',
        }
        writeVerse(key, data)
        if (alive) setState({ key, data, failed: false })
      })
      .catch(() => { if (alive) setState({ key, data: null, failed: true }) /* sorğu alınmadı — banner gizli qalır */ })
      .finally(() => clearTimeout(timer))

    return () => { alive = false; clearTimeout(timer); ctrl.abort() }
  }, [key, ref, edition, lang])

  // Dil dəyişəndə köhnə dilin ayəsi bir anlıq da görünməsin
  if (state.key === key) return { data: state.data, loading: !state.data && !state.failed }
  const cached = readVerse(key)
  return { data: cached, loading: !cached }
}

/** Peyğəmbər duası kartı — ayə API-dən; yüklənərkən skelet, xəta olanda yalnız istinad qalır. */
function ProphetDua({ item, lang }) {
  const { data, loading } = useVerse(item.ref, lang)
  return (
    <article className="ui-card duas-pd">
      <div className="duas-pd__head">
        <span className="duas-pd__name">{pickUi(item.name, lang, 'en')}</span>
        <span className="duas-pd__about">{pickUi(item.about, lang, 'en')}</span>
      </div>
      {data ? (
        <>
          <p className="duas-pd__ar ui-arabic" lang="ar" dir="rtl">{data.ar.replace(/^۞\s*/, '')}</p>
          {lang !== 'ar' && data.text && <p className="duas-pd__text">{data.text}</p>}
        </>
      ) : loading ? (
        <span className="skeleton skeleton--text duas-skel-ar" aria-hidden="true" />
      ) : null}
      <p className="duas-pd__ref ui-num"><Icon name="quran" size={14} /> {pickUi(QURAN_L, lang, 'en')} {item.ref}{data?.tname ? ` · ${data.tname}` : ''}</p>
    </article>
  )
}

/** Bölmə ekrana yaxınlaşanda kartları göstərir — 6 ayə sorğusu səhifə açılan kimi getməsin. */
function ProphetDuas({ lang, x }) {
  const ref = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (typeof IntersectionObserver === 'undefined') { setOn(true); return undefined }
    const io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { setOn(true); io.disconnect() } }, { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <section className="ui-section ui-section--alt duas-prophets" aria-labelledby="duas-pd-h" ref={ref}>
      <div className="ui-container">
        <div className="ui-section-head" data-reveal>
          <span className="ui-eyebrow">{pickUi(QURAN_L, lang, 'en')}</span>
          <h2 className="ui-title" id="duas-pd-h">{x.prophetsTitle}</h2>
          <p className="ui-lead">{x.prophetsLead}</p>
        </div>
        <div className="duas-pd-grid">
          {on && PROPHET_DUAS.map(it => <ProphetDua key={it.ref} item={it} lang={lang} />)}
        </div>
      </div>
    </section>
  )
}

// ── Ürək ikonu: Icon.jsx-in ikonları yalnız xətlidir (fill yox), sevimli
//    vəziyyəti isə dolu ürəklə göstərilir — ona görə yerli SVG (eyni xətt qalınlığı) ──
function HeartIcon({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>
    </svg>
  )
}

export default function DuasPage({ setPage }) {
  const { lang } = useLang()
  const t = pickUi(T, lang)?.duas || T.az.duas
  const l = lk(lang)
  const ui = UI[l]
  const x = PAGE_TXT[l] || PAGE_TXT.en
  const dx = DX[l] || DX.en
  const [copiedId, setCopiedId] = useState(null)
  const [selectedCat, setSelectedCat] = useState('All')
  // Pozuq yaddaş (massiv deyilsə) sevimliləri sıfırlayır — .includes çökməsin
  const [favs, setFavs] = useState(() => { try { const v = JSON.parse(localStorage.getItem('dua_favs')); return Array.isArray(v) ? v : [] } catch { return [] } })
  const [showFavs, setShowFavs] = useState(false)
  const [customDuas, setCustomDuas] = useState([])
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE_SIZE)
  const [popId, setPopId] = useState(null)
  const { data: verse, loading: verseLoading } = useVerse(BANNER_REF, lang)
  // Telefonda kateqoriya zolağı yapışqandır (sticky) — filtr dəyişəndə
  // siyahının başı zolağın altında qalmasın deyə ona qayıdırıq
  const barRef = useRef(null)
  const listRef = useRef(null)
  const filterMounted = useRef(false)
  const listHeadRef = useRef(null)

  useEffect(() => {
    try { localStorage.setItem('dua_favs', JSON.stringify(favs)) } catch { /* yaddaş bağlıdır */ }
  }, [favs])

  // Admin duaları (server/content.js → /api/content/duas)
  useEffect(() => {
    const unsubscribe = subscribeToDuas((items) => setCustomDuas(items))
    return () => unsubscribe?.()
  }, [])

  // Filtr və ya axtarış dəyişəndə siyahı yenidən ilk 15 kartdan başlasın
  useEffect(() => { setShown(PAGE_SIZE) }, [selectedCat, showFavs, query])

  // Kateqoriya dəyişdi və zolaq yapışıb (siyahının ortasındayıq) — yeni
  // siyahının əvvəlinə qayıt. Yuxarı sürüşmədə başlıq yenidən görünür,
  // ona görə hədəf başlıq + zolaq hündürlüyü qədər aşağıda hesablanır.
  useEffect(() => {
    if (!filterMounted.current) { filterMounted.current = true; return }
    const bar = barRef.current
    const list = listRef.current
    if (!bar || !list) return
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 56
    const listTop = list.getBoundingClientRect().top
    if (getComputedStyle(bar).position !== 'sticky') {
      // Geniş ekran: filtrlər yan sütundadır — siyahının başı yuxarıda
      // gizli qalıbsa, yeni nəticələrin əvvəlinə qayıdırıq
      if (listTop < headerH) window.scrollTo({ top: Math.max(0, window.scrollY + listTop - headerH - 72), behavior: scrollBehavior() })
      return
    }
    if (listTop >= bar.getBoundingClientRect().bottom) return
    window.scrollTo({ top: Math.max(0, window.scrollY + listTop - headerH - bar.offsetHeight - 8), behavior: scrollBehavior() })
  }, [selectedCat, showFavs])

  // Toxunulan çip zolağın kənarında yarımçıq qalıbsa — onu ortaya gətir
  const revealChip = (el) => {
    const strip = el?.parentElement
    if (!strip || strip.scrollWidth <= strip.clientWidth + 1) return
    const c = el.getBoundingClientRect()
    const s = strip.getBoundingClientRect()
    if (c.left >= s.left + 24 && c.right <= s.right - 24) return
    strip.scrollBy({ left: (c.left + c.width / 2) - (s.left + s.width / 2), behavior: scrollBehavior() })
  }

  const isFav = (dua) => idsOf(dua).some(id => favs.includes(id))

  const toggleFav = (dua) => {
    haptic()
    const ids = idsOf(dua)
    if (isFav(dua)) {
      setFavs(f => f.filter(x => !ids.includes(x)))
    } else {
      setFavs(f => [...f, dua.id])
      setPopId(dua.id)
      setTimeout(() => setPopId(p => (p === dua.id ? null : p)), 450)
    }
  }

  const duaText = (dua) => {
    const meaning = lang === 'ar' ? '' : `${dua[lang] || ''}\n\n`
    return `${dua.ar}\n\n${meaning}— ${localizeSource(dua.source, lang)}\n\n${brandName(lang)} — muslims.cc`
  }
  // Kopyalandı işarəsi kartın öz düyməsində görünür (əvvəlki alert() əvəzinə)
  const flashCopied = (key) => {
    setCopiedId(key)
    setTimeout(() => setCopiedId(c => (c === key ? null : c)), 1800)
  }
  const shareDua = async (dua) => {
    const r = await shareOrCopy({ text: duaText(dua) })
    if (r === 'copied') flashCopied(`s-${dua.id}`)
  }
  const copyDua = async (dua) => { if (await copyText(duaText(dua))) flashCopied(`c-${dua.id}`) }

  // Admin dualarını normal formata çevirək
  const customForLang = useMemo(() => {
    const catMap = { morning:'Morning', evening:'Evening', general:'Misc', forgiveness:'Forgiveness', gratitude:'Gratitude', travel:'Travel', food:'Eating', sleep:'Sleeping' }
    return customDuas.map(d => ({
      id: d.id,
      ar: d.ar || '',
      translit: d.translit || '',
      en: d.text?.en || '',
      az: d.text?.az || '',
      ru: d.text?.ru || '',
      tr: d.text?.tr || '',
      source: d.source || '',
      cat: catMap[d.category] || 'Misc',
      _custom: true,
    }))
      // Cari dildə mətni olmayan admin duası bu dildə göstərilmir (başqa dilə düşmür)
      .filter(d => (lang === 'ar' ? d.ar : pickLang(d[lang], lang, { warn: false })))
  }, [customDuas, lang])

  // Dublikatları birləşdir: admin duası yerli siyahıdakının surətidirsə,
  // bir kart qalır. Admin mətni (tərcümə, mənbə) üstündür, boş sahələr yerli
  // nüsxədən doldurulur; kateqoriya yerli nüsxədən götürülür — admin panelində
  // cəmi 8 kateqoriya var, yerli siyahı daha dəqiqdir ("Narahatlıq" → "Digər" olmasın).
  const allDuas = useMemo(() => {
    const byKey = new Map()
    const out = []
    for (const d of [...customForLang, ...DUAS_DATA]) {
      // Açar: normallaşdırılmış ərəb mətni; ərəbcə yoxdursa — Azərbaycanca mətn + mənbə
      const k = normArabic(d.ar) || (d.az ? 'tx:' + normText(d.az) + '|' + normText(d.source) : '')
      const kept = k ? byKey.get(k) : null
      if (!kept) {
        const item = { ...d, _ids: [d.id] }
        if (k) byKey.set(k, item)
        out.push(item)
        continue
      }
      kept._ids.push(d.id)
      for (const f of ['translit', 'az', 'en', 'ru', 'tr', 'source', 'hisnId', 'hisnChapter']) {
        if (!kept[f] && d[f]) kept[f] = d[f]
      }
      if (kept._custom && !d._custom && d.cat) kept.cat = d.cat
    }
    return out
  }, [customForLang])

  const catCounts = useMemo(() => {
    const m = {}
    for (const d of allDuas) m[d.cat] = (m[d.cat] || 0) + 1
    return m
  }, [allDuas])

  const filtered = useMemo(() => {
    let data = allDuas
    if (showFavs) data = data.filter(d => idsOf(d).some(id => favs.includes(id)))
    else if (selectedCat !== 'All') data = data.filter(d => d.cat === selectedCat)

    const q = query.trim()
    if (q) {
      if (HAS_ARABIC.test(q)) {
        const nq = normAr(q)
        data = data.filter(d => normAr(d.ar).includes(nq))
      } else {
        const fq = fold(q)
        data = data.filter(d =>
          [d[lang], d.en, d.translit, d.source, localizeSource(d.source, lang), CAT_LABELS[d.cat]?.[l]]
            .some(v => v && fold(v).includes(fq))
        )
      }
    }
    return data
  }, [allDuas, selectedCat, showFavs, favs, query, lang, l])

  const visible = filtered.slice(0, shown)
  const rest = filtered.length - visible.length
  const localDuas = useMemo(() => allDuas.filter(d => !d._custom), [allDuas])
  const todayDua = localDuas.length ? localDuas[dayIndex(localDuas.length)] : null

  return (
    <div className="duas-page">
      {/* Hero — dizayn v2: sakit kağız fon + xatəm naxışı, bir <h1>.
          Ərəbcə sətir bəzəkdir: ərəb dilində başlıq onsuz da ərəbcədir */}
      <header className="ui-page-hero duas-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container" data-reveal="stagger">
          <Breadcrumb setPage={setPage} current={t.title} />
          <span className="ui-eyebrow">{navGroupLabel(navGroupOf('duas'), lang)}</span>
          <h1 className="ui-display">{t.title}</h1>
          {lang !== 'ar' && <p className="duas-hero-ar ui-arabic" lang="ar" dir="rtl" aria-hidden="true">الأَدْعِيَة وَالأَذْكَار</p>}
          <p className="ui-lead">{t.subtitle}</p>
          <p className="ui-page-hero__how"><Icon name="info" size={16} /> <span>{x.how}</span></p>
          <ul className="ui-page-hero__stats">
            <li><b className="ui-num"><NumberTicker value={allDuas.length} lang={lang} /></b><span>{x.duas}</span></li>
            <li><b className="ui-num"><NumberTicker value={EN_CATS.length - 1} lang={lang} delay={0.08} /></b><span>{x.cats}</span></li>
            <li><b className="ui-num"><NumberTicker value={favs.length} lang={lang} delay={0.16} /></b><span>{x.favs}</span></li>
          </ul>
        </div>
      </header>

      {/* v5.8: Bu günün 7 duası — sürüşdürülən kart dəstəsi */}
      <section className="ui-section ui-section--tight duas-deck">
        <div className="ui-container"><DuaDeck duas={DUAS_DATA} lang={lang} /></div>
      </section>

      {/* "Necə hiss edirsən?" — hala görə Hisnul-Müslim duaları */}
      <section className="ui-section ui-section--tight duas-mood">
        <div className="ui-container"><MoodDuas lang={lang} /></div>
      </section>

      {/* "Hansı halda?" — kateqoriya kafelləri; seçim aşağıdakı siyahını filtrləyir */}
      <section className="ui-section ui-section--tight duas-occ" aria-labelledby="duas-occ-h">
        <div className="ui-container">
          <div className="ui-section-head">
            <ArchDivider align="start" />
            <h2 className="ui-title ui-title--sm" id="duas-occ-h">{x.occTitle}</h2>
            <p className="ui-lead">{x.occLead}</p>
          </div>
          <ul className="ui-tiles duas-occ-tiles" data-reveal="stagger">
            {OCCASIONS.map(o => {
              const on = selectedCat === o.cat && !showFavs
              const n = catCounts[o.cat] || 0
              return (
                <li key={o.cat}>
                  <button type="button" className={`ui-tile ui-tile--row duas-occ-tile${on ? ' is-active' : ''}`} aria-pressed={on}
                    onClick={() => { setSelectedCat(on ? 'All' : o.cat); setShowFavs(false); setQuery(''); requestAnimationFrame(() => listHeadRef.current?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })) }}>
                    <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name={o.icon} /></span>
                    <span className="ui-tile__body">
                      <span className="ui-tile__title">{CAT_LABELS[o.cat][l]}</span>
                      <span className="ui-tile__text ui-num">{n} {ui.count}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      <section className="ui-section ui-section--tight duas-body" aria-labelledby="duas-list-h">
        <div className="ui-container">
          <h2 className="ui-title ui-title--sm duas-list-title" id="duas-list-h" ref={listHeadRef}>{x.listTitle}</h2>
        </div>
        <div className="ui-container duas-layout">

          {/* Yan sütun (genişdə yapışqan): axtarış + kateqoriyalar */}
          <aside className="duas-side">
            {/* Brauzerin göy "×" düyməsi əvəzinə dizayn sistemindən təmizləmə düyməsi */}
            <div className="duas-search">
              <Icon name="search" size={18} className="duas-search-ic" />
              <input
                type="search"
                className="ui-input"
                aria-label={ui.search}
                enterKeyHint="search"
                placeholder={t.searchPh}
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="ui-icon-btn duas-search-clear" onClick={() => setQuery('')}
                  aria-label={ui.clear} title={ui.clear}>
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>

            {/* Kateqoriya çipləri — telefonda başlığın altına yapışan, üfüqi
                sürüşən zolaq; genişdə yan sütunda sətirlərə sarınır */}
            <div className="duas-filters-bar" ref={barRef}>
              <p className="duas-side-label" aria-hidden="true">{ui.cats}</p>
              <div className="chip-scroll wrap-desktop duas-filters" role="group" aria-label={ui.cats}>
                <button type="button" className="ui-chip duas-fav-chip"
                  aria-pressed={showFavs}
                  onClick={(e) => { revealChip(e.currentTarget); setShowFavs(f => !f) }}>
                  <Icon name="donate" size={15} />
                  {pickUi(FAV_LABELS, lang, 'en')}
                  {favs.length > 0 && <span className="duas-chip-num ui-num">{favs.length}</span>}
                </button>
                {EN_CATS.map(c => (
                  <button
                    key={c}
                    type="button"
                    className="ui-chip"
                    aria-pressed={selectedCat === c && !showFavs}
                    onClick={(e) => { revealChip(e.currentTarget); setSelectedCat(c); setShowFavs(false) }}
                  >
                    {CAT_LABELS[c][l]}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <div className="duas-main">
            {todayDua && !query.trim() && !showFavs && selectedCat === 'All' && (
              <article className="ui-card duas-today" aria-labelledby="duas-today-h">
                <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
                <div className="duas-today__meta">
                  <span className="ui-badge ui-badge--accent" id="duas-today-h"><Icon name="sun" size={13} /> {dx.today}</span>
                  <span className="ui-badge ui-badge--brand">{CAT_LABELS[todayDua.cat]?.[l] || todayDua.cat}</span>
                </div>
                <p className="duas-today__ar ui-arabic" lang="ar" dir="rtl">{todayDua.ar}</p>
                {lang !== 'ar' && todayDua[lang] && <p className="duas-today__text">{todayDua[lang]}</p>}
                <div className="duas-today__foot">
                  {todayDua.source && <span className="duas-today__src"><Icon name="books" size={14} /> {localizeSource(todayDua.source, lang)}</span>}
                  <span className="duas-today__acts">
                    <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => copyDua(todayDua)}>
                      <Icon name={copiedId === `c-${todayDua.id}` ? 'check' : 'copy'} className="ui-btn__icon" /> {copiedId === `c-${todayDua.id}` ? ui.copied : dx.copy}
                    </button>
                    <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => shareDua(todayDua)}>
                      <Icon name={copiedId === `s-${todayDua.id}` ? 'check' : 'share'} className="ui-btn__icon" /> {copiedId === `s-${todayDua.id}` ? ui.copied : ui.share}
                    </button>
                  </span>
                </div>
              </article>
            )}
            {/* Nəticə sayı — ekran oxuyucusu da filtr dəyişəndə eşidir */}
            <p className="duas-count" aria-live="polite">
              <span className="ui-num">{filtered.length}</span> {ui.count}
            </p>

            {/* Dualar — hər kart ekrana girəndə yumşaq qalxır (ilk 8-i növbə ilə) */}
            <div className="duas-list" ref={listRef}>
              {visible.map((dua, i) => {
                const fav = isFav(dua)
                return (
                  <article key={dua.id} className="ui-card dua-card"
                    data-reveal="" data-reveal-delay={Math.min(i % PAGE_SIZE, 7) * 40}>
                    {/* Üst sətir: kateqoriya nişanı + düymələr */}
                    <div className="dua-card-top">
                      <span className="ui-badge ui-badge--brand dua-cat-badge">
                        {CAT_LABELS[dua.cat]?.[l] || dua.cat}
                      </span>
                      <div className="dua-card-actions">
                        <button type="button" className="ui-icon-btn dua-act" onClick={() => copyDua(dua)}
                          title={copiedId === `c-${dua.id}` ? ui.copied : dx.copy} aria-label={copiedId === `c-${dua.id}` ? ui.copied : dx.copy}>
                          <Icon name={copiedId === `c-${dua.id}` ? 'check' : 'copy'} size={18} />
                        </button>
                        <button type="button" className="ui-icon-btn dua-act" onClick={() => shareDua(dua)}
                          title={copiedId === `s-${dua.id}` ? ui.copied : ui.share} aria-label={copiedId === `s-${dua.id}` ? ui.copied : ui.share}>
                          <Icon name={copiedId === `s-${dua.id}` ? 'check' : 'share'} size={18} />
                        </button>
                        <button type="button"
                          className={`ui-icon-btn dua-act dua-fav-btn${fav ? ' active' : ''}${popId === dua.id ? ' pop' : ''}`}
                          onClick={() => toggleFav(dua)}
                          aria-pressed={fav}
                          title={fav ? ui.favRemove : ui.favAdd}
                          aria-label={fav ? ui.favRemove : ui.favAdd}>
                          <HeartIcon filled={fav} />
                        </button>
                      </div>
                    </div>
                    {/* Ərəb mətni */}
                    <p className="dua-arabic ui-arabic" lang="ar" dir="rtl">{dua.ar}</p>
                    {/* Transliterasiya (latın) */}
                    {dua.translit && <p className="dua-translit" dir="ltr">{dua.translit}</p>}
                    {/* Tərcümə — ərəbcədə mətn elə ərəb mətninin özüdür, təkrarlanmır */}
                    {lang !== 'ar' && dua[lang] && <p className="dua-meaning">{dua[lang]}</p>}
                    {/* v6.0: ərəbcə səs (hisnmuslim.com) — saytın öz duasının id-si ilə. Canlı saytda admin
                        panelindən əlavə olunan surət yerli dua ilə birləşir və kart admin id-si daşıyır — yerli (rəqəmli)
                        id _ids-dən götürülür; yalnız admin-in yeni duasında səs yoxdur */}
                    {(() => { const sid = idsOf(dua).find(x => typeof x === 'number'); return sid != null ? <DuaListen akey={`d:${sid}`} lang={lang} /> : null })()}
                    {/* Mənbə */}
                    {dua.source && (
                      <p className="dua-source">
                        <Icon name="books" size={15} />
                        <span>{t.sourceLabel}: {localizeSource(dua.source, lang)}</span>
                      </p>
                    )}
                    {HISN_PAGES.has(dua.hisnId) && (
                      <a className="dua-hisn" href={pathFor('hisn', 'ar', dua.hisnId)} hrefLang="ar" data-testid="dua-hisn-link">
                        <Icon name="hisn" size={15} />
                        <span>{(HISN_LINK[l] || HISN_LINK.en)(dua.hisnChapter)}</span>
                      </a>
                    )}
                  </article>
                )
              })}
            </div>

            {filtered.length === 0 && (
              <div className="duas-empty" data-reveal="fade">
                {/* Sevimlilər boşdur — həndəsi illüstrasiya; axtarışın nəticəsi yoxdursa — sadə ikon */}
                {showFavs && !query.trim() ? <EmptyArt icon="duas" /> : (
                  <span className="ui-icon-tile ui-icon-tile--lg ui-icon-tile--neutral">
                    <Icon name="search" />
                  </span>
                )}
                <p>{showFavs && !query.trim() ? ui.emptyFav : ui.notFound}</p>
              </div>
            )}

            {rest > 0 && (
              <div className="duas-more">
                <button type="button" className="ui-btn ui-btn--secondary" onClick={() => setShown(s => s + PAGE_SIZE)}>
                  {ui.more} <span className="duas-more-count ui-num">({rest})</span>
                </button>
              </div>
            )}

            {/* Ğafir 40:60 — ayə API-dən gəlir; yüklənərkən skelet, xəta olanda gizlidir */}
            {verse ? (
              <figure className="duas-banner" data-reveal="scale">
                <div className="ui-pattern" aria-hidden="true" />
                <div className="ui-ornament" aria-hidden="true"><span className="ui-ornament__star" /></div>
                <p className="duas-banner-arabic ui-arabic" lang="ar" dir="rtl">{verse.ar}</p>
                {lang !== 'ar' && verse.text && (
                  <blockquote className="duas-banner-trans">«{verse.text}»</blockquote>
                )}
                <figcaption className="duas-banner-ref">
                  — {localizeSource(BANNER_SOURCE, lang)}{verse.tname ? ` · ${verse.tname}` : ''}
                </figcaption>
              </figure>
            ) : verseLoading ? (
              <div className="duas-banner duas-banner-skel" aria-hidden="true">
                <span className="skeleton skeleton--text duas-skel-ar" />
                {lang !== 'ar' && <span className="skeleton skeleton--text duas-skel-line" />}
                <span className="skeleton skeleton--text duas-skel-ref" />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <ProphetDuas lang={lang} x={x} />

      <section className="ui-section ui-section--tight duas-related" aria-labelledby="duas-rel-h">
        <div className="ui-container">
          <h2 className="ui-title ui-title--sm" id="duas-rel-h">{x.related}</h2>
          <ul className="ui-list duas-rel-list">
            {RELATED.map(r => (
              <li key={r.page}>
                <a className="ui-list__item" href={pathFor(r.page, lang)}
                  onClick={(e) => { if (setPage && plainClick(e)) { e.preventDefault(); setPage(r.page) } }}>
                  <Icon name={r.icon} />
                  <span>{r.t[l] || r.t.en}<small>{r.s[l] || r.s.en}</small></span>
                  <Icon name="chevron" className="ui-list__chev ui-flip-rtl" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
