// ═══════════════════════════════════════════════════════
// Gecəlik Lighthouse nəticəsinin xülasəsini admin panelinə göndər (.github/workflows/seo-nightly.yml)
//
//   LH_INGEST_TOKEN=… node scripts/lh-ingest.mjs [.lighthouseci] [https://muslims.cc/api/lh-ingest]
//
// .lighthouseci/manifest.json (LHCI filesystem hədəfi) və ya lhr-*.json fayllarını oxuyur; hər URL üçün
// yalnız rəqəmlər göndərilir: performans balı (0–1), LCP (ms), CLS, TBT (ms). Hesabatın özü göndərilmir.
// Server: server/siteHealth.js → POST /api/lh-ingest (Authorization: Bearer). Yalnız Node daxili modulları.
// Token yoxdursa heç nə etmir (0 ilə çıxır). Göndərmək alınmasa xəbərdarlıq verir, işi yıxmır (exit 0).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] || '.lighthouseci'
const endpoint = process.argv[3] || process.env.LH_INGEST_URL || 'https://muslims.cc/api/lh-ingest'
const token = process.env.LH_INGEST_TOKEN || ''

/** lhr obyekti → { url, perf, lcp, cls, tbt } | null */
export function summarize(lhr) {
  if (!lhr || typeof lhr !== 'object') return null
  const url = lhr.finalDisplayedUrl || lhr.finalUrl || lhr.requestedUrl
  if (typeof url !== 'string') return null
  const a = lhr.audits || {}
  const v = (id) => (a[id] && typeof a[id].numericValue === 'number' && Number.isFinite(a[id].numericValue) ? a[id].numericValue : null)
  const score = lhr.categories && lhr.categories.performance ? lhr.categories.performance.score : null
  const round = (x, d) => (x === null ? null : Math.round(x * 10 ** d) / 10 ** d)
  return {
    url: url.split('#')[0].split('?')[0],
    perf: typeof score === 'number' ? round(score, 2) : null,
    lcp: round(v('largest-contentful-paint'), 0),
    cls: round(v('cumulative-layout-shift'), 4),
    tbt: round(v('total-blocking-time'), 0),
  }
}

/** Qovluqdan təmsilçi lhr faylları (manifest varsa — isRepresentativeRun) */
export function collect(d) {
  const files = []
  const mf = path.join(d, 'manifest.json')
  if (fs.existsSync(mf)) {
    for (const e of JSON.parse(fs.readFileSync(mf, 'utf8'))) {
      if (e && e.isRepresentativeRun !== false && typeof e.jsonPath === 'string') files.push(path.isAbsolute(e.jsonPath) ? e.jsonPath : path.join(d, path.basename(e.jsonPath)))
    }
  }
  if (!files.length && fs.existsSync(d)) {
    for (const f of fs.readdirSync(d)) if (/^lhr-.*\.json$/.test(f)) files.push(path.join(d, f))
  }
  const byUrl = new Map()
  for (const f of files) {
    try { const s = summarize(JSON.parse(fs.readFileSync(f, 'utf8'))); if (s) byUrl.set(s.url, s) } catch { /* pozuq fayl */ }
  }
  return [...byUrl.values()].slice(0, 40)
}

async function main() {
  if (!token) { console.log('LH_INGEST_TOKEN yoxdur — panelə göndərilmir'); return }
  const results = collect(dir)
  if (!results.length) { console.log(`::warning::${dir}-də Lighthouse nəticəsi tapılmadı`); return }
  const body = { runAt: new Date().toISOString(), commit: /^[0-9a-f]{40}$/.test(process.env.GITHUB_SHA || '') ? process.env.GITHUB_SHA : undefined, results }
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'User-Agent': 'lh-ingest' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
    if (res.ok) console.log(`panelə göndərildi: ${results.length} səhifə`)
    else console.log(`::warning::panel qəbul etmədi: HTTP ${res.status}`)
  } catch (e) {
    console.log(`::warning::panelə göndərmək alınmadı: ${e && e.message}`)
  }
}

if (process.argv[1]?.endsWith('lh-ingest.mjs')) main()
