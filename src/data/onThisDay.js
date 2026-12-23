// ═══════════════════════════════════════════════════════
// «Tarixdə bu gün» (hicri təqvimlə) — ana səhifə kartı və /hijri-converter#on-this-day siyahısı
//
// QAYDA (sahibin qərarı — uydurma tarix yoxdur):
// • Yalnız saytın ÖZ mətnində hicri günü VƏ ayı açıq yazılan hadisələr. Gün yazılmayanlar
//   (Bədr — seerah.js «Ramazanda, tarixçilərə görə», Hicrət, Məkkənin fəthi, Peyğəmbərin ﷺ vəfatı —
//   yalnız ay; Uhud, Xəndək — ay da yoxdur) QƏSDƏN YOXDUR. 27 Rəcəb (Merac) da yoxdur: sayt onu
//   müəyyən tarix kimi yox, bidət kimi qeyd edir (data/guides/CalendarPage.js).
// • Hər hadisənin src-i: fayl, sətir və həmin sətirdə hərfən yazılan tarix (ingiliscə mətn).
//   tests/unit/on-this-day.test.js sətri oxuyur, mətnin orada olduğunu və günü/ayı/ili yoxlayır.
// • Mənbələrin fərqləndiyi yerdə «… görə» səhifədəki kimi yazılır (per).
// • Alimlərin adları data/scholars/*-dən hərfən köçürülüb (test müqayisə edir) — ağır alim
//   məlumatı buraya import EDİLMİR (ana səhifə kartı yüngül qalsın).
//
// Sahələr: id · d (gün) · m (ay, 1 = Məhərrəm) · y (hicri il) · g (miladi il, mənbədəki kimi)
//   (g: null — mənbə miladi ili yazmır, hesablanıb yazılmır)
//   kind: 'died' | 'born' | 'event' · name (alim üçün) · title (event üçün) · per (istəyə görə)
//   page + param — keçid (pathFor) · src: { file, line, text, gLine? — miladi il başqa sətirdədirsə }
// ═══════════════════════════════════════════════════════

export const OTD_EVENTS = [
  // ── Alimlər (data/scholars/*) ──
  { id: 'nawawi-died', d: 24, m: 7, y: 676, g: '1277', kind: 'died', page: 'scholars', param: 'an-nawawi',
    name: { ar: 'النووي', az: 'ən-Nəvəvi', en: 'an-Nawawi', ru: 'ан-Навави', tr: 'Nevevî' },
    src: { file: 'src/data/scholars/classical.js', line: 42, text: 'died on 24 Rajab 676 AH' } },
  { id: 'ibn-taymiyyah-died', d: 20, m: 11, y: 728, g: '1328', kind: 'died', page: 'scholars', param: 'ibn-taymiyyah',
    name: { ar: 'ابن تيمية', az: 'İbn Teymiyyə', en: 'Ibn Taymiyyah', ru: 'Ибн Таймия', tr: 'İbn Teymiyye' },
    src: { file: 'src/data/scholars/classical.js', line: 143, text: 'on 20 Dhu al-Qa‘da 728 AH' } },
  { id: 'ibn-al-qayyim-died', d: 13, m: 7, y: 751, g: '1350', kind: 'died', page: 'scholars', param: 'ibn-al-qayyim',
    name: { ar: 'ابن قيم الجوزية', az: 'İbn əl-Qayyim', en: 'Ibn al-Qayyim al-Jawziyyah', ru: 'Ибн аль-Каййим аль-Джаузия', tr: 'İbn Kayyim el-Cevziyye' },
    src: { file: 'src/data/scholars/classical.js', line: 235, text: 'died in Damascus on 13 Rajab 751 AH' } },
  { id: 'dhahabi-born', d: 3, m: 4, y: 673, g: '1274', kind: 'born', page: 'scholars', param: 'adh-dhahabi',
    name: { ar: 'الذهبي', az: 'əz-Zəhəbi', en: 'adh-Dhahabi', ru: 'аз-Захаби', tr: 'Zehebî' },
    src: { file: 'src/data/scholars/classical.js', line: 325, text: 'was born on 3 Rabi‘ al-Akhir 673 AH' } },
  { id: 'dhahabi-died', d: 3, m: 11, y: 748, g: '1348', kind: 'died', page: 'scholars', param: 'adh-dhahabi',
    name: { ar: 'الذهبي', az: 'əz-Zəhəbi', en: 'adh-Dhahabi', ru: 'аз-Захаби', tr: 'Zehebî' },
    src: { file: 'src/data/scholars/classical.js', line: 327, text: 'died in Damascus on the night of Monday, 3 Dhu al-Qa‘da 748 AH' } },
  { id: 'ibn-hajar-born', d: 22, m: 8, y: 773, g: '1372', kind: 'born', page: 'scholars', param: 'ibn-hajar',
    name: { ar: 'ابن حجر العسقلاني', az: 'İbn Həcər əl-Əsqəlani', en: 'Ibn Hajar al-Asqalani', ru: 'Ибн Хаджар аль-Аскаляни', tr: 'İbn Hacer el-Askalânî' },
    src: { file: 'src/data/scholars/classical.js', line: 617, text: 'was born on 22 Sha‘ban 773 AH' } },
  { id: 'ibn-hajar-died', d: 28, m: 12, y: 852, g: '1449', kind: 'died', page: 'scholars', param: 'ibn-hajar',
    name: { ar: 'ابن حجر العسقلاني', az: 'İbn Həcər əl-Əsqəlani', en: 'Ibn Hajar al-Asqalani', ru: 'Ибн Хаджар аль-Аскаляни', tr: 'İbn Hacer el-Askalânî' },
    src: { file: 'src/data/scholars/classical.js', line: 619, text: 'died in Cairo on 28 Dhu al-Hijja 852 AH' } },
  { id: 'muqbil-died', d: 30, m: 4, y: 1422, g: '2001', kind: 'died', page: 'scholars', param: 'muqbil-al-wadii',
    name: { ar: 'مقبل بن هادي الوادعي', az: 'Müqbil ibn Hadi əl-Vadii', en: 'Muqbil ibn Hadi al-Wadi‘i', ru: 'Мукбиль ибн Хади аль-Вадии', tr: 'Mukbil b. Hâdî el-Vâdiî' },
    src: { file: 'src/data/scholars/contemporary.js', line: 37, text: 'died in Jeddah on 30 Rabi‘ al-Akhir 1422 AH' } },
  { id: 'bakr-abu-zayd-died', d: 28, m: 1, y: 1429, g: '2008', kind: 'died', page: 'scholars', param: 'bakr-abu-zayd',
    name: { ar: 'بكر أبو زيد', az: 'Bəkr Əbu Zeyd', en: 'Bakr Abu Zayd', ru: 'Бакр Абу Зейд', tr: 'Bekir Ebû Zeyd' },
    src: { file: 'src/data/scholars/contemporary.js', line: 131, text: 'died in Riyadh on 28 Muharram 1429 AH' } },
  { id: 'fawzan-born', d: 1, m: 7, y: 1354, g: '1935', kind: 'born', page: 'scholars', param: 'salih-al-fawzan',
    name: { ar: 'صالح الفوزان', az: 'Saleh əl-Fövzan', en: 'Salih al-Fawzan', ru: 'Салих аль-Фаузан', tr: 'Sâlih el-Fevzân' },
    src: { file: 'src/data/scholars/contemporary.js', line: 220, text: 'was born on 1 Rajab 1354 AH' } },
  { id: 'fawzan-mufti', d: 30, m: 4, y: 1447, g: '2025', kind: 'event', page: 'scholars', param: 'salih-al-fawzan',
    title: {
      az: 'Saleh əl-Fövzan kral fərmanı ilə Səudiyyə Ərəbistanının baş müftisi təyin olundu',
      en: 'A royal decree appointed Salih al-Fawzan Grand Mufti of Saudi Arabia',
      ru: 'Королевским указом Салих аль-Фаузан назначен верховным муфтием Саудовской Аравии',
      tr: 'Sâlih el-Fevzân kraliyet kararnamesiyle Suudi Arabistan Başmüftüsü olarak atandı',
      ar: 'صدر أمر ملكي بتعيين صالح الفوزان مفتيًا عامًّا للمملكة العربية السعودية',
    },
    src: { file: 'src/data/scholars/contemporary.js', line: 223, text: 'On 30 Rabi‘ al-Akhir 1447 AH (22 October 2025 CE) a royal decree appointed him Grand Mufti' } },
  { id: 'abu-dawud-died', d: 16, m: 10, y: 275, g: '889', kind: 'died', page: 'scholars', param: 'abu-dawud',
    name: { ar: 'أبو داود السجستاني', az: 'Əbu Davud əs-Sicistani', en: 'Abu Dawud as-Sijistani', ru: 'Абу Дауд ас-Сиджистани', tr: 'Ebû Dâvûd es-Sicistânî' },
    src: { file: 'src/data/scholars/muhaddithin.js', line: 348, text: 'Abu Dawud died in Basra on 16 Shawwal 275 AH' } },
  { id: 'tirmidhi-died', d: 13, m: 7, y: 279, g: '892', kind: 'died', page: 'scholars', param: 'at-tirmidhi',
    name: { ar: 'الترمذي', az: 'ət-Tirmizi', en: 'at-Tirmidhi', ru: 'ат-Тирмизи', tr: 'Tirmizî' },
    src: { file: 'src/data/scholars/muhaddithin.js', line: 454, text: 'He died in Tirmidh on 13 Rajab 279 AH' } },
  // Mənbədə: «according to Ibn Yunus» — əz-Zəhəbi bu xəbəri ən doğru sayıb (səhifədəki kimi)
  { id: 'nasai-died', d: 13, m: 2, y: 303, g: '915', kind: 'died', page: 'scholars', param: 'an-nasai',
    name: { ar: 'النسائي', az: 'ən-Nəsai', en: 'an-Nasa’i', ru: 'ан-Насаи', tr: 'Nesâî' },
    per: { az: 'İbn Yunusun sözünə görə', en: 'according to Ibn Yunus', ru: 'по словам Ибн Юнуса', ar: 'كما قال ابن يونس', tr: 'İbn Yûnus’a göre' },
    src: { file: 'src/data/scholars/muhaddithin.js', line: 546, text: 'according to Ibn Yunus, died in Palestine on 13 Safar 303 AH' } },
  { id: 'ibn-khuzaymah-died', d: 2, m: 11, y: 311, g: '924', kind: 'died', page: 'scholars', param: 'ibn-khuzaymah',
    name: { ar: 'ابن خزيمة', az: 'İbn Xuzeymə', en: 'Ibn Khuzaymah', ru: 'Ибн Хузайма', tr: 'İbn Huzeyme' },
    src: { file: 'src/data/scholars/muhaddithin.js', line: 737, text: 'Ibn Khuzaymah died on 2 Dhu al-Qa‘dah 311 AH' } },
  { id: 'shanqiti-died', d: 17, m: 12, y: 1393, g: '1974', kind: 'died', page: 'scholars', param: 'muhammad-al-amin-ash-shanqiti',
    name: { ar: 'محمد الأمين الشنقيطي', az: 'Muhəmməd əl-Əmin əş-Şinqiti', en: 'Muhammad al-Amin ash-Shanqiti', ru: 'Мухаммад аль-Амин аш-Шанкыты', tr: 'Muhammed el-Emîn eş-Şinkītî' },
    src: { file: 'src/data/scholars/revival.js', line: 258, text: 'He died in Makkah on 17 Dhu al-Hijjah 1393 AH' } },
  { id: 'ibn-baz-born', d: 12, m: 12, y: 1330, g: '1912', kind: 'born', page: 'scholars', param: 'ibn-baz',
    name: { ar: 'عبد العزيز بن باز', az: 'İbn Baz', en: 'Ibn Baz', ru: 'Ибн Баз', tr: 'İbn Bâz' },
    src: { file: 'src/data/scholars/revival.js', line: 360, text: 'was born in Riyadh on 12 Dhu al-Hijjah 1330 AH' } },
  { id: 'ibn-baz-died', d: 27, m: 1, y: 1420, g: '1999', kind: 'died', page: 'scholars', param: 'ibn-baz',
    name: { ar: 'عبد العزيز بن باز', az: 'İbn Baz', en: 'Ibn Baz', ru: 'Ибн Баз', tr: 'İbn Bâz' },
    src: { file: 'src/data/scholars/revival.js', line: 363, text: 'He died in Taif on 27 Muharram 1420 AH' } },
  { id: 'albani-died', d: 22, m: 6, y: 1420, g: '1999', kind: 'died', page: 'scholars', param: 'al-albani',
    name: { ar: 'محمد ناصر الدين الألباني', az: 'Muhəmməd Nasirəddin əl-Albani', en: 'Muhammad Nasir ad-Din al-Albani', ru: 'Мухаммад Насир ад-Дин аль-Албани', tr: 'Muhammed Nâsırüddîn el-Elbânî' },
    src: { file: 'src/data/scholars/revival.js', line: 471, text: 'died in Amman on 22 Jumada al-Akhirah 1420 AH' } },
  { id: 'ibn-uthaymin-born', d: 27, m: 9, y: 1347, g: '1929', kind: 'born', page: 'scholars', param: 'ibn-uthaymin',
    name: { ar: 'محمد بن صالح العثيمين', az: 'İbn Useymin', en: 'Ibn Uthaymin', ru: 'Ибн Усеймин', tr: 'İbn Useymîn' },
    src: { file: 'src/data/scholars/revival.js', line: 571, text: 'was born on the night of 27 Ramadan 1347 AH' } },
  { id: 'ibn-uthaymin-died', d: 15, m: 10, y: 1421, g: '2001', kind: 'died', page: 'scholars', param: 'ibn-uthaymin',
    name: { ar: 'محمد بن صالح العثيمين', az: 'İbn Useymin', en: 'Ibn Uthaymin', ru: 'Ибн Усеймин', tr: 'İbn Useymîn' },
    src: { file: 'src/data/scholars/revival.js', line: 574, text: 'He died in Jeddah on 15 Shawwal 1421 AH' } },
  { id: 'ahmad-died', d: 12, m: 3, y: 241, g: '855', kind: 'died', page: 'scholars', param: 'ahmad-ibn-hanbal',
    name: { ar: 'أحمد بن حنبل', az: 'Əhməd ibn Hənbəl', en: 'Ahmad ibn Hanbal', ru: 'Ахмад ибн Ханбаль', tr: 'Ahmed b. Hanbel' },
    src: { file: 'src/data/scholars/tabiin-imams.js', line: 733, text: 'He died in Baghdad on Friday, 12 Rabi‘ al-Awwal 241 AH' } },

  // ── Kəbə və Peyğəmbər məscidi (memarlıq/irs səhifələri) ──
  { id: 'kaaba-door-work', d: 1, m: 12, y: 1398, g: null, kind: 'event', page: 'kaabadoor',
    title: {
      az: 'Kəbənin bugünkü qızıl qapısı üzərində iş başladı (12 ay çəkdi)',
      en: 'Work began on the Kaaba’s present gold door (it took 12 months)',
      ru: 'Началась работа над нынешней золотой дверью Каабы (она заняла 12 месяцев)',
      tr: 'Kâbe’nin bugünkü altın kapısı üzerinde çalışma başladı (12 ay sürdü)',
      ar: 'بدأ العمل في باب الكعبة الذهبي الحالي (واستغرق اثني عشر شهرًا)',
    },
    src: { file: 'src/components/kaabadoor/kaabaDoorText.js', line: 172, text: 'The work began on 1 Dhul-Hijjah 1398 AH and took 12 months' } },
  { id: 'kaaba-door-opened', d: 22, m: 11, y: 1399, g: '1979', kind: 'event', page: 'kaabadoor',
    title: {
      az: 'Kral Xalid Kəbənin bugünkü qızıl qapısını açdı (tarix qapının üstündə yazılıb)',
      en: 'King Khalid opened the Kaaba’s present gold door (the date is written on the door)',
      ru: 'Король Халид открыл нынешнюю золотую дверь Каабы (дата написана на самой двери)',
      tr: 'Kral Hâlid Kâbe’nin bugünkü altın kapısını açtı (tarih kapının üzerinde yazılı)',
      ar: 'افتتح الملك خالد باب الكعبة الذهبي الحالي (والتاريخ مكتوب على الباب)',
    },
    src: { file: 'src/components/kaabadoor/kaabaDoorText.js', line: 151, text: 'King Khalid ibn Abdulaziz opened it on 22 Dhul-Qa‘dah 1399 AH', gLine: 195 } },
  { id: 'kiswa-muharram', d: 1, m: 1, y: 1444, g: '2022', kind: 'event', page: 'kiswa',
    title: {
      az: 'Kəbənin örtüyü (kisvə) ilk dəfə 1 Məhərrəmdə dəyişdirildi',
      en: 'The kiswa of the Kaaba was changed on 1 Muharram for the first time',
      ru: 'Покрывало Каабы (кисву) впервые сменили 1 мухаррама',
      tr: 'Kâbe örtüsü (kisve) ilk kez 1 Muharrem’de değiştirildi',
      ar: 'استُبدلت كسوة الكعبة لأول مرة في 1 محرم',
    },
    src: { file: 'src/components/kiswa/kiswaText.js', line: 117, text: 'It was first changed on 1 Muharram 1444 (30 July 2022)' } },
  { id: 'nabawi-fire', d: 13, m: 9, y: 886, g: '1481', kind: 'event', page: 'nabawiexpansion',
    title: {
      az: 'Peyğəmbər məscidinin cənub-şərq minarəsinə ildırım düşdü; yanğında iki tavan, minbər və məqsurə yandı',
      en: 'Lightning struck the south-eastern minaret of the Prophet’s Mosque; the fire burned both ceilings, the minbar and the maqsura',
      ru: 'Молния ударила в юго-восточный минарет Мечети Пророка; в пожаре сгорели оба перекрытия, минбар и максура',
      tr: 'Mescid-i Nebevî’nin güneydoğu minaresine yıldırım düştü; yangında iki tavan, minber ve maksûre yandı',
      ar: 'أصابت صاعقة المئذنة الجنوبية الشرقية للمسجد النبوي، فاحترق السقفان والمنبر والمقصورة',
    },
    src: { file: 'src/components/nabawiexp/nxText.js', line: 135, text: 'On 13 Ramadan 886 (5 November 1481) lightning struck the south-eastern minaret' } },
]
