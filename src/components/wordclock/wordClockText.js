// ═══════════════════════════════════════════════════════
// /arabic-clock — «Ərəbcə söz-saat» — interfeys yazıları (5 əsas dil; əlavə dillər i18n lüğəti ilə).
// Səhifə (pages/ArabicClockPage.jsx) və prerender-in statik bloku (scripts/seo-body.mjs) eyni yazıları işlədir.
// meaning / literal — vaxtın UI dilində mənası (funksiyalar lüğətə düşmür: əlavə dillər ingiliscəni görür).
// Dini mətn yoxdur. Cəm forması yoxdur (qalan vaxt rəqəmlədir).
// ═══════════════════════════════════════════════════════

// Hər dil üçün mənanın qurucusu: base — rəqəmdəki saat (1–12), hour — ərəbcə deyilən saat, slot — 0–11
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const at = (arr, h) => arr[h - 1]
const nextOf = (h) => (h % 12) + 1

const AZ_NOM = ['bir', 'iki', 'üç', 'dörd', 'beş', 'altı', 'yeddi', 'səkkiz', 'doqquz', 'on', 'on bir', 'on iki']
const AZ_DAT = ['birə', 'ikiyə', 'üçə', 'dördə', 'beşə', 'altıya', 'yeddiyə', 'səkkizə', 'doqquza', 'ona', 'on birə', 'on ikiyə']
const AZ_GEN = ['birin', 'ikinin', 'üçün', 'dördün', 'beşin', 'altının', 'yeddinin', 'səkkizin', 'doqquzun', 'onun', 'on birin', 'on ikinin']
const AZ_ORD = ['birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yeddinci', 'səkkizinci', 'doqquzuncu', 'onuncu', 'on birinci', 'on ikinci']
const AZ_MIN = ['', 'beş', 'on', 'on beş', 'iyirmi', 'iyirmi beş', '', 'iyirmi beş', 'iyirmi', 'on beş', 'on', 'beş']
const AZ_LIT = ['', 'və beş dəqiqə', 'və on dəqiqə', 'və dörddə bir', 'və üçdə bir', 'və yarım, beş dəqiqə əskik', 'və yarım', 'və yarım və beş dəqiqə', 'üçdə bir əskik', 'dörddə bir əskik', 'on dəqiqə əskik', 'beş dəqiqə əskik']

const EN_NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const EN_ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
const EN_MIN = ['', 'Five past', 'Ten past', 'Quarter past', 'Twenty past', 'Twenty-five past', 'Half past', 'Twenty-five to', 'Twenty to', 'Quarter to', 'Ten to', 'Five to']
const EN_LIT = ['', 'and five minutes', 'and ten minutes', 'and a quarter', 'and a third', 'and a half, less five minutes', 'and a half', 'and a half and five minutes', 'less a third', 'less a quarter', 'less ten minutes', 'less five minutes']

const RU_EXACT = ['Ровно час', 'Ровно два часа', 'Ровно три часа', 'Ровно четыре часа', 'Ровно пять часов', 'Ровно шесть часов', 'Ровно семь часов', 'Ровно восемь часов', 'Ровно девять часов', 'Ровно десять часов', 'Ровно одиннадцать часов', 'Ровно двенадцать часов']
const RU_GEN = ['первого', 'второго', 'третьего', 'четвёртого', 'пятого', 'шестого', 'седьмого', 'восьмого', 'девятого', 'десятого', 'одиннадцатого', 'двенадцатого']
const RU_NOM = ['час', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать']
const RU_ORD = ['первый', 'второй', 'третий', 'четвёртый', 'пятый', 'шестой', 'седьмой', 'восьмой', 'девятый', 'десятый', 'одиннадцатый', 'двенадцатый']
const RU_MIN = ['', 'Пять минут', 'Десять минут', 'Четверть', 'Двадцать минут', 'Двадцать пять минут', 'Половина', 'Без двадцати пяти', 'Без двадцати', 'Без четверти', 'Без десяти', 'Без пяти']
const RU_LIT = ['', 'и пять минут', 'и десять минут', 'и четверть', 'и треть', 'и половина без пяти минут', 'и половина', 'и половина и пять минут', 'без трети', 'без четверти', 'без десяти минут', 'без пяти минут']

const TR_NOM = ['bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki']
const TR_ACC = ['biri', 'ikiyi', 'üçü', 'dördü', 'beşi', 'altıyı', 'yediyi', 'sekizi', 'dokuzu', 'onu', 'on biri', 'on ikiyi']
const TR_DAT = ['bire', 'ikiye', 'üçe', 'dörde', 'beşe', 'altıya', 'yediye', 'sekize', 'dokuza', 'ona', 'on bire', 'on ikiye']
const TR_ORD = ['birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu', 'onuncu', 'on birinci', 'on ikinci']
const TR_MIN = ['', 'beş', 'on', 'çeyrek', 'yirmi', 'yirmi beş', '', 'yirmi beş', 'yirmi', 'çeyrek', 'on', 'beş']
const TR_LIT = ['', 've beş dakika', 've on dakika', 've çeyrek', 've üçte bir', 've yarım, beş dakika eksik', 've yarım', 've yarım ve beş dakika', 'üçte bir eksik', 'çeyrek eksik', 'on dakika eksik', 'beş dakika eksik']

const lit = (ord, word, LIT) => (hour, slot) => [cap(`${at(ord, hour)} ${word}`), LIT[slot]].filter(Boolean).join(' ')

export const AWC_T = {
  az: {
    title: 'Ərəbcə söz-saat',
    lead: 'Vaxtı ərəbcə oxuyun: şəbəkədə indiki vaxtı deyən sözlər işıqlanır. Altında rəqəmlə vaxt, transliterasiya, məna və növbəti namaza qalan vaxt.',
    how: 'Ədəbi ərəbcədə saat sıra sayı ilə deyilir: «الساعة الرابعة» — «dördüncü saat», yəni saat dörd.',
    gridLabel: 'Söz şəbəkəsi',
    digits: 'Rəqəmlə', translit: 'Transliterasiya', meaningL: 'Mənası', literalL: 'Hərfi',
    city: 'Şəhər',
    next: (name, time) => `Növbəti namaz: ${name}, ${time}`,
    nextTomorrow: (name, time) => `Növbəti namaz: ${name}, sabah ${time}`,
    left: 'Qalan vaxt', loading: 'Namaz vaxtları yüklənir…', err: 'Namaz vaxtları yüklənmədi.', retry: 'Yenidən cəhd et',
    display: 'Ekran rejimi', exit: 'Ekran rejimindən çıx',
    displayHint: 'Məscid ekranı üçün: tam ekran, ekran sönmür.',
    wakeOff: 'Bu brauzer ekranı oyaq saxlaya bilmir — cihazın ekran ayarını yoxlayın.',
    dotsLabel: (n) => `Üstəgəl ${n} dəq`,
    schemeTitle: 'Vaxt necə deyilir',
    schemeLead: 'Dəqiqələr beşlik pilləyə aşağı yuvarlaqlaşdırılır; artıq dəqiqələri (0–4) şəbəkənin altındakı nöqtələr göstərir. 40-cı dəqiqədən sonra növbəti saat «إلا» («əskik») ilə deyilir. Nümunə — saat dörd:',
    colTime: 'Vaxt', colAr: 'Ərəbcə', colTr: 'Oxunuşu',
    note: 'Saat seçdiyiniz şəhərin saat qurşağındadır. Namaz vaxtları saytın namaz cədvəlindən hesablanır; yerli məscidin vaxtı fərqlənə bilər.',
    course: 'Ərəb əlifbası kursu',
    meaning: (base, hour, slot) => slot === 0 ? `Saat ${at(AZ_NOM, base)}`
      : slot === 6 ? cap(`${at(AZ_GEN, nextOf(base))} yarısı`)
        : slot < 6 ? cap(`${at(AZ_DAT, nextOf(base))} ${AZ_MIN[slot]} dəqiqə işləyib`)
          : cap(`${at(AZ_DAT, hour)} ${AZ_MIN[slot]} dəqiqə qalıb`),
    literal: lit(AZ_ORD, 'saat', AZ_LIT),
  },
  en: {
    title: 'Arabic word clock',
    lead: 'Read the time in Arabic: the words that tell the current time light up on the grid. Below it: the time in digits, a transliteration, the meaning and the time left until the next prayer.',
    how: 'In Modern Standard Arabic the hour is told with an ordinal number: «الساعة الرابعة» — “the fourth hour”, that is, four o’clock.',
    gridLabel: 'Word grid',
    digits: 'In digits', translit: 'Transliteration', meaningL: 'Meaning', literalL: 'Word for word',
    city: 'City',
    next: (name, time) => `Next prayer: ${name}, ${time}`,
    nextTomorrow: (name, time) => `Next prayer: ${name}, tomorrow ${time}`,
    left: 'Time left', loading: 'Loading prayer times…', err: 'Prayer times could not be loaded.', retry: 'Try again',
    display: 'Display mode', exit: 'Exit display mode',
    displayHint: 'For a mosque screen: full screen, and the screen stays on.',
    wakeOff: 'This browser cannot keep the screen on — check the device’s screen settings.',
    dotsLabel: (n) => `Plus ${n} min`,
    schemeTitle: 'How the time is told',
    schemeLead: 'Minutes are rounded down to the nearest five; the dots under the grid show the extra minutes (0–4). From minute 40 the next hour is used with «إلا» (“less”). Example — four o’clock:',
    colTime: 'Time', colAr: 'Arabic', colTr: 'Reading',
    note: 'The clock follows the time zone of the city you chose. Prayer times are calculated from the site’s prayer timetable; your local mosque may differ.',
    course: 'Arabic alphabet course',
    meaning: (base, hour, slot) => slot === 0 ? `${cap(at(EN_NUM, base))} o’clock`
      : `${EN_MIN[slot]} ${at(EN_NUM, slot > 6 ? hour : base)}`,
    literal: (hour, slot) => [`The ${at(EN_ORD, hour)} hour`, EN_LIT[slot]].filter(Boolean).join(' '),
  },
  ru: {
    title: 'Арабские часы из слов',
    lead: 'Читайте время по-арабски: на сетке загораются слова, которыми называется текущее время. Ниже — время цифрами, транслитерация, перевод и сколько осталось до следующего намаза.',
    how: 'В литературном арабском час называют порядковым числительным: «الساعة الرابعة» — «четвёртый час», то есть четыре часа.',
    gridLabel: 'Сетка слов',
    digits: 'Цифрами', translit: 'Транслитерация', meaningL: 'Значение', literalL: 'Дословно',
    city: 'Город',
    next: (name, time) => `Следующий намаз: ${name}, ${time}`,
    nextTomorrow: (name, time) => `Следующий намаз: ${name}, завтра в ${time}`,
    left: 'Осталось', loading: 'Загрузка времени намаза…', err: 'Не удалось загрузить время намаза.', retry: 'Повторить',
    display: 'Режим экрана', exit: 'Выйти из режима экрана',
    displayHint: 'Для экрана в мечети: во весь экран, экран не гаснет.',
    wakeOff: 'Этот браузер не может держать экран включённым — проверьте настройки экрана устройства.',
    dotsLabel: (n) => `Плюс ${n} мин`,
    schemeTitle: 'Как называют время',
    schemeLead: 'Минуты округляются вниз до пяти; лишние минуты (0–4) показывают точки под сеткой. С 40-й минуты называют следующий час со словом «إلا» («без»). Пример — четыре часа:',
    colTime: 'Время', colAr: 'По-арабски', colTr: 'Чтение',
    note: 'Часы идут по часовому поясу выбранного города. Время намаза рассчитывается по расписанию сайта; в вашей мечети оно может отличаться.',
    course: 'Курс арабского алфавита',
    meaning: (base, hour, slot) => slot === 0 ? at(RU_EXACT, base)
      : slot <= 6 ? `${RU_MIN[slot]} ${at(RU_GEN, nextOf(base))}`
        : `${RU_MIN[slot]} ${at(RU_NOM, hour)}`,
    literal: lit(RU_ORD, 'час', RU_LIT),
  },
  tr: {
    title: 'Arapça kelime saati',
    lead: 'Saati Arapça okuyun: ızgarada şu anki saati söyleyen kelimeler yanar. Altında rakamla saat, transliterasyon, anlam ve sonraki namaza kalan süre.',
    how: 'Fasih Arapçada saat sıra sayısıyla söylenir: «الساعة الرابعة» — “dördüncü saat”, yani saat dört.',
    gridLabel: 'Kelime ızgarası',
    digits: 'Rakamla', translit: 'Transliterasyon', meaningL: 'Anlamı', literalL: 'Kelimesi kelimesine',
    city: 'Şehir',
    next: (name, time) => `Sonraki namaz: ${name}, ${time}`,
    nextTomorrow: (name, time) => `Sonraki namaz: ${name}, yarın ${time}`,
    left: 'Kalan süre', loading: 'Namaz vakitleri yükleniyor…', err: 'Namaz vakitleri yüklenemedi.', retry: 'Tekrar dene',
    display: 'Ekran modu', exit: 'Ekran modundan çık',
    displayHint: 'Cami ekranı için: tam ekran, ekran kapanmaz.',
    wakeOff: 'Bu tarayıcı ekranı açık tutamıyor — cihazın ekran ayarlarını kontrol edin.',
    dotsLabel: (n) => `Artı ${n} dk`,
    schemeTitle: 'Saat nasıl söylenir',
    schemeLead: 'Dakikalar beşin katına aşağı yuvarlanır; artan dakikaları (0–4) ızgaranın altındaki noktalar gösterir. 40. dakikadan sonra sonraki saat «إلا» (“eksik”) ile söylenir. Örnek — saat dört:',
    colTime: 'Saat', colAr: 'Arapça', colTr: 'Okunuşu',
    note: 'Saat seçtiğiniz şehrin saat dilimine göredir. Namaz vakitleri sitenin namaz takviminden hesaplanır; yerel caminin vakti farklı olabilir.',
    course: 'Arap alfabesi kursu',
    meaning: (base, hour, slot) => slot === 0 ? `Saat ${at(TR_NOM, base)}`
      : slot === 6 ? cap(`${at(TR_NOM, base)} buçuk`)
        : slot < 6 ? cap(`${at(TR_ACC, base)} ${TR_MIN[slot]} geçiyor`)
          : cap(`${at(TR_DAT, hour)} ${TR_MIN[slot]} var`),
    literal: lit(TR_ORD, 'saat', TR_LIT),
  },
  ar: {
    title: 'الساعة العربية بالكلمات',
    lead: 'اقرأ الوقت بالعربية: تضيء في الشبكة الكلمات التي تعبّر عن الوقت الحالي. وتحتها الوقت بالأرقام، والنطق بالحروف اللاتينية، والوقت المتبقي حتى الصلاة التالية.',
    how: 'في العربية الفصحى تُذكر الساعة بالعدد الترتيبي: «الساعة الرابعة».',
    gridLabel: 'شبكة الكلمات',
    digits: 'بالأرقام', translit: 'النطق اللاتيني', meaningL: 'المعنى', literalL: 'حرفيًا',
    city: 'المدينة',
    next: (name, time) => `الصلاة التالية: ${name}، ${time}`,
    nextTomorrow: (name, time) => `الصلاة التالية: ${name}، غدًا ${time}`,
    left: 'الوقت المتبقي', loading: 'جارٍ تحميل مواقيت الصلاة…', err: 'تعذّر تحميل مواقيت الصلاة.', retry: 'أعد المحاولة',
    display: 'وضع الشاشة', exit: 'الخروج من وضع الشاشة',
    displayHint: 'لشاشة المسجد: ملء الشاشة، ولا تنطفئ الشاشة.',
    wakeOff: 'لا يستطيع هذا المتصفح إبقاء الشاشة مضاءة — راجع إعدادات شاشة الجهاز.',
    dotsLabel: (n) => `زائد ${n} د`,
    schemeTitle: 'كيف يُقال الوقت',
    schemeLead: 'تُقرَّب الدقائق إلى أقرب خمس دقائق نزولًا، وتُظهر النقاط تحت الشبكة الدقائق الزائدة (0–4). ومن الدقيقة الأربعين تُذكر الساعة التالية مع «إلا». مثال — الساعة الرابعة:',
    colTime: 'الوقت', colAr: 'بالعربية', colTr: 'النطق',
    note: 'تتبع الساعة المنطقة الزمنية للمدينة التي اخترتها. تُحسب مواقيت الصلاة من جدول الموقع، وقد يختلف توقيت مسجدك.',
    course: 'دورة الحروف العربية',
    // العربية: الجملة نفسها هي المعنى — لا تكرار
    meaning: () => '',
    literal: () => '',
  },
}
