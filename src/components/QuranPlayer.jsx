// ═══════════════════════════════════════════════════════
// Quran dinləmə: səs mühərriki (useQuranPlayer) + yapışqan mini-pleyer
//
// • İki <audio> elementi: biri oxuyur, o biri növbəti ayəni əvvəlcədən
//   yükləyir — vərəq görünəndə ayə bitən kimi hazır elementə keçilir
//   (boşluqsuz keçid). Vərəq gizlidirsə (kilid ekranı) brauzerlər yeni
//   elementin play()-ini bloklaya bilir — onda EYNİ element növbəti faylı
//   oxuyur (fayl artıq HTTP keşindədir).
// • Hər qarinin bir neçə mənbəyi var (utils/quranAudio.js): fayl yüklənmirsə
//   növbəti mənbə sınanır, hamısı alınmasa — dürüst xəta + "Yenidən cəhd et".
// • Media Session API: kilid ekranında / qulaqlıqda oynat, fasilə, növbəti, əvvəlki.
// • Təkrar: hər ayə N dəfə; A–B aralığı dövrə ilə — sonsuz və ya N dövrə (utils/quranRange),
//   ikisi birlikdə işləyir (ayə öz təkrarını bitirir, sonra aralığın növbəti addımı). Sürət: 0.75× / 1× / 1.25×.
// • Klaviatura: boşluq — oynat/dayandır, ←/→ — ayə (ərəbcədə güzgülənir).
// • Yuxu taymeri (setSleep): 15/30/60 dəq və ya "surənin sonu" — pleyerin özündədir (Zen
//   bağlananda da işləyir). Vaxt çatanda səs AYƏNİN SONUNDA dayanır (ortada kəsilmir);
//   ayənin son saniyələrində səs yumşaq azalır. Çox uzun ayədə 2 dəq sonra yumşaq dayanır.
// • Səhifələr arası dinləmə (QuranAudioEngine + useQuranAudio, aşağıda): Quran oxuyucusunun
//   mühərriki App səviyyəsində bir dəfə yaşayır (utils/quranAudioStore → QuranAudioHost);
//   başqa səhifəyə keçəndə qiraət davam edir, aşağıda mini-pleyer görünür.
// • Bir anda tək qiraət: istənilən mühərrik oxumağa başlayanda digərləri fasiləyə keçir (CLAIM_EVENT).
// • «Tilavətin nəfəsi» (utils/quranBreath): yalnız CORS-lu quran.com faylı analizatora qoşulur.
// ═══════════════════════════════════════════════════════
import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback, useSyncExternalStore, memo } from 'react'
import Icon from './Icon'
import { haptic } from '../hooks/useHaptic'
import {
  RECITERS, SPEEDS, REPEATS, DEFAULT_RECITER, ayahSources, reciterName, readAudioPrefs, writeAudioPrefs,
} from '../utils/quranAudio'
import '../styles/QuranPlayer.css'
import { pickUi } from '../utils/uiText'
import SleepTimer, { SleepBadge } from './quran/SleepTimer'
import { useReduced } from '../motion/reduced'
import { useLang } from '../contexts/LangContext'
import { AYAH_COUNTS, SURAH_START } from '../utils/quranMap'
import { surahLabel } from './hifz/surahLabel'
import { rangeNext, rangeBadge, validRange, normTimes, RANGE_TIMES } from '../utils/quranRange'
import { subscribe as storeSub, getPlayer, getNull, publishPlayer, registerEngine, markSurahFinished } from '../utils/quranAudioStore'
import {
  isCorsAudioUrl, preferCors, breathSupported, motionReduced, primeBreath, breathRunning, routeElement,
  getAnalyser, onBreathState, readBreathOn, writeBreathOn,
} from '../utils/quranBreath'
import { trackMedia } from '../utils/mediaBusy'

export const PLAYER_LABELS = {
  az: {
    region: 'Səs pleyeri', listen: 'Surəni dinlə', pause: 'Dayandır', resume: 'Davam et',
    prev: 'Əvvəlki ayə', next: 'Növbəti ayə', stop: 'Dinləməni bitir', settings: 'Səs ayarları',
    reciter: 'Qari', speed: 'Sürət', repeat: 'Hər ayəni təkrarla', range: 'Aralığı təkrarla (A–B)',
    from: 'Başlanğıc', to: 'Son', clearRange: 'Aralığı sil', rangeTimes: 'Aralıq neçə dövrə', rangeInf: 'Dayanmadan təkrarla', rangeBad: 'Başlanğıc ayə son ayədən böyük ola bilməz',
    autoNext: 'Surə bitəndə növbətisinə keç', back: 'Cari ayəyə qayıt', loading: 'Yüklənir…',
    errLoad: 'Səs faylı yüklənmədi. Bir az sonra yenidən cəhd edin.',
    errOffline: 'İnternet bağlantısı yoxdur — səs yüklənə bilmir.',
    retry: 'Yenidən cəhd et', album: 'Qurani-Kərim', close: 'Bağla', times: 'dəfə',
    breath: 'Tilavətin nəfəsi', breathHint: 'Oxunan ayənin üzərində qarinin səsinə uyğun yumşaq işıq. Səs yazılmır.',
  },
  en: {
    region: 'Audio player', listen: 'Listen to the surah', pause: 'Pause', resume: 'Resume',
    prev: 'Previous verse', next: 'Next verse', stop: 'Stop listening', settings: 'Audio settings',
    reciter: 'Reciter', speed: 'Speed', repeat: 'Repeat each verse', range: 'Loop a range (A–B)',
    from: 'From', to: 'To', clearRange: 'Clear range', rangeTimes: 'Range rounds', rangeInf: 'Repeat without limit', rangeBad: 'The first verse cannot come after the last one',
    autoNext: 'Continue to the next surah', back: 'Back to the current verse', loading: 'Loading…',
    errLoad: 'The audio could not be loaded. Please try again a little later.',
    errOffline: 'No internet connection — the audio cannot be loaded.',
    retry: 'Try again', album: 'The Holy Quran', close: 'Close', times: 'times',
    breath: 'Breath of the recitation', breathHint: 'A soft light on the verse that follows the reciter’s voice. Nothing is recorded.',
  },
  ru: {
    region: 'Аудиоплеер', listen: 'Слушать суру', pause: 'Пауза', resume: 'Продолжить',
    prev: 'Предыдущий аят', next: 'Следующий аят', stop: 'Остановить прослушивание', settings: 'Настройки звука',
    reciter: 'Чтец', speed: 'Скорость', repeat: 'Повторять каждый аят', range: 'Повтор отрезка (А–Б)',
    from: 'С аята', to: 'По аят', clearRange: 'Сбросить отрезок', rangeTimes: 'Сколько кругов', rangeInf: 'Повторять без ограничения', rangeBad: 'Начальный аят не может быть после конечного',
    autoNext: 'Переходить к следующей суре', back: 'К текущему аяту', loading: 'Загрузка…',
    errLoad: 'Не удалось загрузить аудио. Попробуйте ещё раз чуть позже.',
    errOffline: 'Нет подключения к интернету — аудио не загружается.',
    retry: 'Повторить', album: 'Священный Коран', close: 'Закрыть', times: 'раз',
    breath: 'Дыхание чтения', breathHint: 'Мягкий свет над аятом в такт голосу чтеца. Звук не записывается.',
  },
  ar: {
    region: 'مشغل الصوت', listen: 'استمع إلى السورة', pause: 'إيقاف مؤقت', resume: 'استئناف',
    prev: 'الآية السابقة', next: 'الآية التالية', stop: 'إنهاء الاستماع', settings: 'إعدادات الصوت',
    reciter: 'القارئ', speed: 'السرعة', repeat: 'تكرار كل آية', range: 'تكرار مقطع (أ–ب)',
    from: 'من الآية', to: 'إلى الآية', clearRange: 'إلغاء المقطع', rangeTimes: 'عدد دورات المقطع', rangeInf: 'تكرار بلا حد', rangeBad: 'لا يمكن أن تكون آية البداية بعد آية النهاية',
    autoNext: 'الانتقال إلى السورة التالية', back: 'العودة إلى الآية الحالية', loading: 'جارٍ التحميل…',
    errLoad: 'تعذّر تحميل الصوت. حاول مرة أخرى بعد قليل.',
    errOffline: 'لا يوجد اتصال بالإنترنت — تعذّر تحميل الصوت.',
    retry: 'أعد المحاولة', album: 'القرآن الكريم', close: 'إغلاق', times: 'مرات',
    breath: 'أنفاس التلاوة', breathHint: 'ضوء هادئ على الآية يتبع صوت القارئ. لا يُسجَّل أي صوت.',
  },
  tr: {
    region: 'Ses oynatıcı', listen: 'Sureyi dinle', pause: 'Duraklat', resume: 'Devam et',
    prev: 'Önceki ayet', next: 'Sonraki ayet', stop: 'Dinlemeyi bitir', settings: 'Ses ayarları',
    reciter: 'Kâri', speed: 'Hız', repeat: 'Her ayeti tekrarla', range: 'Aralığı tekrarla (A–B)',
    from: 'Başlangıç', to: 'Bitiş', clearRange: 'Aralığı kaldır', rangeTimes: 'Aralık kaç tur', rangeInf: 'Durmadan tekrarla', rangeBad: 'Başlangıç ayeti bitişten sonra olamaz',
    autoNext: 'Sure bitince sonrakine geç', back: 'Geçerli ayete dön', loading: 'Yükleniyor…',
    errLoad: 'Ses dosyası yüklenemedi. Biraz sonra tekrar deneyin.',
    errOffline: 'İnternet bağlantısı yok — ses yüklenemiyor.',
    retry: 'Tekrar dene', album: 'Kur’an-ı Kerim', close: 'Kapat', times: 'kez',
    breath: 'Tilavetin nefesi', breathHint: 'Okunan ayetin üzerinde kârinin sesine eşlik eden yumuşak ışık. Ses kaydedilmez.',
  },
}

// A–B dövrə sayı — bütöv ifadə (cəm qaydası dilə görə)
const ROUNDS = {
  az: k => `${k} dövrə`,
  en: k => (k === 1 ? '1 round' : `${k} rounds`),
  ru: k => (k === 1 ? '1 круг' : k < 5 ? `${k} круга` : `${k} кругов`),
  ar: k => (k === 1 ? 'دورة واحدة' : k === 2 ? 'دورتان' : `${k} دورات`),
  tr: k => `${k} tur`,
}
export const roundsLabel = (k, lang) => (ROUNDS[lang] || ROUNDS.en)(k)

const ARTWORK = [{ src: '/android-chrome-512x512.png?v=2', sizes: '512x512', type: 'image/png' }]
// Fayl bu müddətdə başlamasa (asılı qalan bağlantı) — növbəti mənbə sınanır
const STALL_MS = 15000
// Yuxu taymeri: vaxt çatandan sonra ayə bu qədər uzanarsa — yumşaq dayandır; səsin azalma müddəti
const SLEEP_GRACE_MS = 120000
const SLEEP_FADE_S = 8
const isTyping = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
// Boşluq düymədə/linkdə öz işini görsün (düyməni basır)
const isControl = el => !!el && !!el.closest?.('button, a[href], summary, [role="button"], [role="slider"], [role="checkbox"]')
// Bir anda tək qiraət: oxumağa başlayan mühərrik bu hadisəni göndərir, qalanları fasiləyə keçir
const CLAIM_EVENT = 'qm-quran-audio-claim'

/**
 * Səs mühərriki.
 * surahNumber — açıq surə (dəyişəndə səs dayanır; "növbəti surəyə keç" istisnadır)
 * verses      — [{ n, g }] (surə yüklənməyibsə null)
 * onFollow(n) — cari ayəni ekrana gətir; onSurahEnd() — növbəti surəni aç
 * onFinished(s) — surə sona qədər dinlənildi (avtomatik keçid yoxdur): "bitirdiniz" kartı üçün
 * mediaTitle(n) — kilid ekranı üçün başlıq ("Fatihə, 3-cü ayə")
 * controls    — klaviatura qısayolları və "istifadəçi sürüşdürdü" izləməsi (susmaya görə: verses varsa)
 * breath      — «Tilavətin nəfəsi» üçün CORS-lu faylı analizatora qoşmağa icazə (yalnız QuranAudioEngine)
 */
export function useQuranPlayer({ surahNumber, verses, lang, onFollow, onSurahEnd, onFinished, mediaTitle, controls, breath = false }) {
  const [prefs, setPrefs] = useState(readAudioPrefs)
  const [current, setCurrent] = useState(null)
  const [status, setStatus] = useState('idle')        // idle | loading | playing | paused | error
  const [errorKind, setErrorKind] = useState(null)     // load | offline
  const [range, setRangeState] = useState(null)        // { from, to, times } | null (times 0 — sonsuz)
  const [rangePass, setRangePass] = useState(1)        // A–B aralığının neçənci dövrəsi
  const [detached, setDetached] = useState(false)      // istifadəçi özü sürüşdürüb
  const [repeatNo, setRepeatNo] = useState(1)          // cari ayənin neçənci oxunuşu
  const [sleep, setSleepState] = useState(null)        // null | { mode: 'min', min, from, at } | { mode: 'surah', from }
  const [breathPref, setBreathPref] = useState(() => (breath ? readBreathOn() : false))
  const [, setRouted] = useState(0)                    // element analizatora qoşuldu → yenidən render (breathing)

  const r = useRef({}).current
  r.prefs = prefs
  r.range = range
  r.verses = verses
  r.surah = surahNumber
  r.lang = lang
  r.onFollow = onFollow
  r.onSurahEnd = onSurahEnd
  r.onFinished = onFinished
  r.mediaTitle = mediaTitle
  r.breathOpt = breath
  r.breathPref = breathPref
  if (r.els === undefined) { r.els = []; r.cur = 0; r.src = 0; r.rep = 1; r.current = null; r.status = 'idle'; r.detached = false; r.sleep = null; r.pass = 1 }

  const api = useMemo(() => {
    const setSt = s => { r.status = s; setStatus(s) }
    const setCur = n => { r.current = n; setCurrent(n) }
    const curEl = () => r.els[r.cur]
    const otherEl = () => r.els[1 - r.cur]
    const verseOf = n => r.verses?.find(v => v.n === n)
    const keyOf = (n, i) => `${r.prefs.reciter}|${r.surah}|${n}|${i}`
    // «Tilavətin nəfəsi» istənilirmi (seçim açıq, brauzer uyğundur, hərəkət azaldılmayıb)
    const wantBreath = () => r.breathOpt && r.breathPref && breathSupported() && !motionReduced()
    const sourcesOf = n => {
      const v = verseOf(n)
      if (!v) return []
      const list = ayahSources(r.prefs.reciter, { g: v.g, s: r.surah, a: n })
      return wantBreath() ? preferCors(list, r.prefs.reciter) : list
    }
    const clearStall = () => { clearTimeout(r.stall); r.stall = null }
    const armStall = () => {
      clearStall()
      r.stall = setTimeout(() => { if (r.status === 'loading') onError(curEl()) }, STALL_MS)
    }

    // Faylı elementə yüklə. Qaytarır: istifadə olunacaq element (analizatora qoşulmuş element
    // CORS-suz fayl oxuya bilməz — səssiz qalardı; onda təzə element yaradılır) və ya null
    function load(el, n, i) {
      const url = sourcesOf(n)[i]
      if (!url) return null
      const cors = wantBreath() && isCorsAudioUrl(url)
      if (el._routed && !(cors && breathRunning())) el = freshEl(el)
      // crossOrigin src-dən ƏVVƏL: yalnız CORS başlığı göndərən ünvanda (yoxsa fayl yüklənməzdi)
      if (cors) el.crossOrigin = 'anonymous'
      else if (el.hasAttribute?.('crossorigin')) el.removeAttribute('crossorigin')
      el._cors = cors
      el._qkey = keyOf(n, i)
      el._failed = null
      el._resumeAt = 0
      el.preload = 'auto'
      el.src = url
      el.defaultPlaybackRate = r.prefs.rate
      el.playbackRate = r.prefs.rate
      return el
    }
    // Qoşulmuş elementi kontekst dayananda (səssiz qalmasın) eyni fayl + eyni yerlə təzəsi ilə əvəz et
    function rescue(old) {
      const key = old._qkey
      const src = old.currentSrc || old.src
      const t = old.currentTime || 0
      const el = freshEl(old)
      if (key && src) {
        el._qkey = key
        el._failed = null
        el._cors = false
        el._resumeAt = t > 0.25 ? t : 0
        el.preload = 'auto'
        el.src = src
        el.defaultPlaybackRate = r.prefs.rate
      }
      return el
    }
    function playEl(el) {
      if (el._routed && !breathRunning()) el = rescue(el)
      else if (el._cors && !el._routed && wantBreath()) routeElement(el)
      el.playbackRate = r.prefs.rate
      let p
      try { p = el.play() } catch (e) { p = Promise.reject(e) }
      if (p?.catch) {
        p.catch(err => {
          if (el !== curEl()) return
          // Brauzer avtomatik oynatmanı bloklayıb — sadəcə fasilə vəziyyəti
          if (err?.name === 'NotAllowedError') { clearStall(); setSt('paused') }
          // AbortError — yeni fayl köhnəni əvəz etdi; NotSupportedError — "error" hadisəsi özü gələcək
        })
      }
    }
    function makeEl() {
      const el = trackMedia(new Audio())
      el.preload = 'auto'
      el.addEventListener('ended', () => { if (el === curEl()) onEnded() })
      el.addEventListener('error', () => { if (el === curEl() && el._qkey) onError(el) })
      el.addEventListener('playing', () => {
        if (el !== curEl()) return
        clearStall(); setErrorKind(null); setSt('playing')
      })
      el.addEventListener('waiting', () => {
        if (el !== curEl() || el.paused) return
        setSt('loading'); armStall()
      })
      // Kənardan fasilə (qulaqlıq, sistem) — vəziyyət yenilənsin
      el.addEventListener('pause', () => {
        if (el !== curEl() || el.ended || r.switching) return
        if (r.status === 'playing' || r.status === 'loading') { clearStall(); setSt('paused') }
      })
      // rescue(): təzə element köhnənin qaldığı yerdən davam edir
      el.addEventListener('loadedmetadata', () => {
        if (!el._resumeAt) return
        try { el.currentTime = el._resumeAt } catch { /* */ }
        el._resumeAt = 0
      })
      return el
    }
    function ensureEls() {
      if (r.els.length) return
      for (let i = 0; i < 2; i++) r.els.push(makeEl())
    }
    function freshEl(old) {
      const i = r.els.indexOf(old)
      r.switching = true
      try { old.pause() } catch { /* */ }
      old._qkey = null
      old.removeAttribute('src')
      try { old.load() } catch { /* köhnə brauzer */ }
      r.switching = false
      const el = makeEl()
      if (i >= 0) r.els[i] = el
      return el
    }
    const claim = () => { try { window.dispatchEvent(new CustomEvent(CLAIM_EVENT, { detail: r })) } catch { /* */ } }

    // Növbəti ayə: A–B aralığı varsa — sonda başlanğıca qayıdır (dövrə sayı bitibsə null)
    const has = n => !!verseOf(n)
    const stepOf = n => rangeNext(n, r.range, r.pass, has)
    function nextOf(n) { return stepOf(n).next }
    const setPass = p => { r.pass = p; setRangePass(p) }
    function preloadNext(n) {
      const nx = nextOf(n)
      const o = otherEl()
      if (nx == null || !o) return
      if (o._qkey !== keyOf(nx, 0)) load(o, nx, 0)
    }
    function follow(n, prev) {
      if (r.detached) {
        // İstifadəçi sürüşdürüb, amma əvvəlki ayə hələ də ekrandadırsa — o "buradadır"
        const el = prev ? document.getElementById(`ayah-${prev}`) : null
        const rect = el?.getBoundingClientRect()
        if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) return
        r.detached = false; setDetached(false)
      }
      r.onFollow?.(n)
    }

    // keepPass — aralığın öz addımı (onEnded); əl ilə başlanğıc dövrəni 1-dən sayır
    function start(n, { followIt = true, keepPass = false } = {}) {
      if (!verseOf(n)) return
      ensureEls()
      clearStall()
      const prev = r.current
      r.src = 0; r.rep = 1; setRepeatNo(1)
      if (!keepPass && r.pass !== 1) setPass(1)
      const want = keyOf(n, 0)
      let el = curEl()
      const o = otherEl()
      if (wantBreath()) primeBreath()
      claim()
      if (o._qkey === want && o.readyState >= 2 && document.visibilityState === 'visible' && (!o._routed || breathRunning())) {
        // Hazır element — boşluqsuz keçid
        r.switching = true
        el.pause()
        r.switching = false
        r.cur = 1 - r.cur
        el = o
        try { el.currentTime = 0 } catch { /* hələ metadata yoxdur */ }
      } else if (el._qkey !== want) {
        r.switching = true
        el = load(el, n, 0) || el
        r.switching = false
      } else {
        try { el.currentTime = 0 } catch { /* */ }
      }
      setCur(n)
      setErrorKind(null)
      setSt('loading')
      armStall()
      playEl(el)
      preloadNext(n)
      if (followIt) follow(n, prev)
    }

    // ── Yuxu taymeri ──
    const setVol = v => { for (const el of r.els) { try { el.volume = v } catch { /* iOS: həcm yalnız oxunur */ } } }
    const sleepDue = () => r.sleep?.mode === 'min' && Date.now() >= r.sleep.at
    function setSleep(v) {
      const now = Date.now()
      const next = v === 'surah' ? { mode: 'surah', from: now }
        : Number(v) > 0 ? { mode: 'min', min: Number(v), from: now, at: now + Number(v) * 60000 } : null
      r.sleep = next
      setSleepState(next)
      setVol(1)
    }
    // Taymer bitdi: fasilə (cari ayə yadda qalır — "Davam et" işləyir), həcm bərpa olunur
    function finishSleep() {
      r.sleep = null
      setSleepState(null)
      pause()
      setVol(1)
    }
    // Hər saniyə (useEffect): vaxt çatıbsa — ayənin son saniyələrində səsi azalt; uzun ayədə dayandır
    function sleepTick() {
      if (!sleepDue()) return
      const el = curEl()
      if (!el || r.status !== 'playing') return
      if (Date.now() - r.sleep.at > SLEEP_GRACE_MS) { finishSleep(); return }
      const left = (el.duration || 0) - (el.currentTime || 0)
      if (Number.isFinite(left) && left > 0 && left < SLEEP_FADE_S) setVol(Math.max(0.15, left / SLEEP_FADE_S))
    }

    function onEnded() {
      const n = r.current
      if (n == null) return
      // Yuxu vaxtı çatıb — növbəti ayəyə keçmədən dayan (ayə ortada kəsilmir)
      if (sleepDue()) { finishSleep(); return }
      if (r.rep < r.prefs.repeat) {
        r.rep += 1; setRepeatNo(r.rep)
        const el = curEl()
        try { el.currentTime = 0 } catch { /* */ }
        playEl(el)
        return
      }
      const step = stepOf(n)
      const nx = step.next
      // "Surənin sonu": son ayə (və ya A–B aralığının sonu) bitdi — dayan
      if (r.sleep?.mode === 'surah' && (nx == null || nx <= n)) { finishSleep(); return }
      // A–B aralığının bütün dövrələri bitdi — dayan (surə "bitirilmiş" sayılmır, növbəti surəyə keçilmir)
      if (step.done) { setPass(1); stop(); return }
      if (nx != null) { if (step.pass !== r.pass) setPass(step.pass); start(nx, { keepPass: true }); return }
      // Surənin sonu
      if (r.prefs.autoNext && r.surah < 114 && r.onSurahEnd) {
        r.autoContinue = true
        setSt('loading')
        r.onSurahEnd()
        return
      }
      // Surə sona qədər dinlənildi (növbəti surəyə avtomatik keçid yoxdur) — "bitirdiniz" kartı
      const done = r.surah
      stop()
      r.onFinished?.(done)
    }

    function onError(el) {
      if (!el || el !== curEl() || el._failed === el._qkey) return
      el._failed = el._qkey
      clearStall()
      const n = r.current
      const srcs = n == null ? [] : sourcesOf(n)
      if (r.src + 1 < srcs.length) {
        // Ehtiyat mənbə
        r.src += 1
        r.switching = true
        const nel = load(el, n, r.src) || el
        r.switching = false
        setSt('loading'); armStall()
        playEl(nel)
        return
      }
      r.switching = true
      try { el.pause() } catch { /* */ }
      r.switching = false
      setErrorKind(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'load')
      setSt('error')
    }

    function stop() {
      clearStall()
      r.autoContinue = false
      if (r.sleep) { r.sleep = null; setSleepState(null) }
      setVol(1)
      r.switching = true
      for (const el of r.els) {
        el.pause()
        el._qkey = null
        el.removeAttribute('src')
        try { el.load() } catch { /* köhnə brauzer */ }
      }
      r.switching = false
      setCur(null)
      setErrorKind(null)
      setSt('idle')
      r.detached = false; setDetached(false)
    }
    function pause() {
      const el = curEl()
      if (!el) return
      clearStall()
      r.switching = true
      el.pause()
      r.switching = false
      setSt('paused')
    }
    function resume() {
      const n = r.current
      if (n == null) { start(r.range?.from ?? 1); return }
      const el = curEl()
      // Qari dəyişib və ya xəta olub — ayə yenidən yüklənir
      if (r.status === 'error' || !el || el._qkey !== keyOf(n, r.src)) { start(n); return }
      if (wantBreath()) primeBreath()
      claim()
      setSt('loading'); armStall()
      playEl(el)
    }
    function toggle(n) {
      if (n != null && n !== r.current) { r.detached = false; setDetached(false); start(n, { followIt: false }); return }
      if (r.status === 'playing' || r.status === 'loading') pause()
      else resume()
    }
    // Əl ilə növbəti/əvvəlki: aralığın dövrə sayğacı saxlanılır
    const next = () => { const n = r.current; if (n != null && verseOf(n + 1)) start(n + 1, { keepPass: true }) }
    const prev = () => { const n = r.current; if (n != null && verseOf(n - 1)) start(n - 1, { keepPass: true }) }
    const retry = () => { const n = r.current; if (n != null) start(n) }
    const backToCurrent = () => {
      r.detached = false; setDetached(false)
      if (r.current != null) r.onFollow?.(r.current, { force: true })
    }
    const detach = () => { if (!r.detached) { r.detached = true; setDetached(true) } }

    const savePrefs = patch => {
      const p = { ...r.prefs, ...patch }
      r.prefs = p
      setPrefs(p)
      writeAudioPrefs(p)
      return p
    }
    const setReciter = id => {
      if (id === r.prefs.reciter) return
      savePrefs({ reciter: id })
      // Oxuyursa — cari ayə yeni qaridən əvvəldən; fasilədədirsə — "Davam et" yeni qarini yükləyir
      if (r.current != null && (r.status === 'playing' || r.status === 'loading')) start(r.current, { followIt: false })
      else if (r.current != null) preloadNext(r.current)
    }
    const setRate = rate => {
      savePrefs({ rate })
      for (const el of r.els) { el.defaultPlaybackRate = rate; el.playbackRate = rate }
    }
    const setRepeat = repeat => savePrefs({ repeat })
    const setAutoNext = autoNext => savePrefs({ autoNext })
    const setRange = rg => {
      const next = rg ? { from: rg.from, to: rg.to, times: normTimes(rg.times) } : null
      // Yalnız dövrə sayı dəyişibsə — cari dövrə saxlanılır; yeni aralıq 1-ci dövrədən
      const sameSpan = next && r.range && r.range.from === next.from && r.range.to === next.to
      r.range = next
      setRangeState(next)
      if (!sameSpan) setPass(1)
      if (r.current != null) preloadNext(r.current)
    }
    // Yeni surə gəldi: "növbəti surəyə keç" gözləyirsə — 1-ci ayədən başla
    const surahChanged = () => {
      r.range = null; setRangeState(null); setPass(1)
      if (!r.autoContinue) stop()
    }
    const versesReady = () => {
      if (r.autoContinue && r.verses?.length) { r.autoContinue = false; start(1) }
    }
    const destroy = () => { stop(); r.els = [] }
    // Kontekst dayandı (sistem, qulaqlıq) — qoşulmuş element səssiz qalmasın: təzə elementlə davam
    const rescueRouted = () => {
      const el = curEl()
      if (!el?._routed || breathRunning()) return
      if (r.status !== 'playing' && r.status !== 'loading') return
      const f = rescue(el)
      setSt('loading'); armStall()
      playEl(f)
    }
    // Başqa mühərrik oxumağa başladı və ya səhifədə başqa səs/video oynadı — fasilə
    const yieldTo = () => { if (r.status === 'playing' || r.status === 'loading') pause() }
    const isOwnEl = el => r.els.includes(el)
    // Kontekst ilk toxunuşdan bir az sonra işə düşür — oxunan CORS-lu ayə elə o an qoşulur
    const routeCurrent = () => {
      const el = curEl()
      if (!el || !el._cors || el._routed || !wantBreath() || r.status !== 'playing') return
      if (routeElement(el)) setRouted(x => x + 1)
    }
    const setBreath = on => { writeBreathOn(on); r.breathPref = on; setBreathPref(on) }
    // v5.8: Zen vizualizatoru üçün — oxunan yer (saniyə); səs elementinə toxunulmur
    const time = () => curEl()?.currentTime || 0
    // Cari ayənin oxunan hissəsi 0…1 (mini-pleyerin halqası)
    const frac = () => {
      const el = curEl()
      const d = el?.duration
      return d > 0 && Number.isFinite(d) ? Math.min(1, (el.currentTime || 0) / d) : 0
    }
    return { start, toggle, pause, resume, next, prev, stop, retry, backToCurrent, detach, setReciter, setRate, setRepeat, setAutoNext, setRange, surahChanged, versesReady, destroy, time, frac, setSleep, sleepTick, rescueRouted, routeCurrent, yieldTo, isOwnEl, setBreath }
  }, [r])

  // Tək qiraət: başqa mühərrik başladı (CLAIM_EVENT) və ya səhifədə DOM-dakı başqa səs oynadı
  useEffect(() => {
    const onClaim = e => { if (e.detail !== r) api.yieldTo() }
    const onPlay = e => {
      const t = e.target
      if (!t || t.muted || api.isOwnEl(t) || !(t instanceof HTMLMediaElement)) return
      api.yieldTo()
    }
    window.addEventListener(CLAIM_EVENT, onClaim)
    document.addEventListener('play', onPlay, true)
    return () => { window.removeEventListener(CLAIM_EVENT, onClaim); document.removeEventListener('play', onPlay, true) }
  }, [api, r])
  // «Tilavətin nəfəsi»: kontekst dayananda qoşulmuş elementi xilas et
  useEffect(() => {
    if (!breath) return undefined
    return onBreathState(st => { if (st === 'running') api.routeCurrent(); else api.rescueRouted() })
  }, [breath, api])

  // Surə dəyişdi / oxuyucu bağlandı → səs dayanır
  const firstRef = useRef(true)
  useEffect(() => {
    if (firstRef.current) { firstRef.current = false; return }
    api.surahChanged()
  }, [surahNumber, api])
  useEffect(() => { if (verses) api.versesReady() }, [verses, api])
  useEffect(() => () => api.destroy(), [api])

  // Yuxu taymeri: saniyədə bir yoxlama (state yenilənmir — səhifə yenidən render olunmur)
  const sleepOn = !!sleep
  useEffect(() => {
    if (!sleepOn) return undefined
    const id = setInterval(() => api.sleepTick(), 1000)
    return () => clearInterval(id)
  }, [sleepOn, api])

  // İstifadəçi özü sürüşdürür (təkər, toxunuş, klaviatura) → məcburi izləmə dayanır
  const ctl = controls ?? !!verses
  const active = ctl && current != null && (status === 'playing' || status === 'loading')
  useEffect(() => {
    if (!active) return undefined
    const onInput = () => api.detach()
    const onKey = e => { if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key) && !isTyping(e.target)) api.detach() }
    window.addEventListener('wheel', onInput, { passive: true })
    window.addEventListener('touchmove', onInput, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onInput)
      window.removeEventListener('touchmove', onInput)
      window.removeEventListener('keydown', onKey)
    }
  }, [active, api])

  // Klaviatura: boşluq — oynat/dayandır; ←/→ — ayə (RTL-də güzgülənir)
  const enabled = ctl
  useEffect(() => {
    if (!enabled) return undefined
    const onKey = e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || isTyping(e.target)) return
      if (e.code === 'Space' || e.key === ' ') {
        if (isControl(e.target)) return
        e.preventDefault()
        api.toggle()
        return
      }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && r.current != null) {
        if (e.target?.closest?.('[role="dialog"], [role="group"]')) return
        e.preventDefault()
        const rtl = (document.documentElement.getAttribute('dir') || document.dir) === 'rtl'
        const forward = (e.key === 'ArrowRight') !== rtl
        if (forward) api.next(); else api.prev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, api, r])

  // ── Media Session: kilid ekranı, qulaqlıq düymələri ──
  const reciterLabel = reciterName(prefs.reciter, lang)
  const album = (pickUi(PLAYER_LABELS, lang)).album
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null
    if (!ms) return
    if (current == null) {
      // Yalnız öz sessiyasını təmizləyir — boş mühərrik (başqa səhifənin) qlobal qiraətin başlığını silməsin
      if (r.msOwner) { r.msOwner = false; try { ms.metadata = null; ms.playbackState = 'none' } catch { /* */ } }
      return
    }
    if (status !== 'playing' && status !== 'loading' && !r.msOwner) return
    r.msOwner = true
    try {
      if (typeof window.MediaMetadata === 'function') {
        ms.metadata = new window.MediaMetadata({
          title: r.mediaTitle ? r.mediaTitle(current) : String(current),
          artist: reciterLabel,
          album,
          artwork: ARTWORK,
        })
      }
      ms.playbackState = status === 'playing' || status === 'loading' ? 'playing' : 'paused'
    } catch { /* köhnə brauzer */ }
  }, [current, status, reciterLabel, album, lang, surahNumber, r])
  // Düymələr yalnız sessiya olanda; oxumağa başlayanda yenidən qoşulur (başqa mühərrik onları götürmüş ola bilər)
  const live = current != null
  const sounding = status === 'playing'
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null
    if (!ms || !live) return undefined
    const handlers = {
      play: () => api.resume(),
      pause: () => api.pause(),
      nexttrack: () => api.next(),
      previoustrack: () => api.prev(),
      stop: () => api.stop(),
    }
    for (const [k, fn] of Object.entries(handlers)) { try { ms.setActionHandler(k, fn) } catch { /* dəstəklənmir */ } }
    return () => { for (const k of Object.keys(handlers)) { try { ms.setActionHandler(k, null) } catch { /* */ } } }
  }, [api, live, sounding])

  const breathAvail = breath && breathSupported()
  const breathing = breathAvail && breathPref && status === 'playing' && !!r.els[r.cur]?._routed
  return {
    ...api, prefs, current, status, errorKind, range, rangePass, detached, repeatNo, reciterLabel, sleep,
    surah: surahNumber, breathAvail, breathPref, breathing, analyser: getAnalyser,
  }
}

// ── Səhifələr arası dinləmə: tətbiq səviyyəsindəki mühərrik ──
// Surənin ayələri ({ n, g }) mühərrikin özündə hesablanır (utils/quranMap) — oxuyucu bağlı
// olmasa da (başqa səhifə) növbəti ayə və "növbəti surəyə keç" işləyir.
const versesOf = s => (s >= 1 && s <= 114
  ? Array.from({ length: AYAH_COUNTS[s - 1] }, (_, i) => ({ n: i + 1, g: SURAH_START[s - 1] + i + 1 }))
  : null)

/**
 * App-dəki QuranAudioHost bir dəfə mount edir (QuranPage qeyd edir — kod QuranPage chunk-ındadır).
 * binding — oxuyucunun bağları (utils/quranAudioStore → bindReader); onReader — ünvan /quran-dır.
 * Qaydalar: oxuyucuda BAŞQA surə açılanda səs dayanır (əvvəlki kimi); siyahıya / başqa səhifəyə
 * keçəndə davam edir. Səhifə keçidinin çıxış animasiyasında köhnə QuranPage yeni ünvanı görüb
 * surəni "bağlayır" — onReader=false olduğu üçün bu nəzərə alınmır.
 */
export const QuranAudioEngine = memo(function QuranAudioEngine({ binding, onReader }) {
  const { lang } = useLang()
  const bound = onReader && binding ? binding : null
  const [surah, setSurah] = useState(null)
  // Son işlənən bağ: { id, surah } — yalnız oxuyucunun surəsi DƏYİŞƏNDƏ reaksiya (render zamanı törənən vəziyyət)
  const [seen, setSeen] = useState(null)
  if (bound && (seen?.id !== bound.id || seen.surah !== bound.surah)) {
    setSeen({ id: bound.id, surah: bound.surah })
    if (bound.surah != null && bound.surah !== surah) setSurah(bound.surah)
  }
  const sameSurah = !!bound && bound.surah === surah
  const ref = useRef({})
  ref.current.bound = sameSurah ? bound : null
  ref.current.surah = surah
  ref.current.lang = lang

  const computed = useMemo(() => versesOf(surah), [surah])
  const verses = sameSurah && bound.verses ? bound.verses : computed
  const onFollow = useCallback((n, o) => { ref.current.bound?.onFollow?.(n, o) }, [])
  const onSurahEnd = useCallback(() => {
    const b = ref.current.bound
    setSurah(s => (s && s < 114 ? s + 1 : s))
    b?.onSurahEnd?.()
  }, [])
  const mediaTitle = useCallback((n) => {
    const { bound: b, surah: s, lang: l } = ref.current
    if (b?.mediaTitle) return b.mediaTitle(n)
    return `${surahLabel(s, l)} ${s}:${n}`
  }, [])

  const player = useQuranPlayer({
    surahNumber: surah, verses, lang, onFollow, onSurahEnd, onFinished: markSurahFinished, mediaTitle,
    controls: sameSurah && !!bound.verses, breath: true,
  })
  const total = verses?.length || 0
  const surahName = surah ? surahLabel(surah, lang) || String(surah) : ''
  const snap = { ...player, total, surahName }
  useLayoutEffect(() => { publishPlayer(snap) })
  useLayoutEffect(() => () => publishPlayer(null), [])
  return null
})

// Mühərrik hələ mount olmayıb (ilk kadr, prerender ilə eyni) — boş, sakit pleyer
const noop = () => {}
const STUB = Object.freeze({
  ...Object.fromEntries(['start', 'toggle', 'pause', 'resume', 'next', 'prev', 'stop', 'retry', 'backToCurrent', 'detach',
    'setReciter', 'setRate', 'setRepeat', 'setAutoNext', 'setRange', 'surahChanged', 'versesReady', 'destroy', 'setSleep',
    'sleepTick', 'rescueRouted', 'routeCurrent', 'yieldTo', 'setBreath'].map(k => [k, noop])),
  time: () => 0, frac: () => 0, isOwnEl: () => false, analyser: () => null,
  prefs: Object.freeze({ reciter: DEFAULT_RECITER, rate: 1, repeat: 1, autoNext: false }),
  current: null, status: 'idle', errorKind: null, range: null, rangePass: 1, detached: false, repeatNo: 1, reciterLabel: '',
  sleep: null, surah: null, breathAvail: false, breathPref: false, breathing: false, total: 0, surahName: '',
})

/** Quran oxuyucusu: tətbiq səviyyəsindəki mühərriki qeyd edir və onun vəziyyətini qaytarır */
export function useQuranAudio() {
  useLayoutEffect(() => { registerEngine(QuranAudioEngine) }, [])
  return useSyncExternalStore(storeSub, getPlayer, getNull) || STUB
}

// ── İkonlar (yalnız stroke/fill currentColor) ──
function PlayGlyph() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4C8.9 4.3 8 4.8 8 5.6z" fill="currentColor" /></svg>
}
function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    </svg>
  )
}
// Əvvəlki / növbəti — ərəbcədə güzgülənir (qpl-flip)
function SkipGlyph({ back }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={`qpl-flip${back ? ' qpl-flip--back' : ''}`}>
      <path d="M6 6.2v11.6c0 .7.8 1.1 1.4.7l8.6-5.8c.5-.4.5-1.1 0-1.5L7.4 5.5C6.8 5.1 6 5.5 6 6.2z" fill="currentColor" />
      <rect x="16.5" y="5.5" width="2.2" height="13" rx="1.1" fill="currentColor" />
    </svg>
  )
}
function RepeatGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 2.5 20.5 6 17 9.5" /><path d="M3.5 11.5V10a4 4 0 0 1 4-4h13" />
      <path d="M7 21.5 3.5 18 7 14.5" /><path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13" />
    </svg>
  )
}

// Onluq ayırıcı: az/ru/tr — vergül (brauzerin ICU-su az dilini həmişə tanımır)
const fmtRate = (rate, lang) => `${String(rate).replace('.', /^(az|ru|tr)$/.test(lang) ? ',' : '.')}×`

/**
 * Yapışqan mini-pleyer (oxuyucunun altında).
 * player — useQuranPlayer()-in nəticəsi; total — surədəki ayə sayı;
 * verseLabel(n) — "3-cü ayə"
 */
export default function QuranPlayer({ player, lang, total, verseLabel }) {
  const L = pickUi(PLAYER_LABELS, lang)
  const { current, status, errorKind, prefs, range, rangePass, detached, repeatNo, reciterLabel, sleep } = player
  const reducedDecor = useReduced('decor')
  const [open, setOpen] = useState(false)
  const panelRef = useRef(null)
  const toggleBtnRef = useRef(null)
  const idle = current == null
  const busy = status === 'playing' || status === 'loading'
  // 2026-11-29: boş (heç nə oxunmayıb) pleyer ilk ekranda ayələrin üstünə düşmür — öz yerində (axında)
  // durur; istifadəçi bir az sürüşəndə və ya tilavət başlayanda yapışqan olur. Sticky yer tutmur —
  // sinif dəyişəndə səhifə tullanmır. (Ayə 1-in düymələri zolağın arxasında qalırdı — WCAG 2.5.8 / 2.4.11)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!idle || scrolled || typeof window === 'undefined') return undefined
    const on = () => { if (window.scrollY > 160) setScrolled(true) }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [idle, scrolled])
  const resting = idle && !scrolled
  const mainLabel = idle ? L.listen : busy ? L.pause : L.resume

  // Panel: kənara klik / Esc bağlayır
  useEffect(() => {
    if (!open) return undefined
    const onDown = e => {
      if (panelRef.current?.contains(e.target) || toggleBtnRef.current?.contains(e.target)) return
      setOpen(false)
    }
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); toggleBtnRef.current?.focus() } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  // A–B aralığı: iki sahə; hər ikisi düzgündürsə tətbiq olunur
  const [rangeFrom, setRangeFrom] = useState('')
  const [rangeTo, setRangeTo] = useState('')
  useEffect(() => {
    setRangeFrom(range ? String(range.from) : '')
    setRangeTo(range ? String(range.to) : '')
  }, [range])
  const fromN = Number(rangeFrom); const toN = Number(rangeTo)
  const validNum = n => Number.isInteger(n) && n >= 1 && n <= total
  const rangeBad = rangeFrom !== '' && rangeTo !== '' && validNum(fromN) && validNum(toN) && fromN > toN
  // Dövrə sayı: aralıq hələ yoxdursa seçim burada gözləyir (0 — sonsuz, əvvəlki davranış)
  const [pendingTimes, setPendingTimes] = useState(0)
  const rangeTimes = range ? normTimes(range.times) : pendingTimes
  const applyRange = (fStr, tStr) => {
    const f = Number(fStr); const t = Number(tStr)
    if (fStr !== '' && tStr !== '' && validRange(f, t, total)) {
      if (!range || range.from !== f || range.to !== t) player.setRange({ from: f, to: t, times: rangeTimes })
    }
  }
  const pickTimes = k => {
    haptic()
    setPendingTimes(k)
    if (range) player.setRange({ ...range, times: k })
  }

  const cycleRate = () => {
    haptic()
    const i = SPEEDS.indexOf(prefs.rate)
    player.setRate(SPEEDS[(i + 1) % SPEEDS.length])
  }
  const onMain = () => {
    haptic()
    if (idle) player.start(range?.from ?? 1)
    else player.toggle()
  }

  const repeatInfo = prefs.repeat > 1 ? `${repeatNo}/${prefs.repeat}` : ''
  const statusText = status === 'loading' ? L.loading : reciterLabel

  return (
    <section className={`qpl ui-enter-rise${idle ? ' is-idle' : ''}${resting ? ' is-rest' : ''}${busy ? ' is-busy' : ''}`} aria-label={L.region}>
      {/* Cari ayəyə qayıt — istifadəçi özü sürüşdürəndə */}
      {detached && !idle && (
        <button type="button" className="qpl__back ui-enter-pop" onClick={() => { haptic(); player.backToCurrent() }}>
          <Icon name="target" size={16} />{L.back}
        </button>
      )}
      {status === 'error' && (
        <div className="qpl__error" role="alert">
          <Icon name="alert" size={18} />
          <span className="qpl__error-text">{errorKind === 'offline' ? L.errOffline : L.errLoad}</span>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => { haptic(); player.retry() }}>
            <Icon name="refresh" className="ui-btn__icon" />{L.retry}
          </button>
        </div>
      )}
      <div className="qpl__bar">
        <div className="qpl__transport">
          {!idle && (
            <button type="button" className="qpl__btn" onClick={() => { haptic(); player.prev() }}
              disabled={current <= 1} aria-label={L.prev} title={L.prev}>
              <SkipGlyph back />
            </button>
          )}
          <button type="button" className={`qpl__main${idle ? ' qpl__main--wide' : ''}`} onClick={onMain}
            aria-label={mainLabel} title={mainLabel} aria-keyshortcuts="Space">
            <span className="qpl__main-icon" aria-hidden="true">
              <span className={`qpl__glyph${busy ? '' : ' is-on'}`}><PlayGlyph /></span>
              <span className={`qpl__glyph${busy ? ' is-on' : ''}`}><PauseGlyph /></span>
              {status === 'loading' && <span className="qpl__spin" />}
            </span>
            {idle && <span className="qpl__main-text">{L.listen}</span>}
          </button>
          {!idle && (
            <button type="button" className="qpl__btn" onClick={() => { haptic(); player.next() }}
              disabled={current >= total} aria-label={L.next} title={L.next}>
              <SkipGlyph />
            </button>
          )}
        </div>
        <div className="qpl__info" aria-live="polite">
          {!idle && (
            <span className="qpl__verse">
              <span className="qpl__verse-label">{verseLabel(current)}</span>
              <span className="qpl__verse-of ui-num" dir="ltr">{current} / {total}</span>
            </span>
          )}
          <span className="qpl__reciter">{statusText}</span>
        </div>
        <div className="qpl__extra">
          {repeatInfo && <span className="qpl__badge ui-num" dir="ltr" title={L.repeat}><RepeatGlyph />{repeatInfo}</span>}
          {range && <span className="qpl__badge qpl__badge--range ui-num" dir="ltr" title={L.range}>{rangeBadge(range, rangePass)}</span>}
          {sleep && <SleepBadge sleep={sleep} lang={lang} />}
          <button type="button" className="qpl__btn qpl__rate ui-num" dir="ltr" onClick={cycleRate}
            aria-label={`${L.speed}: ${fmtRate(prefs.rate, lang)}`} title={L.speed}>{fmtRate(prefs.rate, lang)}</button>
          <button type="button" ref={toggleBtnRef} className={`qpl__btn${open ? ' is-active' : ''}`}
            aria-expanded={open} aria-controls="qpl-panel" aria-label={L.settings} title={L.settings}
            onClick={() => { haptic(); setOpen(o => !o) }}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" />
            </svg>
          </button>
          {!idle && (
            <button type="button" className="qpl__btn" onClick={() => { haptic(); player.stop() }} aria-label={L.stop} title={L.stop}>
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="qpl__panel ui-enter-drop" id="qpl-panel" ref={panelRef} role="dialog" aria-label={L.settings}>
          <div className="qpl__panel-head">
            <span className="qpl__panel-title">{L.settings}</span>
            <button type="button" className="qpl__btn qpl__btn--sm" onClick={() => setOpen(false)} aria-label={L.close} title={L.close}>
              <Icon name="close" size={16} />
            </button>
          </div>
          <label className="ui-field">
            <span className="ui-field__label">{L.reciter}</span>
            <select className="ui-input qpl__select" value={prefs.reciter} onChange={e => { haptic(); player.setReciter(e.target.value) }}>
              {RECITERS.map(rc => (
                <option key={rc.id} value={rc.id}>{pickUi(rc.name, lang, 'en')}{lang !== 'ar' ? ` · ${rc.name.ar}` : ''}</option>
              ))}
            </select>
          </label>
          <div className="qpl__row">
            <span className="ui-field__label" id="qpl-speed">{L.speed}</span>
            <div className="qpl__chips" role="group" aria-labelledby="qpl-speed">
              {SPEEDS.map(s => (
                <button type="button" key={s} className="ui-chip ui-num" dir="ltr" aria-pressed={prefs.rate === s}
                  onClick={() => { haptic(); player.setRate(s) }}>{fmtRate(s, lang)}</button>
              ))}
            </div>
          </div>
          <div className="qpl__row">
            <span className="ui-field__label" id="qpl-repeat">{L.repeat}</span>
            <div className="qpl__chips" role="group" aria-labelledby="qpl-repeat">
              {REPEATS.map(k => (
                <button type="button" key={k} className="ui-chip ui-num" dir="ltr" aria-pressed={prefs.repeat === k}
                  aria-label={`${k} ${L.times}`} onClick={() => { haptic(); player.setRepeat(k) }}>{k}×</button>
              ))}
            </div>
          </div>
          <fieldset className="qpl__range">
            <legend className="ui-field__label">{L.range}</legend>
            <div className="qpl__range-row">
              <label className="qpl__range-field">
                <span className="qpl__range-label">{L.from}</span>
                <input className="ui-input ui-num" type="number" inputMode="numeric" dir="ltr" min={1} max={total} step={1}
                  value={rangeFrom} aria-invalid={rangeBad || undefined}
                  onChange={e => { setRangeFrom(e.target.value); applyRange(e.target.value, rangeTo) }} />
              </label>
              <span className="qpl__range-dash" aria-hidden="true">–</span>
              <label className="qpl__range-field">
                <span className="qpl__range-label">{L.to}</span>
                <input className="ui-input ui-num" type="number" inputMode="numeric" dir="ltr" min={1} max={total} step={1}
                  value={rangeTo} aria-invalid={rangeBad || undefined}
                  onChange={e => { setRangeTo(e.target.value); applyRange(rangeFrom, e.target.value) }} />
              </label>
              {range && (
                <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => { haptic(); player.setRange(null) }}>
                  {L.clearRange}
                </button>
              )}
            </div>
            {rangeBad && <span className="ui-field__hint qpl__hint-bad" role="alert">{L.rangeBad}</span>}
            <div className="qpl__row qpl__range-times">
              <span className="qpl__range-label" id="qpl-range-times">{L.rangeTimes}</span>
              <div className="qpl__chips" role="group" aria-labelledby="qpl-range-times" data-testid="qpl-range-times">
                {RANGE_TIMES.map(k => (
                  <button type="button" key={k} className="ui-chip ui-num" dir="ltr" aria-pressed={rangeTimes === k}
                    aria-label={k ? roundsLabel(k, lang) : L.rangeInf} title={k ? roundsLabel(k, lang) : L.rangeInf}
                    onClick={() => pickTimes(k)}>{k ? `${k}×` : '∞'}</button>
                ))}
              </div>
            </div>
          </fieldset>
          <SleepTimer player={player} lang={lang} variant="panel" />
          <label className="qpl__switch">
            <input type="checkbox" checked={prefs.autoNext} onChange={e => { haptic(); player.setAutoNext(e.target.checked) }} />
            <span className="qpl__switch-track" aria-hidden="true"><span className="qpl__switch-thumb" /></span>
            <span>{L.autoNext}</span>
          </label>
          {/* «Tilavətin nəfəsi» — yalnız uyğun brauzerdə və hərəkət azaldılmayıbsa */}
          {player.breathAvail && !reducedDecor && (
            <label className="qpl__switch qpl__switch--breath">
              <input type="checkbox" checked={!!player.breathPref} aria-describedby="qpl-breath-hint"
                onChange={e => { haptic(); player.setBreath(e.target.checked) }} data-testid="qpl-breath" />
              <span className="qpl__switch-track" aria-hidden="true"><span className="qpl__switch-thumb" /></span>
              <span className="qpl__switch-text">
                <span>{L.breath}</span>
                <span className="qpl__switch-hint" id="qpl-breath-hint">{L.breathHint}</span>
              </span>
            </label>
          )}
        </div>
      )}
    </section>
  )
}
