// ═══════════════════════════════════════════════════════
// Səhabə profillərinin hədisləri (/sahaba/<slug> → «Hədislər və rəvayətlər») — YALNIZ hərfi mənbə
// (sahibin hədis qaydası: build-quotes.mjs / build-hadith-sources.mjs ilə eyni, 2026-12-14)
//
//   node scripts/build-sahaba-hadiths.mjs [--fawaz <dir>] [--he <dir>]
//   node scripts/build-sahaba-hadiths.mjs --init <köhnə sahaba.js>   (bir dəfəlik: köhnə əl yazısı hədislərdən qərarlar)
//
// QƏRARLAR: src/data/sahabaHadithSources.json — yalnız İSTİNADLAR, mətn yox:
//   items.<slug> = [
//     { id }                        → saytın hədisi (src/data/hadiths.js): ərəbcə matn (hadith-api, cutMatn), tərcümə
//                                     saytdakı kimi — HadeethEnc (he), yoxdursa src/data/hadithMt/<dil>.json (AI, etiketlə)
//     { c, n, h, from, to?, end?, he?, ok?, was?, alt?, cov }
//                                   → hadith-api «ara-<c>» (h — hadithnumber). from — göstərilən hissənin İLK sözləri
//                                     (hərəkəsiz, norm), to — SON sözləri (yoxdursa — matnın sonu: cutMatn şərh / ikinci
//                                     isnaddan əvvəl kəsir), end — yalnız ilk N danışıq (bağlayan dırnağa qədər).
//                                     Göstərilən ərəbcə hadith-api mətninin ARDICIL hissəsidir (söz dəyişmir, yalnız
//                                     dırnaq işarələri atılır). he — HadeethEnc id: yalnız HE ərəb mətni bizim hissə ilə
//                                     İKİ TƏRƏFLİ tutuşursa (hePairBoth + HE matnı bizim hissədə ≥85%). HE olmayan dildə —
//                                     AI tərcüməsi: src/data/sahabaHadithMt.json («<c>:<n>» → { az, en, ru, tr }), etiketlə.
//                                     cov — köhnə (əl yazısı) mətnin sözlərinin göstərilən hissədə örtüyü (yoxlama izi);
//                                     ≥ 0.8 avtomatik; 0.6–0.8 yalnız ok (əl ilə yoxlanmış səbəb: eyni hədis, başqa ləfz).
//                                     was — köhnə (səhv) nömrə: mətn eyni kitabda başqa nömrədə TƏK tapılıb (alt — eyni
//                                     rəvayətin müəllif tərəfindən təkrarlandığı digər nömrə).
//   ]
//   dropped — çıxarılanlar səbəbi ilə (Əhməd / Hakim / İbn Kəsir / İbn Sad — hərfi mətnimiz yoxdur; nömrənin mətni
//   tutuşmur və eyni kitabda tapılmadı — nömrə TƏXMİN EDİLMİR).
// Çıxış: src/data/sahabaHadiths.js (avtomatik) → src/data/sahaba.js hər profilə hadiths kimi qoşur.
// Göstəriş: SahabePage / seo-body — HE tərcüməsi istinadla (HeCredit), AI tərcüməsi etiketlə (utils/hadithMt.js);
// 44 əlavə dil — ingiliscə (HE en və ya AI en, ingiliscə etiketlə), hədis kitabxanası kimi.
// Testlər: tests/unit/sahaba-hadiths-verbatim.test.js
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT, BASE_TR, argOf, fawazBook, loadHeLang, nearestHe, hePairBoth, coverage, skelCoverage, genHeader } from './he-csv-lib.mjs'
import { norm } from './build-hadith-sources.mjs'

const DEC = path.join(ROOT, 'src/data/sahabaHadithSources.json')
const MT = path.join(ROOT, 'src/data/sahabaHadithMt.json')
const OUT = path.join(ROOT, 'src/data/sahabaHadiths.js')
const BOOK = { Buxari: 'bukhari', Muslim: 'muslim', Müslim: 'muslim', Tirmizi: 'tirmidhi', 'Əbu Davud': 'abudawud', Nəsai: 'nasai', 'İbn Macə': 'ibnmajah', 'Ibn Macə': 'ibnmajah' }
const BOOK_AZ = { bukhari: 'Buxari', muslim: 'Muslim', tirmidhi: 'Tirmizi', abudawud: 'Əbu Davud', nasai: 'Nəsai', ibnmajah: 'İbn Macə' }
export const MIN_COV = 0.8 // köhnə mətnin sözlərinin göstərilən hissədə örtüyü (build-quotes.mjs → MIN_QUOTE_COV)
export const MIN_COV_OK = 0.6 // əl ilə yoxlanmış (ok) — eyni hədis, köhnə mətn sərbəst ləfzdə idi
const HE_MIN = 0.85

const { HADITHS } = await import(pathToFileURL(path.join(ROOT, 'src/data/hadiths.js')).href)
const { matnOf, cutMatn, matnEnd } = await import(pathToFileURL(path.join(ROOT, 'src/utils/hadithMatn.js')).href)
const siteById = new Map(HADITHS.en.map(h => [h.id, h]))
const siteTr = Object.fromEntries(BASE_TR.map(l => [l, new Map(HADITHS[l].map(h => [h.id, h]))]))
const siteMt = Object.fromEntries(BASE_TR.map(l => [l, JSON.parse(fs.readFileSync(path.join(ROOT, `src/data/hadithMt/${l}.json`), 'utf8'))]))

let HE = null
async function heBase() {
  if (HE) return HE
  HE = {}
  for (const l of BASE_TR) { const d = await loadHeLang(l); if (d) HE[l] = d.map }
  return HE
}
const heAny = async (id) => { const he = await heBase(); return BASE_TR.map(l => he[l]?.get(id)).find(Boolean) || null }

// ── Göstərilən hissənin yeri: hərəkəsiz sözlər → xam mətndə (hərəkə, RLM, dırnaq, «ـ» arada ola bilər) ──
const VAR = { ا: '[اأإآٱ]', ي: '[يىئ]', ه: '[هة]', و: '[وؤ]' }
const HAR = '[\\u064B-\\u065F\\u0670\\u0640]*'
const wordsRe = (s) => new RegExp(norm(s).split(' ').filter(Boolean)
  .map(w => [...w].map(c => (VAR[c] || c) + HAR).join('')).join('[^\\u0621-\\u064A]+'))
/** { m, e } — from-un başlanğıcı və to-nun sonu (xam mətndə simvol indeksi) */
export function spanOf(text, from, to) {
  const a = wordsRe(from).exec(text)
  if (!a) throw new Error(`from tapılmadı: «${from}»`)
  let e = text.length
  if (to) {
    const re = wordsRe(to)
    const b = re.exec(text.slice(a.index))
    if (!b) throw new Error(`to tapılmadı: «${to}»`)
    e = a.index + b.index + b[0].length
  }
  return { m: a.index, e }
}

/** HE ərəb mətninin ravi girişindən («عن X قال:» — ilk ":" hərəkəsiz ilk 120 simvolda) sonrakı HAMISI (yalnız «…» deyil: HE
 *  tərcüməsi qissəni də deyir — göstərilən hissə ondan qısadırsa tərcümə artığını deyər) */
const heBody = (s) => {
  let t = String(s); let i = t.indexOf(':')
  if (i > 0 && norm(t.slice(0, i)).length < 120) t = t.slice(i + 1)
  // ikinci giriş: «قال رسول الله ﷺ:» (Peyğəmbərin sözündən əvvəl)
  i = t.indexOf(':')
  if (i > 0 && norm(t.slice(0, i)).length < 60 && /قَ?الَ?\s/.test(t.slice(0, i)) && !/[«"]/.test(t.slice(0, i))) t = t.slice(i + 1)
  return t
}
/** HE ərəb mətni bizim hissə ilə iki tərəfli tutuşurmu (hissə matnın ortasından ola bilər) */
function hePairExcerpt(text, m, e, ar, heAr) {
  // matnın sonu (şərh / ikinci isnad) — HE ilə müqayisəyə düşmür
  const pb = hePairBoth(text.slice(0, m + matnEnd(text.slice(m, e))), heAr, m)
  const inner = coverage(heBody(heAr), ar)
  return { ok: pb.ok && inner >= HE_MIN, why: pb.ok ? `HE matnı hissədə ${Math.round(inner * 100) / 100}` : pb.why }
}

async function fawazSub(d) {
  const sub = ((await fawazBook(d.c)).get(d.n) || []).find(x => x.h === d.h)
  if (!sub) throw new Error(`hadith-api-də yoxdur: ${d.c} ${d.n} (${d.h})`)
  return sub
}
/** Qərar → { ar, m, e, text } (ərəbcə — hadith-api-nin ardıcıl hissəsi, işarəsiz) */
async function fawazAr(d) {
  const sub = await fawazSub(d)
  const { m, e } = spanOf(sub.text, d.from, d.to)
  const guide = d.he ? (await heAny(d.he))?.ar || '' : ''
  const ar = cutMatn(sub.text.slice(m, e), guide, d.end || 0)
  return { ar, m, e, text: sub.text }
}

const mtKey = (d) => `${d.c}:${d.n}`
/** HE CSV-də bəzən HTML-escape olunmuş işarələr gəlir (&lt;…&gt;) — mətn dəyişmir, yalnız escape açılır (React mətn kimi göstərir) */
export const unEntity = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
/** HE mətni göstəriş üçün: escape açılır, sitat içində sitat üçün işlədilən «<…>» → „…“ (söz dəyişmir) */
export const heText = (s) => unEntity(s).replace(/<([^<>]*)>/g, '„$1“')

/** Qərar → profil hədisi { ar, source, he?, text?, mt?, hid? } */
async function itemOf(d, mtAll) {
  if (d.id) {
    const h = siteById.get(d.id)
    if (!h) throw new Error(`saytda hədis yoxdur: ${d.id}`)
    const guide = h.he ? (await heAny(h.he))?.ar || '' : ''
    const ar = cutMatn(matnOf(h), guide, 0, h.id)
    const text = {}, mt = {}
    for (const l of BASE_TR) {
      const x = siteTr[l].get(d.id)
      const t = String(x?.text || '').trim()
      if (x?.he && t && t !== String(x.ar || '').trim()) text[l] = t
      else if (siteMt[l][d.id]) mt[l] = siteMt[l][d.id]
    }
    return { ar, source: h.source, hid: d.id, ...(Object.keys(text).length ? { he: h.he, text } : {}), ...(Object.keys(mt).length ? { mt } : {}) }
  }
  const { ar } = await fawazAr(d)
  const text = {}, mt = {}
  if (d.he) {
    const he = await heBase()
    for (const l of BASE_TR) { const x = he[l]?.get(d.he); if (x) text[l] = heText(x.t) }
  }
  const own = mtAll[mtKey(d)] || {}
  for (const l of BASE_TR) if (!text[l]) {
    if (!String(own[l] || '').trim()) throw new Error(`AI tərcüməsi yoxdur: ${mtKey(d)} ${l} — src/data/sahabaHadithMt.json`)
    mt[l] = own[l].trim()
  }
  return { ar, source: `${BOOK_AZ[d.c]} ${d.n}`, ...(d.he ? { he: d.he, text } : {}), ...(Object.keys(mt).length ? { mt } : {}) }
}

// ═══════════ --init: köhnə (əl yazısı) hədislərdən qərarlar ═══════════
// Əl ilə yoxlama (content-review, 2026-12-14) — açar: <slug>#<köhnə indeks>.
//   from / to / end / h — göstərilən hissə; n — mətn eyni kitabda başqa nömrədə TƏK tapılıb (was — köhnə nömrə);
//   vfrom — nömrə yoxlaması (örtük) daha geniş hissədə: bu sözlərdən başlayan rəvayət (göstərilən — from-dan);
//   ok — örtük 0.6–0.8: eyni hədis, köhnə mətn sərbəst ləfzdə idi (səbəb); drop — çıxarılır (səbəb).
const RULES = {
  'abu-bakr-as-siddiq#0': { from: 'ان من امن الناس علي في صحبته', end: 1 },
  'abu-bakr-as-siddiq#1': { from: 'ما لاحد عندنا يد' },
  'abu-bakr-as-siddiq#2': { from: 'لست تاركا شيئا', to: 'ان ازيغ' },
  'abu-bakr-as-siddiq#3': { from: 'ارحم امتي بامتي' },
  'abu-bakr-as-siddiq#4': { from: 'الا من كان يعبد محمدا', to: 'فان الله حي لا يموت' },
  'umar-ibn-al-khattab#0': { from: 'لو كان بعدي نبي' },
  'umar-ibn-al-khattab#1': { from: 'ان الله جعل الحق', end: 1 },
  'umar-ibn-al-khattab#2': { drop: 'Ömərin sözü Tirmizi 2459-da hədisin matnı deyil — müəllifin şərhində isnadsız («ويروى عن عمر …») gəlir' },
  'umar-ibn-al-khattab#3': { drop: 'Buxari 3294-də ləfz başqadır («ما لقيك الشيطان قط سالكا فجا إلا سلك فجا غير فجك», örtük 0.17); köhnə mətn Buxaridə tapılmadı — mətn tutuşmur' },
  'umar-ibn-al-khattab#4': { drop: 'Muslim 2384 başqa hədisdir (Amr ibn əl-As: «ən sevimli kimdir?»); bu söz Müslimdə tapılmadı — nömrə təxmin edilmir' },
  'uthman-ibn-affan#0': { from: 'كان رسول الله صلي الله عليه وسلم مضطجعا' },
  'uthman-ibn-affan#1': { from: 'من جهز جيش العسره', end: 1 },
  'ali-ibn-abi-talib#0': { from: 'من كنت مولاه' },
  'ali-ibn-abi-talib#1': { n: 4416, from: 'الا ترضي ان تكون مني', was: 3706 },
  'khadijah-bint-khuwaylid#0': { from: 'خير نسايها مريم', ok: 'eyni hədis; hadith-api-də «خديجة» (köhnə mətndə «بنت خويلد» əlavəsi var idi)' },
  'khadijah-bint-khuwaylid#2': { from: 'اتي جبريل النبي' },
  'khadijah-bint-khuwaylid#3': { drop: 'Buxari 3818-in mətni fərqlidir (Aişənin qısqanclığı, «يكثر ذكرها»); «evdən çıxanda Xədicəni yad edərdi» sözü Buxaridə tapılmadı — nömrə təxmin edilmir' },
  'khadijah-bint-khuwaylid#4': { from: 'فقالت خديجه كلا والله', to: 'نوايب الحق' },
  'aisha-bint-abi-bakr#0': { from: 'فضل عايشه علي النساء' },
  'aisha-bint-abi-bakr#1': { h: 1739, from: 'فقلت يا ام المومنين انبييني عن خلق', to: 'كان القران' },
  'aisha-bint-abi-bakr#2': { from: 'ما خير رسول الله' },
  'aisha-bint-abi-bakr#3': { h: 6050, from: 'ما ضرب رسول الله' },
  'fatimah-bint-muhammad#0': { from: 'اما ترضين ان تكوني', end: 1 },
  'fatimah-bint-muhammad#1': { from: 'فاطمه بضعه مني' },
  'fatimah-bint-muhammad#2': { drop: 'Əbu Davud 5217: matnın ortasında ravi qeydi («وقال الحسن …») və katib əlavəsi «كرم الله وجهها» var — təmiz ardıcıl hissə kəsilmir' },
  'fatimah-bint-muhammad#3': { from: 'اتت النبي', vfrom: 'ان فاطمه', end: 1, ok: 'eyni hədis (Fatiməyə 33/33/34 təsbeh); köhnə mətn sərbəst ləfzdə idi' },
  'bilal-ibn-rabah#0': { from: 'يا بلال حدثني' },
  'bilal-ibn-rabah#1': { from: 'فقال عمر اولا تبعثون', ok: 'eyni hədis; hadith-api-də «قم فناد بالصلاة» (köhnə mətndə «فأذن»)' },
  'bilal-ibn-rabah#2': { from: 'ان بلالا ينادي بليل' },
  'abdullah-ibn-masud#0': { from: 'ان ابا بكر وعمر بشراه' },
  'abdullah-ibn-masud#1': { from: 'قال لي النبي' },
  'abdullah-ibn-masud#3': { from: 'سباب المسلم' },
  'salman-al-farisi#0': { from: 'لا يغتسل رجل يوم الجمعه' },
  'salman-al-farisi#1': { h: 606, from: 'قيل له قد علمكم', ok: 'eyni hədis; hadith-api-də bu söz Səlmana deyilir, o cavab verir' },
  'salman-al-farisi#2': { from: 'وفينا سلمان الفارسي', ok: 'eyni hədis; hadith-api-də «الإيمان … من هؤلاء» (köhnə mətndə «الدين … من فارس»)' },
  'salman-al-farisi#3': { from: 'ان ربكم تبارك وتعالي', ok: 'eyni hədis; hadith-api-də «إن ربكم تبارك وتعالى حيي كريم … صفرا» (köhnə mətndə «إن الله … خائبتين»)' },
  'abu-dharr-al-ghifari#0': { from: 'ما اظلت الخضراء' },
  'abu-dharr-al-ghifari#3': { h: 6493, from: 'انكم ستفتحون ارضا', end: 1 },
  'muadh-ibn-jabal#1': { drop: 'Tirmizi 1987 Əbu Zərrin rəvayətidir (Əbu Zərr profilində var); Müaz isnadı yalnız müəllifin qeydində «نحوه» kimi keçir, Tirmizi: «والصحيح حديث أبي ذر»' },
  'muadh-ibn-jabal#2': { from: 'ارحم امتي بامتي' },
  'muadh-ibn-jabal#3': { from: 'كنت ردف النبي' },
  'zaid-ibn-harithah#0': { drop: 'Albani: daif — Tirmizi 3813 (Ömərin Üsaməyə payı) əl-Albaninin hökmü ilə zəifdir; zəif hədis göstərilmir' },
  'zaid-ibn-harithah#1': { n: 2699, from: 'وقال لزيد انت اخونا ومولانا', to: 'ومولانا', was: 4006, alt: 4251 },
  'zaid-ibn-harithah#2': { from: 'امر رسول الله صلي الله عليه وسلم في غزوه موته', end: 1 },
  'zaid-ibn-harithah#3': { drop: 'Buxari 4263-də «ağladı» yoxdur (yalnız «يعرف فيه الحزن»); köhnə mətn tutuşmur və Buxaridə tapılmadı' },
  'zaid-ibn-harithah#4': { drop: 'Tirmizi 3819-da «ən sevimli» sözü Üsamə haqqındadır, Zeyd haqqında deyil — mətn tutuşmur' },
  'khalid-ibn-al-walid#0': { from: 'نعم عبد الله خالد بن الوليد', ok: 'eyni hədis; hadith-api-də «سيف من سيوف الله» (köhnə mətndəki «سلّه الله على الكفار» əlavəsi Tirmizidə yoxdur)' },
  'saad-ibn-abi-waqqas#0': { drop: 'Tirmizi 3751-in mətni yalnız «اللهم استجب لسعد إذا دعاك»dır; «سدد رميته» Tirmizidə tapılmadı — mətn tutuşmur' },
  'saad-ibn-abi-waqqas#1': { from: 'اقبل سعد' },
  'saad-ibn-abi-waqqas#2': { n: 3726, from: 'لقد رايتني', was: 3727 },
  'saad-ibn-abi-waqqas#3': { drop: 'Buxari 3728 Sədin «ilk ox atan ərəb» sözüdür; «duası qəbul olunurdu» mətni orada yoxdur və Buxaridə tapılmadı' },
  'talha-ibn-ubaydullah#0': { from: 'من سره ان ينظر' },
  'talha-ibn-ubaydullah#1': { drop: 'Əbu Bəkrin «ذلك اليوم كله لطلحة» sözü Tirmizi 3738-də yoxdur və Tirmizidə tapılmadı' },
  'talha-ibn-ubaydullah#2': { drop: 'köhnə mətn Buxari 4063 ilə tutuşmur (örtük 0.4); həmin Qeys rəvayəti Buxari 3724 kimi profildə qalır' },
  'talha-ibn-ubaydullah#3': { n: 3738, from: 'كان علي رسول الله صلي الله عليه وسلم يوم احد', was: 3740, alt: 1692 },
  'talha-ibn-ubaydullah#4': { from: 'رايت يد طلحه', ok: 'eyni hədis (Talhənin Peyğəmbəri ﷺ qoruyan əli şil oldu); köhnə mətn sərbəst ləfzdə idi' },
  'zubayr-ibn-al-awwam#0': { from: 'ان لكل نبي حواريا' },
  'zubayr-ibn-al-awwam#1': { drop: 'Buxari 3720-nin mətni başqadır (Bəni Qureyzə xəbəri, örtük 0.43); köhnə mətn Cabirin «حواري» hədisinin (Buxari 2846 və təkrarları) başlanğıcıdır — o hədis profildə Buxari 3719 kimi var' },
  'anas-ibn-malik#0': { from: 'خدمت النبي' },
  'anas-ibn-malik#1': { from: 'كان النبي صلي الله عليه وسلم احسن الناس خلقا', to: 'احسن الناس خلقا' },
  'anas-ibn-malik#4': { from: 'قالت امي يا رسول الله' },
  'abu-ubaidah-ibn-al-jarrah#0': { from: 'ان لكل امه امينا' },
  'abu-ubaidah-ibn-al-jarrah#1': { from: 'قال النبي صلي الله عليه وسلم لاهل نجران', to: 'فبعث ابا عبيده', ok: 'eyni hədis (Nəcran əhlinə «həqiqi əmin» — Əbu Ubeydə); köhnə mətn sərbəst ləfzdə idi' },
  'abu-ubaidah-ibn-al-jarrah#4': { drop: 'Buxari 3473 Üsamənin taun hədisidir; Əbu Ubeydənin «رحمة ربكم» sözü Buxaridə tapılmadı' },
}
/** Köhnə mətnin «عن X قال: قال رسول الله ﷺ:» kimi girişi — müqayisədən çıxır (göstərilən hissə adətən sözün özüdür) */
const LEAD_RE = /^\s*(?:عن|قال|قالت|كان)[^:]{0,45}:/
const bodyOf = (ar) => { let s = String(ar); while (LEAD_RE.test(s)) s = s.replace(LEAD_RE, ''); return s }

async function init(oldFile) {
  const { SAHABA: OLD, slugOf } = await import(pathToFileURL(path.resolve(oldFile)).href)
  const items = {}, dropped = [], fails = []
  const he = await heBase()
  for (const s of OLD) {
    const slug = slugOf(s)
    items[slug] = []
    for (const [i, q] of s.hadiths.entries()) {
      const key = `${slug}#${i}`
      const r = RULES[key] || {}
      const drop = (why) => dropped.push({ slug, i, source: q.source, ar: q.ar, why })
      if (r.drop) { drop(r.drop); continue }
      const sm = /^(Buxari|Muslim|Müslim|Tirmizi|Əbu Davud|Nəsai|İbn Macə|Ibn Macə) (\d+)$/.exec(String(q.source).trim())
      if (!sm) {
        drop(/^Əhməd/.test(q.source) ? 'Əhməd — Müsnəd hadith-api-də yoxdur, hərfi mətnimiz yoxdur'
          : `mənbə «${q.source}» hədis kitabı nömrəsi deyil (hərfi mətnimiz yoxdur) — nömrə təxmin edilmir`)
        continue
      }
      const c = BOOK[sm[1]], n = r.n || +sm[2]
      const body = bodyOf(q.ar)
      // 1) saytın hədisi (eyni kitab + nömrə, köhnə mətnin sözləri onun mətnində)
      const site = HADITHS.en.filter(h => h.c === c && h.n === n).map(h => ({ h, cov: skelCoverage(body, h.ar) })).sort((a, b) => b.cov - a.cov)[0]
      if (!r.from && site && site.cov >= MIN_COV) { items[slug].push({ id: site.h.id, cov: Math.round(site.cov * 100) / 100 }); continue }
      if (!r.from) throw new Error(`${key}: qayda yoxdur (${q.source})`)
      const subs = (await fawazBook(c)).get(n) || []
      const sub = r.h ? subs.find(x => x.h === r.h) : subs[0]
      if (!sub) throw new Error(`${key}: hadith-api-də yoxdur ${c} ${n}`)
      const d = { c, n, h: sub.h, from: r.from, ...(r.to ? { to: r.to } : {}), ...(r.end ? { end: r.end } : {}) }
      const { ar, m, e, text } = await fawazAr(d)
      const cov = Math.round(skelCoverage(body, r.vfrom ? (await fawazAr({ ...d, from: r.vfrom })).ar : ar) * 100) / 100
      if (cov < MIN_COV && !(r.ok && cov >= MIN_COV_OK)) { fails.push(`${key}: örtük ${cov} — ${ar.slice(0, 120)}`); continue }
      // HadeethEnc: yalnız iki tərəfli tutuşan
      const cand = nearestHe(ar, he.en, 5).find(x => hePairExcerpt(text, m, e, ar, he.en.get(x.id).ar).ok)
      items[slug].push({ ...d, ...(cand ? { he: cand.id } : {}), ...(r.vfrom ? { vfrom: r.vfrom } : {}), ...(r.ok ? { ok: r.ok } : {}), ...(r.was ? { was: r.was } : {}), ...(r.alt ? { alt: r.alt } : {}), cov })
    }
  }
  if (fails.length) { console.error(fails.join('\n')); process.exit(1) }
  fs.writeFileSync(DEC, JSON.stringify({ items, dropped }, null, 1) + '\n')
  const all = Object.values(items).flat()
  console.log(JSON.stringify({ kept: all.length, site: all.filter(x => x.id).length, he: all.filter(x => x.he).length, dropped: dropped.length }))
}

// ═══════════ build ═══════════
async function build() {
  const dec = JSON.parse(fs.readFileSync(DEC, 'utf8'))
  const mtAll = fs.existsSync(MT) ? JSON.parse(fs.readFileSync(MT, 'utf8')) : {}
  const out = {}, need = [], used = new Set()
  for (const [slug, list] of Object.entries(dec.items)) {
    out[slug] = []
    for (const d of list) {
      if (!d.id) used.add(mtKey(d))
      try { out[slug].push(await itemOf(d, mtAll)) } catch (e) {
        if (!/^AI tərcüməsi yoxdur/.test(e.message)) throw e
        const { ar } = await fawazAr(d)
        need.push({ key: mtKey(d), ar })
      }
    }
  }
  if (need.length) {
    console.error(`AI tərcüməsi lazımdır (${need.length}):\n` + need.map(x => `${x.key}\t${x.ar}`).join('\n'))
    process.exit(1)
  }
  const extra = Object.keys(mtAll).filter(k => !used.has(k))
  if (extra.length) { console.error(`sahabaHadithMt.json-da istifadə olunmayan açar: ${extra.join(', ')}`); process.exit(1) }
  const lines = Object.entries(out).map(([slug, list]) => `  ${JSON.stringify(slug)}: [\n${list.map(o => '    ' + JSON.stringify(o)).join(',\n')}${list.length ? ',\n' : ''}  ],`)
  fs.writeFileSync(OUT, `${genHeader('build-sahaba-hadiths.mjs', '// Qərarlar (yalnız istinadlar): src/data/sahabaHadithSources.json; AI tərcümələri: src/data/sahabaHadithMt.json')}// Səhabə profillərinin hədisləri — YALNIZ hərfi mənbə (sahibin hədis qaydası, 2026-12-14):
//   ar — hadith-api (Unlicense) ərəb nəşrinin ARDICIL hissəsi (matn; sonu şərh / ikinci isnaddan əvvəl kəsilib,
//        dırnaq işarələri atılıb) — söz dəyişdirilmir;
//   text + he — HadeethEnc.com tərcüməsi (he — id; yalnız HE ərəb mətni bizimki ilə tutuşursa), göstərəndə istinad;
//   mt — AI tərcüməsi (HE olmayan dildə), göstərəndə HƏMİŞƏ etiketlə (utils/hadithMt.js → MT_LABEL);
//   hid — saytın hədisi (/hadith/<id>): tərcümə saytdakı kimi (HE, yoxdursa src/data/hadithMt).
export const SAHABA_HADITHS = {
${lines.join('\n')}
}
`)
  const all = Object.values(out).flat()
  const st = Object.fromEntries(BASE_TR.map(l => [l, { he: all.filter(o => o.he && o.text?.[l]).length, mt: all.filter(o => o.mt?.[l]).length }]))
  console.log(JSON.stringify({ total: all.length, site: all.filter(o => o.hid).length, dropped: dec.dropped.length, tr: st }))
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const o = argOf('--init')
  if (o) await init(o)
  else await build()
}
