import { Fragment, useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback, useDeferredValue, memo, startTransition, lazy, Suspense, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import AmbientSound from '../components/AmbientSound'
import HeroOrnament from '../components/HeroOrnament'
import { useLang } from '../contexts/LangContext'
import { T } from '../data/i18n'
import { SURAH_AZ, getSurahLocal } from '../data/surahNamesAz'
import { haptic } from '../hooks/useHaptic'
import { navGroupLabel } from '../data/navigation'
import Icon from '../components/Icon'
import { isPlainClick } from '../components/PageLink'
import { parsePath, pathFor, EXTRA_LANGS, EXTRA_CODES, isExtraLang, dirOf } from '../seo/routes'
import { BASMALA_DISPLAY, displayAyah, hasSeparateBasmala, ayahCountText, stripTranslationNotes } from '../utils/quranText'
import QuranPlayer, { useQuranAudio } from '../components/QuranPlayer'
import { bindReader, unbindReader, subscribe as subscribeAudio, getFinished, getNull as getNoFinished, clearFinished } from '../utils/quranAudioStore'
import SurahFinishCard from '../components/quran/SurahFinishCard'
import AyahTafsir from '../components/TafsirPanel'
import { readTafsirChoices, tafsirFor, saveTafsirChoice } from '../utils/tafsir'
import { ChartFigure, BarChart, Donut, ProgressRing, StatTile, Timeline } from '../components/viz'
import { SURAH_TABLE, JUZ_START_PAGES } from '../data/mushafIndex'
import { JUZ_VERSES, juzOfSurah } from '../data/juzMap'
import { QURAN_GUIDE } from '../data/guides/QuranPage'
import KhatmPlanner from '../components/quran/KhatmPlanner'
import QuranRadio from '../components/quran/QuranRadio'
import SurahArt from '../components/quran/SurahArt'
// Ünvan (təzhib): surə adının qızılı çərçivəsi; atmosfer: adın mənasına uyğun fon (lazy)
import UnwanFrame from '../components/quran/UnwanFrame'
import { atmosSceneOf } from '../data/surahAtmosphere'
import { readAtmosOn, writeAtmosOn } from '../utils/quranAtmos'
import { readCandleOn, writeCandleOn, CANDLE_LABELS } from '../utils/candleLight'
// Batch Q: məlumatdan doğan rozet, kart dalğası, infoqrafika, gecə səması (lazy — components/quran/viz)
import useSurahGridFx from '../components/quran/viz/useSurahGridFx'
import { REVELATION_ORDER } from '../data/surahRevelation'
// Dizayn v6: seqmentlərdə seçilmiş hap yayla sürüşür (src/motion, layoutId)
import { SegGroup, SegPill } from '../components/quran/SegPill'
import SurahRootCloud from '../components/quran/SurahRootCloud'
import useWordPress from '../components/quran/useWordPress'
import useQuranNotes from '../components/quran/useQuranNotes'
import QuranNotes from '../components/quran/QuranNotes'
import useLifeRecorder from '../components/quran/useLifeRecorder'
import OfflinePack from '../components/OfflinePack'
import OfflineAudio from '../components/quran/OfflineAudio'
import DeferRender from '../components/DeferRender'
import { lazyPage } from '../utils/lazyPage'
import { whenIdle } from '../utils/idle'
import { initialAyahCount, nextAyahCount, needsFullRender } from '../components/quran/ayahWindow'
import { createPlaceSaver, placeUrl } from '../components/quran/readingPlace'
import { OVERLAY_KEY } from '../utils/useBackToClose'
import AyahJump from '../components/quran/AyahJump'
import { previewWords } from '../components/quran/ayahPicker'
import { quranEncOptions, quranEncUrl, readTranslationChoices, translationFor, saveTranslationChoice, fetchQuranEncSura, fetchQuranEncMeta, quranEncEntry } from '../utils/quranEnc'
import { diffPartners, diffWords } from '../utils/wordDiff'
// Paralel tərcümə: seçim yaddaşı (kiçik); seçici, yükləyici və stillər — tənbəl komponentdə
import { readParallel, writeParallel, defaultKeys } from '../utils/quranParallel'
import { readTajweedOn, writeTajweedOn } from '../utils/tajweed'
// Yazı seçimi (Osmani / Hind-Pakistan): yaddaş və məlumat yükləyicisi kiçikdir; şrift, stillər və qeyd — tənbəl hissədə
import { readQuranScript, writeQuranScript, indopakSupported, fetchIndopak, DEFAULT_SCRIPT } from '../utils/quranScript'
import '../styles/QuranPage.css'
import EmptyState from '../components/ornament/EmptyState'
import { pickUi } from '../utils/uiText'
import { WORDS_PER_MIN, MINUTE_CHOICES } from '../utils/readingPace'
import { holdHeaderFor } from '../hooks/useScrollDirection'

// 5 dilli sahə: { az, en, … } → cari dil ('' — qəsdən boş, məs. ərəbcədə məna təkrarlanmır)
const pk = (o, lang) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] !== undefined ? o[lang] : o.az)) || ''
// API siyahısı hələ yoxdursa surənin adı (yerli cədvəl / mushaf indeksi)
function staticSurahName(n, lang) {
  if (lang === 'ar') return SURAH_TABLE[n - 1]?.[4] || String(n)
  return getSurahLocal(n, lang)?.name || (lang === 'az' && SURAH_AZ[n] ? SURAH_AZ[n].name : SURAH_TABLE[n - 1]?.[5]) || String(n)
}

// Hər dilin ÖZ tərcümə nəşri. Nəşr alınmasa başqa dilə (ingilis/türk)
// DÜŞMÜRÜK — dürüst xəta + "Yenidən cəhd et" göstərilir.
// Əlavə dillər (/id/quran…) — src/seo/langs.js-dəki rəsmi nəşr; interfeys
// orada ingiliscədir (lang = 'en'), tərcümə isə URL-in dilindədir (tlang)
const EDITION_MAP = { az:'az.mammadaliyev', en:'en.asad', ru:'ru.kuliev', ar:'ar.muyassar', tr:'tr.diyanet',
  // QuranEnc dilləri (qe) — əsas nəşr ingiliscədir, amma onun mətni göstərilmir:
  // tərcümə QuranEnc-dən gəlir (aşağıda transKey məcburidir)
  ...Object.fromEntries(EXTRA_CODES.map(c => [c, EXTRA_LANGS[c].quran || 'en.asad'])) }
// Siyahıda "54 ayə" sətir sonunda bölünməsin ("54" / "ayə") — rəqəm ilə vahid arasında bölünməz boşluq
const ayahNb = (n, lang) => ayahCountText(n, lang).replace(/ /g, '\u00a0')

/** Nəşrin ayə mətni göstəriş üçün (fars nəşrində [[…]] lüğət qeydləri ayrılır). */
const trText = (text, lang) => (EXTRA_LANGS[lang]?.notes ? stripTranslationNotes(text) : (text || ''))

// Standart nəşrin (EDITION_MAP) tərcüməçisi — tərcümə seçicisində və mənbə sətrində
const DEFAULT_TRANSLATOR = { az:'Vasim Məmmədəliyev və Ziya Bünyadov', en:'Muhammad Asad', ru:'Эльмир Кулиев', ar:'التفسير الميسر', tr:'Diyanet İşleri Başkanlığı' }

// QuranEnc.com tərcümə seçicisi (utils/quranEnc.js)
const QE_LABELS = {
  az: { label:'Tərcümə', def:'standart', group:'QuranEnc.com — yoxlanılmış tərcümələr', source:'Mənbə', version:'versiya', updated:'yenilənib', loading:'Tərcümə yüklənir…', failed:'QuranEnc tərcüməsi yüklənmədi — standart tərcümə göstərilir.', notes:'Haşiyələr' },
  en: { label:'Translation', def:'default', group:'QuranEnc.com — reviewed translations', source:'Source', version:'version', updated:'updated', loading:'Loading translation…', failed:'The QuranEnc translation could not be loaded — showing the default translation.', notes:'Footnotes' },
  ru: { label:'Перевод', def:'по умолчанию', group:'QuranEnc.com — проверенные переводы', source:'Источник', version:'версия', updated:'обновлено', loading:'Загрузка перевода…', failed:'Не удалось загрузить перевод QuranEnc — показан перевод по умолчанию.', notes:'Примечания' }, // lang-ok[QuranEnc]: saytın adı (brend)
  ar: { label:'التفسير', def:'الافتراضي', group:'QuranEnc.com — تراجم وتفاسير محكَّمة', source:'المصدر', version:'الإصدار', updated:'آخر تحديث', loading:'جارٍ تحميل التفسير…', failed:'تعذّر تحميل التفسير من QuranEnc — يُعرض التفسير الافتراضي.', notes:'الحواشي' }, // lang-ok[QuranEnc]: saytın adı (brend)
  tr: { label:'Meal', def:'varsayılan', group:'QuranEnc.com — incelenmiş mealler', source:'Kaynak', version:'sürüm', updated:'güncellendi', loading:'Meal yükleniyor…', failed:'QuranEnc meali yüklenemedi — varsayılan meal gösteriliyor.', notes:'Dipnotlar' }, // lang-ok[QuranEnc]: saytın adı (brend)
}

// v6.0: iki tərcümə yan-yana (müqayisə) — ikinci seçici
const CMP_LABELS = {
  az: { label: 'Müqayisə et', off: '— yoxdur —', hint: 'İkinci tərcümədə birincidən fərqli sözlər rənglə göstərilir.' },
  en: { label: 'Compare with', off: '— none —', hint: 'Words in the second translation that differ from the first are highlighted.' },
  ru: { label: 'Сравнить с', off: '— нет —', hint: 'Слова второго перевода, отличающиеся от первого, выделены цветом.' },
  ar: { label: 'قارن مع', off: '— لا شيء —', hint: 'الكلمات المختلفة في الترجمة الثانية مظلَّلة.' },
  tr: { label: 'Karşılaştır', off: '— yok —', hint: 'İkinci mealde birinciden farklı kelimeler renkle gösterilir.' },
}
// Paralel tərcümə rejimi (components/quran/ParallelTranslations — lazy): düymə səhifədədir
const PAR_LABELS = {
  az: { toggle: 'Paralel', hint: 'Ərəb mətni və 2–3 tərcümə yan-yana sütunlarda' }, // lang-ok[Paralel]: azərbaycanca da «paralel» (ingiliscə parallel)
  en: { toggle: 'Parallel', hint: 'Arabic text and 2–3 translations side by side in columns' },
  ru: { toggle: 'Параллельно', hint: 'Арабский текст и 2–3 перевода рядом, в колонках' },
  ar: { toggle: 'متوازٍ', hint: 'النص العربي وترجمتان أو ثلاث جنبًا إلى جنب في أعمدة' },
  tr: { toggle: 'Paralel', hint: 'Arapça metin ve 2–3 meal yan yana sütunlarda' },
}
const CMP_KEY = 'quran_compare'
const readCompare = () => { try { const v = JSON.parse(localStorage.getItem(CMP_KEY)); return v && typeof v === 'object' ? v : {} } catch { return {} } }

const RETRY_LABELS = {
  az: { msg:'Surə yüklənmədi. İnternet bağlantısını yoxlayın.', listMsg:'Surələrin siyahısı yüklənmədi. İnternet bağlantısını yoxlayın.', retry:'Yenidən cəhd et' },
  en: { msg:'The surah could not be loaded. Please check your connection.', listMsg:'The list of surahs could not be loaded. Please check your connection.', retry:'Try again' },
  ru: { msg:'Не удалось загрузить суру. Проверьте подключение к интернету.', listMsg:'Не удалось загрузить список сур. Проверьте подключение к интернету.', retry:'Повторить' },
  ar: { msg:'تعذّر تحميل السورة. تحقّق من الاتصال بالإنترنت.', listMsg:'تعذّر تحميل قائمة السور. تحقّق من الاتصال بالإنترنت.', retry:'أعد المحاولة' },
  tr: { msg:'Sure yüklenemedi. İnternet bağlantınızı kontrol edin.', listMsg:'Sure listesi yüklenemedi. İnternet bağlantınızı kontrol edin.', retry:'Tekrar dene' },
}

const SEARCH_LABELS = {
  az: { surahSearch: 'Surə axtar', verseSearch: 'Ayə axtar', searching: 'Axtarılır...', noResults: 'Nəticə tapılmadı', searchError: 'Axtarış alınmadı. İnternet bağlantısını yoxlayın.', result: 'nəticə', minChars: 'Axtarmaq üçün ən azı 3 hərf yazın', mode: 'Axtarış növü', place: 'Nazil olma yeri' },
  en: { surahSearch: 'Search surahs', verseSearch: 'Search verses', searching: 'Searching...', noResults: 'No results found', searchError: 'The search failed. Please check your connection.', result: 'results', minChars: 'Type at least 3 letters to search', mode: 'Search type', place: 'Place of revelation' },
  ru: { surahSearch: 'Поиск сур', verseSearch: 'Поиск аятов', searching: 'Поиск...', noResults: 'Ничего не найдено', searchError: 'Поиск не удался. Проверьте подключение к интернету.', result: 'результатов', minChars: 'Введите не менее 3 букв для поиска', mode: 'Тип поиска', place: 'Место ниспослания' },
  ar: { surahSearch: 'بحث السور', verseSearch: 'بحث الآيات', searching: 'جارٍ البحث...', noResults: 'لا نتائج', searchError: 'تعذّر البحث. تحقّق من الاتصال بالإنترنت.', result: 'نتائج', minChars: 'اكتب ثلاثة أحرف على الأقل للبحث', mode: 'نوع البحث', place: 'مكان النزول' },
  tr: { surahSearch: 'Sure ara', verseSearch: 'Ayet ara', searching: 'Aranıyor...', noResults: 'Sonuç bulunamadı', searchError: 'Arama yapılamadı. İnternet bağlantınızı kontrol edin.', result: 'sonuç', minChars: 'Aramak için en az 3 harf yazın', mode: 'Arama türü', place: 'İniş yeri' },
}

const BOOKMARK_LABELS = {
  az: 'Oxumağa davam et',
  en: 'Continue reading',
  ru: 'Продолжить чтение',
  ar: 'أكمل القراءة',
  tr: 'Okumaya devam et'
}

// v3.2: görünüş tabları (surələr / cüzlər / saxlanılan ayələr), sıralama,
// ayəni saxla / paylaş, əzbər rejimi, günün ayəsi
const V32_LABELS = {
  az: {
    views:'Görünüş', surahs:'Surələr', juz:'Cüzlər', saved:'Saxlanılanlar',
    sort:'Sıralama', sortMushaf:'Mushaf sırası', sortShort:'Əvvəlcə qısa', sortLong:'Əvvəlcə uzun', sortRev:'Nazil olma sırası',
    read:'Oxunub', save:'Ayəni saxla', unsave:'Saxlanılanlardan çıxar', remove:'Sil',
    share:'Paylaş', copied:'Kopyalandı',
    zen:'Zen', zenHint:'Tam ekranda ayə-ayə dinlə', memorize:'Əzbər rejimi', memorizeHint:'Ərəb mətni gizlədilib — yoxlamaq üçün «Göstər» düyməsini basın.', reveal:'Göstər', hide:'Gizlət',
    savedEmpty:'Hələ ayə saxlamamısınız. Oxuyucuda ayənin yanındakı əlfəcin düyməsini basın — ayə burada görünəcək.',
    savedNote:'Yalnız bu cihazda saxlanılır.',
    votd:'Günün ayəsi', votdOpen:'Surədə aç', votdNote:'Hər gün başqa ayə',
    juzFrom:'Başlayır', juzTo:'Bitir', surahsN: n => `${n} surə`, ayahsN: n => `${n} ayə`, pageN: n => `${azOrdinal(n)} səhifədən`,
    openJuz:'Cüzü oxu',
  },
  en: {
    views:'View', surahs:'Surahs', juz:'Juz', saved:'Saved',
    sort:'Sort', sortMushaf:'Mushaf order', sortShort:'Shortest first', sortLong:'Longest first', sortRev:'Order of revelation',
    read:'Read', save:'Save verse', unsave:'Remove from saved', remove:'Remove',
    share:'Share', copied:'Copied',
    zen:'Zen', zenHint:'Listen verse by verse in full screen', memorize:'Memorise mode', memorizeHint:'The Arabic text is hidden — press “Show” to check yourself.', reveal:'Show', hide:'Hide',
    savedEmpty:'You have not saved any verses yet. In the reader, press the bookmark button next to a verse and it will appear here.',
    savedNote:'Stored on this device only.',
    votd:'Verse of the day', votdOpen:'Open in surah', votdNote:'A different verse every day',
    juzFrom:'Starts', juzTo:'Ends', surahsN: n => (n === 1 ? '1 surah' : `${n} surahs`), ayahsN: n => `${n} verses`, pageN: n => `from page ${n}`,
    openJuz:'Read this juz',
  },
  ru: {
    views:'Вид', surahs:'Суры', juz:'Джузы', saved:'Сохранённые',
    sort:'Сортировка', sortMushaf:'Порядок мусхафа', sortShort:'Сначала короткие', sortLong:'Сначала длинные', sortRev:'Порядок ниспослания',
    read:'Прочитано', save:'Сохранить аят', unsave:'Убрать из сохранённых', remove:'Удалить',
    share:'Поделиться', copied:'Скопировано',
    zen:'Дзен', zenHint:'Слушать по аятам на весь экран', memorize:'Режим заучивания', memorizeHint:'Арабский текст скрыт — нажмите «Показать», чтобы проверить себя.', reveal:'Показать', hide:'Скрыть',
    savedEmpty:'Вы ещё не сохранили ни одного аята. В читалке нажмите кнопку закладки рядом с аятом — он появится здесь.',
    savedNote:'Хранится только на этом устройстве.',
    votd:'Аят дня', votdOpen:'Открыть в суре', votdNote:'Каждый день новый аят',
    juzFrom:'Начало', juzTo:'Конец', surahsN: n => `сур: ${n}`, ayahsN: n => `аятов: ${n}`, pageN: n => `со страницы ${n}`,
    openJuz:'Читать джуз',
  },
  ar: {
    views:'العرض', surahs:'السور', juz:'الأجزاء', saved:'المحفوظات',
    sort:'الترتيب', sortMushaf:'ترتيب المصحف', sortShort:'الأقصر أولًا', sortLong:'الأطول أولًا', sortRev:'ترتيب النزول',
    read:'مقروءة', save:'احفظ الآية', unsave:'أزل من المحفوظات', remove:'حذف',
    share:'مشاركة', copied:'نُسخ',
    zen:'وضع التأمل', zenHint:'استمع آية آية بملء الشاشة', memorize:'وضع الحفظ', memorizeHint:'النص العربي مخفي — اضغط «أظهر» لتختبر نفسك.', reveal:'أظهر', hide:'أخفِ',
    savedEmpty:'لم تحفظ أي آية بعد. في القارئ اضغط زر العلامة بجانب الآية فتظهر هنا.',
    savedNote:'تُحفظ على هذا الجهاز فقط.',
    votd:'آية اليوم', votdOpen:'افتح في السورة', votdNote:'آية مختلفة كل يوم',
    juzFrom:'البداية', juzTo:'النهاية', surahsN: n => `${n} سورة`, ayahsN: n => `${n} آية`, pageN: n => `من الصفحة ${n}`,
    openJuz:'اقرأ الجزء',
  },
  tr: {
    views:'Görünüm', surahs:'Sureler', juz:'Cüzler', saved:'Kaydedilenler',
    sort:'Sıralama', sortMushaf:'Mushaf sırası', sortShort:'Önce kısa', sortLong:'Önce uzun', sortRev:'İniş sırası',
    read:'Okundu', save:'Ayeti kaydet', unsave:'Kaydedilenlerden çıkar', remove:'Sil',
    share:'Paylaş', copied:'Kopyalandı',
    zen:'Zen', zenHint:'Tam ekranda ayet ayet dinle', memorize:'Ezber modu', memorizeHint:'Arapça metin gizlendi — kendinizi kontrol etmek için «Göster» düğmesine basın.', reveal:'Göster', hide:'Gizle',
    savedEmpty:'Henüz ayet kaydetmediniz. Okuyucuda ayetin yanındaki yer imi düğmesine basın — ayet burada görünecek.',
    savedNote:'Yalnızca bu cihazda saklanır.',
    votd:'Günün ayeti', votdOpen:'Surede aç', votdNote:'Her gün başka bir ayet',
    juzFrom:'Başlangıç', juzTo:'Bitiş', surahsN: n => `${n} sure`, ayahsN: n => `${n} ayet`, pageN: n => `${n}. sayfadan`,
    openJuz:'Cüzü oku',
  },
}

// ── Saxlanılan ayələr: [{ s, a, t }] (ən yenisi əvvəldə) ──
const SAVED_KEY = 'quran_saved_ayahs'
function readSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_KEY))
    if (!Array.isArray(v)) return []
    return v.filter(x => x && Number.isInteger(x.s) && x.s >= 1 && x.s <= 114 && Number.isInteger(x.a) && x.a >= 1)
  } catch { return [] }
}
function writeSaved(list) {
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)) } catch { /* yaddaş bağlıdır */ }
}

// Günün ayəsi: yerli tarixdən sabit seçim (bütün gün eyni ayə), 1…6236
function verseOfDayNumber() {
  const now = new Date()
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
  return ((day * 7919) % 6236) + 1
}
// Günün ayəsi — ərəb mətni (ar.alafasy) + cari dilin öz nəşri (ərəbcədə yalnız mətn).
// Alınmasa kart heç görünmür (sakit uğursuzluq — əsas siyahıya mane olmur)
function useVerseOfDay(lang) {
  const [v, setV] = useState(null)
  useEffect(() => {
    const edition = EDITION_MAP[lang]
    if (!edition) return undefined
    const ctrl = new AbortController()
    const g = verseOfDayNumber()
    const eds = lang === 'ar' ? 'ar.alafasy' : `ar.alafasy,${edition}`
    setV(null)
    fetchJSON(`https://api.alquran.cloud/v1/ayah/${g}/editions/${eds}`, ctrl.signal)
      .then(d => {
        if (ctrl.signal.aborted) return
        const [ar, tr] = Array.isArray(d?.data) ? d.data : []
        if (!ar?.text || !ar.surah?.number) return
        if (lang !== 'ar' && tr?.edition?.identifier !== edition) return
        // QuranEnc dilində (qe) günün ayəsi tərcüməsiz — ingiliscə nəşr başqa dilin səhifəsinə düşməsin
        setV({ s: ar.surah.number, a: ar.numberInSurah, ar: displayAyah(ar.text, ar.surah.number, ar.numberInSurah - 1), tr: lang === 'ar' || EXTRA_LANGS[lang]?.qe ? '' : trText(tr?.text, lang) })
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [lang])
  return v
}

// "Ayəyə keç" idarəsi (oxuyucunun panelində) və ayə nömrəsinin linki
const VIEW_LABELS = {
  az: { view: 'Görünüş', more: 'Kəşf et' }, en: { view: 'Display', more: 'Discover' }, ru: { view: 'Вид', more: 'Обзор' }, ar: { view: 'العرض', more: 'اكتشف' }, tr: { view: 'Görünüm', more: 'Keşfet' },
}
const JUMP_LABELS = {
  az: { jump:'Ayəyə keç', field:'Ayənin nömrəsi', go:'Keç', pick:'Və ya siyahıdan seçin', link:'Bu ayənin linki', range: n => `1 ilə ${n} arasında rəqəm yazın`,
    list:'Ayələr', show:'Ayələrin siyahısını aç', hide:'Ayələrin siyahısını bağla', count: n => `Uyğun ayə sayı: ${n}` },
  en: { jump:'Go to verse', field:'Verse number', go:'Go', pick:'Or pick from the list', link:'Link to this verse', range: n => `Enter a number from 1 to ${n}`,
    list:'Verses', show:'Open the list of verses', hide:'Close the list of verses', count: n => `Matching verses: ${n}` },
  ru: { jump:'Перейти к аяту', field:'Номер аята', go:'Перейти', pick:'Или выберите из списка', link:'Ссылка на этот аят', range: n => `Введите число от 1 до ${n}`,
    list:'Аяты', show:'Открыть список аятов', hide:'Закрыть список аятов', count: n => `Подходящих аятов: ${n}` },
  ar: { jump:'انتقل إلى آية', field:'رقم الآية', go:'انتقل', pick:'أو اختر من القائمة', link:'رابط هذه الآية', range: n => `أدخل رقمًا من 1 إلى ${n}`,
    list:'الآيات', show:'افتح قائمة الآيات', hide:'أغلق قائمة الآيات', count: n => `عدد الآيات المطابقة: ${n}` },
  tr: { jump:'Ayete git', field:'Ayet numarası', go:'Git', pick:'Ya da listeden seçin', link:'Bu ayetin bağlantısı', range: n => `1 ile ${n} arasında bir sayı yazın`,
    list:'Ayetler', show:'Ayet listesini aç', hide:'Ayet listesini kapat', count: n => `Eşleşen ayet sayısı: ${n}` },
}

// Azərbaycan dilində sıra şəkilçisi rəqəmin oxunuşuna görədir:
// 1-ci, 3-cü, 6-cı, 9-cu, 10-cu, 40-cı, 100-cü (ayə ən çox 286-dır)
const AZ_ONES = ['', 'ci', 'ci', 'cü', 'cü', 'ci', 'cı', 'ci', 'ci', 'cu']
const AZ_TENS = ['', 'cu', 'ci', 'cu', 'cı', 'ci', 'cı', 'ci', 'ci', 'cı']
function azOrdinal(n) {
  if (n % 10) return `${n}-${AZ_ONES[n % 10]}`
  if (n % 100) return `${n}-${AZ_TENS[(n % 100) / 10]}`
  return `${n}-cü`
}
// "50-ci ayə" / "verse 50" / "аят 50" / "الآية 50" / "50. ayet"
function ayahLabel(n, lang) {
  switch (lang) {
    case 'az': return `${azOrdinal(n)} ayə`
    case 'ru': return `аят ${n}`
    case 'ar': return `الآية ${n}`
    case 'tr': return `${n}. ayet`
    default:   return `verse ${n}`
  }
}
// "Bəqərə, 50-ci ayə" (ərəbcədə ərəb vergülü)
const placeLabel = (name, n, lang) => `${name}${lang === 'ar' ? '، ' : ', '}${ayahLabel(n, lang)}`
const capFirst = s => s.charAt(0).toLocaleUpperCase() + s.slice(1)

// ── Oxuma yeri (əlfəcin) ──
// Açar köhnədir: 'quran_bookmark' = { surah, name, time }. İndi ayah da
// yazılır (oxuduqca, ekranın yuxarısındakı ilk ayə). Köhnə yazıda ayah
// yoxdursa surə əvvəldən açılır — geriyə uyğundur. Mobil tətbiq eyni formadadır.
const BOOKMARK_KEY = 'quran_bookmark'
function readBookmark() {
  try {
    const bm = JSON.parse(localStorage.getItem(BOOKMARK_KEY))
    const surah = Number(bm?.surah)
    if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null
    const ayah = Number(bm.ayah)
    return { ...bm, surah, ayah: Number.isInteger(ayah) && ayah > 1 ? ayah : undefined }
  } catch { return null }
}
function writeBookmark(bm) {
  try { localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bm)) } catch { /* yaddaş bağlıdır */ }
}

// ── Ünvan: /quran/2-al-baqara?a=90 ──
// Surə yolun özündədir (src/seo/routes.js → DETAILS.quran): hər surənin
// indekslənən, prerender olunmuş öz səhifəsi var. a = ayə (≥ 1; surə
// yüklənəndə sıxılır) — query-də qalır, canonical-a təsir etmir.
// Köhnə /quran?s=2&a=90 linklərini App.jsx yeni ünvana replace ilə çevirir.
function readLoc(pathname, search) {
  const { key, param } = parsePath(pathname)
  const s = key === 'quran' && param ? param : null
  if (!s) return { s: null, a: null }
  const a = Number(new URLSearchParams(search || '').get('a'))
  return { s, a: Number.isInteger(a) && a >= 1 ? a : null }
}
const searchFor = (a) => (a ? `?a=${a}` : '')

const prefersReducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}
// Yazı sahəsindədirsə qısayol işləmir (Header.jsx-dəki "/" ilə eyni qayda)
const isTyping = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

// Ərəb mətninin miqyası (A− / A+): 0.8…1.5, addım 0.1 — yadda qalır
const FONT_KEY = 'quran_font_scale'
const FONT_MIN = 0.8
const FONT_MAX = 1.5
const stepFont = (f, d) => Math.round(Math.min(FONT_MAX, Math.max(FONT_MIN, f + d * 0.1)) * 10) / 10
function readFontScale() {
  try {
    const v = Number(localStorage.getItem(FONT_KEY))
    return v >= FONT_MIN && v <= FONT_MAX ? v : 1
  } catch { return 1 }
}

const TAFSIR_LABELS = {
  az: 'Təfsir',
  en: 'Tafsir',
  ru: 'Тафсир',
  ar: 'تفسير',
  tr: 'Tefsir',
}

// Ayənin səs düyməsi (ekran oxuyucusu üçün; əvvəl yalnız ▶ işarəsi idi)
const PLAY_LABELS = {
  az: { play:'Ayəni dinlə', pause:'Dayandır' },
  en: { play:'Listen to the verse', pause:'Pause' },
  ru: { play:'Слушать аят', pause:'Пауза' },
  ar: { play:'استمع إلى الآية', pause:'إيقاف مؤقت' },
  tr: { play:'Ayeti dinle', pause:'Duraklat' },
}

// Oynat / fasilə ikonları — SVG: telefonda ⏸ simvolu rəngli emoji kimi çıxırdı
function PlayIcon({ playing }) {
  return playing ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/>
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/>
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4C8.9 4.3 8 4.8 8 5.6z" fill="currentColor"/>
    </svg>
  )
}

// Yüklənmə skeletləri (telefonda spinner əvəzinə — məzmunun formasını göstərir).
// Kompüterdə köhnə spinner qalır (CSS ilə seçilir).
function ReaderSkeleton({ label }) {
  return (
    <div className="q-skel q-skel-reader" role="status" aria-label={label}>
      <div className="skeleton q-skel-head" />
      <div className="skeleton q-skel-basmala" />
      {[0, 1, 2, 3].map(i => (
        <div key={i} className="q-skel-ayah">
          <span className="skeleton skeleton--circle q-skel-num" />
          <span className="skeleton skeleton--text q-skel-line" />
          <span className="skeleton skeleton--text q-skel-line q-skel-line--short" />
        </div>
      ))}
    </div>
  )
}

// Boş / xəta vəziyyəti — ikon kafeli + mətn (+ istəyə görə düymə).
// Əvvəl "📖" emojisi və boz mətn idi.
function QEmpty({ icon = 'quran', bad = false, children, action }) {
  return (
    <div className={`qp-empty${bad ? ' qp-empty--bad' : ''}`} role={bad ? 'alert' : 'status'}>
      <span className="ui-icon-tile ui-icon-tile--lg qp-empty__icon" aria-hidden="true"><Icon name={icon} /></span>
      <p className="qp-empty__text">{children}</p>
      {action}
    </div>
  )
}

function ListSkeleton({ label }) {
  return (
    <div className="q-skel q-skel-list" role="status" aria-label={label}>
      {[0, 1, 2, 3, 4, 5, 6].map(i => (
        <div key={i} className="q-skel-row">
          <span className="skeleton q-skel-tile" />
          <span className="q-skel-body">
            <span className="skeleton skeleton--text q-skel-title" />
            <span className="skeleton skeleton--text q-skel-sub" />
          </span>
        </div>
      ))}
    </div>
  )
}

// Oxuma statistikası zolağının yazıları
const STATS_LABELS = {
  az: { reads:'Oxuma', surahs:'Surə', streak:'Gün ardıcıl', most:'Ən çox oxunan' },
  en: { reads:'Reads', surahs:'Surahs', streak:'Day streak', most:'Most read' },
  ru: { reads:'Чтений', surahs:'Сур', streak:'Дней подряд', most:'Самая читаемая' },
  ar: { reads:'قراءات', surahs:'سور', streak:'أيام متتالية', most:'الأكثر قراءة' },
  tr: { reads:'Okuma', surahs:'Sure', streak:'Gün seri', most:'En çok okunan' },
}

// Şrift düymələri (A− / A+) üçün ekran oxuyucusu yazısı
const FONT_LABELS = {
  az: { smaller:'Yazını kiçilt', larger:'Yazını böyüt' },
  en: { smaller:'Smaller text', larger:'Larger text' },
  ru: { smaller:'Уменьшить шрифт', larger:'Увеличить шрифт' },
  ar: { smaller:'تصغير الخط', larger:'تكبير الخط' },
  tr: { smaller:'Yazıyı küçült', larger:'Yazıyı büyüt' },
}

// Nazil olma yeri. i18n-dəki t.meccan / t.medinan süzgəc düymələri üçündür
// (rus dilində cəm: "Мекканские") — surənin özü üçün tək forma lazımdır.
const REVELATION = {
  az: { Meccan:'Məkki', Medinan:'Mədəni' },
  en: { Meccan:'Meccan', Medinan:'Medinan' },
  ru: { Meccan:'Мекканская', Medinan:'Мединская' },
  ar: { Meccan:'مكية', Medinan:'مدنية' },
  tr: { Meccan:'Mekki', Medinan:'Medeni' },
}
const revelationLabel = (type, lang) => (pickUi(REVELATION, lang, 'en'))[type] || type
// "Nazil olma sırası" ilə düzüləndə kartda sıra nömrəsi + cədvəlin statusu (SurahInfographic-dəki qeydlə eyni)
const REV_SORT = {
  az: { revN: (n) => `Nazil olma sırası: ${n}`, note: 'Nazil olma sırası — məşhur cədvəl (Quran.com); alimlərin ictihadıdır, qəti deyil.' },
  en: { revN: (n) => `Revealed #${n}`, note: 'Order of revelation — the well-known table (Quran.com); a scholarly estimate, not definitive.' },
  // lang-ok[Quran]: mənbə adı (Quran.com)
  ru: { revN: (n) => `Порядок ниспослания: ${n}`, note: 'Порядок ниспослания — известная таблица (Quran.com); это иджтихад учёных, а не точные данные.' },
  // lang-ok[Quran]: mənbə adı (Quran.com)
  ar: { revN: (n) => `ترتيب النزول: ${n}`, note: 'ترتيب النزول — الجدول المشهور (Quran.com)؛ اجتهاد من العلماء وليس قطعيًا.' },
  // lang-ok[Quran]: mənbə adı (Quran.com)
  tr: { revN: (n) => `İniş sırası: ${n}`, note: 'İniş sırası — meşhur tablo (Quran.com); âlimlerin ictihadıdır, kesin değildir.' },
}

// «Neçə dəqiqəniz var?» — təxmini oxu müddəti ilə süzgəc (utils/surahMinutes; sürət — utils/readingPace)
const TIME_LABELS = {
  az: { ask: 'Neçə dəqiqəniz var?', all: 'Bütün surələr', n: (n) => `${n} dəqiqə`, approx: (n) => `≈ ${n} dəq`, note: (w) => `Müddət təxminidir: sakit oxu, dəqiqədə təxminən ${w} söz. Vaxtınıza ən yaxın surələr əvvəl gəlir.` },
  en: { ask: 'How many minutes do you have?', all: 'All surahs', n: (n) => `${n} minutes`, approx: (n) => `≈ ${n} min`, note: (w) => `Times are approximate: calm reading at about ${w} words a minute. The surahs closest to your time come first.` },
  ru: { ask: 'Сколько у вас минут?', all: 'Все суры', n: (n) => (n === 2 ? '2 минуты' : `${n} минут`), approx: (n) => `≈ ${n} мин`, note: (w) => `Время приблизительное: спокойное чтение, около ${w} слов в минуту. Первыми идут суры, самые близкие к вашему времени.` },
  ar: { ask: 'كم دقيقة لديك؟', all: 'كل السور', n: (n) => (n === 2 ? 'دقيقتان' : `${n} دقائق`), approx: (n) => `≈ ${n} د`, note: (w) => `الوقت تقريبي: قراءة هادئة بنحو ${w} كلمة في الدقيقة. السور الأقرب إلى وقتك تأتي أولًا.` },
  tr: { ask: 'Kaç dakikanız var?', all: 'Bütün sureler', n: (n) => `${n} dakika`, approx: (n) => `≈ ${n} dk`, note: (w) => `Süre yaklaşıktır: sakin okuma, dakikada yaklaşık ${w} kelime. Vaktinize en yakın sureler önce gelir.` },
}

// ── Surənin adı və mənası cari dildə ──
// az/ru/tr: yerli yazılış (surahNamesAz.js — SURAH_AZ/RU/TR); ar: API-dəki
// ərəb adı, "سُورَةُ" sözü olmadan; en: API-nin transliterasiyası və mənası.
// (Əvvəl ru/tr-də ingiliscə məna — "The Opening" — görünürdü.)
const stripSurahWord = name => String(name || '').replace(/^سُورَةُ\s+/, '')
function surahTitle(s, lang) {
  if (!s) return ''
  const local = getSurahLocal(s.number, lang)
  if (local) return local.name
  if (lang === 'ar') return stripSurahWord(s.name)
  return s.englishName
}
function surahMeaning(s, lang) {
  if (!s || lang === 'ar') return ''
  const local = getSurahLocal(s.number, lang)
  if (local) return local.meaning
  return lang === 'en' ? s.englishNameTranslation : ''
}

// i18n sətirlərində ox mətnin içindədir ("← Geri", "Növbəti →"). Oxu atıb
// ayrıca .qm-dir-arrow ilə veririk — ərəbcədə (RTL) avtomatik güzgülənir.
const stripArrows = s => String(s || '').replace(/[←→]/g, '').trim()
// Ox ikonu: irəli — ərəbcədə güzgülənir (ui-flip-rtl); geri — əksinə (.qp-arrow--back)
function DirArrow({ back = false }) {
  return <Icon name="arrow" size={16} className={back ? 'qp-arrow qp-arrow--back' : 'qp-arrow ui-flip-rtl'} />
}

// Bəsmələ və BOM qaydası — utils/quranText.js (statik SEO səhifələri də
// eyni qaydanı işlədir: scripts/prerender.mjs)

// Şəbəkə sorğusu vaxt limiti ilə: API cavab verməsə (asılı qalan bağlantı)
// yükləmə əbədi fırlanmasın — 15 san. sonra xəta + "Yenidən cəhd et"
const FETCH_TIMEOUT = 15000
function fetchJSON(url, signal) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT)
  const onAbort = () => ctrl.abort()
  signal?.addEventListener('abort', onAbort)
  return fetch(url, { signal: ctrl.signal })
    .then(r => r.json())
    .finally(() => { clearTimeout(timer); signal?.removeEventListener('abort', onAbort) })
}

function useQuranList(attempt = 0) {
  const [surahs,  setSurahs]  = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  useEffect(() => {
    setLoading(true); setError(null)
    fetchJSON('https://api.alquran.cloud/v1/surah')
      // Cavab gözlənilən formada deyilsə — xəta (əvvəl surahs = undefined
      // olurdu və .filter səhifəni çökdürürdü)
      .then(d => { if (!Array.isArray(d?.data)) throw new Error('bad-response'); setSurahs(d.data) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [attempt])
  return { surahs, loading, error }
}

function useSurah(num, lang, attempt = 0) {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)
  const edition = EDITION_MAP[lang]
  useEffect(() => {
    // Oxuyucu bağlandı — köhnə cavab qalmasın (eyni surə təkrar açılanda
    // yenisi gələnə qədər "hazır" sayılmasın)
    if (!num) { setData(null); setError(null); setLoading(false); return }
    if (!edition) { setError('no-edition'); return }
    // Tez-tez "Növbəti" basılanda köhnə cavab yenisinin üstünə yazılmasın
    let cancelled = false
    setLoading(true); setData(null); setError(null)
    const eds = lang === 'ar' ? 'ar.alafasy,ar.muyassar' : `ar.alafasy,${edition}`
    // CLS: başlıq altındakı tənbəl hissələrin chunk-ları ilə PARALEL — surə onlarla bir kadrda
    // commit olunur (bax warmReader). Chunk xətası surəni saxlamır (hissə öz Suspense-i ilə gəlir).
    Promise.all([
      fetchJSON(`https://api.alquran.cloud/v1/surah/${num}/editions/${eds}`),
      warmReader().catch(() => {})
    ])
      .then(([d]) => {
        if (cancelled) return
        const [arabic, trans] = Array.isArray(d?.data) ? d.data : []
        // Tərcümə məhz seçilmiş dilin nəşrindən gəlməlidir; gəlmədisə xəta
        if (!arabic?.ayahs || trans?.edition?.identifier !== edition || trans.ayahs?.length !== arabic.ayahs.length) {
          throw new Error('edition-unavailable')
        }
        // PERFORMANS (TBT): uzun surənin (Bəqərə — 286 kart) ilk render-i
        // keçid kimi — React işi ~5 ms-lik hissələrə bölür, arada brauzer
        // girişə cavab verir (əvvəl telefonda bir neçə yüz ms-lik tək tapşırıq idi)
        const verses = arabic.ayahs.map((v,i) => {
          return {
            n: v.numberInSurah,
            // BOM və 1-ci ayədəki təkrar Bəsmələ — utils/quranText.js
            ar: displayAyah(v.text, num, i),
            // Quranda ümumi ayə nömrəsi — səs faylının ünvanı ondan qurulur (utils/quranAudio.js)
            g: v.number,
            tr: trText(trans?.ayahs[i]?.text, lang),
            // v5.9: səcdə ayəsi — API-nin öz məlumatı (Mədinə mushafında 15 yer) → SajdahMoment
            sj: Boolean(v.sajda)
          }
        })
        startTransition(() => setData({ ...arabic, _key: `${num}|${lang}`, verses }))
      })
      .catch(e => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [num, lang, edition, attempt])
  // Yalnız istənilən surənin (və dilin) cavabını qaytar: oxuyucu bağlanıb eyni
  // surə yenidən açılanda köhnə cavab bir render "hazır" görünürdü — gözləyən
  // ayəyə keçid köhnə DOM-da edilib itirdi
  return { data: data && data._key === `${num}|${lang}` ? data : null, loading, error }
}

// QuranEnc yenilənmə tarixi (unix san.): az — "28.05.2025" (brauzerlərin çoxunda
// az lokalının ay adları yoxdur — "M05" çıxırdı), qalan dillər — qısa ay adı ilə
function qeDate(sec, lang) {
  const d = new Date(sec * 1000)
  if (lang === 'az') return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
  try { return d.toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' }) } catch { return d.toISOString().slice(0, 10) }
}

// QuranEnc tərcüməsi (seçilibsə): surənin hər ayəsi üçün { tr, fn }. Surə
// (standart nəşr) yükləndikdən sonra sorğulanır — ayə sayı ondan götürülür.
// Xəta → oxuyucu standart tərcüməni göstərir + kiçik bildiriş.
function useQuranEnc(key, num, total, lang) {
  const [state, setState] = useState({ id: '', rows: null, meta: null, error: false })
  const id = key && num && total ? `${key}|${num}|${total}` : ''
  useEffect(() => {
    if (!id) return undefined
    const ctrl = new AbortController()
    setState(s => (s.id === id ? s : { id, rows: null, meta: s.meta?.key === key ? s.meta : null, error: false }))
    Promise.all([fetchQuranEncSura(key, num, total, ctrl.signal), fetchQuranEncMeta(key, lang, ctrl.signal)])
      .then(([rows, meta]) => { if (!ctrl.signal.aborted) startTransition(() => setState({ id, rows, meta, error: false })) })
      .catch(() => { if (!ctrl.signal.aborted) setState({ id, rows: null, meta: null, error: true }) })
    return () => ctrl.abort()
  }, [id, key, num, total, lang])
  const cur = state.id === id && id ? state : null
  return { rows: cur?.rows || null, meta: cur?.meta || null, error: !!cur?.error, loading: !!id && !cur?.rows && !cur?.error }
}

// Səs səhifə səviyyəsindədir (useQuranPlayer — components/QuranPlayer.jsx): kartın
// düyməsi həmin ayədən ardıcıl dinləməni başladır / dayandırır. active — cari
// ayə (vurğu), playing — hazırda səslənir (ikon). memo: oxuduqca yer yadda saxlananda 286 kart təkrar çəkilməsin.
// flash — "Ayəyə keç"-dən sonra kartın qısa qızılı vurğusu (0 = yoxdur).
// Neçə ilk ayə kartı sürüşəndə görünmə animasiyası alır (bax AyahCard)
const REVEAL_CARDS = 8
// Təfsir paneli (components/TafsirPanel.jsx): bağlı kartda tafsirId = 0 —
// seçim dəyişəndə yalnız açıq kartlar yenidən çəkilir; panel yalnız açılanda render olunur
const KaraokeAyah = lazy(() => import('../components/quran/KaraokeAyah'))
// Surənin sonunda saytın öz YouTube videosu (varsa)
const SiteVideo = lazy(() => import('../components/media/SiteVideo'))
// v5.7: Zen — surə tam ekranda, ayə-ayə (səhifənin pleyeri ilə)
const QuranZen = lazy(() => import('../components/quran/QuranZen'))
const SajdahMoment = lazy(() => import('../components/quran/SajdahMoment'))
// «Tilavətin nəfəsi» — qarinin canlı səs gücü ilə oxunan ayənin işığı (yalnız CORS-lu səsdə, oxuyarkən)
const QuranBreath = lazy(() => import('../components/quran/QuranBreath'))
// Kartdakı səcdə nişanı (SajdahMoment-də də eyni sözlər)
const SAJDAH_BADGE = { az: 'Səcdə', en: 'Sajdah', ru: 'Саджда', ar: 'سجدة', tr: 'Secde' }
// v5.8: 3D Quran qalaktikası (three.js — yalnız bölməyə yaxınlaşanda)
const QuranGalaxy = lazy(() => import('../components/quran/QuranGalaxy'))
// lazyPage: chunk yüklənibsə Suspense-siz, sinxron render (React.lazy ilk render-də HƏMİŞƏ suspend edir)
const SurahRhythm = lazyPage(() => import('../components/quran/SurahRhythm'))
const SurahGlyph = lazyPage(() => import('../components/quran/viz/SurahGlyph'))
const SurahSpark = lazy(() => import('../components/quran/viz/SurahGlyph').then(m => ({ default: m.SurahSpark })))
const SurahInfographic = lazyPage(() => import('../components/quran/viz/SurahInfographic'))
// PERFORMANS (2026-11-29): oxuyucunun ilk ekranındakı tənbəl hissələr. Siyahıda boş vaxtda və
// karta basılan anda (pointerdown) əvvəlcədən yüklənir.
// CLS (2026-12-10, SEO nightly: /ar/quran/1-al-faatiha 0.15, /en/quran/36-yaseen > 0.1): birbaşa
// açılışda bu hissələr <Suspense fallback={null}> ilə surədən SONRA peyda olub ayələri aşağı
// itələyirdi. useSurah surəni yalnız bu Promise həll olandan sonra commit edir — oxuyucu bir
// kadrda, tam qurulur (tests/unit/quran-reader-cls.test.js).
let readerWarm = null
const warmReader = () => {
  if (!readerWarm) {
    readerWarm = Promise.all([SurahRhythm.preload(), SurahInfographic.preload(), SurahGlyph.preload()])
    readerWarm.catch(() => { readerWarm = null })
  }
  return readerWarm
}
const SurahNightSky = lazy(() => import('../components/quran/viz/SurahNightSky'))
// Şam işığı (gecə oxusu) — yalnız açılanda yüklənir
const CandleLight = lazy(() => import('../components/quran/CandleLight'))
// Surə atmosferi — yalnız səhnəsi olan surədə və seçim açıq olanda yüklənir
const SurahAtmosphere = lazy(() => import('../components/quran/SurahAtmosphere'))
const ATMOS_LABELS = {
  az: { label: 'Fon atmosferi', hint: 'Surənin adına uyğun sakit fon' },
  en: { label: 'Background atmosphere', hint: 'A quiet background matching the surah’s name' },
  ru: { label: 'Фоновая атмосфера', hint: 'Спокойный фон по названию суры' },
  ar: { label: 'أجواء الخلفية', hint: 'خلفية هادئة توافق اسم السورة' },
  tr: { label: 'Arka plan atmosferi', hint: 'Surenin adına uygun sakin arka plan' },
}
// v6.2: eyni ayə 5 qarinin səsində — söz-söz müqayisə (Quran.com söz vaxtları)
const ReciterCompare = lazy(() => import('../components/quran/ReciterCompare'))
// Paralel tərcümə: yalnız rejim açılanda yüklənir (adi oxuma yavaşlamır)
const loadParallel = () => import('../components/quran/ParallelTranslations')
const ParallelPanel = lazy(loadParallel)
const ParallelHead = lazy(() => loadParallel().then(m => ({ default: m.ParallelHead })))
// v6.3: Surələr şəhəri — 114 bina, nazil olma sırası ilə küçə (three.js)
const SurahCity3D = lazy(() => import('../components/quran/SurahCity3D'))
const QuranCity = lazy(() => import('../components/QuranCity'))
const ScriptLayers = lazy(() => import('../components/ScriptLayers'))
const QuranColors = lazy(() => import('../components/QuranColors'))
const QuranWater = lazy(() => import('../components/QuranWater'))
const QuranMosaic = lazy(() => import('../components/quran/QuranMosaic'))
// vB: ömürlük mozaika (oxunan ayələr) və xətm şəhadətnamələri
const QuranLifeMosaic = lazy(() => import('../components/quran/QuranLifeMosaic'))
const KhatmCertificates = lazy(() => import('../components/quran/KhatmCertificates'))
const MuqattaatMap = lazy(() => import('../components/quran/MuqattaatMap'))
const QuranNumbers = lazy(() => import('../components/numbers/QuranNumbers'))
// v7: sözə uzun basma menyusu (Məna · Kök · Dinlə · Qeyd · Paylaş) — ilk uzun basmada yüklənir
const loadWordMenu = () => import('../components/quran/WordMenu')
const WordMenu = lazy(loadWordMenu)
// Təcvid rəngləri (opt-in): sorğu, rəng açarı və stillər tənbəl hissədədir (components/quran/Tajweed)
const loadTajweed = () => import('../components/quran/Tajweed')
const TajweedLegend = lazy(loadTajweed)
// Hind-Pakistan (IndoPak) yazısı (opt-in): şrift, stillər və qeyd tənbəl hissədədir (components/quran/IndoPak)
const loadIndoPak = () => import('../components/quran/IndoPak')
const IndoPakNote = lazy(loadIndoPak)
const SCRIPT_LBL = {
  // lang-ok[Banqladeşdə]: ölkənin azərbaycanca adı (Banqladeş)
  az: { label: 'Yazı', uthmani: 'Osmani', indopak: 'Hind-Pakistan', hint: 'Hind-Pakistan yazısı Pakistan, Hindistan və Banqladeşdə oxucuların adət etdiyi yazıdır' },
  en: { label: 'Script', uthmani: 'Uthmani', indopak: 'IndoPak', hint: 'The IndoPak script is the one readers in Pakistan, India and Bangladesh are used to' },
  ru: { label: 'Письмо', uthmani: 'Усмани', indopak: 'Индо-пакистанское', hint: 'Индо-пакистанское письмо привычно читателям Пакистана, Индии и Бангладеш' },
  ar: { label: 'الرسم', uthmani: 'العثماني', indopak: 'الهندي الباكستاني', hint: 'الرسم الهندي الباكستاني هو الذي اعتاده القرّاء في باكستان والهند وبنغلاديش' },
  tr: { label: 'Yazı', uthmani: 'Osmanî', indopak: 'Hint-Pakistan', hint: 'Hint-Pakistan yazısı Pakistan, Hindistan ve Bangladeş’teki okuyucuların alışık olduğu yazıdır' },
}
const TAJ_LBL = {
  az: { label: 'Təcvid', hint: 'Təcvid qaydalarını rənglə göstər' },
  en: { label: 'Tajweed', hint: 'Show the tajweed rules in colour' },
  ru: { label: 'Таджвид', hint: 'Показать правила таджвида цветом' },
  ar: { label: 'التجويد', hint: 'إظهار أحكام التجويد بالألوان' },
  tr: { label: 'Tecvid', hint: 'Tecvid kurallarını renkli göster' },
}
// Təcvid seqmentləri → mətn düyünləri (rəngli hissə <span>; HTML yazılmır)
function TajweedSegs({ segs }) {
  return segs.map((x, i) => (x.c ? <span key={i} className={`tj tj-${x.c}`}>{x.t}</span> : <Fragment key={i}>{x.t}</Fragment>))
}
const WORD_MENU_LBL = { az: 'Söz menyusu', en: 'Word menu', ru: 'Меню слова', ar: 'قائمة الكلمة', tr: 'Kelime menüsü' }
const NOTE_LBL = { az: 'Qeyd', en: 'Note', ru: 'Заметка', ar: 'ملاحظة', tr: 'Not' }
const KARAOKE_LBL = { az: 'Sözbəsöz dinlə', en: 'Word by word', ru: 'Слушать по словам', tr: 'Kelime kelime dinle', ar: 'استمع كلمةً كلمة' }

// Seçib paylaş (components/SelectShare) üçün istinad: «Quran 2:255»
const CITE_Q = { az: 'Quran', en: 'Quran', ru: 'Коран', tr: 'Kur’an', ar: 'القرآن' }
/** Tərcümənin mətni olduğu kimi, digər tərcümədə olmayan sözlər işarəli (utils/wordDiff) */
const DiffText = memo(function DiffText({ a, b, lang }) {
  return diffWords(a, b, lang).map((x, i) => (x.same ? x.w : <mark key={i} className="ayah-cmp__d">{x.w}</mark>))
})

const AyahCard = memo(function AyahCard({ verse, surahNum, lang, trLang = lang, showTrans, showTafsir, tafsirLabel, playLabels, active, playing, flash, numLabel, linkLabel, onToggle, onNumber, tafsirOpen, tafsirId, onTafsirToggle, onTafsirChange, saved, shared, onSave, onShare, onKaraoke, xl, note, onWordMenu, parCols, parDiff, parSel, onParSel }) {
  const playLabel = playing ? playLabels.pause : playLabels.play
  const saveLabel = saved ? xl.unsave : xl.save
  // Əzbər rejimi: ərəb mətni CSS ilə bulanır; "Göstər" yalnız bu kartı açır.
  // Vəziyyət DOM atributundadır — 286 kart React ilə yenidən çəkilmir
  const toggleReveal = (e) => {
    const btn = e.currentTarget
    const card = btn.closest('.ayah-card')
    const open = !card.hasAttribute('data-revealed')
    card.toggleAttribute('data-revealed', open)
    btn.setAttribute('aria-pressed', String(open))
    btn.querySelector('.ayah-reveal__label').textContent = open ? xl.hide : xl.reveal
  }
  // Paralel rejim: sətrə toxunuş → bütün sütunlarda vurğu (düymə/keçid və mətn seçimi istisna)
  const onParClick = (e) => {
    if (e.target.closest?.('button, a, input, select, textarea, summary, label')) return
    const sel = typeof window !== 'undefined' && window.getSelection ? window.getSelection() : null
    if (sel && !sel.isCollapsed && String(sel).trim()) return
    onParSel?.(verse.n)
  }
  return (
    // data-reveal: ilk kartlar yumşaq görünür (motion.css). PERFORMANS: yalnız
    // ilk ekranın kartları — useReveal hər elementi izləməyə götürəndə
    // getBoundingClientRect çağırır; 286 kartda bu 286 məcburi düzülüş idi
    // (telefonda ~750 ms-lik tək tapşırıq, Bəqərə). Qalan kartlar dərhal görünür.
    // id + data-ayah: "Ayəyə keç" hədəfi və oxuma yerinin müşahidəçisi üçün
    <div id={`ayah-${verse.n}`} data-ayah={verse.n} data-sajdah={verse.sj ? '' : undefined} data-note={note?.c || undefined} tabIndex={-1} data-cite={`${CITE_Q[lang] || CITE_Q.en} ${surahNum}:${verse.n}`}
      className={`ayah-card${active ? ' is-playing' : ''}${flash ? ' is-target' : ''}${parSel ? ' is-par-sel' : ''}`} data-par-sel={parSel ? '' : undefined} data-reveal={verse.n <= REVEAL_CARDS ? '' : undefined}
      aria-current={active ? 'true' : undefined}>
      {/* Qızılı halqa solur; key — eyni ayəyə təkrar keçəndə animasiya yenidən başlasın */}
      {flash ? <span key={flash} className="ayah-flash" aria-hidden="true" /> : null}
      {/* Nömrəyə klik: ünvana ?a=N yazılır (link paylaşmaq üçün) və yer yadda qalır */}
      <button type="button" className="ayah-num" onClick={() => onNumber(verse.n)}
        aria-label={`${numLabel} — ${linkLabel}`} title={linkLabel}>{verse.n}</button>
      <div className="ayah-body">
        {parCols ? (
          // Paralel: bir grid sətri — ərəb + hər tərcümə öz sütununda (enlər bütün kartlarda eyni)
          <div className="par-row" style={{ '--par-n': parCols.length }} onClick={onParClick} data-testid="par-row">
            <p className="ayah-arabic" lang="ar" dir="rtl" data-tajweed={verse.tj ? '' : undefined} data-script={verse.ip ? 'indopak' : undefined}>{verse.tj ? <TajweedSegs segs={verse.tj} /> : verse.ar}</p>
            {parCols.map((c, j) => {
              const text = verse.par?.[j]
              return (
                <div key={c.key} className="par-cell" lang={c.lang} dir={c.dir} data-col={c.key}>
                  <span className="par-cell__by">{c.name}</span>
                  {text ? <p className="ayah-trans">{parDiff?.[j] >= 0 && verse.par[parDiff[j]] ? <DiffText a={verse.par[parDiff[j]]} b={text} lang={c.lang} /> : text}</p>
                    : c.status === 'loading' ? <span className="par-cell__wait-wrap" aria-hidden="true"><span className="par-cell__wait" /><span className="par-cell__wait" /></span>
                    : <p className="ayah-trans par-cell__empty">—</p>}
                </div>
              )
            })}
          </div>
        ) : <p className="ayah-arabic" lang="ar" data-tajweed={verse.tj ? '' : undefined} data-script={verse.ip ? 'indopak' : undefined}>{verse.tj ? <TajweedSegs segs={verse.tj} /> : verse.ar}</p>}
        {note?.t ? (
          <button type="button" className="ayah-note" onClick={(e) => onWordMenu?.(verse.n, e.currentTarget, 'note')}
            aria-label={`${pickUi(NOTE_LBL, lang, 'en')} — ${numLabel}: ${note.t}`}>
            <Icon name="edit" size={14} /><span>{note.t}</span>
          </button>
        ) : note?.c ? (
          // vB: yalnız rəngli vurğu — kiçik göstərici (ekran oxuyucusu üçün də), qeyd panelini açır
          <button type="button" className="ayah-note ayah-note--hl" onClick={(e) => onWordMenu?.(verse.n, e.currentTarget, 'note')}
            aria-label={`${pickUi(NOTE_LBL, lang, 'en')} — ${numLabel}`} title={pickUi(NOTE_LBL, lang, 'en')} data-testid="ayah-hl">
            <Icon name="edit" size={14} />
          </button>
        ) : null}
        {verse.sj && <span className="ayah-sajdah"><b aria-hidden="true">۩</b>{pickUi(SAJDAH_BADGE, lang, 'en')}</span>}
        <button type="button" className="ayah-reveal" aria-pressed="false" onClick={toggleReveal}>
          <Icon name="eye" size={16} /><span className="ayah-reveal__label">{xl.reveal}</span>
        </button>
        {!parCols && showTrans && verse.tr && !showTafsir && (verse.tr2
          ? <div className="ayah-cmp" data-testid="ayah-cmp">
              <div className="ayah-cmp__col"><span className="ayah-cmp__by">{verse.by1}</span><p className="ayah-trans" lang={trLang} dir={dirOf(trLang)}>{verse.tr}</p></div>
              <div className="ayah-cmp__col"><span className="ayah-cmp__by">{verse.by2}</span>
                <p className="ayah-trans ayah-trans--2" lang={trLang} dir={dirOf(trLang)}>{diffWords(verse.tr, verse.tr2).map((x, i) => (x.same ? x.w : <mark key={i} className="ayah-cmp__d">{x.w}</mark>))}</p></div>
            </div>
          : <p className="ayah-trans" lang={trLang} dir={dirOf(trLang)}>{verse.tr}</p>)}
        {!parCols && showTafsir && verse.tr && (
          <div className="ayah-tafsir">
            <span className="ayah-tafsir-label">{tafsirLabel}</span>
            {verse.tr}
          </div>
        )}
        {/* QuranEnc haşiyələri — düz mətn (React özü qaçırır), sətir sonları saxlanılır */}
        {!parCols && (showTrans || showTafsir) && verse.fn && (
          <details className="ayah-fn">
            <summary>{xl.notes}</summary>
            <p>{verse.fn}</p>
          </details>
        )}
        <AyahTafsir surah={surahNum} ayah={verse.n} lang={lang} open={tafsirOpen} tafsirId={tafsirId}
          onToggle={onTafsirToggle} onChangeTafsir={onTafsirChange} ayahName={numLabel} />
      </div>
      <div className="ayah-actions">
        <button type="button" className={`ayah-play press ${playing ? 'playing' : ''}`} onClick={() => onToggle(verse.n)}
          aria-label={`${playLabel} — ${numLabel}`} title={playLabel} aria-pressed={playing}>
          <PlayIcon playing={playing} />
        </button>
        {onKaraoke && (
          <button type="button" className="ayah-tool" onClick={() => onKaraoke(verse.n)}
            aria-label={`${pickUi(KARAOKE_LBL, lang, 'en')} — ${numLabel}`} title={pickUi(KARAOKE_LBL, lang, 'en')} data-testid="karaoke-open">
            <Icon name="type" size={17} />
          </button>
        )}
        <button type="button" className={`ayah-tool${saved ? ' is-on' : ''}`} onClick={() => onSave(verse.n)}
          aria-label={`${saveLabel} — ${numLabel}`} title={saveLabel} aria-pressed={!!saved}>
          <Icon name="hifz" size={17} />
        </button>
        <button type="button" className={`ayah-tool${shared ? ' is-done' : ''}`} onClick={() => onShare(verse)}
          aria-label={`${xl.share} — ${numLabel}`} title={shared ? xl.copied : xl.share}>
          <Icon name={shared ? 'check' : 'share'} size={17} />
        </button>
        {onWordMenu && (
          <button type="button" className="ayah-tool ayah-more" onClick={(e) => onWordMenu(verse.n, e.currentTarget)}
            aria-haspopup="menu" aria-label={`${pickUi(WORD_MENU_LBL, lang, 'en')} — ${numLabel}`} title={pickUi(WORD_MENU_LBL, lang, 'en')}
            data-testid="word-menu-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></svg>
          </button>
        )}
        {shared ? <span className="ui-sr-only" role="status">{xl.copied}</span> : null}
      </div>
    </div>
  )
})

// «Ayəyə keç» paneli — components/quran/AyahJump.jsx (combobox: yaz və ya siyahıdan seç)

function calcStreak(dates) {
  if (!dates.length) return 0
  // Təkrarlar silinir; "bu gün" yerli tarixlə (trackRead də yerli tarix yazır)
  const sorted = [...new Set(dates)].sort().reverse()
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  if (sorted[0] !== today) return 0
  let streak = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i-1])
    const curr = new Date(sorted[i])
    const diff = (prev - curr) / 86400000
    if (diff === 1) streak++
    else break
  }
  return streak
}

function getMostRead(reads) {
  const entries = Object.entries(reads)
  if (!entries.length) return '-'
  const [num] = entries.sort((a,b) => b[1] - a[1])[0]
  return num
}

// Brayl Mushaf: yalnız rəsmi səhifəyə keçid — fayl bizdə saxlanmır (yayım hüququ Kompleksindir)
const BRAILLE = {
  link: { az: 'Brayl əlifbası ilə Quran', en: 'The Quran in Braille', ru: 'Коран шрифтом Брайля', ar: 'المصحف بطريقة برايل', tr: 'Braille alfabesiyle Kuran' },
  note: {
    az: 'görmə məhdudiyyətli oxucular üçün Kral Fəhd Quran Çapı Kompleksinin rəsmi pulsuz nəşri (BRF və BRL faylları, Hafs qiraəti).',
    en: 'the official free edition of the King Fahd Quran Printing Complex for blind readers (BRF and BRL files, Hafs recitation).',
    ru: 'официальное бесплатное издание Комплекса имени короля Фахда по изданию Корана для незрячих читателей (файлы BRF и BRL, чтение Хафса).', // lang-ok: fayl formatlarının adı
    ar: 'الإصدار الرسمي المجاني من مجمع الملك فهد لطباعة المصحف الشريف للمكفوفين (ملفات BRF وBRL، برواية حفص).', // lang-ok: fayl formatlarının adı
    tr: 'görme engelli okurlar için Kral Fehd Mushaf Basım Kompleksi’nin resmî ücretsiz baskısı (BRF ve BRL dosyaları, Hafs rivayeti).',
  },
}

export default function QuranPage() {
  // lang — interfeys; tlang — tərcümənin və ünvanın dili (/id/quran → 'id',
  // əsas dillərdə ikisi eynidir — src/seo/langs.js)
  const { lang, siteLang } = useLang()
  const tlang = siteLang || lang
  // Oflayn paketlər (mətn — OfflinePack, səs — OfflineAudio) oxuyucunun (useSurah) URL-ini keşə yazır
  const offlineSurahUrl = (n) => `https://api.alquran.cloud/v1/surah/${n}/editions/${tlang === 'ar' ? 'ar.alafasy,ar.muyassar' : `ar.alafasy,${EDITION_MAP[tlang] || EDITION_MAP.en}`}`
  const extra = isExtraLang(tlang)
  const t = pickUi(T, lang)?.quran || T.az.quran
  const [listAttempt, setListAttempt] = useState(0)
  const { surahs, loading: listLoading, error: listError } = useQuranList(listAttempt)
  const location = useLocation()
  const routerNavigate = useNavigate()
  const [bookmark, setBookmark] = useState(readBookmark)
  // Açıq surə ünvandan gəlir (/quran?s=2&a=90) — link paylaşmaq, yeniləmək
  // və Geri düyməsi (oxuyucu → siyahı) işləsin
  const [selected, setSelected] = useState(() => readLoc(location.pathname, location.search).s)
  // Surə yüklənəndən sonra keçiləcək ayə (davam et, ?a=, ayə axtarışı)
  const [pendingAyah, setPendingAyah] = useState(() => readLoc(location.pathname, location.search).a)
  // Siyahıdakı sürüşmə yeri — oxuyucudan qayıdanda ora dönürük
  const listScrollRef = useRef(0)
  const selectedRef = useRef(selected)
  selectedRef.current = selected

  // ── Quran oxuma statistikası ──
  // Pozuq yaddaş (səhv JSON, null, massiv) oxuyucunu çökdürməsin — hər sahə yoxlanılır
  const [stats, setStats] = useState(() => {
    const empty = { reads: {}, sessions: 0, dates: [] }
    try {
      const v = JSON.parse(localStorage.getItem('quran_stats'))
      if (!v || typeof v !== 'object' || Array.isArray(v)) return empty
      return {
        reads: v.reads && typeof v.reads === 'object' && !Array.isArray(v.reads) ? v.reads : {},
        sessions: Number(v.sessions) || 0,
        dates: Array.isArray(v.dates) ? v.dates.filter(d => typeof d === 'string') : [],
      }
    } catch { return empty }
  })

  const trackRead = (surahNum) => {
    setStats(prev => {
      // Yerli tarix (toISOString UTC-dir: Bakıda gecə 00:00–04:00 oxunan surə dünənə yazılırdı)
      const now = new Date()
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const reads = { ...prev.reads }
      reads[surahNum] = (reads[surahNum] || 0) + 1
      const dates = prev.dates.includes(today) ? prev.dates : [...prev.dates, today]
      const next = { reads, sessions: prev.sessions + 1, dates }
      try { localStorage.setItem('quran_stats', JSON.stringify(next)) } catch {}
      // v5.7: cümə günü Kəhf surəsi (nişan — utils/badges 'kahf'): oxunan cümələrin tarixi
      if (Number(surahNum) === 18 && now.getDay() === 5) {
        try {
          const k = JSON.parse(localStorage.getItem('kahf_fridays_v1') || '[]')
          const arr = Array.isArray(k) ? k : []
          if (!arr.includes(today)) localStorage.setItem('kahf_fridays_v1', JSON.stringify([...arr, today].slice(-60)))
        } catch { /* */ }
      }
      return next
    })
  }
  const [search,   setSearch]   = useState('')
  const [searchMode, setSearchMode] = useState('surah')
  const [verseSearch, setVerseSearch] = useState('')
  const [verseResults, setVerseResults] = useState([])
  const [verseSearching, setVerseSearching] = useState(false)
  // Ayə axtarışında şəbəkə xətası (boş nəticə ilə qarışdırılmasın) və təkrar cəhd sayğacı
  const [verseError, setVerseError] = useState(false)
  const [verseAttempt, setVerseAttempt] = useState(0)
  const verseTimerRef = useRef(null)
  // Dil dəyişəndə t.all/t.meccan/t.medinan-ın label-i dəyişir; ona görə
  // filter state-i tərcüməsiz key ('all'|'meccan'|'medinan') saxlayırıq.
  const [filter,   setFilter]   = useState('all')
  const [juz, setJuz] = useState(0)          // 0 — bütün cüzlər
  // v3.2: siyahının görünüşü (surələr / cüzlər / saxlanılanlar) və sıralama
  const [view, setView] = useState('surahs')
  const [sort, setSort] = useState('mushaf')
  // «Neçə dəqiqəniz var?»: 0 — süzgəc yoxdur; fit — Map(surə → təxmini dəqiqə), söz cədvəli yalnız seçəndə yüklənir
  const [minutes, setMinutes] = useState(0)
  const [fit, setFit] = useState(null)
  useEffect(() => {
    if (!minutes) { setFit(null); return undefined }
    let alive = true
    import('../utils/surahMinutes').then(m => { if (alive) setFit(m.surahsWithin(minutes)) }).catch(() => { if (alive) setMinutes(0) })
    return () => { alive = false }
  }, [minutes])
  const tml = pickUi(TIME_LABELS, lang, 'en')
  const xl = pickUi(V32_LABELS, lang)
  const votd = useVerseOfDay(tlang)
  // Saxlanılan ayələr (əlfəcinlər) — açar "s:a" dəsti kartların sürətli yoxlanışı üçün
  const [savedList, setSavedList] = useState(readSaved)
  const savedKeys = useMemo(() => new Set(savedList.map(x => `${x.s}:${x.a}`)), [savedList])
  const toggleSaved = useCallback((s, a) => {
    haptic()
    setSavedList(prev => {
      const has = prev.some(x => x.s === s && x.a === a)
      const next = has ? prev.filter(x => !(x.s === s && x.a === a)) : [{ s, a, t: Date.now() }, ...prev].slice(0, 500)
      writeSaved(next)
      return next
    })
  }, [])
  // Əzbər rejimi (ərəb mətnini gizlət) — oxuyucuda
  const [memorize, setMemorize] = useState(false)
  // Paylaş: Web Share API; yoxdursa — mətn panoya kopyalanır (qısa "Kopyalandı")
  const [sharedN, setSharedN] = useState(0)
  const sharedTimerRef = useRef(null)
  const [showTrans, setShowTrans] = useState(true)
  const [showTafsir, setShowTafsir] = useState(false)
  // Ərəb mətninin miqyası (1 = baza ölçü — CSS: --qp-ar; telefonda kiçik baza).
  // Kartlara prop kimi ötürülmür — .ayahs-list-də CSS dəyişəni (286 kart yenidən çəkilmir)
  const [fontSize,  setFontSize]  = useState(readFontScale)
  useEffect(() => { try { localStorage.setItem(FONT_KEY, String(fontSize)) } catch { /* yaddaş bağlıdır */ } }, [fontSize])
  const [attempt, setAttempt] = useState(0)
  const { data: surah, error: surahError } = useSurah(selected, tlang, attempt)
  // ── Tərcümə seçimi (QuranEnc.com) — dil üzrə; boş — standart nəşr (heç nə dəyişmir) ──
  const ql = pickUi(QE_LABELS, lang, 'en')
  const [transChoices, setTransChoices] = useState(readTranslationChoices)
  // Əlavə dildə QuranEnc seçicisi yoxdur (seçim interfeys dilinə — en —
  // bağlıdır və rəsmi nəşri ingiliscə ilə əvəz edərdi)
  // QuranEnc dili (src/seo/langs.js → qe): həmin dilin yoxlanılmış QuranEnc tərcüməsi məcburidir
  const forcedQe = (extra && EXTRA_LANGS[tlang].qe) || ''
  const transKey = extra ? forcedQe : translationFor(lang, transChoices)
  const qeOptions = useMemo(() => (extra ? [] : quranEncOptions(lang)), [lang, extra])
  const surahReady = !!(selected && surah && surah.number === selected)
  const qe = useQuranEnc(transKey, surahReady ? selected : 0, surahReady ? surah.verses.length : 0, forcedQe ? tlang : lang)
  // Göstərilən ayələr: QuranEnc hazırdırsa tərcümə (və haşiyə) ondan; yoxsa standart
  const shownVerses = useMemo(() => {
    if (!surahReady) return null
    if (!qe.rows || qe.rows.length !== surah.verses.length) {
      // Məcburi QuranEnc yüklənənədək ingiliscə əsas nəşr göstərilmir (yanıb-sönməsin);
      // QuranEnc alınmasa — heç olmasa ingiliscə məna
      if (forcedQe && !qe.error) return surah.verses.map(v => ({ ...v, tr: '' }))
      return surah.verses
    }
    return surah.verses.map((v, i) => ({ ...v, tr: qe.rows[i].tr, fn: qe.rows[i].fn }))
  }, [surahReady, surah, qe.rows, qe.error, forcedQe])
  const qeShown = !!(surahReady && qe.rows && shownVerses !== surah.verses)
  // v6.0: müqayisə — ikinci tərcümə ('std' = standart nəşr, yoxsa QuranEnc açarı); birincidən fərqli olmalıdır
  const [cmpChoices, setCmpChoices] = useState(readCompare)
  const cmpRaw = extra ? '' : (cmpChoices[lang] || '')
  const cmpKey = cmpRaw && cmpRaw !== (transKey || 'std') && (cmpRaw === 'std' || quranEncEntry(cmpRaw, lang)) ? cmpRaw : ''
  const qe2 = useQuranEnc(cmpKey && cmpKey !== 'std' ? cmpKey : '', surahReady ? selected : 0, surahReady ? surah.verses.length : 0, lang)
  const nameOfTr = (k) => (!k || k === 'std' ? pickUi(DEFAULT_TRANSLATOR, lang, 'en') : (quranEncEntry(k, lang)?.name || k))
  // ── Paralel tərcümə: { on, keys } — yaddaş montajdan SONRA oxunur (prerender ilə ilk render eyni) ──
  const [par, setPar] = useState({ on: false, keys: [] })
  useEffect(() => { setPar(readParallel()) }, [])
  const parOn = !extra && par.on
  // Tənbəl paneldən gələn sütunlar: { s: surə, cols: [{ key, name, lang, dir, status, rows }] }
  const [parData, setParData] = useState(null)
  const onParCols = useCallback((cols, s) => setParData({ s, cols }), [])
  const parLive = parOn && parData?.s === selected && parData.cols.length > 0 ? parData.cols : null
  const parCols = useMemo(() => (parLive ? parLive.map(c => ({ key: c.key, name: c.name, lang: c.lang, dir: c.dir, status: c.status })) : null), [parLive])
  // Vurğulanan ayə sətri (bütün sütunlarda)
  const [parSel, setParSel] = useState(0)
  useEffect(() => { setParSel(0) }, [selected])
  const onParSel = useCallback((n) => setParSel(x => (x === n ? 0 : n)), [])
  // Cari dilin standart nəşri — surənin öz sorğusundan (paneldə təkrar yüklənmir)
  const stdRows = useMemo(() => (surahReady ? surah.verses.map(v => v.tr) : null), [surahReady, surah])
  const toggleParallel = () => {
    haptic()
    const keys = par.keys.length ? par.keys : defaultKeys(lang, { transKey, cmpKey })
    setPar(writeParallel({ ...par, on: !par.on, keys }))
  }
  const setParKeys = useCallback((keys) => { haptic(); setPar(p => writeParallel({ ...p, on: true, keys })) }, [])
  const setParDiff = useCallback((diff) => { haptic(); setPar(p => writeParallel({ ...p, diff })) }, [])
  const parDiff = useMemo(() => (par.diff && parCols ? diffPartners(parCols.map(c => c.lang)) : null), [par.diff, parCols])
  const pl = pickUi(PAR_LABELS, lang, 'en')
  const viewVerses = useMemo(() => {
    if (shownVerses && parLive) return shownVerses.map((v, i) => ({ ...v, par: parLive.map(c => c.rows?.[i] || '') }))
    if (!shownVerses || !cmpKey) return shownVerses
    const second = cmpKey === 'std' ? surah.verses.map(v => v.tr) : qe2.rows?.length === surah.verses.length ? qe2.rows.map(x => x.tr) : null
    if (!second) return shownVerses
    const by1 = nameOfTr(qeShown ? transKey : 'std'), by2 = nameOfTr(cmpKey)
    return shownVerses.map((v, i) => ({ ...v, tr2: second[i], by1, by2 }))
  }, [shownVerses, parLive, cmpKey, qe2.rows, surah, qeShown, transKey, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  // ── Təcvid rəngləri (opt-in, susmaya görə sönülü): seçim mount-dan SONRA oxunur (prerender ilə eyni ilk render).
  // Məlumat surə üzrə quran.com-dan (tənbəl modul); pozuq ayə (null) standart mətnlə qalır ──
  const [tajOn, setTajOn] = useState(false)
  useEffect(() => { setTajOn(readTajweedOn()) }, [])
  const [taj, setTaj] = useState({ id: '', rows: null, status: '' })
  const [tajAttempt, setTajAttempt] = useState(0)
  const tajTotal = surahReady ? surah.verses.length : 0
  const tajId = tajOn && tajTotal ? `${selected}|${tajTotal}|${tajAttempt}` : ''
  useEffect(() => {
    if (!tajId) return undefined
    const ctrl = new AbortController()
    setTaj({ id: tajId, rows: null, status: 'loading' })
    loadTajweed()
      .then(m => m.fetchTajweed(selected, tajTotal, ctrl.signal))
      .then(rows => { if (!ctrl.signal.aborted) startTransition(() => setTaj({ id: tajId, rows, status: 'ok' })) })
      .catch(() => { if (!ctrl.signal.aborted) setTaj({ id: tajId, rows: null, status: 'error' }) })
    return () => ctrl.abort()
  }, [tajId]) // eslint-disable-line react-hooks/exhaustive-deps -- selected/tajTotal tajId-nin içindədir
  const tajRows = tajId && taj.id === tajId ? taj.rows : null
  const tajStatus = tajId ? (taj.id === tajId ? taj.status : 'loading') : ''
  const toggleTajweed = useCallback(() => { haptic(); setTajOn(on => { writeTajweedOn(!on); return !on }) }, [])
  const retryTajweed = useCallback(() => setTajAttempt(a => a + 1), [])
  // ── Yazı: Osmani (susmaya görə) / Hind-Pakistan. Seçim mount-dan SONRA oxunur (prerender ilə eyni ilk render).
  // IndoPak mətni surə üzrə public/data/quran-indopak-dan (yalnız seçiləndə); Fatihədə yoxdur, təcvid
  // açıqdırsa Osmani qalır (rənglər Osmani nəşrinindir). Xəta → Osmani mətn + qeyd ──
  const [script, setScript] = useState(DEFAULT_SCRIPT)
  useEffect(() => { setScript(readQuranScript()) }, [])
  const ipWanted = script === 'indopak'
  const [ip, setIp] = useState({ id: '', rows: null, status: '' })
  const [ipAttempt, setIpAttempt] = useState(0)
  const ipId = ipWanted && tajTotal && indopakSupported(selected) ? `${selected}|${tajTotal}|${ipAttempt}` : ''
  // Şrift və stillər seçimlə birlikdə (surə gözlənilmir)
  useEffect(() => { if (ipWanted) loadIndoPak().catch(() => {}) }, [ipWanted])
  useEffect(() => {
    if (!ipId) return undefined
    const ctrl = new AbortController()
    setIp({ id: ipId, rows: null, status: 'loading' })
    Promise.all([fetchIndopak(selected, tajTotal, ctrl.signal), loadIndoPak()])
      .then(([rows]) => { if (!ctrl.signal.aborted) startTransition(() => setIp({ id: ipId, rows, status: 'ok' })) })
      .catch(() => { if (!ctrl.signal.aborted) setIp({ id: ipId, rows: null, status: 'error' }) })
    return () => ctrl.abort()
  }, [ipId]) // eslint-disable-line react-hooks/exhaustive-deps -- selected/tajTotal ipId-nin içindədir
  const ipRows = ipId && ip.id === ipId ? ip.rows : null
  const ipActive = !!ipRows && !tajOn
  const ipStatus = !ipWanted ? '' : !surahReady ? '' : !indopakSupported(selected) ? 'unsupported'
    : tajOn ? 'tajweed' : ipId && ip.id === ipId ? ip.status : 'loading'
  const chooseScript = useCallback((v) => { haptic(); setScript(writeQuranScript(v)) }, [])
  const retryIndoPak = useCallback(() => setIpAttempt(a => a + 1), [])
  const scl = pickUi(SCRIPT_LBL, lang, 'en')
  const cardVerses = useMemo(() => {
    if (tajRows && viewVerses) return viewVerses.map(v => (tajRows[v.n - 1] ? { ...v, tj: tajRows[v.n - 1] } : v))
    // ip: true → kartda data-script="indopak" (şrift). Mətn faylın özüdür (hərflər dəyişmir)
    if (ipActive && viewVerses) return viewVerses.map(v => (ipRows.ayahs[v.n - 1] ? { ...v, ar: ipRows.ayahs[v.n - 1], ip: true } : v))
    return viewVerses
  }, [tajRows, ipActive, ipRows, viewVerses])
  const tjl = pickUi(TAJ_LBL, lang, 'en')
  const cl = pickUi(CMP_LABELS, lang, 'en')
  const setCompare = (k) => { haptic(); const next = { ...readCompare(), [lang]: k }; if (!k) delete next[lang]; try { localStorage.setItem(CMP_KEY, JSON.stringify(next)) } catch { /* */ } setCmpChoices(next) }
  const xlCard = useMemo(() => ({ ...(pickUi(V32_LABELS, lang)), notes: ql.notes }), [lang, ql])
  const rl = pickUi(RETRY_LABELS, lang)
  const sl = pickUi(SEARCH_LABELS, lang)
  const st = pickUi(STATS_LABELS, lang)
  const fl = pickUi(FONT_LABELS, lang)
  const tafsirLabel = pickUi(TAFSIR_LABELS, lang, 'en')
  const playLabels = pickUi(PLAY_LABELS, lang)
  // Real təfsir yalnız ərəbcədədir (ar.muyassar). Digər dillərin nəşri
  // tərcümədir — onu "Təfsir" adı ilə göstərmək yanıldıcı olardı.
  const hasTafsir = lang === 'ar'
  const jl = pickUi(JUMP_LABELS, lang)

  // ── Ayə təfsiri: açıq panellər (ayə nömrələri) və seçilmiş təfsir (dil üzrə, localStorage) ──
  const [tafsirOpen, setTafsirOpen] = useState(() => new Set())
  const [tafsirChoices, setTafsirChoices] = useState(readTafsirChoices)
  const tafsirId = tafsirFor(lang, tafsirChoices)
  useEffect(() => { setTafsirOpen(new Set()) }, [selected])
  const toggleTafsir = useCallback((n) => {
    haptic()
    setTafsirOpen(prev => {
      const next = new Set(prev)
      if (next.has(n)) next.delete(n); else next.add(n)
      return next
    })
  }, [])
  const changeTafsir = useCallback((id) => {
    setTafsirChoices(saveTafsirChoice(langRef.current, id))
  }, [])

  const surahsRef = useRef(surahs)
  surahsRef.current = surahs
  const langRef = useRef(lang)
  langRef.current = lang
  // Ünvanların dili (pathFor) — əlavə dildə /id/quran/…
  const tlangRef = useRef(tlang)
  tlangRef.current = tlang

  // Yeri yaz: ayah verilməyibsə və eyni surədirsə köhnə ayə saxlanılır —
  // siyahıdan təsadüfən açıb çıxmaq dünənki 50-ci ayəni silməsin
  const saveBookmark = useCallback((num, ayah, { render = true } = {}) => {
    const prev = readBookmark()
    const keep = ayah === undefined && prev?.surah === num ? prev.ayah : ayah
    const s = surahsRef.current.find(x => x.number === num)
    const bm = { surah: num, ...(keep > 1 ? { ayah: keep } : {}), name: surahTitle(s, langRef.current) || prev?.name || '', time: Date.now() }
    writeBookmark(bm)
    if (render) setBookmark(bm)
  }, [])
  const saveBookmarkRef = useRef(saveBookmark)
  saveBookmarkRef.current = saveBookmark

  // Ünvanı yenilə (s, a): /quran/<s>-<slug>?a=N. Siyahıdan açılış — yeni
  // tarixçə girişi (Geri → siyahı); oxuyucunun içində (növbəti surə, ayəyə
  // keç) — replace. Yol dəyişəndə (başqa surə) Seo.jsx meta-nı yeniləyir.
  const setQuery = useCallback((s, a, { push = false } = {}) => {
    const pathname = pathFor('quran', tlangRef.current, s || undefined)
    const search = searchFor(s ? a : null)
    if (pathname === window.location.pathname && search === window.location.search) return
    routerNavigate({ pathname, search, hash: window.location.hash },
      push ? { state: { qpReader: true } } : { replace: true, state: window.history.state?.usr ?? null })
  }, [routerNavigate])

  // ── Oxuyucunun idarəsi: ayəyə keçid, oxuma yeri, səs ──
  const ready = !!(selected && surah && surah.number === selected)
  const verses = ready ? surah.verses : null
  // Hissə-hissə render (components/quran/ayahWindow.js): açar — surə + dil; ilk say gözlənilən ayəni
  // də əhatə edir; qalan kartlar hər kadrdan sonra dəstə-dəstə (startTransition — toxunuş gözləmir)
  const readKey = ready ? surah._key : ''
  const ayahTotal = viewVerses?.length || 0
  const [grow, setGrow] = useState({ key: '', n: 0 })
  const firstN = initialAyahCount(pendingAyah)
  // Oxuyucu bağlandı / surə yenidən yüklənir — eyni surə təkrar açılanda da hissə-hissə başlasın
  if (readKey ? grow.key !== readKey : grow.key) setGrow({ key: readKey, n: readKey ? firstN : 0 })
  const shownN = grow.key === readKey ? grow.n : firstN
  const growRef = useRef(null)
  growRef.current = { key: readKey, n: shownN, total: ayahTotal }
  useEffect(() => {
    if (!readKey || grow.key !== readKey || grow.n >= ayahTotal) return undefined
    // Növbəti dəstə: əvvəl cari kadr boyansın (rAF → makrotapşırıq), sonra kəsilə bilən render
    let t = 0
    const raf = requestAnimationFrame(() => {
      t = setTimeout(() => startTransition(() => setGrow(g => (g.key === readKey ? { key: g.key, n: nextAyahCount(g.n, ayahTotal) } : g))), 0)
    })
    return () => { cancelAnimationFrame(raf); clearTimeout(t) }
  }, [readKey, grow, ayahTotal])
  // n-ci ayənin kartı hələ qurulmayıbsa — bütün surəni dərhal qur (sinxron), sonra DOM-da olsun
  const ensureAyah = useCallback((n) => {
    const g = growRef.current
    if (!g?.key || !needsFullRender(Number(n), g.n, g.total)) return
    flushSync(() => setGrow({ key: g.key, n: g.total }))
  }, [])
  // Çap: hissə-hissə render hələ bitməyibsə bütün ayələr çapdan əvvəl qurulsun (yarımçıq surə çıxmasın)
  useEffect(() => {
    if (!readKey) return undefined
    const onPrint = () => {
      const g = growRef.current
      if (g?.key && g.n < g.total) flushSync(() => setGrow({ key: g.key, n: g.total }))
    }
    window.addEventListener('beforeprint', onPrint)
    return () => window.removeEventListener('beforeprint', onPrint)
  }, [readKey])
  const versesRef = useRef(verses)
  versesRef.current = verses
  const readerRef = useRef(null)
  const toolbarRef = useRef(null)
  const listRef = useRef(null)
  const jumpBtnRef = useRef(null)
  const jumpInputRef = useRef(null)
  const [jumpOpen, setJumpOpen] = useState(false)
  // «Görünüş» paneli: kənara toxunanda və Esc ilə bağlanır (fon səsi pəncərəsi portaldadır — kənar sayılmır)
  const [viewOpen, setViewOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)   // siyahıdakı «Kəşf et» kartları
  const viewRef = useRef(null)
  const viewBtnRef = useRef(null)
  useEffect(() => {
    if (!viewOpen) return undefined
    const off = (e) => { if (!viewRef.current?.contains(e.target) && !viewBtnRef.current?.contains(e.target) && !e.target.closest?.('.amb__panel')) setViewOpen(false) }
    const esc = (e) => { if (e.key === 'Escape' && !document.querySelector('.amb__panel')) { setViewOpen(false); viewBtnRef.current?.focus() } }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [viewOpen])
  const [flash, setFlash] = useState({ n: 0, k: 0 })
  const currentAyahRef = useRef(null)     // ekranın yuxarısındakı ilk ayə
  const progressRef = useRef(null)        // paneldəki irəliləyiş xətti
  const glyphRingRef = useRef(null)       // başlıq rozetinin irəliləyiş halqası (--rp)
  // React state-siz: sürüşdükcə 286 kart yenidən çəkilməsin
  const paintProgress = useCallback((n) => {
    const el = progressRef.current
    const total = surahsRef.current.find(x => x.number === selectedRef.current)?.numberOfAyahs
      || document.querySelectorAll('.ayahs-list [data-ayah]').length
    const p = total ? Math.min(1, Math.max(0, n / total)).toFixed(4) : null
    if (el && p) el.style.transform = `scaleX(${p})`
    if (p) glyphRingRef.current?.style.setProperty('--rp', p)
  }, [])
  const jumpingRef = useRef(false)        // proqram sürüşdürür — yer yazılmır
  const armedRef = useRef(false)          // yer yalnız istifadəçi özü sürüşdürəndən sonra yazılır
  const ignoreScrollUntilRef = useRef(0)
  const placeIoRef = useRef(null)
  const userInputAtRef = useRef(0)

  // Yazma növbəsi (components/quran/readingPlace.js): ən çox saniyədə bir dəfə, sonuncu dəyər itmir;
  // hər yazı ünvanın ?a=N-ni də yeniləyir (köhnə ?a=7 sabah 50-ni silməsin); ünvan artıq bu
  // surənin oxuyucusu deyilsə (başqa səhifəyə keçid) yeni yer qəbul edilmir
  const placeSaverRef = useRef(null)
  if (!placeSaverRef.current) {
    placeSaverRef.current = createPlaceSaver({
      save: (s, n) => saveBookmarkRef.current(s, n, { render: false }),
      readerSurah: () => (typeof window === 'undefined' ? null : readLoc(window.location.pathname, '').s),
      syncUrl: (s, n) => {
        try {
          // Açıq üst qatın (useBackToClose) tarixçə girişinə toxunmuruq — bağlanandan sonra yenilənir
          if (window.history.state?.[OVERLAY_KEY]) return
          const url = placeUrl(window.location, n)
          if (url !== window.location.pathname + window.location.search + window.location.hash) {
            // Marşrutlayıcıya xəbər vermədən (286 kart hər saniyə yenidən render olmasın); vəziyyət qalır
            window.history.replaceState(window.history.state, '', url)
          }
        } catch { /* */ }
      },
    })
  }
  const flushSave = useCallback(() => { placeSaverRef.current.flush() }, [])
  const queueSave = useCallback((n) => {
    if (selectedRef.current) placeSaverRef.current.queue(selectedRef.current, n)
  }, [])

  // Ayəyə keç: hamar sürüşmə (hərəkət azaldılıbsa və ya yüklənmədən sonra — dərhal),
  // scroll-margin-top yapışqan panelin altında saxlayır (CSS), kart qısa vurğulanır
  const flashTimerRef = useRef(null)
  const goToAyah = useCallback((n, { smooth = true } = {}) => {
    if (!document.getElementById(`ayah-${n}`)) ensureAyah(n)
    const el = document.getElementById(`ayah-${n}`)
    if (!el) return false
    const instant = !smooth || prefersReducedMotion()
    const startedAt = performance.now()
    jumpingRef.current = true
    // Yerini dəqiqləşdir: kartların mətni ekrana yaxınlaşanda ölçülür
    // (QuranPage.css → .ayah-body content-visibility), hədəfin yuxarısındakı
    // qonşu kartların hündürlüyü təxmindən realına keçəndə hədəf yerindən
    // sürüşə bilər. Üstəlik telefonda başlıq aşağı sürüşəndə gizlənir və panel
    // yuxarı qalxır — scroll-padding isə başlığın yerini saxlayırdı (kartla
    // panel arasında ~70px boşluq). Hər kadrda kart yapışqan panelin HAZIRKI
    // altından 8px aşağı gətirilir — iki kadr yerində qalana qədər (ən çox ~30);
    // istifadəçi özü sürüşdürsə — dayanır
    const settle = () => {
      // Panelin yeri də sabit olmalıdır: son düzəliş yuxarı sürüşdürəndə başlıq (useScrollDirection) 1–2 kadr
      // SONRA qayıdır və paneli 48px aşağı itələyir — yalnız kartın yerinə baxanda dövr ondan əvvəl bitirdi
      // və kartın başı panelin altında qalırdı (e2e quran.spec «ləng şrift», mobile)
      // Yüklü telefonda başlıq 4 sabit kadrdan da GEC qayıdır — dövr vaxta bağlıdır: ən az 700 ms izlənir, ən çox 2 san
      const t0 = performance.now()
      let stable = 0, last = null, lastBar = null
      const tick = () => {
        if (!el.isConnected || userInputAtRef.current > startedAt) return
        const top = el.getBoundingClientRect().top
        const bar = toolbarRef.current?.getBoundingClientRect().bottom ?? 0
        stable = last !== null && Math.abs(top - last) < 1 && Math.abs(bar - lastBar) < 1 ? stable + 1 : 0
        last = top
        lastBar = bar
        const dt = performance.now() - t0
        if ((stable >= 4 && dt >= 700) || dt > 2000) return
        const want = bar + 8
        if (Math.abs(top - want) >= 1) {
          ignoreScrollUntilRef.current = performance.now() + 150
          holdHeaderFor(250)
          window.scrollBy(0, top - want)
        }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    const end = () => {
      if (!jumpingRef.current) return
      jumpingRef.current = false
      ignoreScrollUntilRef.current = performance.now() + 150
      if (!instant) settle()
    }
    holdHeaderFor(instant ? 400 : 1700)
    el.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
    if (instant) settle()
    if (!instant && 'onscrollend' in window) window.addEventListener('scrollend', end, { once: true })
    setTimeout(end, instant ? 120 : 1500)
    // Şriftlər (Amiri) sonra yüklənib kartları uzadırsa — istifadəçi özü
    // sürüşdürməyibsə yerini düzəlt
    if (instant && document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => {
        if (userInputAtRef.current < startedAt && el.isConnected) { holdHeaderFor(400); el.scrollIntoView({ block: 'start' }) }
      }).catch(() => {})
    }
    currentAyahRef.current = n
    placeSaverRef.current.cancel()   // növbədəki köhnə yer bu seçimin üstünə yazılmasın
    saveBookmark(selectedRef.current, n, { render: false })
    setQuery(selectedRef.current, n)
    setFlash(f => {
      const k = f.k + 1
      clearTimeout(flashTimerRef.current)
      flashTimerRef.current = setTimeout(() => setFlash(x => (x.k === k ? { n: 0, k } : x)), 2600)
      return { n, k }
    })
    return true
  }, [saveBookmark, setQuery, ensureAyah])

  // Ayə nömrəsinə klik: ünvan ?a=N olur (link paylaşmaq üçün), yer yazılır
  const onAyahNumber = useCallback((n) => {
    haptic()
    setParSel(n)
    currentAyahRef.current = n
    placeSaverRef.current.cancel()   // növbədəki köhnə yer bu seçimin üstünə yazılmasın
    saveBookmark(selectedRef.current, n, { render: false })
    setQuery(selectedRef.current, n)
    setFlash(f => {
      const k = f.k + 1
      clearTimeout(flashTimerRef.current)
      flashTimerRef.current = setTimeout(() => setFlash(x => (x.k === k ? { n: 0, k } : x)), 2600)
      return { n, k }
    })
  }, [saveBookmark, setQuery])

  // Surə yükləndi və gözləyən ayə var (davam et, ?a=, axtarış nəticəsi) — ona keç
  useEffect(() => {
    if (!ready || !pendingAyah) return
    const n = Math.min(pendingAyah, surah.numberOfAyahs || surah.verses.length)
    jumpingRef.current = true
    requestAnimationFrame(() => {
      setPendingAyah(null)
      if (!goToAyah(n, { smooth: false })) jumpingRef.current = false
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pendingAyah])

  // Telefonda panel düymələri bir sətirdir və sığmayanda yana sürüşür — əvvəl
  // "Tərcümə" yarıda kəsilirdi, əvvəlki/növbəti oxları isə ümumiyyətlə
  // görünmürdü. Daha düymə olan tərəf yumşaq solur (data-more-start/-end,
  // CSS mask) — sürüşdürmək olduğunu göstərir. RTL-də scrollLeft mənfidir.
  const controlsRef = useRef(null)
  useLayoutEffect(() => {
    const el = controlsRef.current
    if (!el) return undefined
    const update = () => {
      const max = el.scrollWidth - el.clientWidth
      const pos = Math.abs(el.scrollLeft)
      el.toggleAttribute('data-more-start', max > 1 && pos > 1)
      el.toggleAttribute('data-more-end', max > 1 && pos < max - 1)
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    // Konteynerin özü + düymələr (məs. "Tərcümə"-nin ✓ işarəsi eni dəyişir)
    if (ro) [el, ...el.children].forEach(c => ro.observe(c))
    return () => { el.removeEventListener('scroll', update); ro?.disconnect() }
  }, [selected, lang])

  // Yapışqan panelin hündürlüyü → --qp-toolbar-h (ayənin scroll-margin-top-u)
  useLayoutEffect(() => {
    const tb = toolbarRef.current
    const root = readerRef.current
    if (!tb || !root) return undefined
    const set = () => root.style.setProperty('--qp-toolbar-h', `${Math.round(tb.offsetHeight)}px`)
    set()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(set)
    ro.observe(tb)
    return () => ro.disconnect()
  }, [selected])

  // Oxuma yeri: ekranın yuxarı zolağındakı (paneldən aşağı) ilk görünən ayə
  useEffect(() => {
    if (!ready || !listRef.current || typeof IntersectionObserver === 'undefined') return undefined
    armedRef.current = false
    const vh = window.innerHeight
    const top = Math.max(0, Math.round(toolbarRef.current?.getBoundingClientRect().bottom ?? 0))
    const band = Math.max(80, Math.round((vh - top) * 0.35))
    const bottom = Math.max(0, vh - top - band)
    const visible = new Set()
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        const n = Number(e.target.dataset.ayah)
        if (e.isIntersecting) visible.add(n); else visible.delete(n)
      }
      if (!visible.size) return
      // Zolaqdakı ilk ayə — amma panelin altından yalnız quyruğu (< 48px)
      // görünürsə, növbətisi "cari" sayılır. Panelin yeri canlı oxunur:
      // başlıq gizlənəndə panel yuxarı qalxır
      const barBottom = toolbarRef.current?.getBoundingClientRect().bottom ?? top
      const sorted = [...visible].sort((a, b) => a - b)
      const cur = sorted.find(n => {
        const r = document.getElementById(`ayah-${n}`)?.getBoundingClientRect()
        return r && r.bottom > barBottom + 48
      }) ?? sorted[sorted.length - 1]
      currentAyahRef.current = cur
      paintProgress(cur)
      if (armedRef.current && !jumpingRef.current) queueSave(cur)
    }, { rootMargin: `-${top}px 0px -${bottom}px 0px` })
    placeIoRef.current = io
    listRef.current.querySelectorAll('[data-ayah]').forEach(el => io.observe(el))
    // popstate: «Geri» (oxuyucu bir an ekranda qalır, səhifə yuxarı sürüşür) VƏ üst qatın bağlanması
    // (menyu, axtarış — useBackToClose history.back() edir). Əvvəl hər popstate yer yazmanı bu surə
    // üçün HƏMİŞƏLİK söndürürdü: menyunu 7-ci ayədə açıb bağlayan 50-yə qədər oxusa da, yer 7 qalırdı.
    // İndi oxuyucudan çıxmağı ünvan özü göstərir (readingPlace → queue ünvan başqadırsa rədd edir).
    const onPop = () => {
      flushSave()            // keçiddən ƏVVƏL növbəyə düşən (həqiqi) yer itməsin
      if (readLoc(window.location.pathname, '').s !== selectedRef.current) armedRef.current = false
    }
    window.addEventListener('popstate', onPop, true)
    // Sürüşmə özü yazmanı «silahlandırmır» (brauzerin sürüşmə bərpası, App-in scrollTo-su, panel və
    // şriftin itələməsi oxuma deyil) — yalnız aşağıdakı real giriş
    const onScroll = () => {
      if (!armedRef.current || jumpingRef.current || performance.now() < ignoreScrollUntilRef.current) return
      if (currentAyahRef.current) queueSave(currentAyahRef.current)
    }
    // İstifadəçinin real girişi (təkər, toxunuş, klaviatura, sürüşmə zolağını tutmaq) — yazma dərhal
    // "silahlanır", proqram sürüşməsinin gözləmə pəncərəsi ləğv olunur
    const onInput = () => {
      userInputAtRef.current = performance.now()
      ignoreScrollUntilRef.current = 0
      if (!jumpingRef.current) armedRef.current = true
    }
    // Klaviaturada yalnız sürüşdürən düymələr (Tab, hərflər sayılmır)
    const onKeyScroll = (e) => {
      if (!isTyping(e.target) && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key)) onInput()
    }
    const onHide =() => { if (document.visibilityState !== 'visible') flushSave() }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', onInput, { passive: true })
    window.addEventListener('touchmove', onInput, { passive: true })
    // Sürüşmə zolağı (kompüter): yalnız sənədin özünə düşən basış — düymələr sayılmır
    const onPointer = (e) => { if (e.target === document.documentElement) onInput() }
    window.addEventListener('pointerdown', onPointer, { passive: true })
    window.addEventListener('keydown', onKeyScroll)
    window.addEventListener('pagehide', flushSave)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      io.disconnect()
      if (placeIoRef.current === io) placeIoRef.current = null
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('popstate', onPop, true)
      window.removeEventListener('wheel', onInput)
      window.removeEventListener('touchmove', onInput)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKeyScroll)
      window.removeEventListener('pagehide', flushSave)
      document.removeEventListener('visibilitychange', onHide)
      flushSave()
    }
  }, [ready, surah, queueSave, flushSave, paintProgress])
  // Sonradan əlavə olunan kartlar da izlənsin (artıq izlənəni observe() təkrar qeyd etmir)
  useEffect(() => {
    const io = placeIoRef.current
    if (io && listRef.current) listRef.current.querySelectorAll('[data-ayah]').forEach(el => io.observe(el))
  }, [shownN])

  // ── Səs: useQuranPlayer (qari, ardıcıl dinləmə, təkrar, sürət, Media Session) ──
  // Cari ayə ekrandan kənardadırsa ona sürüşdür (dinləyən də "oxuyur" — yer yazılır).
  // Bu proqram sürüşməsidir: istifadəçinin sürüşməsi kimi sayılmır
  const followAyah = useCallback((n, { force = false } = {}) => {
    if (!document.getElementById(`ayah-${n}`)) ensureAyah(n)
    const el = document.getElementById(`ayah-${n}`)
    if (!el) return
    const r = el.getBoundingClientRect()
    const top = toolbarRef.current?.getBoundingClientRect().bottom ?? 0
    const bottom = window.innerHeight - 120    // aşağıdakı mini-pleyer
    if (force || r.top < top || r.bottom > bottom) {
      ignoreScrollUntilRef.current = performance.now() + 900
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    }
    currentAyahRef.current = n
    queueSave(n)
  }, [queueSave, ensureAyah])
  const surahEndRef = useRef(null)
  const onSurahEnd = useCallback(() => surahEndRef.current?.(), [])
  const mediaTitle = useCallback((n) => {
    const s = surahsRef.current.find(x => x.number === selectedRef.current)
    return placeLabel(surahTitle(s, langRef.current) || String(selectedRef.current), n, langRef.current)
  }, [])
  // Səs mühərriki tətbiq səviyyəsindədir (QuranAudioHost): başqa səhifəyə keçəndə qiraət davam edir,
  // aşağıda mini-pleyer görünür. Oxuyucu öz bağlarını verir — açıq surə, ayələr, sürüşdürmə, növbəti surə
  const player = useQuranAudio()
  const bindIdRef = useRef(null)
  if (!bindIdRef.current) bindIdRef.current = {}
  useLayoutEffect(() => {
    bindReader({ id: bindIdRef.current, surah: selected, verses, onFollow: followAyah, onSurahEnd, mediaTitle })
  }, [selected, verses, followAyah, onSurahEnd, mediaTitle])
  useLayoutEffect(() => { const id = bindIdRef.current; return () => unbindReader(id) }, [])
  const playerBusy = player.status === 'playing' || player.status === 'loading'
  // vB: ömürlük mozaika — ekranda ≥ 1.5 s qalan və ya səslənən ayələr qeyd olunur (utils/quranLife)
  // "Surənin sonu" kartı: yalnız brauzerdə (prerender HTML-i dəyişmir). Dinləmə bu surədə bitəndə
  // (mühərrik → quranAudioStore.finished) kart görünən yerə gətirilir və siqnal götürülür.
  const [clientReady, setClientReady] = useState(false)
  useEffect(() => { setClientReady(true) }, [])
  const finishRef = useRef(null)
  const finished = useSyncExternalStore(subscribeAudio, getFinished, getNoFinished)
  useEffect(() => {
    if (!finished || !ready || finished.surah !== surah.number) return
    clearFinished()
    finishRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
  }, [finished, ready, surah])
  useLifeRecorder(listRef, ready ? surah.number : 0, { active: ready && !!viewVerses, count: Math.min(shownN, viewVerses?.length || 0), playing: player.status === 'playing' ? player.current : 0 })
  // player obyekti hər render yenidir; toggle isə sabitdir — yalnız ondan asılıdır
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const toggleAyah = useCallback((n) => { haptic(); player.toggle(n) }, [player.toggle])
  const saveAyah = useCallback((n) => toggleSaved(selectedRef.current, n), [toggleSaved])
  // Sözbəsöz tilavət (karaoke) — açılanda surənin pleyeri dayanır
  const [karaoke, setKaraoke] = useState(null)
  const openKaraoke = useCallback((n) => { player.pause(); setKaraoke({ s: selectedRef.current, a: n, tr: versesRef.current?.find(v => v.n === n)?.tr || '' }) }, [player.pause]) // eslint-disable-line react-hooks/exhaustive-deps -- player.pause sabitdir (useQuranPlayer api)
  const closeKaraoke = useCallback(() => setKaraoke(null), [])
  const [zen, setZen] = useState(false)
  // Fon atmosferi: susmaya görə açıq; seçim mount-dan SONRA oxunur (prerender ilə eyni ilk render)
  const [atmosOn, setAtmosOn] = useState(true)
  useEffect(() => { setAtmosOn(readAtmosOn()) }, [])
  const toggleAtmos = useCallback(() => { haptic(); const next = !atmosOn; writeAtmosOn(next); setAtmosOn(next) }, [atmosOn])
  // Şam işığı: susmaya görə sönülü; seçim mount-dan SONRA oxunur (prerender ilə eyni ilk render)
  const [candleOn, setCandleOn] = useState(false)
  useEffect(() => { setCandleOn(readCandleOn()) }, [])
  const toggleCandle = useCallback(() => { haptic(); const next = !candleOn; writeCandleOn(next); setCandleOn(next) }, [candleOn])
  const shareAyah = useCallback(async (verse) => {
    haptic()
    const sNum = selectedRef.current
    const s = surahsRef.current.find(x => x.number === sNum)
    const ref = `${placeLabel(surahTitle(s, langRef.current) || String(sNum), verse.n, langRef.current)} (${sNum}:${verse.n})`
    const url = `${window.location.origin}${pathFor('quran', tlangRef.current, sNum)}?a=${verse.n}`
    const text = [verse.ar, verse.tr, `— ${ref}`].filter(Boolean).join('\n\n')
    try {
      if (navigator.share) { await navigator.share({ title: ref, text, url }); return }
    } catch (e) { if (e?.name === 'AbortError') return }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      clearTimeout(sharedTimerRef.current)
      setSharedN(verse.n)
      sharedTimerRef.current = setTimeout(() => setSharedN(0), 2000)
    } catch { /* pano bağlıdır */ }
  }, [])
  useEffect(() => () => clearTimeout(sharedTimerRef.current), [])

  // ── v7: sözə uzun basma → dairəvi menyu (components/quran/WordMenu, useWordPress) ──
  // Klaviatura/ekran oxuyucusu üçün eyni menyu ayədəki «…» düyməsindən siyahı kimi açılır
  const { notes, save: saveNote, remove: removeNote } = useQuranNotes()
  const [wordMenu, setWordMenu] = useState(null)
  const closeWordMenu = useCallback(() => setWordMenu(null), [])
  // IndoPak yazısında sözlərin bölgüsü Osmani mətnindən (Quran.com söz nömrələri) fərqlidir — uzun basma
  // söndürülür, «…» menyusu isə Osmani mətninin sözləri ilə açılır (el: null — mətndə vurğu yoxdur)
  const ipActiveRef = useRef(false)
  ipActiveRef.current = ipActive
  useWordPress(listRef, setWordMenu, { prefetch: loadWordMenu, active: ready && !ipActive })
  const onWordMenu = useCallback((n, btn, action) => {
    loadWordMenu()
    setWordMenu(cur => {
      if (cur && cur.a === n && cur.returnFocus === btn) return null
      const r = btn.getBoundingClientRect()
      return {
        mode: 'list', a: n, pos: 1, el: ipActiveRef.current ? null : document.querySelector(`#ayah-${n} .ayah-arabic`),
        anchor: { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, x: r.left, y: r.top,
        returnFocus: btn, focus: true, action,
      }
    })
  }, [])
  useEffect(() => { setWordMenu(null) }, [selected])

  // ── "Ayəyə keç" paneli: G qısayolu, bağlanış ──
  useEffect(() => { setJumpOpen(false) }, [selected])
  useEffect(() => {
    if (!selected) return undefined
    const onKey = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || isTyping(e.target)) return
      if (e.code === 'KeyG' || (e.key || '').toLowerCase() === 'g') {
        e.preventDefault()
        setJumpOpen(true)
        jumpInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])
  const closeJump = useCallback((returnFocus) => {
    setJumpOpen(false)
    if (returnFocus) jumpBtnRef.current?.focus()
  }, [])
  const onJump = useCallback((n) => {
    setJumpOpen(false)
    goToAyah(n)
  }, [goToAyah])

  useEffect(() => {
    if (searchMode !== 'verse') return
    setVerseError(false)
    if (verseSearch.length < 3) { setVerseResults([]); setVerseSearching(false); return }
    setVerseSearching(true)
    if (verseTimerRef.current) clearTimeout(verseTimerRef.current)
    // Köhnə sorğunun gec gələn cavabı yeni axtarışın nəticəsini əzməsin
    const ctrl = new AbortController()
    verseTimerRef.current = setTimeout(() => {
      // Axtarış seçilmiş dilin nəşrində aparılır (başqa dilə düşmür)
      const edition = EDITION_MAP[tlang]
      fetchJSON(`https://api.alquran.cloud/v1/search/${encodeURIComponent(verseSearch)}/all/${edition}`, ctrl.signal)
        .then(d => {
          if (ctrl.signal.aborted) return
          // API tapılmayanda 404 JSON qaytarır — bu "nəticə yoxdur"dur, xəta deyil
          setVerseResults(d?.code === 200 && Array.isArray(d.data?.matches) ? d.data.matches : [])
        })
        .catch(() => { if (!ctrl.signal.aborted) { setVerseResults([]); setVerseError(true) } })
        .finally(() => { if (!ctrl.signal.aborted) setVerseSearching(false) })
    }, 500)
    return () => { ctrl.abort(); if (verseTimerRef.current) clearTimeout(verseTimerRef.current) }
  }, [verseSearch, searchMode, lang, tlang, verseAttempt])

  const surahByNum = n => surahs.find(s => s.number === n)
  // «Qeydlərim» (Saxlanılanlar bölməsi): surə adı — axtarış və başlıq üçün
  const noteNameOf = useCallback(n => surahTitle(surahs.find(s => s.number === n), lang) || staticSurahName(n, lang), [surahs, lang])
  const noteLabelOf = useCallback((n, a) => placeLabel(noteNameOf(n), a, lang), [noteNameOf, lang])

  const openSurah = (num, ayah) => {
    if (!num) return
    // Əvvəlki surədə növbəyə düşən yer indi yazılsın — sonra (effektin təmizliyində) yeni surənin üstünə yox
    flushSave()
    // Siyahıdan açılırsa yeri yadda saxla (əvvəlki/növbəti surədə yox)
    const fromList = !selected
    if (fromList) listScrollRef.current = window.scrollY
    setSelected(num)
    setPendingAyah(ayah > 1 ? ayah : null)
    saveBookmark(num, ayah > 1 ? ayah : undefined)
    trackRead(num)
    setQuery(num, ayah > 1 ? ayah : null, { push: fromList })
    // Surə əvvəldən açılır (ayə verilibsə — yüklənəndən sonra ona keçilir).
    // Bu sürüşmə "oxuma" sayılmır — yer yazılmasın
    ignoreScrollUntilRef.current = performance.now() + 500
    window.scrollTo(0, 0)
  }
  // Surə linki (<a href>): adi klik SPA ilə açır, Ctrl/orta klik — yeni tabda
  // Toxunuş cavabı (2026-11-29): surənin açılması telefonda ~1 s çəkir — basılan anda kartda qızılı
  // dalğa (pointerdown → kadr boyanır, click-dən ƏVVƏL). React state yox, kiçik DOM elementi;
  // yalnız transform/opacity (QuranPage.css → .sc-ripple); hərəkət azaldılıbsa CSS gizlədir
  const ripple = (e) => {
    warmReader()
    const card = e.currentTarget
    if (!card || e.button > 0) return
    const r = card.getBoundingClientRect()
    const d = Math.ceil(Math.hypot(r.width, r.height) * 2)
    const el = document.createElement('span')
    el.className = 'sc-ripple'
    el.setAttribute('aria-hidden', 'true')
    el.style.width = el.style.height = `${d}px`
    el.style.left = `${Math.round(e.clientX - r.left - d / 2)}px`
    el.style.top = `${Math.round(e.clientY - r.top - d / 2)}px`
    el.addEventListener('animationend', () => el.remove(), { once: true })
    card.appendChild(el)
    setTimeout(() => el.remove(), 1000)
  }
  const linkTo = (num) => (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    openSurah(num)
  }
  // Surə bitdi və "növbəti surəyə keç" seçilib — pleyer 1-ci ayədən davam edir
  surahEndRef.current = () => { if (selectedRef.current < 114) openSurah(selectedRef.current + 1) }

  const closeReader = () => {
    // Siyahıdan açılmışdısa — tarixçədə geri (Geri düyməsi ilə eyni nəticə)
    if (location.state?.qpReader) { routerNavigate(-1); return }
    setSelected(null)
    setQuery(null, null)
  }

  // Ünvan dəyişdi (Geri/İrəli, dil dəyişimi, ilk açılış)
  const prevLangRef = useRef(lang)
  useEffect(() => {
    const { s, a } = readLoc(location.pathname, location.search)
    const langChanged = prevLangRef.current !== lang
    prevLangRef.current = lang
    // Dil dəyişimi (LangContext) surəni yolda saxlayır, amma query-ni (?a=)
    // atır — surə yeni dildə təzədən yüklənir, oxunan ayəyə qayıdırıq
    if (langChanged && s && s === selectedRef.current && !a) {
      const cur = currentAyahRef.current
      if (cur > 1) { setPendingAyah(cur); setQuery(s, cur) }
      return
    }
    if (s !== selectedRef.current) {
      setSelected(s)
      if (s) { setPendingAyah(a); window.scrollTo(0, 0) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search, lang])

  // Birbaşa linklə açılış (/quran/2-al-baqara?a=90) — oxuma kimi sayılsın, yer yazılsın
  const deepLinkRef = useRef(false)
  useEffect(() => {
    if (deepLinkRef.current || !selected) return
    deepLinkRef.current = true
    trackRead(selected)
    saveBookmark(selected, pendingAyah || undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Oxuyucu bağlandı → siyahının əvvəlki yerinə qayıt; bəlləkdəki yeri yenilə
  const wasOpenRef = useRef(!!selected)
  useEffect(() => {
    if (selected) { wasOpenRef.current = true; return }
    if (!wasOpenRef.current) return
    wasOpenRef.current = false
    // Son oxunan yer itməsin: gözləyən yazını dərhal yaz, sonra yer yazmanı söndür — siyahının sürüşmə
    // bərpası (scrollTo) oxuyucunun dinləyicisinə "oxuma" kimi düşüb yeri 1-ci ayə ilə əvəz edirdi
    flushSave()
    armedRef.current = false
    setBookmark(readBookmark())
    const y = listScrollRef.current
    requestAnimationFrame(() => window.scrollTo(0, y))
  }, [selected, flushSave])

  // INP: süzgəc / sıralama / axtarış dəyişəndə 114 kartlıq şəbəkə yenidən düzülür (FLIP + düzülüş,
  // CPU ×4-də 0.7–1.8 s). Çip, seçici və sahə dərhal yenilənir; siyahı gecikdirilmiş dəyərlərlə
  // (useDeferredValue) növbəti, kəsilə bilən render-də qurulur — toxunuşun cavabı gözləmir.
  const dSearch = useDeferredValue(search)
  const dFilter = useDeferredValue(filter)
  const dJuz = useDeferredValue(juz)
  const dSort = useDeferredValue(sort)
  const dFit = useDeferredValue(fit)
  const filtered = useMemo(() => {
    const search = dSearch, filter = dFilter, juz = dJuz, sort = dSort, fit = dFit
    const q = search.toLowerCase()
    const list = surahs.filter(s => {
      // Bütün yazılışlarda axtar (az/ru/tr adları, ingiliscə, ərəbcə, nömrə)
      const locals = ['az', 'ru', 'tr'].map(l => getSurahLocal(s.number, l)).filter(Boolean)
      const matchQ = !q || s.englishName.toLowerCase().includes(q) ||
        s.name.includes(search) || String(s.number).includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        locals.some(x => x.name.toLowerCase().includes(q) || x.meaning.toLowerCase().includes(q))
      const matchF = filter === 'all' ||
        (filter === 'meccan' && s.revelationType === 'Meccan') ||
        (filter === 'medinan' && s.revelationType === 'Medinan')
      const matchJ = !juz || JUZ_VERSES[juz - 1].some(p => p[0] === s.number)
      return matchQ && matchF && matchJ && (!fit || fit.has(s.number))
    })
    if (fit) {   // vaxta ən yaxın surə əvvəl (Map-in öz sırası)
      const order = new Map([...fit.keys()].map((n, i) => [n, i]))
      return [...list].sort((a, b) => order.get(a.number) - order.get(b.number))
    }
    if (sort === 'short') return [...list].sort((a, b) => a.numberOfAyahs - b.numberOfAyahs || a.number - b.number)
    if (sort === 'long') return [...list].sort((a, b) => b.numberOfAyahs - a.numberOfAyahs || a.number - b.number)
    if (sort === 'rev') return [...list].sort((a, b) => (REVELATION_ORDER[a.number - 1] || 0) - (REVELATION_ORDER[b.number - 1] || 0))
    return list
  }, [surahs, dSearch, dFilter, dJuz, dSort, dFit])
  // Batch Q: kartlar ekranda canlanır, süzgəc/sıralama dəyişəndə yeni yerinə sürüşür (FLIP)
  const gridRef = useRef(null)
  const gridSig = selected || searchMode !== 'surah' || view !== 'surahs' ? '' : filtered.map(s => s.number).join(',')
  useSurahGridFx(gridRef, gridSig)
  // Siyahı ekrandadır — oxuyucunun chunk-larını boş vaxtda hazırla (warmReader)
  useEffect(() => {
    if (selected) return undefined
    let alive = true
    whenIdle({ delay: 2500, timeout: 3000 }).then(() => { if (alive) warmReader() })
    return () => { alive = false }
  }, [selected])
  // "Gecə səması" (SurahNightSky) — surə dəyişəndə bağlanır
  const [nightSky, setNightSky] = useState(false)
  const nightBtnRef = useRef(null)
  useEffect(() => { setNightSky(false) }, [selected])

  // Hero-dakı "Quran haqqında" — bələdçiyə hamar keçid (ünvan dəyişmir)
  const jumpToAbout = (e) => {
    if (!isPlainClick(e)) return
    const el = document.getElementById('qp-about')
    if (!el) return
    e.preventDefault()
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }

  // ── Oxuyucu ──
  // Surə yüklənərkən də açılır (spinner ilə) — əvvəl yüklənənə qədər
  // siyahı ekranda qalırdı və toxunuşun heç nə etmədiyi görünürdü.
  if (selected) {
    const prevS = surahByNum(selected - 1)
    const nextS = surahByNum(selected + 1)
    const prevLabel = stripArrows(t.prevSurah)
    const nextLabel = stripArrows(t.nextSurah)
    const bmLabel = pickUi(BOOKMARK_LABELS, lang, 'en')
    const rawMeaning = !ready ? '' : (extra ? '' : surahMeaning(surah, lang))
    // Məna adla eynidirsə (məs. "Yasin") təkrarlamırıq
    const meaning = ready && rawMeaning !== surahTitle(surah, lang) ? rawMeaning : ''
    // Mədinə mushafında səhifələr və cüzlər (yerli cədvəllər — şəbəkəsiz)
    const row = SURAH_TABLE[selected - 1]
    const surahPages = row ? (row[0] === row[1] ? String(row[0]) : `${row[0]}–${row[1]}`) : ''
    const jz = juzOfSurah(selected)
    const surahJuz = jz.length ? (jz.length === 1 ? String(jz[0]) : `${jz[0]}–${jz[jz.length - 1]}`) : ''
    // Surə atmosferi: yalnız adı təbiət/səma hadisəsi olan surələrdə (data/surahAtmosphere)
    const hasAtmos = !!atmosSceneOf(selected)
    const showAtmos = hasAtmos && atmosOn && ready
    const vl = pickUi(VIEW_LABELS, lang, 'en')
    const viewCustom = memorize || tajOn || candleOn || parOn || script === 'indopak' || Boolean(cmpKey)
    const al = pickUi(ATMOS_LABELS, lang)
    const candleL = pickUi(CANDLE_LABELS, lang)
    return (
      <div className={`quran-reader${showAtmos ? ' has-atmos' : ''}${parCols ? ' is-parallel' : ''}`} ref={readerRef}>
        {showAtmos && <Suspense fallback={null}><SurahAtmosphere key={selected} n={selected} /></Suspense>}
        {candleOn && ready && (
          <Suspense fallback={null}>
            <CandleLight key={selected} rootRef={listRef} itemSelector="[data-ayah]" activeSelector=".ayah-card.is-playing" raise />
          </Suspense>
        )}
        <div className="reader-toolbar" ref={toolbarRef}>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm reader-back" onClick={closeReader}>
            <DirArrow back /> {stripArrows(t.backBtn)}
          </button>
          <div className="reader-controls" ref={controlsRef}>
            {/* Ayəyə keç (qısayol: G) — surə yüklənənə qədər söndürülür */}
            <button type="button" ref={jumpBtnRef} className={`ctrl-btn ctrl-jump ${jumpOpen ? 'active' : ''}`}
              disabled={!ready} aria-expanded={jumpOpen} aria-controls="qp-jump" aria-keyshortcuts="G"
              title={`${jl.jump} (G)`} onClick={() => { haptic(); setViewOpen(false); setJumpOpen(o => !o) }}>
              <Icon name="target" size={16} /><span className="ctrl-jump__label">{jl.jump}</span>
            </button>
            {hasTafsir ? (
              <button type="button" className={`ctrl-btn ${showTafsir ? 'active' : ''}`} aria-pressed={showTafsir}
                onClick={() => { haptic(); setShowTafsir(s => !s) }}>
                {showTafsir && <Icon name="check" size={16} className="ctrl-check" />}{tafsirLabel}
              </button>
            ) : (
              <button type="button" className={`ctrl-btn ${showTrans ? 'active' : ''}`} aria-pressed={showTrans}
                onClick={() => { haptic(); setShowTrans(s => !s) }}>
                {showTrans && <Icon name="check" size={16} className="ctrl-check" />}{t.translationLabel}
              </button>
            )}
            <button type="button" className="ctrl-btn ctrl-nav" disabled={selected <= 1}
              aria-label={prevLabel} title={prevLabel} onClick={() => openSurah(selected - 1)}>
              <DirArrow back /><span className="ctrl-label">{prevLabel}</span>
            </button>
            <button type="button" className="ctrl-btn ctrl-nav" disabled={selected >= 114}
              aria-label={nextLabel} title={nextLabel} onClick={() => openSurah(selected + 1)}>
              <span className="ctrl-label">{nextLabel}</span><DirArrow />
            </button>
            {/* Görünüş: ölçü, yazı, əzbər, təcvid, Zen, şam işığı, fon səsi, paralel, müqayisə */}
            <button type="button" ref={viewBtnRef} className={`ctrl-btn ctrl-view ${viewOpen ? 'active' : ''}${viewCustom ? ' has-dot' : ''}`}
              aria-expanded={viewOpen} aria-controls="qp-view" onClick={() => { haptic(); setJumpOpen(false); setViewOpen(o => !o) }} data-testid="reader-view-btn">
              <Icon name="palette" size={16} /><span>{vl.view}</span>
            </button>
            {/* Əlfəcin — "hifz" ikonundakı lent (Icon.jsx-də ayrıca əlfəcin ikonu yoxdur) */}
            <button type="button" className={`ctrl-btn ctrl-bookmark ${bookmark && bookmark.surah === selected ? 'active' : ''}`}
              onClick={() => { haptic(); saveBookmark(selected, currentAyahRef.current || undefined) }} title={bmLabel} aria-label={bmLabel}
              aria-pressed={!!bookmark && bookmark.surah === selected}>
              <Icon name="hifz" size={18} />
            </button>
          </div>
          {/* Surədə irəliləyiş — panelin alt kənarında nazik xətt (JS birbaşa transform yazır) */}
          <span className="reader-progress" aria-hidden="true"><span ref={progressRef} /></span>
          {/* «Görünüş» paneli (2026-12-31): oxunuşu dəyişən hər şey bir yerdə — zolaqda 12 düymə əvəzinə bir sıra.
              DOM-da həmişə var (hidden) — vəziyyət və əlçatan adlar itmir */}
          <div className="qp-view" id="qp-view" ref={viewRef} hidden={!viewOpen} role="group" aria-label={vl.view} data-testid="reader-view">
            <div className="qp-view__row">
            {/* dir="ltr": ərəbcədə "A−" bidi qaydası ilə "−A" kimi görünürdü.
                Həddə çatanda düymə söndürülür (əvvəl basılırdı, heç nə olmurdu) */}
            {/* Əlçatan ad görünən yazını da daşıyır (WCAG 2.5.3 "Label in Name" —
                səsli idarədə "A− düyməsi" deyə bilmək üçün) */}
            <button type="button" className="ctrl-btn" dir="ltr" aria-label={`A− · ${fl.smaller}`} title={fl.smaller}
              disabled={fontSize <= FONT_MIN + 0.01} onClick={() => setFontSize(f => stepFont(f, -1))}>A−</button>
            <button type="button" className="ctrl-btn" dir="ltr" aria-label={`A+ · ${fl.larger}`} title={fl.larger}
              disabled={fontSize >= FONT_MAX - 0.01} onClick={() => setFontSize(f => stepFont(f, 1))}>A+</button>
            </div>
            {/* Yazı seçimi: Osmani / Hind-Pakistan (yadda qalır; IndoPak şrifti yalnız seçiləndə yüklənir) */}
            <div className="qp-script" data-testid="script-select">
              <span className="qp-script__label" id="qp-script-lbl">{scl.label}</span>
              <SegGroup id="qp-script">
              <div className="ui-segmented qp-script__seg seg-pill-host" role="group" aria-labelledby="qp-script-lbl" aria-describedby="qp-script-hint" data-wow-off="">
                {['uthmani', 'indopak'].map(k => (
                  <button type="button" key={k} aria-pressed={script === k} onClick={() => chooseScript(k)}
                    data-testid={`script-${k}`} title={k === 'indopak' ? scl.hint : undefined}>
                    <SegPill on={script === k} />{scl[k]}
                  </button>
                ))}
              </div>
              </SegGroup>
              <span className="ui-sr-only" id="qp-script-hint">{scl.hint}</span>
            </div>
            <div className="qp-view__grid">
            {/* Əzbər rejimi: ərəb mətni bulanır, hər ayə "Göstər" ilə açılır */}
            <button type="button" className={`ctrl-btn ctrl-memo ${memorize ? 'active' : ''}`} aria-pressed={memorize}
              disabled={!ready} title={xl.memorizeHint} aria-label={xl.memorize}
              onClick={() => {
                haptic()
                listRef.current?.querySelectorAll('[data-revealed]').forEach(el => el.removeAttribute('data-revealed'))
                listRef.current?.querySelectorAll('.ayah-reveal').forEach(b => { b.setAttribute('aria-pressed', 'false'); const l = b.querySelector('.ayah-reveal__label'); if (l) l.textContent = xl.reveal })
                setMemorize(m => !m)
              }}>
              <Icon name="eye" size={16} /><span className="ctrl-memo__label">{xl.memorize}</span>
            </button>
            {/* Təcvid rəngləri (opt-in) — rəng açarı oxuyucunun başlığından sonra */}
            <button type="button" className={`ctrl-btn ctrl-memo ctrl-tajweed ${tajOn ? 'active' : ''}`} aria-pressed={tajOn}
              disabled={!ready} title={tjl.hint} aria-label={`${tjl.label} — ${tjl.hint}`} onClick={toggleTajweed} data-testid="tajweed-toggle">
              <Icon name="palette" size={16} /><span className="ctrl-memo__label">{tjl.label}</span>
            </button>
            {/* v5.7: Zen — tam ekran dinləmə (components/quran/QuranZen) */}
            <button type="button" className="ctrl-btn ctrl-zen" disabled={!ready} title={xl.zenHint} aria-label={`${xl.zen} — ${xl.zenHint}`}
              onClick={() => { haptic(); setViewOpen(false); setZen(true) }} data-testid="zen-open">
              <Icon name="moonStar" size={16} /><span className="ctrl-memo__label">{xl.zen}</span>
            </button>
            {/* Şam işığı — gecə oxusu: kənarlar qaralır, oxunan / ortadakı ayə isti işıqda (CandleLight) */}
            <button type="button" className={`ctrl-btn ctrl-memo ctrl-candle ${candleOn ? 'active' : ''}`} aria-pressed={candleOn}
              disabled={!ready} title={candleL.hint} aria-label={`${candleL.label} — ${candleL.hint}`} onClick={toggleCandle} data-testid="candle-toggle">
              <Icon name="candle" size={16} /><span className="ctrl-memo__label">{candleL.label}</span>
            </button>
            {/* Fon atmosferi (yalnız səhnəsi olan surədə): adın mənasına uyğun çox zəif hərəkətli fon */}
            {hasAtmos && (
              <button type="button" className={`ctrl-btn ctrl-memo ctrl-atmos ${atmosOn ? 'active' : ''}`} aria-pressed={atmosOn}
                title={al.hint} aria-label={al.label} onClick={toggleAtmos} data-testid="atmos-toggle">
                <Icon name="sparkle" size={16} /><span className="ctrl-memo__label">{al.label}</span>
              </button>
            )}
            {/* v6.9: sakit fon səsi (yağış, külək, dəniz, gecə — cihazda sintez) */}
            <AmbientSound lang={lang} className="qp-amb" variant="ctrl" />
            {qeOptions.length > 0 && ready && (<>
                {/* Paralel tərcümə: ərəb + 2–3 tərcümə sütunlarda (seçici və yükləyici tənbəl komponentdədir) */}
                <button type="button" className={`ctrl-btn ${parOn ? 'active' : ''} qp-par-toggle`}
                  aria-pressed={parOn} title={pl.hint} onClick={toggleParallel} data-testid="par-toggle">
                  <Icon name="columns" size={16} />{pl.toggle}<span className="ui-sr-only"> — {pl.hint}</span>
                </button>
            </>)}
            </div>
            {qeOptions.length > 0 && !parOn && ready && (
                <label className="qp-trans-src__field">
                  <span className="qp-trans-src__label">{cl.label}</span>
                  <select className="ui-select ui-select--sm qp-trans-src__select" value={cmpKey} onChange={e => setCompare(e.target.value)} data-testid="compare-select">
                    <option value="">{cl.off}</option>
                    {transKey && <option value="std">{pickUi(DEFAULT_TRANSLATOR, lang, 'en')}</option>}
                    {qeOptions.filter(o => o.key !== transKey).map(o => <option key={o.key} value={o.key}>{o.name}</option>)}
                  </select>
                </label>
            )}
          </div>
          {jumpOpen && ready && (
            <AyahJump total={surah.verses.length} current={currentAyahRef.current} labels={jl}
              optionLabel={n => capFirst(ayahLabel(n, lang))}
              preview={n => previewWords(lang === 'ar' ? surah.verses[n - 1]?.ar : surah.verses[n - 1]?.tr)}
              previewLang={lang === 'ar' ? 'ar' : tlang} arrow={<DirArrow />}
              onJump={onJump} onClose={closeJump} inputRef={jumpInputRef} triggerRef={jumpBtnRef} />
          )}
        </div>
        {surahError && (
          <QEmpty icon="alert" bad action={
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => setAttempt(a => a + 1)}>
              <Icon name="refresh" className="ui-btn__icon" />{rl.retry}
            </button>
          }>{rl.msg}</QEmpty>
        )}
        {!ready && !surahError && (
          <>
            <div className="spinner-wrap q-spinner"><div className="spinner"/><span className="spinner-text">{t.loading}</span></div>
            <ReaderSkeleton label={t.loading} />
          </>
        )}
        {ready && (
          <>
            <header className="reader-header reader-header--unwan" data-reveal="scale">
              <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
              {/* Ünvan (təzhib): mərkəzdə surənin rozeti (medalyon) + qızılı çərçivədə ərəbcə ad */}
              <div className="reader-header__top is-unwan">
                {/* Batch Q: surənin rozeti (kartdakı ilə eyni — keçiddə kartdan bura "uçur") +
                    oxu irəliləyişi halqası (--rp, paintProgress yazır; React render yoxdur) */}
                <span className="rh-glyph" data-vt-glyph="" ref={glyphRingRef} aria-hidden="true">
                  <Suspense fallback={<SurahArt n={surah.number} />}><SurahGlyph n={surah.number} className="sg--hero" /></Suspense>
                  <svg className="rh-ring" viewBox="0 0 100 100" focusable="false">
                    <circle className="rh-ring__track" cx="50" cy="50" r="48" />
                    <circle className="rh-ring__bar" cx="50" cy="50" r="48" pathLength="1" />
                  </svg>
                </span>
                <UnwanFrame className="uw--reader">
                  <h1 className="reader-arabic" lang="ar">{surah.name}</h1>
                </UnwanFrame>
                <div className="reader-info">
                  <span className="reader-number ui-num">{surah.number}</span>
                  {lang !== 'ar' && (
                    <h2 className="reader-english">
                      {surahTitle(surah, lang)}
                      {meaning && <span className="reader-meaning"> · {meaning}</span>}
                    </h2>
                  )}
                </div>
              </div>
              {/* Surənin açar göstəriciləri (mono rəqəm + kiçik etiket) */}
              <dl className="reader-facts">
                <div><dt>{pk(QURAN_GUIDE.facts.items[1].label, lang)}</dt><dd className="ui-num" data-count={surah.numberOfAyahs}>{surah.numberOfAyahs}</dd></div>
                <div><dt>{sl.place}</dt><dd>{revelationLabel(surah.revelationType, lang)}</dd></div>
                {surahPages && <div><dt>{pk(QURAN_GUIDE.ui.pages, lang)}</dt><dd className="ui-num" dir="ltr">{surahPages}</dd></div>}
                {surahJuz && <div><dt>{pk(QURAN_GUIDE.ui.juzLabel, lang)}</dt><dd className="ui-num" dir="ltr">{surahJuz}</dd></div>}
              </dl>
            </header>
            {/* Tərcümə seçicisi: standart nəşr + QuranEnc.com tərcümələri (mətn dəyişmir; mənbə, versiya, tarix) */}
            {extra && (
              <p className="qp-trans-src qp-trans-src__meta">
                {ql.label}: <span lang={tlang} dir={dirOf(tlang)}>{EXTRA_LANGS[tlang].by}</span>
                {' · '}<span lang={tlang}>{EXTRA_LANGS[tlang].name}</span>
              </p>
            )}
            {qeOptions.length > 0 && (
              <div className="qp-trans-src" data-reveal="fade">
                {!parOn && (
                <label className="qp-trans-src__field">
                  <span className="qp-trans-src__label">{ql.label}</span>
                  <select className="ui-select ui-select--sm qp-trans-src__select" value={transKey}
                    onChange={e => { haptic(); setTransChoices(saveTranslationChoice(lang, e.target.value)) }}>
                    <option value="">{pickUi(DEFAULT_TRANSLATOR, lang, 'en')} ({ql.def})</option>
                    <optgroup label={ql.group}>
                      {qeOptions.map(o => <option key={o.key} value={o.key}>{o.name}</option>)}
                    </optgroup>
                  </select>
                </label>
                )}
                {!parOn && cmpKey && <p className="qp-trans-src__meta qp-cmp-hint">{cl.hint}{cmpKey !== 'std' && <> · {ql.source}: <a href={quranEncUrl(cmpKey, selected, lang)} target="_blank" rel="noopener noreferrer">QuranEnc.com</a></>}</p>}
                <p className="qp-trans-src__meta" aria-live="polite">
                  {parOn ? null : qeShown ? (
                    <>
                      {ql.source}: <a href={quranEncUrl(transKey, selected, lang)} target="_blank" rel="noopener noreferrer">QuranEnc.com</a>
                      {' · '}<span dir="ltr">{qe.meta?.title}</span>
                      {qe.meta?.version && <>{' · '}{ql.version} <span className="ui-num" dir="ltr">{qe.meta.version}</span></>}
                      {qe.meta?.updated > 0 && <>{' · '}{ql.updated} <time dateTime={new Date(qe.meta.updated * 1000).toISOString().slice(0, 10)}>{qeDate(qe.meta.updated, lang)}</time></>}
                    </>
                  ) : transKey && qe.loading ? (
                    <span className="qp-trans-src__loading">{ql.loading}</span>
                  ) : transKey && qe.error ? (
                    <span className="qp-trans-src__error" role="status"><Icon name="alert" size={14} />{ql.failed}</span>
                  ) : null}
                </p>
              </div>
            )}
            {parOn && surahReady && (
              <Suspense fallback={null}>
                <ParallelPanel lang={lang} surah={selected} total={surah.verses.length} stdRows={stdRows}
                  keys={par.keys} onKeys={setParKeys} onCols={onParCols} diff={!!par.diff} onDiff={setParDiff} />
              </Suspense>
            )}
            {ipWanted && (
              <Suspense fallback={null}>
                <IndoPakNote lang={lang} status={ipStatus} onRetry={retryIndoPak} />
              </Suspense>
            )}
            {/* Fatihədə Bəsmələ 1-ci ayənin özüdür, Tövbədə isə oxunmur */}
            {hasSeparateBasmala(surah.number) && (
              <div className="reader-basmalah" data-reveal="fade">
                {ipActive && ipRows.basmala
                  ? <span className="basmalah-ar" lang="ar" data-script="indopak">{ipRows.basmala}</span>
                  : <span className="basmalah-ar" lang="ar">{BASMALA_DISPLAY}</span>}
                {/* Əlavə dildə — həmin nəşrin öz tərcüməsi (Fatihə 1:1, src/seo/langs.js) */}
                {lang !== 'ar' && (extra
                  ? <span className="basmalah-tr" lang={tlang} dir={dirOf(tlang)}>{EXTRA_LANGS[tlang].basmala}</span>
                  : <span className="basmalah-tr">{t.basmalah}</span>)}
              </div>
            )}
            {tajOn && (
              <Suspense fallback={null}>
                <TajweedLegend lang={lang} status={tajStatus} onRetry={retryTajweed} />
              </Suspense>
            )}
            {memorize && <p className="qp-memo-hint" role="status"><Icon name="eye" size={16} />{xl.memorizeHint}</p>}
            {parCols && <Suspense fallback={null}><ParallelHead cols={parCols} lang={lang} /></Suspense>}
            <div className={`ayahs-list${memorize ? ' is-memorize' : ''}`} ref={listRef} style={{ '--qp-scale': fontSize }}>
              {cardVerses?.slice(0, shownN).map(v => (
                <AyahCard key={v.n} verse={v} surahNum={surah.number} lang={lang} trLang={qeShown && !forcedQe ? lang : (qe.error && forcedQe ? 'en' : tlang)} tafsirLabel={tafsirLabel} playLabels={playLabels}
                  showTrans={!hasTafsir && showTrans} showTafsir={hasTafsir && showTafsir}
                  active={player.current === v.n} playing={playerBusy && player.current === v.n}
                  flash={flash.n === v.n ? flash.k : 0}
                  numLabel={capFirst(ayahLabel(v.n, lang))} linkLabel={jl.link}
                  onToggle={toggleAyah} onNumber={onAyahNumber}
                  tafsirOpen={tafsirOpen.has(v.n)} tafsirId={tafsirOpen.has(v.n) ? tafsirId : 0}
                  onTafsirToggle={toggleTafsir} onTafsirChange={changeTafsir}
                  saved={savedKeys.has(`${surah.number}:${v.n}`)} shared={sharedN === v.n}
                  onSave={saveAyah} onShare={shareAyah} onKaraoke={openKaraoke} xl={xlCard}
                  note={notes[`${surah.number}:${v.n}`]} onWordMenu={onWordMenu}
                  parCols={parCols} parDiff={parDiff} parSel={!!parCols && parSel === v.n} onParSel={onParSel} />
              ))}
            </div>
            {surah.verses?.some(v => v.sj) && (
              <Suspense fallback={null}>
                <SajdahMoment listRef={listRef} activeAyah={playerBusy ? player.current : null} surah={surah.number} lang={lang} />
              </Suspense>
            )}
            {player.breathing && player.surah === surah.number && (
              <Suspense fallback={null}>
                <QuranBreath analyser={player.analyser} ayah={player.current} listRef={listRef} />
              </Suspense>
            )}
            {nightSky && (
              <Suspense fallback={null}>
                <SurahNightSky n={surah.number} player={player} lang={lang} title={surahTitle(surah, lang) || String(surah.number)}
                  onClose={() => setNightSky(false)} />
              </Suspense>
            )}
            {zen && (
              <Suspense fallback={null}>
                <QuranZen player={player} verses={surah.verses} lang={lang} start={currentAyahRef.current || 1} surah={selected}
                  title={surahTitle(surah, lang) || String(selected)} onClose={() => setZen(false)} />
              </Suspense>
            )}
            {wordMenu && (
              <Suspense fallback={null}>
                <WordMenu req={wordMenu} verse={shownVerses?.find(v => v.n === wordMenu.a)} surah={surah.number} lang={lang}
                  refLabel={placeLabel(surahTitle(surah, lang) || String(surah.number), wordMenu.a, lang)}
                  note={notes[`${surah.number}:${wordMenu.a}`]} onSaveNote={saveNote} onRemoveNote={removeNote}
                  onShareAyah={shareAyah} onPausePlayer={() => { if (playerBusy) player.pause() }}
                  onPlayAyah={(n) => { if (!(playerBusy && player.current === n)) toggleAyah(n) }}
                  onClose={closeWordMenu} />
              </Suspense>
            )}
            {karaoke && (
              <Suspense fallback={null}>
                <KaraokeAyah surah={karaoke.s} ayah={karaoke.a} lang={lang} translation={karaoke.tr} onClose={closeKaraoke} />
              </Suspense>
            )}
            {/* Surənin sonu: növbəti surə, oxunmuş kimi qeyd, virdə əlavə, xatırlatma (yalnız brauzerdə, bütün ayələr görünəndə) */}
            {clientReady && viewVerses && shownN >= viewVerses.length && (
              <SurahFinishCard key={`fc${surah.number}`} surah={surah.number} lang={lang} siteLang={tlang}
                title={surahTitle(surah, lang) || String(surah.number)} nextTitle={nextS ? surahTitle(nextS, lang) : ''}
                onNext={linkTo(selected + 1)} cardRef={finishRef} />
            )}
            {clientReady && viewVerses && shownN >= viewVerses.length && (
              <Suspense fallback={null}><SiteVideo key={`v${surah.number}`} lang={lang} surah={surah.number} heading /></Suspense>
            )}
            {/* 2026-12-30: surənin məlumatı (infoqrafika, ritm, köklər) ayələrdən SONRA — əvvəl ilk ayəni 1.5 ekran aşağı itələyirdi */}
            {/* Batch Q: "Surə bir baxışda" — nazil olma sırası (114), cüz halqası, səcdə, müqəttəə, gecə səması */}
            <Suspense fallback={null}>
              <SurahInfographic key={`gi${surah.number}`} n={surah.number} lang={lang} onPick={(n) => goToAyah(n)}
                onNightSky={() => { haptic(); setNightSky(true) }} nightRef={nightBtnRef} />
            </Suspense>
            {/* v5.6: surənin ritmi — hər ayə bir sütun (söz sayı); toxunuş → ayəyə keçid.
                Batch Q: səslənən ayə dalğada işıqlanır (active), kompüterdə açıq başlayır */}
            <Suspense fallback={null}>
              <SurahRhythm key={`rh${surah.number}`} verses={surah.verses} madani={surah.revelationType === 'Medinan'} lang={lang} onPick={(n) => goToAyah(n)}
                active={playerBusy ? player.current : null} defaultOpen />
            </Suspense>
            <SurahRootCloud key={`rc${surah.number}`} surah={surah.number} lang={lang} />
            {/* Surənin sonunda: əvvəlki / növbəti surə (telefonda paneldə yalnız ox görünür) */}
            <div className="reader-pager" data-reveal="">
              {selected > 1 && (
                <a className="reader-pager-btn prev" href={pathFor('quran', tlang, selected - 1)} onClick={linkTo(selected - 1)}>
                  <span className="reader-pager-dir"><DirArrow back /> {prevLabel}</span>
                  <span className="reader-pager-name">{surahTitle(prevS, lang) || selected - 1}</span>
                </a>
              )}
              {selected < 114 && (
                <a className="reader-pager-btn next" href={pathFor('quran', tlang, selected + 1)} onClick={linkTo(selected + 1)}>
                  <span className="reader-pager-dir">{nextLabel} <DirArrow /></span>
                  <span className="reader-pager-name">{surahTitle(nextS, lang) || selected + 1}</span>
                </a>
              )}
            </div>
            {/* Yapışqan mini-pleyer — oxuyucunun altında, ekranın aşağısında qalır */}
            <QuranPlayer player={player} lang={lang} total={surah.verses.length}
              verseLabel={n => capFirst(ayahLabel(n, lang))} />
          </>
        )}
      </div>
    )
  }

  // "Bəqərə, 50-ci ayə" — ayə yoxdursa (köhnə əlfəcin, surənin əvvəli) yalnız ad
  const bmSurah = bookmark ? surahByNum(bookmark.surah) : null
  const bmTitle = bookmark ? (surahTitle(bmSurah, lang) || bookmark.name || String(bookmark.surah)) : ''
  const bookmarkName = bookmark?.ayah ? placeLabel(bmTitle, bookmark.ayah, lang) : bmTitle
  // Surədə irəliləyiş (düymənin altındakı nazik xətt)
  const bmProgress = bookmark?.ayah && bmSurah?.numberOfAyahs ? Math.min(1, bookmark.ayah / bmSurah.numberOfAyahs) : 0
  const mostReadName = (() => {
    const n = +getMostRead(stats.reads)
    if (!n) return '-'
    return surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)
  })()
  const readCount = Object.keys(stats.reads).length
  const streakDays = calcStreak(stats.dates)
  const ui = QURAN_GUIDE.ui
  // Seçilmiş cüzün surə hissələri (qrafik): ən uzun 10 hissə, surə sırası ilə
  const juzParts = juz ? JUZ_VERSES[juz - 1] : null
  const juzBars = juzParts
    ? [...juzParts].sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])).slice(0, 10).sort((a, b) => a[0] - b[0])
      .map(([s, f, l]) => ({
        key: s,
        label: `${s}. ${surahTitle(surahByNum(s), lang) || staticSurahName(s, lang)}`,
        value: l - f + 1,
        note: (f > 1 || l < (SURAH_TABLE[s - 1]?.[2] || l)) ? `${f}–${l}` : undefined,
      }))
    : null

  return (
    <>
      {/* Kompakt hero (dizayn v3): eyebrow · h1 · bir cümlə · necə işlədilir · 4 açar rəqəm.
          Sağda (≥900px) — oxuma statistikası (varsa) və ya xəttatlıq lövhəsi */}
      <header className="ui-page-hero ui-page-hero--split qp-hero">
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
        <div className="ui-container">
          <div className="ui-page-hero__text">
            <span className="ui-eyebrow">{navGroupLabel('quran', lang)}</span>
            <h1 className="ui-display">{t.title}</h1>
            <p className="ui-lead">{pk(QURAN_GUIDE.ui.lead, lang)}</p>
            <p className="ui-page-hero__how"><Icon name="info" size={16} />{pk(ui.how, lang)}</p>
            <ul className="ui-page-hero__stats">
              {QURAN_GUIDE.facts.items.slice(0, 4).map(f => (
                <li key={f.value} title={f.hint ? pk(f.hint, lang) : undefined}><b data-count={/^\d+$/.test(f.value) ? f.value : undefined}>{f.value}</b><span>{pk(f.label, lang)}</span></li>
              ))}
            </ul>
            <div className="ui-page-hero__actions">
              {bookmark && (
                // Klikdə surə açılır və yüklənəndən sonra dəqiq həmin ayəyə keçilir
                <button type="button" className="ui-btn ui-btn--primary qp-continue" onClick={() => openSurah(bookmark.surah, bookmark.ayah)}>
                  <Icon name="hifz" className="ui-btn__icon" />
                  <span className="qp-continue__label">{pickUi(BOOKMARK_LABELS, lang, 'en')}</span>
                  {bookmarkName && <span className="qp-continue__name">{bookmarkName}</span>}
                  <DirArrow />
                  {bmProgress > 0 && <span className="qp-continue__bar" style={{ '--p': bmProgress.toFixed(3) }} aria-hidden="true" />}
                </button>
              )}
              <a className={`ui-btn ui-btn--sm ${bookmark ? 'ui-btn--ghost' : 'ui-btn--secondary'} qp-about-link`} href="#qp-about" onClick={jumpToAbout}>
                <Icon name="learn" className="ui-btn__icon" />{pk(QURAN_GUIDE.nav, lang)}
              </a>
            </div>
          </div>
          <div className="ui-page-hero__aside qp-hero__aside">
            {stats.sessions > 0 ? (
              <section className="qp-mystats" aria-label={pk(ui.yourReading, lang)}>
                <ProgressRing value={readCount} max={114} size={84} thickness={8}
                  label={pk(ui.yourReading, lang)} sub={`${readCount} / 114 ${pk(ui.surahsWord, lang)}`} />
                <dl className="ui-kv qp-mystats__kv">
                  <div><dt>{st.reads}</dt><dd className="ui-num" data-count={stats.sessions}>{stats.sessions}</dd></div>
                  <div><dt>{st.streak}</dt><dd className="ui-num" data-count={streakDays}>{streakDays}</dd></div>
                  <div><dt>{st.most}</dt><dd className="qp-mystats__name">{mostReadName}</dd></div>
                </dl>
                <p className="qp-mystats__note">{pk(ui.readingNote, lang)}</p>
              </section>
            ) : lang !== 'ar' ? (
              <div className="qp-plaque" aria-hidden="true">
                {/* v4: arxada yavaş fırlanan səkkizguşəli ulduz + ərəb yazısı "mürəkkəblə" çəkilir */}
                <svg className="qp-plaque__star" viewBox="0 0 100 100" aria-hidden="true">
                  <rect x="18" y="18" width="64" height="64" rx="2" />
                  <rect x="18" y="18" width="64" height="64" rx="2" transform="rotate(45 50 50)" />
                  <circle cx="50" cy="50" r="22" />
                </svg>
                <span className="qp-plaque__ar" lang="ar" data-anim="ink">القرآن الكريم</span>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <section className="ui-section ui-section--tight qp-list" aria-label={t.title}>
        <div className="ui-container">
          {/* Axtarış paneli: seqment (surə / ayə) + sahə */}
          <div className="qp-toolbar">
            <SegGroup id="qp-mode">
            <div className="ui-segmented qp-mode seg-pill-host" role="group" aria-label={sl.mode} data-wow-off="">
              <button type="button" aria-pressed={searchMode === 'surah'} onClick={() => setSearchMode('surah')}>
                <SegPill on={searchMode === 'surah'} />{sl.surahSearch}
              </button>
              <button type="button" aria-pressed={searchMode === 'verse'} onClick={() => setSearchMode('verse')}>
                <SegPill on={searchMode === 'verse'} />{sl.verseSearch}
              </button>
            </div>
            </SegGroup>
            <div className="quran-search-bar">
              <Icon name="search" size={18} className="qp-search-icon" />
              {searchMode === 'surah' ? (
                <input type="search" className="ui-input qp-search-input" placeholder={t.searchPh} aria-label={t.searchPh}
                  value={search} onChange={e => setSearch(e.target.value)} />
              ) : (
                <input type="search" className="ui-input qp-search-input" placeholder={sl.verseSearch} aria-label={sl.verseSearch}
                  value={verseSearch} onChange={e => setVerseSearch(e.target.value)} />
              )}
            </div>
          </div>
          {searchMode === 'surah' && (
            <SegGroup id="qp-views">
            <div className="ui-segmented qp-views seg-pill-host" role="group" aria-label={xl.views} data-wow-off="">
              {[
                { key: 'surahs', label: xl.surahs, icon: 'quran' },
                { key: 'juz', label: xl.juz, icon: 'mushaf' },
                { key: 'saved', label: xl.saved, icon: 'hifz', count: savedList.length },
              ].map(v => (
                <button type="button" key={v.key} aria-pressed={view === v.key} onClick={() => setView(v.key)}>
                  <SegPill on={view === v.key} />
                  <Icon name={v.icon} size={16} />{v.label}
                  {v.count ? <span className="qp-views__n ui-num">{v.count}</span> : null}
                </button>
              ))}
            </div>
            </SegGroup>
          )}
          {searchMode === 'surah' && view === 'juz' && (
            <ul className="qp-juz-grid" role="list">
              {JUZ_VERSES.map((parts, i) => {
                const n = i + 1
                const [fs, fa] = parts[0]
                const last = parts[parts.length - 1]
                const ayahs = parts.reduce((sum, p) => sum + p[2] - p[1] + 1, 0)
                const nameOf = num => surahTitle(surahByNum(num), lang) || staticSurahName(num, lang)
                const title = ui.juzN[lang] ? ui.juzN[lang](n) : ui.juzN.az(n)
                return (
                  <li key={n}>
                    <a className="qp-juz-card" href={`${pathFor('quran', tlang, fs)}${fa > 1 ? `?a=${fa}` : ''}`}
                      onClick={e => { if (!isPlainClick(e)) return; e.preventDefault(); openSurah(fs, fa) }}>
                      <span className="surah-num qp-juz-ring" style={{ '--jp': (n / 30).toFixed(4), '--jd': `${Math.min(i, 9) * 50}ms` }}>{n}</span>
                      <span className="qp-juz-card__body">
                        <span className="qp-juz-card__title">{title}</span>
                        <span className="qp-juz-card__range">
                          <span>{xl.juzFrom}: <b>{nameOf(fs)}</b> <span className="ui-num" dir="ltr">{fs}:{fa}</span></span>
                          <span>{xl.juzTo}: <b>{nameOf(last[0])}</b> <span className="ui-num" dir="ltr">{last[0]}:{last[2]}</span></span>
                        </span>
                        <span className="qp-juz-card__meta">
                          <span className="ui-badge">{xl.surahsN(parts.length)}</span>
                          <span className="ui-badge">{ayahCountText(ayahs, lang)}</span>
                          {JUZ_START_PAGES[i] ? <span className="ui-badge">{xl.pageN(JUZ_START_PAGES[i])}</span> : null}
                        </span>
                      </span>
                      <DirArrow />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
          {searchMode === 'surah' && view === 'saved' && (
            <>
            {savedList.length ? (
              <>
                <p className="qp-saved-note"><Icon name="info" size={16} />{xl.savedNote}</p>
                <ul className="qp-saved-grid" role="list">
                  {savedList.map(x => {
                    const name = surahTitle(surahByNum(x.s), lang) || staticSurahName(x.s, lang)
                    const label = placeLabel(name, x.a, lang)
                    return (
                      <li key={`${x.s}:${x.a}`} className="qp-saved-card">
                        <span className="surah-num" aria-hidden="true">{x.s}</span>
                        <a className="qp-saved-card__open" href={`${pathFor('quran', tlang, x.s)}?a=${x.a}`}
                          onClick={e => { if (!isPlainClick(e)) return; e.preventDefault(); openSurah(x.s, x.a) }}>
                          <span className="qp-saved-card__title">{label}</span>
                          <span className="qp-saved-card__ref ui-num" dir="ltr">{x.s}:{x.a}</span>
                        </a>
                        {lang !== 'ar' && <span className="qp-saved-card__ar" lang="ar" aria-hidden="true">{SURAH_TABLE[x.s - 1]?.[4]}</span>}
                        <button type="button" className="qp-saved-card__del" onClick={() => toggleSaved(x.s, x.a)}
                          aria-label={`${xl.remove} — ${label}`} title={xl.remove}>
                          <Icon name="trash" size={16} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            ) : <EmptyState icon="hifz" text={xl.savedEmpty} card role="status" className="qp-empty-art" testId="quran-saved-empty" />}
            <QuranNotes notes={notes} onRemove={removeNote} lang={lang} labelOf={noteLabelOf} nameOf={noteNameOf}
              hrefOf={(s, a) => `${pathFor('quran', tlang, s)}?a=${a}`} onOpen={openSurah} />
            </>
          )}
          {searchMode === 'surah' && view === 'surahs' && (
            <>
              <div className="qp-filters">
                <div className="qp-chips" role="group" aria-label={sl.place}>
                  {[
                    { key:'all',     label: t.all },
                    { key:'meccan',  label: t.meccan },
                    { key:'medinan', label: t.medinan },
                  ].map(f => (
                    <button type="button" key={f.key} className="ui-chip"
                      aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>{f.label}</button>
                  ))}
                </div>
                <label className="qp-juz">
                  <span className="ui-sr-only">{pk(ui.juz, lang)}</span>
                  <select className="ui-select qp-juz__select" value={juz} onChange={e => setJuz(Number(e.target.value))}>
                    <option value={0}>{pk(ui.allJuz, lang)}</option>
                    {JUZ_VERSES.map((_, i) => <option key={i + 1} value={i + 1}>{ui.juzN[lang] ? ui.juzN[lang](i + 1) : ui.juzN.az(i + 1)}</option>)}
                  </select>
                </label>
                {/* Vaxt seçiləndə sıra vaxta görədir — sıralama seçimi gizlənir */}
                {!minutes && <label className="qp-juz">
                  <span className="ui-sr-only">{xl.sort}</span>
                  <select className="ui-select qp-juz__select" value={sort} onChange={e => setSort(e.target.value)}>
                    <option value="mushaf">{xl.sortMushaf}</option>
                    <option value="short">{xl.sortShort}</option>
                    <option value="long">{xl.sortLong}</option>
                    <option value="rev">{xl.sortRev}</option>
                  </select>
                </label>}
                <label className="qp-juz">
                  <span className="ui-sr-only">{tml.ask}</span>
                  <select className="ui-select qp-juz__select" value={minutes} onChange={e => setMinutes(Number(e.target.value))} data-testid="qp-minutes">
                    <option value={0}>{minutes ? tml.all : tml.ask}</option>
                    {MINUTE_CHOICES.map(n => <option key={n} value={n}>{tml.n(n)}</option>)}
                  </select>
                </label>
                {!listLoading && !listError && (
                  <span className="qp-count ui-num" aria-live="polite">
                    {filtered.length} {String(st.surahs).toLocaleLowerCase(lang)}
                  </span>
                )}
              </div>
              {/* Seçilmiş cüz: hansı surədən neçə ayə düşür (bir baxışda) */}
              {juzBars && (
                <ChartFigure className="qp-juzchart" title={(pickUi(ui.juzChart, lang))(juz)}
                  sub={pk(ui.juzChartSub, lang)}
                  note={`${juzParts.length > juzBars.length ? `${(pickUi(ui.juzMore, lang))(juzParts.length - juzBars.length)} · ` : ''}${pk(ui.juzSrc, lang)}`}>
                  <BarChart data={juzBars} format={v => `${v}`} labelWidth="46%" label={(pickUi(ui.juzChart, lang))(juz)} />
                </ChartFigure>
              )}
              {listLoading && (
                <>
                  <div className="spinner-wrap q-spinner"><div className="spinner"/><span className="spinner-text">{t.loading}</span></div>
                  <ListSkeleton label={t.loading} />
                </>
              )}
              {!listLoading && listError && (
                <QEmpty icon="alert" bad action={
                  <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => setListAttempt(a => a + 1)}>
                    <Icon name="refresh" className="ui-btn__icon" />{rl.retry}
                  </button>
                }>{rl.listMsg}</QEmpty>
              )}
              {dFit && !listLoading && !listError && (
                <p className="qp-revnote" data-testid="minutes-note"><Icon name="info" size={15} /> <span>{tml.note(WORDS_PER_MIN)}</span></p>
              )}
              {dSort === 'rev' && !dFit && !listLoading && !listError && (
                <p className="qp-revnote" data-testid="rev-note"><Icon name="info" size={15} /> <span>{pickUi(REV_SORT, lang, 'en').note}</span></p>
              )}
              {/* Kart şəbəkəsi (telefonda qruplaşdırılmış siyahı) */}
              <div className="surah-grid" data-reveal="stagger" ref={gridRef}>
                {filtered.map((s) => {
                  const isAr = lang === 'ar'
                  const displayName = surahTitle(s, lang)
                  // ərəbcədə ingiliscə məna yox, "7 آيات · مكية"
                  // "Nazil olma sırası" görünüşündə: "Revealed #1 · Meccan · 19 verses" (mushaf nömrəsi rozetdə qalır)
                  // Vaxt süzgəcində: "≈ 4 dəq · 30 ayə"
                  const displayMeta = dFit
                    ? [tml.approx(dFit.get(s.number)), ayahNb(s.numberOfAyahs, lang)].join(' · ')
                    : dSort === 'rev'
                    ? [pickUi(REV_SORT, lang, 'en').revN(REVELATION_ORDER[s.number - 1]), revelationLabel(s.revelationType, lang), ayahNb(s.numberOfAyahs, lang)].join(' · ')
                    : isAr
                    ? `${ayahNb(s.numberOfAyahs, lang)} · ${revelationLabel(s.revelationType, lang)}`
                    : [extra ? '' : surahMeaning(s, lang), ayahNb(s.numberOfAyahs, lang)].filter(Boolean).join(' · ')
                  const isMadani = s.revelationType === 'Medinan'
                  const wasRead = !!stats.reads[s.number]
                  const here = bookmark?.surah === s.number
                  return (
                    <a key={s.number} data-n={s.number} className={`surah-card${here ? ' is-here' : ''}${isMadani ? ' is-madani' : ''}`} href={pathFor('quran', tlang, s.number)}
                      onClick={linkTo(s.number)} onPointerDown={ripple}>
                      {/* Surənin rozeti — məlumatdan doğur (ayə sayı, orta söz sayı, cüzlər, nazil olma
                          sırası, səcdə; components/quran/viz/surahViz.js). Yüklənənə qədər köhnə rozet */}
                      <span className="sc-glyph" data-vt-glyph="">
                        <Suspense fallback={<SurahArt n={s.number} />}><SurahGlyph n={s.number} /></Suspense>
                        <span className={`surah-num${isMadani ? ' is-madani' : ''}`}>{s.number}</span>
                      </span>
                      {wasRead && (
                        <span className="surah-read" title={xl.read}>
                          <Icon name="check" size={12} /><span className="ui-sr-only">{xl.read}</span>
                        </span>
                      )}
                      {here && bmProgress > 0 && <span className="surah-here-bar" style={{ '--p': bmProgress.toFixed(3) }} aria-hidden="true" />}
                      <span className="surah-body">
                        <span className={`surah-name-en${isAr ? ' is-ar' : ''}`}>{displayName}</span>
                        <span className="surah-meta">{displayMeta}</span>
                        {/* Ayələrin söz sayı dalğası (Tanzil məlumatı) */}
                        <Suspense fallback={<span className="sc-spark" aria-hidden="true" />}><SurahSpark n={s.number} /></Suspense>
                      </span>
                      {!isAr && <span className="surah-name-ar" lang="ar">{s.name}</span>}
                    </a>
                  )
                })}
              </div>
              {!listLoading && !listError && filtered.length === 0 && (
                <QEmpty icon="search">{sl.noResults}</QEmpty>
              )}
            </>
          )}
          {searchMode === 'verse' && (
            <>
              {verseSearch.length < 3 && (
                <QEmpty icon="search">{sl.minChars}</QEmpty>
              )}
              {verseSearching && (
                <>
                  <div className="spinner-wrap q-spinner"><div className="spinner"/><span className="spinner-text">{sl.searching}</span></div>
                  <ListSkeleton label={sl.searching} />
                </>
              )}
              {!verseSearching && verseSearch.length >= 3 && verseError && (
                <QEmpty icon="alert" bad action={
                  <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => setVerseAttempt(a => a + 1)}>
                    <Icon name="refresh" className="ui-btn__icon" />{rl.retry}
                  </button>
                }>{sl.searchError}</QEmpty>
              )}
              {!verseSearching && verseSearch.length >= 3 && !verseError && verseResults.length === 0 && (
                <QEmpty icon="search">{sl.noResults}</QEmpty>
              )}
              {!verseSearching && verseResults.length > 0 && (
                <div className="verse-results">
                  <p className="verse-results-count ui-num">{verseResults.length} {sl.result}</p>
                  {verseResults.map((v, i) => {
                    // Axtarış yalnız seçilmiş nəşrin mətnini qaytarır (tərcümə və ya
                    // ərəbcədə təfsir) — onu bir dəfə, adi yazı kimi göstəririk.
                    const isQuranText = v.edition?.type === 'quran'
                    return (
                      <button type="button" key={v.number} className="verse-result-card" style={{'--i': Math.min(i, 7)}}
                        onClick={() => openSurah(v.surah.number, v.numberInSurah)}>
                        <span className="vr-header">
                          <span className="vr-surah">
                            {surahTitle(v.surah, lang)}
                            {v.edition?.type === 'tafsir' && <span className="vr-kind">{tafsirLabel}</span>}
                          </span>
                          <span className="vr-ayah" dir="ltr">{v.surah.number}:{v.numberInSurah}</span>
                        </span>
                        <span className={isQuranText ? 'vr-arabic' : 'vr-trans'} lang={isQuranText ? 'ar' : undefined}>{v.text}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* v3.2: xətm planı + Quran radiosu (ruqyə siyahısı ilə) */}
      <section className="ui-section ui-section--tight qp-tools">
        <div className="ui-container qp-tools__grid">
          <div className="qp-tools__col">
        {/* Günün ayəsi (API-dən; alınmasa görünmür) */}
        {votd && (
          <article className="qp-votd" aria-labelledby="qp-votd-h">
            <div className="qp-votd__head">
              <span className="ui-eyebrow" id="qp-votd-h">{xl.votd}</span>
            </div>
            <p className="qp-votd__ar" lang="ar" dir="rtl">{votd.ar}</p>
            {votd.tr && <p className="qp-votd__tr" lang={tlang} dir={dirOf(tlang)}>{votd.tr}</p>}
            <div className="qp-votd__foot">
              <span className="qp-votd__src">{placeLabel(surahTitle(surahByNum(votd.s), lang) || staticSurahName(votd.s, lang), votd.a, lang)}</span>
              <a className="ui-btn ui-btn--sm ui-btn--secondary" href={`${pathFor('quran', tlang, votd.s)}?a=${votd.a}`}
                onClick={e => { if (!isPlainClick(e)) return; e.preventDefault(); openSurah(votd.s, votd.a) }}>
                {xl.votdOpen}<DirArrow />
              </a>
            </div>
          </article>
        )}
          {/* vB: ömürlük Quran mozaikası — oxuduğunuz hər ayə qızılı yanır (utils/quranLife) */}
          <DeferRender height="760px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 760 }} />}>
              <QuranLifeMosaic lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} onOpen={(s, a) => openSurah(s, a)}
                hrefOf={(s, a) => `${pathFor('quran', tlang, s)}?a=${a}`} certHref="#khatm-certs"
                carpetHref={`${pathFor('myprogress', lang)}#carpet`} onCarpet={() => routerNavigate(`${pathFor('myprogress', lang)}#carpet`)} />
            </Suspense>
          </DeferRender>
          {/* vB: xətm şəhadətnamələri — plan bitəndə və ya mozaikada bütün ayələr oxunanda */}
          <DeferRender height="260px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 260 }} />}>
              <KhatmCertificates lang={lang} />
            </Suspense>
          </DeferRender>
          </div>
          <div className="qp-tools__col">
          <KhatmPlanner lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} />
          <QuranRadio lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)}
            placeLabel={(name, a) => placeLabel(name, a, lang)} />
          <OfflinePack lang={lang} surahUrl={offlineSurahUrl} />
          <OfflineAudio lang={lang} surahUrl={offlineSurahUrl} />
          </div>
        </div>
        {/* Vizual kartlar bağlı bölmədədir (2026-12-31): səhifə ~22 000 px idi. Açılana qədər heç nə yüklənmir */}
        <div className="ui-container">
          <details className="qp-more" onToggle={e => setMoreOpen(e.currentTarget.open)} data-testid="qp-more">
            <summary><Icon name="compass" size={20} /><span>{pickUi(VIEW_LABELS, lang, 'en').more}</span><Icon name="chevronDown" size={18} className="qp-more__ch" /></summary>
            {moreOpen && (
            <div className="qp-tools__grid">
          <div className="qp-tools__col">
          {/* v7.3: Quranın yazı tarixi qat-qat — rasm → nöqtələr → hərəkələr (mətn saytdakı ilə eyni, yalnız qatlar gizlədilir) */}
          <DeferRender height="620px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 620 }} />}>
              <ScriptLayers />
            </Suspense>
          </DeferRender>
          {/* v7.6: Quranda su dövranı — hər mərhələdə ayə, mətn və tərcümə saytdakı ilə eyni */}
          <DeferRender height="680px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 680 }} />}>
              <QuranWater />
            </Suspense>
          </DeferRender>
          <DeferRender height="560px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 520 }} />}>
              <QuranGalaxy lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} onOpen={n => openSurah(n)} />
            </Suspense>
          </DeferRender>
          <DeferRender height="700px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 660 }} />}>
              <MuqattaatMap lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} onOpen={s => openSurah(s)} />
            </Suspense>
          </DeferRender>
          <DeferRender height="640px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 600 }} />}>
              <ReciterCompare lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} />
            </Suspense>
          </DeferRender>
          </div>
          <div className="qp-tools__col">
          {/* v7.5: Quranda rənglər — ayədə adı keçən rənglər, mətn və tərcümə saytdakı ilə eyni */}
          <DeferRender height="680px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 680 }} />}>
              <QuranColors />
            </Suspense>
          </DeferRender>
          {/* v7.2: "Mənim Quran şəhərim" — oxuduğunuz surələrin pəncərələri yanır (yalnız oxunuş varsa) */}
          {stats.sessions > 0 && (
            <DeferRender height="520px" idle={false} rootMargin="300px 0px">
              <Suspense fallback={<div className="ui-card" style={{ minHeight: 520 }} />}>
                <QuranCity onOpen={n => openSurah(n)} />
              </Suspense>
            </DeferRender>
          )}
          <DeferRender height="620px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 580 }} />}>
              <QuranMosaic lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} onOpen={(s, a) => openSurah(s, a)} />
            </Suspense>
          </DeferRender>
          <DeferRender height="680px" idle={false} rootMargin="300px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 640 }} />}>
              <SurahCity3D lang={lang} surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)} onOpen={n => openSurah(n)} />
            </Suspense>
          </DeferRender>
          </div>
            </div>
            )}
          </details>
        </div>
      </section>

      {/* v5.9: "Quran rəqəmlərlə" — viz v2 bento (ümumi rəqəmlər + yerli oxu statistikası) */}
      <DeferRender height="1400px" idle={false} rootMargin="300px 0px">
        <Suspense fallback={<div style={{ minHeight: 1400 }} />}>
          <QuranNumbers lang={lang} stats={stats}
            surahName={n => surahTitle(surahByNum(n), lang) || staticSurahName(n, lang)}
            hrefOf={n => pathFor('quran', lang, n)} onOpen={n => openSurah(n)} />
        </Suspense>
      </DeferRender>

      <QuranGuide lang={lang} />
    </>
  )
}

// ═══════════════════════════════════════════════════════
// Bələdçi (siyahının altında): Quran nədir · tarix · ədəb · fəzilət ·
// oxuyucunu necə işlətmək · əlaqəli bölmələr. Mətnlər: data/guides/QuranPage.js
// ═══════════════════════════════════════════════════════
function SectionHead({ eyebrow, title, lead, id }) {
  return (
    <div className="ui-section-head" data-reveal="">
      {eyebrow && <span className="ui-eyebrow">{eyebrow}</span>}
      <h2 className="ui-title" id={id}>{title}</h2>
      {lead && <p className="ui-lead">{lead}</p>}
    </div>
  )
}

// Ayə və ya hədis sitatı (.ui-quote): ərəbcə + məna + mənbə
function QQuote({ q, lang, kind = 'quran' }) {
  const ui = QURAN_GUIDE.ui
  // Ərəbcədə məna ayrıca yazılmır — ərəb mətninin özü kifayətdir
  const text = lang === 'ar' ? '' : pk(q.text, lang)
  const href = q.ref ? `${pathFor('quran', lang, Number(String(q.ref).split(':')[0]))}?a=${String(q.ref).split(':')[1].split('-')[0]}` : null
  return (
    <figure className={`ui-quote qp-quote qp-quote--${kind}`}>
      <blockquote>
        <p className="ui-quote__ar ui-arabic" lang="ar" dir="rtl">{q.ar}</p>
        {text && <p className="ui-quote__text">{text}</p>}
      </blockquote>
      <figcaption className="ui-quote__src">
        {kind === 'quran'
          ? <>{pk(ui.quran, lang)}, <a href={href} dir="ltr" className="qp-quote__ref">{q.ref}</a></>
          : <><cite>{pk(q.src, lang)}</cite>{q.grade && <> · {pk(ui.grade, lang)}: {pk(q.grade, lang)}</>}</>}
      </figcaption>
    </figure>
  )
}

function QuranGuide({ lang }) {
  const navigate = useNavigate()
  const g = QURAN_GUIDE
  const go = href => e => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(href)
  }
  return (
    <div id="qp-about" className="qp-guide" tabIndex={-1}>
      {/* Quran nədir + Məkki/Mədəni tərkibi */}
      <section className="ui-section ui-section--alt qp-sec" aria-labelledby="qp-about-h">
        <div className="ui-container qp-about">
          <div className="qp-about__text">
            <SectionHead eyebrow={pk(g.about.eyebrow, lang)} title={pk(g.about.title, lang)} id="qp-about-h" />
            <p className="qp-p">{pk(g.about.text, lang)}</p>
            {g.about.quotes.map(q => <QQuote key={q.ref} q={q} lang={lang} />)}
          </div>
          <div className="qp-about__aside">
            <ChartFigure title={pk(g.facts.donutTitle, lang)} sub={pk(g.facts.donutSub, lang)} note={pk(g.facts.donutNote, lang)}>
              <Donut size={148} thickness={18}
                segments={[
                  { label: revelationLabel('Meccan', lang), value: 86, tone: 1 },
                  { label: revelationLabel('Medinan', lang), value: 28, tone: 2 },
                ]}
                center={{ value: '114', label: pk(g.facts.items[0].label, lang) }} />
            </ChartFigure>
            <StatTile variant="sunken" tone="accent" value={g.facts.items[4].value}
              label={pk(g.facts.items[4].label, lang)} hint={pk(g.facts.items[4].hint, lang)} />
          </div>
        </div>
      </section>

      {/* Tarix — zaman xətti */}
      <section className="ui-section qp-sec ui-cv" style={{ '--cv-h': '760px' }} aria-labelledby="qp-history-h">
        <div className="ui-container qp-narrow qp-history">
          <SectionHead eyebrow={pk(g.history.eyebrow, lang)} title={pk(g.history.title, lang)} lead={pk(g.history.lead, lang)} id="qp-history-h" />
          <Timeline wide items={g.history.items.map((it, i) => ({
            key: i, when: it.when, title: pk(it.title, lang), text: pk(it.text, lang), highlight: it.highlight,
          }))} />
          {/* Ətraflı: /quran-history — 6 mərhələli scrollytelling */}
          <p className="qp-history__more">
            <a href={pathFor('quranhistory', lang)} onClick={go(pathFor('quranhistory', lang))} data-testid="qp-history-more">
              <Icon name="quranhistory" size={16} /> {pk(g.history.more, lang)}
            </a>
          </p>
        </div>
      </section>

      {/* Ədəb — 6 kart: nə etmək + dəlil */}
      <section className="ui-section ui-section--alt qp-sec ui-cv" style={{ '--cv-h': '1400px' }} aria-labelledby="qp-adab-h">
        <div className="ui-container">
          <SectionHead eyebrow={pk(g.adab.eyebrow, lang)} title={pk(g.adab.title, lang)} lead={pk(g.adab.lead, lang)} id="qp-adab-h" />
          <ol className="qp-adab">
            {g.adab.items.map((it, i) => (
              <li key={i} className="ui-card qp-adab__item">
                <div className="qp-adab__head">
                  <span className="ui-icon-tile" aria-hidden="true"><Icon name={it.icon} /></span>
                  <h3 className="ui-card__title"><span className="qp-adab__n ui-num" aria-hidden="true">{i + 1}</span>{pk(it.title, lang)}</h3>
                </div>
                <p className="qp-adab__how">{pk(it.how, lang)}</p>
                <QQuote q={it} lang={lang} kind={it.hadith ? 'hadith' : 'quran'} />
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Fəzilət */}
      <section className="ui-section qp-sec ui-cv" style={{ '--cv-h': '700px' }} aria-labelledby="qp-virtue-h">
        <div className="ui-container">
          <SectionHead eyebrow={pk(g.virtues.eyebrow, lang)} title={pk(g.virtues.title, lang)} id="qp-virtue-h" />
          <div className="qp-virtues">
            {g.virtues.items.map((q, i) => <QQuote key={i} q={q} lang={lang} kind="hadith" />)}
          </div>
        </div>
      </section>

      {/* Necə işlədilir — addımlar */}
      <section className="ui-section ui-section--alt qp-sec ui-cv" style={{ '--cv-h': '520px' }} aria-labelledby="qp-howto-h">
        <div className="ui-container">
          <SectionHead eyebrow={pk(g.howto.eyebrow, lang)} title={pk(g.howto.title, lang)} id="qp-howto-h" />
          <ol className="ui-steps ui-steps--row">
            {g.howto.steps.map((s, i) => (
              <li key={i} className="ui-step">
                <span className="ui-step__n" aria-hidden="true">{i + 1}</span>
                <div className="ui-step__body">
                  <h3 className="ui-step__title">{pk(s.title, lang)}</h3>
                  <p className="ui-step__text">{pk(s.text, lang)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Əlaqəli bölmələr — məzmunu təkrarlamır, keçid verir */}
      <section className="ui-section qp-sec ui-cv" style={{ '--cv-h': '360px' }} aria-labelledby="qp-related-h">
        <div className="ui-container">
          <SectionHead eyebrow={pk(g.related.eyebrow, lang)} title={pk(g.related.title, lang)} id="qp-related-h" />
          <ul className="ui-tiles" style={{ '--ui-tiles-min': '168px' }}>
            {g.related.items.map(it => {
              const href = pathFor(it.key, lang)
              return (
                <li key={it.key}>
                  <a className="ui-tile" href={href} onClick={go(href)}>
                    <span className="ui-icon-tile" aria-hidden="true"><Icon name={it.icon} /></span>
                    <span className="ui-tile__title">{pk(it.title, lang)}</span>
                    <span className="ui-tile__text">{pk(it.text, lang)}</span>
                  </a>
                </li>
              )
            })}
          </ul>
          <p className="qp-braille">
            <a href="https://qurancomplex.gov.sa/quran-hafs-braille/" target="_blank" rel="noopener noreferrer">{pickUi(BRAILLE.link, lang, 'en')}</a>
            {' — '}{pickUi(BRAILLE.note, lang, 'en')}
          </p>
        </div>
      </section>
    </div>
  )
}
