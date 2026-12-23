// ═══════════════════════════════════════════════════════
// QuranCarpet — «Oxuduqca toxunan xalça»: oxuduğunuz hər ayə xalçaya bir ilmə vurur
//
//   <QuranCarpet lang="az" quranHref="/quran" onOpenQuran={() => …} />
//
// • Məlumat: utils/quranLife (quran_life_v1) — AYƏ dəqiqliyində (oxuyucu: ayə ≥ 1,5 s ekranda və ya
//   səsdə; Mushaf: səhifə ≥ 10 s). Yeni izləyici yoxdur; hesab sinxronizasiyası onsuz da daşıyır.
//   Xətm tamamlanıbsa: «Bu xətmin xalçası» (c) və «Ömürlük xalça» (e) seçimi.
// • Naxış və düzülüş: utils/quranCarpet (60 × 104 sahə + 9 ilməlik haşiyə, aşağıdan yuxarı).
//   CANLI VARLIQ YOXDUR — yalnız həndəsi motivlər.
// • Çəkmə: carpetPaint — gizli kətanda bir dəfə (məlumat / boya / ölçü dəyişəndə); görünən kətana
//   yalnız drawImage + seçilmiş surənin vurğusu. Saçaq və dəzgah tiri — DOM (CSS), tamamlananda
//   saçaq bir dəfə «bağlanır» (prefers-reduced-motion — animasiyasız).
// • ŞƏXSİDİR: sıralama, paylaşma yoxdur. PNG yükləmədə say YALNIZ istifadəçi seçəndə yazılır.
// • Hamısı mount-dan sonra oxunur (prerender-də bu komponent ümumiyyətlə yoxdur — MyProgressPage).
// tests/unit/quran-carpet.test.js · tests/e2e/quran-carpet.spec.js
// ═══════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon'
import { pickUi } from '../../utils/uiText'
import { LIFE_EVENT, LIFE_KEY, readLife, countBits } from '../../utils/quranLife'
import { TOTAL, AYAH_COUNTS, refAt } from '../../utils/quranMap'
import { EVENT as PROFILE_EVENT } from '../../utils/profileCore'
import {
  W, H, BORDER, PALETTES, PALETTE_IDS, buildCarpet, surahCounts, surahRuns, indexAt, pctText, readPalette, writePalette,
} from '../../utils/quranCarpet'
import { getSurahLocal } from '../../data/surahNamesAz'
import { SURAH_TABLE } from '../../data/mushafIndex'
import { paintCarpet, paintHighlight, paintFringe } from './carpetPaint'
import '../../styles/QuranCarpet.css'

const T = {
  az: {
    ey: 'Oxuduqca toxunan xalça', title: 'Oxuduğunuz hər ayə xalçaya bir ilmə vurur',
    lead: '6236 ayə — 6236 ilmə. Xalça əsl dəzgahdakı kimi aşağıdan yuxarı toxunur: ən aşağıda Fatihə, ən yuxarıda Nas; hər surə bitişik bir zolaqdır. Hələ oxunmayan yerlərdə dəzgahın çılpaq əriş ipləri görünür. Naxış Qazax, Quba və Şirvan xalçalarının həndəsi üslubundadır.',
    source: 'Oxu qeydi Quran oxuyucusundan (ayə ekranda 1,5 saniyə qalanda və ya dinlənəndə) və Mushafdan (səhifəyə 10 saniyə baxanda) gəlir.',
    private: 'Yalnız siz görürsünüz: xalça bu cihazdakı oxu qeydinizdən qurulur, heç kimlə müqayisə olunmur.',
    dye: 'Boya', pal: { madder: 'Qızılboya', indigo: 'İndiqo', walnut: 'Qoz qabığı', saffron: 'Zəfəran' },
    mode: 'Hansı xalça', modeRound: 'Bu xətmin xalçası', modeLife: 'Ömürlük xalça',
    sum: (n, p, s) => `Xalçanın 6236 ilməsindən ${n} ilmə toxunub (${p}%); 114 surədən ${s} surə tam toxunub.`,
    stWoven: 'Toxunan ilmələr', stSurahs: 'Tam toxunan surələr', stDone: 'Tamamlanan xalçalar',
    hint: 'Zolağa toxunun və ya üstünə gəlin: surənin adı və nə qədərinin oxunduğu burada görünəcək.',
    info: (name, n, total, p) => `${name}: ${total} ayədən ${n} ayə oxunub (${p}%)`,
    prev: 'Əvvəlki surə', next: 'Növbəti surə',
    woven: 'Toxunub (oxunub)', warp: 'Çılpaq əriş (hələ oxunmayıb)',
    done: 'Xalça tamamlandı: Quranın bütün ayələri oxunub, saçaqlar bağlandı.',
    empty: 'Hələ heç bir ayə qeyd olunmayıb. Quranı açıb oxuyun, ilk ilmələr burada görünəcək.', openQuran: 'Quranı aç',
    download: 'Şəkil kimi yüklə (PNG)', withCount: 'Şəkildə nə qədər oxunduğunu göstər',
    saved: 'Şəkil hazırlandı.', failed: 'Şəkli hazırlamaq alınmadı.',
    list: 'Surələr siyahı ilə', posterTitle: 'Oxuduqca toxunan xalça',
    posterCount: (n, p) => `6236 ayədən ${n} ayə oxunub (${p}%)`,
    canvas: 'Xalça', keys: 'Klaviaturada ← → düymələri surədən surəyə keçir.',
  },
  en: {
    ey: 'The carpet your reading weaves', title: 'Every verse you read ties a knot in the carpet',
    lead: '6236 verses, 6236 knots. Like on a real loom, the carpet is woven from the bottom up: Al-Fatihah at the bottom, An-Nas at the top, and each surah is one continuous band. Parts you have not read yet show the bare warp threads of the loom. The design follows the geometric style of Gazakh, Quba and Shirvan carpets.',
    source: 'Your reading is recorded by the Quran reader (a verse that stays on screen for 1.5 seconds or that you listen to) and by the Mushaf (a page you view for 10 seconds).',
    private: 'Only you can see this: the carpet is built from the reading record on this device and is never compared with anyone.',
    dye: 'Dye', pal: { madder: 'Madder red', indigo: 'Indigo', walnut: 'Walnut', saffron: 'Saffron' },
    mode: 'Which carpet', modeRound: 'This khatm’s carpet', modeLife: 'Lifetime carpet',
    sum: (n, p, s) => `${n} of the carpet’s 6236 knots are woven (${p}%); ${s} of 114 surahs are fully woven.`,
    stWoven: 'Knots woven', stSurahs: 'Surahs fully woven', stDone: 'Completed carpets',
    hint: 'Tap or hover over a band to see the surah’s name and how much of it you have read.',
    info: (name, n, total, p) => `${name}: ${n} of ${total} verses read (${p}%)`,
    prev: 'Previous surah', next: 'Next surah',
    woven: 'Woven (read)', warp: 'Bare warp (not read yet)',
    done: 'The carpet is complete: every verse of the Quran has been read and the fringes are tied.',
    empty: 'No verses recorded yet. Open the Quran and read, and the first knots will appear here.', openQuran: 'Open the Quran',
    download: 'Download as image (PNG)', withCount: 'Show how much is read on the image',
    saved: 'The image is ready.', failed: 'The image could not be created.',
    list: 'Surahs as a list', posterTitle: 'The carpet my reading weaves',
    posterCount: (n, p) => `${n} of 6236 verses read (${p}%)`,
    canvas: 'Carpet', keys: 'On a keyboard, the ← → keys move from surah to surah.',
  },
  ru: {
    ey: 'Ковёр, который ткёт ваше чтение', title: 'Каждый прочитанный аят завязывает узел на ковре',
    lead: '6236 аятов — 6236 узлов. Как на настоящем станке, ковёр ткётся снизу вверх: внизу «Аль-Фатиха», наверху «Ан-Нас», каждая сура — непрерывная полоса. Там, где вы ещё не читали, видны голые нити основы. Узор — в геометрическом стиле казахских, кубинских и ширванских ковров.',
    source: 'Чтение записывают читалка Корана (аят, который был на экране 1,5 секунды или который вы прослушали) и мусхаф (страница, открытая 10 секунд).',
    private: 'Это видите только вы: ковёр строится из записи чтения на этом устройстве и ни с кем не сравнивается.',
    dye: 'Краситель', pal: { madder: 'Марена', indigo: 'Индиго', walnut: 'Грецкий орех', saffron: 'Шафран' },
    mode: 'Какой ковёр', modeRound: 'Ковёр этого хатма', modeLife: 'Ковёр за всю жизнь',
    sum: (n, p, s) => `Соткано ${n} из 6236 узлов ковра (${p}%); полностью соткано сур: ${s} из 114.`,
    stWoven: 'Соткано узлов', stSurahs: 'Сур соткано полностью', stDone: 'Завершённые ковры',
    hint: 'Коснитесь полосы или наведите на неё — появятся название суры и сколько из неё прочитано.',
    info: (name, n, total, p) => `${name}: прочитано ${n} из ${total} аятов (${p}%)`,
    prev: 'Предыдущая сура', next: 'Следующая сура',
    woven: 'Соткано (прочитано)', warp: 'Голая основа (ещё не прочитано)',
    done: 'Ковёр завершён: прочитаны все аяты Корана, бахрома завязана.',
    empty: 'Пока не отмечено ни одного аята. Откройте Коран и читайте, и здесь появятся первые узлы.', openQuran: 'Открыть Коран',
    download: 'Скачать изображение (PNG)', withCount: 'Показать на изображении, сколько прочитано',
    saved: 'Изображение готово.', failed: 'Не удалось создать изображение.',
    list: 'Суры списком', posterTitle: 'Ковёр, который ткёт моё чтение',
    posterCount: (n, p) => `Прочитано ${n} из 6236 аятов (${p}%)`,
    canvas: 'Ковёр', keys: 'На клавиатуре клавиши ← → переходят от суры к суре.',
  },
  ar: {
    ey: 'السجادة التي تنسجها قراءتك', title: 'كل آية تقرؤها تعقد عقدة في السجادة',
    lead: '6236 آية، 6236 عقدة. وكما على النول الحقيقي تُنسج السجادة من الأسفل إلى الأعلى: الفاتحة في الأسفل والناس في الأعلى، وكل سورة شريط متصل. وما لم تقرأه بعد تظهر فيه خيوط السَّدى العارية. والزخرفة على الطراز الهندسي لسجاد قازاخ وقوبا وشيروان.',
    source: 'تُسجَّل قراءتك في قارئ القرآن (آية تبقى على الشاشة ثانية ونصفًا أو تستمع إليها) وفي المصحف (صفحة تنظر فيها عشر ثوانٍ).',
    private: 'لا يراه غيرك: تُبنى السجادة من سجل القراءة على هذا الجهاز ولا تُقارن بأحد.',
    dye: 'الصبغة', pal: { madder: 'الفوّة الحمراء', indigo: 'النيلة', walnut: 'الجوز', saffron: 'الزعفران' },
    mode: 'أي سجادة', modeRound: 'سجادة هذه الختمة', modeLife: 'سجادة العمر',
    sum: (n, p, s) => `نُسجت ${n} عقدة من عقد السجادة الـ6236 (${p}%)، واكتمل نسج ${s} سورة من 114.`,
    stWoven: 'العقد المنسوجة', stSurahs: 'سور مكتملة النسج', stDone: 'سجاجيد مكتملة',
    hint: 'المس شريطًا أو مرّر فوقه لترى اسم السورة وكم قرأت منها.',
    info: (name, n, total, p) => `${name}: قُرئت ${n} آية من ${total} (${p}%)`,
    prev: 'السورة السابقة', next: 'السورة التالية',
    woven: 'منسوج (مقروء)', warp: 'سدى عارٍ (لم يُقرأ بعد)',
    done: 'اكتملت السجادة: قُرئت آيات القرآن كلها وعُقدت الأهداب.',
    empty: 'لم تُسجَّل أي آية بعد. افتح القرآن واقرأ، وستظهر العقد الأولى هنا.', openQuran: 'افتح القرآن',
    download: 'نزّل صورة (PNG)', withCount: 'اعرض مقدار المقروء على الصورة',
    saved: 'الصورة جاهزة.', failed: 'تعذّر إنشاء الصورة.',
    list: 'السور في قائمة', posterTitle: 'السجادة التي تنسجها قراءتي',
    posterCount: (n, p) => `قُرئت ${n} آية من 6236 (${p}%)`,
    canvas: 'السجادة', keys: 'في لوحة المفاتيح تنتقل المفاتيح ← → من سورة إلى سورة.',
  },
  tr: {
    ey: 'Okudukça dokunan halı', title: 'Okuduğunuz her ayet halıya bir düğüm atar',
    lead: '6236 ayet, 6236 düğüm. Gerçek bir tezgâhtaki gibi halı aşağıdan yukarı dokunur: en altta Fâtiha, en üstte Nâs; her sure kesintisiz bir şerittir. Henüz okumadığınız yerlerde tezgâhın çıplak çözgü ipleri görünür. Desen Kazak, Kuba ve Şirvan halılarının geometrik üslubundadır.',
    source: 'Okumanız Kur’an okuyucusunda (ekranda 1,5 saniye kalan ya da dinlediğiniz ayet) ve Mushaf’ta (10 saniye baktığınız sayfa) kaydedilir.',
    private: 'Bunu yalnızca siz görürsünüz: halı bu cihazdaki okuma kaydınızdan oluşur, kimseyle karşılaştırılmaz.',
    dye: 'Boya', pal: { madder: 'Kök boya kırmızısı', indigo: 'Çivit', walnut: 'Ceviz', saffron: 'Safran' },
    mode: 'Hangi halı', modeRound: 'Bu hatmin halısı', modeLife: 'Ömür boyu halı',
    sum: (n, p, s) => `Halının 6236 düğümünden ${n} düğüm dokundu (%${p}); 114 sureden ${s} sure tamamen dokundu.`,
    stWoven: 'Dokunan düğümler', stSurahs: 'Tamamen dokunan sureler', stDone: 'Tamamlanan halılar',
    hint: 'Bir şeride dokunun veya üzerine gelin: surenin adı ve ne kadarının okunduğu burada görünür.',
    info: (name, n, total, p) => `${name}: ${total} ayetten ${n} ayet okundu (%${p})`,
    prev: 'Önceki sure', next: 'Sonraki sure',
    woven: 'Dokundu (okundu)', warp: 'Çıplak çözgü (henüz okunmadı)',
    done: 'Halı tamamlandı: Kur’an’ın bütün ayetleri okundu, saçaklar bağlandı.',
    empty: 'Henüz hiçbir ayet kaydedilmedi. Kur’an’ı açıp okuyun, ilk düğümler burada görünecek.', openQuran: 'Kur’an’ı aç',
    download: 'Resim olarak indir (PNG)', withCount: 'Resimde ne kadar okunduğunu göster',
    saved: 'Resim hazır.', failed: 'Resim oluşturulamadı.',
    list: 'Sureler liste olarak', posterTitle: 'Okudukça dokunan halım',
    posterCount: (n, p) => `6236 ayetten ${n} ayet okundu (%${p})`,
    canvas: 'Halı', keys: 'Klavyede ← → tuşları sureden sureye geçer.',
  },
}

/** Surənin adı (API-siz): az/ru/tr — yerli cədvəl, ar — ərəbcə, qalan — latın transliterasiyası */
function surahName(n, lang) {
  if (lang === 'ar') return SURAH_TABLE[n - 1]?.[4] || String(n)
  return getSurahLocal(n, lang)?.name || SURAH_TABLE[n - 1]?.[5] || String(n)
}

const MAX_KNOT = 7 // ekranda ilmənin ən böyük ölçüsü (CSS px)

export default function QuranCarpet({ lang = 'az', quranHref, onOpenQuran }) {
  const t = pickUi(T, lang, 'en')
  const rtl = lang === 'ar'
  const [life, setLife] = useState(null)       // null — hələ oxunmayıb (ilk render prerender ilə eyni)
  const [palette, setPalette] = useState('madder')
  const [mode, setMode] = useState(null)       // 'round' | 'life' — null: avtomatik
  const [sel, setSel] = useState(null)         // seçilmiş surə (toxunma / klaviatura)
  const [hover, setHover] = useState(null)
  const [withCount, setWithCount] = useState(false)
  const [msg, setMsg] = useState('')
  const [listOpen, setListOpen] = useState(false)
  const [kd, setKd] = useState(0)              // ilmə ölçüsü (cihaz pikseli)
  const wrapRef = useRef(null), cvRef = useRef(null), baseRef = useRef(null)

  useEffect(() => {
    const load = () => setLife(readLife())
    load()
    setPalette(readPalette())
    const onStorage = (e) => { if (!e.key || e.key === LIFE_KEY) load() }
    window.addEventListener(LIFE_EVENT, load)
    window.addEventListener(PROFILE_EVENT, load)
    window.addEventListener('mcc-acctsync', load)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(LIFE_EVENT, load); window.removeEventListener(PROFILE_EVENT, load)
      window.removeEventListener('mcc-acctsync', load); window.removeEventListener('storage', onStorage)
    }
  }, [])

  const khatms = life?.k || 0
  const roundHas = life ? countBits(life.c) > 0 : false
  const view = mode || (khatms > 0 && roundHas ? 'round' : 'life')
  const bits = life ? (view === 'round' && khatms > 0 ? life.c : life.e) : null
  const carpet = useMemo(() => (bits ? buildCarpet(bits) : null), [bits])
  const counts = useMemo(() => (bits ? surahCounts(bits) : null), [bits])
  const surahsDone = counts ? counts.reduce((n, c, i) => n + (c >= AYAH_COUNTS[i] ? 1 : 0), 0) : 0
  const read = carpet?.read || 0
  const complete = Boolean(carpet?.complete)
  const pct = pctText(read)
  const pal = PALETTES[palette]

  // Ölçü: konteynerin eninə görə tam piksel ilmə (yalnız ölçü dəyişəndə)
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap || !life) return undefined
    const measure = () => {
      const dpr = window.devicePixelRatio || 1
      const cssMax = Math.min(MAX_KNOT, Math.max(2, wrap.clientWidth / W))
      setKd(Math.max(2, Math.floor(cssMax * dpr)))
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(wrap)
    return () => ro?.disconnect()
  }, [life])

  // Gizli kətan — məlumat / boya / ölçü dəyişəndə BİR DƏFƏ
  useEffect(() => {
    if (!carpet || !kd) return
    const base = baseRef.current || (baseRef.current = document.createElement('canvas'))
    base.width = W * kd; base.height = H * kd
    const ctx = base.getContext('2d')
    if (ctx) paintCarpet(ctx, carpet.codes, pal, kd)
  }, [carpet, pal, kd])

  // Görünən kətan: hazır şəkil + vurğu
  const cur = hover ?? sel
  useEffect(() => {
    const cv = cvRef.current, base = baseRef.current
    if (!cv || !base || !kd || !carpet) return
    const dpr = window.devicePixelRatio || 1
    if (cv.width !== W * kd) { cv.width = W * kd; cv.height = H * kd }
    cv.style.width = `${(W * kd) / dpr}px`; cv.style.height = `${(H * kd) / dpr}px`
    const ctx = cv.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, cv.width, cv.height)
    ctx.drawImage(base, 0, 0)
    if (cur) paintHighlight(ctx, surahRuns(cur), kd, BORDER)
  }, [carpet, pal, kd, cur])

  const surahAt = useCallback((e) => {
    const cv = cvRef.current
    if (!cv) return null
    const r = cv.getBoundingClientRect()
    if (!r.width || !r.height) return null
    const x = Math.floor(((e.clientX - r.left) / r.width) * W), y = Math.floor(((e.clientY - r.top) / r.height) * H)
    const i = indexAt(x, y)
    return i >= 0 ? refAt(i).s : null
  }, [])

  const step = (d) => setSel((s) => (s == null ? (d > 0 ? 1 : 114) : Math.min(114, Math.max(1, s + d))))
  const onKey = (e) => {
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (e.key === fwd || e.key === 'ArrowUp') { e.preventDefault(); step(1) }
    else if (e.key === back || e.key === 'ArrowDown') { e.preventDefault(); step(-1) }
    else if (e.key === 'Home') { e.preventDefault(); setSel(1) }
    else if (e.key === 'End') { e.preventDefault(); setSel(114) }
    else if (e.key === 'Escape' && sel != null) { e.preventDefault(); setSel(null) }
  }
  const choosePalette = (id) => { setPalette(id); writePalette(id) }

  const download = async () => {
    if (!carpet) return
    setMsg('')
    try {
      const k = 10, margin = 60, head = withCount ? 150 : 120, fr = 34, foot = 70
      const cw = W * k, ch = H * k
      const c = document.createElement('canvas')
      c.width = cw + margin * 2; c.height = head + fr + ch + fr + foot
      const ctx = c.getContext('2d')
      try { await document.fonts?.ready } catch { /* şrift yoxdursa — sistem şrifti */ }
      const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'system-ui, sans-serif'
      ctx.fillStyle = '#f5eedf'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.direction = rtl ? 'rtl' : 'ltr'
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = '#3a2a1e'; ctx.font = `700 34px ${font}`
      ctx.fillText(t.posterTitle, c.width / 2, 72)
      if (withCount) { ctx.fillStyle = '#6b5640'; ctx.font = `500 22px ${font}`; ctx.fillText(t.posterCount(read, pct), c.width / 2, 112) }
      const ox = margin, oy = head + fr
      // yuxarı: tamamlanıbsa saçaq, yoxsa dəzgah tiri + əriş ipləri
      if (complete) paintFringe(ctx, ox, oy, cw, k, -fr + 4, '#d9c9a4')
      else {
        ctx.fillStyle = '#7a5434'; ctx.fillRect(ox - 14, head + 2, cw + 28, 12)
        ctx.fillStyle = pal.thread
        for (let x = 0; x < W; x++) ctx.fillRect(ox + x * k + 4, head + 14, 2, fr - 14)
      }
      paintCarpet(ctx, carpet.codes, pal, k, ox, oy)
      paintFringe(ctx, ox, oy + ch, cw, k, fr - 4, read > 0 ? '#d9c9a4' : pal.thread)
      ctx.fillStyle = 'rgba(58,42,30,0.55)'; ctx.font = `600 18px ${font}`; ctx.direction = 'ltr'
      ctx.fillText('muslims.cc', c.width / 2, c.height - 28)
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'))
      if (!blob) throw new Error('blob')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob); a.download = 'muslims-cc-quran-carpet.png'
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      setMsg(t.saved)
    } catch { setMsg(t.failed) }
  }

  if (!life) return <div className="ui-card qc qc--ph" data-testid="quran-carpet-ph" />

  const curInfo = cur ? (() => {
    const n = counts[cur - 1], total = AYAH_COUNTS[cur - 1]
    return t.info(surahName(cur, lang), n, total, pctText(n, total))
  })() : null
  const knotCss = kd ? kd / (window.devicePixelRatio || 1) : 4

  return (
    <section className="ui-card qc" data-testid="quran-carpet" data-read={read} data-complete={complete ? '1' : '0'}
      data-palette={palette} data-view={view} aria-labelledby="qc-title" style={{ '--qc-k': `${knotCss}px`, '--qc-warp': pal.warp, '--qc-thread': pal.thread }}>
      <div className="qc__head">
        <span className="ui-eyebrow">{t.ey}</span>
        <h2 id="qc-title" className="ui-title ui-title--sm">{t.title}</h2>
        <p className="ui-lead">{t.lead}</p>
      </div>

      <dl className="qc__stats" data-testid="qc-stats">
        <div><dt>{t.stWoven}</dt><dd><span className="ui-num" data-testid="qc-read">{read}</span><small className="ui-num" dir="ltr"> / {TOTAL}</small></dd></div>
        <div><dt>{t.stSurahs}</dt><dd><span className="ui-num" data-testid="qc-surahs">{surahsDone}</span><small className="ui-num" dir="ltr"> / 114</small></dd></div>
        {khatms > 0 && <div><dt>{t.stDone}</dt><dd><span className="ui-num" data-testid="qc-khatms">{khatms}</span></dd></div>}
      </dl>

      <div className="qc__controls">
        <fieldset className="qc__dyes">
          <legend>{t.dye}</legend>
          {PALETTE_IDS.map((id) => (
            <label key={id} className={`qc__dye${palette === id ? ' is-on' : ''}`}>
              <input type="radio" name="qc-dye" value={id} checked={palette === id} onChange={() => choosePalette(id)} data-testid={`qc-dye-${id}`} />
              <i className="qc__sw" aria-hidden="true" style={{ background: `linear-gradient(135deg, ${PALETTES[id].ground} 0 50%, ${PALETTES[id].a2} 50% 70%, ${PALETTES[id].dark} 70%)` }} />
              <span>{t.pal[id]}</span>
            </label>
          ))}
        </fieldset>
        {khatms > 0 && (
          <div className="ui-segmented qc__mode" role="group" aria-label={t.mode}>
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" aria-pressed={view === 'round'} onClick={() => setMode('round')} data-testid="qc-mode-round">{t.modeRound}</button>
            <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" aria-pressed={view === 'life'} onClick={() => setMode('life')} data-testid="qc-mode-life">{t.modeLife}</button>
          </div>
        )}
      </div>

      <div className="qc__stage" ref={wrapRef}>
        <div className={`qc__loom${complete ? ' is-complete' : ''}`}>
          {complete
            ? <div className="qc__fringe qc__fringe--top" aria-hidden="true" data-testid="qc-fringe-top" />
            : <div className="qc__beam" aria-hidden="true" />}
          <canvas ref={cvRef} className="qc__cv" role="img" tabIndex={0} data-testid="qc-canvas"
            aria-label={`${t.canvas}. ${t.sum(read, pct, surahsDone)}`} aria-describedby="qc-info qc-keys"
            onPointerMove={(e) => { if (e.pointerType === 'mouse') setHover(surahAt(e)) }}
            onPointerLeave={() => setHover(null)}
            onPointerDown={(e) => { const s = surahAt(e); if (s) setSel(s) }}
            onKeyDown={onKey} />
          <div className={`qc__fringe qc__fringe--bottom${read > 0 ? '' : ' is-bare'}`} aria-hidden="true" />
        </div>
      </div>

      <div className="qc__nav">
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => step(-1)} disabled={sel === 1} data-testid="qc-prev">
          <Icon name="chevronLeft" size={14} className="ui-flip-rtl" /> {t.prev}
        </button>
        <p className="qc__info" id="qc-info" aria-live="polite" data-testid="qc-info">{curInfo || t.hint}</p>
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => step(1)} disabled={sel === 114} data-testid="qc-next">
          {t.next} <Icon name="chevron" size={14} className="ui-flip-rtl" />
        </button>
      </div>
      <p className="qc__keys" id="qc-keys">{t.keys}</p>

      <ul className="qc__legend">
        <li><i className="qc__lg qc__lg--woven" aria-hidden="true" style={{ background: pal.ground }} />{t.woven}</li>
        <li><i className="qc__lg qc__lg--warp" aria-hidden="true" />{t.warp}</li>
      </ul>

      {complete && <p className="qc__done" role="note" data-testid="qc-done"><Icon name="sparkle" size={16} /> {t.done}</p>}
      {read === 0 && (
        <p className="qc__empty" data-testid="qc-empty">
          {t.empty}{' '}
          {quranHref && <a className="ui-link" href={quranHref} onClick={(e) => { if (!onOpenQuran || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onOpenQuran() }}>{t.openQuran}</a>}
        </p>
      )}

      <div className="qc__dl">
        <label className="qc__check">
          <input type="checkbox" checked={withCount} onChange={(e) => setWithCount(e.target.checked)} data-testid="qc-with-count" />
          <span>{t.withCount}</span>
        </label>
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={download} data-testid="qc-download">
          <Icon name="download" size={16} /> {t.download}
        </button>
        <span className="qc__msg" aria-live="polite" data-testid="qc-msg">{msg}</span>
      </div>

      <details className="qc__list" onToggle={(e) => setListOpen(e.currentTarget.open)} data-testid="qc-list">
        <summary>{t.list}</summary>
        {listOpen && (
          <ol className="qc__ol">
            {counts.map((n, i) => (
              <li key={i} className={n >= AYAH_COUNTS[i] ? 'is-full' : n > 0 ? 'is-part' : ''}>
                <span>{surahName(i + 1, lang)}</span>
                <span className="ui-num" dir="ltr">{n} / {AYAH_COUNTS[i]}</span>
              </li>
            ))}
          </ol>
        )}
      </details>

      <p className="qc__note"><Icon name="lock" size={14} /> {t.private} {t.source}</p>
    </section>
  )
}
