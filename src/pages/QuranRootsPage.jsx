import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import HeroOrnament from '../components/HeroOrnament'
import { useLang } from '../contexts/LangContext'
import Icon from '../components/Icon'
import { QURAN_TOPICS, topicRoot } from '../data/quranTopics'
import TopicSky from '../components/TopicSky'
import { isPlainClick } from '../components/PageLink'
import { pathFor } from '../seo/routes'
import { getSurahLocal } from '../data/surahNamesAz'
import { surahInfo } from '../utils/mushaf'
import {
  loadRootsIndex, findRoot, rootDetails, groupByAyah, spacedRoot, looseKey, normalizeRootInput,
  fetchAyahWords, ROOT_CAT_LABELS, verbFormLabel, relatedRoots,
} from '../utils/quranRoots'
import RootGraph from '../components/RootGraph'
import { ChartFigure, BarChart } from '../components/viz'
import '../styles/QuranRootsPage.css'
import { pickUi } from '../utils/uiText'
// Kök → saytın lüğətindəki termin(lər) (data/glossaryRoots.js, ~3.5 KB) — yalnız keçid, yeni mətn yoxdur
import { GLOSSARY_ROOTS } from '../data/glossaryRoots'
import { navLabel } from '../data/navigation'

// v3: hero izahı, "kök nədir" sxemi (real məlumatla) və nəticə qrafikləri
const RQ_TXT = {
  how: {
    az: 'Kökü ərəb hərfləri ilə yazın (məs. ر ح م) və ya aşağıdakı nümunələrdən birini seçin. Nəticədə: neçə dəfə işləndiyi, hansı formalarda gəldiyi və bütün ayələr.',
    en: 'Type the root in Arabic letters (e.g. ر ح م) or pick an example below. You get: how often it occurs, in which forms, and every verse.',
    ru: 'Введите корень арабскими буквами (напр. ر ح م) или выберите пример ниже. Вы увидите: сколько раз он встречается, в каких формах и все аяты.',
    ar: 'اكتب الجذر بالحروف العربية (مثل: ر ح م) أو اختر مثالًا من الأسفل، فترى عدد وروده وصيغه وجميع آياته.',
    tr: 'Kökü Arap harfleriyle yazın (örn. ر ح م) ya da aşağıdaki örneklerden birini seçin. Sonuçta: kaç kez geçtiği, hangi biçimlerde geldiği ve bütün ayetler.',
  },
  roots: { az: 'kök', en: 'roots', ru: 'корней', ar: 'جذرًا', tr: 'kök' },
  words: { az: 'kökü olan söz', en: 'words with a root', ru: 'слов с корнем', ar: 'كلمة لها جذر', tr: 'köklü kelime' },
  whatTitle: { az: 'Kök nədir?', en: 'What is a root?', ru: 'Что такое корень?', ar: 'ما الجذر؟', tr: 'Kök nedir?' },
  whatText: {
    az: 'Ərəb sözlərinin çoxu üç samit hərfdən ibarət kökə qurulur. Kök əsas mənanı daşıyır, ölçülər isə ondan yeni sözlər düzəldir. Məsələn, ر ح م (mərhəmət) kökündən Quranda bu formalar gəlir:',
    en: 'Most Arabic words are built on a root of three consonants. The root carries the core meaning and patterns derive new words from it. For example, the root ر ح م (mercy) appears in the Quran in these forms:',
    ru: 'Большинство арабских слов строится на корне из трёх согласных. Корень несёт основной смысл, а модели образуют от него новые слова. Например, корень ر ح م (милость) встречается в Коране в таких формах:',
    ar: 'تُبنى أكثر الكلمات العربية على جذر من ثلاثة حروف يحمل المعنى الأصلي، وتُشتق منه كلمات بأوزان مختلفة. فمن جذر ر ح م (الرحمة) جاءت في القرآن هذه الصيغ:',
    tr: 'Arapça kelimelerin çoğu üç sessiz harften oluşan bir köke dayanır. Kök temel anlamı taşır, kalıplar ondan yeni kelimeler türetir. Örneğin ر ح م (merhamet) kökünden Kur’an’da şu biçimler gelir:',
  },
  formsChart: { az: 'Formaların tezliyi', en: 'How often each form occurs', ru: 'Частота форм', ar: 'تكرار الصيغ', tr: 'Biçimlerin sıklığı' },
  formsSub: { az: n => `ən çox işlənən ${n} forma`, en: n => `top ${n} forms`, ru: n => `самые частые формы: ${n}`, ar: n => `أكثر ${n} صيغ ورودًا`, tr: n => `en sık ${n} biçim` },
  surahChart: { az: 'Ən çox hansı surələrdə', en: 'Surahs where it occurs most', ru: 'В каких сурах чаще всего', ar: 'أكثر السور ورودًا', tr: 'En çok hangi surelerde' },
  surahSub: { az: 'işlənmə sayı', en: 'number of occurrences', ru: 'число употреблений', ar: 'عدد مرات الورود', tr: 'geçiş sayısı' },
  times: { az: 'dəfə', en: '×', ru: 'раз', ar: 'مرة', tr: 'kez' },
}
const pk = (o, lang) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] !== undefined ? o[lang] : o.az))
const pkf = (o, lang, n) => { const f = pk(o, lang); return typeof f === 'function' ? f(n) : f }

/* ══════════════════════════════════════════════════════════════════
   KÖK AXTARIŞI — /quran-roots?root=<kök>
   Quran sözlərini ərəb kökünə görə axtarış (məs. ر ح م): kökün neçə dəfə
   işləndiyi, ondan törəyən lüğət formaları (sayları ilə) və bütün ayələr —
   söz vurğulanmış halda.
   Məlumat: public/data/quran-roots.json (scripts/build-quran-roots.mjs) —
   Quranic Arabic Corpus morfologiyası (Leeds Universiteti), GNU GPL v3.
   Ayə mətni faylda yoxdur: hər ayə görünəndə Quran.com API-dən yüklənir.
   ══════════════════════════════════════════════════════════════════ */

const PAGE_SIZE = 10
const TOPIC_LABEL = { az: 'Mövzular', en: 'Topics', ru: 'Темы', ar: 'موضوعات', tr: 'Konular' }
const EXAMPLES = ['رحم', 'علم', 'كتب', 'قول', 'صبر', 'هدي', 'سجد', 'نور', 'شكر', 'أمن', 'تقي', 'ذكر']
// Ekran klaviaturası: kökdə rast gəlinən hərflər (həmzə formaları ilə)
const LETTERS = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي', 'ء', 'أ', 'ؤ', 'ئ']

const LABELS = {
  az: {
    eyebrow: 'Quran', title: 'Kök axtarışı',
    lead: 'Ərəb dilində sözlərin çoxu üç hərfli kökdən törəyir. Kökü yazın — Quranda ondan neçə söz işləndiyini, hansı formalarda gəldiyini və bütün ayələri görün.',
    field: 'Ərəb kökü', placeholder: 'məs. ر ح م və ya «səbr»', search: 'Axtar', clear: 'Təmizlə',
    // lang-ok[Buckwalter,rHm]: transliterasiya sisteminin adı və nümunə yazılış
    hintInput: 'Hərfləri ayrı və ya bitişik yaza bilərsiniz; hərəkələr nəzərə alınmır. Latın hərfləri ilə Buckwalter yazılışı da olar (məs. rHm).',
    keyboard: 'Ərəb hərfləri', backspace: 'Son hərfi sil', examples: 'Nümunələr',
    loadingIndex: 'Köklər siyahısı yüklənir…', indexError: 'Köklər siyahısı yüklənmədi. İnternet bağlantısını yoxlayın.', retry: 'Yenidən cəhd et',
    notFound: 'Bu kök Quranda tapılmadı.', similar: 'Bənzər köklər', choose: 'Hansı kökü nəzərdə tutursunuz?',
    occurrences: 'dəfə işlənib', inAyahs: n => `${n} ayədə`, forms: 'Törəmə formalar', allForms: 'Bütün formalar', formsCount: n => `${n} forma`,
    ayahs: 'Ayələr', showing: (a, b, n) => `${a}–${b} / ${n} ayə`, more: 'Daha çox göstər',
    ayahError: 'Ayə yüklənmədi.', openAyah: 'Ayəni oxu', count: n => `${n} dəfə`,
    note: 'Saylar Quranic Arabic Corpus-un morfoloji təhlilinə əsaslanır; başqa lüğət və mənbələrdə bir qədər fərqli ola bilər.',
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    credit: 'Kök məlumatı: Quranic Arabic Corpus (Lids Universiteti) morfologiyası — mustafa0x/quran-morphology düzəlişli nüsxəsi əsasında. Lisenziya: GNU GPL v3. Ayə mətni: Quran.com API.',
    licenseLink: 'Lisenziya mətni', sourceLink: 'Mənbə',
  },
  en: {
    eyebrow: 'Quran', title: 'Root search',
    lead: 'Most Arabic words grow out of a three-letter root. Type a root to see how many times words from it occur in the Quran, in which forms, and in which verses.',
    field: 'Arabic root', placeholder: 'e.g. ر ح م or “patience”', search: 'Search', clear: 'Clear',
    hintInput: 'Letters may be separated or joined; vowel marks are ignored. Buckwalter transliteration in Latin letters also works (e.g. rHm).',
    keyboard: 'Arabic letters', backspace: 'Delete the last letter', examples: 'Examples',
    loadingIndex: 'Loading the list of roots…', indexError: 'The list of roots could not be loaded. Please check your connection.', retry: 'Try again',
    notFound: 'This root was not found in the Quran.', similar: 'Similar roots', choose: 'Which root do you mean?',
    occurrences: 'occurrences', inAyahs: n => (n === 1 ? 'in 1 verse' : `in ${n} verses`), forms: 'Derived forms', allForms: 'All forms', formsCount: n => (n === 1 ? '1 form' : `${n} forms`),
    ayahs: 'Verses', showing: (a, b, n) => `${a}–${b} of ${n} verses`, more: 'Show more',
    ayahError: 'The verse could not be loaded.', openAyah: 'Read the verse', count: n => `${n}×`,
    note: 'Counts follow the morphological analysis of the Quranic Arabic Corpus; other dictionaries and sources may differ slightly.',
    credit: 'Root data: Quranic Arabic Corpus morphology (University of Leeds), via the corrected fork mustafa0x/quran-morphology. Licence: GNU GPL v3. Verse text: Quran.com API.',
    licenseLink: 'Licence text', sourceLink: 'Source',
  },
  ru: {
    eyebrow: 'Коран', title: 'Поиск по корню',
    lead: 'Большинство арабских слов образовано от трёхбуквенного корня. Введите корень — и узнайте, сколько раз слова от него встречаются в Коране, в каких формах и в каких аятах.',
    field: 'Арабский корень', placeholder: 'напр. ر ح م или «терпение»', search: 'Найти', clear: 'Очистить',
    // lang-ok[Buckwalter,rHm]: transliterasiya sisteminin adı və nümunə yazılış
    hintInput: 'Буквы можно писать раздельно или слитно; огласовки не учитываются. Подходит и транслитерация Бакуолтера латиницей (напр. rHm).',
    keyboard: 'Арабские буквы', backspace: 'Удалить последнюю букву', examples: 'Примеры',
    loadingIndex: 'Загрузка списка корней…', indexError: 'Не удалось загрузить список корней. Проверьте подключение к интернету.', retry: 'Повторить',
    notFound: 'Этот корень в Коране не найден.', similar: 'Похожие корни', choose: 'Какой корень вы имеете в виду?',
    occurrences: 'употреблений', inAyahs: n => `в аятах: ${n}`, forms: 'Производные формы', allForms: 'Все формы', formsCount: n => `форм: ${n}`,
    ayahs: 'Аяты', showing: (a, b, n) => `${a}–${b} из ${n} аятов`, more: 'Показать ещё',
    ayahError: 'Не удалось загрузить аят.', openAyah: 'Читать аят', count: n => `${n} раз`,
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    note: 'Подсчёт основан на морфологическом разборе Quranic Arabic Corpus; в других словарях и источниках числа могут немного отличаться.',
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    credit: 'Данные о корнях: морфология Quranic Arabic Corpus (Университет Лидса) в исправленной версии mustafa0x/quran-morphology. Лицензия: GNU GPL v3. Текст аятов: API Quran.com.',
    licenseLink: 'Текст лицензии', sourceLink: 'Источник',
  },
  ar: {
    eyebrow: 'القرآن', title: 'البحث بالجذر',
    lead: 'تعود أكثر الكلمات العربية إلى جذر ثلاثي. اكتب الجذر لترى عدد مرات وروده في القرآن، وصيغه المشتقة، والآيات التي ورد فيها.',
    field: 'الجذر', placeholder: 'مثل: ر ح م', search: 'ابحث', clear: 'مسح',
    // lang-ok[Buckwalter,rHm]: transliterasiya sisteminin adı və nümunə yazılış
    hintInput: 'يمكن كتابة الحروف متصلة أو منفصلة، ولا تُعتبر الحركات. وتُقبل كذلك كتابة بكوالتر بالحروف اللاتينية (مثل rHm).',
    keyboard: 'الحروف العربية', backspace: 'احذف الحرف الأخير', examples: 'أمثلة',
    loadingIndex: 'جارٍ تحميل قائمة الجذور…', indexError: 'تعذّر تحميل قائمة الجذور. تحقّق من الاتصال بالإنترنت.', retry: 'أعد المحاولة',
    notFound: 'لم يُعثر على هذا الجذر في القرآن.', similar: 'جذور مشابهة', choose: 'أيّ جذر تقصد؟',
    occurrences: 'مرة', inAyahs: n => `في ${n} آية`, forms: 'الصيغ المشتقة', allForms: 'كل الصيغ', formsCount: n => `${n} صيغة`,
    ayahs: 'الآيات', showing: (a, b, n) => `${a}–${b} من ${n} آية`, more: 'عرض المزيد',
    ayahError: 'تعذّر تحميل الآية.', openAyah: 'اقرأ الآية', count: n => `${n} مرة`,
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    note: 'الأعداد مبنية على التحليل الصرفي لمدوّنة Quranic Arabic Corpus، وقد تختلف قليلًا في المعاجم والمصادر الأخرى.',
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    credit: 'بيانات الجذور: التحليل الصرفي لـ Quranic Arabic Corpus (جامعة ليدز) بنسخة mustafa0x/quran-morphology المصحّحة. الرخصة: GNU GPL v3. نص الآيات: Quran.com.',
    licenseLink: 'نص الرخصة', sourceLink: 'المصدر',
  },
  tr: {
    eyebrow: 'Kur’an', title: 'Kök araması',
    lead: 'Arapça kelimelerin çoğu üç harfli bir kökten türer. Kökü yazın; Kur’an’da ondan kaç kelime geçtiğini, hangi biçimlerde geldiğini ve bütün ayetleri görün.',
    field: 'Arapça kök', placeholder: 'örn. ر ح م', search: 'Ara', clear: 'Temizle',
    hintInput: 'Harfleri ayrı ya da bitişik yazabilirsiniz; harekeler dikkate alınmaz. Latin harfli Buckwalter yazımı da olur (örn. rHm).',
    keyboard: 'Arap harfleri', backspace: 'Son harfi sil', examples: 'Örnekler',
    loadingIndex: 'Kök listesi yükleniyor…', indexError: 'Kök listesi yüklenemedi. İnternet bağlantınızı kontrol edin.', retry: 'Tekrar dene',
    notFound: 'Bu kök Kur’an’da bulunamadı.', similar: 'Benzer kökler', choose: 'Hangi kökü kastediyorsunuz?',
    occurrences: 'kez geçiyor', inAyahs: n => `${n} ayette`, forms: 'Türemiş biçimler', allForms: 'Bütün biçimler', formsCount: n => `${n} biçim`,
    ayahs: 'Ayetler', showing: (a, b, n) => `${a}–${b} / ${n} ayet`, more: 'Daha fazla göster',
    ayahError: 'Ayet yüklenemedi.', openAyah: 'Ayeti oku', count: n => `${n} kez`,
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    note: 'Sayılar Quranic Arabic Corpus’un morfolojik tahliline dayanır; başka sözlük ve kaynaklarda biraz farklı olabilir.',
    // lang-ok[Quranic,Arabic,Corpus,Quran,Quranic Arabic Corpus,Quran.com]: məlumat bazasının və saytın rəsmi latın adı
    credit: 'Kök verisi: Quranic Arabic Corpus (Leeds Üniversitesi) morfolojisi — mustafa0x/quran-morphology düzeltilmiş sürümü üzerinden. Lisans: GNU GPL v3. Ayet metni: Quran.com API.',
    licenseLink: 'Lisans metni', sourceLink: 'Kaynak',
  },
}

const readRootParam = search => new URLSearchParams(search || '').get('root') || ''
// Lüğət terminləri kökə görə (id-lər: "taqwa", "qiyamah"); ad — transliterasiya (SurahRootCloud kimi)
const GLOSSARY_BY_ROOT = (() => {
  const m = new Map()
  for (const [id, [root]] of Object.entries(GLOSSARY_ROOTS)) { if (!m.has(root)) m.set(root, []); m.get(root).push(id) }
  return m
})()
const termTitle = (id) => id.split('-').map((w, i) => (i === 0 || w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(' ')

function surahLabel(s, lang) {
  const info = surahInfo(s)
  if (!info) return String(s)
  if (lang === 'ar') return info.ar
  return getSurahLocal(s, lang)?.name || info.latin
}

/** Bir ayə: mətn API-dən, kökdən olan sözlər vurğulanır */
function AyahCard({ item, L, lang, onOpen }) {
  const [state, setState] = useState({ status: 'loading', words: null })
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', words: null })
    fetchAyahWords(item.key)
      .then(words => { if (alive) setState({ status: 'ok', words }) })
      .catch(() => { if (alive) setState({ status: 'error', words: null }) })
    return () => { alive = false }
  }, [item.key, reload])
  const href = `${pathFor('quran', lang, item.s)}?a=${item.a}`
  return (
    <li className="ui-card qr-ayah">
      <div className="qr-ayah__head">
        <a className="qr-ayah__ref" href={href} onClick={onOpen(href)}>
          <span className="qr-ayah__surah">{surahLabel(item.s, lang)}</span>
          <span className="ui-num qr-ayah__key" dir="ltr">{item.key}</span>
        </a>
        <span className="qr-ayah__lemmas ui-arabic" lang="ar" dir="rtl">{item.lemmas.join(' · ')}</span>
      </div>
      {state.status === 'loading' && (
        <div className="qr-ayah__skel" aria-hidden="true">
          <span className="ui-skeleton ui-skeleton--text" />
          <span className="ui-skeleton ui-skeleton--text" style={{ '--w': '70%' }} />
        </div>
      )}
      {state.status === 'error' && (
        <p className="qr-ayah__err" role="alert">
          {L.ayahError}{' '}
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setReload(n => n + 1)}>
            <Icon name="refresh" className="ui-btn__icon" /> {L.retry}
          </button>
        </p>
      )}
      {state.status === 'ok' && (
        <p className="qr-ayah__text ui-arabic" lang="ar" dir="rtl">
          {state.words.map((w, i) => (
            <span key={`${w.p}-${i}`}>
              {w.type === 'end'
                ? <span className="qr-ayah__end">{w.text}</span>
                : item.words.includes(w.p) ? <mark className="qr-hit">{w.text}</mark> : w.text}
              {i < state.words.length - 1 ? ' ' : ''}
            </span>
          ))}
        </p>
      )}
      <a className="ui-link qr-ayah__open" href={href} onClick={onOpen(href)}>
        {L.openAyah} <Icon name="arrow" size={16} className="ui-link__arrow ui-flip-rtl" />
      </a>
    </li>
  )
}

export default function QuranRootsPage() {
  const { lang } = useLang()
  const L = pickUi(LABELS, lang)
  const location = useLocation()
  const routerNavigate = useNavigate()
  const inputRef = useRef(null)
  const resultsRef = useRef(null)

  const [index, setIndex] = useState(null)
  const [indexError, setIndexError] = useState(false)
  const [indexReload, setIndexReload] = useState(0)
  const [query, setQuery] = useState(() => readRootParam(location.search))
  const [input, setInput] = useState(() => readRootParam(location.search))
  const [form, setForm] = useState(null)      // seçilmiş lemma (null — hamısı)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [kbOpen, setKbOpen] = useState(false)

  useEffect(() => {
    let alive = true
    setIndexError(false)
    loadRootsIndex()
      .then(d => { if (alive) setIndex(d) })
      .catch(() => { if (alive) setIndexError(true) })
    return () => { alive = false }
  }, [indexReload])

  // URL → sorğu (Geri/İrəli)
  useEffect(() => {
    const r = readRootParam(location.search)
    if (r !== query) { setQuery(r); setInput(r) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search])

  const runSearch = (value) => {
    // Mövzu adı ("səbr", "patience", "valideyn") — kökə çevrilir
    const q = topicRoot(value) || String(value || '').trim()
    setQuery(q)
    setInput(q)
    setForm(null)
    setShown(PAGE_SIZE)
    const search = q ? `?root=${encodeURIComponent(q)}` : ''
    if (window.location.search !== search) {
      routerNavigate({ pathname: window.location.pathname, search }, { replace: false, state: window.history.state?.usr ?? null })
    }
  }

  const found = useMemo(() => (index && query ? findRoot(index.roots, query) : { root: null, candidates: [] }), [index, query])
  const details = useMemo(() => (found.root ? rootDetails(index.roots[found.root]) : null), [found.root, index])
  const ayahs = useMemo(() => {
    if (!details) return []
    const locs = form ? details.locations.filter(l => l[3] === form) : details.locations
    return groupByAyah(locs)
  }, [details, form])
  const related = useMemo(() => (found.root ? relatedRoots(index.roots, found.root) : []), [found.root, index])
  const allAyahCount = useMemo(() => (details ? groupByAyah(details.locations).length : 0), [details])

  // Tapılmayanda bənzər köklər: ilk iki hərfi eyni olanlar (həmzəsiz müqayisə)
  const similar = useMemo(() => {
    if (!index || !query || found.root || found.candidates.length) return []
    const q = looseKey(normalizeRootInput(query))
    if (q.length < 2) return []
    const head = q.slice(0, 2)
    return Object.keys(index.roots).filter(r => looseKey(r).startsWith(head)).slice(0, 12)
  }, [index, query, found])

  const onOpen = href => e => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    routerNavigate(href)
  }

  const typeLetter = ch => {
    setInput(v => v + ch)
    inputRef.current?.focus()
  }

  const cats = pickUi(ROOT_CAT_LABELS, lang, 'en')
  const visible = ayahs.slice(0, shown)

  // Bütün indeksdə kökü olan sözlərin sayı (hero) — bir dəfə hesablanır
  const totalWords = useMemo(() => {
    if (!index) return 0
    let n = 0
    for (const entries of Object.values(index.roots)) n += rootDetails(entries).total
    return n
  }, [index])
  // "Kök nədir" sxemi: ر ح م kökünün ən çox işlənən 4 forması (real məlumat)
  const demo = useMemo(() => (index?.roots['رحم'] ? rootDetails(index.roots['رحم']).forms.slice().sort((a, b) => b.count - a.count).slice(0, 4) : []), [index])
  const fmtTimes = v => (lang === 'en' ? `${v}×` : `${v} ${pk(RQ_TXT.times, lang)}`)
  // Nəticə qrafikləri: formaların tezliyi (top 8) və surələr üzrə (top 8)
  const formBars = useMemo(() => (details ? details.forms.slice().sort((a, b) => b.count - a.count).slice(0, 8)
    .map(f => ({ key: f.lemma, label: <><span className="ui-arabic qr-bar__lemma" lang="ar">{f.lemma}</span> <span className="qr-bar__cat">{cats[f.cat] || ''}</span></>, value: f.count })) : []), [details, cats])
  const surahBars = useMemo(() => {
    if (!details) return []
    const by = new Map()
    for (const [s] of details.locations) by.set(s, (by.get(s) || 0) + 1)
    return [...by.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 8)
      .map(([s, n]) => ({ key: s, label: `${s}. ${surahLabel(s, lang)}`, value: n }))
  }, [details, lang])

  return (
    <div className="qr-page">
      <header className="ui-page-hero qr-hero">
        <HeroOrnament />
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
        <div className="ui-container">
          <span className="ui-eyebrow">{L.eyebrow}</span>
          <h1 className="ui-display">{L.title}</h1>
          <p className="ui-lead">{L.lead}</p>
          <p className="ui-page-hero__how"><Icon name="info" size={16} />{pk(RQ_TXT.how, lang)}</p>
          {index && (
            <ul className="ui-page-hero__stats">
              <li><b>{Object.keys(index.roots).length}</b><span>{pk(RQ_TXT.roots, lang)}</span></li>
              <li><b>{totalWords}</b><span>{pk(RQ_TXT.words, lang)}</span></li>
            </ul>
          )}
        </div>
      </header>

      <div className="ui-section ui-section--tight">
        <div className="ui-container qr-layout">
          <form className="ui-card qr-search" role="search" onSubmit={e => { e.preventDefault(); runSearch(input) }}>
            <label className="ui-field">
              <span className="ui-field__label">{L.field}</span>
              <span className="qr-search__row">
                <input ref={inputRef} className="ui-input qr-search__input" type="search" dir="auto" lang="ar"
                  autoComplete="off" autoCapitalize="off" spellCheck={false}
                  value={input} placeholder={L.placeholder} onChange={e => setInput(e.target.value)} />
                <button type="submit" className="ui-btn ui-btn--primary">
                  <Icon name="search" className="ui-btn__icon" /> {L.search}
                </button>
              </span>
              <span className="ui-field__hint">{L.hintInput}</span>
            </label>

            <div className="qr-kb">
              <button type="button" className="ui-chip" aria-pressed={kbOpen} aria-controls={kbOpen ? 'qr-kb-pad' : undefined} onClick={() => setKbOpen(v => !v)}>
                <Icon name="arabic" size={16} /> {L.keyboard}
              </button>
              {input && (
                <button type="button" className="ui-chip" onClick={() => { setInput(''); runSearch(''); inputRef.current?.focus() }}>
                  <Icon name="close" size={14} /> {L.clear}
                </button>
              )}
            </div>
            {kbOpen && (
              <div id="qr-kb-pad" className="qr-kb__pad" role="group" aria-label={L.keyboard} dir="rtl" lang="ar">
                {LETTERS.map(ch => (
                  <button key={ch} type="button" className="qr-kb__key ui-arabic" onClick={() => typeLetter(ch)}>{ch}</button>
                ))}
                <button type="button" className="qr-kb__key qr-kb__key--wide" onClick={() => setInput(v => [...v].slice(0, -1).join(''))} aria-label={L.backspace} title={L.backspace}>
                  <Icon name="arrow" size={18} />
                </button>
              </div>
            )}

            <div className="qr-topics" data-testid="quran-topics">
              <span className="qr-examples__label">{pk(TOPIC_LABEL, lang)}:</span>
              {QURAN_TOPICS.map(t => (
                <button key={t.root} type="button" className="ui-chip qr-topic" aria-pressed={found.root === t.root} onClick={() => runSearch(t.root)}>
                  <Icon name={t.icon} size={14} /> {pk(t.l, lang)}
                </button>
              ))}
            </div>
            {/* v5.9: mövzular kainatı — eyni mövzular, ulduz bürcü kimi */}
            {index?.roots && <TopicSky roots={index.roots} topics={QURAN_TOPICS} lang={lang} active={found.root} onPick={runSearch} />}
            <div className="qr-examples">
              <span className="qr-examples__label">{L.examples}:</span>
              {EXAMPLES.map(r => (
                <button key={r} type="button" className="ui-chip qr-root-chip ui-arabic" lang="ar" aria-pressed={found.root === r} onClick={() => runSearch(r)}>
                  {spacedRoot(r)}
                </button>
              ))}
            </div>
          </form>

          {index && !query && demo.length > 0 && (
            <section className="ui-card ui-card--sunken qr-what" aria-labelledby="qr-what-title">
              <h2 id="qr-what-title" className="ui-title ui-title--sm">{pk(RQ_TXT.whatTitle, lang)}</h2>
              <p className="qr-what__text">{pk(RQ_TXT.whatText, lang)}</p>
              {/* Sxem: kök → törəmə formalar (sayları ilə); toxunanda axtarış açılır */}
              <div className="qr-tree">
                <button type="button" className="qr-tree__root ui-arabic" lang="ar" dir="rtl" onClick={() => runSearch('رحم')}>{spacedRoot('رحم')}</button>
                <ul className="qr-tree__forms">
                  {demo.map((f, i) => (
                    <li key={f.lemma} className="qr-tree__form" style={{ '--i': i }}>
                      <span className="ui-arabic qr-tree__lemma" lang="ar">{f.lemma}</span>
                      <span className="qr-tree__meta">{cats[f.cat] || ''} · <span className="ui-num">{fmtTimes(f.count)}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <div ref={resultsRef} className="qr-results" aria-live="polite">
            {!index && !indexError && query && <p className="qr-status" role="status">{L.loadingIndex}</p>}
            {indexError && (
              <div className="qr-empty" role="alert">
                <p>{L.indexError}</p>
                <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setIndexReload(n => n + 1)}>
                  <Icon name="refresh" className="ui-btn__icon" /> {L.retry}
                </button>
              </div>
            )}

            {index && query && !found.root && found.candidates.length > 0 && (
              <div className="ui-card qr-empty">
                <p>{L.choose}</p>
                <div className="qr-chips">
                  {found.candidates.map(r => (
                    <button key={r} type="button" className="ui-chip qr-root-chip ui-arabic" lang="ar" onClick={() => runSearch(r)}>{spacedRoot(r)}</button>
                  ))}
                </div>
              </div>
            )}

            {index && query && !found.root && !found.candidates.length && (
              <div className="ui-card qr-empty">
                <span className="ui-icon-tile ui-icon-tile--lg" aria-hidden="true"><Icon name="search" /></span>
                <p>{L.notFound}</p>
                {similar.length > 0 && (
                  <>
                    <p className="qr-muted">{L.similar}:</p>
                    <div className="qr-chips">
                      {similar.map(r => (
                        <button key={r} type="button" className="ui-chip qr-root-chip ui-arabic" lang="ar" onClick={() => runSearch(r)}>{spacedRoot(r)}</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {details && (
              <>
                <section key={found.root} className="ui-card qr-summary" aria-labelledby="qr-root-title">
                  <h2 id="qr-root-title" className="qr-summary__root ui-arabic" lang="ar" dir="rtl">{spacedRoot(found.root)}</h2>
                  <div className="qr-summary__stats">
                    <div className="ui-stat">
                      <span className="ui-stat__num" data-count={details.total}>{details.total}</span>
                      <span className="ui-stat__label">{L.occurrences}</span>
                    </div>
                    <div className="ui-stat">
                      <span className="ui-stat__num" data-count={details.forms.length}>{details.forms.length}</span>
                      <span className="ui-stat__label">{L.forms}</span>
                    </div>
                    <div className="ui-stat">
                      <span className="ui-stat__num" data-count={allAyahCount}>{allAyahCount}</span>
                      <span className="ui-stat__label">{L.ayahs}</span>
                    </div>
                  </div>
                  <p className="qr-muted qr-summary__note"><Icon name="info" size={14} /> {L.note}</p>
                  {(GLOSSARY_BY_ROOT.get(found.root) || []).length > 0 && (
                    <p className="qr-summary__gloss" data-testid="qr-glossary-links">
                      <Icon name="glossary" size={16} /> <span>{navLabel('glossary', lang)}:</span>
                      {GLOSSARY_BY_ROOT.get(found.root).map(id => {
                        const href = pathFor('glossary', lang, id)
                        return <a key={id} className="ui-link" href={href} onClick={onOpen(href)} dir="ltr">{termTitle(id)}</a>
                      })}
                    </p>
                  )}
                </section>

                <RootGraph root={found.root} forms={details.forms} related={related} activeForm={form}
                  onForm={(l) => { setForm(l); setShown(PAGE_SIZE) }} onRoot={runSearch} />

                <div className="qr-charts">
                  <ChartFigure title={pk(RQ_TXT.formsChart, lang)} sub={pkf(RQ_TXT.formsSub, lang, formBars.length)}>
                    <BarChart data={formBars} format={fmtTimes} labelWidth="44%" label={pk(RQ_TXT.formsChart, lang)} />
                  </ChartFigure>
                  <ChartFigure title={pk(RQ_TXT.surahChart, lang)} sub={pk(RQ_TXT.surahSub, lang)}>
                    <BarChart data={surahBars} format={fmtTimes} tone={2} labelWidth="44%" label={pk(RQ_TXT.surahChart, lang)} />
                  </ChartFigure>
                </div>

                <section className="qr-forms" aria-labelledby="qr-forms-title">
                  <h2 id="qr-forms-title" className="ui-title ui-title--sm">{L.forms} <span className="qr-muted">· {L.formsCount(details.forms.length)}</span></h2>
                  <div className="qr-forms__list" role="group" aria-label={L.forms}>
                    <button type="button" className="ui-chip" aria-pressed={form === null} onClick={() => { setForm(null); setShown(PAGE_SIZE) }}>
                      {L.allForms} <span className="ui-num qr-forms__n">{details.total}</span>
                    </button>
                    {details.forms.map(f => (
                      <button key={f.lemma} type="button" className="ui-chip qr-form" aria-pressed={form === f.lemma}
                        onClick={() => { setForm(form === f.lemma ? null : f.lemma); setShown(PAGE_SIZE) }}>
                        <span className="qr-form__lemma ui-arabic" lang="ar">{f.lemma}</span>
                        <span className="qr-form__cat">
                          {cats[f.cat] || ''}{f.cat === 'V' && f.vf ? ` · ${verbFormLabel(f.vf, lang)}` : ''}
                        </span>
                        <span className="ui-num qr-forms__n">{f.count}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="qr-ayahs" aria-labelledby="qr-ayahs-title">
                  <div className="qr-ayahs__head">
                    <h2 id="qr-ayahs-title" className="ui-title ui-title--sm">{L.ayahs}</h2>
                    <span className="qr-muted">{L.showing(1, Math.min(shown, ayahs.length), ayahs.length)}</span>
                  </div>
                  <ol className="qr-ayahs__list">
                    {visible.map(item => (
                      <AyahCard key={item.key} item={item} L={L} lang={lang} onOpen={onOpen} />
                    ))}
                  </ol>
                  {shown < ayahs.length && (
                    <button type="button" className="ui-btn ui-btn--secondary qr-more" onClick={() => setShown(n => n + PAGE_SIZE)}>
                      {L.more} <span className="ui-num qr-muted">({ayahs.length - shown})</span>
                    </button>
                  )}
                </section>
              </>
            )}
          </div>

          <footer className="qr-credit">
            <p>{L.credit}</p>
            <p className="qr-credit__links">
              <a className="ui-link" href="https://corpus.quran.com" target="_blank" rel="noopener noreferrer">corpus.quran.com <Icon name="external" size={14} /></a>
              <a className="ui-link" href="https://github.com/mustafa0x/quran-morphology" target="_blank" rel="noopener noreferrer">{L.sourceLink} <Icon name="external" size={14} /></a>
              <a className="ui-link" href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noopener noreferrer">{L.licenseLink} <Icon name="external" size={14} /></a>
            </p>
          </footer>
        </div>
      </div>
    </div>
  )
}
