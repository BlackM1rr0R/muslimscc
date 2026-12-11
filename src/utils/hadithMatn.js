// Hədisin matnı (isnaddan sonrakı hissə) — başlıq, qısa mətn, bildiriş üçün. Mətn hadith-api-dən OLDUĞU KİMİDİR;
// m (matnın başlanğıcı, simvol indeksi) scripts/build-hadith-sources.mjs hesablayır. Heç nə dəyişdirilmir, yalnız
// başlanğıcdakı dırnaq/boşluq atlanır.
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
// Matndan sonra gələn şərh / isnad başlanğıcları (söz sərhədində) — matnın içində gəlmir
const COMMENT_RE = new RegExp(`(?:^|\\s)(?:${[
  'قال ابو عيسى', 'قال ابو داود', 'قال ابو عبد الله', 'قال وفي الباب', 'وفي الباب عن', 'قال هذا حديث', 'هذا حديث حسن',
  'هذا حديث صحيح', 'هذا حديث غريب', 'قال محمود', 'وحدثنا', 'حدثنا', 'واخبرنا', 'اخبرنا',
].map(arRe).join('|')})`)
// Bağlayan dırnaqdan sonra başlayan rəvayət qeydi (ikinci isnad «وعن …», «قال محمد بن …», «ورواه …»)
const SEG_RE = new RegExp(`^\\s*(?:${['وعن', 'ورواه', 'وروي', 'قال محمد بن', 'قال ابو'].map(arRe).join('|')})(?=\\s|$)`)
// Bağlayan dırnaq + nöqtə (hadith-api: " . / ".) — danışığın sonu
const END_RE = /\u200f?"\u200f?\s*\u200f?\.\u200f?/g
const tokens = (s) => String(s || '').replace(/[ً-ٰٟـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه').replace(/[^ء-ي\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/^(وال|فال)/, 'ال'))

/** hadith-api dırnaq işarələrini at (dırnaq və dırnaq + nöqtə → boşluq; RLM-lər silinir), boşluqları sıxla, sondakı nöqtəni at */
export const stripMatnMarkers = (s) => String(s || '')
  .replace(/\u200f?"\u200f?(?:\s*\u200f?\.\u200f?)?/g, ' ').replace(/\u200f/g, '')
  .replace(/\s+/g, ' ').replace(/ ([.,،])/g, '$1').replace(/^[\s.]+|[\s.،,]+$/g, '')

/**
 * Matnın sonunu tap və işarələri at. s — matn (isnaddan sonrası, matnOf). guide — eyni hədisin HadeethEnc ərəb mətni
 * (yalnız sonun harada olduğunu göstərir; göstərilən mətn s-in ARDICIL başlanğıc hissəsidir).
 * 1) şərh / ikinci isnad başlayan yerdə kəsilir; 2) guide varsa, bağlayan dırnaqdan sonrakı hissə yalnız sözlərinin
 * ≥60%-i guide-da olduqda saxlanılır (dialoq davam edir), yoxsa orada kəsilir. 3) bağlayan dırnaqdan sonra rəvayət
 * qeydi (SEG_RE) başlayırsa — orada kəsilir. end — əl ilə: yalnız ilk end danışıq (bağlayan dırnağa qədər) saxlanılır.
 */
export function cutMatn(s, guide = '', end = 0) {
  let t = String(s || '')
  const c = COMMENT_RE.exec(t)
  if (c) t = t.slice(0, c.index)
  const all = [...t.matchAll(END_RE)].map((m) => m.index + m[0].length)
  const k = all.findIndex((e) => SEG_RE.test(t.slice(e)))
  if (k >= 0) t = t.slice(0, all[k])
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
