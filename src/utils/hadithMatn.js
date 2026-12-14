// Hədisin matnı (isnaddan sonrakı hissə) — başlıq, qısa mətn, bildiriş üçün. Mətn hadith-api-dən OLDUĞU KİMİDİR;
// m (matnın başlanğıcı, simvol indeksi) scripts/build-hadith-sources.mjs hesablayır. Heç nə dəyişdirilmir, yalnız
// başlanğıcdakı dırnaq/boşluq atlanır.
import { HADITH_MATN_END } from '../data/hadithMatnEnd.js'
export const matnOf = (h) => {
  const s = String(h?.ar || h?.arText || '')
  const m = Number(h?.m) || 0
  return (m > 0 && m < s.length ? s.slice(m) : s).replace(/^[\s"«\u200f]+/, '').trim()
}

// ── Matnın SONU (2026-12-11, content-review) ──
// hadith-api mətni matndan sonra da davam edir: bağlayan dırnaq " ., sonra müəllifin şərhi («قال أبو عيسى …»),
// ikinci isnad («حدثنا …»), «وفي الباب عن …». Sitat / vidjet üçün matn həmin yerdə kəsilir; mətn özü DƏYİŞMİR —
// yalnız kəsim + hadith-api-nin dırnaq/nöqtə işarələri (RLM ilə əhatəli " və .) atılır.
const HARAKAT = '[\\u064B-\\u065F\\u0670\\u0640]*'
const LETTER = { ا: '[اأإآٱ]', ي: '[يى]', ه: '[هة]' }
const arRe = (w) => [...w].map((c) => (c === ' ' ? '\\s+' : (LETTER[c] || c) + HARAKAT)).join('')
// Matndan sonra gələn şərh başlanğıcları (söz sərhədində) — matnın içində gəlmir
// (söz sərhədi: boşluq və ya hadith-api işarəsi — «‏.‏وَفِي الْبَابِ» boşluqsuz da gəlir)
const COMMENT_RE = new RegExp(`(?:^|[\\s\u200f.])(?:${[
  'قال ابو عيسى', 'قال ابو داود', 'قال ابو عبد الله', 'قال وفي الباب', 'وفي الباب عن', 'قال هذا حديث', 'هذا حديث حسن',
  'هذا حديث صحيح', 'هذا حديث غريب', 'وهذا حديث', 'وفي الحديث قصه', 'قال محمود',
].map(arRe).join('|')})`)
// İkinci isnadın başlanğıcı. Dialoqda da gələ bilər («أخبرنا بخيرنا من شرنا»), ona görə yalnız cümlə sərhədindən
// (‏"‏ ‏.‏ və ya ‏.‏) sonra ≤ ISNAD_LEAD söz içində gəlirsə isnad sayılır; o halda həmin sərhəddə kəsilir — aradakı
// «قال عباس العنبري», «تابعه عبد الرزاق قال», «حدثني محمد بن سلام» kimi rəvayət qeydi də matna düşmür.
const ISNAD_RE = new RegExp(`(?:^|[\\s\u200f.])(?:${['وحدثنا', 'حدثنا', 'واخبرنا', 'اخبرنا'].map(arRe).join('|')})`, 'g')
const STOP_RE = /\u200f?"\u200f?\s*\u200f?\.\u200f?|\u200f\.\u200f/g
const ISNAD_LEAD = 8
const wordCount = (s) => String(s).replace(/[\u200f".،,]/g, ' ').trim().split(/\s+/).filter(Boolean).length
// Bağlayan dırnaqdan sonra başlayan rəvayət / müəllif qeydi (ikinci isnad «وعن …», «قال محمد بن …», «ورواه …»,
// mütabaə «تابعه …», «اختصره …», «وزاد …», «انتهى حديث …», «وفي حديث …», «ويروى …», «خالفه …») — Peyğəmbərin sözü
// bu sözlərlə başlamır
const SEG_RE = new RegExp(`^\\s*(?:${[
  'وعن', 'ورواه', 'رواه', 'وروي', 'ويروى', 'قال وروى', 'قال محمد بن', 'قال ابو', 'تابعه', 'اختصره', 'وزاد', 'انتهى',
  'وفي حديث', 'خالفه',
].map(arRe).join('|')})(?=\\s|$)`)
// Bağlayan dırnaq + nöqtə (hadith-api: " . / ".) — danışığın sonu
const END_RE = /\u200f?"\u200f?\s*\u200f?\.\u200f?/g
// Nəvəvi «Ərbəin» nəşrinin sonundakı sətir sonu (<br>) və təxric etiketi «[رَوَاهُ …]» — matn deyil (795, 1786, 1959)
const RIWAYA_RE = new RegExp(`<br\\s*/?>|\\[\\s*${arRe('رواه')}`, 'i')
const BR_RE = /<br\s*\/?>/gi
// Əl ilə verilmiş matn sonu (src/data/hadithMatnEnd.js): sözlər hərəkəsiz müqayisə ilə axtarılır
const stopRe = new Map()
const stopOf = (id) => {
  const w = id != null ? HADITH_MATN_END[id] : null
  if (!w) return null
  if (!stopRe.has(w)) stopRe.set(w, new RegExp(arRe(w.replace(/[\u064B-\u065F\u0670\u0640]/g, ''))))
  return stopRe.get(w)
}
const tokens = (s) => String(s || '').replace(/[ً-ٰٟـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه').replace(/[^ء-ي\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/^(وال|فال)/, 'ال'))

/** hadith-api dırnaq işarələrini at (dırnaq və dırnaq + nöqtə → boşluq; RLM-lər silinir), boşluqları sıxla; kənarlara toxunmur */
export const dropMatnMarkers = (s) => String(s || '')
  .replace(BR_RE, ' ').replace(/\u200f?"\u200f?(?:\s*\u200f?\.\u200f?)?/g, ' ').replace(/\u200f/g, '')
  .replace(/\s+/g, ' ').replace(/ ([.,،])/g, '$1').trim()

/** dropMatnMarkers + başdakı nöqtəni və sondakı nöqtə / vergülü at (qısa sitat üçün) */
export const stripMatnMarkers = (s) => dropMatnMarkers(s).replace(/^[\s.]+|[\s.،,]+$/g, '')

/**
 * Matnın xam sonu (s-in simvol indeksi, işarələr hələ atılmayıb): şərh / ikinci isnad / bağlayan dırnaqdan sonrakı
 * rəvayət qeydi başlayan yer. Guide-sız qayda — cutMatn və splitHadithAr eyni yerdə kəsir.
 */
export function matnEnd(s, id = null) {
  const t = String(s || '')
  // Əl ilə verilmiş son (hadithMatnEnd.js) — avtomatik qaydadan üstündür
  const stop = stopOf(id)
  const hit = stop && stop.exec(t)
  if (hit) return hit.index + hit[0].length
  let end = t.length
  const c = COMMENT_RE.exec(t)
  if (c) end = c.index
  const r = RIWAYA_RE.exec(t)
  if (r && r.index < end) end = r.index
  const stops = [...t.matchAll(STOP_RE)].map((m) => m.index + m[0].length)
  for (const m of t.matchAll(ISNAD_RE)) {
    if (m.index >= end) break
    const b = stops.filter((e) => e <= m.index).pop()
    const lead = wordCount(t.slice(b ?? 0, m.index))
    if (b != null) {
      if (lead <= ISNAD_LEAD) { end = b; break }
      continue // uzun cümlənin içində — dialoqdur, isnad deyil
    }
    if (lead > 0) { end = m.index; break }
  }
  const all = [...t.slice(0, end).matchAll(END_RE)].map((m) => m.index + m[0].length)
  const k = all.findIndex((e) => SEG_RE.test(t.slice(e, end)))
  return k >= 0 ? all[k] : end
}

/**
 * Matnın sonunu tap və işarələri at. s — matn (isnaddan sonrası, matnOf). guide — eyni hədisin HadeethEnc ərəb mətni
 * (yalnız sonun harada olduğunu göstərir; göstərilən mətn s-in ARDICIL başlanğıc hissəsidir).
 * 1) şərh / ikinci isnad başlayan yerdə kəsilir (matnEnd); 2) guide varsa, bağlayan dırnaqdan sonrakı hissə yalnız
 * sözlərinin ≥60%-i guide-da olduqda saxlanılır (dialoq davam edir), yoxsa orada kəsilir. 3) bağlayan dırnaqdan sonra
 * rəvayət qeydi (SEG_RE) başlayırsa — orada kəsilir. end — əl ilə: yalnız ilk end danışıq (bağlayan dırnağa qədər) saxlanılır.
 */
export function cutMatn(s, guide = '', end = 0, id = null) {
  let t = String(s || '')
  // Əl ilə verilmiş son — guide / end qaydası tətbiq olunmur
  if (stopOf(id)?.test(t)) return stripMatnMarkers(t.slice(0, matnEnd(t, id)))
  t = t.slice(0, matnEnd(t))
  const all = [...t.matchAll(END_RE)].map((m) => m.index + m[0].length)
  if (end > 0 && all[end - 1] != null && all[end - 1] < t.length) t = t.slice(0, all[end - 1])
  if (guide) {
    const g = new Set(tokens(guide))
    const ends = [...t.matchAll(END_RE)].map((m) => m.index + m[0].length)
    let keep = ends.length ? ends[0] : t.length
    for (let i = 0; i < ends.length; i++) {
      const seg = tokens(t.slice(ends[i], i + 1 < ends.length ? ends[i + 1] : t.length))
      if (!seg.length) { keep = t.length; break }
      if (seg.filter((w) => g.has(w)).length / seg.length < 0.6) break
      keep = i + 1 < ends.length ? ends[i + 1] : t.length
    }
    t = t.slice(0, keep)
  }
  return stripMatnMarkers(t)
}

/**
 * Qısa göstəriş (vidjet, kart, bildiriş, SEO təsviri, sitat) üçün hədisin ərəbcəsi: matn, sonu şərh / ikinci isnaddan
 * əvvəl kəsilib, hadith-api dırnaq işarələri atılıb. Həmişə stripMatnMarkers(matnOf(h))-in başlanğıcıdır.
 * guide — HadeethEnc ərəb mətni (əldə varsa; yoxdursa guide-sız qayda).
 */
export const shortMatn = (h, guide = '') => cutMatn(matnOf(h), guide, 0, h?.id)

/**
 * Tam hədis səhifəsi üçün ərəb mətnini üç ardıcıl hissəyə böl (heç nə atılmır, isnad + matn + note === ar):
 *   isnad — m-dən əvvəlki hissə (və matnın başındakı dırnaq), matn — hədisin özü (matnEnd-ə qədər),
 *   note — sondakı şərh / ikinci isnad (müəllifin qeydi; ayrıca, sönük göstərilir).
 * m yoxdursa isnad boşdur (yalnız başdakı dırnaq).
 */
export function splitHadithAr(ar, m = 0, id = null) {
  const s = String(ar || '')
  const k = Number(m) > 0 && Number(m) < s.length ? Number(m) : 0
  const lead = (/^[\s"«\u200f]+/.exec(s.slice(k)) || [''])[0].length
  const start = k + lead
  const end = start + matnEnd(s.slice(start), id)
  return { isnad: s.slice(0, start), matn: s.slice(start, end), note: s.slice(end) }
}

/**
 * Tam səhifədə göstərilən sönük qeyd (splitHadithAr → note): işarələr və <br> atılır; qeyd yalnız təxric etiketindən
 * («[رَوَاهُ الْبُخَارِيُّ]، [وَمُسْلِمٌ]») ibarətdirsə — göstərilmir (mənbə sətri onsuz da var).
 */
export function noteText(note) {
  const t = dropMatnMarkers(note).replace(/^[\s.،,]+/, '')
  return /^(?:\[[^\]]*\][\s.،,]*)+$/.test(t) ? '' : t
}
