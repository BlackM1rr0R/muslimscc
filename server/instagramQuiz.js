// ═══════════════════════════════════════════════════════════════════════
// Instagram: həftənin sualı — story kartı, cavabı ERTƏSİ GÜNÜN story-sində (server/instagram.js → quizTick;
// IG_WEEKLY_QUESTION=1 ilə açılır, susmaya görə SÖNÜLÜ; IG_WEEKLY_QUESTION_DAY = 0–6, susmaya görə 3 — çərşənbə;
// IG_WEEKLY_QUESTION_TIME, susmaya görə 12:00).
//
// • Instagram API story-də sual / sorğu stikerini dəstəkləmir ("Publishing stickers (i.e., link, poll, location) is not
//   supported" — Meta, IG User → media, 2026-12-31), ona görə sual və cavab adi şəkildir.
// • Yalnız saytın öz FAKTLARI və tək cavab: surənin ayə sayı (daily-ayah.js AYAH_COUNTS), surənin sıra nömrəsi, hicri ayın
//   nömrəsi (instagram-ramadan-data.js hijriMonths). Hədis, hökm, fəzilət, təfsir YOXDUR və əlavə edilmir.
// • Surə adları saytdakı kimi: az / ru / tr — src/data/surahNamesAz.js, ərəbcə — src/data/mushafIndex.js SURAH_TABLE[i][4],
//   en — youtube-seo.js SURAHS (Quran.com). Test hamısını mənbə ilə tutuşdurur.
// tests/unit/server-instagram-quiz.test.js
// ═══════════════════════════════════════════════════════════════════════
'use strict'

const { AYAH_COUNTS, dayNumber } = require('./daily-ayah')
const { SURAHS } = require('./youtube-seo')
const { hijriMonths } = require('./instagram-ramadan-data')

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const DEFAULT_DAY = 3
const DEFAULT_TIME = '12:00'
const NAMES = {
  az: [
    'Fatihə', 'Bəqərə', 'Ali-İmran', 'Nisa', 'Maidə', 'Ənam', 'Əraf', 'Ənfal', 'Tövbə', 'Yunus', 'Hud', 'Yusuf',
    'Rəd', 'İbrahim', 'Hicr', 'Nəhl', 'İsra', 'Kəhf', 'Məryəm', 'Taha', 'Ənbiya', 'Həcc', 'Muminun', 'Nur',
    'Furqan', 'Şüəra', 'Nəml', 'Qəsəs', 'Ənkəbut', 'Rum', 'Loğman', 'Səcdə', 'Əhzab', 'Səba', 'Fatir', 'Yasin',
    'Saffat', 'Sad', 'Zümər', 'Ğafir', 'Fussilət', 'Şura', 'Zühruf', 'Duxan', 'Casiyə', 'Əhqaf', 'Muhəmməd', 'Fəth',
    'Hücurat', 'Qaf', 'Zariyat', 'Tur', 'Nəcm', 'Qəmər', 'Rəhman', 'Vaqiə', 'Hədid', 'Mücadilə', 'Həşr', 'Mümtəhinə',
    'Saff', 'Cümə', 'Münafiqun', 'Təğabün', 'Talaq', 'Təhrim', 'Mülk', 'Qələm', 'Haqqə', 'Məaric', 'Nuh', 'Cinn',
    'Müzəmmil', 'Müddəssir', 'Qiyamə', 'İnsan', 'Mürsələt', 'Nəbə', 'Naziat', 'Əbəsə', 'Təkvir', 'İnfitar', 'Mütəffifin', 'İnşiqaq',
    'Büruc', 'Tariq', 'Ələ', 'Ğaşiyə', 'Fəcr', 'Bələd', 'Şəms', 'Leyl', 'Duha', 'Şərh', 'Tin', 'Ələq',
    'Qədr', 'Bəyyinə', 'Zilzal', 'Adiyat', 'Qariə', 'Təkasür', 'Əsr', 'Hüməzə', 'Fil', 'Qureyş', 'Maun', 'Kövsər',
    'Kafirun', 'Nasr', 'Məsəd', 'İxlas', 'Fələq', 'Nas',
  ],
  ru: [
    'Аль-Фатиха', 'Аль-Бакара', 'Аль Имран', 'Ан-Ниса', 'Аль-Маида', 'Аль-Анам', 'Аль-Араф', 'Аль-Анфаль', 'Ат-Тауба', 'Юнус', 'Худ', 'Юсуф',
    'Ар-Раад', 'Ибрахим', 'Аль-Хиджр', 'Ан-Нахль', 'Аль-Исра', 'Аль-Кахф', 'Марьям', 'Та Ха', 'Аль-Анбия', 'Аль-Хадж', 'Аль-Муминун', 'Ан-Нур',
    'Аль-Фуркан', 'Аш-Шуара', 'Ан-Намль', 'Аль-Касас', 'Аль-Анкабут', 'Ар-Рум', 'Лукман', 'Ас-Саджда', 'Аль-Ахзаб', 'Саба', 'Фатыр', 'Йа Син',
    'Ас-Саффат', 'Сад', 'Аз-Зумар', 'Гафир', 'Фуссилят', 'Аш-Шура', 'Аз-Зухруф', 'Ад-Духан', 'Аль-Джасия', 'Аль-Ахкаф', 'Мухаммад', 'Аль-Фатх',
    'Аль-Худжурат', 'Каф', 'Аз-Зарийат', 'Ат-Тур', 'Ан-Наджм', 'Аль-Камар', 'Ар-Рахман', 'Аль-Вакиа', 'Аль-Хадид', 'Аль-Муджадиля', 'Аль-Хашр', 'Аль-Мумтахана',
    'Ас-Сафф', 'Аль-Джумуа', 'Аль-Мунафикун', 'Ат-Тагабун', 'Ат-Талак', 'Ат-Тахрим', 'Аль-Мульк', 'Аль-Калам', 'Аль-Хакка', 'Аль-Мааридж', 'Нух', 'Аль-Джинн',
    'Аль-Муззаммиль', 'Аль-Муддассир', 'Аль-Кияма', 'Аль-Инсан', 'Аль-Мурсалят', 'Ан-Наба', 'Ан-Назиат', 'Абаса', 'Ат-Таквир', 'Аль-Инфитар', 'Аль-Мутаффифин', 'Аль-Иншикак',
    'Аль-Бурудж', 'Ат-Тарик', 'Аль-Аля', 'Аль-Гашия', 'Аль-Фаджр', 'Аль-Балад', 'Аш-Шамс', 'Аль-Лайль', 'Ад-Духа', 'Аш-Шарх', 'Ат-Тин', 'Аль-Алак',
    'Аль-Кадр', 'Аль-Баййина', 'Аз-Зальзаля', 'Аль-Адийат', 'Аль-Кариа', 'Ат-Такасур', 'Аль-Аср', 'Аль-Хумаза', 'Аль-Филь', 'Курайш', 'Аль-Маун', 'Аль-Каусар',
    'Аль-Кафирун', 'Ан-Наср', 'Аль-Масад', 'Аль-Ихлас', 'Аль-Фалак', 'Ан-Нас',
  ],
  tr: [
    'Fâtiha', 'Bakara', 'Âl-i İmrân', 'Nisâ', 'Mâide', "En'âm", "A'râf", 'Enfâl', 'Tevbe', 'Yûnus', 'Hûd', 'Yûsuf',
    "Ra'd", 'İbrâhîm', 'Hicr', 'Nahl', 'İsrâ', 'Kehf', 'Meryem', 'Tâhâ', 'Enbiyâ', 'Hac', "Mü'minûn", 'Nûr',
    'Furkân', 'Şuarâ', 'Neml', 'Kasas', 'Ankebût', 'Rûm', 'Lokmân', 'Secde', 'Ahzâb', "Sebe'", 'Fâtır', 'Yâsîn',
    'Sâffât', 'Sâd', 'Zümer', "Mü'min", 'Fussilet', 'Şûrâ', 'Zuhruf', 'Duhân', 'Câsiye', 'Ahkâf', 'Muhammed', 'Fetih',
    'Hucurât', 'Kâf', 'Zâriyât', 'Tûr', 'Necm', 'Kamer', 'Rahmân', 'Vâkıa', 'Hadîd', 'Mücâdele', 'Haşr', 'Mümtehine',
    'Saf', 'Cuma', 'Münâfikûn', 'Teğâbün', 'Talâk', 'Tahrîm', 'Mülk', 'Kalem', 'Hâkka', 'Meâric', 'Nûh', 'Cin',
    'Müzzemmil', 'Müddessir', 'Kıyâme', 'İnsân', 'Mürselât', "Nebe'", 'Nâziât', 'Abese', 'Tekvîr', 'İnfitâr', 'Mutaffifîn', 'İnşikâk',
    'Bürûc', 'Târık', "A'lâ", 'Ğâşiye', 'Fecr', 'Beled', 'Şems', 'Leyl', 'Duhâ', 'İnşirâh', 'Tîn', 'Alak',
    'Kadr', 'Beyyine', 'Zilzâl', 'Âdiyât', 'Kâria', 'Tekâsür', 'Asr', 'Hümeze', 'Fîl', 'Kureyş', 'Mâûn', 'Kevser',
    'Kâfirûn', 'Nasr', 'Tebbet', 'İhlâs', 'Felak', 'Nâs',
  ],
  ar: [
    'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس', 'هود', 'يوسف',
    'الرعد', 'ابراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه', 'الأنبياء', 'الحج', 'المؤمنون', 'النور',
    'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم', 'لقمان', 'السجدة', 'الأحزاب', 'سبإ', 'فاطر', 'يس',
    'الصافات', 'ص', 'الزمر', 'غافر', 'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح',
    'الحجرات', 'ق', 'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
    'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج', 'نوح', 'الجن',
    'المزمل', 'المدثر', 'القيامة', 'الانسان', 'المرسلات', 'النبإ', 'النازعات', 'عبس', 'التكوير', 'الإنفطار', 'المطففين', 'الإنشقاق',
    'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد', 'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق',
    'القدر', 'البينة', 'الزلزلة', 'العاديات', 'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر',
    'الكافرون', 'النصر', 'المسد', 'الإخلاص', 'الفلق', 'الناس',
  ],
  en: SURAHS,
}

const TEXT = {
  az: { eyebrow: 'Həftənin sualı', answer: 'Dünənki sualın cavabı', wait: 'Cavab sabahkı story-də', ayahs: (x) => `“${x}” surəsində neçə ayə var?`, surah: (x) => `“${x}” Quranın neçənci surəsidir?`, month: (x) => `“${x}” hicri təqvimin neçənci ayıdır?` },
  en: { eyebrow: 'Question of the week', answer: 'Answer to yesterday’s question', wait: 'The answer is in tomorrow’s story', ayahs: (x) => `How many ayahs are in Surah ${x}?`, surah: (x) => `What is the number of Surah ${x} in the Quran?`, month: (x) => `What is the number of the month ${x} in the Hijri calendar?` },
  ru: { eyebrow: 'Вопрос недели', answer: 'Ответ на вчерашний вопрос', wait: 'Ответ — в завтрашней сторис', ayahs: (x) => `Сколько аятов в суре «${x}»?`, surah: (x) => `Какая по счёту в Коране сура «${x}»?`, month: (x) => `Какой по счёту месяц хиджры — «${x}»?` },
  tr: { eyebrow: 'Haftanın sorusu', answer: 'Dünkü sorunun cevabı', wait: 'Cevap yarınki hikâyede', ayahs: (x) => `“${x}” suresinde kaç ayet var?`, surah: (x) => `“${x}” Kur’an’ın kaçıncı suresidir?`, month: (x) => `“${x}” hicrî takvimin kaçıncı ayıdır?` },
  ar: { eyebrow: 'سؤال الأسبوع', answer: 'جواب سؤال الأمس', wait: 'الجواب في قصة الغد', ayahs: (x) => `كم عدد آيات سورة ${x}؟`, surah: (x) => `ما ترتيب سورة ${x} في المصحف؟`, month: (x) => `ما ترتيب شهر ${x} في السنة الهجرية؟` },
}
// Növ → sualların sayı və növbə addımı (say ilə qarşılıqlı sadə — hamısı təkrardan əvvəl bir dəfə çıxır)
const TYPES = { ayahs: { n: 114, step: 37 }, surah: { n: 114, step: 41 }, month: { n: 12, step: 5 } }
const ORDER = ['ayahs', 'surah', 'month']
const KEY_RE = /^quiz:(ayahs|surah|month):(\d{1,3})$/

const surahName = (s, L) => NAMES[L][s - 1]

/** Sual açarı ("quiz:ayahs:2") → { key, type, n, question, answer } | null. Cavab həmişə ədəddir və məlumatdan hesablanır. */
function byKey(key, lang = 'az') {
  const m = KEY_RE.exec(String(key || ''))
  if (!m) return null
  const type = m[1], n = Number(m[2])
  if (n < 1 || n > TYPES[type].n) return null
  const L = LANGS.includes(lang) ? lang : 'en'
  const name = type === 'month' ? hijriMonths[L][n - 1] : surahName(n, L)
  const answer = type === 'ayahs' ? AYAH_COUNTS[n - 1] : n
  if (!name || !Number.isInteger(answer) || answer < 1) return null
  return { key, type, n, question: TEXT[L][type](name), answer: String(answer) }
}

/** Günün həftəsi → sual açarı (deterministik: növlər həftədən-həftəyə növbələşir). */
function keyFor(dateKey) {
  const w = Math.floor(dayNumber(dateKey) / 7)
  const type = ORDER[((w % 3) + 3) % 3]
  const { n, step } = TYPES[type]
  return `quiz:${type}:${(((Math.floor(w / 3) * step) % n) + n) % n + 1}`
}

/** Kartın məzmunu (instagramCard.renderTextCard, story): sual — böyük yazı; cavab — böyük ədəd, altında sual. */
function cardContent(q, lang, { answer = false } = {}) {
  const L = LANGS.includes(lang) ? lang : 'en'
  return answer
    ? { eyebrow: TEXT[L].answer, headline: q.answer, lines: [q.question], footer: '' }
    : { eyebrow: TEXT[L].eyebrow, headline: q.question, lines: [TEXT[L].wait], footer: '' }
}

module.exports = { keyFor, byKey, cardContent, TEXT, TYPES, ORDER, NAMES, DEFAULT_DAY, DEFAULT_TIME }
