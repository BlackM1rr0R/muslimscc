// ═══════════════════════════════════════════════════════
// /tawheed — «Tövhid» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər izah oxunmuş mənbəyə söykənir (TW_SRC). Mənbədə olmayan heç nə yazılmır.
// • Ayələr — yalnız istinad; mətn saytın Quran məlumatından generatorla
//   (scripts/build-tawheed-ayah.mjs → src/data/tawheedAyahs.gen.js + public/data/tawheed-ayah/<dil>.json).
// • Hədis — mətni və ya mənası YAZILMIR; yalnız saytın hədis kitabxanasına istinad
//   (/hadith-library#<kitab>/<bölmə>/<hadith-api nömrəsi>). Müslim üçün `label` — Fuad Əbdülbaqi nömrəsi,
//   `n` — hadith-api nömrəsi (eng-muslim/sections/1: arabicnumber 26.01 → 136 və s., yoxlanılıb).
//   Yalnız Buxari və Müslim; yeddi şərtdə — IslamQA 12295-in həmin şərt üçün göstərdiyi hədis,
//   tağutu inkar üçün — Müslim 23 (saytın «Kitabut-Tövhid» dərsi, data/lessons/kitab-at-tawhid.js).
// • Şərtlərin sayı: Hafiz əl-Hakəmi (Sülləmul-vüsul) — 7; İbn Baz — 8 (tağutu inkarı əlavə ilə).
// • Fiqh hökmü, şəxsə hökm (təkfir) yoxdur — saytın qaydası: glossaryAqidah.js → Təkfir.
// Mənbə adları xarici dildədir — lang atributu ilə. Mətnlər: tawheedText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════
import { expandRange } from '../../data/kiswaHilye.js'

const DORAR = 'https://dorar.net/aqeeda/'
export const TW_SRC = {
  binbaz: { label: 'ابن باز، «معنى لا إله إلا الله وشروطها» — binbaz.org.sa', lang: 'ar',
    url: 'https://binbaz.org.sa/fatwas/15667/%D9%85%D8%B9%D9%86%D9%89-%D9%84%D8%A7-%D8%A7%D9%84%D9%87-%D8%A7%D9%84%D8%A7-%D8%A7%D9%84%D9%84%D9%87-%D9%88%D8%B4%D8%B1%D9%88%D8%B7%D9%87%D8%A7' },
  qa12295: { label: 'IslamQA 12295 — What Are the Conditions of La Ilaha Illa-Allah?', lang: 'en', url: 'https://islamqa.info/en/answers/12295' },
  qa12295ar: { label: 'الإسلام سؤال وجواب 12295 — شروط لا إله إلا الله', lang: 'ar', url: 'https://islamqa.info/ar/answers/12295' },
  qa49030: { label: 'IslamQA 49030 — What Is the Meaning of Tawhid?', lang: 'en', url: 'https://islamqa.info/en/answers/49030' },
  dorarKinds: { label: 'الدرر السنية، الموسوعة العقدية — أقسام التوحيد', lang: 'ar', url: `${DORAR}236` },
  dorarMeaning: { label: 'الدرر السنية، الموسوعة العقدية — معنى شهادة لا إله إلا الله', lang: 'ar', url: `${DORAR}302` },
  dorarIlm: { label: 'الدرر السنية — من شروط لا إله إلا الله: العلم', lang: 'ar', url: `${DORAR}333` },
  dorarYaqin: { label: 'الدرر السنية — من شروط لا إله إلا الله: اليقين', lang: 'ar', url: `${DORAR}335` },
  dorarQabul: { label: 'الدرر السنية — من شروط لا إله إلا الله: القبول', lang: 'ar', url: `${DORAR}337` },
  dorarInqiyad: { label: 'الدرر السنية — من شروط لا إله إلا الله: الانقياد', lang: 'ar', url: `${DORAR}339` },
  dorarSidq: { label: 'الدرر السنية — من شروط لا إله إلا الله: الصدق', lang: 'ar', url: `${DORAR}341` },
  dorarIkhlas: { label: 'الدرر السنية — من شروط لا إله إلا الله: الإخلاص', lang: 'ar', url: `${DORAR}343` },
  dorarMahabbah: { label: 'الدرر السنية — من شروط لا إله إلا الله: المحبة', lang: 'ar', url: `${DORAR}345` },
}

// Kəlmənin özü (ayə sitatı deyil — şəhadət kəlməsi). İki hissə: nəfy və isbat.
export const KALIMA = { nafy: 'لَا إِلَٰهَ', ithbat: 'إِلَّا ٱللَّهُ' }
export const KALIMA_FULL = `${KALIMA.nafy} ${KALIMA.ithbat}`

// ── Tövhidin üç növü ──
// ar — növün ərəbcə adı; refs — dəlil ayələr; gloss — saytın lüğət terminləri (/glossary/<id>)
export const TW_KINDS = [
  { id: 'rub', ar: 'تَوْحِيدُ الرُّبُوبِيَّةِ', refs: ['7:54', '39:62', '29:61'], gloss: ['rububiyyah', 'tawhid'], src: ['qa49030', 'dorarKinds'] },
  { id: 'ulu', ar: 'تَوْحِيدُ الْأُلُوهِيَّةِ', refs: ['51:56', '16:36', '17:23'], gloss: ['uluhiyyah', 'ibadah', 'shirk', 'shirk-asghar', 'riya'], src: ['qa49030', 'dorarKinds'] },
  { id: 'asma', ar: 'تَوْحِيدُ الْأَسْمَاءِ وَالصِّفَاتِ', refs: ['42:11', '7:180'], gloss: ['al-asma-was-sifat', 'tahrif', 'tatil', 'takyif', 'tamthil'], src: ['qa49030', 'dorarKinds'] },
]
// Üç növü bir ayədə (dorar.net/aqeeda/236)
export const TW_ALL_THREE = '19:65'

// ── Kəlmənin mənası ──
export const TW_MEANING = { refs: ['47:19', '22:62', '21:25'], src: ['dorarMeaning', 'binbaz', 'qa12295'] }

// ── Nəfy və isbat ──
export const TW_NAFY = { refs: ['2:256', '43:26-28', '16:36'], src: ['binbaz', 'dorarMeaning'], lesson: 'usul-ath-thalatha' }

// ── Hədis istinadları (yalnız Buxari/Müslim; mətn yoxdur) ──
const lib = (book, sec, n, label) => ({ book, sec, n, label })
export const TW_HADITH = {
  m23: lib('muslim', 1, 130, 'Müslim 23'),
  m26: lib('muslim', 1, 136, 'Müslim 26'),
  m27: lib('muslim', 1, 138, 'Müslim 27'),
  m32: lib('muslim', 1, 148, 'Müslim 32'),
  m44: lib('muslim', 1, 168, 'Müslim 44'),
  b15: lib('bukhari', 2, 15, 'Buxari 15'),
  b79: lib('bukhari', 3, 79, 'Buxari 79'),
  b99: lib('bukhari', 3, 99, 'Buxari 99'),
  b128: lib('bukhari', 3, 128, 'Buxari 128'),
}

// ── «Lə iləhə illəllah»ın şərtləri ──
// ar — şərtin ərəbcə adı; tl — transliterasiya (ərəbcə interfeysdə göstərilmir); ref — bir dəlil ayə (mənbədəki); hadith — TW_HADITH açarları;
// extra — İbn Bazın əlavə etdiyi səkkizinci şərt
export const TW_CONDS = [
  { id: 'ilm', ar: 'الْعِلْمُ', tl: 'ʿilm', ref: '47:19', hadith: ['m26'], src: ['qa12295', 'dorarIlm', 'binbaz'] },
  { id: 'yaqin', ar: 'الْيَقِينُ', tl: 'yaqīn', ref: '49:15', hadith: ['m27'], src: ['qa12295', 'dorarYaqin', 'binbaz'] },
  { id: 'qabul', ar: 'الْقَبُولُ', tl: 'qabūl', ref: '37:35-36', hadith: ['b79'], src: ['qa12295', 'dorarQabul', 'binbaz'] },
  { id: 'inqiyad', ar: 'الِانْقِيَادُ', tl: 'inqiyād', ref: '31:22', hadith: [], src: ['qa12295', 'dorarInqiyad', 'binbaz'] },
  { id: 'sidq', ar: 'الصِّدْقُ', tl: 'ṣidq', ref: '29:2-3', hadith: ['b128', 'm32'], src: ['qa12295', 'dorarSidq', 'binbaz'] },
  { id: 'ikhlas', ar: 'الْإِخْلَاصُ', tl: 'ikhlāṣ', ref: '39:14', hadith: ['b99'], src: ['qa12295', 'dorarIkhlas', 'binbaz'] },
  { id: 'mahabbah', ar: 'الْمَحَبَّةُ', tl: 'maḥabbah', ref: '2:165', hadith: ['b15', 'm44'], src: ['qa12295', 'dorarMahabbah', 'binbaz'] },
  { id: 'kufr', ar: 'الْكُفْرُ بِالطَّاغُوتِ', tl: 'al-kufr biṭ-ṭāghūt', ref: '2:256', hadith: ['m23'], src: ['binbaz', 'dorarMeaning'], extra: true },
]

// ── Saytın dərsləri (/learn/<slug>) və lüğət terminləri ──
export const TW_LESSONS = ['usul-ath-thalatha', 'al-qawaid-al-arba', 'kitab-at-tawhid', 'nawaqid-al-islam']
// Lüğət terminləri: ərəbcə ad (hər dildə görünür) — yazının qalan hissəsi tawheedText.js → gloss
export const TW_GLOSS = [
  { id: 'tawhid', ar: 'التوحيد' }, { id: 'rububiyyah', ar: 'توحيد الربوبية' }, { id: 'uluhiyyah', ar: 'توحيد الألوهية' },
  { id: 'al-asma-was-sifat', ar: 'توحيد الأسماء والصفات' }, { id: 'shahadah', ar: 'الشهادتان' }, { id: 'ibadah', ar: 'العبادة' },
  { id: 'shirk', ar: 'الشرك' }, { id: 'shirk-asghar', ar: 'الشرك الأصغر' }, { id: 'riya', ar: 'الرياء' }, { id: 'taghut', ar: 'الطاغوت' },
  { id: 'ikhlas', ar: 'الإخلاص' }, { id: 'yaqin', ar: 'اليقين' }, { id: 'sidq', ar: 'الصدق' }, { id: 'mahabbah', ar: 'المحبة' },
  { id: 'tahrif', ar: 'التحريف' }, { id: 'tatil', ar: 'التعطيل' }, { id: 'takyif', ar: 'التكييف' }, { id: 'tamthil', ar: 'التمثيل' },
  { id: 'takfir', ar: 'التكفير' },
]

// Asadın ingiliscə tərcüməsində «tağut» — «the powers of evil» (yalnız en, izah qeydi)
export const TW_ASAD_TAGHUT = ['2:256', '16:36']

// Generatorun yığdığı ayələr (hər aralıq ayə-ayə açılır)
export const TW_RANGES = [...new Set([
  ...TW_KINDS.flatMap(k => k.refs), TW_ALL_THREE, ...TW_MEANING.refs, ...TW_NAFY.refs, ...TW_CONDS.map(c => c.ref),
])]
export const TW_REFS = [...new Set(TW_RANGES.flatMap(expandRange))]

export const srcList = (ids) => ids.map(id => TW_SRC[id]).filter(Boolean)
export { expandRange }
