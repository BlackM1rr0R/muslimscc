// ═══════════════════════════════════════════════════════
// Muslims.cc — sayt naviqasiyasının YEGANƏ mənbəyi
//
// Kim oxuyur:
//   • SideNav.jsx       — soldan açılan bölmələr paneli (kateqoriyalar)
//   • Header.jsx        — geniş ekranda üst sətirdəki linklər (PRIMARY_NAV + SHORT_LABELS)
//   • GlobalSearch.jsx  — "sayt bölmələri" axtarışı (navLabel / NAV_ITEMS)
//
// Qayda: src/seo/routes.js-dəki HƏR indekslənən marşrut burada DƏQİQ BİR
// qrupda olmalıdır (admin marşrutları heç vaxt). Yeni səhifə əlavə edəndə
// routes.js-dən sonra buraya da bir sətir yaz.
//
// Etiketlər mümkün qədər Header.jsx-in köhnə menyusundan götürülüb; yalnız
// paneldə qarışıq düşə biləcək qısa adlar aydınlaşdırılıb (məs. "Namaz" →
// "Namaz təqvimi", "Məscidlər" → "Yaxınlıqdakı məscidlər", "Təqvim" →
// "İslami təqvim"), ikonlar isə panel daxilində təkrarlanmasın deyə seçilib.
// ═══════════════════════════════════════════════════════

import { BRAND } from '../config/brand.js'
import { pickUi } from '../utils/uiText.js'

// ── Qruplar ──────────────────────────────────────────
// key   — qrupun daxili adı (localStorage-da açıq qrupları yadda saxlamaq üçün)
// icon  — başlıq ikonu (emoji)
// label — 5 dildə qrup adı
// items — [{ key /* routes.js marşrut açarı */, icon, label }]
export const NAV_GROUPS = [
  {
    // "Əsas" — ən çox oxunanlar: namaz vaxtı, Quran, hədis, dərslər, dua (2026-12-10 sahibin istəyi)
    key: 'main',
    icon: '⭐',
    label: { az: 'Əsas', en: 'Main', ru: 'Главное', ar: 'الرئيسية', tr: 'Ana Menü' },
    items: [
      { key: 'home', icon: '🏠',
        label: { az: 'Ana səhifə', en: 'Home', ru: 'Главная', ar: 'الصفحة الرئيسية', tr: 'Ana Sayfa' } },
      { key: 'prayer', icon: '🕐',
        label: { az: 'Namaz vaxtları', en: 'Prayer Times', ru: 'Время намаза', ar: 'مواقيت الصلاة', tr: 'Namaz Vakitleri' } },
      { key: 'quran', icon: '📖',
        label: { az: 'Quran', en: 'Quran', ru: 'Коран', ar: 'القرآن', tr: "Kur'an" } },
      { key: 'hadith', icon: '📚',
        label: { az: 'Hədis', en: 'Hadith', ru: 'Хадисы', ar: 'الحديث', tr: 'Hadis' } },
      { key: 'learn', icon: '📘',
        label: { az: 'Dərslər', en: 'Lessons', ru: 'Уроки', ar: 'الدروس', tr: 'Dersler' } },
      { key: 'duas', icon: '🤲',
        label: { az: 'Dualar', en: "Du'as", ru: 'Дуа', ar: 'الأدعية', tr: 'Dualar' } },
    ],
  },
  {
    key: 'quran',
    icon: '📖',
    label: { az: 'Quran', en: 'Quran', ru: 'Коран', ar: 'القرآن', tr: "Kur'an" },
    items: [
      { key: 'mushaf', icon: '📖',
        label: { az: 'Mushaf görünüşü', en: 'Mushaf view', ru: 'Вид мусхафа', ar: 'عرض المصحف', tr: 'Mushaf görünümü' } },
      { key: 'hifz', icon: '📝',
        label: { az: 'Hifz', en: 'Hifz', ru: 'Хифз', ar: 'الحفظ', tr: 'Hıfz' } },
      { key: 'quranmeaning', icon: '🔎',
        label: { az: 'Məna ilə axtarış', en: 'Search by meaning', ru: 'Поиск по смыслу', ar: 'البحث بالمعنى', tr: 'Anlamla arama' } },
      { key: 'quranroots', icon: '🌱',
        label: { az: 'Kök axtarışı', en: 'Root search', ru: 'Поиск по корню', ar: 'البحث بالجذر', tr: 'Kök araması' } },
      { key: 'quranwords', icon: '🔤',
        label: { az: 'Ən çox işlənən sözlər', en: 'Most frequent words', ru: 'Самые частые слова', ar: 'الأكثر ورودًا', tr: 'En sık geçen kelimeler' } },
      { key: 'khatm', icon: '🌍',
        label: { az: 'Ümmətin canlı xətmi', en: 'The Ummah’s live khatm', ru: 'Живой хатм уммы', ar: 'ختمة الأمة الحيّة', tr: 'Ümmetin canlı hatmi' } },
      { key: 'focus', icon: '⏳',
        label: { az: 'Quranla diqqət seansı', en: 'Focus session with the Quran', ru: 'Сосредоточение с Кораном', ar: 'جلسة تركيز مع القرآن', tr: 'Kur’an ile odak oturumu' } },
      { key: 'analytics', icon: '📊',
        label: { az: 'Oxu statistikası', en: 'Reading Stats', ru: 'Статистика чтения', ar: 'إحصائيات القراءة', tr: 'Okuma İstatistikleri' } },
      { key: 'revelationorder', icon: '🔀',
        label: { az: 'Nazil olma sırası', en: 'Order of revelation', ru: 'Порядок ниспослания', ar: 'ترتيب النزول', tr: 'Nüzul sırası' } },
      { key: 'quranhistory', icon: '📜',
        label: { az: 'Quran necə toplandı', en: 'How the Quran was compiled', ru: 'Как был собран Коран', ar: 'كيف جُمع القرآن', tr: 'Kur’an nasıl toplandı' } },
      { key: 'quranprophets', icon: '🫧',
        label: { az: 'Quranda peyğəmbərlər', en: 'Prophets in the Quran', ru: 'Пророки в Коране', ar: 'الأنبياء في القرآن', tr: 'Kur’an’da peygamberler' } },
      // Quranda adı keçən yerlər — xəritə və hər yerin ayələri
      { key: 'quranplaces', icon: '📍',
        label: { az: 'Quranda adı keçən yerlər', en: 'Places in the Quran', ru: 'Места в Коране', ar: 'أماكن في القرآن', tr: 'Kur’an’daki yerler' } },
      { key: 'arabic', icon: '🔡',
        label: { az: 'Ərəb əlifbası', en: 'Arabic Alphabet', ru: 'Арабский алфавит', ar: 'الحروف العربية', tr: 'Arap Alfabesi' } },
      // Ərəbcə söz-saat — vaxtı ərəbcə oxumaq
      { key: 'arabicclock', icon: '🕰️',
        label: { az: 'Ərəbcə söz-saat', en: 'Arabic word clock', ru: 'Арабские часы из слов', ar: 'الساعة العربية بالكلمات', tr: 'Arapça kelime saati' } },
      { key: 'qurangame', icon: '🎮',
        label: { az: 'Quran oyunu', en: 'Quran Game', ru: 'Игра по Корану', ar: 'لعبة القرآن', tr: 'Kuran Oyunu' } },
      { key: 'yearbook', icon: '📕',
        label: { az: 'Mənim ilim — kitab', en: 'My year — a book', ru: 'Мой год — книга', ar: 'عامي — كتاب', tr: 'Benim yılım — kitap' } },
      { key: 'babynames', icon: '✒️',
        label: { az: 'Uşaq adları', en: 'Baby names', ru: 'Имена для детей', ar: 'أسماء المواليد', tr: 'Bebek isimleri' } },
      { key: 'namecalligraphy', icon: '✒️',
        label: { az: 'Adın ərəb xəttilə', en: 'Your name in Arabic calligraphy', ru: 'Ваше имя арабской каллиграфией', ar: 'اسمك بالخط العربي', tr: 'Adın Arap hattıyla' } },
      // Addan həndəsi möhür (xatəm) və «Sonsuz naxış»
      { key: 'seal', icon: '✴️',
        label: { az: 'Adının həndəsi möhürü', en: 'Your geometric seal', ru: 'Геометрическая печать имени', ar: 'خاتمك الهندسي', tr: 'Adının geometrik mührü' } },
    ],
  },
  {
    key: 'knowledge',
    icon: '📚',
    label: { az: 'Hədis və bilik', en: 'Hadith & Knowledge', ru: 'Хадисы и знания', ar: 'الحديث والمعرفة', tr: 'Hadis ve Bilgi' },
    items: [
      { key: 'hadithbooks', icon: '📖',
        label: { az: 'Hədis kitabxanası', en: 'Hadith Library', ru: 'Библиотека хадисов', ar: 'مكتبة الحديث', tr: 'Hadis Kütüphanesi' } },
      { key: 'nawawi40', icon: '📜',
        label: { az: '40 hədis (ən-Nəvəvi)', en: '40 Hadith (an-Nawawi)', ru: '40 хадисов ан-Навави', ar: 'الأربعون النووية', tr: 'Kırk Hadis (Nevevî)' } },
      { key: 'hadeethenc', icon: '🗂️',
        // lang-ok[ensiklopediyası]: Azərbaycan sözüdür (ensiklopediya)
        label: { az: 'Hədis ensiklopediyası', en: 'Hadith Encyclopedia', ru: 'Энциклопедия хадисов', ar: 'موسوعة الأحاديث', tr: 'Hadis Ansiklopedisi' } },
      // Hədislərin mənbələri — tərcümə, ərəbcə mətn və dərəcələr bir səhifədə
      { key: 'hadithsources', icon: '📑',
        label: { az: 'Hədislərin mənbələri', en: 'Hadith sources', ru: 'Источники хадисов', ar: 'مصادر الأحاديث', tr: 'Hadislerin kaynakları' } },
      { key: 'tawheed', icon: '📘',
        label: { az: 'Tövhid', en: 'Tawheed', ru: 'Таухид', ar: 'التوحيد', tr: 'Tevhid' } },
      { key: 'deenlevels', icon: '📘',
        // lang-ok: terminlər azərbaycanca və türkcə eyni yazılır (İslam, İman, İhsan)
        label: { az: 'İslam, İman, İhsan', en: 'Islam, Iman, Ihsan', ru: 'Ислам, иман, ихсан', ar: 'الإسلام والإيمان والإحسان', tr: 'İslam, İman, İhsan' } },
      { key: 'seerah', icon: '🗺️',
        label: { az: 'Siyər — Peyğəmbərin ﷺ həyatı', en: 'Seerah — the Prophet’s ﷺ life', ru: 'Сира — жизнь Пророка ﷺ', ar: 'السيرة النبوية', tr: 'Siyer — Peygamber’in ﷺ hayatı' } },
      { key: 'sahaba', icon: '🏅',
        label: { az: 'Səhabələr', en: 'Companions', ru: 'Сахабы', ar: 'الصحابة', tr: 'Sahabeler' } },
      { key: 'scholars', icon: '🎓',
        label: { az: 'Alimlər', en: 'Scholars', ru: 'Учёные', ar: 'العلماء', tr: 'Âlimler' } },
      { key: 'newmuslim', icon: '🌱',
        label: { az: 'Yeni müsəlmanın yolu', en: 'New Muslim path', ru: 'Путь нового мусульманина', ar: 'طريق المسلم الجديد', tr: 'Yeni Müslüman yolu' } },
      { key: 'fatwa', icon: '🗝️',
        label: { az: 'Fətvalar və elm mənbələri', en: 'Fatwas & scholarly sources', ru: 'Фетвы и источники знаний', ar: 'الفتاوى ومصادر العلم', tr: 'Fetvalar ve ilim kaynakları' } },
      { key: 'glossary', icon: '🔤',
        label: { az: 'Lüğət', en: 'Glossary', ru: 'Словарь', ar: 'المعجم', tr: 'Sözlük' } },
      { key: 'books', icon: '📗',
        label: { az: 'Kitablar', en: 'Books', ru: 'Книги', ar: 'الكتب', tr: 'Kitaplar' } },
      { key: 'videos', icon: '📹',
        label: { az: 'Videolar', en: 'Videos', ru: 'Видео', ar: 'الفيديوهات', tr: 'Videolar' } },
      { key: 'hilye', icon: '🖋️',
        label: { az: 'Hilyə-i Şərif', en: 'Hilye-i Sherif', ru: 'Хилье-и шериф', ar: 'الحلية الشريفة', tr: 'Hilye-i Şerîf' } },
      // P2: həyat bələdçiləri
      { key: 'newborn', icon: '🌙',
        label: { az: 'Yeni doğulan körpə: Sünnə planı', en: 'Newborn Sunnah plan', ru: 'Сунна для новорождённого', ar: 'سنن المولود', tr: 'Yeni doğan bebek: Sünnet planı' } },
      { key: 'nikahprep', icon: '📜',
        label: { az: 'Nikaha hazırlıq', en: 'Preparing for nikah', ru: 'Подготовка к никяху', ar: 'الاستعداد للنكاح', tr: 'Nikâha hazırlık' } },
      { key: 'bereavement', icon: '🌿',
        label: { az: 'Yaxınınız vəfat edəndə', en: 'When a loved one passes away', ru: 'Когда уходит близкий', ar: 'عند وفاة عزيز', tr: 'Bir yakınınız vefat ettiğinde' } },
      { key: 'janaza', icon: '📜',
        label: { az: 'Cənazə elanı', en: 'Janaza notice', ru: 'Объявление о джаназе', ar: 'إعلان جنازة', tr: 'Cenaze ilanı' } },
      // R2: xəstəni ziyarət, həftəlik ailə halqası
      { key: 'sickvisit', icon: '🤲',
        label: { az: 'Xəstəni ziyarət', en: 'Visiting the sick', ru: 'Посещение больного', ar: 'عيادة المريض', tr: 'Hasta ziyareti' } },
      { key: 'halaqa', icon: '📖',
        label: { az: 'Həftəlik ailə halqası', en: 'Weekly family halaqa', ru: 'Семейный халяк недели', ar: 'الحلقة الأسرية الأسبوعية', tr: 'Haftalık aile halkası' } },
    ],
  },
  {
    key: 'worship',
    icon: '🌙',
    label: { az: 'Namaz və ibadət', en: 'Prayer & Worship', ru: 'Намаз и поклонение', ar: 'الصلاة والعبادة', tr: 'Namaz ve İbadet' },
    items: [
      { key: 'prayerguide', icon: '🎓',
        label: { az: 'Namaz öyrən', en: 'Learn Prayer', ru: 'Учись молиться', ar: 'تعلم الصلاة', tr: 'Namaz Öğren' } },
      { key: 'qibla', icon: '🧭',
        label: { az: 'Qiblə', en: 'Qibla', ru: 'Кибла', ar: 'القبلة', tr: 'Kıble' } },
      { key: 'mosques', icon: '📍',
        label: { az: 'Yaxınlıqdakı məscidlər', en: 'Mosques Near Me', ru: 'Мечети рядом', ar: 'المساجد القريبة', tr: 'Yakındaki Camiler' } },
      { key: 'prayerrooms', icon: '🧭',
        label: { az: 'Namaz otaqları', en: 'Prayer rooms', ru: 'Комнаты для намаза', ar: 'المصليات', tr: 'Mescit ve namaz odaları' } },
      { key: 'onroad', icon: '🚗',
        label: { az: 'Yolda rejimi', en: 'On the road mode', ru: 'Режим «В дороге»', ar: 'وضع الطريق', tr: 'Yolda modu' } },
      { key: 'travelkit', icon: '🧳',
        label: { az: 'Səyyahın dəsti', en: 'Traveller kit', ru: 'Набор путешественника', ar: 'حقيبة المسافر', tr: 'Yolcu çantası' } },
      { key: 'simple', icon: '🔆',
        label: { az: 'Sadə rejim', en: 'Simple mode', ru: 'Простой режим', ar: 'الوضع البسيط', tr: 'Sade mod' } },
      { key: 'hourglass', icon: '⏳',
        label: { az: 'Qum saatı', en: 'Hourglass', ru: 'Песочные часы', ar: 'الساعة الرملية', tr: 'Kum saati' } },
      { key: 'calendar', icon: '📅',
        label: { az: 'İslami təqvim', en: 'Islamic Calendar', ru: 'Исламский календарь', ar: 'التقويم الهجري', tr: 'İslami Takvim' } },
      { key: 'hijri', icon: '🌙',
        label: { az: 'Hicri tarix çevirici', en: 'Hijri Date Converter', ru: 'Конвертер дат хиджры', ar: 'محوّل التاريخ الهجري', tr: 'Hicri Tarih Çevirici' } },
      { key: 'tracker', icon: '🕌',
        label: { az: 'Namaz izləyicisi', en: 'Prayer Tracker', ru: 'Трекер намазов', ar: 'متابعة الصلاة', tr: 'Namaz Takibi' } },
      { key: 'qada', icon: '🔁',
        label: { az: 'Qəza izləyicisi', en: 'Qada Tracker', ru: 'Учёт возмещения намазов', ar: 'متابعة قضاء الفوائت', tr: 'Kaza Takibi' } },
      { key: 'ramadan', icon: '🌙',
        label: { az: 'İmsakiyyə', en: 'Ramadan Timetable', ru: 'Расписание на Рамадан', ar: 'إمساكية رمضان', tr: 'İmsakiye' } },
      // Ramazana hazırlıq yolu və son 10 gecə
      { key: 'ramadanprep', icon: '🌙',
        label: { az: 'Ramazana hazırlıq yolu', en: 'Road to Ramadan', ru: 'Путь к Рамадану', ar: 'الطريق إلى رمضان', tr: 'Ramazan’a hazırlık yolu' } },
      { key: 'lastten', icon: '✨',
        label: { az: 'Son 10 gecə', en: 'Last ten nights', ru: 'Последние десять ночей', ar: 'العشر الأواخر', tr: 'Son on gece' } },
      { key: 'haid', icon: '🗓️',
        label: { az: 'Qadın təqvimi (heyz və nifas)', en: 'Women’s calendar (hayd and nifas)', ru: 'Женский календарь (хайд и нифас)', ar: 'تقويم المرأة (الحيض والنفاس)', tr: 'Kadın takvimi (hayız ve nifas)' } },
      { key: 'dailytracker', icon: '📋',
        label: { az: 'Gündəlik ibadət', en: 'Daily Worship', ru: 'Трекер ибадата', ar: 'العبادات اليومية', tr: 'Günlük İbadet' } },
      // Bütün şəxsi irəliləyiş bir səhifədə (yerli qeydlər; sıralama yoxdur)
      { key: 'myprogress', icon: '📈',
        label: { az: 'Mənim irəliləyişim', en: 'My progress', ru: 'Мой прогресс', ar: 'تقدّمي', tr: 'İlerlemem' } },
    ],
  },
  {
    key: 'duas',
    icon: '🤲',
    label: { az: 'Dua və zikr', en: "Du'a & Dhikr", ru: 'Дуа и зикр', ar: 'الدعاء والذكر', tr: 'Dua ve Zikir' },
    items: [
      { key: 'hisn', icon: '🛡️',
        label: { az: 'Hisnul-Müslim', en: 'Hisn al-Muslim', ru: 'Хиснуль-муслим', ar: 'حصن المسلم', tr: 'Hısnu’l-Müslim' } },
      { key: 'rabbana', icon: '🫙',
        label: { az: 'Rabbanā duaları', en: 'Rabbanā duas', ru: 'Дуа «Раббана»', ar: 'أدعية «ربنا»', tr: 'Rabbenâ duaları' } },
      { key: 'dhikr', icon: '📿',
        label: { az: 'Zikr', en: 'Dhikr', ru: 'Зикр', ar: 'الذكر', tr: 'Zikir' } },
      // R1: yatma və oyanış ardıcıllıqları
      { key: 'bedtime', icon: '🌙',
        label: { az: 'Yatmazdan əvvəl sünnə', en: 'Bedtime Sunnah routine', ru: 'Сунна перед сном', ar: 'سنن النوم', tr: 'Yatmadan önce sünnet' } },
      { key: 'waking', icon: '🌅',
        label: { az: 'Səhər oyanışı', en: 'Morning waking routine', ru: 'Утреннее пробуждение', ar: 'الاستيقاظ صباحًا', tr: 'Sabah uyanışı' } },
      { key: 'names', icon: '⭐',
        label: { az: 'Allahın 99 adı', en: '99 Names of Allah', ru: '99 имён Аллаха', ar: 'أسماء الله الحسنى', tr: "Allah'ın 99 İsmi" } },
      { key: 'duajournal', icon: '📓',
        label: { az: 'Dua gündəliyi', en: 'Dua Journal', ru: 'Дневник дуа', ar: 'مذكرة الدعاء', tr: 'Dua Günlüğü' } },
      { key: 'muhasabah', icon: '🪞',
        label: { az: 'Muhasəbə gündəliyi', en: 'Muhasabah journal', ru: 'Дневник мухасабы', ar: 'دفتر محاسبة النفس', tr: 'Muhasebe günlüğü' } },
      // P3
      { key: 'duafriend', icon: '🤲',
        label: { az: 'Gizli dua dostu', en: 'Secret dua friend', ru: 'Тайный друг по дуа', ar: 'صديق الدعاء الخفي', tr: 'Gizli dua arkadaşı' } },
      { key: 'fajrbuddy', icon: '🌅',
        label: { az: 'Sübh yoldaşı', en: 'Fajr buddy', ru: 'Напарник по фаджру', ar: 'رفيق الفجر', tr: 'Sabah namazı arkadaşı' } },
      { key: 'gravevisit', icon: '📍',
        label: { az: 'Qəbir ziyarəti xəritəsi', en: 'Grave visit map', ru: 'Карта посещения могил', ar: 'خريطة زيارة القبور', tr: 'Kabir ziyareti haritası' } },
      { key: 'group', icon: '👥',
        label: { az: 'Qrup xətmi və hədəflər', en: 'Group khatm & goals', ru: 'Общий хатм и цели', ar: 'الختمة الجماعية والأهداف', tr: 'Grup hatmi ve hedefler' } },
    ],
  },
  {
    key: 'hajj',
    icon: '🕋',
    label: { az: 'Həcc və müqəddəs yerlər', en: 'Hajj & Holy Places', ru: 'Хадж и святые места', ar: 'الحج والأماكن المقدسة', tr: 'Hac ve Kutsal Yerler' },
    items: [
      { key: 'hajjguide', icon: '🕋',
        label: { az: 'Həcc və ümrə', en: 'Hajj & Umrah', ru: 'Хадж и умра', ar: 'الحج والعمرة', tr: 'Hac ve Umre' } },
      { key: 'hajjtracker', icon: '🕋',
        label: { az: 'Həcc ailə izləyicisi', en: 'Hajj family tracker', ru: 'Хадж: трекер для семьи', ar: 'متابعة الحج للعائلة', tr: 'Hac aile takipçisi' } },
      { key: 'holyplaces', icon: '🏛️',
        label: { az: 'Müqəddəs yerlər', en: 'Holy Places', ru: 'Святые места', ar: 'الأماكن المقدسة', tr: 'Kutsal Yerler' } },
      { key: 'kiswa', icon: '🕋',
        label: { az: 'Kisva yaxından', en: 'The kiswa up close', ru: 'Кисва вблизи', ar: 'الكسوة عن قرب', tr: 'Yakından kisve' } },
      { key: 'kaabadoor', icon: '🕋',
        label: { az: 'Kəbənin qapısı və açarı', en: 'The Kaaba door and key', ru: 'Дверь и ключ Каабы', ar: 'باب الكعبة ومفتاحها', tr: 'Kâbe’nin kapısı ve anahtarı' } },
      { key: 'zamzam', icon: '💧',
        label: { az: 'Zəmzəm quyusu', en: 'The Zamzam well', ru: 'Колодец Замзам', ar: 'بئر زمزم', tr: 'Zemzem kuyusu' } },
      { key: 'makkahthennow', icon: '🖼️',
        label: { az: 'Məkkə: o zaman və indi', en: 'Makkah then and now', ru: 'Мекка тогда и сейчас', ar: 'مكة بين الأمس واليوم', tr: 'Mekke: dün ve bugün' } },
      // OSM konturu həqiqi miqyasla istifadəçinin şəhərinin xəritəsində
      { key: 'haramscale', icon: '🗺️',
        label: { az: 'Məscidül-Haram şəhərinin üstündə', en: 'Al-Masjid al-Haram over your city', ru: 'Заповедная мечеть над вашим городом', ar: 'المسجد الحرام فوق مدينتك', tr: 'Mescid-i Haram şehrinin üstünde' } },
    ],
  },
  {
    key: 'giving',
    icon: '💰',
    label: { az: 'Zəkat və sədəqə', en: 'Zakat & Charity', ru: 'Закят и садака', ar: 'الزكاة والصدقة', tr: 'Zekât ve Sadaka' },
    items: [
      { key: 'donate', icon: '💝',
        label: { az: 'Xeyriyyə və ianə', en: 'Charity & Giving', ru: 'Благотворительность', ar: 'الصدقة والتبرع', tr: 'Hayır ve Bağış' } },
      { key: 'zakat', icon: '💰',
        label: { az: 'Zəkat', en: 'Zakat', ru: 'Закят', ar: 'الزكاة', tr: 'Zekât' } },
      { key: 'units', icon: '⚖️',
        label: { az: 'Şəri ölçü vahidləri', en: 'Sharia units converter', ru: 'Шариатские меры', ar: 'المقادير الشرعية', tr: 'Şer’î ölçü birimleri' } },
      { key: 'inheritance', icon: '⚖️',
        label: { az: 'Miras hesablayıcısı', en: 'Inheritance calculator', ru: 'Калькулятор наследства', ar: 'حاسبة المواريث', tr: 'Miras hesaplayıcı' } },
      { key: 'charity', icon: '💚',
        label: { az: 'Sədəqə gündəliyi', en: 'Sadaqah Journal', ru: 'Дневник садаки', ar: 'سجل الصدقات', tr: 'Sadaka Günlüğü' } },
      { key: 'jariyah', icon: '🌳',
        label: { az: 'Davamlı sədəqə gündəliyi', en: 'Sadaqah jariyah journal', ru: 'Дневник садака джария', ar: 'سجل الصدقة الجارية', tr: 'Sadaka-i câriye günlüğü' } },
      { key: 'debts', icon: '📒',
        label: { az: 'Borc dəftəri', en: 'Debt ledger', ru: 'Книга долгов', ar: 'سجل الديون', tr: 'Borç defteri' } },
      { key: 'trustbox', icon: '🔐',
        label: { az: 'Əmanət qutusu', en: 'Trust box', ru: 'Ящик доверия', ar: 'صندوق الأمانة', tr: 'Emanet kutusu' } },
      { key: 'halalcheck', icon: '🥗',
        label: { az: 'Halal qida yoxlaması', en: 'Halal food check', ru: 'Проверка на халяль', ar: 'فحص الأطعمة الحلال', tr: 'Helal gıda kontrolü' } },
    ],
  },
  {
    // Tarix, elm və memarlıq səhifələri — interaktiv, daha az gündəlik (2026-12-10, sahibin istəyi: aşağıda)
    key: 'history',
    icon: '🏛️',
    label: { az: 'Tarix və irs', en: 'History & heritage', ru: 'История и наследие', ar: 'التاريخ والتراث', tr: 'Tarih ve miras' },
    items: [
      { key: 'history', icon: '📜',
        label: { az: 'İslam tarixi', en: 'Islamic History', ru: 'История ислама', ar: 'التاريخ الإسلامي', tr: 'İslam Tarihi' } },
      // Memarlıq vitrini: aşağıdakı memarlıq/irs səhifələri bir xəritədə və zaman xəttində
      { key: 'architecture', icon: '🕌',
        label: { az: 'İslam memarlığı', en: 'Islamic architecture', ru: 'Исламская архитектура', ar: 'العمارة الإسلامية', tr: 'İslam mimarisi' } },
      // Elm tarixi: sinus rübü (müvəqqitin aləti) və günbəzin akustikası
      { key: 'sinequadrant', icon: '📐',
        label: { az: 'Sinus rübü', en: 'The sine quadrant', ru: 'Синус-квадрант', ar: 'الربع المجيّب', tr: 'Rubu tahtası' } },
      { key: 'astrolabe', icon: '🧭',
        label: { az: 'Usturlab', en: 'The astrolabe', ru: 'Астролябия', ar: 'الأسطرلاب', tr: 'Usturlap' } },
      { key: 'ulughbeg', icon: '🔭',
        label: { az: 'Uluğbəy rəsədxanası', en: 'Ulugh Beg’s observatory', ru: 'Обсерватория Улугбека', ar: 'مرصد أولغ بك', tr: 'Uluğ Bey Rasathanesi' } },
      { key: 'universetokaaba', icon: '🌌',
        label: { az: 'Kainatdan Kəbəyə', en: 'From the universe to the Kaaba', ru: 'От Вселенной до Каабы', ar: 'من الكون إلى الكعبة', tr: 'Evrenden Kâbe’ye' } },
      { key: 'domeoftherock', icon: '🕌',
        label: { az: 'Qübbətüs-Səxra', en: 'The Dome of the Rock', ru: 'Купол Скалы', ar: 'قبة الصخرة', tr: 'Kubbetüssahre' } },
      { key: 'nabawiexpansion', icon: '🕌',
        label: { az: 'Məscidi-Nəbəvinin genişlənməsi', en: 'Expansions of the Prophet’s Mosque', ru: 'Расширения Мечети Пророка', ar: 'توسعات المسجد النبوي', tr: 'Mescid-i Nebevî’nin genişlemeleri' } },
      { key: 'baytalhikma', icon: '📚',
        label: { az: 'Beytül-Hikmə və tərcümələr', en: 'House of Wisdom & translations', ru: 'Дом мудрости и переводы', ar: 'بيت الحكمة والترجمة', tr: 'Beytülhikme ve tercümeler' } },
      { key: 'roundcity', icon: '🏙️',
        label: { az: 'Bağdadın dairəvi şəhəri', en: 'The Round City of Baghdad', ru: 'Круглый город Багдада', ar: 'مدينة بغداد المدوّرة', tr: 'Bağdat’ın yuvarlak şehri' } },
      { key: 'cordoba', icon: '🕌',
        label: { az: 'Kordova: sütunlar meşəsi', en: 'Córdoba: a forest of columns', ru: 'Кордова: лес колонн', ar: 'قرطبة: غابة الأعمدة', tr: 'Kurtuba: sütunlar ormanı' } },
      { key: 'underdome', icon: '🕌',
        label: { az: 'Günbəzin altında', en: 'Under the dome', ru: 'Под куполом', ar: 'تحت القبّة', tr: 'Kubbenin altında' } },
      { key: 'muqarnas', icon: '🕌',
        label: { az: 'Müqərnəs qurucusu', en: 'Muqarnas builder', ru: 'Конструктор мукарнасов', ar: 'صانع المقرنصات', tr: 'Mukarnas atölyesi' } },
      { key: 'mihrab', icon: '🕌',
        label: { az: 'Mehrab və qiblə', en: 'The mihrab and the qibla', ru: 'Михраб и кибла', ar: 'المحراب والقبلة', tr: 'Mihrap ve kıble' } },
      { key: 'minbar', icon: '🕌',
        label: { az: 'Minbər', en: 'The minbar', ru: 'Минбар', ar: 'المنبر', tr: 'Minber' } },
      { key: 'mosquelamp', icon: '🏮',
        label: { az: 'Məmlük məscid lampası', en: 'The Mamluk mosque lamp', ru: 'Мамлюкская мечетная лампа', ar: 'قنديل المسجد المملوكي', tr: 'Memlûk cami kandili' } },
      { key: 'manuscript', icon: '📜',
        label: { az: 'Əlyazma Quran necə hazırlanırdı', en: 'How a manuscript Quran was made', ru: 'Как создавался рукописный Коран', ar: 'كيف كان يُصنع المصحف المخطوط', tr: 'Yazma Mushaf nasıl hazırlanırdı' } },
      { key: 'squarekufic', icon: '🧱',
        label: { az: 'Kvadrat kufi qurucusu', en: 'Square Kufic builder', ru: 'Конструктор квадратного куфи', ar: 'صانع الكوفي المربّع', tr: 'Kare kûfî atölyesi' } },
      { key: 'sebil', icon: '⛲',
        label: { az: 'Səbil', en: 'The sebil', ru: 'Себиль', ar: 'السبيل', tr: 'Sebil' } },
      { key: 'charbagh', icon: '🌳',
        label: { az: 'Çahar bağ', en: 'Chahar bagh', ru: 'Чахар-баг', ar: 'الجهار باغ', tr: 'Çarbağ' } },
      { key: 'caravanserai', icon: '🏰',
        label: { az: 'Karvansara', en: 'The caravanserai', ru: 'Караван-сарай', ar: 'الخان', tr: 'Kervansaray' } },
      { key: 'silkroad', icon: '🧭',
        label: { az: 'İpək yolu', en: 'The Silk Road', ru: 'Шёлковый путь', ar: 'طريق الحرير', tr: 'İpek Yolu' } },
      // lang-ok: «Hamam» azərbaycanca və türkcə eyni sözdür
      { key: 'hammam', icon: '♨️',
        label: { az: 'Hamam', en: 'The hammam', ru: 'Хаммам', ar: 'الحمّام', tr: 'Hamam' } },
      { key: 'badgir', icon: '🌬️',
        label: { az: 'Badgir — küləyi tutan qüllə', en: 'The badgir — wind catcher', ru: 'Бадгир — ловец ветра', ar: 'البادكير — ملقف الهواء', tr: 'Bâdgîr — rüzgâr kulesi' } },
      { key: 'earthenmosques', icon: '🕌',
        label: { az: 'Torpaqdan məscidlər', en: 'Mosques of earth', ru: 'Мечети из земли', ar: 'مساجد من الطين', tr: 'Topraktan camiler' } },
      { key: 'bimaristan', icon: '🏥',
        label: { az: 'Bimaristan — İslam xəstəxanaları', en: 'Bimaristan — Islamic hospitals', ru: 'Бимаристан — исламские больницы', ar: 'البيمارستان', tr: 'Bîmâristan — İslâm hastaneleri' } },
      { key: 'waterclock', icon: '⏲️',
        label: { az: 'Su saatı', en: 'The water clock', ru: 'Водяные часы', ar: 'الساعة المائية', tr: 'Su saati' } },
      { key: 'nashtifan', icon: '🌾',
        label: { az: 'Nəştifan yel dəyirmanları', en: 'The windmills of Nashtifan', ru: 'Ветряные мельницы Наштифана', ar: 'طواحين نشتيفان الهوائية', tr: 'Neştîfân yel değirmenleri' } },
      { key: 'mostarbridge', icon: '🌉',
        label: { az: 'Mostar körpüsü', en: 'The Mostar bridge', ru: 'Мостарский мост', ar: 'جسر موستار', tr: 'Mostar Köprüsü' } },
      { key: 'hejazrailway', icon: '🚂',
        label: { az: 'Hicaz dəmir yolu', en: 'The Hejaz Railway', ru: 'Хиджазская железная дорога', ar: 'سكة حديد الحجاز', tr: 'Hicaz Demiryolu' } },
      { key: 'domeacoustics', icon: '🕌',
        label: { az: 'Günbəzin akustikası', en: 'Acoustics of the dome', ru: 'Акустика купола', ar: 'صوتيات القبة', tr: 'Kubbenin akustiği' } },
      { key: 'adhanreach', icon: '📢',
        label: { az: 'Azanın səsi şəhərdə', en: 'The adhan across the city', ru: 'Азан над городом', ar: 'صوت الأذان في المدينة', tr: 'Ezanın sesi şehirde' } },
      { key: 'spatialadhan', icon: '🎧',
        label: { az: 'Azan qulaqlıqda (3D səs)', en: 'The adhan in headphones (3D sound)', ru: 'Азан в наушниках (объёмный звук)', ar: 'الأذان في السمّاعات (صوت ثلاثي الأبعاد)', tr: 'Ezan kulaklıkta (3D ses)' } },
      { key: 'seadepth', icon: '🌊',
        label: { az: 'Dənizin dərinliyi', en: 'The depth of the sea', ru: 'Глубина моря', ar: 'عمق البحر', tr: 'Denizin derinliği' } },
      { key: 'sandwriting', icon: '🏜️',
        label: { az: 'Qumda yazı', en: 'Writing in sand', ru: 'Письмо на песке', ar: 'الكتابة على الرمل', tr: 'Kuma yazı' } },
    ],
  },
  {
    // Məscid və camaat alətləri — nadir istifadə olunur, ona görə aşağıda
    key: 'mosque',
    icon: '🕌',
    label: { az: 'Məscidlər üçün', en: 'For mosques', ru: 'Для мечетей', ar: 'للمساجد', tr: 'Camiler için' },
    items: [
      { key: 'jamaat', icon: '🤝',
        label: { az: 'Camaat və cümə', en: 'Congregation & Friday', ru: 'Джамаат и Джума', ar: 'الجماعة والجمعة', tr: 'Cemaat ve Cuma' } },
      { key: 'volunteers', icon: '🤝',
        label: { az: 'Məscid könüllüləri', en: 'Mosque volunteers', ru: 'Волонтёры мечетей', ar: 'متطوعو المساجد', tr: 'Cami gönüllüleri' } },
      { key: 'mosquetv', icon: '📺',
        label: { az: 'Məscid ekranı', en: 'Mosque display', ru: 'Экран мечети', ar: 'شاشة المسجد', tr: 'Cami ekranı' } },
      { key: 'widget', icon: '🧩',
        label: { az: 'Sayt üçün namaz bloku', en: 'Prayer times widget', ru: 'Виджет времени намаза', ar: 'أداة مواقيت الصلاة', tr: 'Namaz vakitleri aracı' } },
      { key: 'announcements', icon: '📢',
        label: { az: 'Elanlar', en: 'Announcements', ru: 'Объявления', ar: 'الإعلانات', tr: 'Duyurular' } },
    ],
  },
  {
    key: 'other',
    icon: '🧩',
    label: { az: 'Digər', en: 'More', ru: 'Другое', ar: 'أخرى', tr: 'Diğer' },
    items: [
      { key: 'aichat', icon: '🤖', label: BRAND.aiName },
      { key: 'quiz', icon: '❓',
        label: { az: 'Kviz', en: 'Quiz', ru: 'Викторина', ar: 'اختبار', tr: 'Bilgi Yarışması' } },
      { key: 'quotes', icon: '🖼️',
        label: { az: 'Sitatlar', en: 'Quotes', ru: 'Цитаты', ar: 'اقتباسات', tr: 'Alıntılar' } },
      { key: 'kids', icon: '🎈',
        label: { az: 'Uşaqlar', en: 'Kids', ru: 'Дети', ar: 'الأطفال', tr: 'Çocuklar' } },
      // D dəstəsi: son əlavələrin tarixli siyahısı (src/data/whatsNew.js)
      { key: 'whatsnew', icon: '✨',
        label: { az: 'Yeniliklər', en: 'What’s new', ru: 'Что нового', ar: 'ما الجديد', tr: 'Yenilikler' } },
      { key: 'about', icon: 'ℹ️',
        label: { az: 'Haqqımızda', en: 'About', ru: 'О нас', ar: 'عن الموقع', tr: 'Hakkımızda' } },
    ],
  },
]

// Sadə menyunun (susmaya görə — utils/navMode, SideNav) öndəki 10 bölməsi; qalanları «Kəşf et»dədir.
// Seçim: saytın «Əsas» qrupu (ana səhifə, namaz vaxtları, Quran, hədis, dərslər, dualar) olduğu kimi +
// gündəlik ibadət alətləri (zikr, qiblə), yeni başlayanın ilk ehtiyacı (namazı öyrən) və Ramazan.
export const NAV_ESSENTIALS = ['home', 'prayer', 'quran', 'hadith', 'learn', 'duas', 'dhikr', 'qibla', 'prayerguide', 'ramadan']

// Başlığın ortasında (900px-dən geniş ekranda) görünən linklər — sahibin
// tələbi ilə YALNIZ bu beşi: Quran · Namaz · Hədis · AI · Haqqımızda.
// "Ana səhifə" linki yoxdur (loqo ana səhifəyə aparır); "Əsas" qrupunun
// bölmələri yan paneldə və ana səhifədədir. Qalan hər şey SideNav panelindədir.
export const PRIMARY_NAV = ['quran', 'prayer', 'hadith', 'aichat', 'about']

// Başlıq üçün QISA adlar — panel isə öz tam adlarını (NAV_GROUPS) saxlayır
export const SHORT_LABELS = {
  quran:  { az: 'Quran',      en: 'Quran',  ru: 'Коран',  tr: 'Kuran',      ar: 'القرآن' },
  prayer: { az: 'Namaz',      en: 'Prayer', ru: 'Намаз',  tr: 'Namaz',      ar: 'الصلاة' },
  hadith: { az: 'Hədis',      en: 'Hadith', ru: 'Хадисы', tr: 'Hadis',      ar: 'الحديث' },
  // ərəbcədə latın 'AI' yox — yan panel və footer ilə eyni ad (BRAND.aiName.ar)
  aichat: { az: 'AI',         en: 'AI',     ru: 'ИИ',     tr: 'AI',         ar: 'المساعد الذكي' },
  about:  { az: 'Haqqımızda', en: 'About',  ru: 'О нас',  tr: 'Hakkımızda', ar: 'من نحن' },
}

// ── Köməkçilər ───────────────────────────────────────

/** Bütün elementlərin düz siyahısı — hər birində qrup açarı ilə (axtarış üçün). */
export const NAV_ITEMS = NAV_GROUPS.flatMap(g => g.items.map(item => ({ ...item, group: g.key })))

const ITEM_BY_KEY = Object.fromEntries(NAV_ITEMS.map(item => [item.key, item]))

// Hər etiketdə 5 dilin hamısı var; əskik olsa ingiliscəyə düşür (azərbaycanca
// mətn başqa dilin səhifəsinə "sızmasın")
function pick(label, lang) {
  if (!label) return ''
  return pickUi(label, lang, 'en') || label.az || ''
}

/** İstənilən marşrut açarının cari dildəki adı. */
export function navLabel(key, lang = 'az') {
  const item = ITEM_BY_KEY[key]
  return item ? pick(item.label, lang) : ''
}

/** Başlıq üçün qısa ad (SHORT_LABELS); yoxdursa panel adı. */
export function navShortLabel(key, lang = 'az') {
  return pick(SHORT_LABELS[key], lang) || navLabel(key, lang)
}

/** Marşrut açarının ikonu ('' — tanınmırsa). */
export function navIcon(key) {
  return ITEM_BY_KEY[key]?.icon || ''
}

/** Marşrut hansı qrupdadır? (qrup açarı və ya null) */
export function navGroupOf(key) {
  return ITEM_BY_KEY[key]?.group || null
}

/** Qrupun cari dildəki adı. */
export function navGroupLabel(groupKey, lang = 'az') {
  const group = NAV_GROUPS.find(g => g.key === groupKey)
  return group ? pick(group.label, lang) : ''
}
