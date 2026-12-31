import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import HeroOrnament from '../components/HeroOrnament'
import { guessLang } from '../utils/textLang'
import { useLang } from '../contexts/LangContext'
import Icon from '../components/Icon'
import HadithMemorize from '../components/HadithMemorize'
import { planView, readPlan, startPlan, stopPlan, togglePlan, writePlan } from '../utils/nawawiPlan'
import ReportErrorButton from '../components/ReportErrorButton'
import { ChartFigure, SegmentBreakdown, MiniTable, InlineBar, ProgressRing } from '../components/viz'
import { citeCounts } from '../utils/numbersData'
import ReaderDialog from '../components/reader/ReaderDialog'
import MemorizeText from '../components/reader/MemorizeText'
import { copyText, dayIndex, readJSON, shareOrCopy, writeJSON } from '../components/reader/share'
import { NAWAWI_40, NAWAWI_INTRO, NAWAWI_SOURCES } from '../data/nawawi40'
import { HeCredit } from '../components/HeCredit'
import { nawawiShown } from '../utils/nawawiShown'
import '../styles/Nawawi40Page.css'
// Dizayn v6 (src/motion): kart → oxu pəncərəsi morph (layoutId), grid növbə ilə,
// hero rəqəmləri sayğacla, günün hədisinin başlığı söz-söz.
import { m } from 'motion/react'
import { ExpandableGroup, useMorphId, morphId } from '../motion/ExpandableCard'
import { SPRING } from '../motion/presets'
import { Stagger } from '../motion/Stagger'
import { variantFor } from '../motion/Reveal'
import NumberTicker from '../motion/NumberTicker'
import TextEffect from '../motion/TextEffect'
import { pickUi } from '../utils/uiText'

/* ══════════════════════════════════════════════════════════════════
   İMAM ƏN-NƏVƏVİNİN 40 HƏDİSİ — /nawawi40
   Hər hədis: ərəb mətni, tərcümə, mənbə (ən-Nəvəvinin göstərdiyi kimi),
   dərəcə qeydi (alimlərin zəif saydığı hədislərdə) və əsas faydalar.
   Məlumat: src/data/nawawi40.js. Ünvan: /nawawi40#h-12 — həmin hədis açılır.

   Dizayn v3.2: hero (irəliləyiş, davam et, təsadüfi) → günün hədisi →
   yapışqan alət zolağı (axtarış + mənbə/irəliləyiş çipləri + say) → KART
   GRID (nömrə, başlıq, 3 sətirlik önizləmə, mənbə çipi, öyrəndim) → kart
   klikdə oxu pəncərəsi (ReaderDialog: əvvəlki/növbəti, ←/→/Esc, əzbər
   rejimi — söz-söz açma, şrift ölçüsü, kopyala, paylaş, səhv bildir) →
   "Kitab haqqında": 42 xanalı xəritə, mənbələr diaqramı (Donut), mənbələr.
   localStorage: "nawawi40_learned_v1" (öyrənilənlər), "nawawi40_last_v1"
   (son açılan), "nawawi40_fs_v1" (şrift ölçüsü), "nawawi40_plan_v1" (gündə bir hədis).
   ══════════════════════════════════════════════════════════════════ */

// 2026-12-24: bu dildə heç bir hədisin tərcüməsi yoxdur (əlavə dillər — Nəvəvi tərcümələri yalnız az/en/ru/tr-dədir)
// — boş siyahı əvəzinə qısa qeyd + ingiliscə / ərəbcə versiyaya keçid (sahibin qərarı: tərcüməsiz hədis göstərilmir)
const EMPTY_T = {
  az: { lead: 'Bu hədislərin bu dildə tərcüməsi hələ yoxdur. Onları ingiliscə və ya ərəbcə oxuya bilərsiniz.' },
  en: { lead: 'These hadiths are not yet translated into this language. You can read them in English or in Arabic.' },
  ru: { lead: 'Перевода этих хадисов на этот язык пока нет. Их можно прочитать на английском или арабском.' },
  ar: { lead: 'لا توجد ترجمة لهذه الأحاديث بهذه اللغة بعد. يمكنك قراءتها بالإنجليزية أو بالعربية.' },
  tr: { lead: 'Bu hadislerin bu dilde tercümesi henüz yok. Onları İngilizce veya Arapça okuyabilirsiniz.' },
}

const LABELS = {
  az: { eyebrow: 'Hədis', title: 'Ən-Nəvəvinin 40 hədisi', search: 'Hədis axtar...', clear: 'Axtarışı təmizlə', source: 'Mənbə', grade: 'Dərəcəsi', benefits: 'Faydaları', none: 'Heç nə tapılmadı.', open: 'Aç', close: 'Bağla', sources: 'Mənbələr', copy: 'Kopyala', copied: 'Kopyalandı',
    lead: 'Dinin əsaslarını toplayan 42 qısa hədis — ərəbcə mətn, tərcümə, mənbə və faydaları ilə.',
    how: 'Karta toxunun — hədis ərəbcə mətni, tərcüməsi və faydaları ilə açılır. Əzbər rejimində mətni söz-söz açaraq özünüzü yoxlayın, öyrəndiyinizi «Öyrəndim» ilə işarələyin.',
    statHadith: 'hədis', statAgreed: 'Buxari və Müslimdə', statLearned: 'öyrənilib',
    learn: 'Öyrəndim', learned: 'Öyrənilib', aboutEyebrow: 'Kitab haqqında', aboutTitle: 'Kitab, irəliləyiş və mənbələr',
    mapTitle: 'Hədislər xəritəsi', mapLead: 'Nömrəyə toxunun — hədis açılır. Yaşıl — öyrəndikləriniz (yalnız bu cihazda).', progress: 'Öyrənilib',
    chartTitle: 'Hədislər hansı toplulardandır', chartSub: 'ən-Nəvəvinin göstərdiyi mənbəyə görə',
    agreed: 'Buxari və Müslim', bukhari: 'Yalnız Buxari', muslim: 'Yalnız Müslim', other: 'Digər toplular', of: 'hədis',
    all: 'Hamısı', agreedS: 'Buxari və Müslim', bukhariS: 'Buxari', muslimS: 'Müslim', otherS: 'Digər', fLearned: 'Öyrənilənlər', fNot: 'Öyrənilməyənlər',
    filterLabel: 'Mənbəyə və irəliləyişə görə süzgəc', reset: 'Süzgəci sıfırla', random: 'Təsadüfi hədis', cont: 'Davam et', today: 'Günün hədisi', read: 'Oxu',
    gradeNote: 'Dərəcə qeydi', prev: 'Əvvəlki', next: 'Növbəti', share: 'Paylaş', memorize: 'Əzbər rejimi', memoAr: 'Ərəbcə mətn', memoTr: 'Tərcümə',
    memoLead: 'Gizli sözə toxunun və ya «Növbəti söz» düyməsini basın.', memoNext: 'Növbəti söz', memoAll: 'Hamısını göstər', memoHide: 'Yenidən gizlət',
    fsDown: 'Şrifti kiçilt', fsUp: 'Şrifti böyüt', keys: '← → — keçid, Esc — bağla', markLearned: 'Öyrəndim kimi işarələ',
    chartNote: 'Hesablama hər hədisin altındakı mənbə sətrindəndir. «Digər» — Tirmizi, Əbu Davud, İbn Macə, Darəqutni və s.' },
  en: { eyebrow: 'Hadith', title: 'An-Nawawi’s Forty Hadith', search: 'Search hadith...', clear: 'Clear search', source: 'Source', grade: 'Grade', benefits: 'Benefits', none: 'Nothing found.', open: 'Open', close: 'Close', sources: 'Sources', copy: 'Copy', copied: 'Copied',
    lead: '42 short hadiths that gather the foundations of the religion — with the Arabic text, a translation, the source and the benefits.',
    how: 'Tap a card to open the hadith with its Arabic text, translation and benefits. Test yourself word by word in memorise mode, and mark what you know with “Learned”.',
    statHadith: 'hadiths', statAgreed: 'in Bukhari and Muslim', statLearned: 'learned',
    learn: 'Learned', learned: 'Learned', aboutEyebrow: 'About the book', aboutTitle: 'The book, your progress and the sources',
    mapTitle: 'Map of the hadiths', mapLead: 'Tap a number to open the hadith. Green — the ones you have learned (on this device only).', progress: 'Learned',
    chartTitle: 'Which collections the hadiths come from', chartSub: 'by the source an-Nawawi cites',
    agreed: 'Bukhari and Muslim', bukhari: 'Bukhari only', muslim: 'Muslim only', other: 'Other collections', of: 'hadiths',
    all: 'All', agreedS: 'Bukhari & Muslim', bukhariS: 'Bukhari', muslimS: 'Muslim', otherS: 'Other', fLearned: 'Learned', fNot: 'Not learned',
    filterLabel: 'Filter by source and progress', reset: 'Reset filters', random: 'Random hadith', cont: 'Continue', today: 'Hadith of the day', read: 'Read',
    gradeNote: 'Grade note', prev: 'Previous', next: 'Next', share: 'Share', memorize: 'Memorise mode', memoAr: 'Arabic text', memoTr: 'Translation',
    memoLead: 'Tap a hidden word or press “Next word”.', memoNext: 'Next word', memoAll: 'Show all', memoHide: 'Hide again',
    fsDown: 'Smaller text', fsUp: 'Larger text', keys: '← → to move, Esc to close', markLearned: 'Mark as learned',
    chartNote: 'Counted from the source line under each hadith. “Other” — at-Tirmidhi, Abu Dawud, Ibn Majah, ad-Daraqutni etc.' },
  ru: { eyebrow: 'Хадисы', title: '40 хадисов ан-Навави', search: 'Поиск хадиса...', clear: 'Очистить поиск', source: 'Источник', grade: 'Степень', benefits: 'Польза', none: 'Ничего не найдено.', open: 'Открыть', close: 'Закрыть', sources: 'Источники', copy: 'Копировать', copied: 'Скопировано',
    lead: '42 кратких хадиса, собравших основы религии, — с арабским текстом, переводом, источником и пользой.',
    how: 'Нажмите на карточку — хадис откроется с арабским текстом, переводом и пользой. Проверяйте себя слово за словом в режиме заучивания и отмечайте выученное кнопкой «Выучено».',
    statHadith: 'хадиса', statAgreed: 'у Бухари и Муслима', statLearned: 'выучено',
    learn: 'Выучено', learned: 'Выучено', aboutEyebrow: 'О книге', aboutTitle: 'Книга, прогресс и источники',
    mapTitle: 'Карта хадисов', mapLead: 'Нажмите на номер — хадис откроется. Зелёные — выученные (только на этом устройстве).', progress: 'Выучено',
    chartTitle: 'Из каких сборников хадисы', chartSub: 'по источнику, который указал ан-Навави',
    agreed: 'Бухари и Муслим', bukhari: 'Только Бухари', muslim: 'Только Муслим', other: 'Другие сборники', of: 'хадисов',
    all: 'Все', agreedS: 'Бухари и Муслим', bukhariS: 'Бухари', muslimS: 'Муслим', otherS: 'Другие', fLearned: 'Выученные', fNot: 'Невыученные',
    filterLabel: 'Фильтр по источнику и прогрессу', reset: 'Сбросить фильтры', random: 'Случайный хадис', cont: 'Продолжить', today: 'Хадис дня', read: 'Читать',
    gradeNote: 'О степени', prev: 'Предыдущий', next: 'Следующий', share: 'Поделиться', memorize: 'Режим заучивания', memoAr: 'Арабский текст', memoTr: 'Перевод',
    memoLead: 'Нажмите на скрытое слово или на кнопку «Следующее слово».', memoNext: 'Следующее слово', memoAll: 'Показать всё', memoHide: 'Скрыть снова',
    fsDown: 'Уменьшить шрифт', fsUp: 'Увеличить шрифт', keys: '← → — переход между хадисами', markLearned: 'Отметить как выученный',
    chartNote: 'Подсчитано по строке источника под каждым хадисом. «Другие» — ат-Тирмизи, Абу Дауд, Ибн Маджа, ад-Даракутни и др.' },
  ar: { eyebrow: 'الحديث', title: 'الأربعون النووية', search: 'ابحث في الأحاديث...', clear: 'مسح البحث', source: 'التخريج', grade: 'الدرجة', benefits: 'من فوائد الحديث', none: 'لم يُعثر على شيء.', open: 'فتح', close: 'إغلاق', sources: 'المصادر', copy: 'نسخ', copied: 'تم النسخ',
    lead: 'اثنان وأربعون حديثًا جامعًا لأصول الدين، بنصها وتخريجها وفوائدها.',
    how: 'اضغط على البطاقة ليُفتح الحديث بنصه وتخريجه وفوائده، واختبر حفظك كلمةً كلمةً في وضع الحفظ، وعلِّم ما حفظته بزر «حفظته».',
    statHadith: 'حديثًا', statAgreed: 'في الصحيحين', statLearned: 'محفوظ',
    learn: 'حفظته', learned: 'محفوظ', aboutEyebrow: 'عن الكتاب', aboutTitle: 'الكتاب وتقدّمك والمصادر',
    mapTitle: 'خريطة الأحاديث', mapLead: 'اضغط على الرقم ليُفتح الحديث. الأخضر: ما حفظته (على هذا الجهاز فقط).', progress: 'المحفوظ',
    chartTitle: 'من أي كتب هذه الأحاديث', chartSub: 'بحسب تخريج النووي',
    agreed: 'البخاري ومسلم', bukhari: 'البخاري وحده', muslim: 'مسلم وحده', other: 'كتب أخرى', of: 'حديثًا',
    all: 'الكل', agreedS: 'البخاري ومسلم', bukhariS: 'البخاري', muslimS: 'مسلم', otherS: 'أخرى', fLearned: 'المحفوظة', fNot: 'غير المحفوظة',
    filterLabel: 'التصفية حسب التخريج والحفظ', reset: 'إلغاء التصفية', random: 'حديث عشوائي', cont: 'تابِع', today: 'حديث اليوم', read: 'اقرأ',
    gradeNote: 'ملاحظة في الدرجة', prev: 'السابق', next: 'التالي', share: 'مشاركة', memorize: 'وضع الحفظ', memoAr: 'النص العربي', memoTr: 'الترجمة',
    memoLead: 'اضغط على كلمة مخفية أو على زر «الكلمة التالية».', memoNext: 'الكلمة التالية', memoAll: 'إظهار الكل', memoHide: 'إخفاء من جديد',
    fsDown: 'تصغير الخط', fsUp: 'تكبير الخط', keys: '← → للتنقل بين الأحاديث', markLearned: 'علِّمه محفوظًا',
    chartNote: 'محسوب من سطر التخريج تحت كل حديث. «أخرى»: الترمذي وأبو داود وابن ماجه والدارقطني وغيرهم.' },
  tr: { eyebrow: 'Hadis', title: 'Nevevî’nin Kırk Hadisi', search: 'Hadis ara...', clear: 'Aramayı temizle', source: 'Kaynak', grade: 'Derecesi', benefits: 'Faydaları', none: 'Bir şey bulunamadı.', open: 'Aç', close: 'Kapat', sources: 'Kaynaklar', copy: 'Kopyala', copied: 'Kopyalandı',
    lead: 'Dinin esaslarını toplayan 42 kısa hadis — Arapça metin, tercüme, kaynak ve faydalarıyla.',
    how: 'Bir karta dokunun — hadis Arapça metni, tercümesi ve faydalarıyla açılır. Ezber modunda metni kelime kelime açarak kendinizi sınayın, öğrendiğinizi «Öğrendim» ile işaretleyin.',
    statHadith: 'hadis', statAgreed: 'Buhârî ve Müslim’de', statLearned: 'öğrenildi',
    learn: 'Öğrendim', learned: 'Öğrenildi', aboutEyebrow: 'Kitap hakkında', aboutTitle: 'Kitap, ilerleme ve kaynaklar',
    mapTitle: 'Hadis haritası', mapLead: 'Numaraya dokunun — hadis açılır. Yeşil — öğrendikleriniz (yalnızca bu cihazda).', progress: 'Öğrenildi',
    chartTitle: 'Hadisler hangi eserlerden', chartSub: 'Nevevî’nin gösterdiği kaynağa göre',
    agreed: 'Buhârî ve Müslim', bukhari: 'Yalnız Buhârî', muslim: 'Yalnız Müslim', other: 'Diğer eserler', of: 'hadis',
    all: 'Tümü', agreedS: 'Buhârî ve Müslim', bukhariS: 'Buhârî', muslimS: 'Müslim', otherS: 'Diğer', fLearned: 'Öğrenilenler', fNot: 'Öğrenilmeyenler',
    filterLabel: 'Kaynağa ve ilerlemeye göre filtre', reset: 'Filtreleri sıfırla', random: 'Rastgele hadis', cont: 'Devam et', today: 'Günün hadisi', read: 'Oku',
    gradeNote: 'Derece notu', prev: 'Önceki', next: 'Sonraki', share: 'Paylaş', memorize: 'Ezber modu', memoAr: 'Arapça metin', memoTr: 'Tercüme',
    memoLead: 'Gizli bir kelimeye dokunun veya «Sonraki kelime» düğmesine basın.', memoNext: 'Sonraki kelime', memoAll: 'Tümünü göster', memoHide: 'Yeniden gizle',
    fsDown: 'Yazıyı küçült', fsUp: 'Yazıyı büyüt', keys: '← → geçiş, Esc kapat', markLearned: 'Öğrenildi olarak işaretle',
    chartNote: 'Her hadisin altındaki kaynak satırından sayıldı. «Diğer» — Tirmizî, Ebû Dâvûd, İbn Mâce, Dârekutnî vb.' },
}

// Gündə bir hədis planı (utils/nawawiPlan.js) — "Günün hədisi" kartının içində
const PLAN_T = {
  az: { start: 'Gündə bir hədis oxu', note: 'Hər gün sıradakı bir hədis. Buraxdığınız gün heç nəyi silmir.', resume: 'Planı davam etdir', badge: 'Bugünkü hədis', count: (n, t) => `Oxunub: ${n} / ${t}`, gap: 'Xoş gəldiniz. Qaldığınız hədisdən davam edin — heç nə itməyib.',
    mark: 'Bugünkünü oxudum', marked: 'Bugünkü oxundu', done: 'Bugünkü hədis oxundu. Növbəti hədis sabah burada olacaq.', all: 'Bütün hədisləri oxudunuz. İndi onları təkrar edə bilərsiniz.', review: 'Oxuduqlarını təkrar et', again: 'Yenidən başla', stop: 'Planı dayandır' },
  en: { start: 'Read one hadith a day', note: 'The next hadith in order, one each day. A missed day erases nothing.', resume: 'Resume the plan', badge: 'Today’s hadith', count: (n, t) => `Read: ${n} of ${t}`, gap: 'Welcome back. Carry on from the hadith you stopped at — nothing is lost.',
    mark: 'I have read today’s', marked: 'Today’s is read', done: 'Today’s hadith is read. The next one will be here tomorrow.', all: 'You have read all the hadiths. You can now review them.', review: 'Review what I have read', again: 'Start again', stop: 'Stop the plan' },
  ru: { start: 'Читать по хадису в день', note: 'Каждый день — следующий хадис по порядку. Пропущенный день ничего не стирает.', resume: 'Продолжить план', badge: 'Хадис на сегодня', count: (n, t) => `Прочитано: ${n} из ${t}`, gap: 'С возвращением. Продолжайте с хадиса, на котором остановились, — ничего не потеряно.',
    mark: 'Сегодняшний прочитан', marked: 'Сегодня прочитано', done: 'Сегодняшний хадис прочитан. Следующий появится здесь завтра.', all: 'Вы прочитали все хадисы. Теперь их можно повторить.', review: 'Повторить прочитанные', again: 'Начать заново', stop: 'Остановить план' },
  ar: { start: 'اقرأ حديثًا كل يوم', note: 'حديث واحد كل يوم بالترتيب. واليوم الذي يفوتك لا يمحو شيئًا.', resume: 'تابع الخطة', badge: 'حديثك اليوم', count: (n, t) => `المقروء: ${n} من ${t}`, gap: 'أهلًا بعودتك. تابع من الحديث الذي وقفت عنده، فلم يضع شيء.',
    mark: 'قرأت حديث اليوم', marked: 'قُرئ حديث اليوم', done: 'قرأت حديث اليوم. سيكون الحديث التالي هنا غدًا.', all: 'قرأت الأحاديث كلها. يمكنك الآن مراجعتها.', review: 'راجع ما قرأته', again: 'ابدأ من جديد', stop: 'أوقف الخطة' },
  tr: { start: 'Günde bir hadis oku', note: 'Her gün sıradaki bir hadis. Kaçırdığınız gün hiçbir şeyi silmez.', resume: 'Plana devam et', badge: 'Bugünkü hadis', count: (n, t) => `Okunan: ${n} / ${t}`, gap: 'Tekrar hoş geldiniz. Kaldığınız hadisten devam edin — hiçbir şey kaybolmadı.',
    mark: 'Bugünküyü okudum', marked: 'Bugünkü okundu', done: 'Bugünkü hadis okundu. Sıradaki hadis yarın burada olacak.', all: 'Bütün hadisleri okudunuz. Şimdi onları tekrar edebilirsiniz.', review: 'Okuduklarımı tekrar et', again: 'Yeniden başla', stop: 'Planı durdur' },
}

const pick = (o, lang) => (o && (pickUi(o, lang, 'en'))) || ''
// HadeethEnc mətni (başlıq, tərcümə, faydalar, dərəcə): yalnız ÖZ dili. 2026-12-24 (sahibin qərarı): tərcüməsi
// olmayan hədis səhifədə ümumiyyətlə göstərilmir (utils/nawawiShown) — əlavə dildə (siteLang) heç biri, ingiliscəyə
// düşülmür; ərəbcədə hamısı. Nömrə Nəvəvinin öz nömrəsidir; saylar, süzgəclər, xəritə, qrafiklər — göstərilənlərə görə.
const HE_LANGS = ['az', 'en', 'ru', 'tr', 'ar']
const heLang = (lang) => (HE_LANGS.includes(lang) ? lang : 'en')
const heOf = (o, lang) => (o && o[heLang(lang)]) || ''
const titleOf = (h, lang) => heOf(h.title, lang) || h.title?.ar || ''
// Bu dildə HadeethEnc başlığı/tərcüməsi yoxdursa ərəbcə göstərilir — ərəb şrifti, lang/dir ilə (tərcümə yazılmır)
const titleIsAr = (h, lang) => lang !== 'ar' && !heOf(h.title, lang) && !!h.title?.ar
const arProps = (on) => (on ? { lang: 'ar', dir: 'rtl' } : {})
const HARAKAT = /[ً-ْٰـ]/g
const norm = (s, lang) => String(s || '').replace(HARAKAT, '').toLocaleLowerCase(lang)

// Mənbə qrupu — data-dakı ingiliscə "src" sətrinin əvvəlinə görə
function srcGroup(h) {
  const s = String(h.src?.en || '')
  if (s.startsWith('al-Bukhari')) return /Muslim \d/.test(s) ? 'agreed' : 'bukhari'
  if (s.startsWith('Muslim')) return 'muslim'
  return 'other'
}
const groupCounts = (list) => list.reduce((acc, h) => { const g = srcGroup(h); acc[g] = (acc[g] || 0) + 1; return acc }, {})

// v5.9: hər hədisin mənbə sətrində (src.en) adı çəkilən kitablar — bir hədis bir neçə kitabda ola bilər
const CITE_RE = {
  bukhari: /al-Bukhari/, muslim: /\bMuslim\b/, tirmidhi: /at-Tirmidhi/, abudawud: /Abu Dawud/, nasai: /an-Nasa/,
  ibnmajah: /Ibn Majah/, ahmad: /\bAhmad\b/, daraqutni: /ad-Daraqutni/, bayhaqi: /al-Bayhaqi/, malik: /\bMalik\b/, darimi: /ad-Darimi/,
}
const CITE_NAME = {
  az: { bukhari: 'Buxari', muslim: 'Müslim', tirmidhi: 'Tirmizi', abudawud: 'Əbu Davud', nasai: 'Nəsai', ibnmajah: 'İbn Macə', ahmad: 'Əhməd', daraqutni: 'Darəqutni', bayhaqi: 'Beyhəqi', malik: 'Malik', darimi: 'Darimi',
    title: 'Hansı kitablarda var', sub: 'mənbə sətrində adı çəkilən kitablar; bir hədis bir neçə kitabda ola bilər', book: 'Kitab', n: 'Hədis' },
  en: { bukhari: 'al-Bukhari', muslim: 'Muslim', tirmidhi: 'at-Tirmidhi', abudawud: 'Abu Dawud', nasai: 'an-Nasa’i', ibnmajah: 'Ibn Majah', ahmad: 'Ahmad', daraqutni: 'ad-Daraqutni', bayhaqi: 'al-Bayhaqi', malik: 'Malik', darimi: 'ad-Darimi',
    title: 'Which books contain them', sub: 'books named in the source line; one hadith can be in several books', book: 'Book', n: 'Hadiths' },
  ru: { bukhari: 'аль-Бухари', muslim: 'Муслим', tirmidhi: 'ат-Тирмизи', abudawud: 'Абу Дауд', nasai: 'ан-Насаи', ibnmajah: 'Ибн Маджа', ahmad: 'Ахмад', daraqutni: 'ад-Даракутни', bayhaqi: 'аль-Байхаки', malik: 'Малик', darimi: 'ад-Дарими',
    title: 'В каких книгах они есть', sub: 'книги, названные в строке источника; один хадис может быть в нескольких книгах', book: 'Книга', n: 'Хадисы' },
  ar: { bukhari: 'البخاري', muslim: 'مسلم', tirmidhi: 'الترمذي', abudawud: 'أبو داود', nasai: 'النسائي', ibnmajah: 'ابن ماجه', ahmad: 'أحمد', daraqutni: 'الدارقطني', bayhaqi: 'البيهقي', malik: 'مالك', darimi: 'الدارمي',
    title: 'في أي الكتب توجد', sub: 'الكتب المذكورة في سطر المصدر؛ قد يكون الحديث في أكثر من كتاب', book: 'الكتاب', n: 'الأحاديث' },
  tr: { bukhari: 'Buhârî', muslim: 'Müslim', tirmidhi: 'Tirmizî', abudawud: 'Ebû Dâvûd', nasai: 'Nesâî', ibnmajah: 'İbn Mâce', ahmad: 'Ahmed', daraqutni: 'Dârekutnî', bayhaqi: 'Beyhakî', malik: 'Mâlik', darimi: 'Dârimî',
    title: 'Hangi eserlerde var', sub: 'kaynak satırında adı geçen eserler; bir hadis birkaç eserde olabilir', book: 'Eser', n: 'Hadis' },
}
const citesOf = (list) => Object.entries(citeCounts(list.map(h => String(h.src?.en || '')), CITE_RE))
  .filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])

// Kartdakı qısa önizləmə: tərcümədə Peyğəmbərin ﷺ sözü dırnaqla başlayırsa
// ravi zəncirini keçib oradan göstər (mətn dəyişmir, yalnız kəsilir)
function previewText(h, lang) {
  if (lang === 'ar') return h.ar
  const t = heOf(h.text, lang)
  if (!t) return h.ar
  const i = t.indexOf('“')
  return i > 0 && i < t.length * 0.6 ? t.slice(i) : t
}
// "Digər" qrupunda çip üçün mənbənin ilk hissəsi (";"-dən əvvəl)
const shortSrc = (h, lang) => pick(h.src, lang).split(/[;.]/)[0].trim()

const LEARN_KEY = 'nawawi40_learned_v1'
const LAST_KEY = 'nawawi40_last_v1'
const FS_KEY = 'nawawi40_fs_v1'
function readLearned() {
  const v = readJSON(LEARN_KEY, [])
  return Array.isArray(v) ? v.filter(Number.isInteger) : []
}
const FILTERS = ['all', 'agreed', 'bukhari', 'muslim', 'other', 'learned', 'notLearned']
const FS_STEPS = [0.9, 1, 1.12, 1.25, 1.4]

export default function Nawawi40Page() {
  const { lang, siteLang } = useLang()
  // Bu dildə göstərilən hədislər (saytın real dili — əlavə dildə lang interfeys dilidir)
  const NW = useMemo(() => nawawiShown(NAWAWI_40, siteLang || lang), [siteLang, lang])
  const BY_N = useMemo(() => new Map(NW.map(h => [h.n, h])), [NW])
  const GROUP_COUNTS = useMemo(() => groupCounts(NW), [NW])
  const CITES = useMemo(() => citesOf(NW), [NW])
  const location = useLocation()
  const L = pickUi(LABELS, lang, 'en')
  const cn = pickUi(CITE_NAME, lang, 'en')
  const isAr = lang === 'ar'
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [cur, setCur] = useState(null)          // açıq hədisin nömrəsi (oxu pəncərəsi)
  const [from, setFrom] = useState(null)        // pəncərə hansı kartdan açılıb (morph)
  const morph = useMorphId(from == null ? null : `nw-${from}`)
  const morphOn = useMorphId(0) != null      // telefonda / hərəkət azaldılıbsa morph yox
  const cardV = useMemo(() => variantFor('fadeUp'), [])
  const openCard = (n) => { setFrom(n); setCur(n) }
  const [copied, setCopied] = useState('')      // 'text' | 'share'
  const [memo, setMemo] = useState(false)
  const [memoTarget, setMemoTarget] = useState('ar')
  const [fs, setFs] = useState(() => { const v = readJSON(FS_KEY, 1); return Number.isInteger(v) && v >= 0 && v < FS_STEPS.length ? v : 1 })
  const [last, setLast] = useState(() => { const v = readJSON(LAST_KEY, 0); return Number.isInteger(v) ? v : 0 })
  const [learned, setLearned] = useState(readLearned)
  const learnedSet = useMemo(() => new Set(learned), [learned])
  // Gündə bir hədis: vəziyyət mount-dan sonra oxunur (null — ilk render, prerender ilə eyni)
  const P = pickUi(PLAN_T, lang, 'en')
  const [plan, setPlan] = useState(null)
  const [reviewing, setReviewing] = useState(false)
  useEffect(() => { setPlan(readPlan()) }, [])
  const pv = useMemo(() => (plan ? planView(plan, NW.map(h => h.n)) : null), [plan, NW])
  const savePlan = (p) => { setPlan(p); writePlan(p) }
  const planOn = !!pv?.active
  const planH = planOn ? BY_N.get(pv.today ?? pv.next) : null
  const today = planH || (NW.length ? NW[dayIndex(NW.length)] : null)
  const reviewItems = useMemo(() => (pv ? pv.read.map(n => BY_N.get(n)).map(x => ({ id: `nw${x.n}`, text: heOf(x.text, lang), source: pick(x.src, lang), ar: x.ar })) : []), [pv, BY_N, lang])

  // #h-12 → 12-ci hədisin oxu pəncərəsi açılır. Hash cari girişdən götürülür
  // (bağlananda Geri ilə dönülən giriş hash-siz qalır), pəncərə açıq ikən
  // ünvanda yenidən yazılır — paylaşılan keçidlər işləməyə davam edir.
  useEffect(() => {
    const m = /^#h-(\d+)$/.exec(location.hash || '')
    if (!m || !BY_N.has(Number(m[1]))) return
    const n = Number(m[1])
    try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search) } catch { /* */ }
    requestAnimationFrame(() => document.getElementById(`h-${n}`)?.scrollIntoView({ block: 'center' }))
    setCur(n)
  }, [location.hash, BY_N])

  // Açıq hədis → ünvanda #h-N (Geri girişi ReaderDialog-da qoyulur — ondan sonra)
  useEffect(() => {
    if (cur == null) return
    try { window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#h-${cur}`) } catch { /* */ }
    writeJSON(LAST_KEY, cur)
    setLast(cur)
  }, [cur])

  const close = useCallback(() => {
    setCur(null)
    setFrom(null)
    setMemo(false)
    try {
      if (/^#h-\d+$/.test(window.location.hash)) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    } catch { /* */ }
  }, [])

  const searched = useMemo(() => {
    const s = norm(q.trim(), lang)
    if (!s) return NW
    return NW.filter(h => String(h.n) === s || [titleOf(h, lang), h.ar, heOf(h.text, lang), pick(h.src, lang)].some(v => norm(v, lang).includes(s)))
  }, [q, lang, NW])
  const matches = useCallback((h, f) => {
    if (f === 'all') return true
    if (f === 'learned') return learnedSet.has(h.n)
    if (f === 'notLearned') return !learnedSet.has(h.n)
    return srcGroup(h) === f
  }, [learnedSet])
  const list = useMemo(() => searched.filter(h => matches(h, filter)), [searched, filter, matches])
  const counts = useMemo(() => Object.fromEntries(FILTERS.map(f => [f, searched.filter(h => matches(h, f)).length])), [searched, matches])

  const toggleLearned = useCallback((n) => setLearned(prev => {
    const next = prev.includes(n) ? prev.filter(x => x !== n) : [...prev, n].sort((a, b) => a - b)
    writeJSON(LEARN_KEY, next)
    return next
  }), [])

  // Əvvəlki/növbəti — açıq hədis cari süzgəcdədirsə onun içində, yoxsa bütün kitabda
  // Yalnız göstərilən hədislər arasında (gizlənənlər keçilir)
  const nav = cur != null && list.some(h => h.n === cur) ? list : NW
  const idx = nav.findIndex(h => h.n === cur)
  const go = (d) => { const h = nav[idx + d]; if (h) { setCur(h.n); setCopied('') } }
  const random = () => {
    const pool = (list.length ? list : NW).filter(h => h.n !== cur)
    const h = pool[Math.floor(Math.random() * pool.length)] || NW[0]
    if (h) setCur(h.n)
  }
  const flash = (k) => { setCopied(k); setTimeout(() => setCopied(c => (c === k ? '' : c)), 1800) }
  const h = cur != null ? BY_N.get(cur) : null
  const shareUrl = h ? `${window.location.origin}${window.location.pathname}#h-${h.n}` : ''
  const copy = async () => {
    if (!h) return
    if (await copyText([h.ar, !isAr && heOf(h.text, lang), `— ${pick(h.src, lang)}`, shareUrl].filter(Boolean).join('\n\n'))) flash('text')
  }
  const share = async () => {
    if (!h) return
    const r = await shareOrCopy({ title: `${L.title} — ${h.n}. ${titleOf(h, lang)}`, text: `${titleOf(h, lang)}\n\n${h.ar}`, url: shareUrl })
    if (r === 'copied') flash('share')
  }
  const setFont = (d) => setFs(v => { const n = Math.min(FS_STEPS.length - 1, Math.max(0, v + d)); writeJSON(FS_KEY, n); return n })

  const learnedCount = NW.filter(x => learnedSet.has(x.n)).length
  const groupLabel = (x) => {
    const g = srcGroup(x)
    return g === 'other' ? shortSrc(x, lang) : L[`${g}S`]
  }
  const fLabel = { all: L.all, agreed: L.agreedS, bukhari: L.bukhariS, muslim: L.muslimS, other: L.otherS, learned: L.fLearned, notLearned: L.fNot }
  const resetAll = () => { setQ(''); setFilter('all') }
  const lastH = last ? BY_N.get(last) : null
  // Bu dildə tərcüməsi olan heç bir hədis yoxdur (əlavə dil) — siyahı, günün hədisi, xəritə və qrafiklər yoxdur
  const empty = NW.length === 0
  const E = pickUi(EMPTY_T, lang, 'en')

  return (
    <ExpandableGroup id="nw-xc">
    <div className="nw-page">
      <header className={`ui-page-hero${empty ? '' : ' ui-page-hero--split'} nw-hero`}>
        <HeroOrnament />
        <div className="ui-pattern ui-pattern--fade" aria-hidden="true"></div>
        <div className="ui-container">
          <div className="ui-page-hero__text">
            <span className="ui-eyebrow">{L.eyebrow}</span>
            <h1 className="ui-display">{L.title}</h1>
            {!isAr && <p className="nw-hero__ar ui-arabic" lang="ar" dir="rtl" aria-hidden="true">الأربعون النووية</p>}
            {empty ? (<>
              <p className="ui-lead" data-testid="nw-none-lang">{E.lead}</p>
              <div className="ui-page-hero__actions">
                <a className="ui-btn ui-btn--primary" href="/en/nawawi40" hrefLang="en" lang="en">Read in English</a>
                <a className="ui-btn ui-btn--secondary" href="/ar/nawawi40" hrefLang="ar" lang="ar">اقرأ بالعربية</a>
              </div>
            </>) : (<>
              <p className="ui-lead">{L.lead}</p>
              <p className="ui-page-hero__how"><Icon name="info" size={16} /> {L.how}</p>
            </>)}
          </div>
          {/* Sağda: irəliləyiş halqası + açar rəqəmlər + davam et (kart) */}
          {!empty && <div className="ui-page-hero__aside">
            <div className="ui-card nw-hero__card">
              <ProgressRing value={learnedCount} max={NW.length} size={88} thickness={9}
                label={L.progress} sub={`⁦${learnedCount} / ${NW.length}⁩`} />
              <ul className="ui-page-hero__stats nw-hero__stats">
                <li><b className="ui-num"><NumberTicker value={NW.length} lang={lang} /></b><span>{L.statHadith}</span></li>
                <li><b className="ui-num"><NumberTicker value={GROUP_COUNTS.agreed || 0} lang={lang} delay={0.08} /></b><span>{L.statAgreed}</span></li>
              </ul>
              <div className="nw-hero__actions">
                {lastH && (
                  <button type="button" className="ui-btn ui-btn--primary ui-btn--sm nw-hero__btn" onClick={() => setCur(lastH.n)}>
                    <Icon name="play" className="ui-btn__icon ui-flip-rtl" /> {L.cont} · <span className="ui-num">{lastH.n}</span>
                  </button>
                )}
                <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm nw-hero__btn" onClick={random}>
                  <Icon name="sparkle" className="ui-btn__icon" /> {L.random}
                </button>
              </div>
            </div>
          </div>}
        </div>
      </header>

      {!empty && <div className="ui-section ui-section--tight">
        <div className="ui-container nw-layout nw-layout--list">
          {/* Günün hədisi — tarixə görə sabit seçim (göstərilən hədislərdən) */}
          <article className="ui-card nw-today" aria-labelledby="nw-today-h">
            <div className="nw-today__meta">
              <span className="ui-badge ui-badge--accent"><Icon name="sun" size={13} /> {planH ? P.badge : L.today}</span>
              <span className="nw-today__n ui-num">№ {today.n}</span>
            </div>
            <TextEffect as="h2" id="nw-today-h" className={`nw-today__title${titleIsAr(today, lang) ? ' ui-arabic nw-ar-title' : ''}`} preset="blur" {...arProps(titleIsAr(today, lang))}>{titleOf(today, lang)}</TextEffect>
            <p className="nw-today__ar ui-arabic" lang="ar" dir="rtl">{today.ar}</p>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm nw-today__btn" onClick={() => setCur(today.n)}>
              {L.read} <Icon name="chevron" className="ui-btn__icon ui-flip-rtl" />
            </button>
            {/* Gündə bir hədis: ayrıca blok yox — kartın son sətri */}
            <div className="nw-plan" data-testid="nw-plan">
              {!planOn ? (
                <>
                  <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => savePlan(startPlan(plan || readPlan(), pv?.next == null))}>
                    <Icon name="calendar" className="ui-btn__icon" /> {pv?.count && pv.next != null ? P.resume : P.start}
                  </button>
                  <p className="nw-plan__note">{P.note}</p>
                </>
              ) : (
                <>
                  <p className="nw-plan__count ui-num">{P.count(pv.count, pv.total)}</p>
                  <p className="nw-plan__note" role="status">{pv.next == null ? P.all : pv.today ? P.done : pv.gap ? P.gap : P.note}</p>
                  <div className="nw-plan__btns">
                    {pv.count > 0 && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => setReviewing(true)}><Icon name="refresh" className="ui-btn__icon" /> {P.review}</button>}
                    <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => savePlan(pv.next == null ? startPlan(plan, true) : stopPlan(plan))}>{pv.next == null ? P.again : P.stop}</button>
                  </div>
                </>
              )}
            </div>
          </article>

          <div className="nw-toolbar">
            <div className="nw-toolbar__row">
              <div className="nw-search">
                <Icon name="search" size={19} className="nw-search__icon" />
                <input className="ui-input nw-search__input" type="search" aria-label={L.search} placeholder={L.search}
                  enterKeyHint="search" value={q} onChange={e => setQ(e.target.value)} />
                {q && (
                  <button type="button" className="ui-icon-btn nw-search__clear" onClick={() => setQ('')} aria-label={L.clear} title={L.clear}>
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
              <span className="nw-toolbar__count ui-num" aria-live="polite">{list.length} {L.statHadith}</span>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm nw-toolbar__btn" onClick={random}>
                <Icon name="sparkle" className="ui-btn__icon" /> {L.random}
              </button>
            </div>
            <div className="nw-filters" role="group" aria-label={L.filterLabel}>
              {FILTERS.map(f => (
                <button key={f} type="button" className={`ui-chip nw-chip nw-chip--${f}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {(f === 'learned') && <Icon name="check" size={14} />}
                  {fLabel[f]} <span className="nw-chip__n ui-num">{counts[f]}</span>
                </button>
              ))}
            </div>
          </div>

          {list.length === 0 ? (
            <div className="ui-card ui-empty nw-empty" role="status">
              <Icon name="search" />
              <strong>{L.none}</strong>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={resetAll}>
                <Icon name="refresh" className="ui-btn__icon" /> {L.reset}
              </button>
            </div>
          ) : (
            <Stagger as="ol" className="nw-grid" key={filter} step={0.04}>
              {list.map(x => {
                const isLearned = learnedSet.has(x.n)
                const g = srcGroup(x)
                return (
                  <m.li variants={cardV} layoutId={morphOn ? morphId(`nw-${x.n}`) : undefined} transition={SPRING.soft} data-wow-off="" key={x.n} id={`h-${x.n}`} className={`ui-card nw-card${isLearned ? ' is-learned' : ''}${cur === x.n ? ' is-current' : ''}`}>
                    <div className="nw-card__top">
                      <span className="nw-card__n ui-num" aria-hidden="true">{x.n}</span>
                      <span className={`ui-badge nw-src nw-src--${g}`} title={pick(x.src, lang)}>{groupLabel(x)}</span>
                      <button type="button" className={`nw-card__learn${isLearned ? ' is-on' : ''}`} aria-pressed={isLearned}
                        onClick={() => toggleLearned(x.n)} aria-label={`${L.markLearned}: ${x.n}. ${titleOf(x, lang)}`} title={isLearned ? L.learned : L.markLearned}>
                        <Icon name="check" size={16} />
                      </button>
                    </div>
                    <h3 className="nw-card__title">
                      <button type="button" className="nw-card__open" onClick={() => openCard(x.n)}>
                        <span className="ui-sr-only">{x.n}. </span>{titleIsAr(x, lang)
                          ? <span className="ui-arabic nw-ar-title" lang="ar" dir="rtl">{titleOf(x, lang)}</span>
                          : titleOf(x, lang)}
                      </button>
                    </h3>
                    {/* Önizləmə: ərəbcədə — ərəb mətni, qalan dillərdə — tərcümə (tərcüməsiz hədis siyahıda yoxdur) */}
                    <p className={`nw-card__preview${isAr ? ' ui-arabic' : ''}`} {...arProps(isAr)}>{previewText(x, lang)}</p>
                    <div className="nw-card__foot">
                      {x.grade?.ar && x.grade.ar !== 'صحيح' && <span className="ui-badge ui-badge--accent nw-card__grade"><Icon name="info" size={12} /> {L.gradeNote}</span>}
                      {isLearned && <span className="ui-badge ui-badge--brand"><Icon name="check" size={12} /> {L.learned}</span>}
                      <span className="nw-card__read" aria-hidden="true">{L.read} <Icon name="chevron" size={14} className="ui-flip-rtl" /></span>
                    </div>
                  </m.li>
                )
              })}
            </Stagger>
          )}
        </div>
      </div>}

      <section className="ui-section ui-section--alt nw-about" aria-labelledby="nw-about-h">
        <div className="ui-container nw-layout nw-layout--wide">
          <div className="ui-section-head" data-reveal>
            <span className="ui-eyebrow">{L.aboutEyebrow}</span>
            <h2 id="nw-about-h" className="ui-title ui-title--sm">{L.aboutTitle}</h2>
            <p className="nw-about__intro">{pick(NAWAWI_INTRO, lang)}</p>
          </div>

          {!empty && <div className="nw-about__grid">
            <div className="ui-card nw-map">
              <div className="nw-map__head">
                <ProgressRing value={learnedCount} max={NW.length} size={64} thickness={7}
                  label={L.progress} sub={`⁦${learnedCount} / ${NW.length}⁩`} />
              </div>
              <h3 className="nw-map__title">{L.mapTitle}</h3>
              <p className="nw-map__lead">{L.mapLead}</p>
              <ol className="nw-map__grid" data-reveal="fade">
                {NW.map((x, i) => (
                  <li key={x.n} style={{ '--i': i }}>
                    <button type="button" className={`nw-map__cell ui-num${learnedSet.has(x.n) ? ' is-learned' : ''}`}
                      onClick={() => setCur(x.n)} title={titleOf(x, lang)}
                      aria-label={`${x.n}. ${titleOf(x, lang)}${learnedSet.has(x.n) ? ` — ${L.learned}` : ''}`}>
                      {x.n}
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="nw-charts">
            <ChartFigure className="nw-chart" title={L.chartTitle} sub={L.chartSub} note={L.chartNote}>
              <SegmentBreakdown label={L.chartTitle} lang={lang} format={(v) => `${v} ${L.of}`}
                items={[
                  { key: 'agreed', label: L.agreed, value: GROUP_COUNTS.agreed || 0, tone: 1 },
                  { key: 'bukhari', label: L.bukhari, value: GROUP_COUNTS.bukhari || 0, tone: 2 },
                  { key: 'muslim', label: L.muslim, value: GROUP_COUNTS.muslim || 0, tone: 3 },
                  { key: 'other', label: L.other, value: GROUP_COUNTS.other || 0, tone: 'muted' },
                ]} />
            </ChartFigure>
            <ChartFigure className="nw-chart" title={cn.title} sub={cn.sub}>
              <MiniTable caption={cn.title} rows={CITES.map(([k, v]) => ({ key: k, v }))} columns={[
                { key: 'key', label: cn.book, render: r => cn[r.key] },
                { key: 'v', label: cn.n, render: r => (
                  <InlineBar value={r.v} max={NW.length} tone={r.key === 'bukhari' || r.key === 'muslim' ? 1 : 3}
                    label={`${cn[r.key]}: ${r.v} / ${NW.length}`} format={(v) => `${v} / ${NW.length}`} lang={lang} />
                ) },
              ]} />
            </ChartFigure>
            </div>
          </div>}

          {NAWAWI_SOURCES?.length > 0 && (
            <div className="nw-sources" aria-labelledby="nw-sources-h">
              <h3 id="nw-sources-h" className="nw-sources__title">{L.sources}</h3>
              <ul>
                {NAWAWI_SOURCES.map((s, i) => (
                  <li key={i}>
                    <Icon name={s.url ? 'external' : 'books'} size={15} />
                    {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" dir="auto" lang={guessLang(s.label)}>{s.label}</a> : <span dir="auto" lang={guessLang(s.label)}>{s.label}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Oxu pəncərəsi — ərəbcə mətn, tərcümə, mənbə, dərəcə, faydalar */}
      <ReaderDialog
        open={!!h}
        onClose={close}
        onPrev={idx > 0 ? () => go(-1) : undefined}
        onNext={idx >= 0 && idx < nav.length - 1 ? () => go(1) : undefined}
        labelledBy="nw-reader-title"
        position={idx >= 0 ? `${idx + 1} / ${nav.length}` : null}
        contentKey={cur}
        layoutId={morph}
        className="nw-reader"
        labels={{ close: L.close, prev: L.prev, next: L.next }}
        head={h && (
          <>
            <span className="nw-card__n nw-card__n--solid ui-num">{h.n}</span>
            <span className={`ui-badge nw-src nw-src--${srcGroup(h)}`}>{groupLabel(h)}</span>
            {learnedSet.has(h.n) && <span className="ui-badge ui-badge--brand"><Icon name="check" size={12} /> {L.learned}</span>}
          </>
        )}
        footer={h && (
          <>
            {planOn && h.n === (pv.today ?? pv.next) && (
              <button type="button" className={`ui-btn ui-btn--sm ${pv.today ? 'ui-btn--secondary' : 'ui-btn--primary'}`} aria-pressed={pv.today === h.n} onClick={() => savePlan(togglePlan(plan, h.n))} data-testid="nw-plan-mark">
                <Icon name={pv.today ? 'check' : 'calendar'} className="ui-btn__icon" /> {pv.today ? P.marked : P.mark}
              </button>
            )}
            <button type="button" className={`ui-btn ui-btn--sm ${learnedSet.has(h.n) ? 'ui-btn--primary' : 'ui-btn--secondary'} nw-learn-btn`}
              aria-pressed={learnedSet.has(h.n)} onClick={() => toggleLearned(h.n)}>
              <Icon name="check" className="ui-btn__icon" /> {L.learn}
            </button>
          </>
        )}
      >
        {h && (
          <div className="nw-read" style={{ '--nw-fs': FS_STEPS[fs] }}>
            <h2 id="nw-reader-title" className={`nw-read__title${titleIsAr(h, lang) ? ' ui-arabic nw-ar-title' : ''}`} {...arProps(titleIsAr(h, lang))}>{titleOf(h, lang)}</h2>
            <div className="nw-read__tools">
              <button type="button" className={`ui-chip nw-read__memo`} aria-pressed={memo} onClick={() => setMemo(m => !m)}>
                <Icon name="eye" size={15} /> {L.memorize}
              </button>
              {memo && !isAr && (
                <div className="ui-segmented nw-read__seg" role="radiogroup" aria-label={L.memorize}>
                  <button type="button" role="radio" aria-checked={memoTarget === 'ar'} onClick={() => setMemoTarget('ar')}>{L.memoAr}</button>
                  <button type="button" role="radio" aria-checked={memoTarget === 'tr'} onClick={() => setMemoTarget('tr')}>{L.memoTr}</button>
                </div>
              )}
              <span className="nw-read__spacer" />
              <div className="nw-read__fs" role="group" aria-label={`${L.fsDown} / ${L.fsUp}`}>
                <button type="button" className="ui-icon-btn" onClick={() => setFont(-1)} disabled={fs === 0} aria-label={L.fsDown} title={L.fsDown}>
                  <span aria-hidden="true" className="nw-read__a nw-read__a--sm">A</span>
                </button>
                <button type="button" className="ui-icon-btn" onClick={() => setFont(1)} disabled={fs === FS_STEPS.length - 1} aria-label={L.fsUp} title={L.fsUp}>
                  <span aria-hidden="true" className="nw-read__a">A</span>
                </button>
              </div>
            </div>
            {memo && <p className="nw-read__hint"><Icon name="info" size={14} /> {L.memoLead}</p>}

            {memo && (isAr || memoTarget === 'ar')
              ? <MemorizeText text={h.ar} lang="ar" dir="rtl" className="nw-read__ar ui-arabic" labels={{ next: L.memoNext, all: L.memoAll, hide: L.memoHide }} />
              : <p className="nw-read__ar ui-arabic" lang="ar" dir="rtl">{h.ar}</p>}
            {!isAr && (memo && memoTarget === 'tr' && heOf(h.text, lang)
              ? <MemorizeText text={heOf(h.text, lang)} className="nw-read__text" labels={{ next: L.memoNext, all: L.memoAll, hide: L.memoHide }} />
              : heOf(h.text, lang) && <p className="nw-read__text">{heOf(h.text, lang)}</p>)}
            {!isAr && heOf(h.text, lang) && <HeCredit lang={lang} trLang={heLang(lang)} id={h.he} className="nw-read__credit" />}

            <p className="nw-read__src"><Icon name="books" size={15} /> <span><strong>{L.source}:</strong> <cite>{pick(h.src, lang)}</cite></span></p>
            {heOf(h.grade, lang) && <p className="nw-read__grade"><Icon name="info" size={15} /> <span><strong>{L.grade}:</strong> {heOf(h.grade, lang)}</span></p>}
            {heOf(h.benefits, lang).length > 0 && (
              <div className="nw-read__benefits">
                <h3 className="nw-read__btitle"><Icon name="bulb" size={15} /> {L.benefits}</h3>
                <ul>{heOf(h.benefits, lang).map((b, i) => <li key={i}>{b}</li>)}</ul>
              </div>
            )}
            <div className="nw-read__actions">
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={copy}>
                <Icon name={copied === 'text' ? 'check' : 'copy'} className="ui-btn__icon" /> {copied === 'text' ? L.copied : L.copy}
              </button>
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={share}>
                <Icon name={copied === 'share' ? 'check' : 'share'} className="ui-btn__icon" /> {copied === 'share' ? L.copied : L.share}
              </button>
              <span className="nw-read__spacer" />
              <ReportErrorButton refText={`${L.title} №${h.n}`} kind="translation" />
            </div>
            <p className="nw-read__keys" aria-hidden="true">{L.keys}</p>
          </div>
        )}
      </ReaderDialog>
      {reviewing && <HadithMemorize open onClose={() => setReviewing(false)} items={reviewItems} lang={lang} />}
    </div>
    </ExpandableGroup>
  )
}
