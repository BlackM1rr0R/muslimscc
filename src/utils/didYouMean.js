// ═══════════════════════════════════════════════════════
// "Bəlkə bunu axtarırdınız?" — səhv yazılmış söz / ünvan → saytın bölmələri
//
// GlobalSearch-in öz axtarışı (utils/search.js → searchIndex) sözün başlanğıcı və
// içində axtarır, amma hərf səhvini ("zakaat", "namz", "/qurann") tapmır. Bu modul
// səhifə adlarının və ünvanlarının sözləri ilə redaktə məsafəsini (Levenshtein) ölçür.
// İşlədən: GlobalSearch.jsx → suggestPages (404 səhifəsi və boş nəticə).
// Saf funksiyalar — DOM, localStorage yoxdur (tests/unit/did-you-mean.test.js).
// ═══════════════════════════════════════════════════════
import { normalize } from './search.js'

/** İki söz arasında redaktə məsafəsi; max-dan böyükdürsə max + 1 (erkən dayanır). */
export function editDistance(a, b, max = 3) {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      cur.push(v)
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]
}

/** Sözün uzunluğuna görə icazə verilən səhv sayı (qısa sözdə 1, uzunda 2–3). */
export const allowedTypos = (len) => (len <= 4 ? 1 : len <= 8 ? 2 : 3)

/** Mətn → normallaşdırılmış sözlər (ən azı 2 hərf; təkrarsız). */
export function wordsOf(text) {
  return [...new Set(normalize(String(text || '').replace(/[-_./+]+/g, ' ')).split(' ').filter(w => w.length >= 2))]
}

/**
 * Ünvandan axtarış sözləri: '/en/zakaat-calc' → 'zakaat calc'.
 * Dil prefiksi (langs) və yalnız rəqəmdən ibarət seqmentlər atılır.
 */
export function pathQuery(pathname, langs = []) {
  let parts = String(pathname || '').split(/[?#]/)[0].split('/').filter(Boolean)
  if (parts.length && langs.includes(parts[0].toLowerCase())) parts = parts.slice(1)
  const text = parts.map((p) => {
    try { return decodeURIComponent(p) } catch { return p }
  }).join(' ').replace(/[-_.+]+/g, ' ')
  return text.split(' ').filter(w => w && !/^\d+$/.test(w)).join(' ').slice(0, 80)
}

// Ümumi qısa sözlər (ünvanlarda və başlıqlarda: on-the-road, "How to Pray Salah") — sorğu
// sözü bunlarla "uyğun gəlməsin". normalize()-dən sonrakı yazılış.
const STOP = new Set(['the', 'and', 'for', 'with', 'your', 'from', 'how', 'what', 'into', 'about', 'you',
  've', 'ile', 'ucun', 'icin', 'nasil', 'для', 'как', 'и', 'في', 'من', 'على'])

/**
 * Hərf səhvinə dözümlü səhifə uyğunluğu.
 * pages: [{ key, terms: ['zakat', 'kalkulyator', …] }]  (terms — normallaşdırılmış sözlər)
 * Xal: hər sorğu sözü üçün ən yaxşı uyğunluq 1 − səhv/(hədd+1) (tam söz 1, bir səhv ~0.67), cəmlənir —
 * daha çox söz uyğun gələn səhifə yuxarıda. Bərabər xalda daha qısa (ümumi) səhifə, sonra mənbə sırası.
 * → açarlar, ən çox max.
 */
export function fuzzyPages(query, pages, max = 4) {
  const words = wordsOf(query).filter(w => w.length >= 3 && !STOP.has(w))
  if (!words.length) return []
  const scored = []
  pages.forEach((p, order) => {
    let score = 0
    for (const w of words) {
      const lim = allowedTypos(w.length)
      let best = 0
      for (const t of p.terms) {
        if (t.length < 3) continue
        let d
        if (t === w) d = 0
        // 3 hərfli söz yalnız tam uyğun gəlir ("dua")
        else if (w.length < 4 || t.length < 4) continue
        // Sözün başlanğıcı ("zakatcalc" ⊃ zakat, "ramaz" → ramazan)
        else if (w.startsWith(t) || t.startsWith(w)) d = 0.5
        else d = editDistance(w, t, lim)
        if (d > lim) continue
        const s = 1 - d / (lim + 1)
        if (s > best) best = s
      }
      score += best
    }
    if (score > 0) scored.push({ key: p.key, score, size: p.terms.length, order })
  })
  scored.sort((a, b) => b.score - a.score || a.size - b.size || a.order - b.order)
  return scored.slice(0, max).map(s => s.key)
}

/**
 * Sorğu saytda OLAN bölmənin hərf səhvi ilə yazılışıdırmı? ("zakaat", "namz", "qurann")
 * fuzzyPages-dən qat-qat sərtdir (təklif səxavətli ola bilər, statistika yox): HƏR söz bir səhifə sözünə
 * 1 hərf (9+ hərfdə 2) yaxındır və ya onunla başlayır. "Tapılmayanlar" siyahısına belə sorğu düşmür (GlobalSearch).
 */
export function isNearMiss(query, pages) {
  const words = wordsOf(query).filter(w => !STOP.has(w))
  if (!words.length) return false
  const terms = new Set(pages.flatMap(p => p.terms))
  return words.every(w => {
    if (terms.has(w)) return true
    if (w.length < 4) return false
    const lim = w.length <= 8 ? 1 : 2
    for (const t of terms) {
      if (t.length >= 4 && (w.startsWith(t) || editDistance(w, t, lim) <= lim)) return true
    }
    return false
  })
}

/**
 * Səhifələrin söz dəstləri: [{ key, texts: [başlıqlar, ünvan, açar sözlər] }] → [{ key, terms }].
 * Ümumi qısa sözlər (STOP) atılır.
 */
export function buildTerms(pages) {
  return pages.map(p => ({ key: p.key, terms: [...new Set(p.texts.flatMap(t => wordsOf(t)))].filter(t => !STOP.has(t)) }))
}

/** Siyahıları sıra ilə birləşdir (təkrarsız, istisnalarsız), ən çox max. */
export function mergeKeys(lists, max = 4, exclude = []) {
  const out = []
  const seen = new Set(exclude)
  for (const list of lists) {
    for (const k of list || []) {
      if (seen.has(k)) continue
      seen.add(k)
      out.push(k)
      if (out.length >= max) return out
    }
  }
  return out
}
