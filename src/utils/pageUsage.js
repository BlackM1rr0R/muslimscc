// ═══════════════════════════════════════════════════════
// "Səhifələrin istifadəsi" — admin statistikasının hesablama hissəsi (components/admin/PageUsagePanel.jsx)
//
// Server (GET /api/admin/analytics/pages) yalnız BAXILAN bölmələri qaytarır; burada saytın BÜTÜN marşrutları
// (seo/routes.js) əlavə olunur — sıfır baxışlı səhifə də siyahıya düşür. Saf funksiyalar (tests/unit/page-usage.test.js).
// Hökm vermir, yalnız rəqəmləri müqayisə oluna bilən edir:
//   • yeni səhifə (NEW_DAYS-dən az, və ya yaranma tarixi naməlum) — ayrıca qrupda, "az baxılan" sayılmır;
//   • sıralama gündəlik orta ilə: 40 günlük səhifə 90 günlüklə ədalətli müqayisə olunsun;
//   • dəyişmə yalnız kifayət qədər baxış və hər iki aralıqda kifayət qədər gün olanda göstərilir.
// ═══════════════════════════════════════════════════════

export const NEW_DAYS = 30
export const MIN_DATA_DAYS = 28      // bundan az gün yığılıbsa heç bir nəticə çıxarmaq olmaz
const TREND_MIN_VIEWS = 20           // iki aralığın cəmi — az rəqəmdə faiz mənasızdır
const TREND_MIN_DAYS = 14
const ENTRY_MIN_VISITORS = 20
const FALLING = -0.4

const DAY_MS = 86400e3
const dayMs = (iso) => Date.parse(`${iso}T00:00:00Z`)
const EMPTY = { views: 0, visitors: 0, recent: 0, prev: 0, last: null, entries: 0, entryBase: 0 }

/**
 * res   — server cavabı; pages — [{ key, path, noindex }] (routes.js PAGES); dates — { key: 'YYYY-MM-DD' }
 * → { rows, enough, days } ; row: { key, path, noindex, views, detail, perDay, last, change, entryShare, since, age, status }
 *   status: 'new' | 'never' | 'falling' | 'ok'
 */
export function buildUsage(res, pages, dates = {}) {
  const by = new Map((res.items || []).map((r) => [r.key, r]))
  const { counted, to } = res
  const rows = pages.filter((p) => p.key !== 'admin').map((p) => {
    const a = by.get(`/${p.path}`) || EMPTY
    const d = (p.path && by.get(`/${p.path}/*`)) || EMPTY
    const sum = (k) => a[k] + d[k]
    const since = dates[p.key] || null
    const age = since ? Math.round((dayMs(to) - dayMs(since)) / DAY_MS) + 1 : null
    const fresh = age === null || age < NEW_DAYS
    const views = sum('views')
    // Səhifə aralığın içində yaranıbsa — yalnız mövcud olduğu günlər
    const liveDays = Math.max(1, Math.min(counted.total, age ?? counted.total))
    const recent = sum('recent'), prev = sum('prev')
    let change = null
    if (age !== null && age >= 56 && recent + prev >= TREND_MIN_VIEWS && counted.recent >= TREND_MIN_DAYS && counted.prev >= TREND_MIN_DAYS && prev > 0) {
      change = (recent / counted.recent) / (prev / counted.prev) - 1
    }
    const base = sum('entryBase')
    return {
      key: p.key, path: `/${p.path}`, noindex: Boolean(p.noindex), views, detail: d.views, perDay: views / liveDays,
      last: [a.last, d.last].filter(Boolean).sort().pop() || null, change,
      entryShare: base >= ENTRY_MIN_VISITORS ? Math.min(1, sum('entries') / base) : null,
      since, age,
      status: fresh ? 'new' : views === 0 ? 'never' : change !== null && change <= FALLING ? 'falling' : 'ok',
    }
  })
  return { rows, days: counted.total, enough: counted.total >= MIN_DATA_DAYS }
}

export const USAGE_VIEWS = ['least', 'never', 'falling', 'most', 'new']

const byKey = (a, b) => (a.key < b.key ? -1 : 1)
const VIEW = {
  least: (rows) => rows.filter((r) => r.status !== 'new' && r.views > 0).sort((a, b) => a.perDay - b.perDay || byKey(a, b)),
  never: (rows) => rows.filter((r) => r.status === 'never').sort((a, b) => String(a.since).localeCompare(String(b.since)) || byKey(a, b)),
  falling: (rows) => rows.filter((r) => r.status === 'falling').sort((a, b) => a.change - b.change || byKey(a, b)),
  most: (rows) => rows.filter((r) => r.views > 0).sort((a, b) => b.perDay - a.perDay || byKey(a, b)),
  new: (rows) => rows.filter((r) => r.status === 'new').sort((a, b) => b.perDay - a.perDay || byKey(a, b)),
}

/** Görünüş → sıralanmış sətirlər */
export const usageRows = (rows, view) => (VIEW[view] || VIEW.least)(rows)
