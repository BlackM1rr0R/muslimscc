// ═══════════════════════════════════════════════════════
// /hadith-sources — «Hədislərin mənbələri» səhifəsinin mətnləri (5 dil; əlavə dillər — "en" lüğətlə)
//
// Sahibin qərarı (2026-12-26): hədis kartlarında mənbə sətri göstərilmir — bütün mənbələr bu bir səhifədədir.
// Faktlar yalnız repodandır: utils/heCredit.js, data/hadithFull.js (HADITH_HE_VERSION), data/hadiths.js başlığı,
// utils/hadithMt.js, data/hadithLibrary.js, api/hadeethenc.js, data/nawawi40Base.js (NAWAWI_SOURCES),
// utils/hadithGrade.js, LicensesPage (Hadith API, HadeethEnc). Burada hədis mətni YOXDUR.
// Səhifə (pages/HadithSourcesPage.jsx) və statik blok (scripts/seo-body.mjs) eyni mətni işlədir.
// ═══════════════════════════════════════════════════════

// Mənbələrin ünvanları (xüsusi adlar — tərcümə olunmur)
export const HSRC_LINKS = {
  he: 'https://hadeethenc.com/',
  heApi: 'https://hadeethenc.com/api/v1/',
  fawaz: 'https://github.com/fawazahmed0/hadith-api',
  unlicense: 'https://unlicense.org/',
}

// fawazahmed0/hadith-api ərəb nəşrləri (data/hadiths.js → BOOK_AZ, data/hadithLibrary.js → BOOKS)
export const HSRC_EDITIONS = ['ara-bukhari', 'ara-muslim', 'ara-abudawud', 'ara-tirmidhi', 'ara-nasai', 'ara-ibnmajah', 'ara-malik', 'ara-nawawi', 'ara-qudsi']

// Dillərin öz adları (dil seçicisindəki kimi; əlavə dillər — seo/langs.js → EXTRA_LANGS[c].name)
export const HSRC_CORE_NATIVE = { az: 'Azərbaycanca', en: 'English', ru: 'Русский', tr: 'Türkçe', ar: 'العربية' }

// lang-ok[HadeethEnc,ensiklopediyası]: layihənin xüsusi adı (heCredit.js ilə eyni)
export const HSRC_T = {
  az: {
    title: 'Hədislərin mənbələri',
    lead: 'Saytdakı hədislərin ərəbcə mətni, tərcüməsi və dərəcəsi haradan götürülüb — hamısı bu səhifədədir.',
    how: 'Hədis kartlarında mənbə sətri yazılmır. Hər mənbə, versiya və qayda burada bir yerdə göstərilir.',
    trH: 'Hədislərin tərcüməsi',
    heName: 'HadeethEnc.com — Tərcümə olunmuş Peyğəmbər hədisləri ensiklopediyası', // lang-ok[HadeethEnc,ensiklopediyası]: xüsusi ad
    trP: [
      'Hədislərin tərcüməsi HadeethEnc.com saytındandır. O, tərcümələrin naşiri və mənbəyidir.',
      'Tərcümə dəyişdirilmədən göstərilir. Biz onu redaktə etmirik və qısaltmırıq.',
    ],
    termsH: 'HadeethEnc.com-un şərtləri — biz onlara əməl edirik',
    terms: [
      'Mətn dəyişdirilmir: ona heç nə əlavə edilmir, ondan heç nə silinmir.',
      'Naşir və mənbə aydın göstərilir: HadeethEnc.com.',
      'Hər dilin tərcümə versiyası qeyd olunur (aşağıdakı siyahı).',
      'Tərcümədə səhv görsəniz, onu HadeethEnc.com-a bildirin.',
      'Həmişə son versiya işlədilir.',
    ],
    open: 'HadeethEnc.com saytını aç',
    report: 'Tərcümə səhvini HadeethEnc.com-a bildir',
    verH: 'Dillər və tərcümə versiyaları',
    verLead: 'Saytın işlətdiyi HadeethEnc.com tərcümələri. Versiya rəsmi tərcümə faylının başlığındandır.',
    ver: 'versiya',
    arNote: 'Ərəbcə səhifələrdə tərcümə yoxdur: hədisin ərəbcə mətni əslidir.',
    aiH: 'Süni intellekt tərcüməsi',
    aiP: [
      'Bəzi hədislərin həmin dildə HadeethEnc.com tərcüməsi yoxdur. Onlar ərəbcə əsildən süni intellektlə tərcümə olunub.',
      'Belə tərcümə kartda həmişə ayrıca qeyd ilə göstərilir. HadeethEnc.com tərcüməsi varsa, həmişə o göstərilir.',
      'Yalnız süni intellekt tərcüməsi olan hədis səhifələri axtarış sistemlərində indekslənmir.', // lang-ok[indekslənmir]: Azərbaycan sözüdür
    ],
    aiLangs: 'Süni intellekt tərcüməsi olan dillər',
    arH: 'Ərəbcə mətn',
    arP: [
      'Hədislərin ərəbcə mətni fawazahmed0/hadith-api layihəsindəndir. Lisenziyası Unlicense-dir (ictimai mülkiyyət).', // lang-ok[fawazahmed]: mənbələrin xüsusi adları
      'Mətn həmin kitabın ərəbcə nəşrindən, isnadı ilə birlikdə, olduğu kimi götürülür. Mənbədə hərfi tapılmayan hədislər saytda göstərilmir.',
    ],
    editions: 'İşlədilən ərəbcə nəşrlər',
    nawawiH: 'Ən-Nəvəvinin 40 hədisi',
    nawawiP: 'Ərəbcə mətn hadith-api-nin ara-nawawi nəşrindəndir. Tərcümə, başlıq, faydalar və dərəcə — HadeethEnc.com-dandır. Hədis nömrələri hadith-api ilə yoxlanılıb.',
    nawawiSrc: '40 hədis səhifəsinin mənbələri',
    grH: 'Hədisin dərəcəsi',
    grLead: 'Dərəcə uydurulmur. Hədislər bölməsində qayda belədir:',
    grRules: [
      'Səhih əl-Buxari və Səhih Müslim — icma ilə səhihdir.',
      'Sünən hədisləri — alimlərin hökmü hadith-api-nin ərəbcə nəşrindən, mətni tutuşan rəvayətə görə, olduğu kimi. Əl-Albaninin hökmü varsa, o göstərilir. Yoxdursa və digər alimlər razıdırsa, onların hökmü; razı deyillərsə, «alimlər ixtilaf edib».',
      'Bir neçə hədisin dərəcəsi əl-Albani və ya Şueyb əl-Arnautun hökmü ilə əl ilə yazılıb.',
      'Mənbə Quran ayəsidirsə, «ayə» yazılır. Qalan hallarda dərəcə göstərilmir.',
    ],
    grOther: 'Hədis ensiklopediyasında və 40 hədisdə dərəcə HadeethEnc.com-dandır. Hədis kitabxanasında alimlərin hökmləri hadith-api-dən olduğu kimi göstərilir.', // lang-ok[ensiklopediyasında]: Azərbaycan sözüdür
    secH: 'Hansı bölmə haradan yüklənir',
    sections: {
      hadith: { h: 'Hədislər', p: 'Ərəbcə mətn — hadith-api. Tərcümə — HadeethEnc.com, o yoxdursa süni intellekt tərcüməsi (qeydlə). Dərəcə — yuxarıdakı qaydaya görə.' },
      library: { h: 'Hədis kitabxanası', p: 'Kitabların ərəbcə mətni və alimlərin hökmləri hadith-api-dən bölmə-bölmə yüklənir. HadeethEnc.com-da tərcüməsi olan hədisdə tərcümə də göstərilir.' },
      enc: { h: 'Hədis ensiklopediyası', p: 'Hədislər, tərcümə, dərəcə, mənbə, şərh və faydalar HadeethEnc.com-un açıq API-sindən canlı yüklənir və dəyişdirilmir.' }, // lang-ok[ensiklopediyası]: Azərbaycan sözüdür
      nawawi: { h: '40 hədis (ən-Nəvəvi)', p: 'Ərəbcə mətn — hadith-api (ara-nawawi). Tərcümə, başlıq, faydalar və dərəcə — HadeethEnc.com.' },
    },
    ruleH: 'Tərcüməsi olmayan hədis göstərilmir',
    ruleP: [
      'Hədisin səhifənin dilində tərcüməsi yoxdursa, o, hədis siyahılarında göstərilmir.',
      'Ərəbcə səhifələrdə bütün hədislər göstərilir.',
      'Hədis kitabxanası kitabların ərəbcə mətnini göstərir; tərcümə yalnız HadeethEnc.com-da olduqda əlavə olunur.',
    ],
    reportH: 'Səhv görsəniz',
    reportP: 'Tərcümə səhvini HadeethEnc.com-a bildirin — tərcümə onlarındır. Dərəcə, nömrə və ya başqa səhv üçün hədis kartındakı bayraq düyməsindən istifadə edin.',
    licenses: 'Bütün mənbələr və lisenziyalar',
  },

  en: {
    title: 'Hadith sources',
    lead: 'Where the Arabic text, translations and grades of the hadiths on this site come from — all on one page.',
    how: 'Hadith cards do not carry a source line. Every source, version and rule is listed here in one place.',
    trH: 'Translations of the hadiths',
    heName: 'HadeethEnc.com — Encyclopedia of Translated Prophetic Hadiths',
    trP: [
      'The translations of the hadiths come from HadeethEnc.com. It is the publisher and the source of the translations.',
      'The translations are shown unchanged. We do not edit or shorten them.',
    ],
    termsH: 'HadeethEnc.com terms — we follow them',
    terms: [
      'The text is not changed: nothing is added to it and nothing is removed.',
      'The publisher and the source are clearly named: HadeethEnc.com.',
      'The version of each language’s translation is stated (see the list below).',
      'If you find a mistake in a translation, report it to HadeethEnc.com.',
      'The latest version is always used.',
    ],
    open: 'Open HadeethEnc.com',
    report: 'Report a translation mistake to HadeethEnc.com',
    verH: 'Languages and translation versions',
    verLead: 'The HadeethEnc.com translations used on this site. The version comes from the header of the official translation file.',
    ver: 'version',
    arNote: 'Arabic pages have no translation: the Arabic text of the hadith is the original.',
    aiH: 'AI translations',
    aiP: [
      'Some hadiths have no HadeethEnc.com translation in a language. They are translated from the Arabic original with AI.',
      'Such a translation is always labelled on the card. If a HadeethEnc.com translation exists, it is always shown instead.',
      'Hadith pages that only have an AI translation are not indexed by search engines.',
    ],
    aiLangs: 'Languages with AI translations',
    arH: 'Arabic text',
    arP: [
      'The Arabic text of the hadiths comes from the fawazahmed0/hadith-api project. Its licence is the Unlicense (public domain).',
      'The text is taken as it is from that book’s Arabic edition, with its chain of narrators. Hadiths not found word for word in the source are not shown on the site.',
    ],
    editions: 'Arabic editions used',
    nawawiH: 'An-Nawawi’s Forty Hadith',
    nawawiP: 'The Arabic text is from the ara-nawawi edition of hadith-api. The translations, titles, benefits and grades are from HadeethEnc.com. The hadith numbers were checked against hadith-api.',
    nawawiSrc: 'Sources of the Forty Hadith page',
    grH: 'Grades of hadith',
    grLead: 'Grades are never guessed. In the Hadith section the rule is:',
    grRules: [
      'Sahih al-Bukhari and Sahih Muslim are authentic by consensus.',
      'Sunan hadiths: the scholars’ rulings are taken as they are from the Arabic edition of hadith-api, for the narration whose text matches. If al-Albani gave a ruling, it is shown. If not, and the other scholars agree, their ruling is shown; if they disagree, “the scholars differ”.',
      'For a few hadiths the grade was written by hand from the ruling of al-Albani or Shu‘ayb al-Arna’ut.',
      'If the source is a verse of the Quran, it is marked as a verse. In all other cases no grade is shown.',
    ],
    grOther: 'In the Hadith Encyclopedia and the Forty Hadith the grade is from HadeethEnc.com. In the Hadith Library the scholars’ rulings from hadith-api are shown as they are.',
    secH: 'What each section loads and from where',
    sections: {
      hadith: { h: 'Hadith', p: 'Arabic text: hadith-api. Translation: HadeethEnc.com, or, where there is none, an AI translation (labelled). Grade: by the rule above.' },
      library: { h: 'Hadith Library', p: 'The Arabic text of the books and the scholars’ rulings are loaded chapter by chapter from hadith-api. Where HadeethEnc.com has a translation of a hadith, it is shown too.' },
      enc: { h: 'Hadith Encyclopedia', p: 'Hadiths, translations, grades, references, explanations and benefits are loaded live from the open HadeethEnc.com API and are not changed.' },
      nawawi: { h: '40 Hadith (an-Nawawi)', p: 'Arabic text: hadith-api (ara-nawawi). Translations, titles, benefits and grades: HadeethEnc.com.' },
    },
    ruleH: 'A hadith without a translation is not shown',
    ruleP: [
      'If a hadith has no translation in the language of the page, it is not shown in the hadith lists.',
      'Arabic pages show all hadiths.',
      'The Hadith Library shows the Arabic text of the books; a translation is added only where HadeethEnc.com has one.',
    ],
    reportH: 'If you find a mistake',
    reportP: 'Report a translation mistake to HadeethEnc.com — the translations are theirs. For a grade, a number or another mistake, use the flag button on the hadith card.',
    licenses: 'All sources and licences',
  },

  ru: {
    title: 'Источники хадисов',
    lead: 'Откуда взяты арабский текст, переводы и степени хадисов на сайте — всё на одной странице.',
    how: 'На карточках хадисов строка источника не пишется. Все источники, версии и правила собраны здесь.',
    trH: 'Переводы хадисов',
    heName: 'HadeethEnc.com — Энциклопедия переведённых пророческих хадисов', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    trP: [
      'Переводы хадисов взяты с сайта HadeethEnc.com. Он — издатель и источник переводов.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'Переводы показываются без изменений. Мы их не редактируем и не сокращаем.',
    ],
    termsH: 'Условия HadeethEnc.com — мы их соблюдаем', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    terms: [
      'Текст не изменяется: в него ничего не добавляется и из него ничего не удаляется.',
      'Издатель и источник указаны ясно: HadeethEnc.com.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'Указана версия перевода на каждом языке (список ниже).',
      'Если вы нашли ошибку в переводе, сообщите о ней HadeethEnc.com.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'Всегда используется последняя версия.',
    ],
    open: 'Открыть HadeethEnc.com', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    report: 'Сообщить HadeethEnc.com об ошибке в переводе', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    verH: 'Языки и версии переводов',
    verLead: 'Переводы HadeethEnc.com, которые использует сайт. Версия взята из заголовка официального файла перевода.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    ver: 'версия',
    arNote: 'На арабских страницах перевода нет: арабский текст хадиса — оригинал.',
    aiH: 'Перевод ИИ',
    aiP: [
      'У некоторых хадисов нет перевода HadeethEnc.com на данном языке. Они переведены с арабского оригинала с помощью ИИ.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'Такой перевод всегда отмечен на карточке. Если перевод HadeethEnc.com есть, всегда показывается он.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'Страницы хадисов, у которых есть только перевод ИИ, не индексируются поисковыми системами.',
    ],
    aiLangs: 'Языки с переводом ИИ',
    arH: 'Арабский текст',
    arP: [
      'Арабский текст хадисов взят из проекта fawazahmed0/hadith-api. Лицензия — Unlicense (общественное достояние).', // lang-ok[fawazahmed,hadith-api,Unlicense]: mənbələrin xüsusi adları
      'Текст берётся как есть из арабского издания книги, вместе с иснадом. Хадисы, не найденные в источнике дословно, на сайте не показываются.',
    ],
    editions: 'Используемые арабские издания',
    nawawiH: '40 хадисов ан-Навави',
    nawawiP: 'Арабский текст — из издания ara-nawawi в hadith-api. Переводы, заголовки, польза и степени — с HadeethEnc.com. Номера хадисов сверены с hadith-api.', // lang-ok[ara-nawawi,hadith-api,HadeethEnc]: mənbələrin xüsusi adları
    nawawiSrc: 'Источники страницы «40 хадисов»',
    grH: 'Степени хадисов',
    grLead: 'Степени не придумываются. В разделе «Хадисы» правило такое:',
    grRules: [
      '«Сахих» аль-Бухари и «Сахих» Муслима — достоверны по единогласному мнению.',
      'Хадисы из Сунанов: оценки учёных берутся как есть из арабского издания hadith-api, для риваята с совпадающим текстом. Если есть оценка аль-Албани, показывается она. Если нет и другие учёные согласны — их оценка; если не согласны — «учёные разошлись».', // lang-ok[hadith-api]: mənbələrin xüsusi adları
      'Для нескольких хадисов степень записана вручную по оценке аль-Албани или Шуайба аль-Арнаута.',
      'Если источник — аят Корана, это так и отмечено. В остальных случаях степень не показывается.',
    ],
    grOther: 'В «Энциклопедии хадисов» и «40 хадисах» степень — с HadeethEnc.com. В «Библиотеке хадисов» оценки учёных из hadith-api показываются как есть.', // lang-ok[HadeethEnc,hadith-api]: mənbələrin xüsusi adları
    secH: 'Что и откуда загружает каждый раздел',
    sections: {
      hadith: { h: 'Хадисы', p: 'Арабский текст — hadith-api. Перевод — HadeethEnc.com, а если его нет — перевод ИИ (с пометкой). Степень — по правилу выше.' }, // lang-ok[hadith-api,HadeethEnc]: mənbələrin xüsusi adları
      library: { h: 'Библиотека хадисов', p: 'Арабский текст книг и оценки учёных загружаются из hadith-api по главам. Если у хадиса есть перевод на HadeethEnc.com, он тоже показывается.' }, // lang-ok[hadith-api,HadeethEnc]: mənbələrin xüsusi adları
      enc: { h: 'Энциклопедия хадисов', p: 'Хадисы, переводы, степени, источники, разъяснения и польза загружаются напрямую из открытого API HadeethEnc.com и не изменяются.' }, // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      nawawi: { h: '40 хадисов ан-Навави', p: 'Арабский текст — hadith-api (ara-nawawi). Переводы, заголовки, польза и степени — HadeethEnc.com.' }, // lang-ok[hadith-api,ara-nawawi,HadeethEnc]: mənbələrin xüsusi adları
    },
    ruleH: 'Хадис без перевода не показывается',
    ruleP: [
      'Если у хадиса нет перевода на языке страницы, он не показывается в списках хадисов.',
      'На арабских страницах показываются все хадисы.',
      '«Библиотека хадисов» показывает арабский текст книг; перевод добавляется, только если он есть на HadeethEnc.com.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    ],
    reportH: 'Если вы нашли ошибку',
    reportP: 'Об ошибке в переводе сообщите HadeethEnc.com — переводы принадлежат им. Об ошибке в степени, номере или другой ошибке сообщите кнопкой с флажком на карточке хадиса.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    licenses: 'Все источники и лицензии',
  },

  tr: {
    title: 'Hadislerin kaynakları',
    lead: 'Sitedeki hadislerin Arapça metni, tercümesi ve derecesi nereden alındı — hepsi bu sayfada.',
    how: 'Hadis kartlarında kaynak satırı yazılmaz. Her kaynak, sürüm ve kural burada bir arada gösterilir.',
    trH: 'Hadislerin tercümesi',
    heName: 'HadeethEnc.com — Tercüme Edilmiş Nebevî Hadisler Ansiklopedisi',
    trP: [
      'Hadislerin tercümesi HadeethEnc.com sitesindendir. Tercümelerin yayıncısı ve kaynağı odur.',
      'Tercümeler değiştirilmeden gösterilir. Onları düzenlemiyor ve kısaltmıyoruz.',
    ],
    termsH: 'HadeethEnc.com şartları — onlara uyuyoruz',
    terms: [
      'Metin değiştirilmez: ona bir şey eklenmez, ondan bir şey silinmez.',
      'Yayıncı ve kaynak açıkça belirtilir: HadeethEnc.com.',
      'Her dilin tercüme sürümü belirtilir (aşağıdaki liste).',
      'Tercümede bir hata görürseniz, HadeethEnc.com’a bildirin.',
      'Her zaman son sürüm kullanılır.',
    ],
    open: 'HadeethEnc.com’u aç',
    report: 'Tercüme hatasını HadeethEnc.com’a bildir',
    verH: 'Diller ve tercüme sürümleri',
    verLead: 'Sitenin kullandığı HadeethEnc.com tercümeleri. Sürüm, resmî tercüme dosyasının başlığından alınmıştır.',
    ver: 'sürüm',
    arNote: 'Arapça sayfalarda tercüme yoktur: hadisin Arapça metni asıldır.',
    aiH: 'Yapay zekâ çevirisi',
    aiP: [
      'Bazı hadislerin o dilde HadeethEnc.com tercümesi yoktur. Bunlar Arapça aslından yapay zekâ ile çevrilmiştir.',
      'Böyle bir çeviri kartta her zaman ayrıca belirtilir. HadeethEnc.com tercümesi varsa her zaman o gösterilir.',
      'Yalnızca yapay zekâ çevirisi olan hadis sayfaları arama motorlarında dizine eklenmez.',
    ],
    aiLangs: 'Yapay zekâ çevirisi olan diller',
    arH: 'Arapça metin',
    arP: [
      'Hadislerin Arapça metni fawazahmed0/hadith-api projesindendir. Lisansı Unlicense’tır (kamu malı).',
      'Metin, o kitabın Arapça baskısından isnadıyla birlikte olduğu gibi alınır. Kaynakta harfiyen bulunamayan hadisler sitede gösterilmez.',
    ],
    editions: 'Kullanılan Arapça baskılar',
    nawawiH: 'Nevevî’nin Kırk Hadis’i',
    nawawiP: 'Arapça metin hadith-api’nin ara-nawawi baskısındandır. Tercüme, başlık, faydalar ve derece HadeethEnc.com’dandır. Hadis numaraları hadith-api ile karşılaştırılmıştır.',
    nawawiSrc: 'Kırk Hadis sayfasının kaynakları',
    grH: 'Hadisin derecesi',
    grLead: 'Derece uydurulmaz. Hadisler bölümünde kural şöyledir:',
    grRules: [
      'Sahîh-i Buhârî ve Sahîh-i Müslim icma ile sahihtir.',
      'Sünen hadisleri: âlimlerin hükümleri hadith-api’nin Arapça baskısından, metni örtüşen rivayete göre olduğu gibi alınır. Elbânî’nin hükmü varsa o gösterilir. Yoksa ve diğer âlimler aynı görüşteyse onların hükmü; değilse «âlimler ihtilaf etmiştir».',
      'Birkaç hadisin derecesi Elbânî veya Şuayb el-Arnaût’un hükmüne göre elle yazılmıştır.',
      'Kaynak bir Kur’an ayetiyse «ayet» yazılır. Diğer durumlarda derece gösterilmez.',
    ],
    grOther: 'Hadis Ansiklopedisi’nde ve Kırk Hadis’te derece HadeethEnc.com’dandır. Hadis Kütüphanesi’nde âlimlerin hükümleri hadith-api’den olduğu gibi gösterilir.',
    secH: 'Hangi bölüm neyi nereden yükler',
    sections: {
      hadith: { h: 'Hadisler', p: 'Arapça metin: hadith-api. Tercüme: HadeethEnc.com; yoksa yapay zekâ çevirisi (etiketli). Derece: yukarıdaki kurala göre.' },
      library: { h: 'Hadis Kütüphanesi', p: 'Kitapların Arapça metni ve âlimlerin hükümleri hadith-api’den bölüm bölüm yüklenir. HadeethEnc.com’da tercümesi olan hadiste tercüme de gösterilir.' },
      enc: { h: 'Hadis Ansiklopedisi', p: 'Hadisler, tercüme, derece, kaynak, şerh ve faydalar HadeethEnc.com’un açık API’sinden canlı yüklenir ve değiştirilmez.' },
      nawawi: { h: 'Kırk Hadis (Nevevî)', p: 'Arapça metin: hadith-api (ara-nawawi). Tercüme, başlık, faydalar ve derece: HadeethEnc.com.' },
    },
    ruleH: 'Tercümesi olmayan hadis gösterilmez',
    ruleP: [
      'Bir hadisin sayfanın dilinde tercümesi yoksa, hadis listelerinde gösterilmez.',
      'Arapça sayfalarda bütün hadisler gösterilir.',
      'Hadis Kütüphanesi kitapların Arapça metnini gösterir; tercüme yalnızca HadeethEnc.com’da varsa eklenir.',
    ],
    reportH: 'Bir hata görürseniz',
    reportP: 'Tercüme hatasını HadeethEnc.com’a bildirin — tercümeler onlarındır. Derece, numara veya başka bir hata için hadis kartındaki bayrak düğmesini kullanın.',
    licenses: 'Tüm kaynaklar ve lisanslar',
  },

  ar: {
    title: 'مصادر الأحاديث',
    lead: 'من أين أُخذ النص العربي للأحاديث في الموقع وترجماتها ودرجاتها — كل ذلك في هذه الصفحة.',
    how: 'لا يُكتب سطر المصدر على بطاقات الأحاديث، بل تُجمع المصادر والإصدارات والقواعد كلها هنا.',
    trH: 'ترجمات الأحاديث',
    heName: 'موسوعة الأحاديث النبوية المترجمة (HadeethEnc.com)', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    trP: [
      'ترجمات الأحاديث مأخوذة من موقع HadeethEnc.com، وهو ناشر الترجمات ومصدرها.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'تُعرض الترجمات دون تعديل، فلا نحررها ولا نختصرها.',
    ],
    termsH: 'شروط HadeethEnc.com — ونحن ملتزمون بها', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    terms: [
      'لا يُغيَّر النص: لا يُزاد عليه شيء ولا يُحذف منه شيء.',
      'يُذكر الناشر والمصدر بوضوح: HadeethEnc.com.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'يُذكر إصدار الترجمة في كل لغة (القائمة أدناه).',
      'إذا وجدت خطأ في ترجمة فأبلغ عنه HadeethEnc.com.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'يُستعمل أحدث إصدار دائمًا.',
    ],
    open: 'افتح HadeethEnc.com', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    report: 'أبلغ HadeethEnc.com عن خطأ في الترجمة', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    verH: 'اللغات وإصدارات الترجمة',
    verLead: 'ترجمات HadeethEnc.com التي يستعملها الموقع. والإصدار مأخوذ من ترويسة ملف الترجمة الرسمي.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    ver: 'الإصدار',
    arNote: 'لا ترجمة في الصفحات العربية، فالنص العربي للحديث هو الأصل.',
    aiH: 'الترجمة بالذكاء الاصطناعي',
    aiP: [
      'بعض الأحاديث ليس لها ترجمة من HadeethEnc.com في لغة ما، فتُرجمت من الأصل العربي بالذكاء الاصطناعي.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'وتُميَّز هذه الترجمة دائمًا على البطاقة. وإذا وُجدت ترجمة HadeethEnc.com عُرضت هي دائمًا.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      'صفحات الأحاديث التي ليس لها إلا ترجمة بالذكاء الاصطناعي لا تُفهرس في محركات البحث.',
    ],
    aiLangs: 'اللغات التي فيها ترجمة بالذكاء الاصطناعي',
    arH: 'النص العربي',
    arP: [
      'النص العربي للأحاديث من مشروع fawazahmed0/hadith-api، وترخيصه Unlicense (ملك عام).', // lang-ok[fawazahmed,hadith-api,Unlicense]: mənbələrin xüsusi adları
      'يؤخذ النص كما هو من الطبعة العربية للكتاب مع إسناده. والأحاديث التي لم توجد في المصدر بلفظها لا تُعرض في الموقع.',
    ],
    editions: 'الطبعات العربية المستعملة',
    nawawiH: 'الأربعون النووية',
    nawawiP: 'النص العربي من طبعة ara-nawawi في hadith-api. والترجمات والعناوين والفوائد والدرجات من HadeethEnc.com. وقد رُوجعت أرقام الأحاديث على hadith-api.', // lang-ok[ara-nawawi,hadith-api,HadeethEnc]: mənbələrin xüsusi adları
    nawawiSrc: 'مصادر صفحة الأربعين النووية',
    grH: 'درجة الحديث',
    grLead: 'لا تُخمَّن الدرجة. والقاعدة في قسم الأحاديث:',
    grRules: [
      'صحيح البخاري وصحيح مسلم صحيحان بالإجماع.',
      'أحاديث السنن: تؤخذ أحكام العلماء كما هي من الطبعة العربية في hadith-api للرواية التي يطابق نصها. فإن وُجد حكم الألباني عُرض، وإلا فحكم بقية العلماء إن اتفقوا، وإن اختلفوا كُتب «اختلف العلماء».', // lang-ok[hadith-api]: mənbələrin xüsusi adları
      'كُتبت درجة بضعة أحاديث يدويًا بحكم الألباني أو شعيب الأرناؤوط.',
      'إذا كان المصدر آية من القرآن ذُكر أنها آية. وفي غير ذلك لا تُعرض درجة.',
    ],
    grOther: 'في موسوعة الأحاديث والأربعين النووية الدرجة من HadeethEnc.com. وفي مكتبة الحديث تُعرض أحكام العلماء من hadith-api كما هي.', // lang-ok[HadeethEnc,hadith-api]: mənbələrin xüsusi adları
    secH: 'ماذا يحمّل كل قسم ومن أين',
    sections: {
      hadith: { h: 'الأحاديث', p: 'النص العربي: hadith-api. الترجمة: HadeethEnc.com، فإن لم توجد فترجمة بالذكاء الاصطناعي (مع التمييز). الدرجة: بحسب القاعدة أعلاه.' }, // lang-ok[hadith-api,HadeethEnc]: mənbələrin xüsusi adları
      library: { h: 'مكتبة الحديث', p: 'يُحمَّل النص العربي للكتب وأحكام العلماء من hadith-api بابًا بابًا. وإذا كان للحديث ترجمة في HadeethEnc.com عُرضت أيضًا.' }, // lang-ok[hadith-api,HadeethEnc]: mənbələrin xüsusi adları
      enc: { h: 'موسوعة الأحاديث', p: 'تُحمَّل الأحاديث وترجماتها ودرجاتها وتخريجها وشرحها وفوائدها مباشرة من الواجهة البرمجية المفتوحة لـ HadeethEnc.com دون تعديل.' }, // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
      nawawi: { h: 'الأربعون النووية', p: 'النص العربي: hadith-api (ara-nawawi). الترجمات والعناوين والفوائد والدرجات: HadeethEnc.com.' }, // lang-ok[hadith-api,ara-nawawi,HadeethEnc]: mənbələrin xüsusi adları
    },
    ruleH: 'الحديث الذي لا ترجمة له لا يُعرض',
    ruleP: [
      'إذا لم يكن للحديث ترجمة بلغة الصفحة فلا يُعرض في قوائم الأحاديث.',
      'تُعرض الأحاديث كلها في الصفحات العربية.',
      'تعرض مكتبة الحديث النص العربي للكتب، ولا تُضاف الترجمة إلا إذا وُجدت في HadeethEnc.com.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    ],
    reportH: 'إذا وجدت خطأ',
    reportP: 'أبلغ HadeethEnc.com عن خطأ الترجمة، فالترجمات لهم. وللخطأ في الدرجة أو الرقم أو غيره استعمل زر العلم على بطاقة الحديث.', // lang-ok[HadeethEnc]: mənbələrin xüsusi adları
    licenses: 'كل المصادر والتراخيص',
  },
}
