// ═══════════════════════════════════════════════════════
// /islam-iman-ihsan — «İslam, İman, İhsan» (dinin üç mərtəbəsi) — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər izah oxunmuş mənbəyə söykənir (DL_SRC). Mənbədə olmayan heç nə yazılmır.
// • Ayələr — yalnız istinad; mətn saytın Quran məlumatından generatorla
//   (scripts/build-deen-ayah.mjs → src/data/deenAyahs.gen.js + public/data/deen-ayah/<dil>.json).
//   Ayələrin seçimi mənbədəndir: IslamQA 49023/148793, Dürər əqidə ensiklopediyası (hər rükn üçün öz
//   səhifəsi) və «Üç əsas» risaləsi (saytın dərsi: data/lessons/usul-ath-thalatha.js).
// • Hədis — mətni və ya mənası YAZILMIR; yalnız saytın hədis kitabxanasına istinad
//   (/hadith-library#<kitab>/<bölmə>/<hadith-api nömrəsi>). Yalnız Buxari və Müslim.
//   Müslim: `label` — Fuad Əbdülbaqi nömrəsi, `n` — hadith-api nömrəsi (ara-muslim, mətnlə yoxlanılıb):
//     Müslim 8 (Ömər, Cəbrayıl hədisi)    → 93  (arabicnumber 8.01)
//     Müslim 9 (Əbu Hureyrə, Cəbrayıl)    → 97  (hadith-api-də arabicnumber 8.05 kimi gedir; «9» nömrəli
//                                                qeyd yalnız İbn Nümeyrin isnadıdır, «bi-hazəl-isnad mislahu»)
//     Müslim 16 (İslam beş şey üzərində)  → 111 (16.01)
//     Müslim 35 (imanın şöbələri)          → 152 (35.01)
//     Müslim 150 (Sə'd: «yaxud müsəlman») → 378 (150.01)
//   Buxari: nömrə = hadith-api nömrəsi (8, 9 və 27 — «İman» bölməsi 2; 50 — həmçinin bölmə 2).
// • Fiqh hökmü, şəxsə hökm (təkfir) yoxdur. Alimlərin fərqli fikri neytral verilir (əl-Mərvəzi).
// Mənbə adları xarici dildədir — lang atributu ilə. Mətnlər: deenText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════
import { expandRange } from '../../data/kiswaHilye.js'

const DORAR = 'https://dorar.net/aqeeda/'
export const DL_SRC = {
  qa49023: { label: 'IslamQA 49023 — What Are the Degrees of Islam?', lang: 'en', url: 'https://islamqa.info/en/answers/49023' },
  qa148793: { label: 'IslamQA 148793 — The Difference between Islam and Iman', lang: 'en', url: 'https://islamqa.info/en/answers/148793' },
  qa271206: { label: 'IslamQA 271206 — Allah is Watching Over You (muraqabah)', lang: 'en', url: 'https://islamqa.info/en/answers/271206' },
  dorarSame: { label: 'الدرر السنية، الموسوعة العقدية — هل الإسلام هو الإيمان؟', lang: 'ar', url: `${DORAR}2623` },
  dorarTalazum: { label: 'الدرر السنية — التلازم بين الإيمان والإسلام', lang: 'ar', url: `${DORAR}2625` },
  dorarShahada: { label: 'الدرر السنية — أركان الإسلام: الشهادتان', lang: 'ar', url: `${DORAR}2606` },
  dorarSalah: { label: 'الدرر السنية — أركان الإسلام: الصلاة', lang: 'ar', url: `${DORAR}2608` },
  dorarZakat: { label: 'الدرر السنية — أركان الإسلام: الزكاة', lang: 'ar', url: `${DORAR}2610` },
  dorarSawm: { label: 'الدرر السنية — أركان الإسلام: الصوم', lang: 'ar', url: `${DORAR}2612` },
  dorarHajj: { label: 'الدرر السنية — أركان الإسلام: الحج', lang: 'ar', url: `${DORAR}2614` },
  dorarMalaika: { label: 'الدرر السنية — حكم الإيمان بالملائكة', lang: 'ar', url: `${DORAR}1066` },
  dorarKutub: { label: 'الدرر السنية — حكم الإيمان بالكتب', lang: 'ar', url: `${DORAR}1320` },
  dorarRusul: { label: 'الدرر السنية — حكم الإيمان بالأنبياء والرسل', lang: 'ar', url: `${DORAR}1429` },
  dorarAkhir: { label: 'الدرر السنية — حكم الإيمان باليوم الآخر وأدلته', lang: 'ar', url: `${DORAR}1666` },
  dorarQadar: { label: 'الدرر السنية — أدلة وجوب الإيمان بالقضاء والقدر', lang: 'ar', url: `${DORAR}2456` },
}

// ── Hədis istinadları (yalnız Buxari/Müslim; mətn yoxdur) ──
const lib = (book, sec, n, label) => ({ book, sec, n, label })
export const DL_HADITH = {
  m8: lib('muslim', 1, 93, 'Müslim 8'),
  b50: lib('bukhari', 2, 50, 'Buxari 50'),
  m9: lib('muslim', 1, 97, 'Müslim 9'),
  b8: lib('bukhari', 2, 8, 'Buxari 8'),
  m16: lib('muslim', 1, 111, 'Müslim 16'),
  b9: lib('bukhari', 2, 9, 'Buxari 9'),
  m35: lib('muslim', 1, 152, 'Müslim 35'),
  b27: lib('bukhari', 2, 27, 'Buxari 27'),
  m150: lib('muslim', 1, 378, 'Müslim 150'),
}
// Cəbrayıl hədisi: Ömərin rəvayəti (Müslim 8) və Əbu Hureyrənin rəvayəti (Buxari 50, Müslim 9)
export const DL_JIBRIL = { umar: ['m8'], abuHurayrah: ['b50', 'm9'] }

// ── Üç mərtəbə (iç-içə dairələr: İslam ⊃ İman ⊃ İhsan) ──
// count — rüknlərin sayı; refs — mərtəbənin ümumi dəlil ayələri; gloss — lüğət terminləri
export const DL_LEVELS = [
  { id: 'islam', ar: 'الْإِسْلَامُ', count: 5, refs: ['3:19', '3:85'], gloss: ['islam'], src: ['qa49023', 'dorarSame'] },
  { id: 'iman', ar: 'الْإِيمَانُ', count: 6, refs: ['2:177', '4:136'], gloss: ['iman'], src: ['qa49023', 'dorarMalaika', 'dorarAkhir'] },
  { id: 'ihsan', ar: 'الْإِحْسَانُ', count: 1, refs: ['16:128'], gloss: ['ihsan', 'muraqabah'], src: ['qa49023'] },
]

// ── İslamın beş rüknü ── (ayə — mənbədəki; «Üç əsas» risaləsində də eyni ayələr: 3:18, 98:5, 2:183, 3:97)
export const DL_ISLAM = [
  { id: 'shahadah', ar: 'الشَّهَادَتَانِ', ref: '3:18', gloss: 'shahadah', src: ['dorarShahada'] },
  { id: 'salah', ar: 'الصَّلَاةُ', ref: '98:5', gloss: 'salah', src: ['dorarSalah'] },
  { id: 'zakat', ar: 'الزَّكَاةُ', ref: '2:43', gloss: 'zakat', src: ['dorarZakat'] },
  { id: 'sawm', ar: 'الصَّوْمُ', ref: '2:183', gloss: 'sawm', src: ['dorarSawm'] },
  { id: 'hajj', ar: 'الْحَجُّ', ref: '3:97', gloss: 'hajj', src: ['dorarHajj'] },
]
export const DL_ISLAM_HADITH = ['b8', 'm16']

// ── İmanın altı rüknü ── (ayə — həmin rüknün Dürər səhifəsindən; qədər üçün 54:49 — «Üç əsas» da).
// Allaha iman: mənbə sətri yoxdur — izah «Üç əsas» və yuxarıdakı 2:177 / 4:136 ayələrinə istinad edir (content-review).
// Mələklər: 2:285 (Dürər 1066-nın ilk dəlili; elçilər üçün də işlənir).
export const DL_IMAN = [
  { id: 'allah', ar: 'بِاللَّهِ', ref: '4:136', gloss: 'tawhid', src: [] },
  { id: 'malaikah', ar: 'بِالْمَلَائِكَةِ', ref: '2:285', gloss: 'malaikah', src: ['dorarMalaika'] },
  { id: 'kutub', ar: 'بِالْكُتُبِ', ref: '2:136', gloss: 'quran', src: ['dorarKutub'] },
  { id: 'rusul', ar: 'بِالرُّسُلِ', ref: '2:285', gloss: 'nabi-wa-rasul', src: ['dorarRusul'] },
  { id: 'akhir', ar: 'بِالْيَوْمِ الْآخِرِ', ref: '4:87', gloss: 'qiyamah', src: ['dorarAkhir'] },
  { id: 'qadar', ar: 'بِالْقَدَرِ', ref: '54:49', gloss: 'qadr', src: ['dorarQadar'] },
]

// ── İhsanın iki dərəcəsi (IslamQA 49023 → Hafiz əl-Hakəmi, İbn Rəcəb) ──
export const DL_IHSAN = [
  { id: 'mushahadah', ar: 'الْمُشَاهَدَةُ', tl: 'mushāhadah', refs: [] },
  { id: 'muraqabah', ar: 'الْمُرَاقَبَةُ', tl: 'murāqabah', refs: ['26:217-220', '10:61'] },
]

// ── İslam və iman: ayrı gələndə / birlikdə gələndə ──
export const DL_RELATION = {
  apart: { refs: ['3:19'], hadith: ['b9', 'm35'], src: ['qa49023', 'qa148793', 'dorarSame'] },
  together: { refs: ['49:14', '51:35-36'], hadith: ['b27', 'm150'], src: ['qa148793', 'dorarSame'] },
}
export const DL_TALAZUM_SRC = ['dorarTalazum']

// ── Saytın dərsləri (/learn/<slug>) və lüğət terminləri ──
export const DL_LESSONS = ['usul-ath-thalatha', 'intro-to-islam', 'new-muslim', 'kitab-at-tawhid']
// Lüğət terminləri: ərəbcə ad (hər dildə görünür) — yazının qalan hissəsi deenText.js → gloss
export const DL_GLOSS = [
  { id: 'islam', ar: 'الإسلام' }, { id: 'iman', ar: 'الإيمان' }, { id: 'ihsan', ar: 'الإحسان' },
  { id: 'shahadah', ar: 'الشهادتان' }, { id: 'salah', ar: 'الصلاة' }, { id: 'zakat', ar: 'الزكاة' },
  { id: 'sawm', ar: 'الصوم' }, { id: 'hajj', ar: 'الحج' }, { id: 'tawhid', ar: 'التوحيد' },
  { id: 'malaikah', ar: 'الملائكة' }, { id: 'quran', ar: 'القرآن' }, { id: 'nabi-wa-rasul', ar: 'النبي والرسول' },
  { id: 'qiyamah', ar: 'القيامة' }, { id: 'bath', ar: 'البعث' }, { id: 'qadr', ar: 'القدر' }, { id: 'qada', ar: 'القضاء' },
  { id: 'ghayb', ar: 'الغيب' }, { id: 'muraqabah', ar: 'المراقبة' }, { id: 'ikhlas', ar: 'الإخلاص' }, { id: 'takfir', ar: 'التكفير' },
]

// Generatorun yığdığı ayələr (hər aralıq ayə-ayə açılır)
export const DL_RANGES = [...new Set([
  ...DL_LEVELS.flatMap(l => l.refs), ...DL_ISLAM.map(p => p.ref), ...DL_IMAN.map(p => p.ref),
  ...DL_IHSAN.flatMap(d => d.refs), ...DL_RELATION.apart.refs, ...DL_RELATION.together.refs,
])]
export const DL_REFS = [...new Set(DL_RANGES.flatMap(expandRange))]

export const srcList = (ids) => ids.map(id => DL_SRC[id]).filter(Boolean)
export { expandRange }
