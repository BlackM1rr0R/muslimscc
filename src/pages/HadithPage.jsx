import { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue, useReducer, memo, lazy, Suspense } from 'react'
import ReportErrorButton from '../components/ReportErrorButton'
import HadithFullDialog from '../components/HadithFullDialog'
import ShareCardButton from '../components/ShareCardButton'
import HadithMemorize, { MEM_T, memorizeStatus } from '../components/HadithMemorize'
import { FULL_T, narratorParts, hasFull } from '../utils/hadithFull'
import { HADITH_HE_EXPL } from '../data/hadithFull'
import { HeCredit, HeNone, HadithAr, MtLabel } from '../components/HeCredit'
import { hadithTr, mtWithLabel } from '../utils/hadithMt'
import { HE_CREDIT, heUrl } from '../utils/heCredit'
import { shortMatn } from '../utils/hadithMatn'
import HeroOrnament from '../components/HeroOrnament'
import { createPortal } from 'react-dom'
import { useLang } from '../contexts/LangContext'
import { brandName } from '../config/brand'
import { T } from '../data/i18n'
// PERFORMANS: bütöv data/hadiths.js (5 dil) əvəzinə yalnız cari dilin
// build-zamanı hazırlanmış təkrarsız siyahısı (utils/hadithData.js); ilk ekran — yalnız onun "başı"
import { useHadithData, loadHadithKeys, hadithLangOf, peekHadithData, prefetchHadithData, loadHadithHead, readHadithHead, readHadithFocus } from '../utils/hadithData'
import { whenIdle } from '../utils/idle'
import { localizeSource } from '../utils/sourceNames'
import { customHadithKeyHashes, dedupeList } from '../utils/uniqueHadiths'
import useInfiniteList, { useSessionState } from '../hooks/useInfiniteList'
import ListMore from '../components/ListMore'
import BackToTop from '../components/BackToTop'
import { haptic } from '../hooks/useHaptic'
import Icon from '../components/Icon'
import { ChartFigure, SegmentBreakdown, MiniTable, InlineBar } from '../components/viz'
import { HADITH_COUNT } from '../data/siteStats'
import { pathFor, parsePath } from '../seo/routes'
import { isPlainClick } from '../components/PageLink'
import { useNavigate, useLocation } from 'react-router-dom'
import '../styles/HadithPage.css'
// Dizayn v6 (src/motion): hero rəqəmləri sayğacla; dərəcə süzgəcində seçilmiş hap
// yayla sürüşür (layoutId — "animated tabs" ideyası, semantika aria-pressed qrupu qalır)
import { LayoutGroup, m } from 'motion/react'
import LayoutFeatures from '../motion/LayoutFeatures'
import { SPRING } from '../motion/presets'
import NumberTicker from '../motion/NumberTicker'
import { pickLang } from '../utils/pickLang'
import { pickUi } from '../utils/uiText'
import { gradeGroup, gradeOf } from '../utils/hadithGrade'
import DeferRender from '../components/DeferRender'
import { recordHadithRead } from '../utils/hadithLastRead'
import { randomHadithPool, pickRandomId } from '../utils/randomHadith'
import { HADITH_IDS } from '../seo/hadithIds'
import { EmptyArt } from '../components/ornament/EmptyState'
// v6.0: Hədis qalaktikası — hər hədis bir ulduz, mövzular bürc (bölməyə yaxınlaşanda)
const HadithGalaxy = lazy(() => import('../components/HadithGalaxy'))

const CATS_AZ = ['Hamısı','İman','Əxlaq','İbadət','Namaz','Quran','Elm','Oruc','Zəkat','Zikr','Sədəqə','Səbr','Dünya','Axirət','Salavat','Müsafirlik']
const CATS_EN = ['All','Faith','Character','Worship','Prayer','Quran','Knowledge','Fasting','Zakat','Dhikr','Charity','Patience','World','Afterlife','Salawat','Travel']
const CATS_RU = ['Все','Вера','Характер','Поклонение','Намаз','Коран','Знание','Пост','Закят','Зикр','Садака','Терпение','Мир','Последняя жизнь','Салавят','Путешествие']
const CATS_AR = ['الكل','الإيمان','الأخلاق','العبادة','الصلاة','القرآن','العلم','الصيام','الزكاة','الذكر','الصدقة','الصبر','الدنيا','الآخرة','الصلاة على النبي','السفر']
const CATS_TR = ['Tümü','İman','Ahlak','İbadet','Namaz','Kuran','İlim','Oruç','Zekat','Zikir','Sadaka','Sabır','Dünya','Ahiret','Salavat','Seyahat']
const CATS_MAP = { az:CATS_AZ, en:CATS_EN, ru:CATS_RU, ar:CATS_AR, tr:CATS_TR }

// Hero eyebrow-u, boş sevimlilər ipucu və "kopyalandı" bildirişi — 5 dil
const UI_LABELS = {
  az: { eyebrow:'Hədis və bilik', favEmpty:'Bəyəndiyiniz hədisləri ürək düyməsi ilə burada saxlayın.', copied:'Kopyalandı', clear:'Axtarışı təmizlə', all:'Bütün hədislər',
    lead:'Peyğəmbərin ﷺ sözləri — ərəbcə mətn, tərcümə və mənbə ilə.',
    how:'Mövzu seçin və ya söz, mənbə («Buxari 1») yazıb axtarın. Ürək düyməsi hədisi «Sevimlilər»ə əlavə edir.',
    statHadith:'hədis', statTopics:'mövzu', statBooks:'əsas toplu',
    aboutSum:'Bu hədislər haradandır? Mənbələr və dərəcələr',
    gradesTitle:'Hədisin dərəcəsi', gradesLead:'Hədis isnadına və mətninə görə qiymətləndirilir. Ətraflı — «Hədis elminin əsasları» dərsində.',
    accepted:'Qəbul olunur', rejected:'Rədd olunur', lesson:'Hədis elminin əsasları — dərs', nawawi:'Ən-Nəvəvinin 40 hədisi',
    note:'Hər kartda hədisin dərəcəsi və hökmü verən alim göstərilir: Buxari və Müslimin «Səhih»ləri — icma ilə səhih, sünən hədisləri — ilk növbədə əl-Albaninin hökmü. Zəif sayılanlar qırmızı ilə işarələnib. Səhv görsəniz, kartdakı bayraq düyməsi ilə bildirin.',
    chartTitle:'Hədislər hansı toplulardandır', chartSub:'kartda göstərilən ilk mənbəyə görə', chartNote:'Hesablama bu siyahının özündəndir. «Digər» — Təbərani, Beyhəqi, Hakim və s., həmçinin Quran ayələri.', other:'Digər', sixBooks:'Kutubu-sittə nədir?' },
  en: { eyebrow:'Hadith & knowledge', favEmpty:'Save the hadiths you love here with the heart button.', copied:'Copied', clear:'Clear search', all:'All hadiths',
    lead:'Sayings of the Prophet ﷺ — with the Arabic text, a translation and the source.',
    how:'Pick a topic or search by word or source (“Bukhari 1”). The heart button adds a hadith to your Favorites.',
    statHadith:'hadiths', statTopics:'topics', statBooks:'main collections',
    aboutSum:'Where are these hadiths from? Sources and grades',
    gradesTitle:'Grades of hadith', gradesLead:'A hadith is graded by its chain and its text. Details — in the lesson “Basics of hadith science”.',
    accepted:'Accepted', rejected:'Rejected', lesson:'Basics of hadith science — lesson', nawawi:'An-Nawawi’s Forty Hadith',
    note:'Every card shows the hadith’s grade and the scholar who gave it: the Sahihs of al-Bukhari and Muslim are authentic by consensus; for the Sunan we follow above all al-Albani. Narrations graded weak are marked in red. If you spot a mistake, report it with the flag button on the card.',
    chartTitle:'Which collections the hadiths come from', chartSub:'by the first source shown on the card', chartNote:'Counted from this list itself. “Other” — at-Tabarani, al-Bayhaqi, al-Hakim etc., and Quran verses.', other:'Other', sixBooks:'What are the Six Books?' },
  ru: { eyebrow:'Хадисы и знание', favEmpty:'Сохраняйте понравившиеся хадисы здесь кнопкой с сердцем.', copied:'Скопировано', clear:'Очистить поиск', all:'Все хадисы',
    lead:'Изречения Пророка ﷺ — с арабским текстом, переводом и источником.',
    how:'Выберите тему или ищите по слову или источнику («Бухари 1»). Кнопка с сердцем добавляет хадис в «Избранные».',
    statHadith:'хадисов', statTopics:'тем', statBooks:'основных сборников',
    aboutSum:'Откуда эти хадисы? Источники и степени',
    gradesTitle:'Степени хадиса', gradesLead:'Хадис оценивается по иснаду и тексту. Подробно — в уроке «Основы науки о хадисах».',
    accepted:'Принимается', rejected:'Отвергается', lesson:'Основы науки о хадисах — урок', nawawi:'40 хадисов ан-Навави',
    note:'На каждой карточке указаны степень хадиса и учёный, который её дал: «Сахихи» аль-Бухари и Муслима достоверны по единогласному мнению; для сборников «Сунан» мы следуем прежде всего аль-Албани. Признанные слабыми отмечены красным. Если заметили ошибку, сообщите кнопкой с флажком на карточке.',
    chartTitle:'Из каких сборников хадисы', chartSub:'по первому источнику на карточке', chartNote:'Подсчитано по самому списку. «Другие» — ат-Табарани, аль-Байхаки, аль-Хаким и др., а также аяты Корана.', other:'Другие', sixBooks:'Что такое «Шесть книг»?' },
  ar: { eyebrow:'الحديث والعلم', favEmpty:'احفظ الأحاديث التي تحبها هنا بزر القلب.', copied:'تم النسخ', clear:'مسح البحث', all:'كل الأحاديث',
    lead:'أحاديث النبي ﷺ بنصها العربي ومصدرها.',
    how:'اختر موضوعًا أو ابحث بكلمة أو بمصدر («البخاري 1»). زر القلب يضيف الحديث إلى «المفضلة».',
    statHadith:'حديثًا', statTopics:'موضوعًا', statBooks:'كتب أساسية',
    aboutSum:'من أين هذه الأحاديث؟ المصادر والدرجات',
    gradesTitle:'درجات الحديث', gradesLead:'يُحكم على الحديث بالنظر في سنده ومتنه. التفصيل في درس «مبادئ علم الحديث».',
    accepted:'مقبول', rejected:'مردود', lesson:'مبادئ علم الحديث — درس', nawawi:'الأربعون النووية',
    note:'في كل بطاقة درجة الحديث ومن حكم بها: ما في الصحيحين صحيح بالإجماع، وأحاديث السنن نعتمد فيها أولًا حكم الألباني. وما ضُعِّف عُلِّم بالأحمر. إن رأيت خطأً فأبلغ عنه بزر العَلَم في البطاقة.',
    chartTitle:'من أي كتب هذه الأحاديث', chartSub:'بحسب أول مصدر في البطاقة', chartNote:'محسوب من هذه القائمة نفسها. «أخرى»: الطبراني والبيهقي والحاكم وغيرهم، وآيات من القرآن.', other:'أخرى', sixBooks:'ما الكتب الستة؟' },
  tr: { eyebrow:'Hadis ve ilim', favEmpty:'Beğendiğiniz hadisleri kalp düğmesiyle burada saklayın.', copied:'Kopyalandı', clear:'Aramayı temizle', all:'Tüm hadisler',
    lead:'Peygamber’in ﷺ sözleri — Arapça metin, tercüme ve kaynağıyla.',
    how:'Bir konu seçin veya kelime ya da kaynakla («Buhârî 1») arayın. Kalp düğmesi hadisi «Favoriler»e ekler.',
    statHadith:'hadis', statTopics:'konu', statBooks:'temel eser',
    aboutSum:'Bu hadisler nereden? Kaynaklar ve dereceler',
    gradesTitle:'Hadisin derecesi', gradesLead:'Hadis, senedine ve metnine göre değerlendirilir. Ayrıntısı «Hadis usulünün esasları» dersinde.',
    accepted:'Kabul edilir', rejected:'Reddedilir', lesson:'Hadis usulünün esasları — ders', nawawi:'Nevevî’nin Kırk Hadisi',
    note:'Her kartta hadisin derecesi ve hükmü veren âlim gösterilir: Buhârî ve Müslim’in «Sahih»leri icmâ ile sahihtir; Sünenlerde öncelikle Elbânî’nin hükmü esas alınır. Zayıf sayılanlar kırmızıyla işaretlenmiştir. Bir hata görürseniz karttaki bayrak düğmesiyle bildirin.',
    chartTitle:'Hadisler hangi eserlerden', chartSub:'kartta gösterilen ilk kaynağa göre', chartNote:'Bu listenin kendisinden sayıldı. «Diğer» — Taberânî, Beyhakî, Hâkim vb. ile Kur’an ayetleri.', other:'Diğer', sixBooks:'Kütüb-i Sitte nedir?' },
}

// Hədis dərəcələri — mustalah dərsindəki cədvəlin bir sətirlik xülasəsi;
// hər biri lüğətdəki termin səhifəsinə keçid (/glossary/sahih …)
const GRADES = [
  { id:'sahih', ok:true, name:{ az:'Səhih', en:'Sahih', ru:'Сахих', ar:'الصحيح', tr:'Sahih' },
    text:{ az:'İsnad bitişik, ravilər ədalətli və dəqiq; şaz və gizli qüsur yoxdur.', en:'Connected chain, upright and precise narrators; no irregularity or hidden defect.', ru:'Непрерывный иснад, праведные и точные передатчики; без отклонений и скрытых изъянов.', ar:'اتصل سنده بنقل العدل الضابط من غير شذوذ ولا علة.', tr:'Sened bitişik, râviler adil ve zabıt sahibi; şâz ve gizli kusur yok.' } },
  { id:'hasan', ok:true, name:{ az:'Həsən', en:'Hasan', ru:'Хасан', ar:'الحسن', tr:'Hasen' },
    text:{ az:'Səhih kimidir, amma bir ravinin dəqiqliyi bir az aşağıdır.', en:'Like sahih, but one narrator’s precision is slightly lower.', ru:'Как сахих, но точность одного из передатчиков немного ниже.', ar:'كالصحيح إلا أن ضبط بعض رواته خفّ.', tr:'Sahih gibidir, ancak bir râvinin zabtı biraz düşüktür.' } },
  { id:'daif', ok:false, name:{ az:'Zəif', en:'Da‘if', ru:'Даиф', ar:'الضعيف', tr:'Zayıf' },
    text:{ az:'Həsənin şərtlərindən biri yoxdur: isnad qırıqdır və ya ravi zəifdir.', en:'A condition of hasan is missing: a broken chain or a weak narrator.', ru:'Нет одного из условий хасана: разрыв в иснаде или слабый передатчик.', ar:'فقد شرطًا من شروط الحسن كانقطاع السند أو ضعف الراوي.', tr:'Hasenin bir şartı eksik: kopuk sened veya zayıf râvi.' } },
  { id:'mawdu', ok:false, name:{ az:'Mövzu', en:'Mawdu‘', ru:'Мауду', ar:'الموضوع', tr:'Mevzu' },
    text:{ az:'Peyğəmbərə ﷺ yalan olaraq aid edilmiş uydurma söz.', en:'A fabrication falsely attributed to the Prophet ﷺ.', ru:'Вымысел, ложно приписанный Пророку ﷺ.', ar:'المكذوب المختلق المنسوب إلى النبي ﷺ.', tr:'Peygamber’e ﷺ yalan olarak isnat edilmiş uydurma söz.' } },
]

// Toplu diaqramı: kartdakı (az yazılışlı) ilk mənbəyə görə qruplaşdırma
const BOOKS = [
  { key:'bukhari', re:/^Buxari/, az:'Buxari', src:'Buxari' },
  { key:'muslim', re:/^M[uü]slim/, az:'Müslim', src:'Muslim' },
  { key:'tirmidhi', re:/^Tirmizi/, az:'Tirmizi', src:'Tirmizi' },
  { key:'abudawud', re:/^Əbu Davud/, az:'Əbu Davud', src:'Əbu Davud' },
  { key:'ahmad', re:/^Əhməd/, az:'Əhməd', src:'Əhməd' },
  { key:'nasai', re:/^N[əa]sai/, az:'Nəsai', src:'Nəsai' },
  { key:'ibnmajah', re:/^İbn Mac[əe]/, az:'İbn Macə', src:'İbn Macə' },
]
function bookBreakdown(list, lang, otherLabel) {
  const counts = Object.fromEntries(BOOKS.map(b => [b.key, 0]))
  const okc = Object.fromEntries(BOOKS.map(b => [b.key, 0]))
  let other = 0, okOther = 0
  for (const h of list) {
    const src = String(h.source || '').trim()
    const b = BOOKS.find(x => x.re.test(src))
    const ok = gradeGroup(h.g) === 'ok' ? 1 : 0
    if (b) { counts[b.key]++; okc[b.key] += ok } else { other++; okOther += ok }
  }
  const rows = BOOKS.filter(b => counts[b.key] > 0)
    .map(b => ({ key: b.key, label: lang === 'az' ? b.az : localizeSource(b.src, lang), value: counts[b.key], ok: okc[b.key] }))
    .sort((a, b) => b.value - a.value)
  if (other > 0) rows.push({ key: 'other', label: otherLabel, value: other, ok: okOther, muted: true })
  return rows
}

// v5.9: toplular cədvəlinin sütunları (viz v2 MiniTable)
const BOOK_COLS = {
  az: { book: 'Toplu', count: 'Hədis', ok: 'Səhih və həsən' },
  en: { book: 'Collection', count: 'Hadiths', ok: 'Sahih and hasan' },
  ru: { book: 'Сборник', count: 'Хадисы', ok: 'Сахих и хасан' },
  ar: { book: 'الكتاب', count: 'الأحاديث', ok: 'صحيح وحسن' },
  tr: { book: 'Eser', count: 'Hadis', ok: 'Sahih ve hasen' },
}

// ── Hədisin dərəcəsi (kod build zamanı: utils/hadithGrade.js) ──
const GRADE_UI = {
  az: { s:'Səhih', h:'Həsən', mq:'Səhih (səhabə sözü)', d:'Zəif', m:'İxtilaflı', q:'Quran ayəsi', n:'Dərəcə göstərilməyib',
    others:'Digər alimlər', filter:'Dərəcə', all:'Hamısı', ok:'Səhih və həsən', weak:'Zəif', none:'Göstərilməyib',
    chartTitle:'Hədislər dərəcəyə görə', chartSub:'bu siyahıdakı hədislərin sayı', bm:'Səhih — Buxari və Müslim', sunan:'Səhih və həsən — digər kitablar',
    // lang-ok[fawazahmed,hadith-api]: datasetin xüsusi adı (GitHub layihəsi)
    chartNote:'Dərəcə kartda göstərilən mənbədəki rəvayətə aiddir. Sünən hökmləri — fawazahmed0/hadith-api nəşrindən olduğu kimi.' },
  en: { s:'Sahih', h:'Hasan', mq:'Sahih (a Companion’s words)', d:'Weak', m:'Disputed', q:'Quran verse', n:'Grade not stated',
    others:'Other scholars', filter:'Grade', all:'All', ok:'Sahih and hasan', weak:'Weak', none:'Not stated',
    chartTitle:'Hadiths by grade', chartSub:'number of hadiths in this list', bm:'Sahih — al-Bukhari and Muslim', sunan:'Sahih and hasan — other books',
    chartNote:'The grade refers to the narration in the source shown on the card. Sunan gradings are taken as they are from the fawazahmed0/hadith-api edition.' },
  ru: { s:'Сахих', h:'Хасан', mq:'Сахих (слова сподвижника)', d:'Слабый', m:'Спорный', q:'Аят Корана', n:'Степень не указана',
    others:'Другие учёные', filter:'Степень', all:'Все', ok:'Сахих и хасан', weak:'Слабые', none:'Не указана',
    chartTitle:'Хадисы по степени', chartSub:'число хадисов в этом списке', bm:'Сахих — аль-Бухари и Муслим', sunan:'Сахих и хасан — другие книги',
    // lang-ok[fawazahmed,hadith-api]: datasetin xüsusi adı (GitHub layihəsi)
    chartNote:'Степень относится к преданию в источнике, указанном на карточке. Оценки из «Сунан» взяты без изменений из издания fawazahmed0/hadith-api.' },
  ar: { s:'صحيح', h:'حسن', mq:'صحيح موقوفًا', d:'ضعيف', m:'مختلف فيه', q:'آية من القرآن', n:'لم تُذكر الدرجة',
    others:'أحكام أخرى', filter:'الدرجة', all:'الكل', ok:'صحيح وحسن', weak:'ضعيف', none:'لم تُذكر',
    chartTitle:'الأحاديث بحسب الدرجة', chartSub:'عدد الأحاديث في هذه القائمة', bm:'صحيح — البخاري ومسلم', sunan:'صحيح وحسن — كتب أخرى',
    // lang-ok[fawazahmed,hadith-api]: datasetin xüsusi adı (GitHub layihəsi)
    chartNote:'الدرجة للرواية في المصدر المذكور في البطاقة. أحكام السنن منقولة كما هي من نسخة fawazahmed0/hadith-api.' },
  tr: { s:'Sahih', h:'Hasen', mq:'Sahih (sahâbî sözü)', d:'Zayıf', m:'İhtilaflı', q:'Kur’an ayeti', n:'Derece belirtilmemiş',
    others:'Diğer âlimler', filter:'Derece', all:'Tümü', ok:'Sahih ve hasen', weak:'Zayıf', none:'Belirtilmemiş',
    chartTitle:'Derecesine göre hadisler', chartSub:'bu listedeki hadis sayısı', bm:'Sahih — Buhârî ve Müslim', sunan:'Sahih ve hasen — diğer eserler',
    chartNote:'Derece, kartta gösterilen kaynaktaki rivayete aittir. Sünen hükümleri fawazahmed0/hadith-api neşrinden olduğu gibi alınmıştır.' },
}
const GRADERS = {
  albani:     { az:'Albani', en:'al-Albani', ru:'аль-Албани', ar:'الألباني', tr:'Elbânî' },
  arnaut:     { az:'Şueyb əl-Arnaut', en:'Shuaib al-Arnaut', ru:'Шуайб аль-Арнаут', ar:'شعيب الأرناؤوط', tr:'Şuayb el-Arnaût' },
  zubair:     { az:'Zubeyr Əli Zai', en:'Zubair Ali Zai', ru:'Зубайр Али Заи', ar:'زبير علي زئي', tr:'Zübeyr Ali Zai' },
  shakir:     { az:'Əhməd Şakir', en:'Ahmad Shakir', ru:'Ахмад Шакир', ar:'أحمد شاكر', tr:'Ahmed Şâkir' },
  bashar:     { az:'Bəşşar Əvvad', en:'Bashar Awad', ru:'Башшар Аввад', ar:'بشار عواد', tr:'Beşşâr Avvâd' },
  abdulhamid: { az:'Muhyiddin Əbdülhəmid', en:'Muhyi al-Din Abd al-Hamid', ru:'Мухйиддин Абдульхамид', ar:'محيي الدين عبد الحميد', tr:'Muhyiddin Abdülhamîd' },
  abdulbaqi:  { az:'Fuad Əbdülbaqi', en:'Fuad Abd al-Baqi', ru:'Фуад Абдульбаки', ar:'محمد فؤاد عبد الباقي', tr:'Fuâd Abdülbâkî' },
  abughuddah: { az:'Əbu Ğuddə', en:'Abu Ghuddah', ru:'Абу Гудда', ar:'أبو غدة', tr:'Ebû Ğudde' },
  // lang-ok[HadeethEnc]: layihənin xüsusi adı (Hədis Ensiklopediyası)
  hadeethenc: { az:'HadeethEnc', en:'HadeethEnc', ru:'HadeethEnc', ar:'موسوعة الأحاديث النبوية', tr:'HadeethEnc' },
}
const GRADE_TONE = { s:'ok', h:'ok', mq:'ok', d:'bad', m:'warn', q:'quran' }
const graderName = (k, lang) => (k === 'bukhari' ? localizeSource('Buxari', lang) : k === 'muslim' ? localizeSource('Muslim', lang)
  : GRADERS[k] ? pickUi(GRADERS[k], lang, 'en') : k)

// Kartın altındakı dərəcə nişanı: rəngli nöqtə + dərəcə · hökmü verən;
// zəif / ixtilaflı olanda altda digər alimlərin hökmü (mənbədəki kimi)
function HadithGrade({ h, lang }) {
  const gu = pickUi(GRADE_UI, lang, 'en')
  const g = h.g || 'n'
  const by = h.gb ? graderName(h.gb, lang) : ''
  return (
    <>
      <span className={`hadith-gr hadith-gr--${GRADE_TONE[g] || 'none'}`} data-grade={g}>
        <span className="hadith-gr__dot" aria-hidden="true" />
        <span className="hadith-gr__name">{gu[g]}</span>
        {by && <span className="hadith-gr__by">· {by}</span>}
      </span>
      {h.ga?.length > 0 && (
        <span className="hadith-gr__others">
          {gu.others}: {h.ga.map(([k, t]) => `${graderName(k, lang)} — ${gu[t] || t}`).join(' · ')}
        </span>
      )}
    </>
  )
}

const FAV_LABELS = { az:'Sevimlilər', en:'Favorites', ru:'Избранные', ar:'المفضلة', tr:'Favoriler' }

// Çip qrupunun ekran oxuyucu adı
const CATS_LABEL = { az:'Kateqoriyalar', en:'Categories', ru:'Категории', ar:'التصنيفات', tr:'Kategoriler' }

// İkon düymələrinin ekran oxuyucu adları (ürək / paylaş yalnız ikondur)
const BTN_LABELS = {
  az: { fav:'Sevimlilərə əlavə et', unfav:'Sevimlilərdən çıxar', share:'Paylaş' },
  en: { fav:'Add to favorites', unfav:'Remove from favorites', share:'Share' },
  ru: { fav:'Добавить в избранное', unfav:'Убрать из избранного', share:'Поделиться' },
  ar: { fav:'أضف إلى المفضلة', unfav:'أزل من المفضلة', share:'مشاركة' },
  tr: { fav:'Favorilere ekle', unfav:'Favorilerden çıkar', share:'Paylaş' },
}

// Kateqoriya İngiliscə key-i (məs. "Knowledge") aktiv dilə çevirir.
function localizeCat(cat, lang) {
  if (!cat) return ''
  const c = String(cat).toLowerCase()
  const idx = CATS_EN.findIndex(x => x.toLowerCase() === c)
  if (idx > 0) return (CATS_MAP[lang] || CATS_EN)[idx]
  return cat
}

// ── İkonlar (emoji əvəzinə SVG) ──
// 🤍 emojisi qaranlıq rejimdə ağ ləkə kimi parlayırdı. İkon indi düymənin
// rəngini (currentColor) götürür: sönük kontur, seçiləndə qırmızı dolu ürək.
function HeartIcon({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.75"strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>
    </svg>
  )
}


// Kartın bütün id-ləri (birləşdirilmiş dublikatda həm admin, həm yerli id)
const idsOf = (h) => h._ids || [h.id]
// Saytın öz (rəqəmli) id-si: admin panelindən gələn surət yerli hədislə birləşəndə
// kartın id-si admin sənədinin id-si olur, yerli id isə _ids-dədir. Tam mətn, ravi,
// şərh, /hadith/<id> səhifəsi və kart generatoru yerli id ilə işləyir.
const siteIdOf = (h) => idsOf(h).find(x => typeof x === 'number' || /^\d+$/.test(String(x))) ?? null

// Say + isim uzlaşması: ru "1 хадис · 3 хадиса · 5 хадисов",
// ar "حديث واحد · حديثان · 3 أحاديث · 11 حديثًا", en "1 hadith · 2 hadiths".
// Əvvəl hər say üçün bir forma idi ("1 хадисов", "3 حديثاً").
// Əlavə dillərdə "en" bütöv ifadəsi lüğətlə tərcümə olunur ("1 hadith" / "{0} hadiths").
const HADITH_N = {
  az: (n) => `${n} hədis`,
  en: (n) => (n === 1 ? '1 hadith' : `${n} hadiths`),
  ru: (n) => {
    const a = n % 100, b = n % 10
    const w = a > 10 && a < 20 ? 'хадисов' : b === 1 ? 'хадис' : b >= 2 && b <= 4 ? 'хадиса' : 'хадисов'
    return `${n} ${w}`
  },
  ar: (n) => {
    if (n === 1) return 'حديث واحد'
    if (n === 2) return 'حديثان'
    const a = n % 100
    return a >= 3 && a <= 10 ? `${n} أحاديث` : `${n} حديثًا`
  },
  tr: (n) => `${n} hadis`,
}
const hadithCount = (n, lang) => pickUi(HADITH_N, lang, 'en')(n)

// Sonsuz sürüşmənin bir partiyası (1445 hədisin hamısı birdən DOM-a qoyulmur)
const BATCH = 24

// ── Axtarış normallaşdırması ──
// Latın/kiril: kiçik hərf, "İ"-nin nöqtəsi (U+0307) atılır, ı → i, ё → е —
// "Iman", "iman", "İman" eyni tapılır. Ərəbcə: hərəkələr (fəthə, kəsrə …),
// təṭvil və əlif formaları (أ إ آ ٱ → ا), ى → ي — istifadəçi hərəkəsiz yazır.
const fold = (s) => String(s || '').toLowerCase().replace(/̇/g, '').replace(/ı/g, 'i').replace(/ё/g, 'е')
const AR_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g
const foldAr = (s) => String(s || '').replace(AR_MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')

// Axtarış yazılarkən hər hərfdə 1445 qeydi süzməyək — 180ms sakitlikdən sonra
function useDebounced(value, ms) {
  const [v, setV] = useState(value)
  useEffect(() => {
    // Təmizləyəndə gözləmədən
    const t = setTimeout(() => setV(value), value ? ms : 0)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

// Sürüşdükcə görünmə (motion.css → data-reveal): hər kart ayrıca izlənir.
// Hər yeni partiyanın ilk 6 kartı 40ms növbə ilə qalxır, qalanları ekrana
// girəndə gecikməsiz. (Bütün uzun siyahıya bir "stagger" vermirik: uzun
// siyahıda yalnız ilk 10 uşaq növbə alır, qalanları ekrandan kənarda oynayardı.)
const revealProps = (i) => {
  const j = i % BATCH
  return { 'data-reveal': '', ...(j > 0 && j < 6 ? { 'data-reveal-delay': String(j * 40) } : {}) }
}

// memo: yeni partiya əlavə olunanda və ya bir kart sevimliyə düşəndə
// köhnə kartlar yenidən render olunmur (callback-lar sabitdir)
const FOCUS_ALL = { az: 'Bütün hədislər', en: 'All hadith', ru: 'Все хадисы', ar: 'كل الأحاديث', tr: 'Bütün hadisler' }

// "Təsadüfi hədis" düyməsi (utils/randomHadith.js) — görünən mətn + ekran oxuyucu adı.
// Hovuz yalnız /hadith/<id> səhifəsi olan (indekslənən) hədislərdir — seo/hadithIds.js
let hadithPageIds = null
const pageIdOf = (h) => {
  if (!hadithPageIds) hadithPageIds = new Set(HADITH_IDS)
  const id = siteIdOf(h)
  return id != null && hadithPageIds.has(String(id)) ? id : null
}
// 2026-12-10: hədis düymənin altında, yerində açılır (səhifə sürüşmür); düymə «Başqa təsadüfi hədis» olur
const RANDOM_T = {
  az: { btn: 'Təsadüfi hədis', aria: 'Təsadüfi hədis — burada göstər', next: 'Başqa təsadüfi hədis', nextAria: 'Başqa təsadüfi hədis — burada göstər', close: 'Təsadüfi hədisi bağla', region: 'Təsadüfi hədis', said: n => `Təsadüfi hədis № ${n}` },
  en: { btn: 'Random hadith', aria: 'Random hadith — show it here', next: 'Another random hadith', nextAria: 'Another random hadith — show it here', close: 'Close the random hadith', region: 'Random hadith', said: n => `Random hadith no. ${n}` },
  ru: { btn: 'Случайный хадис', aria: 'Случайный хадис — показать здесь', next: 'Другой случайный хадис', nextAria: 'Другой случайный хадис — показать здесь', close: 'Закрыть случайный хадис', region: 'Случайный хадис', said: n => `Случайный хадис № ${n}` },
  tr: { btn: 'Rastgele hadis', aria: 'Rastgele hadis — burada göster', next: 'Başka bir rastgele hadis', nextAria: 'Başka bir rastgele hadis — burada göster', close: 'Rastgele hadisi kapat', region: 'Rastgele hadis', said: n => `Rastgele hadis no. ${n}` },
  ar: { btn: 'حديث عشوائي', aria: 'حديث عشوائي — اعرضه هنا', next: 'حديث عشوائي آخر', nextAria: 'حديث عشوائي آخر — اعرضه هنا', close: 'أغلق الحديث العشوائي', region: 'حديث عشوائي', said: n => `حديث عشوائي رقم ${n}` },
}
// Ekran oxuyucusu üçün elan: nömrə + mətnin əvvəli (uzun hədis bütöv oxunmasın — kart özü yerindədir)
const sayFirst = (s, max = 220) => { const t = String(s || '').trim(); return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')}…` : t }

const HadithCard = memo(function HadithCard({ hadith, displayNum, isFav, onToggleFav, onShare, onOpenFull, lang, trLang, index }) {
  const fu = pickUi(FULL_T, lang, 'en')
  const sid = siteIdOf(hadith)
  const narr = sid != null ? narratorParts(sid, lang) : []
  const nav = useNavigate()
  const full = onOpenFull && sid != null && hasFull(sid)
  // v6.9: rəsmi şərhi olan hədis — kart 3D çevrilir, arxa üzdə şərh (HadeethEnc; az/en/ru/tr — olduğu kimi)
  const canFlip = sid != null && !!HADITH_HE_EXPL[lang]?.has(Number(sid)) && (trLang || lang) === lang
  const [flip, setFlip] = useState(false)
  const [expl, setExpl] = useState(null)
  const doFlip = () => {
    setFlip(f => !f)
    if (!expl) {
      fetch(`/data/hadith-full/${sid}.json`).then(r => (r.ok ? r.json() : null))
        .then(d => setExpl(d?.he?.x?.[lang] ? { x: d.he.x[lang], id: d.he.id } : { x: '' })).catch(() => setExpl({ x: '' }))
    }
  }
  const b = pickUi(BTN_LABELS, lang, 'en')
  // Ərəbcədə hadith.text elə hadith.ar-ın özüdür — eyni mətni iki dəfə göstərməyək.
  // 2026-12-11: tərcümə yalnız HadeethEnc.com-dandır (he — onun id-si) — istinadla; admin hədisinin öz mətni var
  // 2026-12-14: HE yoxdursa AI tərcüməsi (hadith.mt) — etiketlə (utils/hadithMt.js); HE həmişə üstündür
  const text = (hadith.text || '').trim()
  const isLocal = !hadith._custom
  const mt = isLocal && lang !== 'ar' ? hadithTr(hadith, lang, trLang) : null
  const ai = mt?.kind === 'mt' ? mt : null
  const showBody = !ai && text && text !== (hadith.ar || '').trim()
  const heId = isLocal && showBody ? hadith.he : null
  const source = localizeSource(hadith.source, lang)
  return (
    // Kart: yuxarıda nömrə + kateqoriya + əməllər, ortada ərəbcə (Amiri) və
    // tərcümə (display şrifti), aşağıda mənbə — oxu ritmi sitat kimi
    <article className={`ui-card hadith-card${canFlip ? ' hadith-card--flip' : ''}${flip ? ' is-flipped' : ''}`} {...revealProps(index)}>
      <div className="hadith-face" inert={flip ? '' : undefined}>
      <div className="hadith-top">
        <span className="hadith-num ui-num">#{displayNum}</span>
        {hadith.cat && <span className="hadith-cat-badge">{localizeCat(hadith.cat, lang)}</span>}
        <div className="hadith-actions">
          <button
            type="button"
            className={`ui-icon-btn hadith-fav-btn ${isFav ? 'active' : ''}`}
            onClick={() => onToggleFav(hadith)}
            aria-pressed={isFav}
            aria-label={isFav ? b.unfav : b.fav}
            title={isFav ? b.unfav : b.fav}
          >
            <HeartIcon filled={isFav} />
          </button>
          <button
            type="button"
            className="ui-icon-btn hadith-share-btn"
            onClick={(e) => { e.stopPropagation(); onShare(hadith) }}
            aria-label={b.share}
            title={b.share}
          >
            <Icon name="share" size={19} />
          </button>
          {/* v6.9: hədis — şəkil / animasiyalı video (Story) kimi: sitat kartı generatoru */}
          {sid != null && <ShareCardButton hadith={sid} fmt="story" variant="icon" className="hadith-story-btn" />}
          <ReportErrorButton compact kind="hadith" refText={`${source || ''} #${displayNum}`.trim()} className="hadith-report-btn" />
        </div>
      </div>
      <HadithAr className="hadith-arabic ui-arabic" ar={hadith.ar} m={isLocal ? hadith.m : 0} id={isLocal ? siteIdOf(hadith) : null} split={isLocal} />
      {showBody && <p className="hadith-text" lang={trLang || lang}>{hadith.text}</p>}
      {heId && <HeCredit lang={lang} trLang={trLang} id={heId} />}
      {ai && <p className="hadith-text hadith-text--mt" lang={ai.lang}>{ai.text}</p>}
      {ai && <MtLabel l={ai.lang} />}
      {isLocal && !showBody && !ai && lang !== 'ar' && <HeNone lang={lang} />}
      {/* v6.9: ravi (səhabə) və tam mətn — hadith-api nəşrindən olduğu kimi */}
      {narr.length > 0 && (
        <p className="hadith-narr"><b>{fu.narr}:</b>{' '}
          {narr.map((p, i) => (
            <span key={i}>
              {i > 0 && ', '}
              {p.slug
                ? <a className="ui-link hadith-narr__link" href={pathFor('sahaba', lang, p.slug)}
                    onClick={(e) => { if (isPlainClick(e)) { e.preventDefault(); nav(pathFor('sahaba', lang, p.slug)) } }}>{p.name}</a>
                : <span className="hadith-narr__name">{p.name}</span>}
            </span>
          ))}
        </p>
      )}
      {(full || canFlip) && (
        <div className="hadith-btns">
          {full && (
            <button type="button" className="hadith-full-btn" onClick={() => onOpenFull(sid)} data-testid="hadith-full-btn">
              <Icon name="hadithbooks" size={16} /> {fu.full}
            </button>
          )}
          {canFlip && (
            <button type="button" className="hadith-full-btn" onClick={doFlip} data-testid="hadith-flip-btn" aria-expanded={flip}>
              <Icon name="sparkle" size={16} /> {fu.expl}
            </button>
          )}
        </div>
      )}
      <div className="hadith-foot">
        {source && (
          <p className="hadith-source" title={source}>
            <span className="hadith-source__dash" aria-hidden="true" />
            {source}
          </p>
        )}
        <HadithGrade h={hadith} lang={lang} />
      </div>
      </div>
      {canFlip && (
        <div className="hadith-back" inert={flip ? undefined : ''} aria-hidden={!flip}>
          <p className="hadith-back__h">{fu.expl}</p>
          <div className="hadith-back__x">{expl ? (expl.x || fu.err) : fu.loading}</div>
          <div className="hadith-back__foot">
            {expl?.id && <a className="ui-link" href={heUrl(lang, expl.id)} target="_blank" rel="noopener noreferrer">{fu.heOpen}</a>}
            <button type="button" className="hadith-full-btn" onClick={doFlip}>
              <Icon name="arrow" size={15} className="ui-flip-rtl hadith-back__ic" /> {fu.back}
            </button>
          </div>
        </div>
      )}
    </article>
  )
})

// "Bu hədislər haradandır?" — dərəcələr (qəbul / rədd) + toplular diaqramı.
// Açılan panel: geniş ekranda (≥1100px) açıq, planşet/telefonda bağlı başlayır (siyahını aşağı itələməsin).
function HadithAbout({ u, lang, list }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(() => {
    try { return window.matchMedia('(min-width: 1100px)').matches } catch { return false }
  })
  const books = useMemo(() => bookBreakdown(list, lang, u.other), [list, lang, u.other])
  const gu = pickUi(GRADE_UI, lang, 'en')
  const bc = pickUi(BOOK_COLS, lang, 'en')
  const grades = useMemo(() => {
    const c = { bm: 0, ok: 0, weak: 0, quran: 0, none: 0 }
    for (const h of list) {
      const gr = gradeGroup(h.g)
      if (gr === 'ok' && (h.gb === 'bukhari' || h.gb === 'muslim')) c.bm++; else c[gr]++
    }
    return [
      { key: 'bm', label: gu.bm, value: c.bm, tone: 'ok' },
      { key: 'ok', label: gu.sunan, value: c.ok, tone: 'brand' },
      { key: 'weak', label: gu.weak, value: c.weak, tone: 'bad' },
      { key: 'quran', label: gu.q, value: c.quran, tone: 'accent' },
      { key: 'none', label: gu.none, value: c.none, tone: 'muted', muted: true },
    ].filter(r => r.value > 0)
  }, [list, gu])
  const go = (href) => (e) => {
    if (!isPlainClick(e)) return
    e.preventDefault()
    navigate(href)
  }
  const glossHref = (id) => pathFor('glossary', lang, id)
  const lessonHref = pathFor('learn', lang, 'mustalah')
  const grade = (g) => (
    <li key={g.id}>
      <a className="hadith-grade" href={glossHref(g.id)} onClick={go(glossHref(g.id))}>
        <span className={`hadith-grade__dot${g.ok ? ' is-ok' : ' is-bad'}`} aria-hidden="true" />
        <span className="hadith-grade__body">
          <span className="hadith-grade__name">{pickUi(g.name, lang, 'en')}</span>
          <span className="hadith-grade__text">{pickUi(g.text, lang, 'en')}</span>
        </span>
      </a>
    </li>
  )
  return (
    <section className="ui-section ui-section--tight hadith-about-wrap" aria-label={u.aboutSum}>
      <div className="ui-container">
        <details className="hadith-about ui-arch" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary className="hadith-about__sum">
            <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name="books" /></span>
            <span className="hadith-about__sumtext">{u.aboutSum}</span>
            <Icon name="chevronDown" size={18} className="hadith-about__chev" />
          </summary>
          <div className="hadith-about__body">
            <div className="hadith-about__grades">
              <h2 className="hadith-about__title">{u.gradesTitle}</h2>
              <p className="hadith-about__lead">{u.gradesLead}</p>
              <div className="hadith-grades">
                <div className="hadith-grades__col">
                  <p className="hadith-grades__label is-ok"><Icon name="check" size={14} /> {u.accepted}</p>
                  <ul>{GRADES.filter(g => g.ok).map(grade)}</ul>
                </div>
                <div className="hadith-grades__col">
                  <p className="hadith-grades__label is-bad"><Icon name="close" size={14} /> {u.rejected}</p>
                  <ul>{GRADES.filter(g => !g.ok).map(grade)}</ul>
                </div>
              </div>
              <p className="hadith-about__note"><Icon name="info" size={15} /> <span>{u.note}</span></p>
              <ul className="ui-list hadith-about__links">
                <li>
                  <a className="ui-list__item" href={lessonHref} onClick={go(lessonHref)}>
                    <Icon name="learn" size={18} /><span>{u.lesson}</span>
                    <Icon name="chevron" size={16} className="ui-list__chev ui-flip-rtl" />
                  </a>
                </li>
                <li>
                  <a className="ui-list__item" href={pathFor('nawawi40', lang)} onClick={go(pathFor('nawawi40', lang))}>
                    <Icon name="hadith" size={18} /><span>{u.nawawi}</span>
                    <Icon name="chevron" size={16} className="ui-list__chev ui-flip-rtl" />
                  </a>
                </li>
              </ul>
            </div>
            <div className="hadith-about__charts">
            <ChartFigure plain className="hadith-about__chart" title={gu.chartTitle} sub={gu.chartSub} note={gu.chartNote}>
              <SegmentBreakdown items={grades} label={gu.chartTitle} lang={lang} />
            </ChartFigure>
            <ChartFigure plain className="hadith-about__chart" title={u.chartTitle} sub={u.chartSub} note={u.chartNote}>
              <MiniTable caption={u.chartTitle} rows={books} columns={[
                { key: 'label', label: bc.book },
                { key: 'value', label: bc.count, render: r => (
                  <InlineBar value={r.value} max={books[0]?.value || 1} tone={r.muted ? 'muted' : 1} label={`${r.label}: ${r.value}`} format={(v) => String(v)} lang={lang} />
                ) },
                { key: 'ok', label: bc.ok, align: 'end', render: r => <span className="ui-num">{r.value ? `${Math.round((r.ok / r.value) * 100)}%` : '—'}</span> },
              ]} />
              <a className="ui-link hadith-about__six" href={glossHref('al-kutub-as-sittah')} onClick={go(glossHref('al-kutub-as-sittah'))}>
                {u.sixBooks} <Icon name="arrow" size={15} className="ui-link__arrow ui-flip-rtl" />
              </a>
            </ChartFigure>
            </div>
          </div>
        </details>
      </div>
    </section>
  )
}

// a11y (2026-12-20): kliklənən element (axtarışın ×-i, təsadüfi kartın bağla düyməsi, boş siyahının düymələri,
// fokus kartındakı "Bütün hədislər" keçidi) özü yox olanda brauzer fokusu <body>-yə atır — klaviatura / ekran
// oxuyucusu istifadəçisi səhifənin əvvəlinə düşür. Fokus məntiqi yerə qaytarılır (yalnız həqiqətən itibsə).
const HADITH_H1_ID = 'hadith-h1'
const focusLost = () => typeof document !== 'undefined' && (!document.activeElement || document.activeElement === document.body)
function refocus(getEl, { onlyIfLost = false } = {}) {
  requestAnimationFrame(() => {
    if (onlyIfLost && !focusLost()) return
    getEl()?.focus({ preventScroll: true })
  })
}

// ── Hero + siyahı (PERFORMANS, 2026-11-24) ──
// Cari dilin hədis modulu (~110 KB gzip) əvvəl səhifə chunk-ı ilə birlikdə gözlənilirdi (prerender
// HTML-i onu modulepreload ilə yükləyirdi): /hadith və /hadith/<id> açılışında hero belə məlumat
// gələnə qədər görünmürdü. İndi İLK AÇILIŞDA hero dərhal çəkilir, məlumat ondan sonra yüklənir və
// siyahı öz Suspense-i ilə gəlir (hero məlumatdan asılı deyil: rəqəmlər sabitdir).
// SPA naviqasiyasında davranış əvvəlki kimidir: məlumat hazır olana qədər köhnə səhifə qalır
// (startTransition) — səhifə bütöv dəyişir.
function HadithHero({ lang }) {
  const t = pickUi(T, lang)?.hadith || T.az.hadith
  const cats = CATS_MAP[lang] || CATS_EN
  const u = pickUi(UI_LABELS, lang, 'en')
  return (
    <header className="ui-page-hero hadith-hero">
      <HeroOrnament />
      <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
      <div className="ui-container">
        <span className="ui-eyebrow">{u.eyebrow}</span>
        {/* id + tabIndex: düymə/keçid yox olanda fokus itməsin — HadithBody fokusu səhifənin başlığına qaytarır */}
        <h1 className="ui-display" id={HADITH_H1_ID} tabIndex={-1}>{t.title}</h1>
        {/* Ərəbcədə başlığın özü ərəbcədir — bəzək sətri təkrarlanmasın */}
        {lang !== 'ar' && <p className="hadith-hero__ar ui-arabic" lang="ar" dir="rtl" aria-hidden="true">كُتُبُ الحَدِيث</p>}
        <p className="ui-lead">{u.lead}</p>
        <p className="ui-page-hero__how"><Icon name="info" size={16} /> {u.how}</p>
        <ul className="ui-page-hero__stats">
          <li><b className="ui-num"><bdi dir="ltr"><NumberTicker value={HADITH_COUNT} lang={lang} suffix="+" /></bdi></b><span>{u.statHadith}</span></li>
          <li><b className="ui-num"><NumberTicker value={cats.length - 1} lang={lang} delay={0.08} /></b><span>{u.statTopics}</span></li>
          <li><b className="ui-num"><NumberTicker value={BOOKS.length} lang={lang} delay={0.16} /></b><span>{u.statBooks}</span></li>
        </ul>
      </div>
    </header>
  )
}

/** Baş rejimində qalaktikanın yeri (Suspense fallback-ı ilə eyni hündürlük); görünəndə bütöv siyahını yükləməyə başlayır. */
function GalaxyWait({ lang, onReady }) {
  useEffect(() => {
    let alive = true
    prefetchHadithData(lang).then(() => { if (alive) onReady() }, () => {})
    return () => { alive = false }
  }, [lang, onReady])
  return <div style={{ minHeight: 700 }} />
}

/** Siyahı gələnə qədər — görünən sahə hündürlüyündə yer (footer yuxarıdan "tullanmasın", CLS yox). */
function HadithBodyWait() {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite" style={{ minHeight: '60vh' }}>
      <div className="spinner" />
    </div>
  )
}

export default function HadithPage({ setPage }) {
  const { lang, siteLang } = useLang()
  // Məlumatın dili: əlavə dildə (/de/hadith) tərcümə həmin dilin HadeethEnc faylındandır (utils/hadithData)
  const dl = hadithLangOf(siteLang || lang)
  // react-router-in ilk (açılış) ünvanının açarı "default"-dur; sonrakı keçidlərin açarı təsadüfidir
  const landing = useLocation().key === 'default'
  // 2026-12-22: bütöv siyahı (~230 KB gzip) yox, yalnız "baş" (ilk 24 hədis + say + qısa xülasə, ~15–20 KB gzip) gözlənilir
  // (utils/hadithData.js); bütöv siyahı HadithBody-də sonra / lazım olanda yüklənir.
  if (!landing) { if (!peekHadithData(dl)) readHadithHead(dl) } // SPA keçidi: köhnə səhifə baş gələnə qədər qalır (startTransition)
  else loadHadithHead(dl).catch(() => {}) // açılış: yükləməni dərhal başlat (siyahı aşağıda gözləyir)
  return (
    <>
      <HadithHero lang={lang} />
      <Suspense fallback={<HadithBodyWait />}>
        <HadithBody setPage={setPage} />
      </Suspense>
    </>
  )
}

function HadithBody({ setPage }) {
  const { lang, siteLang } = useLang()
  const t = pickUi(T, lang)?.hadith || T.az.hadith
  const cats = CATS_MAP[lang] || CATS_EN
  // Cari dilin hədisləri (hazır deyilsə Suspense gözləyir — bax utils/hadithData.js); trLang — tərcümənin dili
  const trLang = hadithLangOf(siteLang || lang)
  // ── PERFORMANS (2026-12-22): "baş" rejimi (partial) ──
  // Bütöv siyahı hələ yoxdursa ilk ekran onun BAŞI ilə çəkilir: ilk 24 hədis (= ilk partiya, BATCH), ümumi say,
  // alias cədvəli və hər hədisin qısa xülasəsi (stat: id, mənbə, dərəcə — diaqram və sevimlilərin sayı üçün);
  // /hadith/<id>-də həmçinin həmin hədisin hissəsi (focusRows). Ekran bütöv siyahı ilə çəkilənlə EYNİDİR.
  // Bütöv siyahı boş vaxtda (whenIdle) yüklənir; ondan əvvəl süzgəc / axtarış / "Sevimlilər" / növbəti partiya
  // istənərsə, gecikdirilmiş (useDeferredValue / startTransition) render onu gözləyir — köhnə ekran qalır, sonra nəticə.
  const routeLoc = useLocation()
  const focusId = parsePath(routeLoc.pathname).param
  const [, bump] = useReducer(x => x + 1, 0)
  const full = peekHadithData(trLang)
  const head = full ? null : readHadithHead(trLang)
  const focusRows = full || focusId == null ? null : readHadithFocus(trLang, focusId)
  const partial = !full
  const hadithData = full || head
  useEffect(() => {
    if (!partial) return undefined
    let alive = true
    whenIdle().then(() => prefetchHadithData(trLang)).then(() => { if (alive) bump() }, () => { /* lazım olanda yenidən cəhd */ })
    return () => { alive = false }
  }, [partial, trLang])
  // Kateqoriya İNDEKSLƏ saxlanılır: əvvəl adla idi və dil dəyişəndə ("Namaz" →
  // "Prayer") heç bir çip seçilmiş görünmürdü. Filtrlər sessionStorage-də —
  // geri qayıdanda (useInfiniteList-in mövqe yaddaşı ilə birlikdə) bərpa olunur.
  const [catIdx,  setCatIdx]  = useSessionState('hadith:cat', 0)
  const [search,  setSearch]  = useSessionState('hadith:q', '')
  // Dərəcə filtri: all | ok | weak | none (Quran ayələri yalnız "all"da)
  const [gradeF, setGradeF] = useSessionState('hadith:grade', 'all')
  const query = useDebounced(search, 180)
  // Sevimlilər id ilə saxlanılır. Təkrar (atılmış) hədisin id-si
  // saxlanılan surətin id-sinə köçürülür — köhnə sevimli itməsin.
  const [favs,    setFavs]    = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('hadith_favs'))
      if (!Array.isArray(saved)) return []
      const aliases = hadithData.aliases
      return [...new Set(saved.map(id => (aliases.has(id) ? aliases.get(id) : id)))]
    } catch { return [] }
  })
  const [showFavs, setShowFavs] = useSessionState('hadith:fav', false)
  const [customHadiths, setCustomHadiths] = useState([])
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef(null)
  useEffect(() => () => clearTimeout(copiedTimer.current), [])
  const u = pickUi(UI_LABELS, lang, 'en')

  useEffect(() => {
    try { localStorage.setItem('hadith_favs', JSON.stringify(favs)) } catch { /* yaddaş bağlıdır */ }
  }, [favs])

  // Admin hədisləri (server/content.js → /api/content/hadiths).
  // PERFORMANS: adminContent statik import
  // edilmir — "load"-dan sonra, boş vaxtda yüklənir (utils/idle.js). Əvvəl
  // /hadith-in kritik yolunda idi; admin hədisləri onsuz da şəbəkədən sonra
  // gəlirdi və siyahının əvvəlinə əlavə olunurdu (davranış eynidir).
  useEffect(() => {
    let unsubscribe = null
    let alive = true
    whenIdle()
      .then(() => import('../data/adminContent'))
      .then(({ subscribeToHadiths }) => {
        if (alive) unsubscribe = subscribeToHadiths((items) => setCustomHadiths(items))
      })
      .catch(() => { /* chunk yüklənmədi — yalnız yerli hədislər */ })
    return () => { alive = false; unsubscribe?.() }
  }, [])

  // Yerli hədislərin birləşmə açarları (utils/hadithData.js → loadHadithKeys):
  // yalnız serverdən admin hədisi gələndə yüklənir (~31 KB gzip) — admin
  // hədisi yoxdursa heç vaxt. Yüklənə bilməsə, admin hədisləri birləşməsiz
  // göstərilir (itmir).
  const [staticKeysOf, setStaticKeysOf] = useState(null)
  const needKeys = customHadiths.length > 0 && !staticKeysOf
  // Baş rejimində admin hədisləri birləşdirilmir: birləşmə bütöv yerli siyahı ilə aparılmalıdır (bütöv gələndə görünür)
  const keysOf0 = partial ? null : staticKeysOf
  useEffect(() => {
    if (!needKeys) return undefined
    let alive = true
    loadHadithKeys().then(
      (fn) => { if (alive) setStaticKeysOf(() => fn) },
      () => { if (alive) setStaticKeysOf(() => () => []) },
    )
    return () => { alive = false }
  }, [needKeys])

  // Set: 1445 kartın hər biri üçün massivdə axtarış etməyək
  const favSet = useMemo(() => new Set(favs), [favs])
  const isFav = useCallback((h) => idsOf(h).some(id => favSet.has(id)), [favSet])

  // Sevimli — əsas keçid: telefonda yüngül titrəmə ilə "hiss" olunur.
  // Sabit callback (memo kartlar yenidən render olunmasın)
  const toggleFav = useCallback((h) => {
    haptic()
    const ids = idsOf(h)
    setFavs(f => (ids.some(id => f.includes(id)) ? f.filter(x => !ids.includes(x)) : [...f, h.id]))
  }, [])

  const shareHadith = useCallback(async (hadith) => {
    // Ərəbcədə "tərcümə" elə ərəb mətnidir — iki dəfə yazılmasın
    // Tərcümə (HadeethEnc) istinadı ilə birlikdə paylaşılır — şərt: mənbə aydın göstərilsin
    const credit = !hadith._custom && hadith.he ? `\n${pickUi(HE_CREDIT, lang, 'en').by} — ${heUrl(trLang, hadith.he)}` : ''
    // AI tərcüməsi (HE yoxdursa) — etiket sətri ilə
    const ai = !hadith._custom && lang !== 'ar' ? hadithTr(hadith, lang, trLang) : null
    const body = ai?.kind === 'mt' ? `${mtWithLabel(ai)}\n\n`
      : hadith.text && hadith.text !== hadith.ar ? `${hadith.text}${credit}\n\n` : ''
    // Paylaşılan ərəbcə — matn (shortMatn: isnadsız, şərhsiz, dırnaq işarəsiz); admin hədisi — öz mətni
    const ar = hadith._custom ? hadith.ar : shortMatn(hadith)
    const text = `${ar}\n\n${body}— ${localizeSource(hadith.source, lang)}\n\n${brandName(lang)} — muslims.cc`
    // alert() əvəzinə sakit bildiriş (2 san.) — axını kəsmir
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        clearTimeout(copiedTimer.current)
        copiedTimer.current = setTimeout(() => setCopied(false), 2000)
      } catch { /* panoya yazmaq bağlıdır */ }
    }
    if (navigator.share) {
      // İstifadəçi pəncərəni bağlayıbsa (AbortError) — heç nə; paylaşma
      // bağlıdırsa (NotAllowedError, iframe) — panoya köçür
      try { await navigator.share({ text }) } catch (e) { if (e?.name !== 'AbortError') await copy() }
    } else {
      await copy()
    }
  }, [lang, trLang])

  // Admin hədislərini uyğun formata çevirək
  const customForLang = useMemo(() => {
    return customHadiths.map(h => ({
      id: h.id,
      ar: h.ar || '',
      // Tərcümə yalnız cari dildə — başqa dilə (ingiliscə daxil) düşmür
      text: pickLang(h.text, lang),
      source: h.source || '',
      cat: h.category || 'general',
      _az: h.text?.az || '',
      _custom: true,
      ...gradeOf({ source: h.source || '' }),
    }))
      // Cari dildə tərcüməsi olmayan admin hədisi bu dildə göstərilmir
      .filter(h => h.text || (lang === 'ar' && h.ar))
  }, [customHadiths, lang])

  // Yerli siyahı təkrarsız (utils/uniqueHadiths): 2000 qeyddə eyni hədis
  // bir neçə id ilə təkrarlanır — hər hədis bir dəfə göstərilir
  // (build zamanı hesablanıb: uniqueHadithsFor(HADITHS, lang) ilə eyni siyahı)
  const staticList = useMemo(() => (focusRows ? hadithData.list.concat(focusRows) : hadithData.list), [hadithData, focusRows])

  // Admin hədislərini əvvəl göstər. Admin paneli yerli hədisləri
  // serverə "toxum" kimi köçürə bilir — belə surət yerli hədislə bir
  // kart olur (eyni qayda: ərəb mətni / Azərbaycanca tərcümə). Admin mətni
  // üstündür, boş sahələr yerli nüsxədən doldurulur; kateqoriya yerli
  // nüsxədən götürülür (admin panelində kateqoriyalar daha azdır).
  const list = useMemo(() => {
    // Açarlar hələ yüklənməyibsə admin hədisləri bir anlıq gözləyir (yerli
    // nüsxə ilə birləşmədən ikinci kart kimi görünməsinlər)
    const all = [...(keysOf0 ? customForLang : []), ...staticList].map(h => ({ ...h, _ids: [h.id] }))
    // Açarlar həşlənmiş formadadır (hər iki tərəf eyni hashKey ilə) — müqayisə eynidir
    const keysOf = (h) => (h._custom ? customHadithKeyHashes(h.ar, h._az, h.source) : (keysOf0 ? keysOf0(h.id) : []))
    return dedupeList(all, keysOf, {
      onDuplicate: (kept, dup) => {
        kept._ids.push(dup.id)
        if (!kept.text && dup.text) kept.text = dup.text
        if (!kept.source && dup.source) kept.source = dup.source
        if (kept._custom && !dup._custom && dup.cat) kept.cat = dup.cat
        // Yerli surətin dərəcəsi (sünən hökmləri build zamanı) admin kartına keçir
        if (kept._custom && !dup._custom && dup.g) { kept.g = dup.g; kept.gb = dup.gb; kept.ga = dup.ga }
      },
    }).items
  }, [customForLang, staticList, keysOf0])

  // Axtarış indeksi — hər hədis üçün bir dəfə (hər hərfdə yenidən yox).
  // Mənbə həm orijinal ("Buxari"), həm cari dildəki yazılışla ("Bukhari") tapılır.
  const index = useMemo(() => list.map(h => ({
    hay: fold(`${h.text || ''}\n${typeof h.mt === 'string' ? h.mt : ''}\n${h.source || ''}\n${localizeSource(h.source, lang)}`),
    ar: foldAr(h.ar),
  })), [list, lang])

  // Sevimlilər filtri yalnız açıq olanda favSet-dən asılıdır — əks halda
  // ürəyə basmaq bütün siyahını yenidən süzdürməsin
  const safeCat = catIdx > 0 && catIdx < cats.length ? catIdx : 0
  // INP: çip / dərəcə / "Sevimlilər" dəyişəndə siyahı (açar dəyişir → bütün kartlar yenidən qurulur,
  // CPU ×4-də ~0.4–1 s) gecikdirilmiş dəyərlə ayrıca, kəsilə bilən render-də qurulur — çipin özü dərhal
  const dCat = useDeferredValue(safeCat)
  const dShowFavs = useDeferredValue(showFavs)
  const dGradeF = useDeferredValue(gradeF)
  // Baş rejimində axtarış da gecikdirilmiş dəyərlə: təcili render baş siyahısını süzməsin (yarımçıq nəticə görünməsin)
  const dQuery = useDeferredValue(query)
  const q0 = partial ? dQuery : query
  const favFilter = dShowFavs ? favSet : null
  const filterBy = useCallback((cat, favs, grade) => {
    const q = fold(q0.trim())
    const qa = foldAr(q0.trim())
    const enCat = cat > 0 ? CATS_EN[cat].toLowerCase() : null
    return list.filter((h, i) => {
      if (favs && !idsOf(h).some(id => favs.has(id))) return false
      if (enCat && String(h.cat || '').toLowerCase() !== enCat) return false
      if (grade !== 'all' && gradeGroup(h.g) !== grade) return false
      return !q || index[i].hay.includes(q) || (qa && index[i].ar.includes(qa))
    })
  }, [list, index, q0])
  const filtered = useMemo(() => filterBy(dCat, favFilter, dGradeF), [filterBy, dCat, favFilter, dGradeF])

  // Sevimlilər çipindəki say — yalnız siyahıda həqiqətən olan hədislər
  // (baş rejimində — bütün siyahının id-ləri ilə: admin hədisləri hələ birləşdirilməyib, hər sətrin id-si bir dənədir)
  const favCount = useMemo(() => (partial ? head.stat.reduce((n, s) => n + (favSet.has(s.id) ? 1 : 0), 0) : list.filter(isFav).length), [partial, head, favSet, list, isFav])

  // Telefonda çip zolağı yapışqandır (sticky) — onun altı; kompüterdə başlıq.
  const countRef = useRef(null)
  const barRef = useRef(null)

  // Sonsuz sürüşmə: filtr/axtarış/dil/"Sevimlilər" dəyişəndə siyahı əvvəldən
  // başlayır və (siyahının ortasında idisə) nəticələrin əvvəlinə qalxır
  const inf = useInfiniteList({
    total: partial ? head.total : filtered.length,
    batch: BATCH,
    resetKey: `${lang}|${dCat}|${dShowFavs ? 1 : 0}|${dGradeF}|${q0.trim()}`,
    storageKey: 'hadith',
    onReset: () => {
      const el = countRef.current
      if (!el) return
      const bar = barRef.current
      const sticky = bar && getComputedStyle(bar).position === 'sticky'
      const limit = sticky ? bar.getBoundingClientRect().bottom : 80
      // html-in scroll-padding-top-u / scroll-margin sabit başlığı nəzərə alır
      if (el.getBoundingClientRect().top < limit) el.scrollIntoView({ block: 'start' })
      // Yavaş cihazda yuxarıdakı bölmələr (content-visibility, qrafiklər) sürüşmədən
      // SONRA real hündürlüyünü alır və sayğacı ekrandan aşağı itələyir — bir neçə
      // kadr ərzində yoxla, yerindən çıxıbsa yenidən düzlə.
      let tries = 0
      const fix = () => {
        const r = el.getBoundingClientRect()
        if (r.top < limit || r.top > window.innerHeight - 40) el.scrollIntoView({ block: 'start' })
        if (++tries < 6) setTimeout(fix, 120)
      }
      requestAnimationFrame(fix)
    },
  })
  // Baş kifayət etmir (süzgəc, axtarış, "Sevimlilər", növbəti partiya və ya bərpa olunan vəziyyət) — bütöv siyahını
  // gözlə. Şərt yalnız gecikdirilmiş dəyərlərdən və keçidlə (startTransition) artan saydan asılıdır: React köhnə
  // ekranı saxlayır (Suspense fallback göstərmir); yalnız açılışda bərpa olunan vəziyyət spinner göstərir (əvvəlki kimi).
  if (partial && (dCat !== 0 || dShowFavs || dGradeF !== 'all' || q0.trim() !== '' || inf.count > head.list.length)) {
    useHadithData(trLang) // eslint-disable-line react-hooks/rules-of-hooks -- hook deyil: hazır deyilsə vəd atır (Suspense)
  }
  const visible = filtered.slice(0, inf.count)
  // Tam mətn pəncərəsi: əvvəlki/növbəti — görünən siyahıda tam mətni olanlar
  const [fullId, setFullId] = useState(null)
  const openFull = useCallback((id) => {
    setFullId(id)
    recordHadithRead({ src: 'site', id, lang })   // "Davam et" kartı
  }, [lang])
  const fullNav = useMemo(() => visible.map(siteIdOf).filter(id => id != null && hasFull(id)), [visible])
  const fullIdx = fullNav.indexOf(fullId)
  // v6.9: sevimliləri əzbərləmə (Leitner) — yalnız "Sevimlilər" görünəndə
  const [memOpen, setMemOpen] = useState(false)
  const favItems = useMemo(() => (showFavs && !partial ? list.filter(isFav) : []), [showFavs, partial, list, isFav])
  // Hər renderdə (pəncərə bağlananda yenilənsin) — yalnız sevimlilər görünəndə
  const memStat = favItems.length ? memorizeStatus(favItems.map(h => h.id), lang) : null
  // v6.8: /hadith/<id> — həmin hədis siyahının üstündə ayrıca (statik SEO səhifəsi ilə eyni məzmun)
  // 2026-12-24: siyahıda yalnız tərcüməsi olan hədislər var (utils/hadithData.js); birbaşa keçidlə açılan tərcüməsiz
  // hədis bütöv məlumatın süzgəcsiz siyahısından (all) tapılır — paylaşılmış keçid qırılmasın
  const focus = useMemo(() => {
    if (!focusId) return null
    const hit = (h) => idsOf(h).some(id => String(id) === String(focusId))
    const inList = list.find(hit)
    if (inList || !full?.all) return inList || null
    const a = full.aliases
    const root = [focusId, Number(focusId)].map(k => (a.has(k) ? a.get(k) : null)).find(x => x != null) ?? focusId
    return full.all.find(h => String(h.id) === String(root)) || null
  }, [focusId, list, full])
  const focusSid = focus ? (siteIdOf(focus) ?? focus.id) : null
  useEffect(() => { if (focusSid != null) recordHadithRead({ src: 'site', id: focusSid, lang }) }, [focusSid, lang])
  // Səhifə daxilində /hadith/<id> dəyişəndə (və ya "Bütün hədislər" ilə fokus kartı bağlananda) fokus itibsə:
  // yeni fokus kartına, kart yoxdursa — səhifənin başlığına. İlk açılışda heç nə edilmir.
  const focusRef = useRef(null)
  const prevFocusSid = useRef(focusSid)
  useEffect(() => {
    if (prevFocusSid.current === focusSid) return
    prevFocusSid.current = focusSid
    refocus(() => focusRef.current || document.getElementById(HADITH_H1_ID), { onlyIfLost: true })
  }, [focusSid])

  // Təsadüfi hədis: süzülmüş siyahıdan (Quran ayəsi yox, zəif — yalnız "Zəif" süzgəcində), ardıcıl
  // təkrarsız. 2026-12-10: əvvəl /hadith/<id>-ə keçib aşağıdakı fokus kartına SÜRÜŞÜRDÜ — oxucu yerini
  // itirirdi. İndi hədis düymənin altında, yerində göstərilir; düymə yerində qalır və «Başqa təsadüfi
  // hədis» olur — ardıcıl oxumaq üçün tərpənmək lazım deyil. Düymənin yuxarısında heç nə dəyişmir
  // (layout shift yox); fokus düymədə qalır; yeni hədis ekran oxuyucusuna nəzakətlə (polite) elan olunur.
  const lastRandomRef = useRef(null)
  const randomBtnRef = useRef(null)
  const searchRef = useRef(null)
  const favChipRef = useRef(null)
  const [rollKey, setRollKey] = useState(0)
  const [randomId, setRandomId] = useState(null)
  const ru = pickUi(RANDOM_T, lang, 'en')
  const randomHadith = useMemo(() => (randomId == null ? null : list.find(h => String(pageIdOf(h)) === String(randomId)) || null), [randomId, list])
  const showRandom = useCallback(() => {
    // Siyahı hələ köhnə (gecikdirilmiş) süzgəclə qurulubsa — cari süzgəclə hesabla
    const fresh = dCat === safeCat && dShowFavs === showFavs && dGradeF === gradeF
      ? filtered : filterBy(safeCat, showFavs ? favSet : null, gradeF)
    const pool = randomHadithPool(fresh, list, { allowWeak: gradeF === 'weak', idOf: pageIdOf, groupOf: gradeGroup })
    const id = pickRandomId(pool, lastRandomRef.current ?? focusSid)
    if (id == null) return
    haptic(6)
    lastRandomRef.current = id
    setRollKey(k => k + 1)
    setRandomId(id)
  }, [filtered, filterBy, dCat, safeCat, dShowFavs, showFavs, dGradeF, gradeF, favSet, list, focusSid])
  // Baş rejimində təsadüfi hədis bütöv siyahıdan seçilməlidir — basılıbsa, bütöv gələn kimi göstərilir
  const [wantRandom, setWantRandom] = useState(false)
  const onRandom = useCallback(() => {
    if (!partial) { showRandom(); return }
    setWantRandom(true)
    prefetchHadithData(trLang).then(() => bump(), () => setWantRandom(false))
  }, [partial, showRandom, trLang])
  useEffect(() => {
    if (wantRandom && !partial) { setWantRandom(false); showRandom() }
  }, [wantRandom, partial, showRandom])
  const randomSaid = randomHadith
    ? `${ru.said(pageIdOf(randomHadith))}. ${sayFirst(lang === 'ar' || !randomHadith.text ? shortMatn(randomHadith) : randomHadith.text)}`
    : ''

  const countText = hadithCount(partial ? head.total : filtered.length, lang)

  return (
    <>
      <HadithAbout u={u} lang={lang} list={partial ? head.stat : staticList} />

      <DeferRender height="700px" idle={false} rootMargin="300px 0px">
        <Suspense fallback={<div style={{ minHeight: 700 }} />}>
          {/* Qalaktika bütöv siyahı ilə çəkilir — baş rejimində eyni yer tutucu (CLS yox), bütöv gələndə qalaktika */}
          {partial ? <GalaxyWait lang={trLang} onReady={bump} /> : <HadithGalaxy list={staticList} cats={cats} catsEn={CATS_EN} lang={lang} sourceOf={(s) => localizeSource(s, lang)}
            onPickCat={(i) => { setCatIdx(i); setShowFavs(false); requestAnimationFrame(() => barRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }} />}
        </Suspense>
      </DeferRender>

      <div className="hadith-page ui-section ui-section--tight">
        <div className="ui-container">
          <div className="hadith-random">
            <div className="hadith-random__bar">
              <button type="button" ref={randomBtnRef} className="ui-btn ui-btn--secondary hadith-random__btn" data-testid="hadith-random"
                aria-label={randomHadith ? ru.nextAria : ru.aria} aria-controls={randomHadith ? 'hadith-random-card' : undefined} onClick={onRandom}>
                <span key={rollKey} className={`hadith-random__die${rollKey ? ' is-rolling' : ''}`} aria-hidden="true"><Icon name="dice" size={20} /></span>
                <span>{randomHadith ? ru.next : ru.btn}</span>
              </button>
              {randomHadith && (
                <button type="button" className="ui-icon-btn hadith-random__close" data-testid="hadith-random-close"
                  aria-label={ru.close} title={ru.close} onClick={() => { setRandomId(null); refocus(() => randomBtnRef.current) }}>
                  <Icon name="close" size={18} />
                </button>
              )}
            </div>
            {randomHadith && (
              <section className="hadith-random__card" id="hadith-random-card" data-testid="hadith-random-card" aria-label={ru.region}>
                <HadithCard key={randomId} hadith={randomHadith} lang={lang} trLang={trLang} index={0} displayNum={pageIdOf(randomHadith)}
                  isFav={isFav(randomHadith)} onToggleFav={toggleFav} onShare={shareHadith} onOpenFull={openFull} />
              </section>
            )}
            <p className="ui-sr-only" aria-live="polite" data-testid="hadith-random-live">{randomSaid}</p>
          </div>
          <div className="hadith-search">
            <Icon name="search" size={19} className="hadith-search__icon" />
            <input ref={searchRef} className="ui-input hadith-search__input" type="search" placeholder={t.searchPh}
              aria-label={t.searchPh} enterKeyHint="search"
              value={search} onChange={e => setSearch(e.target.value)} />
            {search && (
              <button type="button" className="ui-icon-btn hadith-search__clear" onClick={() => { setSearch(''); refocus(() => searchRef.current) }}
                aria-label={u.clear} title={u.clear}>
                <Icon name="close" size={16} />
              </button>
            )}
          </div>

          {/* Telefonda bu zolaq başlığın altında yapışır (şüşə fon) */}
          <div className="hadith-filterbar" ref={barRef}>
            <div className="hadith-chips" role="group" aria-label={pickUi(CATS_LABEL, lang, 'en')} data-reveal="stagger-fade">
              <button type="button" ref={favChipRef} className="ui-chip hadith-chip-fav"
                aria-pressed={showFavs}
                onClick={() => setShowFavs(f => !f)}>
                <HeartIcon filled={showFavs} />
                {pickUi(FAV_LABELS, lang, 'en')}
                {favCount > 0 && <span className="hadith-chip-count ui-num">{favCount}</span>}
              </button>
              <span className="hadith-chips__sep" aria-hidden="true" />
              {cats.map((c, i) => (
                <button type="button" key={c} className="ui-chip"
                  aria-pressed={safeCat === i && !showFavs}
                  onClick={() => { setCatIdx(i); setShowFavs(false) }}>{c}</button>
              ))}
            </div>
          </div>

          <div className="hadith-countrow" ref={countRef}>
            <p className="hadith-count ui-num" aria-live="polite">{countText}</p>
            <LayoutFeatures><LayoutGroup id="hadith-gradef">
            <div className="hadith-gradef" role="group" aria-label={pickUi(GRADE_UI, lang, 'en').filter} data-wow-off="">
              {['all', 'ok', 'weak', 'none'].map(k => (
                <button type="button" key={k} className="hadith-gradef__btn" aria-pressed={gradeF === k} data-tone={k}
                  onClick={() => { haptic(4); setGradeF(k) }}>
                  {gradeF === k && <m.span layoutId="hadith-gradef-ind" className="hadith-gradef__ind" transition={SPRING.snappy} aria-hidden="true" />}
                  {k !== 'all' && <span className="hadith-gradef__dot" aria-hidden="true" />}
                  <span className="hadith-gradef__t">{pickUi(GRADE_UI, lang, 'en')[k]}</span>
                </button>
              ))}
            </div>
            </LayoutGroup></LayoutFeatures>
          </div>

          {/* Açar filtr dəyişəndə siyahını yenidən qurur — kartlar yenidən
              növbə ilə görünür (siyahı keçidi). Axtarış açara daxil deyil:
              hər hərfdə bütün kartlar yenidən oynamasın. */}
          {focus && (
            <div className="hadith-focus" data-testid="hadith-focus" ref={focusRef} tabIndex={-1}>
              <HadithCard hadith={focus} lang={lang} trLang={trLang} index={0} displayNum={siteIdOf(focus) ?? focus.id} isFav={isFav(focus)} onToggleFav={toggleFav} onShare={shareHadith} onOpenFull={openFull} />
              <a className="ui-link hadith-focus__all" href={pathFor('hadith', lang)} onClick={(e) => { if (isPlainClick(e) && setPage) { e.preventDefault(); setPage('hadith') } }}>
                {pickUi(FOCUS_ALL, lang)} <Icon name="arrow" size={14} className="ui-link__arrow ui-flip-rtl" />
              </a>
            </div>
          )}
          {memStat && (
            <div className="hadith-mem-bar" data-testid="hadith-mem-bar">
              <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setMemOpen(true)}>
                <Icon name="hifz" className="ui-btn__icon" /> {pickUi(MEM_T, lang, 'en').btn}
              </button>
              <span className="hadith-mem-bar__t ui-num">{memStat.label}</span>
            </div>
          )}
          <HadithMemorize open={memOpen} onClose={() => setMemOpen(false)} items={favItems} lang={lang} />
          <div className="hadiths-list" key={`${dCat}|${dShowFavs}|${dGradeF}`}>
            {visible.length === 0
              ? (
                <div className="ui-card ui-card--sunken hadith-empty" data-reveal="scale">
                  {/* Sevimlilər boşdur — həndəsi illüstrasiya; axtarışın nəticəsi yoxdursa — sadə ikon */}
                  {dShowFavs && !search ? <EmptyArt icon="hadith" /> : (
                    <span className="ui-icon-tile ui-icon-tile--lg ui-icon-tile--neutral">
                      {dShowFavs ? <HeartIcon /> : <Icon name="hadith" />}
                    </span>
                  )}
                  <p className="hadith-empty__title">{t.noResult}</p>
                  {dShowFavs && !search && <p className="hadith-empty__text">{u.favEmpty}</p>}
                  {dShowFavs && !search && (
                    <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => { setShowFavs(false); refocus(() => favChipRef.current) }}>
                      <Icon name="hadith" className="ui-btn__icon" /> {u.all}
                    </button>
                  )}
                  {search && (
                    <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => { setSearch(''); refocus(() => searchRef.current) }}>
                      <Icon name="close" className="ui-btn__icon" /> {u.clear}
                    </button>
                  )}
                </div>
              )
              : visible.map((h, i) => (
                  <HadithCard
                    key={h.id}
                    hadith={h}
                    lang={lang}
                    trLang={trLang}
                    index={i}
                    displayNum={i + 1}
                    isFav={isFav(h)}
                    onToggleFav={toggleFav}
                    onShare={shareHadith}
                    onOpenFull={openFull}
                  />
                ))
            }
          </div>

          <HadithFullDialog id={fullId} lang={lang} trLang={trLang} onClose={() => setFullId(null)}
            onPrev={fullIdx > 0 ? () => openFull(fullNav[fullIdx - 1]) : undefined}
            onNext={fullIdx >= 0 && fullIdx < fullNav.length - 1 ? () => openFull(fullNav[fullIdx + 1]) : undefined}
            position={fullIdx >= 0 ? `${fullIdx + 1} / ${fullNav.length}` : null} />

          {/* Sonsuz sürüşmə: altda skeleton + "Daha çox göstər", sonda "Hamısı göstərildi" */}
          <ListMore {...inf} endText={countText} minForEnd={BATCH} skeleton={
            <>
              <div className="ui-card hadith-card hadith-skel">
                <span className="ui-skeleton ui-skeleton--text" style={{ '--w': '22%' }} />
                <span className="ui-skeleton ui-skeleton--text hadith-skel__ar" style={{ '--w': '92%' }} />
                <span className="ui-skeleton ui-skeleton--text hadith-skel__ar" style={{ '--w': '70%' }} />
                <span className="ui-skeleton ui-skeleton--text" style={{ '--w': '85%' }} />
                <span className="ui-skeleton ui-skeleton--text" style={{ '--w': '40%' }} />
              </div>
            </>
          } />
        </div>
      </div>

      <BackToTop />

      {/* "Kopyalandı" bildirişi (navigator.share olmayan brauzerlər).
          <body>-yə portal: <main>-in keçid animasiyası (fill: both, transform)
          position: fixed-i özünə bağlayırdı — bildiriş ekranın yox, səhifənin
          altında (~4500px aşağıda) çıxırdı və görünmürdü. */}
      {createPortal(
        <div className={`hadith-toast${copied ? ' is-on' : ''}`} role="status" aria-live="polite">
          {copied && <><Icon name="check" size={18} /> {u.copied}</>}
        </div>,
        document.body
      )}
    </>
  )
}