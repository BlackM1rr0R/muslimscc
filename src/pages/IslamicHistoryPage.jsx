import { useState, useRef, useMemo, useEffect, lazy, Suspense } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import Icon from '../components/Icon'
import ReaderDialog from '../components/reader/ReaderDialog'
import '../styles/IslamicHistoryPage.css'
// Yer fotoları (Wikimedia Commons) və siyər xəritələri (öz SVG) — canlı təsvir yoxdur
import PlacePhoto from '../components/media/PlacePhoto'
import { HijraJourney, SirahMap, SpreadMap } from '../components/media/SiraMaps'
import RelatedLinks from '../components/media/RelatedLinks'
// Canlı yayılma xəritəsi (d3-geo + sahil xətləri) — ayrıca yüklənir; o vaxta qədər statik sxem
const SpreadTimeline = lazy(() => import('../components/media/SpreadTimeline'))
const IslamicScience = lazy(() => import('../components/IslamicScience'))
const IsraJourney = lazy(() => import('../components/IsraJourney'))
const Astrolabe = lazy(() => import('../components/Astrolabe'))
const ElephantClock = lazy(() => import('../components/ElephantClock'))
const NumeralsJourney = lazy(() => import('../components/NumeralsJourney'))
const IdrisiWorld = lazy(() => import('../components/IdrisiWorld'))
const ArchBuilder = lazy(() => import('../components/ArchBuilder'))
const MoonCraters = lazy(() => import('../components/MoonCraters'))
const HijraWalk = lazy(() => import('../components/HijraWalk'))
const MuslimAtlas = lazy(() => import('../components/MuslimAtlas'))
const ProphetLetters = lazy(() => import('../components/ProphetLetters'))
const IbnBattutaJourney = lazy(() => import('../components/IbnBattutaJourney'))
// v5.9: Hicrət yolu 3D (three.js — ayrıca chunk, bölməyə yaxınlaşanda)
const HijraJourney3D = lazy(() => import('../components/media/HijraJourney3D'))
// v5.9: Quranda adı keçən yerlər xəritəsi (peyğəmbərlər bölməsində)
const ProphetPlacesMap = lazy(() => import('../components/media/ProphetPlacesMap'))
const ProphetTree = lazy(() => import('../components/ProphetTree'))
const SeerahTunnel3D = lazy(() => import('../components/media/SeerahTunnel3D'))
import DeferRender from '../components/DeferRender'
import { PLACE_PHOTOS } from '../data/placeImages'
// Məlumat — src/data/islamicHistory.js (peyğəmbərlər, hadisələr, dövrlər)
import { prophetIdOf, parseProphetHash } from '../data/prophetIds'
import { navLabel } from '../data/navigation'
import { pathFor } from '../seo/routes'
import { PROPHETS, EVENTS, EVENTS_SORTED, HISTORY_ERAS, eraOfEvent, eventYear, ULUL_AZM } from '../data/islamicHistory'
import HistoryNumbers from '../components/numbers/HistoryNumbers'
import { pickUi } from '../utils/uiText'
import { Stagger, StaggerItem } from '../motion/Stagger'
import Swap from '../components/pagefx/Swap'
// Ülul-əzm orbiti — ağır deyil, amma yalnız Peyğəmbərlər bölməsində lazımdır (tənbəl)
const OrbitalTimeline = lazy(() => import('../motion/OrbitalTimeline'))

/* ══════════════════════════════════════════════════════════════════
   İSLAMİ TARİX — dizayn v3
   Hero (split: mətn + Quba fotosu) → bölmə seçimi (Peyğəmbərlər /
   Tarixi hadisələr) →
     • Peyğəmbərlər: "ülul-əzm" qeydi + nömrəli kart şəbəkəsi
     • Hadisələr: dövr lenti (filtr) + dövrlərə bölünmüş zaman xətti
   → Xəritələr və yerlər (həmişə görünür) → Əlaqəli bölmələr.
   Əsas fakt / Quran istinadı <details> içindədir — səhifə yorucu olmasın.
   ══════════════════════════════════════════════════════════════════ */

// Hadisə → yer fotosu (yalnız hadisənin baş verdiyi məlum yer)
const EVENT_PHOTO = {
  'First Revelation': 'jabal-an-nur',
  'Isra and Miraj': 'al-aqsa',
  'Hijra to Medina': 'jabal-thawr',
  'Battle of Badr': 'badr',
  'Battle of Uhud': 'uhud',
  'Conquest of Mecca': 'masjid-al-haram',
  "Farewell Hajj & Prophet's Passing": 'mina',
}
// "Xəritələr və yerlər" bölməsi (5 dil)
// v7.2: xəritələr bölməsi iki sekməyə bölünür — telefonda uzun səhifə qısalır, ağır bölmələr yalnız seçiləndə
const MAP_TABS = {
  az: { journeys: 'Səfərlər və xəritələr', science: 'Elm və ixtiralar', label: 'Bölmə' },
  en: { journeys: 'Journeys & maps', science: 'Science & inventions', label: 'Section' },
  ru: { journeys: 'Путешествия и карты', science: 'Наука и изобретения', label: 'Раздел' },
  tr: { journeys: 'Yolculuklar ve haritalar', science: 'Bilim ve icatlar', label: 'Bölüm' },
  ar: { journeys: 'الرحلات والخرائط', science: 'العلوم والاختراعات', label: 'القسم' },
}

const MAPS_L = {
  az: { eyebrow: 'Xəritələr', title: 'Siyərin coğrafiyası', lead: 'Hicrət yolu, döyüşlərin yerləri və İslamın yayılması — sxematik xəritələrdə.', places: 'Siyər yerləri' },
  en: { eyebrow: 'Maps', title: 'The geography of the Sirah', lead: 'The route of the Hijrah, the sites of the battles and the spread of Islam — on schematic maps.', places: 'Places of the Sirah' },
  ru: { eyebrow: 'Карты', title: 'География сиры', lead: 'Путь хиджры, места сражений и распространение ислама — на схематичных картах.', places: 'Места сиры' },
  ar: { eyebrow: 'خرائط', title: 'جغرافيا السيرة', lead: 'طريق الهجرة ومواضع الغزوات وانتشار الإسلام — في خرائط تخطيطية.', places: 'أماكن من السيرة' },
  tr: { eyebrow: 'Haritalar', title: 'Siyerin coğrafyası', lead: 'Hicret yolu, savaşların yerleri ve İslam’ın yayılışı — şematik haritalarda.', places: 'Siyer mekânları' },
}

/* ── Etiketlər ── */
const LABELS = {
  az: {
    eyebrow: 'Hədis və bilik', sections: 'Bölmələr', title: 'İslami tarix',
    subtitle: 'Quranda adı keçən 25 peyğəmbər və vəhydən bu günə İslam tarixinin mühüm hadisələri — bir zaman xəttində.',
    how: 'Bölməni seçin. Hadisələrdə dövr lentinə toxunaraq yalnız o dövrü göstərin; hər kartda «Əsas fakt» açılır.',
    prophets: 'Peyğəmbərlər', events: 'Tarixi hadisələr', eras: 'dövr', maps: 'xəritə',
    keyFact: 'Əsas fakt', quranRef: 'Quran istinadı', more: 'Əsas fakt və istinad',
    prophetsTitle: 'Quranda adı keçən peyğəmbərlər', prophetsLead: 'Adəmdən (ə.s.) Muhəmmədə ﷺ qədər — Quranda adı çəkilən 25 peyğəmbər, təxmini ardıcıllıqla.',
    orbitHint: "Peyğəmbəri seçin — qısa məlumat burada açılacaq.",
    ululTitle: 'Beş böyük peyğəmbər', ululText: 'Nuh, İbrahim, Musa, İsa və Muhəmməd ﷺ — Quranda (Əhzab 33:7, Şura 42:13) adları birlikdə çəkilir; alimlər onları «ülul-əzm» (qətiyyət sahibləri, Əhqaf 46:35) adlandırır. Kartlarda qızılı nişanla göstərilib.',
    ulul: 'Ülul-əzm',
    eventsTitle: 'Dövrlər üzrə hadisələr', eventsLead: 'Dövrü seçin — zaman xətti yalnız onu göstərsin. «Bütün dövrlər» hadisələri il ardıcıllığı ilə açır.',
    allEras: 'Bütün dövrlər', eraFilter: 'Dövr', nEvents: (n) => `${n} hadisə`, now: 'bu gün',
    relEyebrow: 'Davamı', relTitle: 'Əlaqəli bölmələr',
    read: 'Ətraflı', close: 'Bağla', prev: 'Əvvəlki', next: 'Növbəti', search: 'Peyğəmbər axtar...', onlyUlul: 'Yalnız ülul-əzm', noResults: 'Nəticə tapılmadı',
  },
  en: {
    eyebrow: 'Hadith & knowledge', sections: 'Sections', title: 'Islamic History',
    subtitle: 'The 25 prophets named in the Quran and the major events of Islamic history from the first revelation to today — on one timeline.',
    how: 'Pick a section. In events, tap an era on the strip to show only that era; open “Key fact” on any card.',
    prophets: 'Prophets', events: 'Historical Events', eras: 'eras', maps: 'maps',
    keyFact: 'Key fact', quranRef: 'Quran reference', more: 'Key fact and reference',
    prophetsTitle: 'Prophets named in the Quran', prophetsLead: 'From Adam to Muhammad ﷺ — the 25 prophets named in the Quran, in approximate order.',
    orbitHint: "Pick a prophet — a short note opens here.",
    ululTitle: 'The five great prophets', ululText: 'Nuh, Ibrahim, Musa, Isa and Muhammad ﷺ are named together in the Quran (al-Ahzab 33:7, ash-Shura 42:13); the scholars call them “ulul-‘azm” (those of resolve, al-Ahqaf 46:35). They carry a gold badge on the cards.',
    ulul: 'Ulul-‘azm',
    eventsTitle: 'Events by era', eventsLead: 'Pick an era to show only it on the timeline. “All eras” lists every event in order of year.',
    allEras: 'All eras', eraFilter: 'Era', nEvents: (n) => (n === 1 ? '1 event' : `${n} events`), now: 'today',
    relEyebrow: 'Continue', relTitle: 'Related sections',
    read: 'Details', close: 'Close', prev: 'Previous', next: 'Next', search: 'Search prophets...', onlyUlul: 'Only ulul-‘azm', noResults: 'No results found',
  },
  ru: {
    eyebrow: 'Хадисы и знание', sections: 'Разделы', title: 'Исламская история',
    subtitle: '25 пророков, названных в Коране, и важнейшие события исламской истории от первого откровения до наших дней — на одной шкале времени.',
    how: 'Выберите раздел. В событиях нажмите на эпоху на ленте, чтобы показать только её; в каждой карточке раскрывается «Ключевой факт».',
    prophets: 'Пророки', events: 'Исторические события', eras: 'эпох', maps: 'карты',
    keyFact: 'Ключевой факт', quranRef: 'Ссылка на Коран', more: 'Ключевой факт и ссылка',
    prophetsTitle: 'Пророки, названные в Коране', prophetsLead: 'От Адама до Мухаммада ﷺ — 25 пророков, названных в Коране, в приблизительном порядке.',
    orbitHint: "Выберите пророка — здесь откроется краткая справка.",
    ululTitle: 'Пять великих пророков', ululText: 'Нух, Ибрахим, Муса, Иса и Мухаммад ﷺ названы в Коране вместе (аль-Ахзаб 33:7, аш-Шура 42:13); учёные называют их «улюль-‘азм» (обладатели решимости, аль-Ахкаф 46:35). На карточках они отмечены золотым знаком.',
    ulul: 'Улюль-‘азм',
    eventsTitle: 'События по эпохам', eventsLead: 'Выберите эпоху, чтобы шкала показала только её. «Все эпохи» — все события по годам.',
    allEras: 'Все эпохи', eraFilter: 'Эпоха', nEvents: (n) => `${n} ${ruPlural(n, 'событие', 'события', 'событий')}`, now: 'сегодня',
    relEyebrow: 'Дальше', relTitle: 'Связанные разделы',
    read: 'Подробнее', close: 'Закрыть', prev: 'Назад', next: 'Далее', search: 'Поиск пророка...', onlyUlul: 'Только улюль-‘азм', noResults: 'Ничего не найдено',
  },
  ar: {
    eyebrow: 'الحديث والعلم', sections: 'الأقسام', title: 'التاريخ الإسلامي',
    subtitle: 'الأنبياء الخمسة والعشرون المذكورون في القرآن، وأبرز أحداث التاريخ الإسلامي من أول الوحي إلى اليوم — على خط زمني واحد.',
    how: 'اختر القسم. في الأحداث اضغط على حقبة في الشريط لعرضها وحدها، وافتح «حقيقة أساسية» في كل بطاقة.',
    prophets: 'الأنبياء', events: 'أحداث تاريخية', eras: 'حقب', maps: 'خرائط',
    keyFact: 'حقيقة أساسية', quranRef: 'مرجع قرآني', more: 'حقيقة أساسية ومرجع',
    prophetsTitle: 'الأنبياء المذكورون في القرآن', prophetsLead: 'من آدم إلى محمد ﷺ — خمسة وعشرون نبيًا ذُكروا في القرآن، على الترتيب التقريبي.',
    orbitHint: "اختر نبيًّا لتظهر هنا نبذة قصيرة.",
    ululTitle: 'أولو العزم من الرسل', ululText: 'نوح وإبراهيم وموسى وعيسى ومحمد ﷺ ذُكروا معًا في القرآن (الأحزاب ٧، الشورى ١٣)، ويسميهم العلماء «أولي العزم» (الأحقاف ٣٥). عليهم في البطاقات علامة ذهبية.',
    ulul: 'أولو العزم',
    eventsTitle: 'الأحداث حسب الحقب', eventsLead: 'اختر حقبة ليعرضها الخط الزمني وحدها، و«كل الحقب» يعرض جميع الأحداث حسب السنة.',
    allEras: 'كل الحقب', eraFilter: 'الحقبة', nEvents: (n) => (n === 1 ? 'حدث واحد' : n === 2 ? 'حدثان' : n <= 10 ? `${n} أحداث` : `${n} حدثًا`), now: 'اليوم',
    relEyebrow: 'للمتابعة', relTitle: 'أقسام ذات صلة',
    read: 'التفاصيل', close: 'إغلاق', prev: 'السابق', next: 'التالي', search: 'ابحث عن نبي...', onlyUlul: 'أولو العزم فقط', noResults: 'لم يتم العثور على نتائج',
  },
  tr: {
    eyebrow: 'Hadis ve ilim', sections: 'Bölümler', title: 'İslam Tarihi',
    subtitle: 'Kur’an’da adı geçen 25 peygamber ve ilk vahiyden bugüne İslam tarihinin önemli olayları — tek bir zaman çizelgesinde.',
    how: 'Bölümü seçin. Olaylarda şeritteki bir döneme dokunarak yalnız onu gösterin; her kartta «Önemli bilgi» açılır.',
    prophets: 'Peygamberler', events: 'Tarihi Olaylar', eras: 'dönem', maps: 'harita',
    keyFact: 'Önemli bilgi', quranRef: 'Kuran referansı', more: 'Önemli bilgi ve kaynak',
    prophetsTitle: 'Kur’an’da adı geçen peygamberler', prophetsLead: 'Âdem’den Muhammed’e ﷺ kadar — Kur’an’da adı geçen 25 peygamber, yaklaşık sırayla.',
    orbitHint: "Bir peygamber seçin — kısa bilgi burada açılır.",
    ululTitle: 'Beş büyük peygamber', ululText: 'Nuh, İbrâhim, Mûsâ, Îsâ ve Muhammed ﷺ Kur’an’da birlikte anılır (Ahzâb 33:7, Şûrâ 42:13); âlimler onlara «ülü’l-azm» (azim sahipleri, Ahkâf 46:35) der. Kartlarda altın renkli işaretle gösterilir.',
    ulul: 'Ülü’l-azm',
    eventsTitle: 'Dönemlere göre olaylar', eventsLead: 'Bir dönem seçin — zaman çizelgesi yalnız onu göstersin. «Tüm dönemler» bütün olayları yıl sırasıyla açar.',
    allEras: 'Tüm dönemler', eraFilter: 'Dönem', nEvents: (n) => `${n} olay`, now: 'bugün',
    relEyebrow: 'Devamı', relTitle: 'İlgili bölümler',
    read: 'Ayrıntılar', close: 'Kapat', prev: 'Önceki', next: 'Sonraki', search: 'Peygamber ara...', onlyUlul: 'Yalnızca ülü’l-azm', noResults: 'Sonuç bulunamadı',
  },
}

function ruPlural(n, one, few, many) {
  const a = n % 10, b = n % 100
  if (a === 1 && b !== 11) return one
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few
  return many
}

// "Əlaqəli bölmələr" — məzmunu təkrarlamırıq, keçid veririk
const RELATED = [
  // Memarlıq vitrini — aşağıdakı memarlıq/irs səhifələrinin hamısı bir xəritədə və zaman xəttində
  { page: 'architecture', title: { az: 'İslam memarlığı', en: 'Islamic architecture', ru: 'Исламская архитектура', ar: 'العمارة الإسلامية', tr: 'İslam mimarisi' },
    text: { az: 'Memarlıq səhifələri xəritədə və əsrlər üzrə zaman xəttində', en: 'The architecture pages on a map and a century timeline', ru: 'Страницы об архитектуре на карте и ленте времени по векам', ar: 'صفحات العمارة على خريطة وخط زمني بالقرون', tr: 'Mimari sayfaları haritada ve yüzyıllara göre zaman çizelgesinde' } },
  { page: 'cordoba', title: { az: 'Kordova: sütunlar meşəsi', en: 'Córdoba: a forest of columns', ru: 'Кордова: лес колонн', ar: 'قرطبة: غابة الأعمدة', tr: 'Kurtuba: sütunlar ormanı' },
    text: { az: 'İkiqat tağların altında 3D gəzinti', en: 'A 3D walk beneath the two-tiered arches', ru: 'Объёмная прогулка под двухъярусными арками', ar: 'جولة ثلاثية الأبعاد تحت الأقواس المزدوجة', tr: 'İki katlı kemerlerin altında 3D yürüyüş' } },
  { page: 'roundcity', title: { az: 'Bağdadın dairəvi şəhəri', en: 'The Round City of Baghdad', ru: 'Круглый город Багдада', ar: 'مدينة بغداد المدوّرة', tr: 'Bağdat’ın yuvarlak şehri' },
    text: { az: '762-ci ilin şəhəri 3D-də addım-addım', en: 'The city of 762, step by step in 3D', ru: 'Город 762 года, шаг за шагом', ar: 'مدينة سنة 762 خطوة خطوة بالأبعاد الثلاثة', tr: '762’nin şehri, 3D’de adım adım' } },
  { page: 'seerah', title: { az: 'Siyər — Peyğəmbərin ﷺ həyatı', en: 'Seerah — the life of the Prophet ﷺ', ru: 'Сира — жизнь Пророка ﷺ', ar: 'السيرة النبوية', tr: 'Siyer — Peygamber’in ﷺ hayatı' },
    text: { az: 'Doğumdan vəfata qədər hadisələr xəritədə və zaman xəttində', en: 'From his birth to his passing — on a map and a timeline', ru: 'От рождения до кончины — на карте и шкале времени', ar: 'من المولد إلى الوفاة — على الخريطة والخط الزمني', tr: 'Doğumdan vefata olaylar haritada ve zaman çizelgesinde' } },
  { page: 'sahaba', title: { az: 'Səhabələr', en: 'Companions', ru: 'Сахабы', ar: 'الصحابة', tr: 'Sahabeler' },
    text: { az: 'Bu hadisələrin iştirakçıları — həyatı və fəziləti', en: 'The people of these events — their lives and virtues', ru: 'Участники этих событий — их жизнь и достоинства', ar: 'رجال هذه الأحداث — سيرهم وفضائلهم', tr: 'Bu olayların şahsiyetleri — hayatları ve faziletleri' } },
  { page: 'scholars', title: { az: 'Alimlər', en: 'Scholars', ru: 'Учёные', ar: 'العلماء', tr: 'Âlimler' },
    text: { az: 'Hər dövrün Sələf yolunda olan imamları', en: 'The imams upon the way of the Salaf in every era', ru: 'Имамы пути саляфов в каждую эпоху', ar: 'أئمة كل عصر على طريقة السلف', tr: 'Her dönemin Selef yolundaki imamları' } },
  { page: 'holyplaces', title: { az: 'Müqəddəs yerlər', en: 'Holy places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal mekânlar' },
    text: { az: 'Məkkə, Mədinə və Qüds — fotolar və tarix', en: 'Makkah, Madinah and Jerusalem — photos and history', ru: 'Мекка, Медина и Иерусалим — фото и история', ar: 'مكة والمدينة والقدس — صور وتاريخ', tr: 'Mekke, Medine ve Kudüs — fotoğraflar ve tarih' } },
  { page: 'hijri', title: { az: 'Hicri təqvim', en: 'Hijri calendar', ru: 'Календарь хиджры', ar: 'التقويم الهجري', tr: 'Hicri takvim' },
    text: { az: 'Miladi və hicri tarixi bir-birinə çevirin', en: 'Convert between Gregorian and Hijri dates', ru: 'Перевод дат между григорианским календарём и хиджрой', ar: 'التحويل بين التاريخين الميلادي والهجري', tr: 'Miladi ve hicri tarihleri birbirine çevirin' } },
  { page: 'sinequadrant', title: { az: 'Müvəqqitin aləti: Sinus rübü', en: 'The muwaqqit’s instrument: the sine quadrant', ru: 'Инструмент муваккита: синус-квадрант', ar: 'آلة الموقّت: الربع المجيّب', tr: 'Muvakkitin aleti: Rubu tahtası' },
    text: { az: 'İp və muncuqla bugünkü əsr vaxtını hesablayın', en: 'Work out today’s Asr with a thread and a bead', ru: 'Рассчитайте сегодняшний аср нитью и бусиной', ar: 'احسب عصر اليوم بالخيط والخرزة', tr: 'İp ve boncukla bugünkü ikindi vaktini hesaplayın' } },
  { page: 'astrolabe', title: { az: 'Usturlab: ulduzla vaxt', en: 'The astrolabe: time by a star', ru: 'Астролябия: время по звезде', ar: 'الأسطرلاب: الوقت بنجم', tr: 'Usturlap: yıldızla saat' },
    text: { az: 'Dörd şəhərin lövhəsi, ulduzların ərəbcə adları, muzey usturlabları', en: 'Plates for four cities, Arabic star names, museum astrolabes', ru: 'Тимпаны четырёх городов, арабские имена звёзд, музейные астролябии', ar: 'صفائح أربع مدن وأسماء النجوم العربية وأسطرلابات المتاحف', tr: 'Dört şehrin levhası, yıldızların Arapça adları, müzedeki usturlaplar' } },
  { page: 'waterclock', title: { az: 'Su saatı', en: 'The water clock', ru: 'Водяные часы', ar: 'الساعة المائية', tr: 'Su saati' },
    text: { az: 'Əl-Cəzərinin qala saatını işlədin', en: 'Run al-Jazari’s castle clock', ru: 'Запустите часы-замок аль-Джазари', ar: 'شغّل ساعة القلعة للجزري', tr: 'Cezerî’nin kale saatini çalıştırın' } },
  { page: 'squarekufic', title: { az: 'Kvadrat kufi qurucusu', en: 'Square Kufic builder', ru: 'Конструктор квадратного куфи', ar: 'صانع الكوفي المربّع', tr: 'Kare kûfî atölyesi' },
    text: { az: 'Bənnai: kərpic divarda şirli kaşı ilə yazı', en: 'Banna’i: writing with glazed tiles in a brick wall', ru: 'Банна’и: письмо глазурованной плиткой в кирпичной стене', ar: 'البنّائي: كتابة بالبلاط المزجّج في جدار الآجر', tr: 'Bennâî: tuğla duvarda sırlı çiniyle yazı' } },
  { page: 'domeacoustics', title: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' },
    text: { az: 'Azan açıq həyətdə, kiçik məsciddə və böyük günbəz altında', en: 'The adhan in a courtyard, a small mosque and under a great dome', ru: 'Азан во дворе, в малой мечети и под большим куполом', ar: 'الأذان في الصحن والمسجد الصغير وتحت القبة الكبيرة', tr: 'Ezan avluda, küçük mescitte ve büyük kubbenin altında' } },
  { page: 'adhanreach', title: { az: 'Azanın səsi şəhərdə', en: 'The adhan across the city', ru: 'Азан над городом', ar: 'صوت الأذان في المدينة', tr: 'Ezanın sesi şehirde' },
    text: { az: 'Səsgücləndiricidən əvvəl azan nə qədər uzağa çatırdı', en: 'How far the adhan carried before loudspeakers', ru: 'Как далеко был слышен азан до громкоговорителей', ar: 'إلى أيّ مدى كان يصل الأذان قبل مكبّرات الصوت', tr: 'Hoparlörden önce ezan ne kadar uzağa ulaşırdı' } },
  { page: 'muqarnas', title: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' },
    text: { az: 'Planı çəkin, pilləli tağ aşağıdan qalxsın', en: 'Draw the plan and watch the stepped vault rise', ru: 'Начертите план — ступенчатый свод поднимется', ar: 'ارسم المسقط وشاهد القبو المتدرّج يرتفع', tr: 'Planı çizin, kademeli tonoz yükselsin' } },
  { page: 'sebil', title: { az: 'Səbil — Osmanlı su çeşməsi', en: 'The sebil — an Ottoman water fountain', ru: 'Себиль — османский фонтан', ar: 'السبيل العثماني', tr: 'Sebil — Osmanlı su yapısı' },
    text: { az: 'Kəsikdə su axını, vəqf və İstanbul səbilləri', en: 'Water in a cross-section, the waqf and Istanbul sebils', ru: 'Вода в разрезе, вакф и себили Стамбула', ar: 'الماء في المقطع والوقف وأسبلة إسطنبول', tr: 'Kesitte su, vakıf ve İstanbul sebilleri' } },
  { page: 'caravanserai', title: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' },
    text: { az: 'Vəqf binası: yolçular üç gün pulsuz qonaq', en: 'A waqf building: travellers were guests for three days, free', ru: 'Вакуфное здание: путники три дня гостили бесплатно', ar: 'بناء وقفي: المسافرون ضيوف ثلاثة أيام بلا أجر', tr: 'Vakıf yapısı: yolcular üç gün ücretsiz misafir' } },
  { page: 'charbagh', title: { az: 'Çahar bağ', en: 'Chahar bagh — the four-part garden', ru: 'Чахар-баг — сад из четырёх частей', ar: 'الجهار باغ — الحديقة الرباعية', tr: 'Çarbağ — dört bölümlü bahçe' },
    text: { az: 'Suyu açın: Əlhəmra, Tac Mahal və Fin bağı üslubunda', en: 'Turn on the water: plans in the style of the Alhambra, the Taj Mahal and Fin', ru: 'Откройте воду: планы в духе Альгамбры, Тадж-Махала и Фина', ar: 'افتح الماء: مخططات على طراز الحمراء وتاج محل وفين', tr: 'Suyu açın: Elhamra, Tac Mahal ve Fin tarzında planlar' } },
  { page: 'mihrab', title: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' },
    text: { az: 'Qiblə tarixdə necə tapılırdı', en: 'How the qibla was found in history', ru: 'Как киблу находили в истории', ar: 'كيف كانت القبلة تُعرف عبر التاريخ', tr: 'Kıble tarihte nasıl bulunurdu' } },
  { page: 'bimaristan', title: { az: 'Bimaristan', en: 'The bimaristan', ru: 'Бимаристан', ar: 'البيمارستان', tr: 'Bîmâristan' },
    text: { az: 'Vəqfin saxladığı xəstəxanalar', en: 'Hospitals kept by a waqf', ru: 'Больницы, которые содержал вакф', ar: 'مستشفيات يقوم عليها الوقف', tr: 'Vakfın yaşattığı hastaneler' } },
  { page: 'baytalhikma', title: { az: 'Beytül-Hikmə və tərcümə hərəkatı', en: 'The House of Wisdom and the translation movement', ru: 'Дом мудрости и движение переводов', ar: 'بيت الحكمة وحركة الترجمة', tr: 'Beytülhikme ve tercüme hareketi' },
    text: { az: 'Kitabların yolu: yunancadan ərəbcəyə, ərəbcədən latıncaya', en: 'Book paths: Greek into Arabic, Arabic into Latin', ru: 'Пути книг: с греческого на арабский, с арабского на латынь', ar: 'طرق الكتب: من اليونانية إلى العربية ومن العربية إلى اللاتينية', tr: 'Kitapların yolu: Grekçe’den Arapça’ya, Arapça’dan Latince’ye' } },
]

const t = (o, lang) => (o && (pickUi(o, lang, 'en'))) || ''
// Hadisənin ili (miladi, rəqəmlə): "632-661 CE" → "632–661"
const whenOf = (e) => {
  const m = /(\d{3,4})\s*-\s*(\d{3,4})/.exec(e.year.en)
  return m ? `${m[1]}–${m[2]}` : (/\d{3,4}/.exec(e.year.en)?.[0] || '')
}

export default function IslamicHistoryPage() {
  const { lang } = useLang()
  const L = pickUi(LABELS, lang, 'en')
  const M = pickUi(MAPS_L, lang, 'en')
  const MT = pickUi(MAP_TABS, lang, 'en')
  // #elm — birbaşa "Elm və ixtiralar" sekməsi (paylaşılan link, testlər)
  const [mapTab, setMapTab] = useState('journeys')
  useEffect(() => {
    const sync = () => { if (/^#(elm|science)$/.test(window.location.hash)) setMapTab('science') }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const pickMapTab = (k) => {
    setMapTab(k)
    try { window.history.replaceState(window.history.state, '', k === 'science' ? '#elm' : window.location.pathname + window.location.search) } catch { /* */ }
  }
  const isAr = lang === 'ar'
  const [tab, setTab] = useState('prophets')
  const [era, setEra] = useState('all')

  // Telefonda bölmə seçimi yapışqandır: siyahının ortasında bölmə dəyişəndə
  // yeni siyahının əvvəlinə qalx
  const tabsRef = useRef(null)
  const bodyRef = useRef(null)
  const switchTab = (next) => {
    setTab(next)
    requestAnimationFrame(() => {
      const bar = tabsRef.current
      const body = bodyRef.current
      if (!bar || !body || getComputedStyle(bar).position !== 'sticky') return
      if (body.getBoundingClientRect().top < bar.getBoundingClientRect().bottom) body.scrollIntoView({ block: 'start' })
    })
  }

  const eraCounts = useMemo(() => {
    const c = {}
    for (const e of EVENTS) { const k = eraOfEvent(e); c[k] = (c[k] || 0) + 1 }
    return c
  }, [])
  const groups = HISTORY_ERAS
    .filter(x => era === 'all' || x.key === era)
    .map(x => ({ era: x, items: EVENTS_SORTED.filter(e => eraOfEvent(e) === x.key) }))
    .filter(g => g.items.length)
  const span = (x) => `${x.from}–${x.to ?? L.now}`

  // ── Peyğəmbərlər: axtarış + ülul-əzm süzgəci ──
  const [pq, setPq] = useState('')
  const [ululOnly, setUlulOnly] = useState(false)
  const prophets = useMemo(() => {
    const q = pq.trim().toLocaleLowerCase()
    return PROPHETS.filter(p => (!ululOnly || ULUL_AZM.includes(p.num)) &&
      (!q || [p.name[lang], p.name.en, p.arabic].some(s => String(s || '').toLocaleLowerCase().includes(q))))
  }, [pq, ululOnly, lang])

  // ── Oxu pəncərəsi: { kind: 'p' | 'e', i } — cari (süzülmüş) siyahı üzrə əvvəlki/növbəti ──
  const [reader, setReader] = useState(null)
  const eventList = useMemo(() => groups.flatMap(g => g.items), [groups])
  const rList = reader?.kind === 'p' ? prophets : eventList
  const rItem = reader ? rList[reader.i] : null
  const openP = (i) => setReader({ kind: 'p', i })
  // #prophet-6 — /quran-prophets və şəcərədən gələn keçid: həmin peyğəmbərin oxu pəncərəsi (mount-dan sonra)
  useEffect(() => {
    const sync = () => {
      const n = parseProphetHash(window.location.hash)
      const i = n ? PROPHETS.findIndex(p => p.num === n) : -1
      if (i < 0) return
      setTab('prophets'); setPq(''); setUlulOnly(false); setReader({ kind: 'p', i })
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const openE = (e) => setReader({ kind: 'e', i: eventList.indexOf(e) })
  const onCard = (fn) => (e) => { if (e.target.closest('a, button, summary, input')) return; fn() }

  // Ülul-əzm orbiti: mərkəzdə qısa məlumat + tam oxu pəncərəsi (süzgəc sıfırlanır ki, siyahıda olsun)
  const openFromOrbit = (p) => { setPq(''); setUlulOnly(false); setReader({ kind: 'p', i: PROPHETS.indexOf(p) }) }
  const ululItems = PROPHETS.filter(p => ULUL_AZM.includes(p.num)).map(p => ({
    id: p.num,
    title: t(p.name, lang),
    meta: t(p.era, lang),
    icon: <span className="ui-num">{p.num}</span>,
    content: (
      <div className="hx-orbit__card">
        {!isAr && <span className="hx-orbit__ar ui-arabic" lang="ar" dir="rtl">{p.arabic}</span>}
        <strong className="hx-orbit__name">{t(p.name, lang)}</strong>
        <span className="hx-orbit__era"><Icon name="clock" size={13} /> {t(p.era, lang)}</span>
        <p className="hx-orbit__desc">{t(p.desc, lang)}</p>
        <button type="button" className="hx-open" onClick={() => openFromOrbit(p)} aria-haspopup="dialog">
          <Icon name="learn" size={16} /> {L.more}<span className="ui-sr-only">: {t(p.name, lang)}</span>
        </button>
      </div>
    ),
  }))

  return (
    <div className="history-page">
      <header className="ui-page-hero ui-page-hero--split hist-hero">
        <HeroOrnament />
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
        <div className="ui-container">
          <div className="ui-page-hero__text">
            <span className="ui-eyebrow">{L.eyebrow}</span>
            <h1 className="ui-display">{L.title}</h1>
            <p className="ui-lead">{L.subtitle}</p>
            <p className="ui-page-hero__how"><Icon name="info" size={16} /> {L.how}</p>
            <ul className="ui-page-hero__stats">
              <li><b className="ui-num" data-count={PROPHETS.length}>{PROPHETS.length}</b><span>{L.prophets}</span></li>
              <li><b className="ui-num" data-count={EVENTS.length}>{EVENTS.length}</b><span>{L.events}</span></li>
              <li><b className="ui-num">{HISTORY_ERAS.length}</b><span>{L.eras}</span></li>
              <li><b className="ui-num">3</b><span>{L.maps}</span></li>
            </ul>
          </div>
          <div className="ui-page-hero__aside hist-hero__aside">
            <PlacePhoto id="quba" lang={lang} eager sizes="(min-width: 900px) 420px, 100vw" />
          </div>
        </div>
      </header>

      <div className="ui-section ui-section--tight history-body">
        <div className="ui-container">
          {/* Bölmə seçimi — telefonda başlığın altında yapışır */}
          <div className="history-tabs" ref={tabsRef}>
            <div className="history-tabs-track" role="group" aria-label={L.sections}>
              <button type="button" className="ui-chip history-tab-btn" aria-pressed={tab === 'prophets'} onClick={() => switchTab('prophets')}>
                <Icon name="sahaba" size={17} /> <span className="history-tab-label">{L.prophets}</span>
                <span className="history-tab-count ui-num">{PROPHETS.length}</span>
              </button>
              <button type="button" className="ui-chip history-tab-btn" aria-pressed={tab === 'events'} onClick={() => switchTab('events')}>
                <Icon name="history" size={17} /> <span className="history-tab-label">{L.events}</span>
                <span className="history-tab-count ui-num">{EVENTS.length}</span>
              </button>
            </div>
          </div>

          <div ref={bodyRef} className="history-panel-host">
          <Swap swapKey={tab} variant="slide" dir={tab === 'events' ? 1 : -1} className="history-panel">
            {tab === 'prophets' ? (
              <section aria-labelledby="hx-prophets-h">
                <div className="ui-section-head">
                  <h2 id="hx-prophets-h" className="ui-title ui-title--sm">{L.prophetsTitle}</h2>
                  <p className="ui-lead">{L.prophetsLead}</p>
                </div>
                <div className="hx-ulul-wrap">
                  <aside className="ui-callout ui-callout--accent hx-ulul">
                    <Icon name="star" />
                    <div>
                      <strong className="ui-callout__title">{L.ululTitle}</strong>
                      <p>{L.ululText}</p>
                    </div>
                  </aside>
                  {/* Ülul-əzm — dairəvi zaman xətti (21st.dev "radial orbital timeline" ideyası) */}
                  <div className="hx-orbit">
                    <Suspense fallback={<div className="hx-orbit__ph" aria-hidden="true" />}>
                      <OrbitalTimeline items={ululItems} lang={lang} label={L.ululTitle}
                        centerFallback={<p className="hx-orbit__hint">{L.orbitHint}</p>} />
                    </Suspense>
                  </div>
                </div>
                <div className="hx-toolbar">
                  <label className="hx-search">
                    <span className="ui-sr-only">{L.search}</span>
                    <Icon name="search" size={18} className="hx-search__ic" />
                    <input type="search" className="ui-input" placeholder={L.search} value={pq} onChange={e => setPq(e.target.value)} />
                  </label>
                  <button type="button" className="ui-chip hx-ulul-chip" aria-pressed={ululOnly} onClick={() => setUlulOnly(v => !v)}>
                    <Icon name="star" size={15} /> {L.onlyUlul} <span className="ui-num">{ULUL_AZM.length}</span>
                  </button>
                  <span className="hx-count ui-num" aria-live="polite">{prophets.length} / {PROPHETS.length}</span>
                </div>
                {prophets.length === 0 && (
                  <div className="ui-card ui-card--sunken hx-empty">
                    <span className="ui-icon-tile ui-icon-tile--lg ui-icon-tile--neutral"><Icon name="search" /></span>
                    <p>{L.noResults}</p>
                  </div>
                )}
                <Stagger as="ol" className="hx-prophets" step={0.04} variant="scaleIn">
                  {prophets.map((p, pi) => {
                    const key = ULUL_AZM.includes(p.num)
                    return (
                      <StaggerItem as="li" key={p.num} className={`ui-card hx-prophet hx-clickable${key ? ' is-key' : ''}`} onClick={onCard(() => openP(pi))}>
                        <div className="hx-prophet__head">
                          <span className="hx-prophet__num ui-num" aria-hidden="true">{p.num}</span>
                          <div className="hx-prophet__names">
                            <h3 className="hx-prophet__name">{t(p.name, lang)}</h3>
                            {!isAr && <span className="hx-prophet__ar ui-arabic" lang="ar" dir="rtl">{p.arabic}</span>}
                          </div>
                          {key && <span className="ui-badge ui-badge--accent hx-prophet__badge">{L.ulul}</span>}
                        </div>
                        <p className="hx-prophet__era"><Icon name="clock" size={14} /> {t(p.era, lang)}</p>
                        <p className="hx-prophet__desc">{t(p.desc, lang)}</p>
                        <button type="button" className="hx-open" onClick={() => openP(pi)} aria-haspopup="dialog">
                          <Icon name="learn" size={16} /> {L.more}<span className="ui-sr-only">: {t(p.name, lang)}</span>
                          <Icon name="arrow" size={15} className="ui-flip-rtl hx-open__arr" />
                        </button>
                      </StaggerItem>
                    )
                  })}
                </Stagger>
                <DeferRender height="700px" idle={false} rootMargin="400px 0px">
                  <Suspense fallback={<div className="ui-card" style={{ minHeight: 700 }} />}>
                    <div className="hx-places"><ProphetPlacesMap lang={lang} prophets={PROPHETS} /></div>
                  </Suspense>
                </DeferRender>
                <DeferRender height="900px" idle={false} rootMargin="400px 0px">
                  <Suspense fallback={<div className="ui-card" style={{ minHeight: 900 }} />}>
                    <div className="hx-places"><ProphetTree lang={lang} prophets={PROPHETS} /></div>
                  </Suspense>
                </DeferRender>
              </section>
            ) : (
              <section aria-labelledby="hx-events-h">
                <div className="ui-section-head">
                  <h2 id="hx-events-h" className="ui-title ui-title--sm">{L.eventsTitle}</h2>
                  <p className="ui-lead">{L.eventsLead}</p>
                </div>
                {/* Dövr lenti — filtr (aria-pressed); hər dövrdə illər və hadisə sayı */}
                <div className="hx-eras" role="group" aria-label={L.eraFilter}>
                  <button type="button" className="hx-era hx-era--all" aria-pressed={era === 'all'} onClick={() => setEra('all')}>
                    <span className="hx-era__name">{L.allEras}</span>
                    <span className="hx-era__years ui-num">610–{L.now}</span>
                    <span className="hx-era__n">{L.nEvents(EVENTS.length)}</span>
                  </button>
                  {HISTORY_ERAS.map(x => (
                    <button key={x.key} type="button" className="hx-era" aria-pressed={era === x.key} onClick={() => setEra(x.key)}>
                      <span className="hx-era__name">{t(x.name, lang)}</span>
                      <span className="hx-era__years ui-num">{span(x)}</span>
                      <span className="hx-era__n">{L.nEvents(eraCounts[x.key] || 0)}</span>
                    </button>
                  ))}
                </div>

                <Swap swapKey={era} variant="fade" className="hx-groups">
                  {groups.map(g => (
                    <section key={g.era.key} className="hx-group" aria-labelledby={`hx-era-${g.era.key}`}>
                      <h3 id={`hx-era-${g.era.key}`} className="hx-group__title">
                        {t(g.era.name, lang)} <span className="hx-group__span ui-num">{span(g.era)}</span>
                      </h3>
                      <ol className="hx-tl">
                        {g.items.map(e => {
                          const photo = EVENT_PHOTO[e.title.en]
                          return (
                            <li key={`${e.title.en}|${e.year.en}`} className={`hx-ev hx-clickable${photo ? ' hx-ev--media' : ''}`} onClick={onCard(() => openE(e))}>
                              <span className="hx-ev__when ui-num">{whenOf(e)}</span>
                              <div className="hx-ev__body">
                                <h4 className="hx-ev__title">{t(e.title, lang)}</h4>
                                <p className="hx-ev__desc">{t(e.desc, lang)}</p>
                                <button type="button" className="hx-open" onClick={() => openE(e)} aria-haspopup="dialog">
                                  <Icon name="learn" size={16} /> {L.keyFact}<span className="ui-sr-only">: {t(e.title, lang)}</span>
                                  <Icon name="arrow" size={15} className="ui-flip-rtl hx-open__arr" />
                                </button>
                              </div>
                              {photo && (
                                <div className="hx-ev__media">
                                  <PlacePhoto id={photo} lang={lang} className="ph--zoom" creditLinks={false} sizes="(min-width: 768px) 200px, 100vw" />
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ol>
                    </section>
                  ))}
                </Swap>
              </section>
            )}
          </Swap>
          </div>
        </div>
      </div>

      {/* Xəritələr və yerlər — hər iki bölmədə görünür */}
      <section className="ui-section ui-section--alt history-maps" aria-labelledby="history-maps-h">
        <div className="ui-container">
          <div className="ui-section-head" data-reveal>
            <span className="ui-eyebrow">{M.eyebrow}</span>
            <h2 id="history-maps-h" className="ui-title">{M.title}</h2>
            <p className="ui-lead">{M.lead}</p>
          </div>
          <div className="history-maptabs" role="group" aria-label={MT.label}>
            <button type="button" className="ui-chip" aria-pressed={mapTab === 'journeys'} onClick={() => pickMapTab('journeys')} data-testid="hx-maptab-journeys">
              <Icon name="globe" size={16} /> {MT.journeys}
            </button>
            <button type="button" className="ui-chip" aria-pressed={mapTab === 'science'} onClick={() => pickMapTab('science')} data-testid="hx-maptab-science">
              <Icon name="flask" size={16} /> {MT.science}
            </button>
          </div>
          {mapTab === 'journeys' ? (
            <>
          <div className="history-maps-pair">
            <HijraJourney lang={lang} />
            <SirahMap lang={lang} />
          </div>
          {/* v6.9: İsra və Merac — İsra 17:1 və səmalardakı peyğəmbərlər (Buxari 3207, Muslim 162) */}
          <DeferRender height="1100px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 1100 }} />}>
              <IsraJourney lang={lang} />
            </Suspense>
          </DeferRender>
          <DeferRender height="620px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 620 }} />}>
              <div className="history-hijra3d"><HijraJourney3D lang={lang} /></div>
            </Suspense>
          </DeferRender>
          {/* v7.3: Hicrət yolunu piyada qət et — gündəlik km, dayanacaqlar SiraMaps məlumatı ilə */}
          <DeferRender height="760px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 760 }} />}>
              <HijraWalk lang={lang} />
            </Suspense>
          </DeferRender>
          <DeferRender height="640px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 640 }} />}>
              <div className="history-hijra3d"><SeerahTunnel3D lang={lang} events={EVENTS} yearOf={eventYear} /></div>
            </Suspense>
          </DeferRender>
          <Suspense fallback={<SpreadMap lang={lang} />}>
            <SpreadTimeline lang={lang} />
          </Suspense>
          {/* v7.5: Peyğəmbərin ﷺ krallara məktubları — Buxari 7, 64, 4424, 1245; Muslim 1773, 1774 */}
          <DeferRender height="760px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 760 }} />}>
              <ProphetLetters />
            </Suspense>
          </DeferRender>
          {/* v7.4: müsəlman dünyası atlası — Pew Research Center, 2010 və 2020 (201 ölkə) */}
          <DeferRender height="820px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 820 }} />}>
              <MuslimAtlas />
            </Suspense>
          </DeferRender>
          {/* v7.1: İbn Bəttutənin səyahəti (1325–1354) — qlobusda şəhər-şəhər */}
          <DeferRender height="900px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 900 }} />}>
              <IbnBattutaJourney lang={lang} />
            </Suspense>
          </DeferRender>
          <h3 className="history-places-title">{M.places}</h3>
          <div className="ph-strip" data-reveal="stagger">
            {['taif', 'al-baqi'].map(k => (
              <div key={k}>
                <PlacePhoto id={k} lang={lang} className="ph--zoom" sizes="(min-width: 1024px) 300px, 100vw" />
                <p className="ph-strip__cap">{PLACE_PHOTOS[k].name[lang] || PLACE_PHOTOS[k].name.en}</p>
              </div>
            ))}
          </div>
            </>
          ) : (
            <>
          {/* v6.6: elm adamları — xəritə, zaman xətti, canlı nümayişlər (cəbr, kamera obskura, Yerin radiusu) */}
          <DeferRender height="900px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 900 }} />}>
              <IslamicScience lang={lang} />
            </Suspense>
          </DeferRender>
          {/* v6.9: işləyən usturlab — enliyiniz üçün lövhə, fırlanan örümçək, Günəşlə vaxt */}
          <DeferRender height="900px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 900 }} />}>
              <Astrolabe lang={lang} />
            </Suspense>
          </DeferRender>
          {/* v7.0: əl-Cəzərinin fil saatı (1206) — real vaxtla işləyən mexanizm */}
          <DeferRender height="900px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 900 }} />}>
              <ElephantClock lang={lang} />
            </Suspense>
          </DeferRender>
          {/* v7.1: rəqəmlərin səyahəti — Hindistan → Bağdad → Əndəlus → Avropa; çevirici */}
          <DeferRender height="900px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 900 }} />}>
              <NumeralsJourney />
            </Suspense>
          </DeferRender>
          {/* v7.3: əl-İdrisinin dünyası (1154) — cənub yuxarıda, 7 iqlim; müasir xəritəyə çevrilir */}
          <DeferRender height="760px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 760 }} />}>
              <IdrisiWorld lang={lang} />
            </Suspense>
          </DeferRender>
          {/* v7.5: İslam memarlığında tağlar — pərgar və xətkeşlə addım-addım (Kordova, Ibn Tulun, Registan, Süleymaniyə) */}
          <DeferRender height="720px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 720 }} />}>
              <ArchBuilder />
            </Suspense>
          </DeferRender>
          {/* v7.6: Ayda İslam dünyası alimlərinin adları — IAU/USGS rəsmi siyahısı (25 krater) */}
          <DeferRender height="760px" idle={false} rootMargin="400px 0px">
            <Suspense fallback={<div className="ui-card" style={{ minHeight: 760 }} />}>
              <MoonCraters />
            </Suspense>
          </DeferRender>
            </>
          )}
        </div>
      </section>

      {/* v5.9: "Tarix rəqəmlərlə" — viz v2 bento */}
      <HistoryNumbers lang={lang} prophets={PROPHETS} events={EVENTS} eras={HISTORY_ERAS} eraOf={eraOfEvent} yearOf={eventYear} ululAzm={ULUL_AZM} />

      <section className="ui-section ui-section--tight hx-related" aria-labelledby="hx-rel-h">
        <div className="ui-container">
          <div className="ui-section-head" data-reveal>
            <span className="ui-eyebrow">{L.relEyebrow}</span>
            <h2 id="hx-rel-h" className="ui-title ui-title--sm">{L.relTitle}</h2>
          </div>
          <RelatedLinks items={RELATED} />
        </div>
      </section>

      <ReaderDialog
        open={!!rItem}
        onClose={() => setReader(null)}
        onPrev={reader && reader.i > 0 ? () => setReader({ ...reader, i: reader.i - 1 }) : undefined}
        onNext={reader && reader.i < rList.length - 1 ? () => setReader({ ...reader, i: reader.i + 1 }) : undefined}
        labelledBy="hx-read-title"
        position={reader ? `${reader.i + 1} / ${rList.length}` : null}
        labels={{ close: L.close, prev: L.prev, next: L.next }}
        contentKey={reader ? `${reader.kind}${reader.i}` : ''}
        className="hx-read"
        head={rItem && (reader.kind === 'p'
          ? <><span className="hx-prophet__num ui-num" aria-hidden="true">{rItem.num}</span>{ULUL_AZM.includes(rItem.num) && <span className="ui-badge ui-badge--accent">{L.ulul}</span>}</>
          : <span className="hx-ev__when ui-num">{whenOf(rItem)}</span>)}
      >
        {rItem && reader.kind === 'p' && (
          <article className="hx-read__body">
            <header className="hx-read__head">
              <h2 id="hx-read-title" className="hx-read__title">{t(rItem.name, lang)}</h2>
              {!isAr && <p className="hx-read__ar ui-arabic" lang="ar" dir="rtl">{rItem.arabic}</p>}
            </header>
            <p className="hx-prophet__era"><Icon name="clock" size={14} /> {t(rItem.era, lang)}</p>
            <p className="hx-read__desc">{t(rItem.desc, lang)}</p>
            <div className="hx-read__fact">
              <span className="hx-read__label">{L.keyFact}</span>
              <p>{t(rItem.keyFact, lang)}</p>
            </div>
            {rItem.quranRef && (
              <p className="hx-more__ref"><Icon name="quran" size={14} /> {L.quranRef}:{' '}
                <span dir="ltr" className="hx-more__refs">{rItem.quranRef.split(/,\s*/).map((r, i, a) => (
                  <span key={i}>{i > 0 && ' '}<span className="hx-more__refi">{r}{i < a.length - 1 ? ',' : ''}</span></span>
                ))}</span>
              </p>
            )}
            {/* Eyni peyğəmbər başqa bölmələrdə — yalnız keçid (adlar naviqasiyadandır) */}
            {prophetIdOf(rItem.num) && (
              <p className="hx-cross" data-testid="hx-cross">
                <a className="ui-link" href={`${pathFor('quranprophets', lang)}#${prophetIdOf(rItem.num)}`} data-testid="hx-cross-qp">
                  <Icon name="quranprophets" size={16} /> {navLabel('quranprophets', lang)} — {t(rItem.name, lang)} <Icon name="arrow" size={13} className="ui-flip-rtl" />
                </a>
                {rItem.num === 25 && (
                  <a className="ui-link" href={pathFor('seerah', lang)} data-testid="hx-cross-seerah">
                    <Icon name="seerah" size={16} /> {navLabel('seerah', lang)} <Icon name="arrow" size={13} className="ui-flip-rtl" />
                  </a>
                )}
              </p>
            )}
          </article>
        )}
        {rItem && reader.kind === 'e' && (
          <article className="hx-read__body">
            <h2 id="hx-read-title" className="hx-read__title">{t(rItem.title, lang)}</h2>
            <p className="hx-prophet__era"><Icon name="history" size={14} /> {t(HISTORY_ERAS.find(x => x.key === eraOfEvent(rItem))?.name, lang)}</p>
            {EVENT_PHOTO[rItem.title.en] && (
              <div className="hx-read__media">
                <PlacePhoto id={EVENT_PHOTO[rItem.title.en]} lang={lang} sizes="(min-width: 768px) 700px, 100vw" />
              </div>
            )}
            <p className="hx-read__desc">{t(rItem.desc, lang)}</p>
            <div className="hx-read__fact">
              <span className="hx-read__label">{L.keyFact}</span>
              <p>{t(rItem.keyFact, lang)}</p>
            </div>
          </article>
        )}
      </ReaderDialog>
    </div>
  )
}
