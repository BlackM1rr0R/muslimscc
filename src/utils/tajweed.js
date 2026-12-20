// ═══════════════════════════════════════════════════════
// Təcvid rəngləri — quran.com API v4 `text_uthmani_tajweed` işarələməsinin təhlili
//
//   parseTajweed(html)        → [{ t: 'mətn', c: 'qayda' | '' }] | null
//   tajweedRows(verses, total) → hər ayə üçün seqmentlər (və ya null — həmin ayə rəngsiz)
//
// MƏNBƏ: rənglər hərflərə ƏLLƏ verilmir — quran.com-un öz işarələməsidir
// (<tajweed class=qayda>…</tajweed>, sonda <span class=end>N</span>). Bu nəşrin hərfləri
// saytın standart Üsmani mətnindən (alquran.cloud) bəzi yerlərdə fərqlənir, ona görə
// rəngləri başqa mətnə KÖÇÜRMÜRÜK: təcvid rejimində ayə məhz həmin nəşrin öz mətni ilə
// göstərilir (hərflər və rənglər bir mənbədən). Pozuq işarələmə olan ayə (məs. 32:3-də
// qırıq teq) rədd edilir — oxuyucu onu standart mətnlə, rəngsiz göstərir.
// HTML heç vaxt DOM-a yazılmır: yalnız mətn seqmentləri (React özü qaçırır).
// ═══════════════════════════════════════════════════════

// Mənbənin qayda sinifləri (quran.com) — legend sırası ilə
export const TAJWEED_RULES = [
  'ham_wasl', 'laam_shamsiyah', 'slnt',
  'madda_normal', 'madda_permissible', 'madda_obligatory', 'madda_necessary',
  'qalaqah', 'ghunnah', 'ikhafa', 'ikhafa_shafawi', 'iqlab',
  'idgham_ghunnah', 'idgham_wo_ghunnah', 'idgham_shafawi', 'idgham_mutajanisayn', 'idgham_mutaqaribayn',
]
const KNOWN = new Set(TAJWEED_RULES)

// Ərəb hərfləri, hərəkələr, Quran işarələri, boşluq və birləşdiricilər — başqa simvol
// (məs. "<", ">", latın hərfi) varsa işarələmə pozuqdur
const ARABIC_ONLY = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u200C\u200D\u00A0 ]+$/

/**
 * Bir ayənin işarələməsi → seqmentlər. İç-içə teqdə ən daxili qayda götürülür.
 * Naməlum sinif → rəngsiz mətn. Pozuq/boş giriş → null.
 */
export function parseTajweed(html) {
  if (typeof html !== 'string' || !html) return null
  const src = html.replace(/<span class=end>[^<]*<\/span>/g, '')
  const re = /<tajweed class=([a-z_]+)>|<\/tajweed>|([^<]+)|</g
  const stack = []
  const out = []
  let m
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) { stack.push(m[1]); continue }
    if (m[0] === '</tajweed>') { stack.pop(); continue }
    if (m[2] === undefined) return null          // tək "<" — tanınmayan teq
    const top = stack.length ? stack[stack.length - 1] : ''
    const c = KNOWN.has(top) ? top : ''
    const last = out[out.length - 1]
    if (last && last.c === c) last.t += m[2]
    else out.push({ t: m[2], c })
  }
  const text = out.map(s => s.t).join('').trim()
  if (!text || !ARABIC_ONLY.test(text)) return null
  // Sondakı boşluq (ayə nömrəsindən əvvəl) atılır
  const tail = out[out.length - 1]
  tail.t = tail.t.replace(/\s+$/, '')
  if (!tail.t) out.pop()
  return out
}

/** Seqmentlərin düz mətni (test və ekran oxuyucusu üçün) */
export const tajweedText = segs => (segs || []).map(s => s.t).join('')

/**
 * API cavabının ayələri → uzunluğu total olan massiv. Ayə açarı (s:a) sırası yoxlanır;
 * uyğunsuz cavab (say fərqli, açar səhv) → xəta. Ayrı-ayrı pozuq ayə → null.
 */
export function tajweedRows(surah, verses, total) {
  if (!Array.isArray(verses) || verses.length !== total) throw new Error('tajweed-count')
  return verses.map((v, i) => {
    if (v?.verse_key !== `${surah}:${i + 1}`) throw new Error('tajweed-key')
    return parseTajweed(v.text_uthmani_tajweed)
  })
}

export const TAJWEED_API = 'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed'
export const tajweedUrl = surah => `${TAJWEED_API}?chapter_number=${surah}`

// ── Seçim (cihaz səviyyəsində görünüş — şrift ölçüsü kimi; profil/sinxron açarı DEYİL) ──
export const TAJWEED_KEY = 'quran_tajweed'
const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }
/** Susmaya görə SÖNÜLÜ; yalnız "1" açıq sayılır. Mount-dan SONRA oxunur (prerender ilə eyni ilk render) */
export function readTajweedOn() {
  try { return safeStorage()?.getItem(TAJWEED_KEY) === '1' } catch { return false }
}
export function writeTajweedOn(on) {
  try { safeStorage()?.setItem(TAJWEED_KEY, on ? '1' : '0') } catch { /* yaddaş bağlıdır */ }
}
