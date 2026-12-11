// ═══════════════════════════════════════════════════════
// Hədis kitabxanası — fawazahmed0/hadith-api (Unlicense)
//
// Fayllar jsDelivr CDN-dən (CORS: *), bölmə-bölmə yüklənir — heç vaxt
// bütöv kitab (bəziləri 10+ MB) yüklənmir:
//   editions/<nəşr>/sections/<bölmə>.min.json
//   nəşr = ara-<kitab>, məs. ara-bukhari (2026-12-11: yalnız ərəbcə — hadith-api-nin
//   tərcümə nəşrləri işlədilmir; tərcümə yalnız HadeethEnc.com-dan, src/api/hadeethenc.js)
// Cavab: { metadata: { name, section, section_detail }, hadiths: [
//   { hadithnumber, arabicnumber, text, grades: [{ name, grade }], reference } ] }
// CDN əlçatmazdırsa — müəllifin tövsiyə etdiyi ehtiyat ünvan (raw.githubusercontent).
//
// Keş: yaddaşda (Map) + Cache Storage ("hadith-lib-v1") — təkrar açılışda
// və oflayn rejimdə şəbəkəsiz işləyir. Cache API yoxdursa sadəcə şəbəkə.
// Mətn və dərəcələr OLDUĞU KİMİ qaytarılır — heç nə dəyişmir/hesablanmır.
// ═══════════════════════════════════════════════════════

const BASES = [
  'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1',
  'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1',
]
const CACHE = 'hadith-lib-v1'
const memory = new Map()

export const sectionUrl = (edition, section, base = BASES[0]) =>
  `${base}/editions/${edition}/sections/${section}.min.json`

async function fromCache(url) {
  try {
    if (typeof caches === 'undefined') return null
    const c = await caches.open(CACHE)
    const r = await c.match(url)
    return r ? await r.json() : null
  } catch { return null }
}
async function toCache(url, data) {
  try {
    if (typeof caches === 'undefined') return
    const c = await caches.open(CACHE)
    await c.put(url, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } }))
  } catch { /* yaddaş dolu və ya bağlıdır */ }
}

function valid(data) {
  return data && Array.isArray(data.hadiths)
}

/**
 * Bir nəşrin bir bölməsi. Uğursuz olsa Error atır (err.offline — şəbəkə yoxdur).
 * @param {string} edition  məs. 'ara-bukhari'
 * @param {number} section
 * @param {AbortSignal} [signal]
 */
export async function fetchSection(edition, section, signal) {
  const key = `${edition}/${section}`
  if (memory.has(key)) return memory.get(key)
  const primary = sectionUrl(edition, section)
  const cached = await fromCache(primary)
  if (valid(cached)) { memory.set(key, cached); return cached }

  let lastErr = null
  for (const base of BASES) {
    try {
      const res = await fetch(sectionUrl(edition, section, base), { signal })
      if (!res.ok) { lastErr = new Error(`HTTP ${res.status}`); continue }
      const data = await res.json()
      if (!valid(data)) { lastErr = new Error('bad data'); continue }
      memory.set(key, data)
      toCache(primary, data)
      return data
    } catch (e) {
      if (e?.name === 'AbortError') throw e
      lastErr = e
    }
  }
  const err = lastErr || new Error('fetch failed')
  err.offline = typeof navigator !== 'undefined' && navigator.onLine === false
  throw err
}

/**
 * Bölmənin ərəbcə mətni və dərəcələri (ara-<kitab>). Adı köhnə çağırışlarla uyğunluq üçün saxlanılıb;
 * 3-cü arqument (keçmişdə tərcümə nəşri) nəzərə alınmır — tr həmişə boşdur, trError həmişə false.
 * Qaytarır: { hadiths: [{ n, an, ar, tr: '', grades }], trError: false }
 */
export async function fetchSectionPair(book, section, _unused, signal) {
  const data = await fetchSection(`ara-${book}`, section, signal)
  const hadiths = data.hadiths.map((h) => ({
    n: String(h.hadithnumber),
    an: h.arabicnumber != null ? String(h.arabicnumber) : '',
    ar: String(h.text || ''),
    tr: '',
    grades: (h.grades || []).filter(g => g && g.name && g.grade && String(g.grade).trim() !== '-'),
  }))
  return { hadiths, trError: false }
}
