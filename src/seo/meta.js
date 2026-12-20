// ═══════════════════════════════════════════════════════
// Muslims.cc — Səhifə başına SEO mətnləri
//
// META[key][lang] = { t: <title>, d: <description> }
//
// Hər dil üçün hər səhifə doldurulmayıb; boşluqlar FALLBACK
// zənciri ilə örtülür (bax: pickMeta). Açarı ümumiyyətlə olmayan
// səhifə ana səhifənin mətnini alır — ona görə noindex səhifələrin
// (admin, notfound) da burada öz girişi var. Yeni tərcümə əlavə etmək
// üçün sadəcə müvafiq dil açarını yaz — kod dəyişikliyi lazım deyil.
//
// QAYDALAR (Google üçün):
//   • title  ≤ ~60 simvol + " | <brend adı>" şəkilçisi (dilə görə)
//   • description 140-160 simvol, fərqləndirici və hərəkətə çağıran
//   • Hər səhifədə UNİKAL mətn — təkrar = duplicate content
//   • DİL QAYDASI: hər mətn TAMAMİLƏ öz dilində — az mətnində türkcə
//     söz ("ve", "ile", "için") və türkcə apostrof şəkilçisi ("Allah'ın")
//     olmur; tr mətnində "ə" hərfi olmur.
//
// Brend adı src/config/brand.js-dən gəlir. İmport yolunda .js
// uzantısı vacibdir — prerender bu faylı adi Node ilə yükləyir.
//
// Tarixçə: 2026-09 — 2026-10 arası sayt bir məscidin saytı idi; məscidə
// aid səhifə (/mosque) silindi (server onu /about-a 301 ilə yönləndirir),
// camaat/elanlar/ianə səhifələri isə ümumi platforma mətnləri ilə qaldı.
// ═══════════════════════════════════════════════════════

import { BRAND, brandName } from '../config/brand.js'
import { withBrand } from './title.js'
import { INTL_QURAN_LIST } from './intlMeta.js'
import { txt, uiDictLang } from '../utils/uiText.js'

// Uyğunluq üçün saxlanılıb — dilə görə ad üçün brandName(lang) istifadə et
export const SUFFIX = BRAND.name.az

// Dil boşluğu olduqda hansı dilə düşmək
const FALLBACK = {
  az: ['az'],
  en: ['en', 'az'],
  ru: ['ru', 'en', 'az'],
  tr: ['tr', 'en', 'az'],
  ar: ['ar', 'en', 'az'],
}

export const META = {
  home: {
    az: { t: 'Quran, Namaz Vaxtları, Hədis və Dua — İslami Platforma',
          d: '50 dildə 30-dan çox bölməli pulsuz İslami platforma: Quran oxu və dinlə, namaz vaxtları, 650+ hədis, dua, zikr sayğacı, zəkat və qiblə. Reklamsız.' },
    en: { t: 'Quran, Prayer Times, Hadith & Dua — Islamic Platform',
          d: 'A free Islamic platform with 30+ sections in 50 languages: read and listen to the Quran, prayer times, 650+ hadith, duas, dhikr, zakat and qibla. No ads.' },
    ru: { t: 'Коран, время намаза, хадисы и дуа — исламская платформа',
          d: 'Бесплатная исламская платформа: более 30 разделов на 50 языках. Читайте и слушайте Коран, время намаза, 650+ хадисов, дуа, зикр, закят и кибла.' },
    tr: { t: 'Kuran, Namaz Vakitleri, Hadis ve Dua — İslami Platform',
          d: '50 dilde 30’dan fazla bölümlü ücretsiz İslami platform: Kuran oku ve dinle, namaz vakitleri, 650+ hadis, dua, zikir, zekât ve kıble. Reklamsız.' },
    ar: { t: 'القرآن ومواقيت الصلاة والحديث والدعاء — منصة إسلامية',
          d: 'منصة إسلامية مجانية بأكثر من ٣٠ قسماً بخمسين لغة: اقرأ القرآن واستمع إليه، ومواقيت الصلاة، وأكثر من ١١٠٠ حديثاً، والأدعية والأذكار والزكاة والقبلة. بلا إعلانات.' },
  },

  // ── Camaat, elanlar, ianə ──
  // Məscid dövründən qalan, indi ÜMUMİ olan səhifələr: konkret məscid adı,
  // ünvanı və ya ianə rekvizitləri vəd edilmir (saytda ödəniş qəbul olunmur).
  jamaat: {
    az: { t: 'Camaat və Cümə Namazı — Fəziləti və Vaxtları',
          d: 'Camaat və cümə namazının fəziləti haqqında ayə və hədislər, bugünkü namaz vaxtları və yaxınlıqdakı məscidi tapmaq üçün keçid — hamısı bir səhifədə.' },
    en: { t: 'Congregational & Friday Prayer — Virtues and Times',
          d: 'Verses and hadith on the virtues of praying in congregation and the Friday prayer, today’s prayer times and a quick way to find a mosque near you.' },
    ru: { t: 'Коллективный и пятничный намаз — достоинства и время',
          d: 'Аяты и хадисы о достоинстве коллективного и пятничного намаза, сегодняшнее время намаза и быстрый поиск ближайшей мечети — на одной странице.' },
    tr: { t: 'Cemaat ve Cuma Namazı — Fazileti ve Vakitleri',
          d: 'Cemaatle ve cuma namazı kılmanın fazileti hakkında ayet ve hadisler, bugünkü namaz vakitleri ve yakınınızdaki camiyi bulmak için bağlantı bir arada.' },
    ar: { t: 'صلاة الجماعة والجمعة — فضلها ومواقيتها',
          d: 'آيات وأحاديث في فضل صلاة الجماعة وصلاة الجمعة، مع مواقيت الصلاة لهذا اليوم ورابط سريع للعثور على أقرب مسجد إليك، في صفحة واحدة.' },
  },

  announcements: {
    az: { t: 'Elanlar — Muslims.cc Yenilikləri və İslami Günlər',
          d: 'Muslims.cc elanları: saytdakı yeniliklər, mübarək günlər və İslami tarixlər haqqında xatırlatmalar. Yeni elanı qaçırmamaq üçün bildirişləri aktivləşdirin.' },
    en: { t: 'Announcements — Muslims.cc News & Islamic Days',
          d: 'Muslims.cc announcements: what is new on the site, plus reminders of blessed days and Islamic dates. Turn on notifications so you never miss one.' },
    ru: { t: 'Объявления — новости Muslims.cc и исламские дни',
          d: 'Объявления Muslims.cc: новое на сайте, а также напоминания о благословенных днях и исламских датах. Включите уведомления, чтобы не пропустить новое.' },
    tr: { t: 'Duyurular — Muslims.cc Haberleri ve Mübarek Günler',
          d: 'Muslims.cc duyuruları: sitedeki yenilikler, mübarek günler ve İslami tarihler hakkında hatırlatmalar. Yeni duyuruları kaçırmamak için bildirimleri açın.' },
    ar: { t: 'الإعلانات — أخبار Muslims.cc والأيام الإسلامية',
          d: 'إعلانات Muslims.cc: الجديد في الموقع، مع التذكير بالأيام المباركة والمناسبات الإسلامية. فعّل الإشعارات حتى لا يفوتك أي إعلان جديد.' },
  },

  donate: {
    az: { t: 'Xeyriyyə və ianə — sədəqə bələdçisi',
          d: 'Sədəqə və ianənin fəziləti, kimə və necə vermək haqqında bələdçi, zəkat kalkulyatoru və şəxsi sədəqə gündəliyi. Saytda ödəniş rekvizitləri yoxdur.' },
    en: { t: 'Charity & Giving — A Guide to Sadaqah',
          d: 'A guide to the virtue of sadaqah and giving, who to give to and how, plus a zakat calculator and a personal sadaqah journal. No payment details here.' },
    ru: { t: 'Благотворительность — путеводитель по садаке',
          d: 'Достоинство садаки и пожертвований, кому и как давать, калькулятор закята и личный дневник садаки. Платёжных реквизитов на сайте нет.' },
    tr: { t: 'Hayır ve Bağış — Sadaka Rehberi',
          d: 'Sadaka ve bağışın fazileti, kime ve nasıl verileceğine dair rehber, zekât hesaplama aracı ve kişisel sadaka günlüğü. Sitede ödeme bilgisi yoktur.' },
    ar: { t: 'الصدقة والتبرع — دليل العطاء',
          d: 'دليل لفضل الصدقة والتبرع، ولمن تُعطى وكيف، مع حاسبة الزكاة وسجل شخصي للصدقات. لا توجد في الموقع أي بيانات للدفع.' },
  },

  quran: {
    az: { t: 'Quran Oxu — 114 Surə, Tərcümə, Audio və Təfsir',
          d: 'Quranın bütün 114 surəsini onlayn oxu: ərəb mətni, Azərbaycan tərcüməsi, audio qiraət, təfsir, ayə axtarışı və əlfəcinlər. Pulsuz və reklamsız.' },
    en: { t: 'Read the Quran — 114 Surahs, Translation & Audio',
          d: 'Read all 114 surahs of the Quran online with Arabic text, translation in 50 languages, audio recitation, tafsir, verse search and bookmarks. Free, no ads.' },
    ru: { t: 'Читать Коран онлайн — 114 сур, перевод и аудио',
          d: 'Читайте все 114 сур Корана онлайн: арабский текст, перевод на 50 языков, аудио-чтение, тафсир, поиск по аятам и закладки. Бесплатно и без рекламы.' },
    tr: { t: 'Kuran Oku — 114 Sure, Meal, Dinle ve Tefsir',
          d: 'Kuran-ı Kerim’in 114 suresini online oku: Arapça metin, meal, sesli dinleme, tefsir, ayet arama ve yer imleri. Ücretsiz ve reklamsız.' },
    ar: { t: 'اقرأ القرآن الكريم — ١١٤ سورة مع الترجمة والصوت',
          d: 'اقرأ سور القرآن الكريم كاملة مع النص العربي والترجمة إلى خمسين لغة والتلاوة الصوتية والتفسير والبحث في الآيات والإشارات المرجعية. مجاناً وبدون إعلانات.' },
  },

  prayer: {
    az: { t: 'Namaz Vaxtları — Azərbaycanın 75 Şəhəri, Əzan Bildirişi',
          d: 'Bakı, Gəncə, Şəki, Lənkəran və Azərbaycanın daha 70+ şəhəri üçün dəqiq namaz vaxtları: Sübh, Günorta, Əsr, Məğrib, İşa. Əzan bildirişi, geri sayım və həftəlik statistika.' },
    en: { t: 'Prayer Times — Salah Times & Adhan Alerts',
          d: 'Accurate prayer times for 98 cities, 75 of them in Azerbaijan: Fajr, Dhuhr, Asr, Maghrib and Isha, with adhan notifications and a live countdown.' },
    ru: { t: 'Время намаза — расписание и уведомления азана',
          d: 'Точное время намаза для 98 городов, из них 75 в Азербайджане: Фаджр, Зухр, Аср, Магриб, Иша. Уведомления азана, обратный отсчёт до следующего намаза и недельная статистика.' },
    tr: { t: 'Namaz Vakitleri — Şehirlere Göre Ezan Saatleri',
          d: 'Azerbaycan’ın 75 şehri dahil 98 şehir için doğru namaz vakitleri: İmsak, Öğle, İkindi, Akşam, Yatsı. Ezan bildirimi, sonraki vakte geri sayım ve haftalık namaz istatistikleri.' },
    ar: { t: 'مواقيت الصلاة — أوقات دقيقة وتنبيهات الأذان',
          d: 'مواقيت الصلاة الدقيقة لـ ٩٨ مدينة، منها ٧٥ في أذربيجان: الفجر والظهر والعصر والمغرب والعشاء. تنبيهات الأذان والعد التنازلي للصلاة القادمة وإحصاءات أسبوعية.' },
  },

  ramadan: {
    az: { t: 'İmsakiyyə — Ramazan təqvimi, səhur və iftar vaxtları',
          d: 'Seçdiyiniz şəhər üçün Ramazan ayının imsakiyyəsi: hər gün imsak (səhur), namaz vaxtları və iftar. İftara canlı geri sayım, çap üçün cədvəl.' },
    en: { t: 'Ramadan Timetable — Suhoor and Iftar Times',
          d: 'The full Ramadan timetable for your city: imsak (end of suhoor), prayer times and iftar for every day, a live countdown to iftar and a printable table.' },
    ru: { t: 'Расписание на Рамадан — время сухура и ифтара',
          d: 'Расписание Рамадана для вашего города: имсак (окончание сухура), время намазов и ифтар на каждый день, обратный отсчёт до ифтара и таблица для печати.' },
    tr: { t: 'İmsakiye — Ramazan Sahur ve İftar Vakitleri',
          d: 'Seçtiğiniz şehir için Ramazan imsakiyesi: her gün imsak (sahur), namaz vakitleri ve iftar. İftara canlı geri sayım ve yazdırılabilir tablo.' },
    ar: { t: 'إمساكية رمضان — مواعيد السحور والإفطار',
          d: 'إمساكية شهر رمضان لمدينتك: وقت الإمساك ومواقيت الصلاة والإفطار لكل يوم، مع عدّ تنازلي حتى الإفطار وجدول قابل للطباعة.' },
  },

  // Say: təkrarsız 1394 hədis (Quran ayələri və "Məşhur" sözlər sayılmır) →
  // "650+" — data/siteStats.js-dəki HADITH_COUNT ilə eyni. 15 mövzu.
  // "Səhih" yazılmır — toplu yalnız səhih hədislərdən ibarət deyil.
  hadith: {
    az: { t: 'Hədis Toplusu — 650+ Hədis, 15 Mövzu',
          d: '650-dən çox hədisi mövzu üzrə oxu: iman, namaz, əxlaq, ailə, elm və daha çox. Axtarış, favoritlər və paylaşma ilə. Buxari və Müslim mənbələri.' },
    en: { t: 'Hadith Collection — 650+ Hadith by Topic',
          d: 'Browse over 650 hadith across 15 topics: faith, prayer, character, family, knowledge and more. Full-text search, favourites and one-tap sharing.' },
    ru: { t: 'Сборник хадисов — 650+ хадисов по темам',
          d: 'Более 650 хадисов по 15 темам: вера, намаз, нравственность, семья, знание и другое. Поиск по тексту, избранное и быстрый обмен.' },
    tr: { t: 'Hadis Koleksiyonu — 650+ Hadis, 15 Konu',
          d: '650’den fazla hadisi konularına göre oku: iman, namaz, ahlak, aile, ilim ve daha fazlası. Arama, favoriler ve paylaşma özellikleriyle.' },
    ar: { t: 'مجموعة الأحاديث — أكثر من ١١٠٠ حديثًا',
          d: 'تصفح أكثر من ١١٠٠ حديثًا في ١٥ موضوعاً: الإيمان والصلاة والأخلاق والأسرة والعلم وغيرها، مع البحث الكامل والمفضلة والمشاركة.' },
  },

  duas: {
    az: { t: 'Dualar və Əzkar — 80+ Səhih Gündəlik Dua',
          d: 'Quran və səhih sünnədən gündəlik həyat üçün 80+ dua və zikr: səhər-axşam əzkarı, yemək, yuxu, səfər, çətinlik duaları. Ərəb mətni, transkripsiya və tərcümə ilə.' },
    en: { t: 'Duas & Adhkar — 80+ Authentic Daily Supplications',
          d: '80+ duas and adhkar from the Quran and authentic Sunnah: morning and evening, food, sleep, travel and hardship — Arabic, transliteration and translation.' },
    ru: { t: 'Дуа и азкары — более 80 достоверных ежедневных мольб',
          d: 'Более 80 дуа и азкаров из Корана и достоверной Сунны на каждый день: утренние и вечерние поминания, еда, сон, путешествие, трудности. С арабским текстом и переводом.' },
    tr: { t: 'Dualar ve Ezkâr — 80+ Sahih Günlük Dua',
          d: 'Kuran ve sahih sünnetten günlük hayat için 80+ dua ve zikir: sabah-akşam ezkârı, yemek, uyku, yolculuk ve sıkıntı duaları. Arapça metin, okunuşu ve meali ile.' },
    ar: { t: 'الأدعية والأذكار — أكثر من ٨٠ دعاءً يوميًا صحيحًا',
          d: 'أكثر من ٨٠ دعاءً وذكرًا من القرآن والسنة الصحيحة للحياة اليومية: أذكار الصباح والمساء، والطعام، والنوم، والسفر، والكرب، مع النص العربي والترجمة.' },
  },

  dhikr: {
    az: { t: 'Zikr sayğacı — rəqəmsal təsbih',
          d: 'Onlayn rəqəmsal təsbih: SubhanAllah, Alhamdulillah, Allahu Əkbər zikrlərini say. Vibrasiya, hədəf təyini və sessiya tarixçəsi ilə.' },
    en: { t: 'Dhikr Counter — Digital Tasbih Online',
          d: 'A digital tasbih counter for SubhanAllah, Alhamdulillah and Allahu Akbar. Set a target, feel haptic feedback on each count and track your session history.' },
    ru: { t: 'Счётчик зикра — электронные чётки онлайн',
          d: 'Электронные чётки для зикра: СубханАллах, Альхамдулиллях, Аллаху Акбар. Установка цели, вибрация при счёте и история сессий.' },
    tr: { t: 'Zikir Sayacı — Dijital Tesbih',
          d: 'Online dijital tesbih: Sübhanallah, Elhamdülillah, Allahu Ekber zikirlerini çek. Hedef belirleme, titreşim ve oturum geçmişi ile.' },
    ar: { t: 'عداد الذكر — سبحة إلكترونية',
          d: 'سبحة إلكترونية للذكر: سبحان الله، والحمد لله، والله أكبر. حدد هدفك، واشعر بالاهتزاز مع كل عدّة، وتابع سجل جلساتك.' },
  },

  names: {
    az: { t: 'Allahın 99 Adı — Əsmaül Hüsna, Məna və Tələffüz',
          d: 'Allahın 99 gözəl adı (Əsmaül Hüsna): ərəb yazılışı, oxunuşu, Azərbaycan dilində mənası və izahı. Axtarış və əzbərləmə rejimi ilə.' },
    en: { t: '99 Names of Allah — Asmaul Husna with Meanings',
          d: 'All 99 beautiful names of Allah (Asmaul Husna) with Arabic script, transliteration, meaning and explanation. Includes search and memorisation mode.' },
    ru: { t: '99 имён Аллаха — Асма уль-Хусна со значениями',
          d: 'Все 99 прекрасных имён Аллаха (Асма уль-Хусна): арабское написание, транскрипция, значение и пояснение. С поиском и режимом заучивания.' },
    tr: { t: 'Allah’ın 99 İsmi — Esmaül Hüsna ve Anlamları',
          d: 'Allah’ın 99 güzel ismi (Esmaül Hüsna): Arapça yazılışı, okunuşu, anlamı ve açıklaması. Arama ve ezberleme modu ile.' },
    ar: { t: 'أسماء الله الحسنى — ٩٩ اسماً مع المعاني',
          d: 'أسماء الله الحسنى التسعة والتسعون مع الرسم العربي والنطق والمعنى والشرح، مع خاصية البحث ووضع الحفظ.' },
  },

  zakat: {
    az: { t: 'Zəkat Kalkulyatoru — Nisab Hesabı, 8 Valyuta',
          d: 'Zəkatını dəqiq hesabla: nağd pul, bank qalığı, qızıl, gümüş və ticarət malı. Nisab həddi avtomatik yoxlanılır, 8 valyuta dəstəklənir.' },
    en: { t: 'Zakat Calculator — Nisab Check in 8 Currencies',
          d: 'Calculate your zakat accurately from cash, bank savings, gold, silver and trade goods. The nisab threshold is checked automatically across 8 currencies.' },
    ru: { t: 'Калькулятор закята — расчёт нисаба в 8 валютах',
          d: 'Точно рассчитайте закят с наличных, банковских сбережений, золота, серебра и товаров. Порог нисаба проверяется автоматически в 8 валютах.' },
    tr: { t: 'Zekât Hesaplama — Nisap Hesabı, 8 Para Birimi',
          d: 'Zekâtını doğru hesapla: nakit, banka birikimi, altın, gümüş ve ticaret malı. Nisap sınırı otomatik kontrol edilir, 8 para birimi desteklenir.' },
    ar: { t: 'حاسبة الزكاة — حساب النصاب بثماني عملات',
          d: 'احسب زكاتك بدقة من النقد والمدخرات البنكية والذهب والفضة وعروض التجارة. يُحتسب حد النصاب تلقائياً بثماني عملات.' },
  },

  qibla: {
    az: { t: 'Qiblə İstiqaməti — GPS və Kompasla Kəbə Yönü',
          d: 'Olduğun yerdən Kəbəyə dəqiq qiblə istiqamətini tap. GPS və telefon kompası ilə işləyir, açı dərəcəsi və Məkkəyə məsafə göstərilir.' },
    en: { t: 'Qibla Direction Compass Online — Find the Kaaba Now',
          d: 'Find the qibla direction instantly: a free online qibla compass with live phone sensor, camera view and map to the Kaaba. Exact bearing and distance — no app.' },
    ru: { t: 'Направление киблы — компас на Каабу по GPS',
          d: 'Определите точное направление киблы на Каабу из любой точки. Работает с GPS и компасом телефона, показывает угол и расстояние до Мекки.' },
    tr: { t: 'Kıble Yönü — GPS ve Pusula ile Kâbe Yönü',
          d: 'Bulunduğun yerden Kâbe’ye tam kıble yönünü bul. GPS ve telefon pusulası ile çalışır, açı derecesi ve Mekke’ye uzaklık gösterilir.' },
    ar: { t: 'اتجاه القبلة — بوصلة القبلة أونلاين لتحديد الكعبة',
          d: 'حدد اتجاه القبلة فورًا: بوصلة قبلة مجانية أونلاين بمستشعر الهاتف والكاميرا وخريطة إلى الكعبة، مع زاوية الاتجاه والمسافة إلى مكة — دون تطبيق.' },
  },

  calendar: {
    az: { t: 'İslami Təqvim — Hicri Tarix və Bayram Günləri',
          d: 'Bugünkü hicri tarixi öyrən, miladi təqvimlə müqayisə et. Ramazan, Qurban bayramı, Aşura və digər mübarək günlər üçün xatırlatma qur.' },
    en: { t: 'Islamic Calendar — Hijri Date & Holy Days',
          d: 'See today’s Hijri date alongside the Gregorian calendar. Track Ramadan, Eid al-Fitr, Eid al-Adha, Ashura and other blessed days with reminders.' },
    ru: { t: 'Исламский календарь — дата по хиджре и праздники',
          d: 'Узнайте сегодняшнюю дату по хиджре рядом с григорианским календарём. Отслеживайте Рамадан, Ураза-байрам, Курбан-байрам и Ашуру с напоминаниями.' },
    tr: { t: 'İslami Takvim — Hicri Tarih ve Mübarek Günler',
          d: 'Bugünün hicri tarihini öğren, miladi takvimle karşılaştır. Ramazan, Ramazan Bayramı, Kurban Bayramı ve Aşure için hatırlatma kur.' },
    ar: { t: 'التقويم الهجري — التاريخ الهجري والأيام المباركة',
          d: 'اعرف تاريخ اليوم بالهجري إلى جانب التقويم الميلادي، وتابع رمضان وعيد الفطر وعيد الأضحى وعاشوراء وغيرها مع التذكيرات.' },
  },

  tracker: {
    az: { t: 'Namaz İzləyicisi — Seriya, Hesabat və Qəza Sayğacı',
          d: 'Beş vaxt namazı qeyd et: vaxtında, qəza və ya qılınmayıb. Ardıcıl gün seriyası, həftəlik və aylıq hesabat, qəza sayğacı. Məlumat yalnız cihazında qalır.' },
    en: { t: 'Prayer Tracker — Streaks, Reports & Qada Counter',
          d: 'Log the five daily prayers as on time, made up or missed. Day streaks, weekly and monthly reports and a qada counter. Your data stays on your device.' },
    ru: { t: 'Трекер намазов — серии, отчёты и счётчик каза',
          d: 'Отмечайте пять намазов: вовремя, каза или пропущен. Серии дней, недельный и месячный отчёт, счётчик каза. Данные остаются на вашем устройстве.' },
    tr: { t: 'Namaz Takibi — Seri, Rapor ve Kaza Sayacı',
          d: 'Beş vakit namazı işaretle: vaktinde, kaza veya kılınmadı. Gün serisi, haftalık ve aylık rapor, kaza sayacı. Verilerin cihazında kalır.' },
    ar: { t: 'متابعة الصلاة — السلاسل والتقارير وعدّاد القضاء',
          d: 'سجّل الصلوات الخمس: في وقتها أو قضاءً أو فائتة. أيام متتالية وتقرير أسبوعي وشهري وعدّاد للقضاء. تبقى بياناتك على جهازك.' },
  },

  babynames: {
    az: { t: 'Müsəlman uşaq adları və mənaları — oğlan və qız adları',
          d: 'Oğlan və qız üçün müsəlman adları: ərəbcə yazılışı, mənası, Quranda neçə dəfə keçdiyi və bu adı daşıyan səhabə. Peyğəmbər və səhabə adları.' },
    en: { t: 'Muslim Baby Names and Meanings — Boys and Girls',
          d: 'Muslim names for boys and girls: Arabic spelling, meaning, how often the name occurs in the Quran and the Companion who bore it. Names of prophets and Companions.' },
    ru: { t: 'Мусульманские имена для детей и их значения',
          d: 'Мусульманские имена для мальчиков и девочек: написание по-арабски, значение, сколько раз имя встречается в Коране и сподвижник с этим именем.' },
    ar: { t: 'أسماء إسلامية للمواليد ومعانيها — أولاد وبنات',
          d: 'أسماء إسلامية للأولاد والبنات: الرسم العربي والمعنى وعدد ورود الاسم في القرآن والصحابي الذي حمله. أسماء الأنبياء والصحابة.' },
    tr: { t: 'Müslüman Bebek İsimleri ve Anlamları — Erkek ve Kız',
          d: 'Erkek ve kız çocukları için Müslüman isimleri: Arapça yazılışı, anlamı, Kur’an’da kaç kez geçtiği ve bu ismi taşıyan sahabe. Peygamber ve sahabe isimleri.' },
  },

  namecalligraphy: {
    az: { t: 'Adın ərəb xəttilə — adını ərəbcə yaz və paylaş',
          d: 'Adınızı yazın: ərəbcə yazılışı qələm hərəkəti ilə görünür (nəsx, rüq‘ə, kufi), sonra barmağınızla üstündən yazın və kart kimi paylaşın.' },
    en: { t: 'Your Name in Arabic Calligraphy — Write It and Share',
          d: 'Type your name: see it written in Arabic with a pen-stroke animation (Naskh, Ruqʿah, Kufi), trace it with your finger and share it as a card.' },
    ru: { t: 'Ваше имя арабской каллиграфией — напишите и поделитесь',
          d: 'Введите имя: оно появится арабским письмом, словно пишется пером (насх, рук‘а, куфи); обведите его пальцем и поделитесь карточкой.' },
    ar: { t: 'اسمك بالخط العربي — اكتبه وشاركه',
          d: 'اكتب اسمك لتراه مكتوبًا بالعربية بحركة القلم (النسخ والرقعة والكوفي)، ثم تتبّعه بإصبعك وشاركه بطاقةً.' },
    tr: { t: 'Adın Arap Hattıyla — Adını Arapça Yaz ve Paylaş',
          d: 'Adınızı yazın: Arapça yazılışı kalem hareketiyle belirir (nesih, rika, kûfî); sonra parmağınızla üzerinden yazın ve kart olarak paylaşın.' },
  },

  arabic: {
    az: { t: 'Ərəb əlifbası və Quran oxumağı öyrən — pulsuz kurs',
          d: 'Yeni müsəlmanlar və uşaqlar üçün addım-addım: 28 hərf və səsləri, hərəkələr, hecalar, Fatihə və qısa surələr söz-söz, təcvidin əsasları və yoxlama oyunları.' },
    en: { t: 'Learn the Arabic Alphabet and Quran Reading — Free Course',
          d: 'A step-by-step course for new Muslims and kids: the 28 letters with audio, vowel marks, syllables, Al-Fatiha and short surahs word by word, tajweed basics and quizzes.' },
    ru: { t: 'Арабский алфавит и чтение Корана — бесплатный курс',
          d: 'Пошаговый курс для новых мусульман и детей: 28 букв с озвучкой, огласовки, слоги, Аль-Фатиха и короткие суры слово за словом, основы таджвида и проверочные тесты.' },
    ar: { t: 'تعلّم الحروف العربية وقراءة القرآن — دورة مجانية',
          d: 'دورة متدرجة للمسلمين الجدد والأطفال: الحروف الثمانية والعشرون بالصوت، والحركات، والمقاطع، والفاتحة والسور القصيرة كلمةً كلمة، وأساسيات التجويد واختبارات قصيرة.' },
    tr: { t: 'Arap Alfabesi ve Kur’an Okumayı Öğren — Ücretsiz Kurs',
          d: 'Yeni Müslümanlar ve çocuklar için adım adım: sesli 28 harf, harekeler, heceler, Fâtiha ve kısa sureler kelime kelime, tecvidin temelleri ve kısa sınavlar.' },
  },

  prayerguide: {
    az: { t: 'Namaz Necə Qılınır — Addım-Addım Namaz Öyrən',
          d: 'Namazı sıfırdan öyrən: dəstəmaz, qiyam, rüku, səcdə və təşəhhüd addım-addım. Hər rükət üçün ərəb duaları, oxunuşu və tərcüməsi ilə.' },
    en: { t: 'How to Pray Salah — Step-by-Step Prayer Guide',
          d: 'Learn to pray salah from scratch: wudu, qiyam, ruku, sujud and tashahhud explained step by step, with the Arabic duas, transliteration and translation.' },
    ru: { t: 'Как совершать намаз — пошаговое руководство',
          d: 'Научитесь совершать намаз с нуля: омовение, кыям, руку, суджуд и ташаххуд шаг за шагом, с арабскими дуа, транскрипцией и переводом.' },
    tr: { t: 'Namaz Nasıl Kılınır — Adım Adım Namaz Rehberi',
          d: 'Namazı sıfırdan öğren: abdest, kıyam, rükû, secde ve tahiyyat adım adım. Her rekât için Arapça dualar, okunuşu ve meali ile.' },
    ar: { t: 'كيفية أداء الصلاة — دليل خطوة بخطوة',
          d: 'تعلّم الصلاة من البداية: الوضوء والقيام والركوع والسجود والتشهد خطوة بخطوة، مع الأدعية بالعربية والنطق والترجمة.' },
  },

  hajjguide: {
    az: { t: 'Həcc və Ümrə Bələdçisi — Addım-Addım Mənasik',
          d: 'Həccin 10 və ümrənin 4 addımını sıra ilə öyrən: ihram, təvaf, səy, Ərəfat, Müzdəlifə, qurban. Hər addımın duası və izahı ilə.' },
    en: { t: 'Hajj & Umrah Guide — Step-by-Step Rituals',
          d: 'Follow the 10 steps of Hajj and 4 steps of Umrah in order: ihram, tawaf, sa’i, Arafat, Muzdalifah and sacrifice, each with its dua and explanation.' },
    ru: { t: 'Руководство по хаджу и умре — обряды по шагам',
          d: 'Пройдите 10 шагов хаджа и 4 шага умры по порядку: ихрам, таваф, саи, Арафат, Муздалифа, жертвоприношение — с дуа и пояснениями.' },
    tr: { t: 'Hac ve Umre Rehberi — Adım Adım Menasik',
          d: 'Haccın 10, umrenin 4 adımını sırayla öğren: ihram, tavaf, sa’y, Arafat, Müzdelife, kurban. Her adımın duası ve açıklaması ile.' },
    ar: { t: 'دليل الحج والعمرة — المناسك خطوة بخطوة',
          d: 'اتبع خطوات الحج العشر والعمرة الأربع بالترتيب: الإحرام والطواف والسعي وعرفة ومزدلفة والهدي، مع دعاء كل خطوة وشرحها.' },
  },

  mosques: {
    az: { t: 'Yaxınlıqdakı Məscidlər — GPS ilə Məscid Tap',
          d: 'Olduğun yerdən 10 km radiusda yaxınlıqdakı məscidləri tap. Hər məscid üçün məsafə, ünvan və xəritədə marşrut linki göstərilir.' },
    en: { t: 'Mosques Near Me — Find a Masjid with GPS',
          d: 'Find mosques near you within a 10 km radius. Each masjid shows its distance, address and a direct map link so you can get there for the next salah.' },
    ru: { t: 'Мечети рядом — найти мечеть по GPS',
          d: 'Найдите ближайшие мечети в радиусе 10 км от вас. Для каждой мечети показаны расстояние, адрес и ссылка на маршрут в картах.' },
    tr: { t: 'Yakınımdaki Camiler — GPS ile Cami Bul',
          d: 'Bulunduğun yerden 10 km yarıçapında yakındaki camileri bul. Her cami için mesafe, adres ve haritada yol tarifi bağlantısı gösterilir.' },
    ar: { t: 'المساجد القريبة — ابحث عن مسجد عبر GPS',
          d: 'اعثر على المساجد القريبة منك ضمن نطاق ١٠ كيلومترات. يعرض كل مسجد المسافة والعنوان ورابطاً مباشراً للخريطة.' },
  },

  hifz: {
    az: { t: 'Hifz izləyicisi — Quranı əzbərləmə planı',
          d: 'Quran hifzini planla və izlə: əzbərlədiyin surələri qeyd et, təkrar cədvəli qur, gündəlik irəliləyişini və seriya günlərini gör.' },
    en: { t: 'Hifz Tracker — Quran Memorisation Progress',
          d: 'Plan and track your Quran hifz: mark memorised surahs, set a revision schedule and watch your daily progress and streak build up over time.' },
    ru: { t: 'Трекер хифза — заучивание Корана',
          d: 'Планируйте и отслеживайте хифз Корана: отмечайте выученные суры, стройте график повторения и следите за ежедневным прогрессом.' },
    tr: { t: 'Hıfz Takibi — Kuran Ezberleme Takipçisi',
          d: 'Kuran hıfzını planla ve takip et: ezberlediğin sureleri işaretle, tekrar programı kur, günlük ilerlemeni ve seri günlerini gör.' },
    ar: { t: 'متابعة الحفظ — تتبّع حفظ القرآن الكريم',
          d: 'خطّط لحفظ القرآن وتابعه: علّم السور التي حفظتها، وضع جدولاً للمراجعة، وشاهد تقدّمك اليومي وأيام المواظبة المتتالية.' },
  },

  quiz: {
    az: { t: 'İslami Kviz — Quran, Hədis və Din Bilgi Testi',
          d: 'İslami biliyini sına: Quran, hədis, Allahın adları, peyğəmbərlər və İslam tarixi üzrə suallar. Səviyyələr, xal və nəticə paylaşımı ilə.' },
    en: { t: 'Islamic Quiz — Test Your Knowledge of Islam',
          d: 'Test your Islamic knowledge with questions on the Quran, hadith, the names of Allah, the prophets and Islamic history. Levels, scoring and sharing.' },
    ru: { t: 'Исламская викторина — проверьте свои знания',
          d: 'Проверьте знания об исламе: вопросы по Корану, хадисам, именам Аллаха, пророкам и истории ислама. Уровни, очки и обмен результатом.' },
    tr: { t: 'İslami Bilgi Yarışması — Kuran, Hadis ve Din Testi',
          d: 'İslami bilgini sına: Kuran, hadis, Allah’ın isimleri, peygamberler ve İslam tarihi soruları. Seviyeler, puan ve sonuç paylaşımı ile.' },
    ar: { t: 'اختبار إسلامي — اختبر معلوماتك عن الإسلام',
          d: 'اختبر معلوماتك الإسلامية بأسئلة عن القرآن والحديث وأسماء الله الحسنى والأنبياء والتاريخ الإسلامي، مع مستويات ونقاط ومشاركة النتيجة.' },
  },

  qurangame: {
    az: { t: 'Quran Oyunu — Ayəni Tamamla, Surəni Tap',
          d: 'Əyləncəli Quran oyunu ilə ayələri möhkəmləndir: yarımçıq ayəni tamamla, surəni tanı, ardıcıllığı düz. Uşaqlar və böyüklər üçün.' },
    en: { t: 'Quran Game — Complete the Verse, Guess the Surah',
          d: 'Strengthen your Quran recall with a playful game: complete the missing verse, identify the surah and put ayahs in order. For children and adults.' },
    ru: { t: 'Игра по Корану — дополни аят, угадай суру',
          d: 'Закрепляйте знание Корана в увлекательной игре: дополните пропущенный аят, узнайте суру и расставьте аяты по порядку. Для детей и взрослых.' },
    tr: { t: 'Kuran Oyunu — Ayeti Tamamla, Sureyi Bul',
          d: 'Eğlenceli Kuran oyunuyla ayetleri pekiştir: eksik ayeti tamamla, sureyi tanı ve ayetleri sıraya koy. Çocuklar ve yetişkinler için.' },
    ar: { t: 'لعبة القرآن — أكمل الآية وخمّن السورة',
          d: 'رسّخ حفظك للقرآن بلعبة ممتعة: أكمل الآية الناقصة، وتعرّف على السورة، ورتّب الآيات بالترتيب الصحيح. للأطفال والكبار.' },
  },

  glossary: {
    az: { t: 'İslami lüğət — dini terminlərin izahı',
          d: 'İslami terminləri sadə dildə öyrən: fiqh, sünnə, halal, haram, təqva, sədəqə və 100-dən çox anlayışın izahı, mənşəyi və istifadəsi.' },
    en: { t: 'Islamic Glossary — Key Terms Explained',
          d: 'Understand Islamic terminology in plain language: fiqh, sunnah, halal, haram, taqwa, sadaqah and 100+ terms with origins and usage explained.' },
    ru: { t: 'Исламский словарь — объяснение терминов',
          d: 'Разберитесь в исламской терминологии простым языком: фикх, сунна, халяль, харам, таква, садака и более 100 понятий с пояснениями.' },
    tr: { t: 'İslami Sözlük — Dini Terimlerin Açıklaması',
          d: 'İslami terimleri sade bir dille öğren: fıkıh, sünnet, helal, haram, takva, sadaka ve 100’den fazla kavramın açıklaması ve kullanımı.' },
    ar: { t: 'معجم المصطلحات الإسلامية — شرح المفاهيم',
          d: 'تعرّف على المصطلحات الإسلامية بلغة بسيطة: الفقه والسنة والحلال والحرام والتقوى والصدقة وأكثر من ١٠٠ مصطلح مع شرح أصلها واستعمالها.' },
  },

  history: {
    az: { t: 'İslam Tarixi — 25 Peyğəmbər və Tarixi Hadisələr',
          d: 'İslam tarixini zaman xətti üzrə oxu: 25 peyğəmbərin həyatı, hicrət, Bədr və Uhud döyüşləri, Məkkənin fəthi və 15 dönüş nöqtəsi.' },
    en: { t: 'Islamic History — 25 Prophets & Key Events',
          d: 'Explore Islamic history on a timeline: the lives of the 25 prophets, the Hijrah, the battles of Badr and Uhud, the conquest of Mecca and more.' },
    ru: { t: 'История ислама — 25 пророков и ключевые события',
          d: 'Изучайте историю ислама по временной шкале: жизнь 25 пророков, хиджра, битвы при Бадре и Ухуде, покорение Мекки и другие события.' },
    tr: { t: 'İslam Tarihi — 25 Peygamber ve Tarihi Olaylar',
          d: 'İslam tarihini zaman çizelgesinde oku: 25 peygamberin hayatı, hicret, Bedir ve Uhud savaşları, Mekke’nin fethi ve 15 dönüm noktası.' },
    ar: { t: 'التاريخ الإسلامي — ٢٥ نبياً وأحداث بارزة',
          d: 'تصفّح التاريخ الإسلامي على خط زمني: حياة الأنبياء الخمسة والعشرين، والهجرة، وغزوتا بدر وأحد، وفتح مكة وغيرها من الأحداث.' },
  },

  // Sinus rübü (/sine-quadrant): müvəqqitin aləti — bugünkü əsr alətin həndəsəsi ilə, saytın cədvəli ilə müqayisə
  sinequadrant: {
    az: { t: 'Sinus rübü — müvəqqitin aləti ilə bugünkü əsr vaxtı',
          d: 'Məscidin vaxt ustası müvəqqitin aləti — sinus rübü (ər-rub əl-mucəyyəb). İpi və muncuğu sürüşdürün: günortanın hündürlüyü, kölgə nisbəti və əsrin hündürlüyü ilə şəhərinizin bugünkü əsr vaxtını tapın və saytın cədvəli ilə müqayisə edin.' },
    en: { t: 'The Sine Quadrant — Today’s Asr with the Muwaqqit’s Instrument',
          d: 'The instrument of the mosque timekeeper (muwaqqit): the sine quadrant (al-rubʿ al-mujayyab). Drag the thread and the bead — noon altitude, shadow ratio and Asr altitude give today’s Asr for your city, compared with the site’s timetable.' },
    ru: { t: 'Синус-квадрант — сегодняшний аср инструментом муваккита',
          d: 'Инструмент хранителя времени мечети (муваккита) — синус-квадрант (ар-руб аль-муджаййаб). Двигайте нить и бусину: полуденная высота, отношение тени и высота асра дают сегодняшний аср для вашего города, рядом — время из расписания сайта.' },
    tr: { t: 'Rubu Tahtası — Muvakkitin Aletiyle Bugünkü İkindi Vakti',
          d: 'Caminin vakit ustası muvakkitin aleti: rubu tahtası (er-rub‘u’l-müceyyeb). İpi ve boncuğu kaydırın — öğle yüksekliği, gölge oranı ve ikindinin yüksekliğiyle şehrinizin bugünkü ikindi vaktini bulun, sitenin takvimiyle karşılaştırın.' },
    ar: { t: 'الربع المجيّب — عصر اليوم بآلة الموقّت',
          d: 'آلة موقّت المسجد: الربع المجيّب. حرّك الخيط والخرزة — ارتفاع الزوال ونسبة الظل وارتفاع العصر تعطيك وقت عصر اليوم لمدينتك، مع المقارنة بجدول الموقع.' },
  },

  // Azanın səsi şəhərdə (/adhan-reach): minarə, binalar, külək və küy — sadələşdirilmiş model, saytın azanı
  adhanreach: {
    az: { t: 'Azanın səsi şəhərdə — səsgücləndiricidən əvvəl azan nə qədər uzağa çatırdı',
          d: 'Şərəfənin hündürlüyünü, binaları, küləyi və fon küyünü dəyişin: azanın təxminən hansı məsafədən eşidildiyini görün və saytın azanını həmin məsafədən dinləyin. Minarə, dikkə və səsgücləndiricinin gəlişi haqqında mənbəli qeydlər.' },
    en: { t: 'The Adhan Across the City — How Far the Call Carried Before Loudspeakers',
          d: 'Change the balcony height, buildings, wind and background noise to see roughly how far the adhan carries, and hear the site’s adhan from that distance. Sourced notes on minarets, the dikka and the arrival of loudspeakers.' },
    ru: { t: 'Азан над городом — как далеко был слышен призыв до громкоговорителей',
          d: 'Меняйте высоту балкона минарета, застройку, ветер и фоновый шум — узнайте, примерно на каком расстоянии слышен азан, и послушайте азан с сайта с этого расстояния. Заметки с источниками о минаретах, дикке и появлении громкоговорителей.' },
    tr: { t: 'Ezanın Sesi Şehirde — Hoparlörden Önce Ezan Ne Kadar Uzağa Ulaşırdı',
          d: 'Şerefenin yüksekliğini, binaları, rüzgârı ve arka plan gürültüsünü değiştirin: ezanın yaklaşık ne kadar uzaktan duyulduğunu görün ve sitenin ezanını o mesafeden dinleyin. Minare, müezzin mahfili ve hoparlörün gelişi üzerine kaynaklı notlar.' },
    ar: { t: 'صوت الأذان في المدينة — إلى أيّ مدى كان يصل قبل مكبّرات الصوت',
          d: 'غيّر ارتفاع شرفة المئذنة والمباني والريح والضجيج المحيط لترى إلى أيّ مسافة يُسمع الأذان تقريبًا، واستمع إلى أذان الموقع من تلك المسافة. ملاحظات موثّقة عن المآذن والدكّة ووصول مكبّرات الصوت.' },
  },

  // Azan qulaqlıqda (/spatial-adhan): sxematik məscid planı, gəzən dinləyici, WebAudio HRTF
  spatialadhan: {
    az: { t: 'Azan qulaqlıqda: 3D səs — məscid planında dinləyicini gəzdirin',
          d: 'Sxematik məscid planında dinləyicini sürükləyin və ya düymələrlə aparın: saytın azanı qulaqlıqda minarənin olduğu tərəfdən gəlir. Sadələşdirilmiş model, səs yalnız düymə ilə başlayır.' },
    en: { t: 'The Adhan in Headphones: 3D Sound on a Mosque Plan',
          d: 'Drag the listener around a schematic mosque plan or use the buttons: in headphones the site’s adhan comes from the side where the minaret is. A simplified model; sound starts only with the button.' },
    ru: { t: 'Азан в наушниках: объёмный звук на плане мечети',
          d: 'Перетаскивайте слушателя по схематическому плану мечети или двигайте кнопками: в наушниках азан с сайта звучит со стороны минарета. Упрощённая модель, звук включается только кнопкой.' },
    tr: { t: 'Ezan Kulaklıkta: Cami Planında 3D Ses',
          d: 'Şematik cami planında dinleyiciyi sürükleyin ya da düğmelerle hareket ettirin: sitenin ezanı kulaklıkta minarenin bulunduğu taraftan gelir. Sadeleştirilmiş model; ses yalnızca düğmeyle başlar.' },
    ar: { t: 'الأذان في السمّاعات: صوت ثلاثي الأبعاد على مخطّط مسجد',
          d: 'اسحب المستمع على مخطّط تقريبي لمسجد أو حرّكه بالأزرار، فيأتي أذان الموقع في السمّاعات من جهة المئذنة. نموذج مبسّط، ولا يبدأ الصوت إلا بالزر.' },
  },

  // Qum saatı (/hourglass): növbəti namaza qədər qum
  hourglass: {
    az: { t: 'Qum saatı — növbəti namaza nə qədər qalıb',
          d: 'Qum əvvəlki namazın vaxtından növbəti namazın vaxtına qədər axır. Şəhərinizi seçin, qalan vaxtı yazı ilə də görün; saatı düymə ilə və ya telefonu çevirməklə çevirin.' },
    en: { t: 'Hourglass — Time Left Until the Next Prayer',
          d: 'Sand runs from the previous prayer time to the next one. Choose your city, read the time left as text too, and turn the glass with a button or by flipping your phone.' },
    ru: { t: 'Песочные часы — сколько осталось до следующего намаза',
          d: 'Песок течёт от времени предыдущего намаза до следующего. Выберите город, прочитайте оставшееся время текстом и переверните часы кнопкой или поворотом телефона.' },
    tr: { t: 'Kum Saati — Sonraki Namaza Ne Kadar Kaldı',
          d: 'Kum, önceki namaz vaktinden sonraki namaz vaktine kadar akar. Şehrinizi seçin, kalan süreyi yazıyla da görün; saati düğmeyle ya da telefonu ters çevirerek çevirin.' },
    ar: { t: 'الساعة الرملية — كم بقي حتى الصلاة القادمة',
          d: 'يجري الرمل من وقت الصلاة السابقة إلى وقت الصلاة القادمة. اختر مدينتك واقرأ الوقت المتبقي كتابةً، واقلب الساعة بالزر أو بقلب الهاتف.' },
  },

  // Qumda yazı (/sand-writing): barmaqla yazı, külək silir
  sandwriting: {
    az: { t: 'Qumda yazı — barmaqla yazın, külək silsin',
          d: 'Qumun üstündə barmaqla, siçanla və ya klaviatura ilə yazın, naxış çəkin; külək izləri silir. Heç nə saxlanmır və göndərilmir, istəsəniz şəkil kimi yükləyin.' },
    en: { t: 'Writing in Sand — Draw With Your Finger, Let the Wind Erase It',
          d: 'Write or draw in the sand with your finger, mouse or keyboard, and let the wind erase the marks. Nothing is stored or sent; you can download the picture if you wish.' },
    ru: { t: 'Письмо на песке — пишите пальцем, ветер сотрёт',
          d: 'Пишите и рисуйте на песке пальцем, мышью или клавиатурой, а ветер сотрёт следы. Ничего не сохраняется и не отправляется; картинку можно скачать.' },
    tr: { t: 'Kuma Yazı — Parmağınızla Yazın, Rüzgâr Silsin',
          d: 'Kuma parmakla, fareyle ya da klavyeyle yazın, desen çizin; rüzgâr izleri siler. Hiçbir şey saklanmaz ve gönderilmez; isterseniz görseli indirin.' },
    ar: { t: 'الكتابة على الرمل — اكتب بإصبعك ودع الريح تمحو',
          d: 'اكتب أو ارسم على الرمل بإصبعك أو بالفأرة أو بلوحة المفاتيح، ثم دع الريح تمحو الأثر. لا يُحفظ شيء ولا يُرسل، ويمكنك تنزيل الصورة إن شئت.' },
  },

  // Dənizin dərinliyi (/sea-depth): NOAA işıq zonaları, dibdə Nur 24:40 — təsvirdir, izah deyil
  seadepth: {
    az: { t: 'Dənizin dərinliyi — okeanın işıq zonaları və Nur surəsinin 40-cı ayəsi',
          d: 'Okeanın işıq zonalarından (NOAA) aşağı enin. Nur surəsinin 40-cı ayəsi tərcümə ilə: məsəldir, izahı üçün təfsirə baxın. Bu səhifə təsvirdir, ayənin izahı deyil.' },
    en: { t: 'The Depth of the Sea — the Ocean’s Light Zones and an-Nur 24:40',
          d: 'Scroll down through the ocean’s light zones (NOAA). Verse 40 of Surah an-Nur with a translation: a parable; see a tafsir. This page is an illustration, not an explanation of the verse.' },
    ru: { t: 'Глубина моря — световые зоны океана и аят 24:40',
          // lang-ok[NOAA]: qurumun adı
          d: 'Спуститесь через световые зоны океана (NOAA). 40-й аят суры «ан-Нур» с переводом: это притча, толкование смотрите в тафсире. Страница — иллюстрация, а не толкование аята.' },
    tr: { t: 'Denizin Derinliği — Okyanusun Işık Bölgeleri ve Nûr Suresi 40. Ayet',
          d: 'Okyanusun ışık bölgelerinden (NOAA) aşağı inin. Nûr suresinin 40. ayeti mealiyle: bir misaldir, açıklaması için tefsire bakın. Bu sayfa bir tasvirdir, ayetin açıklaması değildir.' },
    ar: { t: 'عمق البحر — مناطق الضوء في المحيط والآية ٤٠ من سورة النور',
          // lang-ok[NOAA]: qurumun adı
          d: 'انزل عبر مناطق الضوء في المحيط (NOAA). والآية ٤٠ من سورة النور مَثَل، فارجع في تفسيرها إلى كتب التفسير. هذه الصفحة رسم توضيحي وليست تفسيرًا للآية.' },
  },

  // Müqərnəs qurucusu (/muqarnas): plan çək, pillə-pillə qalxan tağa aşağıdan bax; mənbəli tarix
  muqarnas: {
    az: { t: 'Müqərnəs qurucusu — planı çəkin, pilləli tağa aşağıdan baxın',
          d: 'Müqərnəsin planını kvadrat, romb, səkkizbucaq və yarım kvadratlarla çəkin: plan pillə-pillə qalxıb işıq-kölgəli tağa çevrilir. Əlhəmra və İsfahan üslubunda nümunələr, mənbəli tarix və plan üsulu.' },
    en: { t: 'Muqarnas Builder — Draw the Plan, See the Vault from Below',
          d: 'Draw a muqarnas plan with squares, rhombi, octagons and half squares and watch it rise tier by tier into a vault with light and shadow. Examples in the style of the Alhambra and Isfahan, with a sourced history and the plan method.' },
    ru: { t: 'Конструктор мукарнасов — начертите план и посмотрите на свод снизу',
          d: 'Начертите план мукарнасов из квадратов, ромбов, восьмиугольников и полуквадратов — он поднимется ярус за ярусом в свод со светом и тенью. Образцы в стиле Альгамбры и Исфахана, история с источниками и метод плана.' },
    tr: { t: 'Mukarnas Atölyesi — Planı Çizin, Tonoza Aşağıdan Bakın',
          d: 'Kare, eşkenar dörtgen, sekizgen ve yarım karelerle bir mukarnas planı çizin; plan kademe kademe yükselip ışıklı gölgeli bir tonoza dönüşsün. Elhamra ve İsfahan üslubunda örnekler, kaynaklı tarih ve plan yöntemi.' },
    ar: { t: 'صانع المقرنصات — ارسم المسقط وشاهد القبو من الأسفل',
          d: 'ارسم مسقط مقرنصات بالمربعات والمعيّنات والمثمّنات وأنصاف المربعات، وشاهده يرتفع طبقةً بعد طبقة إلى قبو بالضوء والظل. نماذج على طراز الحمراء وأصفهان، مع تاريخ موثّق بالمصادر وطريقة المسقط.' },
  },

  // Səbil (/sebil): kəsik (su axını), vəqf, İstanbul səbilləri
  sebil: {
    az: { t: 'Səbil — Osmanlı su çeşməsi: kəsik, vəqf və İstanbul səbilləri',
          // lang-ok[maksemdən]: maksem — su paylayan bina (termin)
          d: 'Səbilin kəsiyində suyu açın: maksemdən su yolu ilə sarnıca, oradan səbilçinin barmaqlıqlı pəncərəsinə. Vəqfin səbili necə saxladığı addım-addım və İstanbulun tanınmış səbilləri — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Sebil — an Ottoman Water Fountain: Cross-Section, Waqf and Istanbul Sebils',
          d: 'Turn on the water in a sebil cross-section: from the distribution house along the channel to the cistern and the attendant’s grilled window. How a waqf kept the sebil running, step by step, and well-known sebils of Istanbul — every fact with its source.' },
    ru: { t: 'Себиль — османский фонтан: разрез, вакф и себили Стамбула',
          d: 'Откройте воду в разрезе себиля: от распределительной башни по водоводу в цистерну и к зарешеченному окну. Как вакф содержал себиль — по шагам, и известные себили Стамбула — каждое утверждение с источником.' },
    tr: { t: 'Sebil — Osmanlı Su Yapısı: Kesit, Vakıf ve İstanbul Sebilleri',
          d: 'Sebil kesitinde suyu açın: maksemden su yoluyla sarnıca, oradan sebilcinin şebekeli penceresine. Vakfın sebili nasıl yaşattığı adım adım ve İstanbul’un tanınmış sebilleri — her bilgi kaynağıyla.' },
    ar: { t: 'السبيل — سقاية الماء العثمانية: مقطع، والوقف، وأسبلة إسطنبول',
          d: 'افتح الماء في مقطع السبيل: من بيت التقسيم عبر القناة إلى الصهريج ثم إلى النافذة ذات الشبّاك. كيف كان الوقف يقوم على السبيل خطوة خطوة، وأسبلة مشهورة في إسطنبول — كل معلومة بمصدرها.' },
  },

  // Əlyazma Quran necə hazırlanırdı (/manuscript): perqament, mürəkkəb, qələm, təzhib, cild
  manuscript: {
    // lang-ok[perqament,Perqament]: Azərbaycan sözüdür (perqament — dəridən yazı vərəqi)
    az: { t: 'Əlyazma Quran necə hazırlanırdı — perqament, mürəkkəb, qələm, təzhib, cild',
          // lang-ok[perqament,Perqament]: Azərbaycan sözüdür (perqament — dəridən yazı vərəqi)
          d: 'Mushafın əl ilə hazırlanması yeddi addımda: perqament və kağız, his və mazı mürəkkəbi (özünüz qarışdırın), qamış qələmin yonulması, mıstar, yazı, qızıl və lacivərdlə təzhib, miqləbli dəri cild. Mənbəli izahlar və muzeylərdəki tarixli əlyazmalar.' },
    en: { t: 'How a Manuscript Quran Was Made — Parchment, Ink, Reed Pen, Illumination, Binding',
          d: 'How a mushaf was made by hand in seven steps: parchment and paper, soot and iron-gall ink (mix them yourself), cutting the reed pen, ruling, writing, illumination with gold and lapis, and the leather binding with its flap. Sourced explanations and dated manuscripts in museums.' },
    ru: { t: 'Как создавался рукописный Коран — пергамент, чернила, калам, тезхип, переплёт',
          d: 'Как вручную делали мусхаф, в семи шагах: пергамент и бумага, сажевые и железо-галловые чернила (смешайте сами), очинка тростникового пера, разлиновка, письмо, тезхип золотом и лазурью, кожаный переплёт с клапаном. Пояснения с источниками и датированные рукописи из музеев.' },
    tr: { t: 'Yazma Mushaf Nasıl Hazırlanırdı — Parşömen, Mürekkep, Kalem, Tezhip, Cilt',
          d: 'Mushafın elle hazırlanışı yedi adımda: parşömen ve kâğıt, is ve mazı mürekkebi (kendiniz karıştırın), kamış kalemin açılması, mıstar, yazı, altın ve lâcivertle tezhip, miklebli deri cilt. Kaynaklı açıklamalar ve müzelerdeki tarihli yazmalar.' },
    ar: { t: 'كيف كان يُصنع المصحف المخطوط — الرَّقّ والحبر والقلم والتذهيب والتجليد',
          d: 'صناعة المصحف باليد في سبع مراحل: الرَّقّ والورق، ومداد السناج والحبر العفصي (امزجه بنفسك)، وبري قلم القصب، والتسطير، والكتابة، والتذهيب بالذهب واللازورد، والتجليد بالجلد ذي اللسان، مع شروح موثّقة ومخطوطات مؤرّخة في المتاحف.' },
  },

  // Kəbənin qapısı və açarı (/kaaba-door): qızıl qapı (h. 1399), məlum qapılar, Bəni Şeybə
  kaabadoor: {
    az: { t: 'Kəbənin qapısı və açarı — qızıl qapı, tarixi və Bəni Şeybə',
          // lang-ok[interaktiv]: Azərbaycan sözüdür
          d: 'Kəbənin qızıl qapısı (h. 1399) interaktiv sxemdə: tayları, qıfılı, Fatihə diskləri və üzərindəki ayələr; Tübbədən Kral Xalidə qədər məlum qapılar və Bəni Şeybənin saxladığı açar — hər fakt mənbəsi ilə.' },
    en: { t: 'The Kaaba Door and Its Key — the Gold Door, Its History and Banu Shaybah',
          d: 'An interactive diagram of the Kaaba’s gold door (1399 AH): its leaves, lock, al-Fatiha discs and the ayahs on it, the known doors from Tubba‘ to King Khalid, and the key kept by Banu Shaybah — every fact with its source.' },
    ru: { t: 'Дверь Каабы и её ключ — золотая дверь, её история и Бану Шайба',
          d: 'Золотая дверь Каабы (1399 г. х.) на интерактивной схеме: створки, замок, диски с сурой аль-Фатиха и аяты на двери; известные двери от Туббы‘ до короля Халида и ключ, который хранят Бану Шайба, — каждый факт с источником.' },
    tr: { t: 'Kâbe’nin Kapısı ve Anahtarı — Altın Kapı, Tarihi ve Benî Şeybe',
          d: 'Kâbe’nin altın kapısı (h. 1399) etkileşimli bir şemada: kanatları, kilidi, Fâtiha diskleri ve üzerindeki âyetler; Tübba‘dan Kral Hâlid’e bilinen kapılar ve Benî Şeybe’nin sakladığı anahtar — her bilgi kaynağıyla.' },
    ar: { t: 'باب الكعبة ومفتاحها — الباب الذهبي وتاريخه وبنو شيبة',
          d: 'باب الكعبة الذهبي (1399هـ) في مخطط تفاعلي: درفتاه وقفله وقرصا الفاتحة والآيات المنقوشة عليه، والأبواب المعروفة من تُبَّع إلى الملك خالد، والمفتاح الذي يحفظه بنو شيبة — كل معلومة بمصدرها.' },
  },

  // Zəmzəm quyusu (/zamzam): kəsik, laylar, nasos → Kudai → iki məscid
  zamzam: {
    az: { t: 'Zəmzəm quyusu: kəsik, laylar və suyun yolu',
          d: 'Zəmzəm quyusu kəsikdə: 13,5 m allüvium, 0,5 m aşınmış qaya, 17 m diorit. Nasosu işə salın — su Kudai stansiyasından Məscidül-Hərama və Peyğəmbər məscidinə gedir. Tarix və faktlar — mənbələrlə.' },
    en: { t: 'The Zamzam Well: Cross-Section, Layers and the Water’s Journey',
          d: 'The Zamzam well in cross-section: 13.5 m of alluvium, 0.5 m of weathered rock, 17 m of diorite. Switch the pump on and follow the water via Kudai to al-Masjid al-Haram and the Prophet’s Mosque. History and facts with sources.' },
    ru: { t: 'Колодец Замзам: разрез, слои и путь воды',
          d: 'Колодец Замзам в разрезе: 13,5 м аллювия, 0,5 м выветрелой породы, 17 м диорита. Включите насос — вода идёт через Кудай в Заповедную мечеть и Мечеть Пророка. История и факты с источниками.' },
    tr: { t: 'Zemzem Kuyusu: Kesit, Katmanlar ve Suyun Yolu',
          d: 'Kesitte Zemzem kuyusu: 13,5 m alüvyon, 0,5 m ayrışmış kaya, 17 m diyorit. Pompayı çalıştırın, suyu Kudey üzerinden Mescid-i Haram’a ve Mescid-i Nebevî’ye takip edin. Tarih ve bilgiler — kaynaklarıyla.' },
    ar: { t: 'بئر زمزم: المقطع والطبقات ورحلة الماء',
          d: 'بئر زمزم في مقطع: 13.5 م من الرواسب، و0.5 م من الصخر المتجوّي، و17 م من الديوريت. شغّل المضخة وتابع الماء عبر كُدَي إلى المسجد الحرام والمسجد النبوي. التاريخ والحقائق بمصادرها.' },
  },

  // Məmlük məscid lampası (/mosque-lamp): emalatxana, yandır, Nur ayəsi, muzey lampaları
  mosquelamp: {
    // lang-ok[Met]: muzeyin adı
    az: { t: 'Məmlük məscid lampası — qəndil: şüşə, qızıl, mina və işıq',
          d: 'Minalı şüşə lampanı addım-addım düzəldin: şüşəni üfürün, qızıl çəkin, mina rənglərini vurun, sobada bişirin və yandırın. Nur ayəsi lampada, Met və V&A muzeylərindəki Məmlük lampaları — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Mamluk Mosque Lamp: Glass, Gold, Enamel and Light',
          d: 'Make an enamelled glass lamp step by step — blow the glass, apply the gold, paint the enamels, fire it — then light it. The Light Verse on the lamp and Mamluk lamps at the Met and the V&A, every fact with its source.' },
    ru: { t: 'Мамлюкская мечетная лампа: стекло, золото, эмаль и свет',
          d: 'Соберите эмалированную стеклянную лампу по шагам — выдуйте стекло, нанесите золото, распишите эмалью, обожгите — и зажгите её. Аят «Свет» на лампе и мамлюкские лампы Метрополитен-музея и Музея Виктории и Альберта — каждое утверждение с источником.' },
    tr: { t: 'Memlûk Cami Kandili: Cam, Altın, Mine ve Işık',
          d: 'Mineli cam kandili adım adım yapın: camı üfleyin, altını sürün, mine renklerini çekin, fırında pişirin ve yakın. Kandilde Nûr âyeti ve Met ile V&A’daki Memlûk kandilleri — her bilgi kaynağıyla.' },
    ar: { t: 'قنديل المسجد المملوكي: الزجاج والذهب والمينا والضوء',
          d: 'اصنع قنديلًا زجاجيًا مموّهًا بالمينا خطوة خطوة: انفخ الزجاج، وذهّبه، ولوّنه بالمينا، واشوِه، ثم أشعله. آية النور على القنديل، وقناديل مملوكية في متحف المتروبوليتان ومتحف فيكتوريا وألبرت — كل معلومة بمصدرها.' },
  },

  // Çahar bağ (/charbagh): plan, su axını, kəhriz, tarix
  charbagh: {
    // lang-ok[kəhriz]: azərbaycanca termin
    az: { t: 'Çahar bağ — İslam bağçası: dörd hissəli bağın planı, su və kəhriz',
          d: 'Bağın planında suyu açın: mənbədən arxlarla hovuza və dörd tərəfə. Ağac əkin, Əlhəmra, Tac Mahal və Fin bağı üslubunda planlara keçin; kəhriz və tarix — mənbələrlə.' },
    en: { t: 'Chahar Bagh — the Islamic Four-Part Garden: Plan, Water and Qanat',
          d: 'Turn on the water in a garden plan: from the source along the channels to the pool and all four sides. Plant trees, try the Alhambra, Taj Mahal and Fin Garden — qanat and history, with sources.' },
    ru: { t: 'Чахар-баг — исламский сад из четырёх частей: план, вода и кяриз',
          d: 'Откройте воду в плане сада: от источника по каналам к бассейну и на четыре стороны. Сажайте деревья, планы в духе Альгамбры, Тадж-Махала и сада Фин; кяриз и история — с источниками.' },
    tr: { t: 'Çarbağ — Dört Bölümlü İslam Bahçesi: Plan, Su ve Kanat',
          d: 'Bahçe planında suyu açın: kaynaktan kanallarla havuza ve dört yana. Ağaç dikin; Elhamra, Tac Mahal ve Fin Bahçesi tarzında planlar; kanat ve tarih — kaynaklarıyla.' },
    ar: { t: 'الجهار باغ — الحديقة الإسلامية الرباعية: المخطط والماء والقناة الجوفية',
          d: 'افتح الماء في مخطط الحديقة: من المنبع عبر القنوات إلى الحوض والجهات الأربع. اغرس الأشجار وجرّب طراز الحمراء وتاج محل وحديقة فين؛ القناة الجوفية والتاريخ بالمصادر.' },
  },

  // Usturlab (/astrolabe): lövhə, örümçək, alidada; ulduzla vaxt; zöhr və əsr tarixi
  astrolabe: {
    az: { t: 'Usturlab — ulduzla vaxtı tapmaq: lövhə, örümçək, alidada və müvəqqitlər',
          // lang-ok[stereoqrafik]: azərbaycanca termin
          d: 'İşləyən usturlab: Bakı, Məkkə, İstanbul və Qahirə lövhələri real stereoqrafik proyeksiya ilə. Ulduzun hündürlüyünü ölçün, onu almukantarata qoyun və vaxtı oxuyun; zöhr və əsrin tarixdə necə tapıldığı, əl-Fəzari, əs-Sufi, muzey usturlabları — mənbələrlə.' },
    en: { t: 'The Astrolabe — Telling the Time by a Star: Plate, Rete, Alidade and the Timekeepers',
          d: 'A working astrolabe with plates for Baku, Makkah, Istanbul and Cairo drawn by true stereographic projection. Measure a star’s altitude, set it on the almucantar and read the time; how Dhuhr and Asr were found in history, al-Fazari, al-Sufi and museum astrolabes — with sources.' },
    ru: { t: 'Астролябия — время по звезде: тимпан, «паук», алидада и муваккиты',
          d: 'Работающая астролябия с тимпанами для Баку, Мекки, Стамбула и Каира, построенными настоящей стереографической проекцией. Измерьте высоту звезды, поставьте её на альмукантарат и прочтите время; как в истории находили зухр и аср, аль-Фазари, ас-Суфи и музейные астролябии — с источниками.' },
    tr: { t: 'Usturlap — Yıldızla Saati Bulmak: Levha, Örümcek, Alidat ve Muvakkitler',
          d: 'Bakü, Mekke, İstanbul ve Kahire levhaları gerçek stereografik izdüşümle çizilmiş çalışan bir usturlap. Bir yıldızın yüksekliğini ölçün, mukantaraya koyun ve saati okuyun; öğle ve ikindinin tarihte nasıl bulunduğu, Fezârî, Sûfî ve müzelerdeki usturlaplar — kaynaklarıyla.' },
    ar: { t: 'الأسطرلاب — معرفة الوقت بنجم: الصفيحة والعنكبوت والعضادة والموقّتون',
          d: 'أسطرلاب يعمل بصفائح لباكو ومكة وإسطنبول والقاهرة مرسومة بالإسقاط المجسّم الحقيقي. قِس ارتفاع نجم وضعه على مقنطرته واقرأ الوقت؛ وكيف عُرف الظهر والعصر في التاريخ، والفزاري والصوفي وأسطرلابات المتاحف — بالمصادر.' },
  },

  // Kvadrat kufi qurucusu (/square-kufic): şəbəkə, sxematik nümunələr, bənnai tarixi
  squarekufic: {
    az: { t: 'Kvadrat kufi qurucusu — bənnai kərpic yazısı: Allah, Muhəmməd ﷺ, kəlmeyi-tövhid',
          // lang-ok[simmetriyası]: azərbaycanca termin
          d: 'Şəbəkədə kvadrat kufi naxışı qurun: kaşı və kərpic, dörd qat dönmə simmetriyası, «Allah», «Muhəmməd» ﷺ və «Lə iləhə illəllah» sxematik nümunələri, SVG və PNG yükləmə. Bənnai texnikası — İsfahan, Səmərqənd, Buxara və Bərdə nümunələri mənbələrlə.' },
    en: { t: 'Square Kufic Builder — Banna’i Brick Script: Allah, Muhammad, the Word of Tawheed',
          d: 'Build a square Kufic design on a grid: tile and brick, four-fold rotational symmetry, schematic patterns for “Allah”, “Muhammad” ﷺ and “La ilaha illallah”, SVG and PNG download. The banna’i technique in Isfahan, Samarkand, Bukhara and Barda — with sources.' },
    ru: { t: 'Конструктор квадратного куфи — кирпичное письмо банна’и: Аллах, Мухаммад, слово единобожия',
          // lang-ok[SVG]: fayl formatının adı
          d: 'Постройте узор квадратного куфи на сетке: плитка и кирпич, поворотная симметрия четвёртого порядка, схематические образцы «Аллах», «Мухаммад» ﷺ и «Ля иляха илляллах», скачивание SVG и PNG. Техника банна’и в Исфахане, Самарканде, Бухаре и Барде — с источниками.' },
    tr: { t: 'Kare Kûfî Atölyesi — Bennâî Tuğla Yazısı: Allah, Muhammed, Kelime-i Tevhid',
          d: 'Izgarada kare kûfî desen kurun: çini ve tuğla, dört katlı dönme simetrisi, «Allah», «Muhammed» ﷺ ve «Lâ ilâhe illallah» şematik örnekleri, SVG ve PNG indirme. İsfahan, Semerkant, Buhara ve Berde’de bennâî tekniği — kaynaklarıyla.' },
    ar: { t: 'صانع الكوفي المربّع — كتابة البنّائي بالآجر: الله، محمد، كلمة التوحيد',
          // lang-ok[SVG]: fayl formatının adı
          d: 'ابنِ نقشًا بالكوفي المربّع على شبكة: بلاط وآجر، وتناظر دوراني رباعي، ونماذج تخطيطية لـ«الله» و«محمد» ﷺ و«لا إله إلا الله»، وتنزيل بصيغتي SVG وPNG. أسلوب البنّائي في أصفهان وسمرقند وبخارى وبردعة — بالمصادر.' },
  },

  // Karvansara (/caravanserai): Konya–Aksaray yolu, plan, vəqf
  caravanserai: {
    az: { t: 'Karvansara — Konya–Aksaray Selcuqlu yolu, plan və pulsuz qonaqlıq',
          d: 'Selcuqluların Konya–Aksaray yolu ilə dayanacaq-dayanacaq gedin: Zazadin Han, Obruk Han, Sultan Han. Karvansaranın planı — baş qapı, həyət, köşk məscid, tövlələr, örtülü zal; vəqfin pulsuz qonaqlığı — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Caravanserai — the Seljuk Road from Konya to Aksaray, the Plan and Free Lodging',
          d: 'Travel the Seljuk road from Konya to Aksaray stop by stop: Zazadin Han, Obruk Han, Sultan Han. Explore a caravanserai plan — portal, courtyard, kiosk mosque, stables, covered hall — and the free hospitality of the waqf, every fact with its source.' },
    ru: { t: 'Караван-сарай — сельджукская дорога Конья — Аксарай, план и бесплатный приют',
          d: 'Пройдите сельджукскую дорогу из Коньи в Аксарай от стоянки к стоянке: Зазадин-хан, Обрук-хан, Султан-хан. План караван-сарая — портал, двор, мечеть-павильон, конюшни, крытый зал — и бесплатный приют вакфа; каждое утверждение с источником.' },
    tr: { t: 'Kervansaray — Konya–Aksaray Selçuklu Yolu, Plan ve Ücretsiz Konukluk',
          d: 'Selçukluların Konya–Aksaray yolunu durak durak geçin: Zazadin Hanı, Obruk Hanı, Sultan Han. Kervansarayın planı — taçkapı, avlu, köşk mescit, ahırlar, kapalı hol — ve vakfın ücretsiz konukluğu; her bilgi kaynağıyla.' },
    ar: { t: 'الخان (الكاروانسراي) — الطريق السلجوقي من قونية إلى آق سراي، المخطط والضيافة المجانية',
          d: 'سِر على الطريق السلجوقي من قونية إلى آق سراي محطةً بعد محطة: خان زازادين، خان أوبروك، سلطان خان. مخطط الخان — البوابة والصحن والمسجد الكشك والإسطبلات والقاعة المسقوفة — وضيافة الوقف المجانية، وكل معلومة بمصدرها.' },
  },

  // Hamam (/hammam): kəsik (külhan, döşəmə altı), tanınmış hamamlar
  hammam: {
    // lang-ok[Çemberlitaş,Haseki,Hürrem]: hamamların xüsusi adı
    az: { t: 'Hamam — külhan, döşəmə altında isti hava və otaqların isinməsi',
          // lang-ok[Çemberlitaş,Haseki,Hürrem]: hamamların xüsusi adı
          d: 'Hamamın kəsiyində külhanı yandırın: od suyu qızdırır, isti hava döşəmənin altından keçir, isti və ılıq otaq isinir, soyunma zalı sərin qalır. Çemberlitaş, Haseki Hürrem və Kirmandakı Gəncəli xan hamamı — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Hammam — the Furnace, Hot Air under the Floor and the Rooms Warming Up',
          d: 'Light the furnace in a hammam cross-section: the fire heats the water, hot air runs under the floor, the hot and warm rooms heat up while the changing hall stays cool. The Cemberlitas, Haseki Hurrem and Ganjali Khan baths — every fact with its source.' },
    ru: { t: 'Хаммам — топка, горячий воздух под полом и прогрев залов',
          d: 'Разожгите топку в разрезе хаммама: огонь греет воду, горячий воздух идёт под полом, горячий и тёплый залы прогреваются, а раздевальня остаётся прохладной. Бани Чемберлиташ, Хасеки Хюррем и Гянджали-хана в Кермане — каждое утверждение с источником.' },
    tr: { t: 'Hamam — Külhan, Zeminin Altında Sıcak Hava ve Isınan Mekânlar',
          d: 'Hamam kesitinde külhanı yakın: ateş suyu ısıtır, sıcak hava zeminin altından geçer, sıcaklık ve ılıklık ısınır, soyunmalık serin kalır. Çemberlitaş, Haseki Hürrem ve Kirman’daki Gencali Han hamamı — her bilgi kaynağıyla.' },
    ar: { t: 'الحمّام — الموقد والهواء الساخن تحت الأرضية ودفء القاعات',
          d: 'أشعل الموقد في مقطع الحمّام: تسخّن النار الماء، ويجري الهواء الساخن تحت الأرضية، فتدفأ القاعتان الحارّة والدافئة ويبقى المسلخ باردًا. حمّامات جمبرلي طاش وخاصّكي خُرّم وكنجعلي خان في كرمان — كل معلومة بمصدرها.' },
  },

  // Dörd 3D səhifə (components/space3d): /universe-to-kaaba, /cordoba-mosque, /round-city-baghdad, /under-the-dome
  universetokaaba: {
    az: { t: 'Kainatdan Kəbəyə — 3D yaxınlaşma, yeddi miqyas',
          d: 'Səhifəni sürüşdürün: görünən kainat, Süd Yolu, Günəş sistemi, Yer, Ərəbistan, Məkkə və Kəbə. Hər pillədə görünüşün eni və mənbəsi; sxematik 3D model.' },
    en: { t: 'From the Universe to the Kaaba — a 3D Zoom in Seven Scales',
          d: 'Scroll from the observable universe to the Milky Way, the Solar System, Earth, Arabia, Makkah and the Kaaba. The width of the view and its source at each step; a schematic 3D model.' },
    ru: { t: 'От Вселенной до Каабы — объёмное приближение, семь масштабов',
          d: 'Прокручивайте: наблюдаемая Вселенная, Млечный Путь, Солнечная система, Земля, Аравия, Мекка и Кааба. Ширина вида и источник на каждой ступени; схематичная модель.' },
    tr: { t: 'Evrenden Kâbe’ye — 3D Yakınlaştırma, Yedi Ölçek',
          d: 'Kaydırın: gözlemlenebilir evren, Samanyolu, Güneş sistemi, Dünya, Arabistan, Mekke ve Kâbe. Her basamakta görüntünün genişliği ve kaynağı; şematik 3D model.' },
    ar: { t: 'من الكون إلى الكعبة — تقريب ثلاثي الأبعاد بسبعة مقاييس',
          d: 'مرّر من الكون المرصود إلى درب التبانة والمجموعة الشمسية والأرض والجزيرة العربية ومكة والكعبة. عرض المشهد ومصدره في كل مرحلة، ونموذج تخطيطي.' },
  },

  cordoba: {
    az: { t: 'Kordova Böyük Məscidi — sütunlar meşəsində 3D gəzinti',
          d: 'Kordova məscidinin ikiqat qırmızı-ağ tağları altında gəzin: I Əbdürrəhmandan vəzir Mənsura qədər dörd mərhələ, zalın planı və sütunların sayı — mənbələri ilə, sxematik model.' },
    en: { t: 'Great Mosque of Córdoba — a 3D Walk in the Forest of Columns',
          d: 'Walk beneath the two-tiered red and white arches of Córdoba: four phases from Abd al-Rahman I to the vizier al-Mansur, the plan of the hall and the number of columns, with sources. Schematic model.' },
    ru: { t: 'Мечеть Кордовы — объёмная прогулка по лесу колонн',
          d: 'Пройдите под двухъярусными красно-белыми арками Кордовы: четыре этапа от Абд ар-Рахмана I до визиря аль-Мансура, план зала и число колонн — с источниками. Схематичная модель.' },
    tr: { t: 'Kurtuba Ulucamii — Sütunlar Ormanında 3D Yürüyüş',
          d: 'Kurtuba’nın iki katlı kırmızı-beyaz kemerleri altında yürüyün: I. Abdurrahman’dan vezir Mansûr’a dört aşama, salonun planı ve sütun sayısı, kaynaklarıyla. Şematik model.' },
    ar: { t: 'جامع قرطبة — جولة ثلاثية الأبعاد في غابة الأعمدة',
          d: 'تجوّل تحت أقواس قرطبة المزدوجة الحمراء والبيضاء: أربع مراحل من عبد الرحمن الأول إلى الوزير المنصور، ومخطط القاعة وعدد الأعمدة بمصادرها. نموذج تخطيطي.' },
  },

  roundcity: {
    az: { t: 'Bağdadın dairəvi şəhəri (762) — 3D rekonstruksiya',
          d: 'Mənsurun Mədinətüs-salam şəhərini addım-addım qurun: xəndək, surlar, dörd darvaza, evlər halqası, saray və məscid. Mənbələrin fərqləri açıq yazılıb; sxematik model.' },
    en: { t: 'The Round City of Baghdad (762) — a 3D Reconstruction',
          d: 'Build al-Mansur’s City of Peace step by step: moat, walls, four gates, ring of houses, palace and mosque. Where the sources differ is stated; a schematic model.' },
    ru: { t: 'Круглый город Багдада (762) — объёмная реконструкция',
          d: 'Постройте «Город мира» аль-Мансура шаг за шагом: ров, стены, четверо ворот, кольцо домов, дворец и мечеть. Расхождения источников указаны; схематичная модель.' },
    tr: { t: 'Bağdat’ın Yuvarlak Şehri (762) — 3D Rekonstrüksiyon',
          d: 'Mansûr’un Medînetüsselâm’ını adım adım kurun: hendek, surlar, dört kapı, evler halkası, saray ve cami. Kaynakların farkları belirtilmiştir; şematik model.' },
    ar: { t: 'مدينة بغداد المدوّرة (762) — إعادة تصوّر ثلاثية الأبعاد',
          d: 'ابنِ مدينة السلام للمنصور خطوة خطوة: الخندق والأسوار والأبواب الأربعة وحلقة البيوت والقصر والمسجد. واختلاف المصادر مذكور، والنموذج تخطيطي.' },
  },

  underdome: {
    az: { t: 'Günbəzin altında — Səlimiyyə və Süleymaniyyə, 3D',
          // lang-ok[diametr]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
          d: 'Səlimiyyə (Ədirnə) və Süleymaniyyə (İstanbul) günbəzlərinə aşağıdan 360° baxın: diametr, hündürlük və dayaqlar mənbələri ilə; pəncərələr və naxış sxematikdir.' },
    en: { t: 'Under the Dome — Selimiye and Süleymaniye in 3D',
          d: 'Look up into the domes of the Selimiye (Edirne) and the Süleymaniye (Istanbul) and turn 360°: diameter, height and piers with sources; the windows and ornament are schematic.' },
    ru: { t: 'Под куполом — Селимие и Сулеймание, вид снизу',
          d: 'Взгляните снизу на купола Селимие (Эдирне) и Сулеймание (Стамбул), обзор 360°: диаметр, высота и опоры с источниками; окна и узор схематичны.' },
    tr: { t: 'Kubbenin Altında — Selimiye ve Süleymaniye, 3D',
          d: 'Selimiye (Edirne) ve Süleymaniye (İstanbul) kubbelerine alttan 360° bakın: çap, yükseklik ve ayaklar kaynaklarıyla; pencereler ve bezeme şematiktir.' },
    ar: { t: 'تحت القبّة — السليمية والسليمانية بالأبعاد الثلاثة',
          d: 'انظر من الأسفل إلى قبّتي السليمية في أدرنة والسليمانية في إسطنبول وَدُر 360 درجة: القطر والارتفاع والدعامات بمصادرها، والنوافذ والزخرفة تخطيطية.' },
  },

  // Badgir (/badgir): kəsik (külək, gecə/gündüz, kəhriz), növlər, su anbarı, Yəzd və Dubay
  badgir: {
    az: { t: 'Badgir — küləyi tutan qüllə: necə işləyir, növləri və Yəzd',
          d: 'Badgirin kəsiyində küləyin istiqamətini, gecəni və kəhrizi seçin: hava küləyə baxan şaxtadan enir, qarşı şaxtadan çıxır. Bir, dörd və səkkiz tərəfli badgirlər, su anbarı, Dövlətabad bağı, tarixi Yəzd və Dubay — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Badgir — How a Wind Catcher Works, Its Types and Yazd',
          d: 'Change the wind, switch to night or open the qanat in a wind catcher cross-section: air comes down the windward shaft and leaves by the opposite one. One-, four- and eight-sided towers, the water cistern, Dowlatabad Garden, historic Yazd and Dubai — every fact with its source.' },
    ru: { t: 'Бадгир — как работает ловец ветра, его виды и Йезд',
          d: 'Меняйте ветер, выбирайте ночь или кяриз в разрезе бадгира: воздух спускается по наветренной шахте и уходит через противоположную. Одно-, четырёх- и восьмисторонние башни, водохранилище, сад Доулетабад, исторический Йезд и Дубай — каждое утверждение с источником.' },
    tr: { t: 'Bâdgîr — Rüzgâr Kulesi Nasıl Çalışır, Türleri ve Yezd',
          d: 'Bâdgîr kesitinde rüzgârı değiştirin, geceyi ya da kanatı seçin: hava rüzgâra bakan bacadan iner, karşıdakinden çıkar. Tek, dört ve sekiz yönlü kuleler, su sarnıcı, Devletâbâd Bahçesi, tarihî Yezd ve Dubai — her bilgi kaynağıyla.' },
    ar: { t: 'البادكير — كيف يعمل ملقف الهواء وأنواعه ويزد',
          d: 'غيّر الريح واختر الليل أو القناة في مقطع ملقف الهواء: ينزل الهواء من المجرى المواجه للريح ويخرج من المقابل. أبراج أحادية ورباعية وثمانية الجهات، وخزان الماء، وحديقة دولت آباد، ويزد التاريخية، ودبي — كل معلومة بمصدرها.' },
  },

  // Su saatı (/water-clock): əl-Cəzərinin qala saatı
  waterclock: {
    az: { t: 'Su saatı — əl-Cəzərinin qala saatı necə işləyirdi',
          d: 'Suyu açın: üzgəc enir, disk dönür, araba on iki qapının qarşısından keçir və hər saat kürə sincə düşür. Klapan və tənzimləyici saatların uzunluğunu necə dəyişir, mexanizmin səkkiz hissəsi, Dəməşq və Fas saatları — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Water Clock — How al-Jazari’s Castle Clock Worked',
          d: 'Open the water: the float sinks, the disc turns, a cart passes twelve doors and every hour a ball strikes a cymbal. See how the valve and the regulator set the hours, the eight parts of the mechanism, and the clocks of Damascus and Fez — every fact with its source.' },
    ru: { t: 'Водяные часы — как работали часы-замок аль-Джазари',
          d: 'Откройте воду: поплавок опускается, диск вращается, тележка идёт мимо двенадцати дверец, и каждый час шар бьёт в тарелку. Как клапан и регулятор задают длину часов, восемь частей механизма, часы Дамаска и Феса — каждый факт с источником.' },
    tr: { t: 'Su Saati — Cezerî’nin Kale Saati Nasıl Çalışırdı',
          d: 'Suyu açın: şamandıra iner, disk döner, araba on iki kapının önünden geçer ve her saat bir bilye zile çarpar. Valf ve ayarlayıcı saatleri nasıl belirler, mekanizmanın sekiz parçası, Şam ve Fas saatleri — her bilgi kaynağıyla.' },
    ar: { t: 'الساعة المائية — كيف كانت تعمل ساعة القلعة للجزري',
          d: 'افتح الماء: تنزل العوّامة ويدور القرص وتمرّ العربة أمام اثني عشر بابًا وتضرب كرة الصنج كل ساعة. كيف يضبط الصمام والمنظّم طول الساعات، وأجزاء الآلية الثمانية، وساعتا دمشق وفاس — كل معلومة بمصدرها.' },
  },

  // Nəştifan yel dəyirmanları (/nashtifan): külək, plan, iki mərtəbəli kəsik
  nashtifan: {
    az: { t: 'Nəştifan yel dəyirmanları — dik oxlu dəyirman necə işləyir',
          d: 'Küləyin istiqamətini və gücünü dəyişin, girişdəki həsiri bağlayın: üst mərtəbədəki çarx və alt mərtəbədəki daş necə dönür. Hissələr, yaşı barədə mənbələrin dediyi, «120 günlük külək» və Neh ölçüləri — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Windmills of Nashtifan — How a Vertical-Axis Mill Works',
          d: 'Change the direction and strength of the wind and close the mat: see how the rotor upstairs and the millstone below turn. The parts, what sources say about the age, the “120-day wind” and the measurements at Neh — every fact with its source.' },
    ru: { t: 'Ветряные мельницы Наштифана — как работает вертикальная ось',
          d: 'Меняйте направление и силу ветра, закрывайте циновку: как вращаются ротор наверху и жёрнов внизу. Части мельницы, что источники говорят о возрасте, «ветер ста двадцати дней» и размеры в Нехе — каждый факт с источником.' },
    tr: { t: 'Neştîfân Yel Değirmenleri — Düşey Eksenli Değirmen Nasıl Çalışır',
          d: 'Rüzgârın yönünü ve gücünü değiştirin, hasırı kapatın: üst kattaki çark ve alt kattaki taş nasıl döner. Parçalar, kaynakların yaş hakkında söyledikleri, «120 gün rüzgârı» ve Neh ölçüleri — her bilgi kaynağıyla.' },
    ar: { t: 'طواحين نشتيفان الهوائية — كيف تعمل الطاحونة ذات المحور القائم',
          d: 'غيّر اتجاه الريح وقوتها وأغلق الحصير: كيف تدور العجلة في الأعلى وحجر الرحى في الأسفل. الأجزاء، وما تقوله المصادر عن العمر، ورياح «المئة والعشرين يومًا»، وقياسات نه — كل معلومة بمصدرها.' },
  },

  // Mostar körpüsü (/mostar-bridge): tağın qurulması, statika, tarix
  mostarbridge: {
    az: { t: 'Mostar körpüsü — tağı daş-daş qurun',
          d: 'Taxta qəlib üstündə daşları düzün, açar daşı qoyun və qəlibi çıxarın: düzgün qurulmuş tağ özü dayanır. Tağ yükü necə daşıyır, Mimar Hayrəddin, üstün rəyə görə 1566, sonra 1993, 2004 və UNESCO 2005 — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Mostar Bridge — Build the Arch Stone by Stone',
          d: 'Set the stones on a timber centering, put in the keystone and take the centering away: an arch built correctly stands by itself. How an arch carries load, Mimar Hayruddin, 1566 by the prevailing view, then 1993, 2004 and UNESCO 2005 — every fact with its source.' },
    ru: { t: 'Мостарский мост — постройте арку камень за камнем',
          d: 'Уложите камни на деревянное кружало, поставьте замковый камень и уберите кружало: верно построенная арка стоит сама. Как арка несёт нагрузку, Мимар Хайруддин, 1566 по преобладающему мнению, затем 1993, 2004 и ЮНЕСКО 2005 — каждый факт с источником.' },
    tr: { t: 'Mostar Köprüsü — Kemeri Taş Taş Kurun',
          d: 'Taşları ahşap kalıbın üzerine dizin, kilit taşını koyun ve kalıbı alın: doğru kurulan kemer kendi kendine durur. Kemer yükü nasıl taşır, Mimar Hayreddin, hâkim görüşe göre 1566, sonra 1993, 2004 ve UNESCO 2005 — her bilgi kaynağıyla.' },
    ar: { t: 'جسر موستار — ابنِ القوس حجرًا حجرًا',
          d: 'ضع الأحجار على القالب الخشبي ثم حجر المفتاح ثم أزل القالب: القوس المبني على الوجه الصحيح يقف وحده. كيف يحمل القوس الثقل، والمعمار خير الدين، و1566 بحسب الرأي السائد، ثم 1993 و2004 واليونسكو 2005 — كل معلومة بمصدرها.' },
  },

  // Uluğbəy rəsədxanası (/ulugh-beg-observatory): meridian qövsü, Zic-i Sultani
  ulughbeg: {
    az: { t: 'Uluğbəy rəsədxanası — meridian qövsü, Zic-i Sultani, ulduz kataloqu',
          d: 'Səmərqənddəki nəhəng meridian qövsündə tarixi dəyişin: günorta işığı şkalada Günəşin hündürlüyünü və ilin gününü göstərir. Sekstant, yoxsa kvadrant, Zic-i Sultani, rəsədxananın 1908-də tapılması — hər məlumat mənbəsi ilə.' },
    en: { t: 'Ulugh Beg’s Observatory — the Meridian Arc, the Zij-i Sultani and Its Stars',
          d: 'Move the date on the giant meridian arc in Samarkand: the noon light shows the Sun’s altitude and the day of the year. Sextant or quadrant, the Zij-i Sultani star catalogue, the rediscovery in 1908 — every fact with its source.' },
    ru: { t: 'Обсерватория Улугбека — меридианная дуга, Зидж-и Султани, каталог звёзд',
          d: 'Меняйте дату на огромной меридианной дуге в Самарканде: полуденный свет показывает высоту Солнца и день года. Секстант или квадрант, каталог звёзд «Зидж-и Султани», открытие остатков в 1908 году — каждое утверждение с источником.' },
    tr: { t: 'Uluğ Bey Rasathanesi — Meridyen Yayı, Zîc-i Sultânî ve Yıldız Kataloğu',
          d: 'Semerkant’taki büyük meridyen yayında tarihi değiştirin: öğle ışığı Güneş’in yüksekliğini ve yılın gününü gösterir. Sekstant mı kadran mı, Zîc-i Sultânî, 1908’de yeniden bulunuşu — her bilgi kaynağıyla.' },
    ar: { t: 'مرصد أولغ بك — قوس الزوال والزيج السلطاني وفهرس النجوم',
          d: 'غيّر التاريخ على قوس الزوال الضخمة في سمرقند: يبيّن ضوء الظهيرة ارتفاع الشمس ويوم السنة. سدس أم ربع، والزيج السلطاني وفهرس نجومه، واكتشاف المرصد من جديد سنة 1908 — كل معلومة بمصدرها.' },
  },

  // İpək yolu (/silk-road): xəritə, süzgəc, yollar
  silkroad: {
    az: { t: 'İpək yolu xəritəsi — şəhərlər, məscidlər və karvansaralar',
          d: 'Aralıq dənizindən Çinə qədər İpək yolu bir xəritədə: Sian, Kaşğar, Səmərqənd, Buxara, Mərv, Təbriz, Şəki, Hələb və başqa yerlər. Şəhər, məscid və karvansaranı süzün, yolları dayanacaq-dayanacaq izləyin — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Silk Road Map — Cities, Mosques and Caravanserais',
          d: 'The Silk Road from the Mediterranean to China on one map: Xi’an, Kashgar, Samarkand, Bukhara, Merv, Tabriz, Sheki, Aleppo and more. Filter cities, mosques and caravanserais and follow the routes stop by stop — every fact with its source.' },
    ru: { t: 'Карта Шёлкового пути — города, мечети и караван-сараи',
          d: 'Шёлковый путь от Средиземного моря до Китая на одной карте: Сиань, Кашгар, Самарканд, Бухара, Мерв, Тебриз, Шеки, Алеппо и другие. Отбирайте города, мечети и караван-сараи и идите по путям от остановки к остановке — всё с источниками.' },
    tr: { t: 'İpek Yolu Haritası — Şehirler, Camiler ve Kervansaraylar',
          d: 'Akdeniz’den Çin’e İpek Yolu tek haritada: Kâşgar, Semerkant, Buhara, Merv, Tebriz, Şeki, Halep ve diğerleri. Şehir, cami ve kervansarayları süzün, yolları durak durak izleyin — her bilgi kaynağıyla.' },
    ar: { t: 'خريطة طريق الحرير — المدن والمساجد والخانات',
          d: 'طريق الحرير من البحر المتوسط إلى الصين على خريطة واحدة: شيآن وكاشغر وسمرقند وبخارى ومرو وتبريز وشكي وحلب وغيرها. اختر المدن أو المساجد أو الخانات وتابع الطرق محطة محطة — كل معلومة بمصدرها.' },
  },

  // Məkkə: o zaman və indi (/makkah-then-now): foto müqayisəsi
  makkahthennow: {
    az: { t: 'Məkkə: o zaman və indi — 1889 və 2012-ci il fotoları',
          d: 'Sürgünü çəkin: 1889-cu ildə nəşr olunmuş Məkkə fotosu ilə Məscidül-Haramın 2012-ci il gecə fotosu yan-yana. Tağlı eyvanlar, həyətdəki binalar, genişlənmələrin sahəsi və fotoların lisenziyası — hər məlumat mənbəsi ilə.' },
    en: { t: 'Makkah Then and Now — Compare Photographs of 1889 and 2012',
          d: 'Move the slider: a photograph of Makkah published in 1889 beside a night photograph of Masjid al-Haram from 2012. The arcades, the buildings in the courtyard, the area of the expansions and the licences of the photographs — every fact with its source.' },
    ru: { t: 'Мекка тогда и сейчас — сравнение фотографий 1889 и 2012 годов',
          d: 'Двигайте ползунок: фотография Мекки, изданная в 1889 году, рядом с ночным снимком мечети аль-Харам 2012 года. Аркады, постройки во дворе, площадь расширений и лицензии снимков — каждое утверждение с источником.' },
    tr: { t: 'Mekke: Dün ve Bugün — 1889 ve 2012 Fotoğrafları',
          d: 'Sürgüyü çekin: 1889’da yayımlanan Mekke fotoğrafı ile Mescid-i Haram’ın 2012 gece fotoğrafı yan yana. Revaklar, avludaki yapılar, genişletmelerin alanı ve fotoğrafların lisansları — her bilgi kaynağıyla.' },
    ar: { t: 'مكة بين الأمس واليوم — صورتان من 1889 و2012',
          d: 'حرّك المنزلق: صورة لمكة نُشرت سنة 1889 بجانب صورة ليلية للمسجد الحرام من سنة 2012. الأروقة وأبنية الصحن ومساحة التوسعات ورخص الصور — كل معلومة بمصدرها.' },
  },

  // Timbuktu və Cenne (/earthen-mosques): torpaq divar, il dövrü
  earthenmosques: {
    // lang-ok[Cenne]: şəhərin adı
    az: { t: 'Timbuktu və Cenne — torpaqdan məscidlər necə qurulur',
          // lang-ok[Cingereybər]: məscidin adı
          d: 'Torpaq divarı qat-qat qurun: özül, kərpic, palçıq, toron, suvaq və novça. Bir ilin yağışları və illik suvaq, gecə-gündüz istiliyi; Böyük məscid, Cingereybər, Sankore və Sidi Yəhya — hər məlumat mənbəsi ilə.' },
    en: { t: 'Timbuktu and Djenné — How Mosques of Earth Are Built',
          d: 'Build an earthen wall layer by layer: platform, brick, mortar, toron, plaster and roof spouts. A year of rain and the yearly replastering, the heat of day and night; the Great Mosque, Djinguereber, Sankoré and Sidi Yahya — every fact with its source.' },
    ru: { t: 'Тимбукту и Дженне — как строят мечети из земли',
          d: 'Постройте земляную стену слой за слоем: платформа, кирпич, раствор, торон, штукатурка и водостоки. Год дождей и ежегодная штукатурка, тепло дня и ночи; Большая мечеть, Джингеребер, Санкоре и Сиди Яхья — всё с источниками.' },
    tr: { t: 'Timbuktu ve Cenne — Topraktan Camiler Nasıl Yapılır',
          d: 'Toprak duvarı kat kat kurun: platform, kerpiç, harç, toron, sıva ve oluk. Bir yılın yağmurları ve yıllık sıva, gece gündüz ısısı; Ulucami, Cingereybîr, Sankore ve Sîdî Yahyâ — her bilgi kaynağıyla.' },
    ar: { t: 'تمبكتو وجنّي — كيف تُبنى مساجد الطين',
          d: 'ابنِ جدارًا طينيًا طبقة بعد طبقة: المصطبة واللبن والملاط والتورون واللياسة والمزاريب. أمطار سنة والتلييس السنوي، وحرارة النهار والليل؛ الجامع الكبير وجينغربير وسنكوري وسيدي يحيى — كل معلومة بمصدرها.' },
  },

  // Hicaz dəmir yolu (/hejaz-railway): xəritə, qatar, karvan və qatar, bu gün qalanlar
  hejazrailway: {
    az: { t: 'Hicaz dəmir yolu (1900–1908) — Dəməşqdən Mədinəyə xəritə və tarix',
          d: 'Hicaz dəmir yolunun xəritəsində tikintini il-il izləyin və qatarı Dəməşqdən Mədinəyə yola salın. Karvanla təxminən 40 gün, qatarla 72 saat; müsəlmanların ianələri, tikilməmiş Məkkə hissəsi və bu gün qalan stansiyalar — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Hejaz Railway (1900–1908) — Map and History from Damascus to Medina',
          d: 'Follow the building of the Hejaz Railway year by year on the map and send the train from Damascus to Medina. About 40 days by caravan, 72 hours by train; donations from Muslims, the unbuilt section to Makkah and the stations that survive today — every fact with its source.' },
    ru: { t: 'Хиджазская железная дорога (1900–1908) — карта и история от Дамаска до Медины',
          d: 'Следите по карте за строительством Хиджазской железной дороги год за годом и отправьте поезд из Дамаска в Медину. Около 40 дней с караваном, 72 часа поездом; пожертвования мусульман, непостроенный участок до Мекки и сохранившиеся станции — каждое утверждение с источником.' },
    tr: { t: 'Hicaz Demiryolu (1900–1908) — Şam’dan Medine’ye Harita ve Tarih',
          d: 'Hicaz Demiryolu’nun inşaatını haritada yıl yıl izleyin ve treni Şam’dan Medine’ye yola çıkarın. Kervanla yaklaşık 40 gün, trenle 72 saat; müslümanların bağışları, yapılmayan Mekke kısmı ve bugün ayakta kalan istasyonlar — her bilgi kaynağıyla.' },
    ar: { t: 'سكة حديد الحجاز (1900–1908) — خريطة وتاريخ من دمشق إلى المدينة',
          d: 'تابع بناء سكة حديد الحجاز سنة بعد سنة على الخريطة وسيّر القطار من دمشق إلى المدينة المنورة. نحو 40 يومًا بالقافلة و72 ساعة بالقطار؛ تبرعات المسلمين، والجزء غير المبني إلى مكة، والمحطات الباقية اليوم — كل معلومة بمصدرها.' },
  },

  // Tövhid (/tawheed)
  tawheed: {
    az: { t: 'Tövhid — üç növü, «Lə iləhə illəllah»ın mənası, nəfy və isbat, şərtləri',
          d: 'Tövhidin üç növü — rübubiyyət, uluhiyyət, əsma və sifat — dəlil ayələrlə. «Lə iləhə illəllah» kəlməsinin mənası: Allahdan başqa haqq məbud yoxdur; nəfy və isbat; kəlmənin yeddi (səkkiz) şərti — İbn Baz və alimlərin izahı ilə.' },
    en: { t: 'Tawheed — Its Three Categories, the Meaning of La ilaha illallah and Its Conditions',
          d: 'The three categories of tawheed — Lordship, worship, names and attributes — with evidence from the Quran. The meaning of La ilaha illallah: none has the right to be worshipped except Allah; negation and affirmation; the seven (eight) conditions of the testimony, as explained by scholars.' },
    ru: { t: 'Таухид — три вида, смысл слов «Ля иляха илляллах», отрицание и утверждение, условия',
          d: 'Три вида таухида — господство, поклонение, имена и атрибуты — с аятами-доводами. Смысл слов «Ля иляха илляллах»: нет никого, достойного поклонения по праву, кроме Аллаха; отрицание и утверждение; семь (восемь) условий свидетельства — по разъяснениям учёных.' },
    tr: { t: 'Tevhid — Üç Kısmı, «Lâ ilâhe illallah»ın Anlamı, Nefy ve İsbat, Şartları',
          d: 'Tevhidin üç kısmı — rubûbiyyet, ulûhiyyet, isim ve sıfatlar — delil ayetlerle. «Lâ ilâhe illallah»ın anlamı: Allah’tan başka hak mabut yoktur; nefy ve isbat; kelimenin yedi (sekiz) şartı — âlimlerin açıklamalarıyla.' },
    ar: { t: 'التوحيد — أقسامه الثلاثة ومعنى لا إله إلا الله والنفي والإثبات وشروطها',
          d: 'أقسام التوحيد الثلاثة: الربوبية والألوهية والأسماء والصفات بأدلتها من القرآن. ومعنى لا إله إلا الله: لا معبود بحق إلا الله، والنفي والإثبات، وشروط الكلمة السبعة (الثمانية) بشرح أهل العلم.' },
  },

  // İslam, İman, İhsan (/islam-iman-ihsan)
  deenlevels: {
    az: { t: 'İslam, İman, İhsan — dinin üç mərtəbəsi, beş və altı rükn, ihsanın iki dərəcəsi',
          d: 'Cəbrayıl hədisinə əsaslanan dinin üç mərtəbəsi iç-içə dairələrdə: İslamın beş və imanın altı rüknü dəlil ayələrlə, ihsanın iki dərəcəsi, İslam və imanın ayrı və birlikdə mənası — İbn Rəcəb, İbn Baz və alimlərin izahı ilə.' },
    en: { t: 'Islam, Iman, Ihsan — the Three Levels of the Religion, Their Pillars and Degrees',
          d: 'The three levels of the religion from the hadith of Jibril as nested circles: the five pillars of Islam and six pillars of iman with Quranic evidence, the two degrees of ihsan, and how Islam and iman differ when mentioned apart or together — as explained by Ibn Rajab, Ibn Baz and other scholars.' },
    ru: { t: 'Ислам, иман, ихсан — три ступени религии, их столпы и степени',
          d: 'Три ступени религии из хадиса Джибриля как вложенные круги: пять столпов ислама и шесть столпов имана с аятами-доводами, две степени ихсана, смысл ислама и имана отдельно и вместе — по разъяснениям Ибн Раджаба, Ибн База и других учёных.' },
    tr: { t: 'İslam, İman, İhsan — Dinin Üç Mertebesi, Rükünleri ve Dereceleri',
          d: 'Cebrail hadisine dayanan dinin üç mertebesi iç içe dairelerle: İslam’ın beş ve imanın altı rüknü delil ayetlerle, ihsanın iki derecesi, İslam ve imanın ayrı ve birlikte anlamı — İbn Receb, İbn Bâz ve âlimlerin açıklamalarıyla.' },
    ar: { t: 'الإسلام والإيمان والإحسان — مراتب الدين الثلاث وأركانها ودرجاتها',
          d: 'مراتب الدين الثلاث من حديث جبريل دوائرَ متداخلة: أركان الإسلام الخمسة وأركان الإيمان الستة بأدلتها من القرآن، ودرجتا الإحسان، ومعنى الإسلام والإيمان إذا افترقا وإذا اجتمعا — بشرح ابن رجب وابن باز وغيرهما من أهل العلم.' },
  },

  // Mehrab və qiblə (/mihrab)
  mihrab: {
    az: { t: 'Mehrab və qiblə — mehrabı qurun, qiblə necə tapılırdı',
          d: 'Mehrabı addım-addım qurun: niş, sütunlar, tağ, müqərnəs, yazı zolağı — dörd üslub. Qiblə Günəş və ulduzlarla, müqəddəs coğrafiya və astronomların cədvəlləri ilə necə tapılırdı; fərqli istiqamətli tarixi məscidlər — mənbələrlə.' },
    en: { t: 'The Mihrab and the Qibla — Build a Mihrab, How the Qibla Was Found',
          d: 'Build a mihrab step by step — niche, columns, arch, muqarnas, inscription band — in four styles. How the qibla was found by the sun and stars, sacred geography and the astronomers’ tables, and historic mosques with different orientations — with sources.' },
    ru: { t: 'Михраб и кибла — постройте михраб, как находили киблу',
          d: 'Постройте михраб шаг за шагом: ниша, колонны, арка, мукарнасы, надписная лента — в четырёх стилях. Как находили киблу по солнцу и звёздам, по священной географии и таблицам астрономов; исторические мечети с разной ориентацией — с источниками.' },
    tr: { t: 'Mihrap ve Kıble — Mihrabı Kurun, Kıble Nasıl Bulunurdu',
          d: 'Mihrabı adım adım kurun: niş, sütunçeler, kemer, mukarnas, yazı kuşağı — dört üslupta. Kıblenin güneş ve yıldızlarla, kutsal coğrafya ve astronomların cetvelleriyle nasıl bulunduğu; farklı yönlere bakan tarihî camiler — kaynaklarıyla.' },
    ar: { t: 'المحراب والقبلة — ابنِ محرابًا، وكيف كانت القبلة تُعرف',
          d: 'ابنِ محرابًا خطوةً خطوة: التجويف والأعمدة والعقد والمقرنصات وشريط الكتابة، بأربعة طرز. وكيف عُرفت القبلة بالشمس والنجوم وبالجغرافيا المقدسة وجداول الفلكيين، ومساجد تاريخية باتجاهات مختلفة — مع المصادر.' },
  },

  // Minbər (/minbar)
  minbar: {
    az: { t: 'Minbər — pillə-pillə yuxarı: qapı, məhəccər, köşk və kündəkari',
          d: 'Üç minbərə pillə-pillə çıxın: Peyğəmbərin ﷺ minbəri, Kutubiyyə minbəri və Osmanlı mərmər minbəri. Mismarsız və yapışqansız kündəkari üsulu, tanınmış minbərlərin tarixi — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Minbar — Climb Step by Step: Door, Balustrade, Canopy and Kündekari',
          d: 'Climb three minbars step by step: the Prophet’s ﷺ minbar, the Kutubiyya minbar and an Ottoman marble minbar. Kündekari joinery without nails or glue and the history of famous minbars — every fact with its source.' },
    ru: { t: 'Минбар — ступень за ступенью: дверь, перила, павильон и кюндекари',
          d: 'Поднимитесь на три минбара: минбар Пророка ﷺ, минбар Кутубии и османский мраморный минбар. Соединение кюндекари без гвоздей и клея и история знаменитых минбаров — каждое утверждение с источником.' },
    tr: { t: 'Minber — Basamak Basamak: Kapı, Korkuluk, Köşk ve Kündekârî',
          d: 'Üç minbere basamak basamak çıkın: Hz. Peygamber’in ﷺ minberi, Kütübiyye minberi ve bir Osmanlı mermer minberi. Çivisiz ve tutkalsız kündekârî tekniği ve meşhur minberlerin tarihi — her bilgi kaynağıyla.' },
    ar: { t: 'المنبر — درجةً درجة: الباب والدرابزين والجوسق والكندكاري',
          d: 'اصعد ثلاثة منابر درجةً درجة: منبر النبي ﷺ، ومنبر الكتبية، ومنبرًا عثمانيًا من الرخام. وتقنية الكندكاري بلا مسامير ولا غراء، وتاريخ منابر مشهورة — كل معلومة بمصدرها.' },
  },

  // Bimaristan (/bimaristan): Nur əd-Din və Qalavun xəstəxanalarının planı, vəqf
  bimaristan: {
    az: { t: 'Bimaristan — İslam xəstəxanaları: Dəməşq və Qahirə planları, vəqf',
          // lang-ok[interaktiv]: Azərbaycan sözüdür
          d: 'Dəməşqdəki Nur əd-Din (1154) və Qahirədəki Qalavun (1284–1285) xəstəxanalarının interaktiv planı: həyət və hovuz, eyvanlar, palatalar. Vəqfin gəliri həkimə, dərmana və xəstənin yeməyinə necə çatırdı — addım-addım, hər məlumat mənbəsi ilə.' },
    en: { t: 'The Bimaristan — Islamic Hospitals: Plans of Damascus and Cairo, the Waqf',
          d: 'Interactive plans of the Nur al-Din hospital in Damascus (1154) and the Qalawun hospital in Cairo (1284–1285): courtyard and pool, iwans, wards. How a waqf’s income reached the physician, the medicine and the patient’s food — step by step, every fact with its source.' },
    ru: { t: 'Бимаристан — больницы исламского мира: планы Дамаска и Каира, вакф',
          d: 'Интерактивные планы больницы Нур ад-Дина в Дамаске (1154) и больницы Калавуна в Каире (1284–1285): двор и бассейн, айваны, палаты. Как доход вакфа доходил до врача, лекарств и еды больного — по шагам, каждое утверждение с источником.' },
    tr: { t: 'Bîmâristan — İslâm Hastaneleri: Şam ve Kahire Planları, Vakıf',
          d: 'Şam’daki Nûreddin (1154) ve Kahire’deki Kalavun (1284–1285) bîmâristanlarının etkileşimli planı: avlu ve havuz, eyvanlar, koğuşlar. Vakıf geliri hekime, ilaca ve hastanın yemeğine nasıl ulaşırdı — adım adım, her bilgi kaynağıyla.' },
    ar: { t: 'البيمارستان — مستشفيات العالم الإسلامي: مخططا دمشق والقاهرة والوقف',
          d: 'مخططان تفاعليان للبيمارستان النوري في دمشق (1154) وبيمارستان قلاوون في القاهرة (1284–1285): الصحن والبركة والأواوين وأماكن المرضى. كيف كان ريع الوقف يصل إلى الطبيب والدواء وطعام المريض — خطوةً خطوة، وكل معلومة بمصدرها.' },
  },

  // Qübbətüs-Səxra (/dome-of-the-rock): Creswell-in konstruksiyası, kəsik, qısa tarix
  domeoftherock: {
    az: { t: 'Qübbətüs-Səxra — səkkizbucaqlı planı addım-addım qurun: dairə, iki kvadrat, günbəz',
          // lang-ok[Kresvelin]: Creswell — müəllifin adı
          d: 'Qüdsdəki Qübbətüs-Səxranın planını Kresvelin təhlilinə görə qurun: dairə və iki çarpaz kvadratdan orta səkkizbucağa və xarici divarlara, arkada, kasnaq və 20,44 m-lik günbəz kəsikdə. Qısa tarix və Məscidül-Əqsa ilə fərq — hər məlumat mənbəsi ilə.' },
    en: { t: 'The Dome of the Rock — Build the Octagonal Plan: Circle, Two Squares, Dome',
          d: 'Build the plan of the Dome of the Rock in Jerusalem following Creswell’s analysis: from a circle and two crossed squares to the middle octagon and the outer walls, then the arcade, drum and 20.44 m dome in section. A short history and how it differs from the al-Aqsa prayer hall — every fact with its source.' },
    ru: { t: 'Купол Скалы — постройте восьмиугольный план: окружность, два квадрата, купол',
          d: 'Постройте план Купола Скалы в Иерусалиме по анализу Кресуэлла: от окружности и двух скрещённых квадратов к среднему восьмиугольнику и наружным стенам, затем аркада, барабан и купол 20,44 м в разрезе. Краткая история и отличие от молитвенного зала аль-Акса — каждое утверждение с источником.' },
    tr: { t: 'Kubbetüssahre — Sekizgen Planı Adım Adım Kurun: Daire, İki Kare, Kubbe',
          d: 'Kudüs’teki Kubbetüssahre’nin planını Creswell’in analizine göre kurun: daire ve çapraz iki kareden orta sekizgene ve dış duvarlara, ardından kesitte revak, kasnak ve 20,44 m’lik kubbe. Kısa tarih ve Mescid-i Aksâ’nın namaz binasından farkı — her bilgi kaynağıyla.' },
    ar: { t: 'قبة الصخرة — ابنِ المسقط المثمن خطوةً خطوة: دائرة ومربعان وقبة',
          d: 'ابنِ مسقط قبة الصخرة في القدس بحسب تحليل كريزويل: من دائرة ومربعين متقاطعين إلى المثمن الأوسط والجدران الخارجية، ثم البائكة والرقبة والقبة في المقطع. تاريخ موجز والفرق بينها وبين المصلى القبلي في المسجد الأقصى — كل معلومة بمصدرها.' },
  },

  // Məscidi-Nəbəvinin genişlənməsi (/nabawi-expansions): zaman sürgüsü ilə böyüyən plan
  nabawiexpansion: {
    az: { t: 'Məscidi-Nəbəvinin genişlənməsi — h. 1-dən bu günə dövrbədövr plan',
          d: 'Mədinədəki Peyğəmbər ﷺ məscidinin planı zaman sürgüsü ilə böyüyür: h. 1 və 7, Ömər, Osman, əl-Vəlid, əl-Məhdi, Qayıtbay, Əbdülməcid və Səudiyyə genişlənmələri. Hər dövrün sahəsi m² ilə, Rövzə, minbər və Hücrənin mövqeyi — mənbələri ilə.' },
    en: { t: 'Expansions of the Prophet’s Mosque — the Plan Era by Era from 1 AH to Today',
          d: 'Watch the plan of the Prophet’s ﷺ Mosque in Madinah grow on a time slider: 1 and 7 AH, Umar, Uthman, al-Walid, al-Mahdi, Qaitbay, Abdulmejid and the Saudi expansions. Each era’s area in m², with the positions of the Rawdah, the minbar and the Hujrah — with sources.' },
    ru: { t: 'Расширения Мечети Пророка — план от 1 г. х. до наших дней',
          d: 'План Мечети Пророка ﷺ в Медине растёт на ползунке времени: 1 и 7 гг. х., Умар, Усман, аль-Валид, аль-Махди, Каитбай, Абдул-Меджид и саудовские расширения. Площадь каждой эпохи в м², положение Рауды, минбара и Худжры — с источниками.' },
    tr: { t: 'Mescid-i Nebevî’nin Genişlemeleri — H. 1’den Bugüne Dönem Dönem Plan',
          d: 'Medine’deki Mescid-i Nebevî’nin planı zaman kaydırıcısıyla büyür: H. 1 ve 7, Hz. Ömer, Hz. Osman, Velîd, Mehdî, Kayıtbay, Abdülmecid ve Suudi genişletmeleri. Her dönemin alanı m² olarak, Ravza, minber ve Hücre-i saâdetin yeri — kaynaklarıyla.' },
    ar: { t: 'توسعات المسجد النبوي — المسقط عصرًا بعد عصر من سنة 1 هـ إلى اليوم',
          d: 'يكبر مسقط المسجد النبوي في المدينة على شريط الزمن: سنة 1 و7 هـ، وعمر وعثمان والوليد والمهدي وقايتباي وعبد المجيد والتوسعات السعودية. مساحة كل عصر بالمتر المربع، ومواضع الروضة والمنبر والحجرة — مع المصادر.' },
  },

  // Beytül-Hikmə (/bayt-al-hikma): tərcümə hərəkatı, kitabların yolu
  baytalhikma: {
    az: { t: 'Beytül-Hikmə və tərcümə hərəkatı: kitabların yolu xəritədə',
          // lang-ok[Ptolemey,Qalen,Toledoda,Palermoda]: xüsusi adlar
          d: 'Evklid, Ptolemey, Qalen, «Kəlilə və Dimnə» və hind astronomiyası ərəbcəyə necə keçdi, sonra Toledoda və Palermoda latıncaya — sxematik xəritədə kitabların yolu. Beytül-Hikmə nə idi: iki elmi baxış mənbələri ilə.' },
    en: { t: 'The House of Wisdom and the Translation Movement: the Paths of Books',
          d: 'How Euclid, Ptolemy, Galen, Kalila and Dimna and Indian astronomy came into Arabic, and later into Latin in Toledo and Palermo — book paths on a schematic map. What was the House of Wisdom: two scholarly views with their sources.' },
    ru: { t: 'Дом мудрости и движение переводов: пути книг на карте',
          d: 'Как Евклид, Птолемей, Гален, «Калила и Димна» и индийская астрономия пришли в арабский, а затем в латынь в Толедо и Палермо, — пути книг на схематической карте. Чем был Дом мудрости: два научных взгляда с источниками.' },
    tr: { t: 'Beytülhikme ve Tercüme Hareketi: Kitapların Yolu Haritada',
          d: 'Öklid, Batlamyus, Câlînûs, Kelîle ve Dimne ve Hint astronomisi Arapça’ya, ardından Toledo ve Palermo’da Latince’ye nasıl geçti — şematik haritada kitapların yolu. Beytülhikme neydi: kaynaklarıyla iki ilmî görüş.' },
    ar: { t: 'بيت الحكمة وحركة الترجمة: طرق الكتب على الخريطة',
          d: 'كيف انتقل إقليدس وبطليموس وجالينوس و«كليلة ودمنة» والفلك الهندي إلى العربية، ثم إلى اللاتينية في طليطلة وباليرمو — طرق الكتب على خريطة تخطيطية. ما بيت الحكمة: رأيان علميان بمصادرهما.' },
  },

  // Günbəzin akustikası (/dome-acoustics): saytın azanı üç məkanda, WebAudio ilə sintetik əks-səda
  domeacoustics: {
    az: { t: 'Günbəzin akustikası — azan açıq həyətdə, kiçik məsciddə və böyük günbəz altında',
          d: 'Saytın azan yazısını üç məkanda dinləyin: açıq həyət, kiçik məhəllə məscidi və böyük mərkəzi günbəz. Kəsik şəklində səs şüaları divarlardan əks olunur; əks-sədanın nə olduğu və günbəzin formasının əks-sədaya necə təsir etdiyi izah olunur.' },
    en: { t: 'Acoustics of the Dome — the Adhan in a Courtyard, a Small Mosque and Under a Great Dome',
          d: 'Hear the site’s adhan recording in three spaces: an open courtyard, a small neighbourhood mosque and a great central dome. Sound rays bounce off the walls of each cross-section, with a short explanation of reverberation and how a dome’s shape affects reverberation.' },
    ru: { t: 'Акустика купола — азан во дворе, в малой мечети и под большим куполом',
          d: 'Послушайте запись азана с сайта в трёх пространствах: открытый двор, небольшая квартальная мечеть и большой центральный купол. Звуковые лучи отражаются от стен в разрезе каждого здания; коротко о реверберации и о том, как форма купола влияет на реверберацию.' },
    tr: { t: 'Kubbenin Akustiği — Ezan Avluda, Küçük Mescitte ve Büyük Kubbenin Altında',
          d: 'Sitenin ezan kaydını üç mekânda dinleyin: açık avlu, küçük mahalle mescidi ve büyük merkezî kubbe. Kesit görünüşünde ses ışınları duvarlardan yansır; yankının ne olduğu ve kubbenin biçiminin yankıyı nasıl etkilediği kısaca anlatılır.' },
    ar: { t: 'صوتيات القبة — الأذان في الصحن والمسجد الصغير وتحت القبة الكبيرة',
          d: 'استمع إلى تسجيل الأذان في الموقع في ثلاثة أماكن: صحن مكشوف ومسجد حيّ صغير وقبة مركزية كبيرة. أشعة الصوت تنعكس عن الجدران في المقطع العرضي لكل مكان، مع شرح موجز للارتداد الصوتي وكيف يؤثر شكل القبة في الارتداد الصوتي.' },
  },

  // Siyər — Peyğəmbərin ﷺ həyatı (/seerah): xəritə + zaman xətti, hər hadisə mənbəyi ilə
  seerah: {
    az: { t: 'Siyər — Peyğəmbərin ﷺ həyatı xəritədə və zaman xəttində',
          d: 'Peyğəmbərin ﷺ həyatı: doğum, ilk vəhy, hicrət, Bədr, Uhud, Xəndək, Hüdeybiyyə, Məkkənin fəthi, Vida həcci — Hicaz xəritəsində, Quran və səhih hədis mənbələri ilə.' },
    en: { t: 'Seerah — the Life of the Prophet ﷺ on a Map and Timeline',
          d: 'The life of the Prophet ﷺ: birth, first revelation, Hijrah, Badr, Uhud, the Trench, Hudaybiyyah, the conquest of Makkah and the Farewell Hajj — mapped, with Quran and sahih hadith sources.' },
    ru: { t: 'Сира — жизнь Пророка ﷺ на карте и шкале времени',
          d: 'Жизнь Пророка ﷺ: рождение, первое откровение, хиджра, Бадр, Ухуд, Ров, Худайбия, взятие Мекки и Прощальный хадж — на карте Хиджаза, с источниками из Корана и достоверных хадисов.' },
    tr: { t: 'Siyer — Peygamber’in ﷺ Hayatı Harita ve Zaman Çizelgesinde',
          d: 'Peygamber’in ﷺ hayatı: doğum, ilk vahiy, hicret, Bedir, Uhud, Hendek, Hudeybiye, Mekke’nin fethi ve Veda Haccı — Hicaz haritasında, Kur’an ve sahih hadis kaynaklarıyla.' },
    ar: { t: 'السيرة النبوية — حياة النبي ﷺ على الخريطة والخط الزمني',
          d: 'حياة النبي ﷺ: المولد وبدء الوحي والهجرة وبدر وأحد والخندق والحديبية وفتح مكة وحجة الوداع — على خريطة الحجاز، مع مصادرها من القرآن والحديث الصحيح.' },
  },

  // Hilyə-i Şərif (/hilye): Osmanlı hilyə lövhəsinin hissələri (TDV «Hilye»), bəsmələ və Ənbiya 21:107
  hilye: {
    az: { t: 'Hilyə-i Şərif — Osmanlı hilyə lövhəsi hissə-hissə',
          // lang-ok: mənbənin (TDV İslâm Ansiklopedisi) adı
          d: 'Peyğəmbəri ﷺ sözlərlə vəsf edən Osmanlı xəttatlıq lövhəsi: başmaqam, göbək, hilal, dörd xəlifə, ayə (Ənbiya 21:107), ətək, qoltuqlar və pərvaz — TDV İslâm Ansiklopedisinə əsaslanan izahlarla.' },
    en: { t: 'Hilye-i Sherif — an Ottoman Hilye Panel, Part by Part',
          // lang-ok[İslâm]: mənbənin adı
          d: 'The Ottoman calligraphic panel that describes the Prophet ﷺ in words: bashmakam, göbek, hilal, the four caliphs, the ayah (al-Anbiya 21:107), etek, koltuk and pervaz — explained from the TDV İslâm Ansiklopedisi.' },
    ru: { t: 'Хилье-и шериф — османская панель хилье по частям',
          d: 'Османская каллиграфическая панель, описывающая Пророка ﷺ словами: башмакам, гёбек, хиляль, четыре халифа, аят (аль-Анбия 21:107), этек, колтук и перваз — с пояснениями по энциклопедии Диянет.' },
    tr: { t: 'Hilye-i Şerîf — Osmanlı Hilye Levhası Bölüm Bölüm',
          d: 'Peygamber’i ﷺ sözle tarif eden Osmanlı hat levhası: başmakam, göbek, hilâl, dört halife, âyet (Enbiyâ 21:107), etek, koltuklar ve pervaz — TDV İslâm Ansiklopedisi’ne dayanan açıklamalarla.' },
    ar: { t: 'الحلية الشريفة — لوحة الحلية العثمانية جزءًا جزءًا',
          d: 'اللوحة الخطية العثمانية التي تصف النبي ﷺ بالكلمات: رأس اللوحة، والدائرة الوسطى، والهلال، والخلفاء الأربعة، والآية (الأنبياء 21:107)، والذيل، والجانبان، والإطار — مع شروح من موسوعة الوقف التركي.' },
  },

  sahaba: {
    az: { t: 'Səhabələr — Peyğəmbərin yoldaşlarının həyatı',
          d: 'Peyğəmbərimizin səhabələrini tanı: Əbu Bəkr, Ömər, Osman, Əli və digərlərinin həyatı, İslama xidməti və ibrətli hadisələr.' },
    en: { t: 'The Sahaba — Lives of the Prophet’s Companions',
          d: 'Meet the companions of the Prophet ﷺ: the lives of Abu Bakr, Umar, Uthman, Ali and others, their service to Islam and the lessons they left.' },
    ru: { t: 'Сахабы — жизнь сподвижников Пророка',
          d: 'Познакомьтесь со сподвижниками Пророка ﷺ: жизнь Абу Бакра, Умара, Усмана, Али и других, их служение исламу и назидательные истории.' },
    tr: { t: 'Sahabeler — Peygamberimizin Arkadaşlarının Hayatı',
          d: 'Peygamberimizin sahabelerini tanı: Ebû Bekir, Ömer, Osman, Ali ve diğerlerinin hayatı, İslam’a hizmetleri ve ibretli olaylar.' },
    ar: { t: 'الصحابة — سير أصحاب النبي ﷺ',
          d: 'تعرّف على صحابة النبي ﷺ: حياة أبي بكر وعمر وعثمان وعلي وغيرهم، وخدمتهم للإسلام والدروس المستفادة من سيرهم.' },
  },

  scholars: {
    az: { t: 'Alimlər — İslam alimlərinin həyatı və əsərləri',
          d: 'Sələf yolunun alimlərini tanı: İmam Əhməd, əl-Buxari, İbn Teymiyyə, İbn Baz, İbn Useymin və başqalarının həyatı, müəllimləri, əsərləri və elmə töhfəsi.' },
    en: { t: 'Islamic Scholars — Lives and Works',
          d: 'Meet the scholars of the Salaf: Imam Ahmad, al-Bukhari, Ibn Taymiyyah, Ibn Baz, Ibn Uthaymin and others — their lives, teachers, works and legacy, with sources.' },
    ru: { t: 'Учёные ислама — жизнь и труды',
          d: 'Познакомьтесь с учёными саляфа: имам Ахмад, аль-Бухари, Ибн Таймия, Ибн Баз, Ибн Усаймин и другие — их жизнь, учителя, труды и вклад в науку, с источниками.' },
    tr: { t: 'İslam Âlimleri — Hayatları ve Eserleri',
          d: 'Selef yolunun âlimlerini tanı: İmam Ahmed, Buhârî, İbn Teymiyye, İbn Bâz, İbn Useymîn ve diğerlerinin hayatı, hocaları, eserleri ve ilme katkıları.' },
    ar: { t: 'العلماء — سيرهم ومؤلفاتهم',
          d: 'تعرّف على علماء السلف: الإمام أحمد والبخاري وابن تيمية وابن باز وابن عثيمين وغيرهم؛ سيرهم وشيوخهم وتلاميذهم ومؤلفاتهم وأثرهم في العلم، مع المصادر.' },
  },

  learn: {
    az: { t: 'Dərslər — əqidə, fiqh, əxlaq və elm dəlilləri ilə',
          d: 'Əqidə, təharət və namaz, oruc və qurban, ailə, əxlaq və elm üzrə qısa dərslər — Quran, səhih Sünnə və Sələf alimlərinin sözləri ilə, mənbələri göstərilib.' },
    en: { t: 'Lessons — Creed, Fiqh, Character and Knowledge',
          d: 'Short lessons on creed, prayer, fasting, family and character — from the Quran, the authentic Sunnah and the scholars of the Salaf, with sources.' },
    ru: { t: 'Уроки — акыда, фикх, нравы и знание',
          d: 'Краткие уроки по вероубеждению, очищению и намазу, посту и жертвоприношению, семье, нравам и знанию — из Корана, достоверной Сунны и слов учёных саляфа, с источниками.' },
    tr: { t: 'Dersler — Akide, Fıkıh, Ahlak ve İlim',
          d: 'Akide, taharet ve namaz, oruç ve kurban, aile, ahlak ve ilim üzerine kısa dersler — Kur’an, sahih Sünnet ve Selef âlimlerinin sözleriyle, kaynaklarıyla.' },
    ar: { t: 'الدروس — العقيدة والفقه والأخلاق والعلم',
          d: 'دروس مختصرة في العقيدة والطهارة والصلاة والصيام والأضاحي والأسرة والأخلاق والعلم، من القرآن والسنة الصحيحة وكلام علماء السلف، مع ذكر المصادر.' },
  },

  // Rabbanā duaları (/rabbana-duas): Quranda «رَبَّنَا» ilə başlayan 38 dua + dua küpü
  rabbana: {
    az: { t: 'Rabbanā duaları — Quranda «Rəbbimiz» ilə başlayan dualar',
          d: 'Quranda «Rəbbimiz» (رَبَّنَا) ilə başlayan 38 dua: İbrahim və İsmailin, İsanın, möminlərin duaları — ərəbcə ayə mətni, ayənin tərcüməsi, qiraət və Quranda ayəyə keçid. Dua küpündən təsadüfi dua çıxarın.' },
    en: { t: 'Rabbanā Duas — Supplications in the Quran Beginning with “Our Lord”',
          d: '38 supplications in the Quran that begin with “Our Lord” (رَبَّنَا): the duas of Ibrahim and Ismail, of Isa and of the believers — Arabic text of the ayah, its translation, recitation and a link to the ayah. Draw a random dua from the dua jar.' },
    ru: { t: 'Дуа «Раббана» — мольбы из Корана со словами «Господь наш»',
          d: '38 мольб из Корана, начинающихся словами «Господь наш» (رَبَّنَا): дуа Ибрахима и Исмаила, Исы и верующих — арабский текст аята, перевод, чтение и ссылка на аят. Достаньте случайную дуа из кувшина.' },
    tr: { t: 'Rabbenâ Duaları — Kur’an’da «Rabbimiz» ile Başlayan Dualar',
          d: 'Kur’an’da «Rabbimiz» (رَبَّنَا) diye başlayan 38 dua: İbrâhim ile İsmâil’in, İsa’nın ve müminlerin duaları — âyetin Arapça metni, meali, tilaveti ve âyete bağlantı. Dua küpünden rastgele bir dua çekin.' },
    ar: { t: 'أدعية «ربنا» في القرآن الكريم',
          d: 'ثمانية وثلاثون دعاءً قرآنيًا تبدأ بـ«رَبَّنَا»: دعاء إبراهيم وإسماعيل وعيسى والمؤمنين — نص الآية والتلاوة ورابط الآية في المصحف، مع جرّة الدعاء لاختيار دعاء عشوائي.' },
  },

  hisn: {
    az: { t: 'Hisnul-Müslim — Kitab və Sünnədən zikrlər tam şəkildə',
          d: 'Səid əl-Qəhtaninin "Hisnul-Müslim" kitabı tam: səhər-axşam zikrləri, yuxu, səfər, xəstəlik və digər hallar üçün dualar — ərəbcə, tərcümə və mənbə ilə.' },
    en: { t: 'Hisn al-Muslim — Complete Fortress of the Muslim',
          d: 'The complete Hisn al-Muslim by Sa‘id al-Qahtani: morning and evening adhkar and supplications for sleep, travel, illness and more — Arabic, translation and sources.' },
    ru: { t: 'Хиснуль-муслим — полная «Крепость мусульманина»',
          d: 'Полная «Крепость мусульманина» Саида аль-Кахтани: утренние и вечерние зикры, мольбы перед сном, в пути, при болезни и др. — арабский текст, перевод, источники.' },
    tr: { t: 'Hısnu’l-Müslim — Kur’an ve Sünnet’ten Zikirler',
          d: 'Saîd el-Kahtânî’nin Hısnu’l-Müslim kitabı eksiksiz: sabah-akşam zikirleri, uyku, yolculuk, hastalık ve diğer durumlar için dualar — Arapça, meal ve kaynak.' },
    ar: { t: 'حصن المسلم من أذكار الكتاب والسنة كاملًا',
          d: 'كتاب حصن المسلم لسعيد بن علي بن وهف القحطاني كاملًا: أذكار الصباح والمساء والنوم والسفر والمرض وغيرها، مع التخريج.' },
  },

  hadithbooks: {
    az: { t: 'Hədis kitabxanası — Buxari, Müslim, Sünən kitabları',
          d: 'Səhih əl-Buxari, Səhih Müslim, Əbu Davud, Tirmizi, Nəsai, İbn Macə və Müvətta — bölmə-bölmə ərəbcə mətn, tərcümə və alimlərin dərəcələri ilə.' },
    en: { t: 'Hadith Library — Bukhari, Muslim and the Sunan',
          d: 'Sahih al-Bukhari, Sahih Muslim, Abu Dawud, at-Tirmidhi, an-Nasa’i, Ibn Majah and the Muwatta — chapter by chapter with the Arabic text, translation and scholars’ grades.' },
    ru: { t: 'Библиотека хадисов — Бухари, Муслим и сборники «Сунан»',
          d: '«Сахих» аль-Бухари, «Сахих» Муслима, Абу Дауд, ат-Тирмизи, ан-Насаи, Ибн Маджа и «Муватта» — по разделам, с арабским текстом, переводом и оценками учёных.' },
    tr: { t: 'Hadis Kütüphanesi — Buhârî, Müslim ve Sünenler',
          d: 'Sahîh-i Buhârî, Sahîh-i Müslim, Ebû Dâvûd, Tirmizî, Nesâî, İbn Mâce ve Muvatta — bölüm bölüm Arapça metin, tercüme ve âlimlerin hükümleriyle.' },
    ar: { t: 'مكتبة الحديث — البخاري ومسلم والسنن',
          d: 'صحيح البخاري وصحيح مسلم وسنن أبي داود والترمذي والنسائي وابن ماجه والموطأ — كتابًا كتابًا بالنص العربي والترجمة وأحكام أهل العلم.' },
  },

  fatwa: {
    az: { t: 'Fətvalar və elm mənbələri — Sələf alimlərinin rəsmi saytları',
          d: 'İbn Baz, İbn Useymin, Daimi Fətva Komitəsi və IslamQA saytlarına mövzular üzrə keçidlər, hədisin dərəcəsini yoxlamaq üçün axtarış və əsas mətnlərin şərhləri.' },
    en: { t: 'Fatwas & Scholarly Sources — Official Sites of the Scholars',
          d: 'Topic-by-topic links to Ibn Baz, Ibn ‘Uthaymin, the Permanent Committee and IslamQA, a hadith grade checker and commentaries on the core texts.' },
    ru: { t: 'Фетвы и источники знаний — официальные сайты учёных',
          d: 'Ссылки по темам на сайты Ибн База, Ибн Усеймина, Постоянного комитета и «Ислам: вопрос и ответ», поиск степени хадиса и разъяснения основных текстов.' },
    tr: { t: 'Fetvalar ve İlim Kaynakları — Âlimlerin Resmî Siteleri',
          d: 'İbn Bâz, İbn Useymîn, Daimi Fetva Komitesi ve İslam Soru-Cevap sitelerine konulara göre bağlantılar, hadis derecesi arama ve temel metinlerin şerhleri.' },
    ar: { t: 'الفتاوى ومصادر العلم — المواقع الرسمية لأهل العلم',
          d: 'روابط مفهرسة بالموضوعات إلى مواقع ابن باز وابن عثيمين واللجنة الدائمة والإسلام سؤال وجواب، مع البحث عن درجة الحديث وشروح المتون.' },
  },

  nawawi40: {
    az: { t: 'Ən-Nəvəvinin 40 hədisi — ərəbcə, tərcümə və şərh',
          d: 'İmam ən-Nəvəvinin "Qırx hədis" toplusu: hər hədisin ərəb mətni, tərcüməsi, mənbəsi və alimlərin şərhlərindən əsas faydalar.' },
    en: { t: 'An-Nawawi’s Forty Hadith — Arabic, Translation, Lessons',
          d: 'Imam an-Nawawi’s Forty Hadith: the Arabic text of each hadith with translation, source and key lessons from the scholars’ explanations.' },
    ru: { t: '40 хадисов ан-Навави — текст, перевод и польза',
          d: 'Сорок хадисов имама ан-Навави: арабский текст каждого хадиса, перевод, источник и главные уроки из разъяснений учёных.' },
    tr: { t: 'Nevevî’nin Kırk Hadisi — Arapça, Meal ve Dersler',
          d: 'İmam Nevevî’nin Kırk Hadis’i: her hadisin Arapça metni, meali, kaynağı ve âlimlerin şerhlerinden çıkan temel dersler.' },
    ar: { t: 'الأربعون النووية — النص والترجمة والفوائد',
          d: 'الأربعون النووية للإمام النووي: نص كل حديث مع تخريجه وأهم فوائده من شروح أهل العلم.' },
  },

  hadeethenc: {
    // lang-ok[ensiklopediyası]: Azərbaycan sözüdür (ensiklopediya)
    az: { t: 'Hədis ensiklopediyası — mövzulara görə hədislər və şərhi',
          d: 'HadeethEnc.com-dan mövzulara bölünmüş hədislər: ərəbcə mətn, tərcümə, dərəcə, mənbə, şərh və faydalar — əqidə, fiqh, fəzilətlər, əxlaq və siyər.' },
    en: { t: 'Hadith Encyclopedia — Hadiths by Topic with Explanation',
          d: 'Hadiths by topic from HadeethEnc.com: Arabic text, translation, grade, reference, explanation and benefits — creed, fiqh, virtues, manners and seerah.' },
    ru: { t: 'Энциклопедия хадисов — хадисы по темам с разъяснением',
          d: 'Хадисы по темам из Энциклопедии пророческих хадисов: арабский текст, перевод, степень, источник, разъяснение и польза — вероубеждение, фикх, достоинства, нравы и жизнеописание.' },
    tr: { t: 'Hadis Ansiklopedisi — Konulara Göre Hadisler ve Şerhi',
          d: 'HadeethEnc.com’dan konulara göre hadisler: Arapça metin, tercüme, derece, kaynak, şerh ve faydalar — akide, fıkıh, faziletler, ahlak ve siyer.' },
    ar: { t: 'موسوعة الأحاديث النبوية — الأحاديث مصنفة مع شرحها',
          d: 'أحاديث مصنفة حسب الموضوعات من موسوعة الأحاديث النبوية: النص والترجمة والدرجة والتخريج والشرح والفوائد في العقيدة والفقه والفضائل والآداب والسيرة.' },
  },

  inheritance: {
    az: { t: 'Miras hesablayıcısı — Qurana görə payların bölgüsü',
          d: 'İslam miras (fəraiz) kalkulyatoru: ər, arvad, övlad, valideyn və qardaş-bacıların payları Quran və Sünnəyə görə — əvl, rədd və məhrumetmə qaydaları ilə.' },
    en: { t: 'Islamic Inheritance Calculator (Fara’id)',
          d: 'Calculate Islamic inheritance shares for spouses, children, parents and siblings according to the Quran and Sunnah — with ‘awl, radd and exclusion rules explained.' },
    ru: { t: 'Калькулятор наследства по шариату',
          d: 'Расчёт долей наследства по Корану и Сунне для супругов, детей, родителей, братьев и сестёр — с правилами ауль, радд и отстранения от наследства.' },
    tr: { t: 'İslami Miras Hesaplayıcı (Ferâiz)',
          d: 'Kur’an ve Sünnet’e göre eş, çocuk, anne-baba ve kardeşlerin miras paylarını hesaplayın — avl, redd ve hacb kurallarıyla.' },
    ar: { t: 'حاسبة المواريث — قسمة التركة وفق الكتاب والسنة',
          d: 'احسب أنصبة الورثة من الأزواج والأولاد والآباء والإخوة وفق الكتاب والسنة، مع بيان العول والرد والحجب.' },
  },

  qada: {
    az: { t: 'Qəza izləyicisi — qılınmamış namaz və oruclar',
          d: 'Qılınmamış namazları və tutulmamış Ramazan oruclarını hesablayın və qəzasını izləyin: təxmini hesablayıcı, gündəlik hədəf, qrafik və alimlərin hökmləri.' },
    en: { t: 'Qada Tracker — Missed Prayers and Fasts',
          d: 'Estimate and track making up missed prayers and Ramadan fasts: an estimator, daily goal, progress chart and the scholars’ rulings, stored only on your device.' },
    ru: { t: 'Учёт возмещения пропущенных намазов и постов',
          d: 'Подсчитайте и отслеживайте возмещение пропущенных намазов и постов Рамадана: оценка, дневная цель, график и решения учёных; данные хранятся только на устройстве.' },
    tr: { t: 'Kaza Takibi — Kılınmamış Namaz ve Oruçlar',
          d: 'Kılınmamış namazları ve tutulmamış Ramazan oruçlarını hesaplayın, kazasını takip edin: tahmin aracı, günlük hedef, grafik ve âlimlerin hükümleri.' },
    ar: { t: 'متابعة قضاء الصلوات والصيام الفائت',
          d: 'احسب الصلوات الفائتة وأيام رمضان التي لم تُصم وتابع قضاءها: أداة تقدير، وهدف يومي، ورسم بياني، وأقوال أهل العلم، والبيانات على جهازك فقط.' },
  },

  hijri: {
    az: { t: 'Hicri tarix çevirici — miladi və hicri təqvim',
          d: 'Miladi tarixi hicriyə və hicrini miladiyə çevirin: Ümmül-Qura təqvimi, ay cədvəli, bu günün hicri tarixi və ayların adları.' },
    en: { t: 'Hijri Date Converter — Gregorian ↔ Hijri',
          d: 'Convert Gregorian dates to Hijri and back with the Umm al-Qura calendar: today’s Hijri date, a monthly grid and the names of the Islamic months.' },
    ru: { t: 'Конвертер дат хиджры — григорианский ↔ хиджра',
          d: 'Переводите даты из григорианского календаря в хиджру и обратно по календарю Умм аль-Кура: сегодняшняя дата по хиджре, сетка месяца и названия месяцев.' },
    tr: { t: 'Hicri Tarih Çevirici — Miladi ↔ Hicri',
          d: 'Miladi tarihleri Hicrî’ye, Hicrî tarihleri miladiye çevirin: Ümmü’l-Kurâ takvimi, bugünün Hicrî tarihi, ay tablosu ve ay adları.' },
    ar: { t: 'محوّل التاريخ الهجري والميلادي',
          d: 'حوّل التاريخ الميلادي إلى الهجري والعكس وفق تقويم أم القرى: تاريخ اليوم الهجري، وجدول الشهر، وأسماء الأشهر الهجرية.' },
  },

  mushaf: {
    az: { t: 'Mushaf — Qurani-Kərim 604 səhifə, təcvid rəngləri ilə',
          d: 'Mədinə mushafı səhifə-səhifə: 604 səhifə, 15 sətir, cüz və hizb, təcvid rəngləri və hər sözün mənası, kökü və oxunuşu.' },
    en: { t: 'Mushaf — The Quran Page by Page with Tajweed Colours',
          d: 'The Madani mushaf page by page: 604 pages, 15 lines, juz and hizb markers, tajweed colours and word-by-word meaning, root and transliteration.' },
    ru: { t: 'Мусхаф — Коран постранично с цветами таджвида',
          d: 'Мединский мусхаф постранично: 604 страницы по 15 строк, джузы и хизбы, цвета таджвида и значение, корень и транслитерация каждого слова.' },
    tr: { t: 'Mushaf — Tecvid Renkleriyle Sayfa Sayfa Kur’an',
          d: 'Medine mushafı sayfa sayfa: 604 sayfa, 15 satır, cüz ve hizb, tecvid renkleri ve her kelimenin anlamı, kökü ve okunuşu.' },
    ar: { t: 'المصحف — القرآن الكريم صفحة صفحة بألوان التجويد',
          d: 'مصحف المدينة صفحة صفحة: 604 صفحات في 15 سطرًا، مع الأجزاء والأحزاب وألوان التجويد ومعنى كل كلمة وجذرها.' },
  },

  quranroots: {
    az: { t: 'Quranda kök axtarışı — ərəb sözlərinin kökləri',
          d: 'Quran sözlərini ərəb kökünə görə axtarın: kökün neçə dəfə keçdiyi, törəmə formalar və həmin sözlərin işləndiyi bütün ayələr.' },
    en: { t: 'Quran Root Search — Arabic Word Roots',
          d: 'Search Quran words by Arabic root: how often a root occurs, its derived forms and every ayah where those words appear, with highlights.' },
    ru: { t: 'Поиск по корням Корана — корни арабских слов',
          d: 'Ищите слова Корана по арабскому корню: сколько раз встречается корень, производные формы и все аяты, где эти слова употреблены.' },
    tr: { t: 'Kur’an’da Kök Araması — Arapça Kelime Kökleri',
          d: 'Kur’an kelimelerini Arapça köke göre arayın: kökün kaç kez geçtiği, türemiş formlar ve bu kelimelerin geçtiği bütün ayetler.' },
    ar: { t: 'البحث في القرآن بالجذر — جذور الكلمات العربية',
          d: 'ابحث عن كلمات القرآن بجذرها: عدد مرات ورود الجذر، والصيغ المشتقة منه، وجميع الآيات التي وردت فيها مع تمييزها.' },
  },

  // Quran necə toplandı (/quran-history): Hira → Yəmamə → Əbu Bəkrin suhufu → Osmanın nüsxələri → bu gün
  quranhistory: {
    az: { t: 'Quran necə toplandı — Hiradan bugünkü mushafa',
          d: 'Quranın toplanma tarixi altı mərhələdə: Hirada ilk vəhy, 23 il əzbər və yazı, Yəmamədən sonra Əbu Bəkrin dövründə toplanma, Həfsədəki səhifələr və Osmanın nüsxələri — Səhih əl-Buxari 4986, 4987 mənbələri ilə.' },
    en: { t: 'How the Quran Was Compiled — from Hira to Today’s Mushaf',
          d: 'The compilation of the Quran in six stages: the first revelation in Hira, 23 years of memorising and writing, the collection under Abu Bakr after al-Yamamah, the sheets kept with Hafsah and the copies of ‘Uthman — with sources from Sahih al-Bukhari 4986 and 4987.' },
    ru: { t: 'Как был собран Коран — от Хиры до современного мусхафа',
          d: 'История собирания Корана в шести этапах: первое откровение в Хире, 23 года заучивания и записи, собрание при Абу Бакре после Ямамы, листы у Хафсы и списки Усмана — с источниками из «Сахиха» аль-Бухари 4986 и 4987.' },
    tr: { t: 'Kur’an Nasıl Toplandı — Hira’dan Bugünkü Mushafa',
          d: 'Kur’an’ın toplanma tarihi altı aşamada: Hira’da ilk vahiy, 23 yıl ezber ve yazı, Yemâme’den sonra Ebû Bekir döneminde toplanma, Hafsa’daki sayfalar ve Osman’ın nüshaları — Sahîh-i Buhârî 4986 ve 4987 kaynaklarıyla.' },
    ar: { t: 'كيف جُمع القرآن — من غار حراء إلى مصحف اليوم',
          d: 'تاريخ جمع القرآن في ست مراحل: بدء الوحي في حراء، وثلاث وعشرون سنة من الحفظ والكتابة، والجمع في عهد أبي بكر بعد اليمامة، والصحف عند حفصة، ومصاحف عثمان — مع مصادرها من صحيح البخاري 4986 و4987.' },
  },

  // Quranda peyğəmbərlər (/quran-prophets): 25 adın keçmə sayı (Quranic Arabic Corpus, generator) və ayələri
  quranprophets: {
    az: { t: 'Quranda peyğəmbərlər — 25 adın neçə dəfə keçdiyi və ayələri',
          d: 'Quranda adı çəkilən 25 peyğəmbər: hər adın neçə dəfə keçdiyi, hansı surələrdə və ayələrdə olduğu. Saylar Quranın söz-söz morfoloji təhlilindən (Quranic Arabic Corpus) hesablanıb.' },
    en: { t: 'Prophets in the Quran — How Often Each of the 25 Names Occurs',
          d: 'The 25 prophets named in the Quran: how many times each name occurs and in which surahs and ayahs. The counts are computed from the word-by-word morphology of the Quran (Quranic Arabic Corpus).' },
    ru: { t: 'Пророки в Коране — сколько раз встречается каждое из 25 имён',
          // lang-ok[Quranic,Arabic,Corpus]: mənbənin adı
          d: '25 пророков, названных в Коране: сколько раз встречается каждое имя, в каких сурах и аятах. Числа вычислены по пословной морфологии Корана (Quranic Arabic Corpus).' },
    tr: { t: 'Kur’an’da Peygamberler — 25 Adın Kaç Kez Geçtiği ve Âyetleri',
          // lang-ok[Quranic]: mənbənin adı
          d: 'Kur’an’da adı geçen 25 peygamber: her adın kaç kez geçtiği, hangi surelerde ve âyetlerde olduğu. Sayılar Kur’an’ın kelime kelime morfolojisinden (Quranic Arabic Corpus) hesaplandı.' },
    ar: { t: 'الأنبياء في القرآن — كم مرة ورد كل اسم من الأسماء الخمسة والعشرين',
          // lang-ok[Quranic,Arabic,Corpus]: اسم المصدر
          d: 'الأنبياء الخمسة والعشرون المذكورون في القرآن: عدد مرات ورود كل اسم، وفي أي السور والآيات. الأعداد محسوبة من التحليل الصرفي للقرآن كلمةً كلمة (Quranic Arabic Corpus).' },
  },

  // Nazil olma sırası (/quran-revelation-order): 114 surə mushaf ⇄ nazil olma sırası, Məkki/Mədəni
  revelationorder: {
    az: { t: 'Nazil olma sırası — 114 surə mushaf və vəhy ardıcıllığı ilə',
          d: 'Quranın 114 surəsi mushaf sırası ilə və nazil olma sırası ilə: Ələq surəsindən başlayaraq, Məkki və Mədəni surələr, hicrət nöqtəsi zaman xəttində. Mənbə: Quran.com cədvəli.' },
    en: { t: 'Order of Revelation — the 114 Surahs in Mushaf and Revelation Order',
          d: 'The 114 surahs of the Quran in mushaf order and in order of revelation: starting with al-Alaq, Meccan and Medinan surahs, and the Hijrah on a timeline. Source: the Quran.com table.' },
    ru: { t: 'Порядок ниспослания — 114 сур в порядке мусхафа и откровения',
          // lang-ok[Quran]: mənbənin adı (Quran.com)
          d: '114 сур Корана в порядке мусхафа и в порядке ниспослания: начиная с суры «аль-Алак», мекканские и мединские суры и хиджра на шкале времени. Источник: таблица Quran.com.' },
    tr: { t: 'Nüzul Sırası — 114 Sure Mushaf ve İniş Sırasıyla',
          // lang-ok[Quran]: mənbənin adı (Quran.com)
          d: 'Kur’an’ın 114 suresi mushaf sırasıyla ve nüzul sırasıyla: Alak suresinden başlayarak Mekkî ve Medenî sureler, hicret noktası zaman çizelgesinde. Kaynak: Quran.com tablosu.' },
    ar: { t: 'ترتيب النزول — سور القرآن الـ114 بترتيب المصحف وترتيب النزول',
          // lang-ok[Quran]: mənbənin adı (Quran.com)
          d: 'سور القرآن الـ114 بترتيب المصحف وبترتيب النزول: بدءًا بسورة العلق، مع السور المكية والمدنية وموضع الهجرة على خط زمني. المصدر: جدول Quran.com.' },
  },

  mosquetv: {
    az: { t: 'Məscid ekranı — azan və iqamə vaxtları televizorda',
          d: 'Məscid televizoru üçün tam ekran: saat, hicri tarix, azan və iqamə vaxtları, növbəti namaza geri sayım, cümə vaxtı və ayələr. Linklə qurulur.' },
    en: { t: 'Mosque Display — Adhan and Iqamah Times for TV',
          d: 'A full-screen display for mosque TVs: clock, Hijri date, adhan and iqamah times, countdown to the next prayer, Jumu‘ah time and verses — set up by a link.' },
    ru: { t: 'Экран мечети — время азана и икамы на телевизоре',
          d: 'Полноэкранный режим для телевизора в мечети: часы, дата по хиджре, время азана и икамы, отсчёт до намаза, время джума и аяты — настройка по ссылке.' },
    tr: { t: 'Cami Ekranı — Televizyonda Ezan ve Kamet Vakitleri',
          d: 'Cami televizyonu için tam ekran: saat, Hicrî tarih, ezan ve kamet vakitleri, sonraki namaza geri sayım, cuma vakti ve ayetler — bağlantıyla kurulur.' },
    ar: { t: 'شاشة المسجد — أوقات الأذان والإقامة على التلفاز',
          d: 'شاشة كاملة لتلفاز المسجد: الساعة والتاريخ الهجري وأوقات الأذان والإقامة والعد التنازلي ووقت الجمعة وآيات، وتُضبط برابط.' },
  },

  widget: {
    az: { t: 'Sayt üçün namaz vaxtları bloku — pulsuz yerləşdirmə kodu',
          d: 'Öz saytınıza namaz vaxtlarını bir sətir kodla əlavə edin: şəhər, dil və rəng seçin, kodu kopyalayın. Azərbaycan şəhərləri Əbu Bəkr məscidinin cədvəli ilə.' },
    en: { t: 'Prayer Times Widget — Free Embed Code for Your Site',
          d: 'Add prayer times to your own website with one line of code: choose the city, language and theme, then copy the embed code. Free and lightweight.' },
    ru: { t: 'Виджет времени намаза — бесплатный код для сайта',
          d: 'Добавьте время намаза на свой сайт одной строкой кода: выберите город, язык и тему и скопируйте код. Бесплатно и легко.' },
    tr: { t: 'Namaz Vakitleri Aracı — Siteniz İçin Ücretsiz Kod',
          d: 'Kendi sitenize tek satır kodla namaz vakitleri ekleyin: şehir, dil ve tema seçin, kodu kopyalayın. Ücretsiz ve hafif.' },
    ar: { t: 'أداة مواقيت الصلاة — شيفرة مجانية لموقعك',
          d: 'أضف مواقيت الصلاة إلى موقعك بسطر واحد من الشيفرة: اختر المدينة واللغة والمظهر ثم انسخ الشيفرة. مجانية وخفيفة.' },
  },

  group: {
    az: { t: 'Qrup xətmi və ortaq hədəflər — birlikdə ibadət',
          d: 'Dostlar və ailə ilə Quranı cüzlərə bölüb birlikdə xətm edin və ya "40 gün sübh namazı" kimi ortaq hədəf qoyun. Hesab lazım deyil, keçidlə paylaşılır.' },
    en: { t: 'Group Khatm and Shared Goals — Worship Together',
          d: 'Split the Quran into juz with friends and family to complete a khatm together, or set a shared goal such as 40 days of Fajr on time. No account needed — share a link.' },
    ru: { t: 'Общий хатм и цели — поклонение вместе',
          d: 'Разделите Коран на джузы с друзьями и семьёй и завершите хатм вместе или поставьте общую цель, например 40 дней фаджра вовремя. Без регистрации — по ссылке.' },
    tr: { t: 'Grup Hatmi ve Ortak Hedefler — Birlikte İbadet',
          d: 'Kur’an’ı dost ve ailenizle cüzlere bölüp birlikte hatmedin ya da 40 gün sabah namazı gibi ortak bir hedef koyun. Hesap gerekmez, bağlantıyla paylaşılır.' },
    ar: { t: 'الختمة الجماعية والأهداف المشتركة',
          d: 'قسّم القرآن أجزاءً مع أصدقائك وأهلك لتختموا معًا، أو ضعوا هدفًا مشتركًا كأربعين يومًا من صلاة الفجر في وقتها. بلا حساب، بمشاركة رابط.' },
  },

  muhasabah: {
    az: { t: 'Muhasəbə gündəliyi — gündəlik özünü hesaba çəkmək',
          d: 'Hər gün özünüzü hesaba çəkin: namaz, Quran, zikrlər, dil, valideyn haqqı və tövbə üzrə suallar, son 90 günün xəritəsi. Məlumat yalnız cihazınızda qalır.' },
    en: { t: 'Muhasabah Journal — Daily Self-Accounting',
          d: 'Hold yourself to account each day: questions on prayer, Quran, adhkar, speech, parents and repentance, with a 90-day map. Your data stays only on your device.' },
    ru: { t: 'Дневник мухасабы — ежедневный отчёт перед собой',
          d: 'Ежедневно отчитывайтесь перед собой: намаз, Коран, зикры, язык, права родителей и покаяние, карта за 90 дней. Данные хранятся только на вашем устройстве.' },
    tr: { t: 'Muhasebe Günlüğü — Günlük Nefis Muhasebesi',
          d: 'Her gün nefsinizi hesaba çekin: namaz, Kur’an, zikirler, dil, anne-baba hakkı ve tövbe soruları, son 90 günün haritası. Veriler yalnızca cihazınızda kalır.' },
    ar: { t: 'دفتر محاسبة النفس اليومية',
          d: 'حاسب نفسك كل يوم: الصلاة والقرآن والأذكار وحفظ اللسان وبر الوالدين والتوبة، مع خريطة آخر 90 يومًا، والبيانات على جهازك فقط.' },
  },

  halalcheck: {
    az: { t: 'Halal qida yoxlaması — E-kodlar və barkod',
          d: 'Qida əlavələrinin (E-kodların) mənşəyini yoxlayın və barkodla məhsulun tərkibinə baxın: heyvan, bitki və ya şübhəli mənşə, fiqh qaydaları ilə.' },
    en: { t: 'Halal Food Check — E-numbers and Barcodes',
          d: 'Check the origin of food additives (E-numbers) and look up a product’s ingredients by barcode: animal, plant or doubtful origin, with the fiqh principles.' },
    ru: { t: 'Проверка на халяль — E-добавки и штрихкоды',
          d: 'Проверьте происхождение пищевых добавок (E-кодов) и состав продукта по штрихкоду: животное, растительное или сомнительное происхождение, с правилами фикха.' },
    tr: { t: 'Helal Gıda Kontrolü — E-kodları ve Barkod',
          d: 'Gıda katkı maddelerinin (E-kodlarının) kaynağını kontrol edin ve barkodla ürünün içeriğine bakın: hayvansal, bitkisel veya şüpheli köken, fıkıh kurallarıyla.' },
    ar: { t: 'فحص الأطعمة الحلال — أرقام E والباركود',
          d: 'تحقّق من مصدر المضافات الغذائية (أرقام E) واطّلع على مكوّنات المنتج بالباركود: حيواني أو نباتي أو مشتبه، مع القواعد الفقهية.' },
  },

  holyplaces: {
    az: { t: 'Müqəddəs Yerlər — Kəbə, Məscidi-Nəbəvi və s.',
          d: 'İslamın müqəddəs məkanlarını tanı: Məscidül-Həram, Məscidi-Nəbəvi, Məscidül-Əqsa, Ərəfat, Hira mağarası və 10 müqəddəs yer.' },
    en: { t: 'Holy Places — Kaaba, Masjid an-Nabawi & More',
          d: 'Discover Islam’s holiest sites: Masjid al-Haram, Masjid an-Nabawi, Masjid al-Aqsa, Arafat, the cave of Hira and 10 sacred places with maps.' },
    ru: { t: 'Святые места — Кааба, Мечеть Пророка и другие',
          d: 'Познакомьтесь со святынями ислама: Масджид аль-Харам, Мечеть Пророка, Масджид аль-Акса, Арафат, пещера Хира — всего 10 святых мест с картами.' },
    tr: { t: 'Kutsal Yerler — Kâbe, Mescid-i Nebevî ve Dahası',
          d: 'İslam’ın kutsal mekânlarını tanı: Mescid-i Haram, Mescid-i Nebevî, Mescid-i Aksâ, Arafat, Hira mağarası — haritalarıyla toplam 10 kutsal yer.' },
    ar: { t: 'الأماكن المقدسة — الكعبة والمسجد النبوي وغيرها',
          d: 'تعرّف على أقدس الأماكن في الإسلام: المسجد الحرام والمسجد النبوي والمسجد الأقصى وعرفات وغار حراء، في ١٠ أماكن مقدسة مع الخرائط.' },
  },

  // Kisva yaxından (/kiswa): adlı hissələr (hizam, sitarə, künc panelləri, qənadil, ithaf), mənbəli faktlar, muzey nümunələri
  kiswa: {
    az: { t: 'Kəbənin örtüyü: Kisva yaxından — hizam, sitarə və künc panelləri',
          d: 'Kəbənin qara ipək örtüyü — kisva — toxunmaqla açılan sxemdə: qızılı kəmər (hizam), qapı pərdəsi (sitarə), İxlas surəsi olan künc panelləri, qənadil və ithaf parçası. Mənbəli faktlar və muzeylərdəki tarixi kisva parçalarının ayələri.' },
    en: { t: 'The Kaaba’s Covering: the Kiswa Up Close — Hizam, Sitara and Corner Panels',
          d: 'The black silk covering of the Kaaba — the kiswa — in an interactive diagram: the gold belt (hizam), the door curtain (sitara), the corner panels with Surah al-Ikhlas, the qanadil and the dedication piece. Sourced facts and the ayahs on historic kiswa pieces in museums.' },
    ru: { t: 'Покрывало Каабы: кисва вблизи — хизам, ситара и угловые панели',
          d: 'Чёрное шёлковое покрывало Каабы — кисва — на интерактивной схеме: золотой пояс (хизам), занавес двери (ситара), угловые панели с сурой аль-Ихлас, канадиль и дарственная часть. Факты с источниками и аяты на исторических частях кисвы в музеях.' },
    tr: { t: 'Kâbe’nin Örtüsü: Yakından Kisve — Hizâm, Sitâre ve Köşe Panoları',
          d: 'Kâbe’nin siyah ipek örtüsü kisve etkileşimli bir şemada: altın kuşak (hizâm), kapı perdesi (sitâre), İhlâs sûresi yazılı köşe panoları, kanâdil ve ithaf parçası. Kaynaklı bilgiler ve müzelerdeki tarihî kisve parçalarının âyetleri.' },
    ar: { t: 'كسوة الكعبة عن قرب — الحزام والستارة والقطع الركنية',
          d: 'كسوة الكعبة من الحرير الأسود في مخطط تفاعلي: الحزام الذهبي، وستارة الباب، والقطع الركنية بسورة الإخلاص، والقناديل، وقطعة الإهداء. حقائق موثّقة بمصادرها، وآيات قطع الكسوة التاريخية في المتاحف.' },
  },

  dailytracker: {
    az: { t: 'Gündəlik İbadət İzləyicisi — 10 Əməli İzlə',
          d: '5 vaxt namaz, Quran oxunuşu, zikr, sədəqə və digər gündəlik ibadətlərini qeyd et. Seriya günləri və həftəlik statistika ilə davamlılıq qur.' },
    en: { t: 'Daily Worship Tracker — Build Consistent Ibadah',
          d: 'Log your five daily prayers, Quran reading, dhikr, sadaqah and other acts of worship. Streaks and weekly stats help you stay consistent.' },
    ru: { t: 'Трекер ибадата — ежедневные поклонения',
          d: 'Отмечайте пять ежедневных намазов, чтение Корана, зикр, садаку и другие поклонения. Серии дней и недельная статистика помогают быть постоянным.' },
    tr: { t: 'Günlük İbadet Takibi — 10 Ameli Takip Et',
          d: 'Beş vakit namaz, Kuran okuma, zikir, sadaka ve diğer günlük ibadetlerini işaretle. Seri günleri ve haftalık istatistiklerle istikrar kazan.' },
    ar: { t: 'متابعة العبادات اليومية — ١٠ أعمال',
          d: 'سجّل صلواتك الخمس وتلاوة القرآن والذكر والصدقة وغيرها من العبادات اليومية، مع سلاسل الأيام والإحصاءات الأسبوعية لتبقى مواظباً.' },
  },

  charity: {
    az: { t: 'Sədəqə Gündəliyi — Xeyir Əməllərini Qeyd Et',
          d: 'Verdiyin sədəqə və xeyir əməlləri qeyd et, aylıq və illik cəmi gör. Zəkat öhdəliyindən ayrıca könüllü sədəqəni izlə.' },
    en: { t: 'Sadaqah Journal — Track Your Charitable Giving',
          d: 'Record the charity you give and see monthly and yearly totals. Keep voluntary sadaqah tracked separately from your obligatory zakat.' },
    ru: { t: 'Дневник садаки — учёт благих дел',
          d: 'Записывайте садаку и добрые дела, смотрите итоги за месяц и год. Добровольная садака учитывается отдельно от обязательного закята.' },
    tr: { t: 'Sadaka Günlüğü — Hayırlarını Kaydet',
          d: 'Verdiğin sadaka ve hayırları kaydet, aylık ve yıllık toplamları gör. Gönüllü sadakayı farz olan zekâttan ayrı takip et.' },
    ar: { t: 'سجل الصدقات — دوّن أعمال الخير',
          d: 'سجّل ما تتصدق به من صدقات وأعمال خير، واطّلع على المجموع الشهري والسنوي، وتابع صدقة التطوع بمعزل عن الزكاة الواجبة.' },
  },

  duajournal: {
    az: { t: 'Dua Gündəliyi — Şəxsi Dualarını Yaz və İzlə',
          d: 'Şəxsi dualarını yaz, tarixlə qeyd et və qəbul olunanları işarələ. Allahın sənə cavab verdiyi anları bir yerdə saxla.' },
    en: { t: 'Dua Journal — Write and Track Your Personal Duas',
          d: 'Write down your personal duas, date them and mark the ones that have been answered. Keep a record of how your prayers were met over time.' },
    ru: { t: 'Дневник дуа — записывайте свои мольбы',
          d: 'Записывайте личные дуа, отмечайте дату и те, что были приняты. Храните в одном месте историю того, как ваши мольбы получали ответ.' },
    tr: { t: 'Dua Günlüğü — Dualarını Yaz ve Takip Et',
          d: 'Kişisel dualarını yaz, tarihle kaydet ve kabul olanları işaretle. Allah’ın dualarına karşılık verdiği anları tek yerde sakla.' },
    ar: { t: 'مذكرة الدعاء — اكتب أدعيتك وتابعها',
          d: 'اكتب أدعيتك الشخصية وسجّل تاريخها وعلّم على ما استُجيب منها، واحفظ في مكان واحد لحظات استجابة الله لدعائك.' },
  },

  quotes: {
    az: { t: 'İslami Sitat Generatoru — Ayə və Hədis Şəkilləri',
          d: 'Ayə və hədislərdən gözəl paylaşım şəkilləri hazırla. Fon, şrift və rəngi seç, yüklə və sosial şəbəkələrdə paylaş.' },
    en: { t: 'Islamic Quote Maker — Verse & Hadith Images',
          d: 'Turn Quran verses and hadith into beautiful shareable images. Pick a background, font and colour, then download and share on social media.' },
    ru: { t: 'Генератор цитат — картинки с аятами и хадисами',
          d: 'Превращайте аяты Корана и хадисы в красивые картинки: выберите фон, шрифт и цвет, затем скачайте и поделитесь в соцсетях.' },
    tr: { t: 'İslami Alıntı Oluşturucu — Ayet ve Hadis Görselleri',
          d: 'Ayet ve hadislerden paylaşılabilir güzel görseller hazırla. Arka planı, yazı tipini ve rengi seç; indir ve sosyal medyada paylaş.' },
    ar: { t: 'صانع الاقتباسات — صور الآيات والأحاديث',
          d: 'حوّل آيات القرآن والأحاديث إلى صور جميلة قابلة للمشاركة: اختر الخلفية والخط واللون، ثم حمّلها وشاركها على وسائل التواصل.' },
  },

  analytics: {
    az: { t: 'Quran oxu statistikası — irəliləyişini gör',
          d: 'Quran oxu vərdişini rəqəmlərlə gör: oxunan surələr, sərf olunan vaxt, həftəlik qrafik və ən aktiv günlərin.' },
    en: { t: 'Quran Reading Stats — See Your Progress',
          d: 'See your Quran reading habit in numbers: surahs completed, time spent, a weekly chart and the days you read most consistently.' },
    ru: { t: 'Статистика чтения Корана — ваш прогресс',
          d: 'Ваша привычка читать Коран в цифрах: прочитанные суры, затраченное время, недельный график и дни, когда вы читаете чаще всего.' },
    tr: { t: 'Kuran Okuma İstatistikleri — İlerlemeni Gör',
          d: 'Kuran okuma alışkanlığını rakamlarla gör: okunan sureler, harcanan süre, haftalık grafik ve en düzenli okuduğun günler.' },
    ar: { t: 'إحصائيات قراءة القرآن — تابع تقدّمك',
          d: 'شاهد عادتك في قراءة القرآن بالأرقام: السور المقروءة والوقت المستغرق ورسم بياني أسبوعي والأيام الأكثر مواظبة على القراءة.' },
  },

  videos: {
    az: { t: 'İslami Videolar — Dərslər, Xütbələr və Qiraət',
          d: 'Seçilmiş İslami videoları izlə: dini dərslər, cümə xütbələri, Quran qiraəti və moizələr. Mövzu üzrə kateqoriyalara bölünüb.' },
    en: { t: 'Islamic Videos — Lectures, Khutbahs & Recitation',
          d: 'Watch a curated library of Islamic videos: lessons, Friday khutbahs, Quran recitation and reminders, organised by topic.' },
    ru: { t: 'Исламские видео — уроки, хутбы и чтение Корана',
          d: 'Смотрите подборку исламских видео: уроки, пятничные хутбы, чтение Корана и напоминания, упорядоченные по темам.' },
    tr: { t: 'İslami Videolar — Dersler, Hutbeler ve Kıraat',
          d: 'Seçilmiş İslami videoları izle: dini dersler, cuma hutbeleri, Kuran kıraati ve sohbetler. Konularına göre kategorilere ayrılmış.' },
    ar: { t: 'فيديوهات إسلامية — دروس وخطب وتلاوات',
          d: 'شاهد مكتبة مختارة من الفيديوهات الإسلامية: دروس دينية وخطب الجمعة وتلاوات القرآن ومواعظ، مرتبة حسب الموضوع.' },
  },

  books: {
    az: { t: 'İslami kitablar — pulsuz onlayn kitabxana',
          d: 'İslami kitabları onlayn oxu və yüklə: təfsir, hədis, fiqh, siyər və əxlaq kitabları. Kateqoriya üzrə axtarış ilə, pulsuz.' },
    en: { t: 'Islamic Books — Free Online Library',
          d: 'Read and download Islamic books online: tafsir, hadith, fiqh, seerah and works on character. Browse by category, completely free.' },
    ru: { t: 'Исламские книги — бесплатная онлайн-библиотека',
          d: 'Читайте и скачивайте исламские книги: тафсир, хадисы, фикх, сира и книги о нравственности. Поиск по категориям, бесплатно.' },
    tr: { t: 'İslami Kitaplar — Ücretsiz Online Kütüphane',
          d: 'İslami kitapları online oku ve indir: tefsir, hadis, fıkıh, siyer ve ahlak kitapları. Kategoriye göre arama ile, ücretsiz.' },
    ar: { t: 'كتب إسلامية — مكتبة مجانية على الإنترنت',
          d: 'اقرأ الكتب الإسلامية وحمّلها: التفسير والحديث والفقه والسيرة والأخلاق، مع التصفح حسب التصنيف، وكل ذلك مجاناً.' },
  },

  aichat: {
    az: { t: `${BRAND.aiName.az} — İslami Suallarına Cavab Al`,
          d: 'İslamla bağlı suallarını AI köməkçiyə ver: namaz, oruc, halal-haram, Quran və hədis mövzularında izahlı cavablar. Fətva deyil — dini hökm üçün etibarlı alimə müraciət edin.' },
    en: { t: `${BRAND.aiName.en} — Ask Your Questions About Islam`,
          d: 'Ask the AI assistant about Islam: prayer, fasting, halal and haram, the Quran and hadith, explained in 5 languages. Not a fatwa — consult a trusted scholar for rulings.' },
    ru: { t: `${BRAND.aiName.ru} — ответы на вопросы об исламе`,
          d: 'Задайте ИИ-помощнику вопросы об исламе: намаз, пост, халяль и харам, Коран и хадисы — с пояснениями на 5 языках. Это не фетва — за решениями обращайтесь к надёжному учёному.' },
    tr: { t: `${BRAND.aiName.tr} — İslam Hakkında Sorular`,
          d: 'İslam hakkındaki sorularını yapay zekâ asistanına sor: namaz, oruç, helal-haram, Kuran ve hadis üzerine açıklamalar. Fetva değildir — hükümler için güvenilir bir âlime danışın.' },
    ar: { t: `${BRAND.aiName.ar} — أجوبة عن أسئلتك في الإسلام`,
          d: 'اسأل المساعد الذكي عن الإسلام: الصلاة والصيام والحلال والحرام والقرآن والحديث، مع الشرح بخمس لغات. ليست فتوى — للأحكام الشرعية يُرجى الرجوع إلى عالم موثوق.' },
  },

  kids: {
    az: { t: 'Uşaqlar üçün İslam — Əyləncəli Dini Təhsil',
          d: 'Uşaqlara İslamı sevdirərək öyrət: sadə dua və surələr, peyğəmbər hekayələri, əxlaq dərsləri və əyləncəli oyunlar.' },
    en: { t: 'Islam for Kids — Fun Islamic Learning',
          d: 'Teach children about Islam the joyful way: simple duas and surahs, stories of the prophets, lessons in good character and playful games.' },
    ru: { t: 'Ислам для детей — увлекательное обучение',
          d: 'Учите детей исламу с радостью: простые дуа и суры, истории пророков, уроки хорошего нрава и весёлые игры.' },
    tr: { t: 'Çocuklar İçin İslam — Eğlenceli Din Eğitimi',
          d: 'Çocuklara İslam’ı sevdirerek öğret: kolay dualar ve sureler, peygamber kıssaları, ahlak dersleri ve eğlenceli oyunlar.' },
    ar: { t: 'الإسلام للأطفال — تعلّم ممتع',
          d: 'علّم الأطفال الإسلام بطريقة محببة: أدعية وسور قصيرة، وقصص الأنبياء، ودروس في الأخلاق، وألعاب ممتعة.' },
  },

  // ── Hüquqi sənədlər (PrivacyPage, TermsPage, LicensesPage) ──
  privacy: {
    az: { t: 'Məxfilik siyasəti — Hansı məlumat, harada və nə üçün',
          d: 'Muslims.cc hesab tələb etmir, reklam və izləmə kukisi işlətmir. Hansı məlumatın brauzerdə qaldığını, nəyin serverə getdiyini və necə silindiyini öyrənin.' },
    en: { t: 'Privacy Policy — What Data, Where and Why',
          d: 'Muslims.cc needs no account and uses no ads or tracking cookies. Learn what stays in your browser, what reaches our server and how you can delete it.' },
    ru: { t: 'Политика конфиденциальности — какие данные и зачем',
          d: 'Muslims.cc не требует регистрации, не показывает рекламу и не ставит отслеживающих куки. Что хранится в браузере, что попадает на сервер и как это удалить.' },
    ar: { t: 'سياسة الخصوصية — ما البيانات وأين ولماذا',
          d: 'لا يتطلب Muslims.cc إنشاء حساب ولا يستخدم إعلانات أو ملفات تتبّع. تعرّف على ما يبقى في متصفحك وما يصل إلى خادمنا وكيف يمكنك حذفه بنفسك.' },
    tr: { t: 'Gizlilik Politikası — Hangi Veri, Nerede ve Neden',
          d: 'Muslims.cc hesap istemez, reklam ve takip çerezi kullanmaz. Tarayıcınızda neyin kaldığını, sunucumuza neyin ulaştığını ve nasıl silineceğini öğrenin.' },
  },
  terms: {
    az: { t: 'İstifadə şərtləri — Pulsuz İslami platformanın qaydaları',
          d: 'Muslims.cc istifadə şərtləri: xidmət pulsuzdur və "olduğu kimi" verilir, AI cavabı fətva deyil, namaz vaxtı hesablamadır, Quran tərcüməsi məna tərcüməsidir.' },
    en: { t: 'Terms of Use — Rules of a Free Islamic Platform',
          d: 'Muslims.cc terms of use: a free service provided as is. AI answers are not fatwas, prayer times are calculations and Quran translations convey the meaning.' },
    ru: { t: 'Условия использования — правила бесплатной платформы',
          d: 'Условия использования Muslims.cc: бесплатный сервис «как есть»; ответ ИИ — не фетва, время намаза — расчёт, а переводы Корана — это переводы смыслов.' },
    ar: { t: 'شروط الاستخدام — قواعد منصة إسلامية مجانية',
          d: 'شروط استخدام Muslims.cc: خدمة مجانية تُقدَّم كما هي؛ إجابات المساعد الذكي ليست فتوى، ومواقيت الصلاة حساب فلكي، وترجمات القرآن ترجمات لمعانيه.' },
    tr: { t: 'Kullanım Şartları — Ücretsiz İslami Platformun Kuralları',
          d: 'Muslims.cc kullanım şartları: hizmet ücretsizdir ve “olduğu gibi” sunulur; yapay zekâ cevabı fetva değildir, namaz vakti hesaplamadır, meal anlam tercümesidir.' },
  },
  licenses: {
    az: { t: 'Mənbələr və lisenziyalar — Quran mətni, tərcümələr, xəritə',
          d: 'Muslims.cc-nin mənbələri: Tanzil Quran mətni, tərcümələr, qiraət səsləri, AlAdhan namaz vaxtları, OpenStreetMap, şriftlər və açıq mənbə kitabxanaları.' },
    en: { t: 'Sources & Licenses — Quran Text, Translations, Maps',
          d: 'Sources used on Muslims.cc: the Tanzil Quran text, translations, recitations, AlAdhan prayer times, OpenStreetMap data, fonts and open-source libraries.' },
    ru: { t: 'Источники и лицензии — текст Корана, переводы, карты',
          d: 'Источники Muslims.cc: текст Корана проекта Танзиль, переводы смыслов, аудио чтецов, время намаза, данные OpenStreetMap, шрифты и открытые библиотеки.' },
    ar: { t: 'المصادر والتراخيص — نص القرآن والترجمات والخرائط',
          d: 'مصادر Muslims.cc: نص القرآن من مشروع تنزيل، والترجمات، وتسجيلات التلاوة، ومواقيت الصلاة، وبيانات OpenStreetMap، والخطوط والمكتبات مفتوحة المصدر.' },
    tr: { t: 'Kaynaklar ve Lisanslar — Kur’an Metni, Mealler, Harita',
          d: 'Muslims.cc’nin kaynakları: Tanzil Kur’an metni, mealler, kıraat kayıtları, AlAdhan namaz vakitleri, OpenStreetMap verileri, yazı tipleri ve açık kaynak kütüphaneler.' },
  },

  about: {
    az: { t: 'Haqqımızda — Muslims.cc Layihəsi',
          d: 'Muslims.cc — pulsuz, reklamsız və açıq İslami rəqəmsal platforma. Missiyamız, dəyərlərimiz, saytdakı bölmələr və bizimlə əlaqə haqqında.' },
    en: { t: 'About — The Muslims.cc Project',
          d: 'Muslims.cc is a free, ad-free and open Islamic digital platform. Learn about our mission and values, the sections we offer and how to get in touch.' },
    ru: { t: 'О нас — проект Muslims.cc',
          d: 'Muslims.cc — бесплатная, открытая исламская цифровая платформа без рекламы. О нашей миссии и ценностях, разделах сайта и о том, как с нами связаться.' },
    tr: { t: 'Hakkımızda — Muslims.cc Projesi',
          d: 'Muslims.cc ücretsiz, reklamsız ve açık bir İslami dijital platformdur. Misyonumuz, değerlerimiz, sitedeki bölümler ve bize nasıl ulaşacağınız hakkında.' },
    ar: { t: 'من نحن — مشروع Muslims.cc',
          d: 'Muslims.cc منصة إسلامية رقمية مجانية ومفتوحة وبلا إعلانات. تعرّف على رسالتنا وقيمنا وأقسام الموقع وكيفية التواصل معنا.' },
  },

  // ── İdarəetmə (noindex) ──
  // Axtarışa düşmür (routes.js → noindex; panel /account/panel-dədir), amma
  // brauzer tabında və prerender edilmiş HTML-də ana səhifənin başlığı
  // görünməsin deyə öz adları var.
  admin: {
    az: { t: 'Admin paneli',
          d: 'Saytın idarəetmə paneli — yalnız səlahiyyətli istifadəçilər üçün.' },
    en: { t: 'Admin panel',
          d: 'The site administration panel — for authorised users only.' },
    ru: { t: 'Панель администратора',
          d: 'Панель управления сайтом — только для уполномоченных пользователей.' },
    tr: { t: 'Yönetim paneli',
          d: 'Site yönetim paneli — yalnızca yetkili kullanıcılar için.' },
    ar: { t: 'لوحة الإدارة',
          d: 'لوحة إدارة الموقع — للمستخدمين المخوّلين فقط.' },
  },

  // ── İstifadəçi hesabı (noindex) — server/users.js, docs/USER-ACCOUNTS.md ──
  login: {
    az: { t: 'Hesaba daxil olun',
          d: 'Muslims.cc hesabınıza e-poçt və şifrə, passkey və ya Google ilə daxil olun.' },
    en: { t: 'Sign in',
          d: 'Sign in to your Muslims.cc account with email and password, a passkey or Google.' },
    ru: { t: 'Вход в аккаунт',
          d: 'Войдите в аккаунт Muslims.cc по почте и паролю, с ключом доступа или через Google.' },
    tr: { t: 'Hesabınıza giriş yapın',
          d: 'Muslims.cc hesabınıza e-posta ve şifreyle, geçiş anahtarıyla veya Google ile giriş yapın.' },
    ar: { t: 'تسجيل الدخول',
          d: 'سجّل الدخول إلى حسابك في Muslims.cc بالبريد الإلكتروني وكلمة المرور أو بمفتاح المرور أو عبر Google.' },
  },
  signup: {
    az: { t: 'Hesab yaradın',
          d: 'Pulsuz Muslims.cc hesabı yaradın: e-poçt və şifrə və ya Google ilə.' },
    en: { t: 'Create an account',
          d: 'Create a free Muslims.cc account with your email and a password, or with Google.' },
    ru: { t: 'Создать аккаунт',
          d: 'Создайте бесплатный аккаунт Muslims.cc по почте и паролю или через Google.' },
    tr: { t: 'Hesap oluşturun',
          d: 'E-posta ve şifreyle veya Google ile ücretsiz bir Muslims.cc hesabı oluşturun.' },
    ar: { t: 'إنشاء حساب',
          d: 'أنشئ حسابًا مجانيًا في Muslims.cc بالبريد الإلكتروني وكلمة المرور أو عبر Google.' },
  },
  account: {
    az: { t: 'Hesabım',
          d: 'Muslims.cc hesabınızın ayarları: profil, şifrə, passkey-lər və aktiv sessiyalar.' },
    en: { t: 'My account',
          d: 'Your Muslims.cc account settings: profile, password, passkeys and active sessions.' },
    ru: { t: 'Мой аккаунт',
          d: 'Настройки аккаунта Muslims.cc: профиль, пароль, ключи доступа и активные сеансы.' },
    tr: { t: 'Hesap ayarları',
          d: 'Muslims.cc hesap ayarlarınız: profil, şifre, geçiş anahtarları ve etkin oturumlar.' },
    ar: { t: 'حسابي',
          d: 'إعدادات حسابك في Muslims.cc: الملف الشخصي وكلمة المرور ومفاتيح المرور والجلسات النشطة.' },
  },
  accountverify: {
    az: { t: 'E-poçtun təsdiqi',
          d: 'Muslims.cc hesabınızın e-poçt ünvanını təsdiqləyin.' },
    en: { t: 'Email confirmation',
          d: 'Confirm the email address of your Muslims.cc account.' },
    ru: { t: 'Подтверждение почты',
          d: 'Подтвердите адрес электронной почты вашего аккаунта Muslims.cc.' },
    tr: { t: 'E-posta onayı',
          d: 'Muslims.cc hesabınızın e-posta adresini onaylayın.' },
    ar: { t: 'تأكيد البريد الإلكتروني',
          d: 'أكّد عنوان البريد الإلكتروني لحسابك في Muslims.cc.' },
  },
  khatm: {
    az: { t: 'Ümmətin Canlı Xətmi — dünya ilə birlikdə Quran oxu',
          d: 'Bütün dünyadan müsəlmanlarla bir Mushafı birlikdə xətm edin: bir səhifə götürün, oxuyun və 604 səhifənin canlı halqada parladığını izləyin.' },
    en: { t: 'The Ummah’s Live Khatm — Read the Quran with the World',
          d: 'Complete the Quran together with Muslims worldwide: take one page of the mushaf, read it, and watch all 604 pages light up on a live golden ring.' },
    ru: { t: 'Живой хатм уммы — читаем Коран всем миром',
          d: 'Завершите Коран вместе с мусульманами всего мира: возьмите страницу мусхафа, прочитайте её и смотрите, как 604 страницы загораются на живом кольце.' },
    tr: { t: 'Ümmetin Canlı Hatmi — Dünyayla Birlikte Kur’an Oku',
          d: 'Dünyanın dört bir yanındaki Müslümanlarla Kur’an’ı birlikte hatmedin: bir sayfa alın, okuyun ve 604 sayfanın canlı halkada parlamasını izleyin.' },
    ar: { t: 'ختمة الأمة الحيّة — اقرأ القرآن مع العالم',
          d: 'اختم القرآن مع المسلمين في أنحاء العالم: خذ صفحة من المصحف واقرأها، وشاهد صفحاته الـ604 تضيء على حلقة ذهبية حيّة.' },
  },
  readtogether: {
    az: { t: 'Birlikdə Quran oxu',
          d: 'Ailə və dostlarla eyni Mushaf səhifəsini birlikdə oxuyun: aparıcı vərəqi çevirir, oxunan ayə hamıda parlayır.' },
    en: { t: 'Read the Quran together',
          d: 'Read the same Mushaf page with family and friends: the host turns the page and the ayah being recited glows for everyone.' },
    ru: { t: 'Читаем Коран вместе',
          d: 'Читайте одну и ту же страницу мусхафа с семьёй и друзьями: ведущий листает, а читаемый аят подсвечивается у всех.' },
    tr: { t: 'Birlikte Kur’an oku',
          d: 'Aile ve arkadaşlarla aynı Mushaf sayfasını birlikte okuyun: sayfayı yöneten çevirir, okunan ayet herkeste parlar.' },
    ar: { t: 'لنقرأ القرآن معًا',
          d: 'اقرؤوا الصفحة نفسها من المصحف مع الأهل والأصدقاء: يقلّب المضيف الصفحة وتضيء الآية المتلوّة عند الجميع.' },
  },
  hifztest: {
    az: { t: 'Hifzi yoxla',
          d: 'Əzbərləyən şəxs oxuyur, siz ayələri izləyib səhv və tərəddüdləri işarələyirsiniz. Nəticə ona təkrar planı üçün göndərilir.' },
    en: { t: 'Check a memoriser',
          d: 'The memoriser recites while you follow the ayahs and mark mistakes and hesitations. The result goes back to them for their review plan.' },
    ru: { t: 'Проверка хифза',
          d: 'Заучивающий читает, а вы следите за аятами и отмечаете ошибки и заминки. Результат отправляется ему для плана повторения.' },
    tr: { t: 'Hafızlık kontrolü',
          d: 'Ezberleyen kişi okur, siz ayetleri takip edip hataları ve duraksamaları işaretlersiniz. Sonuç tekrar planı için ona gönderilir.' },
    ar: { t: 'اختبار الحفظ',
          d: 'يتلو الحافظ وأنت تتابع الآيات وتعلّم على الأخطاء والتردّد، ثم تُرسل النتيجة إليه لخطة مراجعته.' },
  },
  together: {
    az: { t: 'Birlikdə — qrup çağırışları və müəllim sinfi',
          d: 'Yaxşı əməli birlikdə 7, 30 və ya 40 gün edin; Quran müəllimi şablon tapşırıqlar verir, şagirdlər özləri işarələyir.' },
    en: { t: 'Together — group challenges and teacher classes',
          d: 'Do a good deed together for 7, 30 or 40 days; a Quran teacher gives template assignments and students mark them themselves.' },
    ru: { t: 'Вместе — групповые челленджи и классы учителей',
          d: 'Делайте доброе дело вместе 7, 30 или 40 дней; учитель Корана даёт задания по шаблонам, а ученики сами отмечают выполнение.' },
    tr: { t: 'Birlikte — grup meydan okumaları ve öğretmen sınıfları',
          d: 'Güzel bir ameli 7, 30 veya 40 gün birlikte yapın; Kur’an öğretmeni şablondan ödev verir, öğrenciler kendileri işaretler.' },
    ar: { t: 'معًا — تحديات جماعية وفصول المعلّمين',
          d: 'اعملوا عملًا صالحًا معًا 7 أو 30 أو 40 يومًا؛ يعطي معلّم القرآن واجبات من قوالب ويعلّمها الطلاب بأنفسهم.' },
  },
  // Saytın ictimai vəziyyəti (noindex)
  status: {
    az: { t: 'Saytın vəziyyəti',
          d: 'Muslims.cc saytı, serveri və verilənlər bazası hazırda işləyirmi; son 30 gündəki fasilələr və təxmini işləmə vaxtı.' },
    en: { t: 'Site status',
          d: 'Whether the Muslims.cc website, server and database are working right now; outages in the last 30 days and approximate uptime.' },
    ru: { t: 'Состояние сайта',
          d: 'Работают ли сейчас сайт, сервер и база данных Muslims.cc; перерывы за последние 30 дней и примерное время работы.' },
    tr: { t: 'Site durumu',
          d: 'Muslims.cc sitesi, sunucusu ve veritabanı şu anda çalışıyor mu; son 30 gündeki kesintiler ve yaklaşık çalışma süresi.' },
    ar: { t: 'حالة الموقع',
          d: 'هل يعمل موقع Muslims.cc وخادمه وقاعدة بياناته الآن؛ الانقطاعات في آخر 30 يومًا ومدة التشغيل التقريبية.' },
  },
  // K mərhələsi — istifadəçi məzmunu (noindex)
  duawall: {
    az: { t: 'Dua divarı',
          d: 'Dua istəyinizi yazın: nəzarətçi baxandan sonra divarda görünür və müsəlmanlar sizin üçün dua edir. Ad yalnız özünüz yazsanız görünür.' },
    en: { t: 'Dua wall',
          d: 'Write your dua request: after a moderator reviews it, it appears on the wall and Muslims pray for you. Your name only shows if you write it.' },
    ru: { t: 'Стена дуа',
          d: 'Напишите просьбу о дуа: после проверки модератором она появится на стене, и мусульмане сделают за вас дуа. Имя видно, только если вы его укажете.' },
    tr: { t: 'Dua duvarı',
          d: 'Dua isteğinizi yazın: moderatör inceledikten sonra duvarda görünür ve Müslümanlar sizin için dua eder. Adınız yalnızca yazarsanız görünür.' },
    ar: { t: 'جدار الدعاء',
          d: 'اكتب طلب دعائك: يظهر على الجدار بعد مراجعة المشرف، ويدعو لك المسلمون. لا يظهر اسمك إلا إن كتبته.' },
  },
  // C dəstəsi
  quranmeaning: {
    az: { t: 'Quranda məna ilə axtar — öz sözlərinlə ayə tap',
          d: 'Öz sözlərinizlə yazın — "səbr haqqında", "valideynə hörmət". Süni intellekt yalnız ayələri seçir; ərəbcə mətn və tərcümə saytın Quran mənbəyindən göstərilir.' },
    en: { t: 'Search the Quran by Meaning — Find Ayahs in Your Own Words',
          d: 'Type in your own words — “about patience”, “respect for parents”. AI only picks the ayahs; the Arabic text and translation come from the site’s own Quran source.' },
    ru: { t: 'Поиск по смыслу в Коране — найдите аяты своими словами',
          d: 'Напишите своими словами — «о терпении», «уважение к родителям». ИИ только выбирает аяты; арабский текст и перевод берутся из источника Корана на сайте.' },
    tr: { t: 'Kur’an’da Anlamla Ara — Kendi Sözlerinle Ayet Bul',
          d: 'Kendi sözlerinizle yazın — “sabır hakkında”, “anne babaya saygı”. Yapay zekâ yalnızca ayetleri seçer; Arapça metin ve meal sitenin Kur’an kaynağından gösterilir.' },
    ar: { t: 'البحث في القرآن بالمعنى — اعثر على الآيات بكلماتك',
          d: 'اكتب بكلماتك — «عن الصبر»، «برّ الوالدين». الذكاء الاصطناعي يختار الآيات فقط، والنص العربي والترجمة من مصدر القرآن في الموقع.' },
  },
  onroad: {
    az: { t: 'Yolda rejimi — maşın üçün Quran, zikr və namaz vaxtı',
          d: 'Maşın və səfər üçün iri düyməli ekran: Quran qiraəti, zikr sayğacı, növbəti namaza geri sayım və qiblə. Yola çıxmazdan əvvəl qurun.' },
    en: { t: 'On the Road Mode — Quran, Dhikr and Prayer Times for the Car',
          d: 'A large-button screen for the car and travel: Quran recitation, a dhikr counter, a countdown to the next prayer and the qibla. Set it up before you drive.' },
    ru: { t: 'Режим «В дороге» — Коран, зикр и время намаза в машине',
          d: 'Экран с крупными кнопками для машины и поездок: чтение Корана, счётчик зикра, отсчёт до следующего намаза и кибла. Настройте до поездки.' },
    tr: { t: 'Yolda Modu — Araç İçin Kur’an, Zikir ve Namaz Vakti',
          d: 'Araba ve yolculuk için büyük düğmeli ekran: Kur’an tilaveti, zikir sayacı, sonraki namaza geri sayım ve kıble. Yola çıkmadan önce ayarlayın.' },
    ar: { t: 'وضع الطريق — القرآن والذكر ومواقيت الصلاة في السيارة',
          d: 'شاشة بأزرار كبيرة للسيارة والسفر: تلاوة القرآن، وعدّاد الذكر، وعدّ تنازلي للصلاة التالية، والقبلة. اضبطها قبل القيادة.' },
  },
  bedtime: {
    az: { t: 'Yatmazdan əvvəl sünnə — addım-addım yatma zikrləri',
          d: 'Sakit, addım-addım: dəstəmaz, yatağı silkələmək, sağ tərəfə uzanmaq, üç Qul surəsi, Ayətül-Kürsi, 33·33·34 təsbih, yatma duaları və Mülk surəsi. Mətnlər Hisnul-Müslimdən, mənbələri ilə.' },
    en: { t: 'Bedtime Sunnah Routine — Step-by-Step Sleeping Adhkar',
          d: 'A calm, step-by-step routine: wudu, dusting the bed, lying on the right side, the three Quls, Ayat al-Kursi, 33·33·34 tasbih, the sleeping duas and Surat al-Mulk. Texts from Hisn al-Muslim, with sources.' },
    ru: { t: 'Сунна перед сном — азкары перед сном шаг за шагом',
          d: 'Спокойно, шаг за шагом: омовение, отряхнуть постель, лечь на правый бок, три суры «Куль», аят аль-Курси, тасбих 33·33·34, мольбы перед сном и сура аль-Мульк. Тексты из «Крепости мусульманина» с источниками.' },
    tr: { t: 'Yatmadan Önce Sünnet — Adım Adım Uyku Zikirleri',
          d: 'Sakin, adım adım: abdest, yatağı silkelemek, sağ tarafa uzanmak, üç Kul suresi, Âyetü’l-Kürsî, 33·33·34 tesbih, uyku duaları ve Mülk suresi. Metinler Hısnu’l-Müslim’den, kaynaklarıyla.' },
    ar: { t: 'سنن النوم — أذكار النوم خطوة بخطوة',
          d: 'خطوة بعد خطوة بهدوء: الوضوء، ونفض الفراش، والاضطجاع على الشق الأيمن، والمعوذات، وآية الكرسي، والتسبيح ٣٣·٣٣·٣٤، وأدعية النوم، وسورة الملك. النصوص من حصن المسلم مع مصادرها.' },
  },
  waking: {
    az: { t: 'Səhər oyanışı — oyanış zikrləri və səhər azkarı',
          d: 'Oyananda sakit başlanğıc: Hisnul-Müslimdən oyanış zikrləri, sayğaclı səhər azkarı, günün sünnəsi və bu günün namaz vaxtları. İrəliləyiş yalnız sizdə saxlanılır.' },
    en: { t: 'Morning Waking Routine — Adhkar upon Waking and Morning Adhkar',
          d: 'A calm start when you wake up: the remembrance upon waking from Hisn al-Muslim, the morning adhkar with a counter, the Sunnah of the day and today’s prayer times. Progress stays with you.' },
    ru: { t: 'Утреннее пробуждение — азкары при пробуждении и утренние азкары',
          d: 'Спокойное начало дня: поминание при пробуждении из «Крепости мусульманина», утренние азкары со счётчиком, сунна дня и время намазов на сегодня. Прогресс хранится только у вас.' },
    tr: { t: 'Sabah Uyanışı — Uyanma Zikirleri ve Sabah Zikirleri',
          d: 'Uyanınca sakin bir başlangıç: Hısnu’l-Müslim’den uyanma zikirleri, sayaçlı sabah zikirleri, günün sünneti ve bugünün namaz vakitleri. İlerleme yalnızca sizde saklanır.' },
    ar: { t: 'الاستيقاظ صباحًا — أذكار الاستيقاظ وأذكار الصباح',
          d: 'بداية هادئة عند الاستيقاظ: أذكار الاستيقاظ من حصن المسلم، وأذكار الصباح مع العدّاد، وسنة اليوم، ومواقيت صلاة اليوم. يبقى التقدّم عندك فقط.' },
  },
  focus: {
    az: { t: 'Quranla diqqət seansı — Pomodoro saatı və ayə fasiləsi',
          d: 'Sakit diqqət saatı: 25 dəqiqə iş, 5 dəqiqə ayə fasiləsi. Fasilədə Qurandan bir ayə — ərəbcə, tərcümə və qiraət səsi ilə. Hər şey cihazınızda qalır.' },
    en: { t: 'Focus Session with the Quran — Pomodoro Timer and Ayah Break',
          d: 'A calm focus timer: 25 minutes of work, a 5-minute ayah break. Each break shows one Quran ayah with Arabic, translation and recitation. Stays on your device.' },
    ru: { t: 'Сосредоточение с Кораном — таймер Помодоро и перерыв с аятом',
          d: 'Спокойный таймер: 25 минут работы, 5 минут перерыва с аятом. В перерыве — один аят Корана на арабском, с переводом и чтением. Всё хранится на устройстве.' },
    tr: { t: 'Kur’an ile Odak Oturumu — Pomodoro Zamanlayıcı ve Ayet Molası',
          d: 'Sakin bir odak zamanlayıcısı: 25 dakika çalışma, 5 dakika ayet molası. Molada Kur’an’dan bir ayet — Arapça, meal ve tilavetle. Her şey cihazınızda kalır.' },
    ar: { t: 'جلسة تركيز مع القرآن — مؤقّت بومودورو واستراحة الآية',
          d: 'مؤقّت تركيز هادئ: ٢٥ دقيقة عمل و٥ دقائق استراحة مع آية. في كل استراحة آية من القرآن بالعربية مع الترجمة والتلاوة. كل شيء يبقى على جهازك.' },
  },
  ramadanprep: {
    az: { t: 'Ramazana hazırlıq yolu — hər gün bir addım',
          d: 'Ramazana qədər geri sayım və hər gün bir kiçik addım: qəza orucları, Quran planı, sədəqə, yuxu rejimi, iftar duası. İrəliləyiş yalnız cihazınızda.' },
    en: { t: 'Road to Ramadan — One Small Step Each Day',
          d: 'A countdown to Ramadan with one small step a day: making up missed fasts, a Quran plan, sadaqah, sleep and the iftar dua. Progress stays on your device.' },
    ru: { t: 'Путь к Рамадану — по одному шагу каждый день',
          d: 'Обратный отсчёт до Рамадана и по шагу в день: возмещение постов, план Корана, садака, режим сна и дуа ифтара. Прогресс хранится только на устройстве.' },
    tr: { t: 'Ramazan’a Hazırlık Yolu — Her Gün Bir Adım',
          d: 'Ramazan’a geri sayım ve her gün küçük bir adım: kaza oruçları, Kur’an planı, sadaka, uyku düzeni ve iftar duası. İlerleme yalnızca cihazınızda kalır.' },
    ar: { t: 'الطريق إلى رمضان — خطوة صغيرة كل يوم',
          d: 'عدّ تنازلي إلى رمضان وخطوة صغيرة كل يوم: قضاء الصيام، وخطة القرآن، والصدقة، وتنظيم النوم، ودعاء الإفطار. ويبقى تقدّمك على جهازك فقط.' },
  },
  lastten: {
    az: { t: 'Son 10 gecə — Qədr gecəsi planı və etikaf rejimi',
          d: 'Ramazanın son on gecəsi üçün gecə-gecə siyahı: qiyam, Quran, dua, sədəqə, istiğfar. Tək gecələr vurğulanır; Qədr gecəsinin duası mənbəsi ilə.' },
    en: { t: 'Last Ten Nights of Ramadan — Laylat al-Qadr Planner',
          d: 'A night-by-night checklist for the last ten nights: qiyam, Quran, dua, sadaqah, istighfar. Odd nights highlighted, i’tikaf mode and the Laylat al-Qadr dua.' },
    ru: { t: 'Последние десять ночей Рамадана — план и итикаф',
          d: 'Список на каждую из последних десяти ночей: кыям, Коран, дуа, садака, истигфар. Нечётные ночи выделены; дуа Ночи предопределения с источником.' },
    tr: { t: 'Ramazan’ın Son On Gecesi — Kadir Gecesi Planı',
          d: 'Son on gece için gece gece liste: kıyam, Kur’an, dua, sadaka, istiğfar. Tek geceler vurgulanır; itikâf modu ve kaynağıyla Kadir gecesi duası.' },
    ar: { t: 'العشر الأواخر من رمضان — خطة ليلة القدر',
          d: 'قائمة لكل ليلة من العشر الأواخر: القيام، والقرآن، والدعاء، والصدقة، والاستغفار. مع تمييز الليالي الوترية ووضع الاعتكاف ودعاء ليلة القدر بمصدره.' },
  },
  newmuslim: {
    az: { t: 'Yeni müsəlmanın yolu — ilk 40 gün addım-addım',
          d: 'Yeni müsəlmanlar və namaza başlayanlar üçün sakit yol: şəhadətin mənası, dəstəmaz, ilk namaz, Fatihəni öyrənmək, ilk Ramazan — saytın bələdçilərinə ardıcıl keçidlər.' },
    en: { t: 'New Muslim Path — The First 40 Days, Step by Step',
          d: 'A calm path for new Muslims and anyone starting to pray: the meaning of the shahada, wudu, your first prayer, learning Al-Fatiha, your first Ramadan — the site’s guides in order.' },
    ru: { t: 'Путь нового мусульманина — первые 40 дней шаг за шагом',
          d: 'Спокойный путь для новых мусульман и тех, кто начинает молиться: смысл шахады, омовение, первый намаз, изучение аль-Фатихи, первый Рамадан — руководства сайта по порядку.' },
    tr: { t: 'Yeni Müslüman Yolu — İlk 40 Gün Adım Adım',
          d: 'Yeni Müslümanlar ve namaza başlayanlar için sakin bir yol: şehadetin anlamı, abdest, ilk namaz, Fâtiha’yı öğrenmek, ilk Ramazan — sitenin rehberleri sırayla.' },
    ar: { t: 'طريق المسلم الجديد — الأيام الأربعون الأولى خطوة بخطوة',
          d: 'طريق هادئ للمسلم الجديد ولمن يبدأ الصلاة: معنى الشهادتين، والوضوء، وأول صلاة، وتعلّم الفاتحة، وأول رمضان — أدلة الموقع بالترتيب.' },
  },
  // P2: həyat bələdçiləri
  newborn: {
    az: { t: 'Yeni doğulan körpə: Sünnə planı — əqiqə və yeddinci gün',
          d: 'Doğum gününü yazın: təhnik, ad seçmək, yeddinci gün əqiqə, saçın qırxılması və gümüş sədəqəsi — miladi və hicri tarixlə, "Əqiqə" dərsindən mənbələri ilə.' },
    en: { t: 'Newborn Sunnah Plan — Aqiqah and the Seventh Day',
          d: 'Enter the date of birth: tahnik, choosing a name, the seventh-day aqiqah, shaving the hair and the silver charity — Gregorian and Hijri dates, sourced from the lesson.' },
    ru: { t: 'Сунна для новорождённого — акыка и седьмой день',
          d: 'Укажите дату рождения: тахник, выбор имени, акыка на седьмой день, бритьё волос и садака серебром — с датами по григорианскому и хиджре, по уроку с источниками.' },
    tr: { t: 'Yeni Doğan Bebek: Sünnet Planı — Akika ve Yedinci Gün',
          d: 'Doğum tarihini yazın: tahnik, isim seçmek, yedinci gün akika, saçın tıraşı ve gümüş sadakası — miladi ve hicri tarihle, “Akika” dersinden kaynaklarıyla.' },
    ar: { t: 'سنن المولود — العقيقة واليوم السابع خطوة بخطوة',
          d: 'أدخل تاريخ الولادة: التحنيك واختيار الاسم والعقيقة في اليوم السابع وحلق الشعر والتصدق بوزنه فضة — بالتاريخين الميلادي والهجري ومن درس العقيقة بمصادره.' },
  },
  bereavement: {
    az: { t: 'Yaxınınız vəfat edəndə — ailə üçün addım-addım bələdçi',
          d: 'İlk saat, ilk gün, ilk həftə: dualar, qüsl, kəfən, cənazə namazı, dəfn, təziyə, borclar, vəsiyyət və miras, yas müddəti — saytın dərslərindən, mənbələri ilə.' },
    en: { t: 'When a Loved One Passes Away — A Family Guide',
          d: 'The first hour, day and week: duas, washing, the shroud, the funeral prayer, burial, condolence, debts, the will and inheritance, mourning — from the site’s lessons.' },
    ru: { t: 'Когда уходит близкий — пошаговое руководство для семьи',
          d: 'Первый час, день и неделя: дуа, омовение, саван, погребальная молитва, похороны, соболезнование, долги, завещание и наследство, траур — из уроков сайта.' },
    tr: { t: 'Bir Yakınınız Vefat Ettiğinde — Aile İçin Rehber',
          d: 'İlk saat, ilk gün, ilk hafta: dualar, yıkama, kefen, cenaze namazı, defin, taziye, borçlar, vasiyet ve miras, yas süresi — sitenin derslerinden, kaynaklarıyla.' },
    ar: { t: 'عند وفاة عزيز — دليل الأسرة خطوة بخطوة',
          d: 'الساعة الأولى واليوم الأول والأسبوع الأول: الأدعية والتغسيل والكفن وصلاة الجنازة والدفن والتعزية والديون والوصية والميراث والإحداد — من دروس الموقع بمصادرها.' },
  },
  nikahprep: {
    az: { t: 'Nikaha hazırlıq — mehr, vəli, şahidlər və vəlimə',
          d: 'Nikahdan əvvəl yoxlama siyahısı: mehr, şərtlər, vəli və iki şahid, danışılacaq suallar, hacət xütbəsi, vəlimə planı — "Nikah" dərsindən, qeydlər yalnız sizdə.' },
    en: { t: 'Preparing for Nikah — Mahr, Wali, Witnesses, Walimah',
          d: 'A checklist before marriage: the mahr, conditions, the wali and two witnesses, questions to discuss, the sermon of need, a walimah plan — from the nikah lesson.' },
    ru: { t: 'Подготовка к никяху — махр, опекун, свидетели, валима',
          d: 'Чек-лист перед браком: махр, условия, опекун и два свидетеля, вопросы для обсуждения, проповедь нужды, план валимы — по уроку «Никях», заметки только у вас.' },
    tr: { t: 'Nikâha Hazırlık — Mehir, Velî, Şahitler ve Velime',
          d: 'Evlilik öncesi kontrol listesi: mehir, şartlar, velî ve iki şahit, konuşulacak sorular, hâcet hutbesi, velime planı — “Nikâh” dersinden, notlar yalnızca sizde.' },
    ar: { t: 'الاستعداد للنكاح — المهر والولي والشاهدان والوليمة',
          d: 'قائمة ما قبل الزواج: المهر والشروط والولي والشاهدان وأسئلة للنقاش وخطبة الحاجة وخطة الوليمة — من درس النكاح، وملاحظاتك تبقى عندك وحدك.' },
  },
  // D dəstəsi: yeniliklər (src/data/whatsNew.js)
  whatsnew: {
    az: { t: 'Yeniliklər — saytda son əlavə olunan alət və bölmələr',
          d: 'Tarix sırası ilə yeni bölmələr və funksiyalar: yatmazdan əvvəl sünnə, səyyahın dəsti, borc dəftəri, məna ilə Quran axtarışı və daha çoxu — hər birinə keçid.' },
    en: { t: 'What’s New — Recently Added Tools and Sections',
          d: 'New sections and features in date order: the bedtime Sunnah routine, the traveller kit, a debt ledger, Quran search by meaning and more — each with a link.' },
    ru: { t: 'Что нового — недавно добавленные разделы и инструменты',
          d: 'Новые разделы и функции по датам: сунна перед сном, набор путешественника, книга долгов, поиск в Коране по смыслу и многое другое — со ссылками.' },
    tr: { t: 'Yenilikler — Sitede Son Eklenen Araçlar ve Bölümler',
          d: 'Tarih sırasıyla yeni bölümler ve özellikler: yatmadan önce sünnet, yolcu çantası, borç defteri, anlamla Kur’an araması ve dahası — her birine bağlantı.' },
    ar: { t: 'ما الجديد — الأدوات والأقسام المضافة حديثًا',
          d: 'الأقسام والميزات الجديدة مرتبة بالتاريخ: سنن النوم، وحقيبة المسافر، وسجل الديون، والبحث في القرآن بالمعنى، وغير ذلك — مع رابط لكل منها.' },
  },
  jariyah: {
    az: { t: 'Davamlı sədəqə gündəliyi',
          d: 'Davamlı sədəqələrinizin şəxsi qeydi — bağışlanan Mushaf, əkilən ağac, öyrədilən elm, su. Yalnız sizdə saxlanılır.' },
    en: { t: 'Sadaqah jariyah journal',
          d: 'A private log of your ongoing charity — a Quran donated, a tree planted, something taught, water. Stored only with you.' },
    ru: { t: 'Дневник садака джария',
          d: 'Личный дневник непрерывной милостыни — подаренный мусхаф, посаженное дерево, преподанное знание, вода. Хранится только у вас.' },
    tr: { t: 'Sadaka-i câriye günlüğü',
          d: 'Sürekli sadakalarınızın kişisel kaydı — bağışlanan Mushaf, dikilen ağaç, öğretilen ilim, su. Yalnızca sizde saklanır.' },
    ar: { t: 'سجل الصدقة الجارية',
          d: 'سجل خاص لصدقاتك الجارية — مصحف موهوب، شجرة مغروسة، علم معلَّم، ماء. يُحفظ عندك فقط.' },
  },
  // P1: borc dəftəri, şəxsi (heyz/nifas) təqvim — noindex; başlıq neytraldır (brauzer tarixçəsində)
  debts: {
    az: { t: 'Borc dəftəri',
          d: 'Borclarınızın şəxsi qeydi — kimə borclusunuz, kim sizə borcludur: məbləğ, tarix, şahidlər, qismən qaytarmalar. Yalnız sizdə saxlanılır.' },
    en: { t: 'Debt ledger',
          d: 'A private record of your debts — what you owe and what is owed to you: amount, dates, witnesses and partial repayments. Stored only with you.' },
    ru: { t: 'Книга долгов',
          d: 'Личный учёт долгов — кому вы должны и кто должен вам: сумма, даты, свидетели, частичные возвраты. Хранится только у вас.' },
    tr: { t: 'Borç defteri',
          d: 'Borçlarınızın kişisel kaydı — kime borçlusunuz, kim size borçlu: tutar, tarihler, şahitler, kısmi ödemeler. Yalnızca sizde saklanır.' },
    ar: { t: 'سجل الديون',
          d: 'سجل خاص لديونك — ما عليك وما لك: المبلغ والتواريخ والشهود والسداد الجزئي. يُحفظ عندك فقط.' },
  },
  haid: {
    az: { t: 'Şəxsi təqvim',
          d: 'Yalnız sizə görünən şəxsi təqvim. Qeydlər bu cihazda və hesabın şifrəli sinxronizasiyasında saxlanılır.' },
    en: { t: 'Private calendar',
          d: 'A private calendar only you can see. Entries are kept on this device and in your account’s encrypted sync.' },
    ru: { t: 'Личный календарь',
          d: 'Личный календарь, который видите только вы. Записи хранятся на этом устройстве и в зашифрованной синхронизации аккаунта.' },
    tr: { t: 'Özel takvim',
          d: 'Yalnızca sizin görebildiğiniz özel bir takvim. Kayıtlar bu cihazda ve hesabınızın şifreli eşitlemesinde saklanır.' },
    ar: { t: 'تقويم خاص',
          d: 'تقويم خاص لا يراه غيرك. تُحفظ السجلات على هذا الجهاز وفي مزامنة حسابك المشفّرة.' },
  },
  // P1: sadə rejim və şəri ölçü vahidləri — alət səhifələri
  simple: {
    az: { t: 'Sadə rejim — iri düymələr: namaz vaxtı, Quran və zikr',
          d: 'Yaşlılar və az görənlər üçün çox iri yazılı, yüksək kontrastlı ekran: növbəti namaza geri sayım, sevimli qarinin Quran qiraəti və zikr sayğacı.' },
    en: { t: 'Simple Mode — Big Buttons for Prayer Time, Quran and Dhikr',
          d: 'A very large, high-contrast screen for elderly and low-vision users: countdown to the next prayer, Quran recitation by your favourite reciter and a dhikr counter.' },
    ru: { t: 'Простой режим — крупные кнопки: намаз, Коран и зикр',
          d: 'Очень крупный и контрастный экран для пожилых и слабовидящих: отсчёт до следующего намаза, чтение Корана любимым чтецом и счётчик зикра.' },
    tr: { t: 'Sade Mod — Namaz Vakti, Kur’an ve Zikir İçin Büyük Düğmeler',
          d: 'Yaşlılar ve az görenler için çok büyük, yüksek kontrastlı ekran: sonraki namaza geri sayım, sevdiğiniz kâriden Kur’an tilaveti ve zikir sayacı.' },
    ar: { t: 'الوضع البسيط — أزرار كبيرة لمواقيت الصلاة والقرآن والذكر',
          d: 'شاشة كبيرة جدًا عالية التباين لكبار السن وضعاف البصر: عدّ تنازلي للصلاة التالية، وتلاوة القرآن بصوت قارئك المفضل، وعدّاد للذكر.' },
  },
  units: {
    az: { t: 'Şəri ölçü vahidləri — sa, mudd, dirhəm, dinar metriklə',
          d: 'Sa, mudd, dinar, dirhəm, misqal, üqiyyə, qızıl və gümüş nisabı, zira, fərsəx, bərid və mil — qram, kiloqram, litr və kilometrlə, mənbələri ilə.' },
    en: { t: 'Sharia Units Converter — Sa‘, Mudd, Dirham, Dinar to Metric',
          d: 'Convert sa‘, mudd, dinar, dirham, mithqal, uqiyah, the gold and silver nisab, dhira‘, farsakh, barid and mile to grams, litres and kilometres — with sources.' },
    ru: { t: 'Шариатские меры — саа, мудд, дирхам и динар в метрах и граммах',
          d: 'Саа, мудд, динар, дирхам, мискаль, укия, нисаб золота и серебра, локоть, фарсах, барид и миля — в граммах, килограммах, литрах и километрах, с источниками.' },
    tr: { t: 'Şer’î Ölçü Birimleri — Sâ, Müd, Dirhem, Dinar Metrik Olarak',
          d: 'Sâ, müd, dinar, dirhem, miskal, ukiyye, altın ve gümüş nisabı, zira, fersah, berîd ve mil — gram, kilogram, litre ve kilometre olarak, kaynaklarıyla.' },
    ar: { t: 'المقادير الشرعية — الصاع والمد والدرهم والدينار بالمقاييس الحديثة',
          d: 'حوّل الصاع والمد والدينار والدرهم والمثقال والأوقية ونصاب الذهب والفضة والذراع والفرسخ والبريد والميل إلى الغرام واللتر والكيلومتر مع المصادر.' },
  },
  // P3 (noindex)
  duafriend: {
    az: { t: 'Gizli dua dostu',
          d: '30 günlük dövr üçün başqa bir müsəlmanla gizli cütlənin və bir-biriniz üçün dua edin — ad, mesaj və say olmadan.' },
    en: { t: 'Secret dua friend',
          d: 'Be secretly paired with another Muslim for 30 days and make dua for each other — no names, no messages, no counts.' },
    ru: { t: 'Тайный друг по дуа',
          d: 'Тайная пара с другим мусульманином на 30 дней: делайте дуа друг за друга — без имён, сообщений и подсчётов.' },
    tr: { t: 'Gizli dua arkadaşı',
          d: '30 günlüğüne başka bir Müslümanla gizlice eşleşin ve birbiriniz için dua edin — isim, mesaj ve sayı olmadan.' },
    ar: { t: 'صديق الدعاء الخفي',
          d: 'اقترن سرًّا بمسلم آخر لمدة 30 يومًا وليدعُ كلٌّ منكما للآخر — بلا أسماء ولا رسائل ولا أعداد.' },
  },
  hajjtracker: {
    az: { t: 'Həcc ailə izləyicisi',
          d: 'Zəvvar Həcc və ya Ümrə mərhələlərini qeyd edir, ailəsi cari mərhələni və onun duasını görür. Yer məlumatı paylaşılmır.' },
    en: { t: 'Hajj family tracker',
          d: 'The pilgrim marks the stages of Hajj or Umrah, and the family sees the current stage and its dua. No location is shared.' },
    ru: { t: 'Хадж: трекер для семьи',
          d: 'Паломник отмечает этапы хаджа или умры, а семья видит текущий этап и его дуа. Местоположение не передаётся.' },
    tr: { t: 'Hac aile takipçisi',
          d: 'Hacı, hac veya umre aşamalarını işaretler; ailesi şimdiki aşamayı ve duasını görür. Konum paylaşılmaz.' },
    ar: { t: 'متابعة الحج للعائلة',
          d: 'يسجّل الحاج مراحل الحج أو العمرة، وترى عائلته المرحلة الحالية ودعاءها. لا يُشارَك الموقع.' },
  },
  // R3: müsəlman səyyahın dəsti, "Mənim ilim" çap kitabı
  travelkit: {
    az: { t: 'Müsəlman səyyahın dəsti — qiblə, namaz vaxtları və saat fərqi',
          d: 'Təyinatı seçin: oradakı qiblə istiqaməti, seçdiyiniz günün namaz vaxtları, evlə saat fərqi, məscid və halal axtarışı, səfər namazı dərsi. Səfərləri cihazda saxlayın.' },
    en: { t: 'Muslim Traveller Kit — Qibla, Prayer Times and Time Difference',
          d: 'Pick a destination: the qibla direction there, prayer times for your travel date, the time difference from home, mosque and halal search, and the traveller’s prayer lesson.' },
    ru: { t: 'Набор мусульманина-путешественника — кибла, время намаза и разница во времени',
          d: 'Выберите место назначения: направление киблы, время намаза на дату поездки, разница во времени с домом, поиск мечетей и халяля, урок о намазе путника.' },
    tr: { t: 'Müslüman Yolcu Çantası — Kıble, Namaz Vakitleri ve Saat Farkı',
          d: 'Varış yerini seçin: oradaki kıble yönü, yolculuk gününün namaz vakitleri, evle saat farkı, cami ve helal arama, yolcu namazı dersi. Yolculuklarınızı cihazda saklayın.' },
    ar: { t: 'حقيبة المسافر المسلم — القبلة ومواقيت الصلاة وفرق التوقيت',
          d: 'اختر وجهتك: اتجاه القبلة هناك، ومواقيت الصلاة في يوم السفر، وفرق التوقيت عن بلدك، والبحث عن المساجد والحلال، ودرس صلاة المسافر.' },
  },
  myprogress: {
    az: { t: 'Mənim irəliləyişim — Quran, namaz, qəza, hifz bir yerdə',
          d: 'Saytdakı öz qeydləriniz bir səhifədə: Quran oxusu, namaz seriyası, qəza, xətm, hifz və zikr. Yalnız siz görürsünüz, müqayisə yoxdur.' },
    en: { t: 'My Progress — Quran, Prayer, Qada and Hifz in One Place',
          d: 'Your own records on one page: Quran reading, prayer streak, qada, khatm, hifz and dhikr. Only you can see it, with no comparisons.' },
    ru: { t: 'Мой прогресс — Коран, намаз, каза и хифз в одном месте',
          d: 'Ваши записи на одной странице: чтение Корана, серия намазов, каза, хатм, хифз и зикр. Видите только вы, без сравнений.' },
    tr: { t: 'İlerlemem — Kur’an, Namaz, Kaza ve Hıfz Tek Yerde',
          d: 'Kendi kayıtlarınız tek sayfada: Kur’an okuma, namaz serisi, kaza, hatim, hıfz ve zikir. Yalnızca siz görürsünüz, karşılaştırma yok.' },
    ar: { t: 'تقدّمي — القرآن والصلاة والقضاء والحفظ في مكان واحد',
          d: 'سجلاتك في صفحة واحدة: قراءة القرآن، وسلسلة الصلاة، والقضاء، والختمة، والحفظ، والذكر. لا يراها غيرك، ولا مقارنات.' },
  },
  yearbook: {
    az: { t: 'Mənim ilim — çap üçün şəxsi kitab',
          d: 'Hicri və ya miladi ilin öz qeydlərinizdən çap üçün kitab: Quran oxusu, əzbər surələr, qeydlər, dualar, Ramazan, sədəqə və möhürlər. Cihazınızda qalır.' },
    en: { t: 'My Year — a Printable Personal Book',
          d: 'A printable book from your own records for a Hijri or Gregorian year: Quran reading, memorised surahs, notes, duas, Ramadan, charity and stamps. It stays on your device.' },
    ru: { t: 'Мой год — личная книга для печати',
          d: 'Книга для печати из ваших записей за год по хиджре или григорианскому календарю: чтение Корана, выученные суры, заметки, дуа, Рамадан, садака. Остаётся на устройстве.' },
    tr: { t: 'Benim Yılım — Basılabilir Kişisel Kitap',
          d: 'Hicri veya miladi bir yılın kendi kayıtlarınızdan basılabilir kitap: Kur’an okuma, ezber sureler, notlar, dualar, Ramazan, sadaka ve mühürler. Cihazınızda kalır.' },
    ar: { t: 'عامي — كتاب شخصي للطباعة',
          d: 'كتاب للطباعة من سجلاتك لعام هجري أو ميلادي: قراءة القرآن، والسور المحفوظة، والملاحظات، والأدعية، ورمضان، والصدقة، والأختام. يبقى على جهازك.' },
  },
  // Əmanət qutusu (/trust-box) — noindex
  trustbox: {
    az: { t: 'Əmanət qutusu — şifrəli vəsiyyət qeydləri',
          d: 'Vəsiyyət istəkləri, borclar, sənədlərin yeri və ailəyə son sözlər — brauzerdə uçdan-uca şifrələnir, yalnız etibar etdiyiniz şəxs parolla oxuya bilər.' },
    en: { t: 'Trust Box — Encrypted Will Notes',
          d: 'Will wishes, debts, where your documents are and last words to your family — end-to-end encrypted in your browser and readable only by the person you trust, with a passphrase.' },
    ru: { t: 'Ящик доверия — зашифрованные записи о завещании',
          d: 'Пожелания по завещанию, долги, где лежат документы и последние слова семье — сквозное шифрование в браузере; прочитать может только доверенный человек с фразой.' },
    tr: { t: 'Emanet Kutusu — Şifreli Vasiyet Notları',
          d: 'Vasiyet istekleri, borçlar, belgelerin yeri ve ailenize son sözler — tarayıcıda uçtan uca şifrelenir, yalnızca güvendiğiniz kişi parolayla okuyabilir.' },
    ar: { t: 'صندوق الأمانة — ملاحظات وصية مشفّرة',
          d: 'ما توصي به، والديون، وأماكن الوثائق، وكلماتك الأخيرة لأهلك — مشفّرة من طرف إلى طرف في متصفحك، لا يقرؤها إلا من تثق به بعبارة المرور.' },
  },
  // PWA paylaşma hədəfi (/share) — noindex
  share: {
    az: { t: 'Paylaşılanı aç',
          d: 'Telefonda başqa tətbiqdən Muslims.cc-yə paylaşdığınız mətn üçün: Quranda tapın, məna ilə ayə axtarın, halal yoxlayın və ya dua gündəliyinə yazın.' },
    en: { t: 'Open what you shared',
          d: 'For text you share to Muslims.cc from another app on your phone: find it in the Quran, search verses by meaning, check halal or write it in your dua journal.' },
    ru: { t: 'Открыть отправленное',
          d: 'Для текста, которым вы поделились с Muslims.cc из другого приложения: найти в Коране, искать аяты по смыслу, проверить халяль или записать в дневник дуа.' },
    tr: { t: 'Paylaşılanı aç',
          d: 'Telefonunuzda başka bir uygulamadan Muslims.cc’ye paylaştığınız metin için: Kur’an’da bulun, anlamla ayet arayın, helal kontrolü yapın veya dua günlüğüne yazın.' },
    ar: { t: 'افتح ما شاركته',
          d: 'للنص الذي تشاركه إلى Muslims.cc من تطبيق آخر على هاتفك: ابحث عنه في القرآن، أو ابحث عن الآيات بالمعنى، أو افحص الحلال، أو اكتبه في مذكرة الدعاء.' },
  },
  gravevisit: {
    az: { t: 'Qəbir ziyarəti xəritəsi',
          d: 'Yaxınlarınızın qəbrinin yerini yalnız öz cihazınızda qeyd edin; qəbiristanlıqda qəbir ziyarətinin duası göstərilir.' },
    en: { t: 'Grave visit map',
          d: 'Pin the place of your loved ones’ graves on your own device only; at the cemetery the dua for visiting graves is shown.' },
    ru: { t: 'Карта посещения могил',
          d: 'Отмечайте места могил близких только на своём устройстве; на кладбище показывается дуа при посещении могил.' },
    tr: { t: 'Kabir ziyareti haritası',
          d: 'Yakınlarınızın kabirlerinin yerini yalnızca kendi cihazınızda işaretleyin; kabristanda kabir ziyareti duası gösterilir.' },
    ar: { t: 'خريطة زيارة القبور',
          d: 'حدّد أماكن قبور أحبائك على جهازك فقط؛ وفي المقبرة يُعرض دعاء زيارة القبور.' },
  },
  // İcma lövhələri (noindex): namaz otaqları, cənazə elanı, məscid könüllüləri
  prayerrooms: {
    az: { t: 'Namaz otaqları — hava limanı, ticarət mərkəzi, universitet',
          d: 'Məscid olmayan yerlərdə namaz otaqları: hava limanları, ticarət mərkəzləri, universitetlər, xəstəxanalar. İstifadəçilər təklif edir, nəzarətçi yoxlayır.' },
    en: { t: 'Prayer Rooms — Airports, Malls, Universities',
          d: 'Prayer rooms in places that are not mosques: airports, shopping malls, universities, hospitals. Suggested by users and checked by moderators.' },
    ru: { t: 'Комнаты для намаза — аэропорты, торговые центры, вузы',
          d: 'Комнаты для намаза там, где нет мечети: аэропорты, торговые центры, университеты, больницы. Места предлагают пользователи, проверяют модераторы.' },
    tr: { t: 'Mescit ve Namaz Odaları — Havalimanı, AVM, Üniversite',
          d: 'Cami olmayan yerlerde namaz odaları: havalimanları, alışveriş merkezleri, üniversiteler, hastaneler. Kullanıcılar önerir, moderatörler kontrol eder.' },
    ar: { t: 'المصليات — في المطارات والمراكز التجارية والجامعات',
          d: 'مصليات في أماكن ليست مساجد: المطارات والمراكز التجارية والجامعات والمستشفيات. يقترحها المستخدمون ويراجعها المشرفون.' },
  },
  janaza: {
    az: { t: 'Cənazə elanı',
          d: 'Cənazə namazının vaxtını və yerini yaxınlarınıza gizli keçidlə bildirin. Mərhum üçün dualar Hisnul-Müslimdən, mənbələri ilə.' },
    en: { t: 'Janaza Notice',
          d: 'Tell your relatives the time and place of the funeral prayer with a private link. Duas for the deceased from Hisn al-Muslim, with sources.' },
    ru: { t: 'Объявление о джаназе',
          d: 'Сообщите близким время и место погребальной молитвы (джаназа) по закрытой ссылке. Дуа за умершего из «Хиснуль-муслим», с источниками.' },
    tr: { t: 'Cenaze İlanı',
          d: 'Cenaze namazının vaktini ve yerini yakınlarınıza gizli bağlantıyla duyurun. Vefat eden için dualar Hısnu’l-Müslim’den, kaynaklarıyla.' },
    ar: { t: 'إعلان جنازة',
          d: 'أخبر أقاربك بموعد صلاة الجنازة ومكانها برابط خاص. أدعية للميت من حصن المسلم مع مصادرها.' },
  },
  volunteers: {
    az: { t: 'Məscid könüllüləri',
          d: 'Məscidlərin köməyə ehtiyacı olan işlər: iftar, təmizlik, Cümə namazında nizam. Yazılın — siyahıda yalnız dolu yerlərin sayı görünür.' },
    en: { t: 'Mosque Volunteers',
          d: 'Tasks where mosques need a hand: iftar, cleaning, order at Jumuah. Sign up — the public list shows only how many slots are filled.' },
    ru: { t: 'Волонтёры мечетей',
          d: 'Дела, в которых мечетям нужна помощь: ифтар, уборка, порядок на пятничной молитве. Запишитесь — в списке видно только число занятых мест.' },
    tr: { t: 'Cami Gönüllüleri',
          d: 'Camilerin yardıma ihtiyaç duyduğu işler: iftar, temizlik, Cuma namazında düzen. Kaydolun; listede yalnızca dolan yer sayısı görünür.' },
    ar: { t: 'متطوعو المساجد',
          d: 'أعمال تحتاج فيها المساجد إلى عون: الإفطار والتنظيف والتنظيم في صلاة الجمعة. سجّل، وتعرض القائمة عدد الأماكن المشغولة فقط.' },
  },
  // R2: xəstəni ziyarət bələdçisi, həftəlik ailə halqası
  sickvisit: {
    az: { t: 'Xəstəni ziyarət: dualar və ədəb',
          d: 'Xəstəni ziyarət etməyin fəziləti, ədəbi və duaları — "Xəstənin fiqhi" dərsindən və Hisnul-Müslimdən, mənbələri ilə. Ziyarət xatırlatmaları yalnız cihazınızda.' },
    en: { t: 'Visiting the Sick — Duas and Etiquette',
          d: 'The virtue, etiquette and duas of visiting the sick — from the lesson on rulings for the sick and Hisn al-Muslim, with sources. Visit reminders stay on your device.' },
    ru: { t: 'Посещение больного — дуа и этикет',
          d: 'Достоинство, этикет и дуа посещения больного — из урока «Фикх больного» и «Крепости мусульманина», с источниками. Напоминания о визитах — только на устройстве.' },
    tr: { t: 'Hasta Ziyareti — Dualar ve Adap',
          d: 'Hasta ziyaretinin fazileti, adabı ve duaları — “Hastanın Fıkhı” dersinden ve Hısnu’l-Müslim’den, kaynaklarıyla. Ziyaret hatırlatmaları yalnızca cihazınızda kalır.' },
    ar: { t: 'عيادة المريض — الأدعية والآداب',
          d: 'فضل عيادة المريض وآدابها وأدعيتها — من درس «أحكام المريض» ومن حصن المسلم مع المصادر. وتذكيرات الزيارة تبقى على جهازك فقط دون إرسالها إلى أي مكان.' },
  },
  halaqa: {
    az: { t: 'Həftəlik ailə halqası',
          d: 'Hər həftə ailə üçün hazır dəst: bir ayə, bir hədis, qısa dərs, müzakirə sualları və uşaq fəaliyyəti — saytın mənbəli məzmunundan.' },
    en: { t: 'Weekly Family Halaqa',
          d: 'A ready kit for your family every week: one ayah, one hadith, a short lesson, discussion questions and a kids’ activity — from the site’s sourced content.' },
    ru: { t: 'Еженедельный семейный халяк',
          d: 'Готовый набор для семьи каждую неделю: один аят, один хадис, короткий урок, вопросы для обсуждения и занятие для детей — из материалов сайта с источниками.' },
    tr: { t: 'Haftalık Aile Halkası',
          d: 'Her hafta aileniz için hazır bir set: bir ayet, bir hadis, kısa bir ders, sohbet soruları ve çocuk etkinliği — sitenin kaynaklı içeriğinden.' },
    ar: { t: 'الحلقة الأسرية الأسبوعية',
          d: 'مجموعة جاهزة لأسرتك كل أسبوع: آية وحديث ودرس قصير وأسئلة للنقاش ونشاط للأطفال — من محتوى الموقع الموثّق بمصادره.' },
  },
  publicprofile: {
    az: { t: 'Açıq profil',
          d: 'İstifadəçinin özü açdığı və nəyin görünəcəyini özü seçdiyi profil səhifəsi.' },
    en: { t: 'Public profile',
          d: 'A profile page the user opened themselves, showing only what they chose to show.' },
    ru: { t: 'Открытый профиль',
          d: 'Страница профиля, которую пользователь открыл сам и сам выбрал, что на ней видно.' },
    tr: { t: 'Açık profil',
          d: 'Kullanıcının kendisinin açtığı ve neyin görüneceğini kendisinin seçtiği profil sayfası.' },
    ar: { t: 'الملف العام',
          d: 'صفحة ملف فتحها المستخدم بنفسه، ولا تُظهر إلا ما اختار إظهاره.' },
  },
  accountreset: {
    az: { t: 'Yeni şifrə təyin edin',
          d: 'Muslims.cc hesabınız üçün yeni şifrə təyin edin.' },
    en: { t: 'Set a new password',
          d: 'Set a new password for your Muslims.cc account.' },
    ru: { t: 'Новый пароль',
          d: 'Задайте новый пароль для вашего аккаунта Muslims.cc.' },
    tr: { t: 'Yeni şifre belirleyin',
          d: 'Muslims.cc hesabınız için yeni bir şifre belirleyin.' },
    ar: { t: 'تعيين كلمة مرور جديدة',
          d: 'عيّن كلمة مرور جديدة لحسابك في Muslims.cc.' },
  },

  // Tanınmayan ünvan (404) — PAGES-də yoxdur, ona görə sitemap-a düşmür;
  // Seo.jsx bu səhifəni noindex edir, prerender isə ondan dist/404.html
  // yazır (server naməlum ünvana HTTP 404 ilə bu faylı qaytarır)
  notfound: {
    az: { t: 'Səhifə tapılmadı',
          d: 'Axtardığınız səhifə yoxdur və ya ünvanı dəyişib. Ana səhifəyə qayıdın, namaz vaxtlarına baxın və ya saytda axtarın.' },
    en: { t: 'Page not found',
          d: 'The page you are looking for does not exist or has moved. Go back to the home page, check the prayer times or search the site.' },
    ru: { t: 'Страница не найдена',
          d: 'Такой страницы нет, или её адрес изменился. Вернитесь на главную, посмотрите время намаза или воспользуйтесь поиском.' },
    tr: { t: 'Sayfa bulunamadı',
          d: 'Aradığınız sayfa yok ya da adresi değişti. Ana sayfaya dönün, namaz vakitlerine bakın veya sitede arayın.' },
    ar: { t: 'الصفحة غير موجودة',
          d: 'الصفحة التي تبحث عنها غير موجودة أو تغيّر عنوانها. عُد إلى الصفحة الرئيسية، أو اطّلع على مواقيت الصلاة، أو ابحث في الموقع.' },
  },
}

/**
 * Verilmiş səhifə + dil üçün ən uyğun meta-nı seç.
 * Dil boşluğu FALLBACK zənciri ilə örtülür.
 */
export function pickMeta(key, lang = 'az') {
  const entry = META[key] || META.home
  // Əlavə dil, öz mətni yoxdur: ingiliscə title/description lüğətdən (src/i18n/<dil>.json)
  if (!entry[lang] && !FALLBACK[lang] && uiDictLang() === lang && entry.en) {
    return { t: txt(entry.en.t), d: txt(entry.en.d) }
  }
  // Əlavə dil (src/seo/langs.js): öz mətni (yalnız Quran), yoxdursa ingiliscə
  for (const l of (FALLBACK[lang] || [lang, 'en', 'az'])) {
    if (entry[l]) return entry[l]
  }
  return entry.az || entry.en || META.home.az
}

/**
 * v5.7: Google ~60–65 simvoldan sonrasını kəsir (əlavə dillərin tərcümələri uzundur).
 * Başlıq həddən uzundursa, sonuncu " — " / " – " hissəsi atılır (əsas məna əvvəldədir).
 */
export const TITLE_MAX = 65
export function fitTitle(t, max = TITLE_MAX) {
  let s = String(t || '')
  while ([...s].length > max) {
    const i = Math.max(s.lastIndexOf(' — '), s.lastIndexOf(' – '))
    if (i < 12) break
    s = s.slice(0, i)
  }
  return s
}

/**
 * v5.9: meta description ≤ 160 simvol — Google uzun təsviri sözün ortasından kəsirdi
 * (2026-11-11 auditi: 494 səhifədə 170+). Uzundursa cümlənin/sözün sonunda kəsilir, "…" əlavə olunur.
 */
export const DESC_MAX = 160
export function fitDesc(d, max = DESC_MAX) {
  const s = String(d || '').replace(/\s+/g, ' ').trim()
  const chars = [...s]
  if (chars.length <= max) return s
  const cut = chars.slice(0, max - 1).join('')
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('। '), cut.lastIndexOf('。'))
  if (dot > cut.length * 0.6) return cut.slice(0, dot + 1)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > cut.length * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:—–-]+$/, '')}…`
}

/** Tam <title> — səhifə adı + brend şəkilçisi (sığırsa). */
export function titleFor(key, lang = 'az') {
  const { t } = pickMeta(key, lang)
  const brand = brandName(lang)
  return key === 'home' ? fitTitle(`${brand} — ${t}`) : withBrand(fitTitle(t), brand)
}

/** Meta description. */
export function descFor(key, lang = 'az') {
  return fitDesc(pickMeta(key, lang).d)
}

// ── noscript blokunun interfeys mətnləri ────────────
// Prerender hər səhifəyə öz noscript məzmununu yazır; bunlar onun
// dəyişməyən hissəsidir.
export const UI = {
  az: { nav: 'Bütün bölmələr', js: 'Saytdan tam istifadə üçün JavaScript-i aktivləşdirin.' },
  en: { nav: 'All sections',   js: 'Enable JavaScript to use the full site.' },
  ru: { nav: 'Все разделы',    js: 'Включите JavaScript, чтобы пользоваться сайтом полностью.' },
  tr: { nav: 'Tüm bölümler',   js: 'Siteyi tam kullanmak için JavaScript’i etkinleştirin.' },
  ar: { nav: 'جميع الأقسام',   js: 'فعّل جافاسكريبت لاستخدام الموقع بالكامل.' },
}

// ── Sosial paylaşım kartı (og:image) ────────────────
// Hər dilin öz kartı var (scripts/gen-og-image.py yaradır): /en/... linki
// paylaşılanda kartda azərbaycanca yazı görünməsin. az = og-image.png
// (index.html və manifest də onu göstərir), digərləri og-image-<dil>.png.
export const OG_ALT = {
  az: 'Muslims.cc — İslami platforma: Quran, namaz vaxtları, hədis, dua və zikr',
  en: 'Muslims.cc — Islamic platform: Quran, prayer times, hadith, duas and dhikr',
  ru: 'Muslims.cc — исламская платформа: Коран, время намаза, хадисы, дуа и зикр',
  tr: 'Muslims.cc — İslami platform: Kur’an, namaz vakitleri, hadis, dua ve zikir',
  ar: 'Muslims.cc — منصة إسلامية: القرآن ومواقيت الصلاة والحديث والأدعية والأذكار',
}

/** Dilə uyğun OG şəklinin tam URL-i. */
export function ogImageFor(lang = 'az') {
  // Əlavə dilin öz kartı yoxdur — ingiliscə kart (azərbaycanca yox)
  const l = OG_ALT[lang] ? lang : 'en'
  const file = l === 'az' || !OG_ALT[l] ? 'og-image.png' : `og-image-${l}.png`
  return `${BRAND.url}/${file}`
}

/** Qısa ad — menyu və breadcrumb üçün (başlığın ilk hissəsi). */
export function shortName(key, lang = 'az') {
  return pickMeta(key, lang).t.split(' — ')[0].trim()
}

// Əlavə dillərin Quran siyahısı (/id/quran …) — src/seo/intlMeta.js
Object.assign(META.quran, INTL_QURAN_LIST)
