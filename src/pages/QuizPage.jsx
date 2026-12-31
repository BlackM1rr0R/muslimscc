import { useState, useMemo, useEffect, useRef } from 'react'
import { useLang } from '../contexts/LangContext'
import HeroOrnament from '../components/HeroOrnament'
import { haptic } from '../hooks/useHaptic'
import Sparkle from '../components/prayer/Sparkle'
import Icon from '../components/Icon'
import Breadcrumb from '../components/Breadcrumb'
import PageLink from '../components/PageLink'
import { ProgressRing } from '../components/viz'
import { navLabel } from '../data/navigation'
import PresenceSwap from '../motion/PresenceSwap'
import NumberTicker from '../motion/NumberTicker'
import { loadHadithData, hadithLangOf } from '../utils/hadithData'
import { hadithQuizPool, buildHadithRound, HQ_MATCH, HQ_COMPLETE } from '../utils/hadithQuiz'
import { HADITH_IDS } from '../seo/hadithIds'
import { pathFor, canonicalLang } from '../seo/routes'
import { localizeSource } from '../utils/sourceNames'
import { HeCredit } from '../components/HeCredit'

// v3 — hero, addımlar, nəticə icmalı üçün əlavə mətnlər
const QX = {
  az: { prep:{ quran:'Tərcümə, tilavət və təfsir', hadith:'Səhih hədislər və mənbələri', names:'Hər adın mənası və dəlili', ibadah:'Dəstəmaz və namaz addım-addım' }, eyebrow:'Bilik', how:'Mövzu seçin, 10 suala cavab verin, sonda hansıları düz tapdığınızı və düzgün cavabları görün. Klaviaturada 1–4 variant seçir, ↵ — növbəti sual.', topics:'mövzu', questions:'sual', perRound:'sual bir raundda',
    stepsTitle:'Necə oynanılır', steps:[['Mövzu seçin','Quran, hədis, Allahın adları və ya ibadət fiqhi.'],['10 suala cavab verin','Hər raundda suallar qarışdırılır — təkrar oynamaq olar.'],['Nəticəyə baxın','Səhv cavabların düzgün variantı və mənbəsi göstərilir; ən yaxşı nəticə bu cihazda saxlanılır.']],
    prepEyebrow:'Hazırlaş', prepTitle:'Əvvəlcə oxumaq istəyirsiniz?', prepLead:'Sualların mövzuları saytın bu bölmələrində ətraflı izah olunur.',
    best:'Ən yaxşı', notPlayed:'Hələ oynanmayıb', review:'Cavablarınız', yours:'Sizin cavabınız', right:'Düzgün cavab', source:'Mənbə', chooseHead:'Mövzu seçin', chooseLead:'Hər mövzuda ən yaxşı nəticəniz halqada görünür.' },
  en: { prep:{ quran:'Translation, recitation and tafsir', hadith:'Authentic hadiths and their sources', names:'Each Name’s meaning and evidence', ibadah:'Wudu and prayer step by step' }, eyebrow:'Knowledge', how:'Pick a topic, answer 10 questions, then see which you got right along with the correct answers. On a keyboard, 1–4 picks an option and Enter goes to the next question.', topics:'topics', questions:'questions', perRound:'questions per round',
    stepsTitle:'How to play', steps:[['Pick a topic','The Quran, hadith, the Names of Allah or the fiqh of worship.'],['Answer 10 questions','Questions are shuffled every round, so you can play again.'],['Review your result','Wrong answers show the correct option and its source; your best score is kept on this device.']],
    prepEyebrow:'Prepare', prepTitle:'Want to read first?', prepLead:'The topics of the questions are explained in detail in these sections of the site.',
    best:'Best', notPlayed:'Not played yet', review:'Your answers', yours:'Your answer', right:'Correct answer', source:'Source', chooseHead:'Choose a topic', chooseLead:'Your best result for each topic is shown in the ring.' },
  ru: { prep:{ quran:'Перевод, чтение и тафсир', hadith:'Достоверные хадисы и их источники', names:'Значение и доказательство каждого имени', ibadah:'Омовение и намаз шаг за шагом' }, eyebrow:'Знание', how:'Выберите тему, ответьте на 10 вопросов и посмотрите, какие ответы верны, вместе с правильными вариантами. На клавиатуре 1–4 выбирают вариант, ↵ — следующий вопрос.', topics:'темы', questions:'вопросов', perRound:'вопросов в раунде',
    stepsTitle:'Как играть', steps:[['Выберите тему','Коран, хадисы, имена Аллаха или фикх поклонения.'],['Ответьте на 10 вопросов','Вопросы перемешиваются каждый раунд — можно играть снова.'],['Посмотрите итог','Для ошибок показан верный ответ и источник; лучший результат хранится на этом устройстве.']],
    prepEyebrow:'Подготовка', prepTitle:'Хотите сначала почитать?', prepLead:'Темы вопросов подробно раскрыты в этих разделах сайта.',
    best:'Лучший', notPlayed:'Ещё не играли', review:'Ваши ответы', yours:'Ваш ответ', right:'Правильный ответ', source:'Источник', chooseHead:'Выберите тему', chooseLead:'Лучший результат по каждой теме показан в кольце.' },
  ar: { prep:{ quran:'الترجمة والتلاوة والتفسير', hadith:'الأحاديث الصحيحة ومصادرها', names:'معنى كل اسم ودليله', ibadah:'الوضوء والصلاة خطوة بخطوة' }, eyebrow:'العلم', how:'اختر موضوعًا، وأجب عن ١٠ أسئلة، ثم اطّلع على ما أصبت فيه مع الإجابات الصحيحة. في لوحة المفاتيح: ١–٤ لاختيار الإجابة، و↵ للسؤال التالي.', topics:'مواضيع', questions:'سؤالًا', perRound:'أسئلة في كل جولة',
    stepsTitle:'طريقة اللعب', steps:[['اختر موضوعًا','القرآن، أو الحديث، أو أسماء الله، أو فقه العبادات.'],['أجب عن ١٠ أسئلة','تُخلط الأسئلة في كل جولة، فيمكنك اللعب مرة أخرى.'],['راجع نتيجتك','تظهر الإجابة الصحيحة ومصدرها عند الخطأ، وتُحفظ أفضل نتيجة على هذا الجهاز.']],
    prepEyebrow:'استعد', prepTitle:'هل تريد القراءة أولًا؟', prepLead:'مواضيع الأسئلة مشروحة بالتفصيل في هذه الأقسام من الموقع.',
    best:'الأفضل', notPlayed:'لم تلعب بعد', review:'إجاباتك', yours:'إجابتك', right:'الإجابة الصحيحة', source:'المصدر', chooseHead:'اختر موضوعًا', chooseLead:'تظهر أفضل نتيجة لكل موضوع في الحلقة.' },
  tr: { prep:{ quran:'Meal, tilavet ve tefsir', hadith:'Sahih hadisler ve kaynakları', names:'Her ismin anlamı ve delili', ibadah:'Abdest ve namaz adım adım' }, eyebrow:'İlim', how:'Bir konu seçin, 10 soruyu cevaplayın, sonunda hangilerini doğru bildiğinizi ve doğru cevapları görün. Klavyede 1–4 seçenek seçer, ↵ sonraki soruya geçer.', topics:'konu', questions:'soru', perRound:'soru bir turda',
    stepsTitle:'Nasıl oynanır', steps:[['Konu seçin','Kur’an, hadis, Allah’ın isimleri veya ibadet fıkhı.'],['10 soruyu cevaplayın','Sorular her turda karıştırılır — tekrar oynayabilirsiniz.'],['Sonuca bakın','Yanlış cevaplarda doğru seçenek ve kaynağı gösterilir; en iyi sonucunuz bu cihazda saklanır.']],
    prepEyebrow:'Hazırlan', prepTitle:'Önce okumak ister misiniz?', prepLead:'Soruların konuları sitenin bu bölümlerinde ayrıntılı anlatılır.',
    best:'En iyi', notPlayed:'Henüz oynanmadı', review:'Cevaplarınız', yours:'Sizin cevabınız', right:'Doğru cevap', source:'Kaynak', chooseHead:'Konu seçin', chooseLead:'Her konudaki en iyi sonucunuz halkada görünür.' },
}
import '../styles/QuizPage.css'
import { pickUi } from '../utils/uiText'
import { QUESTIONS, QUIZ_CATEGORY_NAMES, questionById, questionId } from '../components/quiz/quizBank'
import { FQ } from '../components/quiz/quizText'
import { FriendShare, FriendIntro, FriendCompare } from '../components/quiz/FriendQuiz'
import { parseQuizHash, saveMine } from '../utils/quizLink'

// "Hədisi tanı" (2026-12-20) — suallar saytın hədis məlumatından qurulur (utils/hadithQuiz.js): mətn yazılmır.
// az/en/ru/tr: ərəb matnına uyğun HadeethEnc tərcüməsini seç; ar: hədisi tamamla. Cavabdan sonra mənbə + hədisin səhifəsi.
const HQ = {
  az: { name: 'Hədisi tanı', card: 'Saytın hədislərindən', match: 'Bu hədisin tərcüməsi hansıdır?', complete: 'Hədisi tamamlayın', open: 'Hədisi aç', loading: 'Hədislər yüklənir…', error: 'Hədislər yüklənmədi. Bağlantını yoxlayıb yenidən cəhd edin.', retry: 'Yenidən cəhd et', prep: 'Ərəb mətni, tərcümə və mənbə' },
  en: { name: 'Know the hadith', card: 'From the site’s hadiths', match: 'Which translation belongs to this hadith?', complete: 'Complete the hadith', open: 'Open the hadith', loading: 'Loading hadiths…', error: 'Could not load the hadiths. Check your connection and try again.', retry: 'Try again', prep: 'Arabic text, translation and source' },
  ru: { name: 'Узнай хадис', card: 'Из хадисов сайта', match: 'Какой перевод соответствует этому хадису?', complete: 'Завершите хадис', open: 'Открыть хадис', loading: 'Загрузка хадисов…', error: 'Не удалось загрузить хадисы. Проверьте подключение и попробуйте снова.', retry: 'Повторить', prep: 'Арабский текст, перевод и источник' },
  ar: { name: 'أكمل الحديث', card: 'من أحاديث الموقع', match: 'ما ترجمة هذا الحديث؟', complete: 'أكمل الحديث', open: 'افتح الحديث', loading: 'جارٍ تحميل الأحاديث…', error: 'تعذّر تحميل الأحاديث. تحقّق من الاتصال وأعد المحاولة.', retry: 'أعد المحاولة', prep: 'النص العربي والمصدر' },
  tr: { name: 'Hadisi tanı', card: 'Sitedeki hadislerden', match: 'Bu hadisin tercümesi hangisidir?', complete: 'Hadisi tamamlayın', open: 'Hadisi aç', loading: 'Hadisler yükleniyor…', error: 'Hadisler yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.', retry: 'Tekrar dene', prep: 'Arapça metin, tercüme ve kaynak' },
}
const HQ_KEY = 'hsrc'
const FRIEND = 'friend'   // dostun göndərdiyi suallar (utils/quizLink.js) — xal saxlanmır

// Kombo — ardıcıl düz cavablar (3, 5, 10-da parıltı)
const COMBO = {
  az: { combo: (n) => `${n} ardıcıl düz!`, best: 'Ən uzun seriya' },
  en: { combo: (n) => `${n} in a row!`, best: 'Longest streak' },
  ru: { combo: (n) => `${n} подряд!`, best: 'Лучшая серия' },
  ar: { combo: (n) => `${n} على التوالي!`, best: 'أطول سلسلة' },
  tr: { combo: (n) => `${n} üst üste doğru!`, best: 'En uzun seri' },
}
const COMBO_BURST = new Set([3, 5, 10])

const LABELS = {
  az: { title:'İslami kviz', subtitle:'Biliyini test et', categories:'Kateqoriya seç', start:'Başla', next:'Növbəti', finish:'Bitir', score:'Xal', correct:'Düzgün', wrong:'Səhv', playAgain:'Yenidən', question:'Sual', of:'/', bestScore:'Ən yaxşı nəticə', newBest:'Yeni rekord!', back:'Geri', selectAnswer:'Cavab seçin', exit:'Kateqoriyalar' },
  en: { title:'Islamic Quiz', subtitle:'Test your knowledge', categories:'Choose category', start:'Start', next:'Next', finish:'Finish', score:'Score', correct:'Correct', wrong:'Wrong', playAgain:'Play Again', question:'Question', of:'/', bestScore:'Best score', newBest:'New record!', back:'Back', selectAnswer:'Select an answer', exit:'Categories' },
  ru: { title:'Исламская викторина', subtitle:'Проверь свои знания', categories:'Выберите категорию', start:'Начать', next:'Далее', finish:'Завершить', score:'Баллы', correct:'Правильно', wrong:'Неверно', playAgain:'Играть снова', question:'Вопрос', of:'/', bestScore:'Лучший результат', newBest:'Новый рекорд!', back:'Назад', selectAnswer:'Выберите ответ', exit:'Категории' },
  ar: { title:'اختبار إسلامي', subtitle:'اختبر معلوماتك', categories:'اختر الفئة', start:'ابدأ', next:'التالي', finish:'إنهاء', score:'النقاط', correct:'صحيح', wrong:'خطأ', playAgain:'أعد اللعب', question:'سؤال', of:'/', bestScore:'أفضل نتيجة', newBest:'رقم قياسي!', back:'رجوع', selectAnswer:'اختر إجابة', exit:'الفئات' },
  tr: { title:'İslami Bilgi Yarışması', subtitle:'Bilgini test et', categories:'Kategori seç', start:'Başla', next:'Sonraki', finish:'Bitir', score:'Puan', correct:'Doğru', wrong:'Yanlış', playAgain:'Tekrar Oyna', question:'Soru', of:'/', bestScore:'En iyi skor', newBest:'Yeni rekor!', back:'Geri', selectAnswer:'Bir cevap seçin', exit:'Kategoriler' },
}

// Bir raundda sual sayı
const ROUND_SIZE = 10

// Kateqoriya kartındakı say yazısı ("40 sual") — cəm forması dilə görə
// (əvvəl t.question.toLowerCase() idi: "40 question", "40 вопрос")
const QUESTIONS_WORD = { az: 'sual', en: 'questions', ru: 'вопросов', ar: 'سؤالًا', tr: 'soru' }
// Nəticə kartında sayın altındakı etiket: "10 / Questions", "10 / Вопросов"
// (əvvəl tək forma idi: "10 Question", "10 Вопрос")
function totalLabel(n, lang, fallback) {
  if (lang === 'en') return n === 1 ? 'Question' : 'Questions'
  if (lang === 'ru') { const w = ruQuestions(n); return w[0].toUpperCase() + w.slice(1) }
  if (lang === 'ar') return 'الأسئلة'
  return fallback
}
// ru: "33 вопроса" (əvvəl hər sayda "вопросов" idi)
function ruQuestions(n) {
  const a = n % 100, b = n % 10
  return a > 10 && a < 20 ? 'вопросов' : b === 1 ? 'вопрос' : b >= 2 && b <= 4 ? 'вопроса' : 'вопросов'
}

// Kateqoriya ikonları (Icon.jsx; əvvəl 📖 📜 ✨ emojiləri)
const CATEGORY_ICONS = { quran: 'quran', hadith: 'hadith', names: 'names', ibadah: 'prayerguide', [HQ_KEY]: 'hadeethenc' }
// Hazırlaşmaq üçün bölmələr (kateqoriya → səhifə açarı)
const CATEGORY_PAGE = { quran: 'quran', hadith: 'hadith', names: 'names', ibadah: 'prayerguide' }

// Bitiş "konfetisi" — 24 həndəsi parça mərkəzdən yelpik kimi açılır.
// Yerləri sabitdir (təsadüfi deyil) — hər render eyni; hərəkət yalnız CSS-də
// (QuizPage.css → quiz-confetti), "hərəkəti azalt"-da ümumiyyətlə görünmür.
const CONFETTI = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2 + (i % 2 ? 0.13 : -0.09)
  const d = 120 + ((i * 37) % 5) * 26
  return {
    x: Math.round(Math.cos(a) * d * 1.35),
    y: Math.round(Math.sin(a) * d - 40),
    r: ((i * 53) % 360) - 180,
    s: ['star', 'rhomb', 'dot', 'star', 'bar', 'rhomb'][i % 6],
    tone: i % 3 === 0 ? 'gold' : 'brand',
    d: (i % 6) * 28,
  }
})
function QuizConfetti() {
  return (
    <span className="quiz-confetti" aria-hidden="true">
      {CONFETTI.map((c, i) => (
        <i key={i} className={`quiz-confetti__p is-${c.s} is-${c.tone}`}
          style={{ '--cx': `${c.x}px`, '--cy': `${c.y}px`, '--cr': `${c.r}deg`, '--cd': `${c.d}ms` }} />
      ))}
    </span>
  )
}

function shuffleArray(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function getOptionText(opt, lang) {
  if (typeof opt === 'string') return opt
  return pickUi(opt, lang, 'en') || ''
}

function loadScores() {
  try {
    const v = JSON.parse(localStorage.getItem('quiz_scores'))
    // Pozuq yaddaş: obyekt deyilsə (rəqəm, sətir, massiv) sıfırdan başla —
    // əks halda xal yazanda TypeError atılırdı
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
    return Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isFinite(n)))
  } catch { return {} }
}

function saveScore(category, score) {
  const scores = loadScores()
  // Əvvəlki nəticə yoxdursa və ya yeni nəticə böyükdürsə — rekord.
  // (Əvvəl "!scores[category]" idi: rekord 0 olanda yenə 0 toplamaq "Yeni rekord!" sayılırdı)
  if (!Number.isFinite(scores[category]) || score > scores[category]) {
    scores[category] = score
    try { localStorage.setItem('quiz_scores', JSON.stringify(scores)) } catch { /* yaddaş bağlıdır */ }
    return true
  }
  return false
}

export default function QuizPage({ setPage }) {
  const { lang, siteLang } = useLang()
  // «Hədisi tanı»: tərcümə variantlarının dili — saytın real dili (əlavə dildə interfeys ingiliscədir, variantlar
  // isə həmin dilin HadeethEnc tərcüməsidir; başqa dilin tərcüməsinə düşülmür — 2026-12-24)
  const hqLang = hadithLangOf(siteLang || lang)
  const t = pickUi(LABELS, lang)

  const [phase, setPhase] = useState('categories') // categories | quiz | results
  const [category, setCategory] = useState(null)
  const [currentQ, setCurrentQ] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answered, setAnswered] = useState(false)
  const [correctCount, setCorrectCount] = useState(0)
  const [wrongCount, setWrongCount] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)
  // Raund sayğacı — "Yenidən" eyni kateqoriyanı YENİ suallarla başlatsın
  // (əvvəl "Yenidən" düyməsi kateqoriya seçiminə qaytarırdı)
  const [round, setRound] = useState(0)
  // Raunddakı cavablar — nəticə ekranında icmal (sual, seçilən variant)
  const [answers, setAnswers] = useState([])
  const [streak, setStreak] = useState(0)
  const [maxStreak, setMaxStreak] = useState(0)
  const cb = pickUi(COMBO, lang)

  // Dostdan gələn keçid: { kind: 'ask'|'reply'|'bad', ids, qs, answers? } — fraqment yalnız mount-dan sonra oxunur
  const fq = pickUi(FQ, lang, 'en')
  const [friend, setFriend] = useState(null)
  useEffect(() => {
    const read = () => {
      const h = parseQuizHash(window.location.hash)
      if (!h) return
      const qs = (h.ids || []).map(questionById)
      setFriend(h.kind === 'bad' || qs.some((q) => !q) ? { kind: 'bad' } : { ...h, qs })
      setCategory(null)
      setPhase('friend')
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  const isFriend = category === FRIEND

  // "Hədisi tanı": raund hədis məlumatı yüklənəndən sonra qurulur (null — yüklənir, 'error' — yüklənmədi)
  const [hq, setHq] = useState(null)
  const [hqTry, setHqTry] = useState(0)
  useEffect(() => {
    if (category !== HQ_KEY || phase !== 'quiz') return undefined
    let live = true
    setHq(null)
    loadHadithData(hqLang).then((d) => {
      if (!live) return
      const qs = buildHadithRound(hadithQuizPool(d.list, { lang, pageIds: HADITH_IDS }), lang, { size: ROUND_SIZE })
      setHq(qs.length ? qs : 'error')
    }).catch(() => { if (live) setHq('error') })
    return () => { live = false }
  // phase qəsdən yoxdur: raund yalnız başlayanda (round) və ya yenidən cəhddə (hqTry) qurulur
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, round, hqTry, lang, hqLang])

  const questions = useMemo(() => {
    if (!category) return []
    if (category === HQ_KEY) return Array.isArray(hq) ? hq : []
    if (category === FRIEND) return friend?.qs || []   // dostun sırası ilə, qarışdırılmadan
    return shuffleArray(QUESTIONS[category]).slice(0, ROUND_SIZE)
  // round — "yenidən oyna" tətiyi: eyni kateqoriyada yeni qarışdırma qəsdəndir
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, round, hq, friend])

  const scores = loadScores()
  const containerRef = useRef(null)
  const nextRef = useRef(null)

  // Sürüşdürmə: telefonda "99 Ad"-a çatmaq üçün səhifə aşağı sürüşdürülür;
  // mərhələ dəyişəndə (başla / nəticə / kateqoriyalar) səhifənin əvvəlinə,
  // növbəti sualda isə YALNIZ sual başlığın altında qalıbsa ona qayıdırıq
  const smooth = () => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' } catch { return 'auto' }
  }
  const scrollToTop = () => {
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: smooth() }))
  }
  const scrollToQuestion = () => {
    requestAnimationFrame(() => {
      const el = containerRef.current
      if (!el) return
      const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64
      if (el.getBoundingClientRect().top < headerH + 8) {
        // html-in scroll-padding-top-u başlığın hündürlüyünü nəzərə alır
        el.scrollIntoView({ behavior: smooth(), block: 'start' })
      }
    })
  }

  const startQuiz = (cat) => {
    setCategory(cat)
    setCurrentQ(0)
    setSelected(null)
    setAnswered(false)
    setCorrectCount(0)
    setWrongCount(0)
    setIsNewBest(false)
    setAnswers([])
    setStreak(0)
    setMaxStreak(0)
    setRound(r => r + 1)
    setPhase('quiz')
    scrollToTop()
  }

  const handleSelect = (idx) => {
    if (answered) return
    setSelected(idx)
    setAnswered(true)
    setAnswers(a => [...a, { q: questions[currentQ], picked: idx }])
    if (idx === questions[currentQ].correct) {
      const n = streak + 1
      haptic(COMBO_BURST.has(n) ? [10, 40, 10] : undefined)
      setCorrectCount(c => c + 1)
      setStreak(n)
      setMaxStreak(m => Math.max(m, n))
    } else {
      setStreak(0)
      // Səhv cavab — bir az uzun titrəmə (yalnız toxunma ekranında)
      haptic(18)
      setWrongCount(c => c + 1)
    }
    // Qısa ekranda "Növbəti" düyməsi görünmür — ona qədər yumşaq sürüşdür
    requestAnimationFrame(() => nextRef.current?.scrollIntoView({ behavior: smooth(), block: 'nearest' }))
  }

  const handleNext = () => {
    if (currentQ + 1 >= questions.length) {
      const finalScore = correctCount
      if (!isFriend) setIsNewBest(saveScore(category, finalScore))
      // Dəst sonradan dosta göndərilə bilər — cavablar bu cihazda qalır (yan-yana göstərmək üçün)
      if (category !== HQ_KEY) saveMine(answers.map((a) => questionId(a.q)), answers.map((a) => a.picked))
      setPhase('results')
      scrollToTop()
    } else {
      setCurrentQ(currentQ + 1)
      setSelected(null)
      setAnswered(false)
      scrollToQuestion()
    }
  }

  // Klaviatura: 1–4 və ya A–D — variant seçir, Enter — növbəti sual
  // (yazı sahəsində deyilsə və modifikator düyməsi basılmayıbsa)
  const keyRef = useRef({})
  keyRef.current = { phase, answered, questions, currentQ, handleSelect, handleNext }
  useEffect(() => {
    const onKey = (e) => {
      const k = keyRef.current
      if (k.phase !== 'quiz' || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return
      const q = k.questions[k.currentQ]
      if (!q) return
      const key = e.key.toLowerCase()
      const idx = /^[1-9]$/.test(key) ? Number(key) - 1 : 'abcd'.indexOf(key)
      if (!k.answered && idx >= 0 && idx < q.options.length) { e.preventDefault(); k.handleSelect(idx) }
      else if (k.answered && e.key === 'Enter' && e.target?.tagName !== 'BUTTON') { e.preventDefault(); k.handleNext() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleReplay = () => {
    if (friend) { setFriend(null); try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search) } catch { /* */ } }
    setPhase('categories')
    setCategory(null)
    scrollToTop()
  }

  const totalQ = questions.length
  const progress = totalQ > 0 ? ((currentQ + (answered ? 1 : 0)) / totalQ) * 100 : 0

  // Hazırlıq keçidləri və sual sayı — yalnız sabit sual dəstləri; "Hədisi tanı" sualları məlumatdan qurulur
  const staticKeys = ['quran', 'hadith', 'names', 'ibadah']
  const categoryKeys = [...staticKeys, HQ_KEY]
  const qWord = pickUi(QUESTIONS_WORD, lang)
  const x = pickUi(QX, lang)
  const hx = pickUi(HQ, lang, 'en')
  const names = pickUi(QUIZ_CATEGORY_NAMES, lang, 'en')
  const catName = (k) => (k === HQ_KEY ? hx.name : k === FRIEND ? fq.name : names[k])
  const allQuestions = staticKeys.reduce((n, k) => n + QUESTIONS[k].length, 0)

  // Kompakt hero (dizayn v3) — bütün mərhələlərdə eyni, bir h1.
  // Test/nəticə zamanı yığcam (lead yox), eyebrow — seçilmiş kateqoriya.
  const hero = (
    <header className={`ui-page-hero quiz-hero${phase !== 'categories' ? ' quiz-hero--compact' : ''}`}>
      <div className="ui-pattern ui-pattern--fade" aria-hidden="true" />
        <HeroOrnament />
      <div className="ui-container">
        {phase === 'categories' && <div className="ui-page-hero__crumbs"><Breadcrumb setPage={setPage} current={t.title} /></div>}
        <span className="ui-eyebrow">{phase !== 'categories' && category ? catName(category) : x.eyebrow}</span>
        <h1 className="ui-display">{t.title}</h1>
        {phase === 'categories' && (
          <>
            <p className="ui-lead">{t.subtitle}</p>
            <p className="ui-page-hero__how"><Icon name="info" size={16} /> {x.how}</p>
            <ul className="ui-page-hero__stats">
              <li><b data-count={categoryKeys.length}>{categoryKeys.length}</b><span>{x.topics}</span></li>
              <li><b data-count={allQuestions}>{allQuestions}</b><span>{x.questions}</span></li>
              <li><b data-count={ROUND_SIZE}>{ROUND_SIZE}</b><span>{x.perRound}</span></li>
            </ul>
          </>
        )}
      </div>
    </header>
  )

  // --- RENDER ---
  if (phase === 'categories') {
    return (
      <>
        {hero}
        <section className="ui-section ui-section--tight quiz-section" aria-labelledby="quiz-cat-h">
          <div className="ui-container">
            <div className="ui-section-head" data-reveal="">
              <h2 id="quiz-cat-h" className="ui-title quiz-categories-title">{x.chooseHead}</h2>
              <p className="ui-lead">{x.chooseLead}</p>
            </div>
            <div className="quiz-categories-grid" data-reveal="stagger">
              {categoryKeys.map((key) => {
                const total = key === HQ_KEY ? ROUND_SIZE : QUESTIONS[key].length
                const max = Math.min(ROUND_SIZE, total)
                const best = scores[key]
                return (
                  <button type="button" key={key} className="ui-card ui-card--interactive quiz-category-card" onClick={() => startQuiz(key)} data-testid={`quiz-cat-${key}`}>
                    <span className={`ui-icon-tile quiz-category-icon quiz-category-icon--${key}`} aria-hidden="true">
                      <Icon name={CATEGORY_ICONS[key]} />
                    </span>
                    <span className="quiz-category-body">
                      <span className="quiz-category-name">{catName(key)}</span>
                      <span className="quiz-category-count ui-num">{key === HQ_KEY ? hx.card : <>{total} {lang === 'ru' ? ruQuestions(total) : qWord}</>}</span>
                    </span>
                    {/* Ən yaxşı nəticə raunddakı sual sayına görədir */}
                    <span className="quiz-category-best">
                      <span aria-hidden="true" className="quiz-category-ring">
                        {/* Oynanmamış mövzuda boş halqa kiçik — nəticə yoxdur, diqqəti "Başla"dan çəkməsin */}
                        <ProgressRing value={best ?? 0} max={max} size={best != null ? 44 : 26} thickness={best != null ? 5 : 3} showPercent={false} tone={best != null ? 1 : 'muted'} />
                      </span>
                      <span className="quiz-category-best__text ui-num">
                        {best != null ? <><span className="ui-sr-only">{t.bestScore}: </span><bdi dir="ltr">{best}/{max}</bdi></> : x.notPlayed}
                      </span>
                    </span>
                    <span className="quiz-category-start">
                      {t.start} <Icon name="arrow" size={16} className="quiz-arrow ui-flip-rtl" />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <section className="ui-section ui-section--tight ui-section--alt quiz-how" aria-labelledby="quiz-how-h">
          <div className="ui-container">
            <div className="ui-section-head" data-reveal="">
              <h2 id="quiz-how-h" className="ui-title ui-title--sm">{x.stepsTitle}</h2>
            </div>
            <ol className="ui-steps ui-steps--row">
              {x.steps.map(([title, text], i) => (
                <li key={i} className="ui-step">
                  <span className="ui-step__n" aria-hidden="true">{i + 1}</span>
                  <div className="ui-step__body">
                    <h3 className="ui-step__title">{title}</h3>
                    <p className="ui-step__text">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ui-section ui-section--tight quiz-prep" aria-labelledby="quiz-prep-h">
          <div className="ui-container">
            <div className="ui-section-head" data-reveal="">
              <span className="ui-eyebrow">{x.prepEyebrow}</span>
              <h2 id="quiz-prep-h" className="ui-title ui-title--sm">{x.prepTitle}</h2>
              <p className="ui-lead">{x.prepLead}</p>
            </div>
            <ul className="ui-tiles quiz-prep-tiles" style={{ '--ui-tiles-min': '200px' }}>
              {staticKeys.map(k => (
                <li key={k}>
                  <PageLink to={CATEGORY_PAGE[k]} setPage={setPage} className="ui-tile ui-tile--row">
                    <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name={CATEGORY_PAGE[k]} /></span>
                    <span className="ui-tile__body">
                      <span className="ui-tile__title">{navLabel(CATEGORY_PAGE[k], lang)}</span>
                      <span className="ui-tile__text">{x.prep[k]}</span>
                    </span>
                  </PageLink>
                </li>
              ))}
              <li>
                <PageLink to="livequiz" setPage={setPage} className="ui-tile ui-tile--row" data-testid="quiz-live-link">
                  <span className="ui-icon-tile ui-icon-tile--sm" aria-hidden="true"><Icon name="group" /></span>
                  <span className="ui-tile__body">
                    <span className="ui-tile__title">{fq.live}</span>
                    <span className="ui-tile__text">{fq.liveText}</span>
                  </span>
                </PageLink>
              </li>
            </ul>
          </div>
        </section>
      </>
    )
  }

  if (phase === 'friend' && friend) {
    return (
      <>
        {hero}
        <div className="section quiz-section">
          <div className="section-inner quiz-container">
            {friend.kind === 'reply'
              ? <FriendCompare lang={lang} ids={friend.ids} qs={friend.qs} answers={friend.answers} onExit={handleReplay} />
              : <FriendIntro lang={lang} qs={friend.qs} bad={friend.kind === 'bad'} onStart={() => startQuiz(FRIEND)} onExit={handleReplay} />}
          </div>
        </div>
      </>
    )
  }

  if (phase === 'quiz' && category === HQ_KEY && questions.length === 0) {
    return (
      <>
        {hero}
        <div className="section quiz-section">
          <div className="section-inner quiz-container" ref={containerRef}>
            <div className="quiz-toolbar">
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm quiz-exit" onClick={handleReplay}>
                <Icon name="arrow" size={16} className="quiz-arrow quiz-arrow--back" /> {t.exit}
              </button>
            </div>
            <div className="ui-card quiz-question-card quiz-hq-state" role="status" data-testid="quiz-hq-state">
              {hq === 'error' ? (
                <>
                  <p>{hx.error}</p>
                  <button type="button" className="ui-btn ui-btn--primary" onClick={() => setHqTry(n => n + 1)}>{hx.retry}</button>
                </>
              ) : <p>{hx.loading}</p>}
            </div>
          </div>
        </div>
      </>
    )
  }

  if (phase === 'quiz' && questions.length > 0) {
    const q = questions[currentQ]
    const hqHref = q.kind ? pathFor('hadith', canonicalLang('hadith', lang, String(q.id)), String(q.id)) : null
    return (
      <>
        {hero}
        <div className="section quiz-section">
          <div className="section-inner quiz-container" ref={containerRef}>
            {/* Testdən çıxış — kateqoriya seçiminə qayıt */}
            <div className="quiz-toolbar">
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm quiz-exit" onClick={handleReplay}>
                <Icon name="arrow" size={16} className="quiz-arrow quiz-arrow--back" /> {t.exit}
              </button>
            </div>
            {/* İrəliləyiş — telefonda başlığın altına yapışan şüşə zolaq.
                key — say dəyişəndə kiçik "pop" animasiyası yenidən oynasın */}
            <div className="quiz-progress-wrap">
              <div className="quiz-progress-info">
                <span className="quiz-progress-count ui-num">{t.question} <bdi dir="ltr">{currentQ + 1} {t.of} {totalQ}</bdi></span>
                {streak >= 2 && (
                  <span key={`k${streak}`} className={`quiz-combo${streak >= 5 ? ' is-hot' : ''}`} role="status" data-testid="quiz-combo">
                    <Icon name="bolt" size={14} strokeWidth={2.4} /> <span className="ui-num">×{streak}</span>
                    <span className="quiz-combo__txt">{cb.combo(streak)}</span>
                    {COMBO_BURST.has(streak) && <Sparkle count={10} radius={34} />}
                  </span>
                )}
                <span className="quiz-tally ui-num">
                  <span key={`c${correctCount}`} className="quiz-tally-item is-correct">
                    <Icon name="check" size={14} strokeWidth={2.4} /><span className="ui-sr-only">{t.correct}: </span>{correctCount}
                  </span>
                  <span key={`w${wrongCount}`} className="quiz-tally-item is-wrong">
                    <Icon name="close" size={14} strokeWidth={2.4} /><span className="ui-sr-only">{t.wrong}: </span>{wrongCount}
                  </span>
                </span>
              </div>
              {/* Raund xəritəsi: hər sual bir nöqtə (düz / səhv / cari) */}
              <ol className="quiz-dots" aria-hidden="true">
                {questions.map((_, i) => {
                  const a = answers[i]
                  const st = a ? (a.picked === a.q.correct ? 'is-ok' : 'is-bad') : i === currentQ ? 'is-current' : ''
                  return <li key={i} className={st} />
                })}
              </ol>
              <div className="quiz-progress-bar" role="progressbar" aria-label={t.question} aria-valuemin={0} aria-valuemax={totalQ} aria-valuenow={currentQ + (answered ? 1 : 0)}>
                <div className={`quiz-progress-fill${streak >= 3 ? ' is-hot' : ''}`} style={{ transform: `scaleX(${progress / 100})` }} />
              </div>
            </div>

            {/* v6: sual dəyişəndə köhnə kart qısa sola çıxır, yenisi sağdan yayla gəlir (PresenceSwap, RTL-də güzgü) */}
            <PresenceSwap swapKey={`${round}-${currentQ}`} variant="slide" className="ui-card quiz-question-card quiz-question-card--mo">
              <h2 className="quiz-question-text">{q.kind ? hx[q.kind] : pickUi(q.q, lang, 'en')}</h2>
              {q.kind && (
                <p className="quiz-hq-ar ui-arabic" lang="ar" dir="rtl" data-testid="quiz-hq-ar">{q.kind === HQ_COMPLETE ? `${q.matn} …` : q.matn}</p>
              )}
              <div className={`quiz-options${q.kind ? ' quiz-options--text' : ''}`} role="group" aria-label={t.selectAnswer}>
                {q.options.map((opt, idx) => {
                  const isRight = idx === q.correct
                  const isPicked = idx === selected
                  let cls = 'quiz-option'
                  if (answered) {
                    if (isRight) cls += ' quiz-option-correct'
                    else if (isPicked) cls += ' quiz-option-wrong'
                    else cls += ' quiz-option-faded'
                  }
                  return (
                    <button type="button" key={idx} className={cls} style={{ '--i': idx }} onClick={() => handleSelect(idx)} disabled={answered}>
                      <span className="quiz-option-letter" aria-hidden="true">
                        {answered && isRight ? <Icon name="check" size={16} strokeWidth={2.4} />
                          : answered && isPicked ? <Icon name="close" size={16} strokeWidth={2.4} />
                          : String.fromCharCode(65 + idx)}
                      </span>
                      {q.kind === HQ_COMPLETE
                        ? <span className="quiz-option-text ui-arabic" lang="ar" dir="rtl">{opt}</span>
                        : q.kind
                          ? <span className="quiz-option-text" lang={hqLang} dir="auto">{opt}</span>
                          : <span className="quiz-option-text">{getOptionText(opt, lang)}</span>}
                    </button>
                  )
                })}
              </div>
              {answered && q.src && (
                <p className="quiz-src"><Icon name="books" size={14} /> {x.source}: <bdi>{q.src}</bdi></p>
              )}
              {/* "Hədisi tanı": hər cavabdan sonra mənbə, hədisin səhifəsi və (tərcümədə) HadeethEnc istinadı */}
              {answered && q.kind && (
                <div className="quiz-hq-after" data-testid="quiz-hq-src">
                  <p className="quiz-src">
                    <Icon name="books" size={14} /> {x.source}: <bdi>{localizeSource(q.source, lang)}</bdi>
                    {hqHref && <> · <a className="ui-link" href={hqHref} target="_blank" rel="noopener noreferrer">{hx.open}</a></>}
                  </p>
                  {q.kind === HQ_MATCH && q.he && <HeCredit lang={lang} trLang={hqLang} id={q.he} className="quiz-hq-credit" />}
                </div>
              )}
            </PresenceSwap>

            <div className="quiz-actions">
              {answered && (
                <button type="button" ref={nextRef} className="ui-btn ui-btn--primary ui-btn--lg quiz-next-btn" onClick={handleNext}>
                  {currentQ + 1 >= totalQ ? t.finish : t.next} <Icon name="arrow" size={18} className="quiz-arrow ui-flip-rtl" />
                </button>
              )}
            </div>
          </div>
        </div>
      </>
    )
  }

  if (phase === 'results') {
    const total = correctCount + wrongCount
    const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0
    return (
      <>
        {hero}
        <div className="section quiz-section">
          <div className="section-inner quiz-container" ref={containerRef}>
            <div className={`ui-card quiz-results-card${pct >= 50 ? ' is-good' : ''}`}>
              {/* Bitiş anı — yalnız həndəsi formalar (8 guşəli ulduz, romb, nöqtə); dekorativdir */}
              <QuizConfetti />
              {isNewBest && <span className="ui-badge ui-badge--accent quiz-new-best"><Icon name="star" size={14} />{t.newBest}</span>}
              {/* Halqa — düzgün cavabların payı; faiz mətn kimi də yazılır */}
              <ProgressRing value={correctCount} max={total || 1} size={128} thickness={11} showPercent={false} className="quiz-results-ring" />
              <div className="quiz-results-score ui-num"><NumberTicker value={pct} lang={lang} suffix="%" delay={0.35} /></div>
              <div className="quiz-results-label">{t.score}</div>
              <div className="quiz-results-stats">
                <div className="quiz-stat quiz-stat-correct">
                  <span className="quiz-stat-num" data-count={correctCount}>{correctCount}</span>
                  <span className="quiz-stat-label">{t.correct}</span>
                </div>
                <div className="quiz-stat quiz-stat-wrong">
                  <span className="quiz-stat-num" data-count={wrongCount}>{wrongCount}</span>
                  <span className="quiz-stat-label">{t.wrong}</span>
                </div>
                {maxStreak >= 2 && (
                  <div className="quiz-stat quiz-stat-streak">
                    <span className="quiz-stat-num" data-count={maxStreak}>{maxStreak}</span>
                    <span className="quiz-stat-label">{cb.best}</span>
                  </div>
                )}
                <div className="quiz-stat quiz-stat-total">
                  <span className="quiz-stat-num" data-count={total}>{total}</span>
                  <span className="quiz-stat-label">{totalLabel(total, lang, t.question)}</span>
                </div>
              </div>
              <div className="quiz-results-actions">
                <button type="button" className="ui-btn ui-btn--primary ui-btn--lg quiz-replay-btn" onClick={() => startQuiz(category)}>
                  <Icon name="refresh" className="ui-btn__icon" />{t.playAgain}
                </button>
                <button type="button" className="ui-btn ui-btn--secondary ui-btn--lg" onClick={handleReplay}>
                  {t.exit}
                </button>
              </div>
            </div>

            {/* Eyni sualları dosta göndər / dostun suallarına cavabları geri göndər ("Hədisi tanı" təsadüfi qurulur — keçidi yoxdur) */}
            {category !== HQ_KEY && answers.length > 0 && (
              <FriendShare key={round} lang={lang} siteLang={siteLang || lang} ids={answers.map((a) => questionId(a.q))} answers={answers.map((a) => a.picked)} reply={isFriend} />
            )}

            {/* Cavabların icmalı — səhvdə düzgün cavab və (varsa) mənbə */}
            {answers.length > 0 && (
              <section className="quiz-review" aria-labelledby="quiz-review-h">
                <h2 id="quiz-review-h" className="ui-title ui-title--sm">{x.review}</h2>
                <ol className="quiz-review-list">
                  {answers.map((a, i) => {
                    const ok = a.picked === a.q.correct
                    return (
                      <li key={i} className={`quiz-review-item ${ok ? 'is-ok' : 'is-bad'}`}>
                        <span className="quiz-review-mark" aria-hidden="true"><Icon name={ok ? 'check' : 'close'} size={14} strokeWidth={2.6} /></span>
                        <div className="quiz-review-body">
                          <p className="quiz-review-q">{a.q.kind ? hx[a.q.kind] : pickUi(a.q.q, lang, 'en')}</p>
                          {a.q.kind && <p className="quiz-review-ar ui-arabic" lang="ar" dir="rtl">{a.q.kind === HQ_COMPLETE ? `${a.q.matn} …` : a.q.matn}</p>}
                          {!ok && <p className="quiz-review-a is-bad"><span>{x.yours}:</span> <bdi lang={a.q.kind === HQ_COMPLETE ? 'ar' : undefined}>{getOptionText(a.q.options[a.picked], lang)}</bdi></p>}
                          <p className="quiz-review-a"><span>{ok ? t.correct : x.right}:</span> <bdi lang={a.q.kind === HQ_COMPLETE ? 'ar' : undefined}>{getOptionText(a.q.options[a.q.correct], lang)}</bdi></p>
                          {a.q.src && <p className="quiz-review-src">{x.source}: <bdi>{a.q.src}</bdi></p>}
                          {a.q.kind && <p className="quiz-review-src">{x.source}: <bdi>{localizeSource(a.q.source, lang)}</bdi></p>}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )}
          </div>
        </div>
      </>
    )
  }

  return null
}
