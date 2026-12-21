// ═══════════════════════════════════════════════════════
// SEO title/description — brauzerdə YALNIZ cari dilin cədvəli (PERFORMANS, 2026-12-20)
//
// Cədvəllər build zamanı src/seo/meta.js-dən qurulur (vite.config.js → "virtual:seo-meta/<dil>",
// chunk "seo-meta-<dil>", ~15 KB gzip); əvvəl hər səhifə bütöv meta.js-i (~82 KB gzip) yükləyirdi.
// Seçicilər src/seo/metaCore.js-dəndir — nəticə meta.js ilə EYNİDİR (tests/unit/meta-store.test.js).
//
//   loadSeoMeta(lang)  → Promise<{ META, pickMeta, titleFor, descFor, shortName }>
//   seoMetaSync(lang)  → hazırdırsa həmin obyekt, yoxsa null
//   useSeoMeta(lang)   → React: hazır olanda obyekt, o vaxta qədər null
// Əlavə dil (/fr/…): ingiliscə cədvəl + həmin dilin öz mətnləri ("intl" — hələlik yalnız Quran siyahısı);
// ingiliscə mətn lüğətlə (uiText) seçim anında tərcümə olunur — meta.js-dəki kimi.
// Node-da (prerender, testlər) meta.js-in özü işlədilir — bu fayl yalnız brauzer üçündür.
// ═══════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { makeMeta, tableFor, FALLBACK } from './metaCore.js'

// Statik sətirlər — Vite hər dil üçün ayrıca chunk yaradır
const LOADERS = {
  az: () => import('virtual:seo-meta/az'),
  en: () => import('virtual:seo-meta/en'),
  ru: () => import('virtual:seo-meta/ru'),
  tr: () => import('virtual:seo-meta/tr'),
  ar: () => import('virtual:seo-meta/ar'),
  intl: () => import('virtual:seo-meta/intl'),
}
const BASE = Object.keys(FALLBACK)

const ready = new Map()   // dil → api
const pending = new Map() // dil → Promise

const mod = (m) => (m && m.default) || m || {}

export function loadSeoMeta(lang) {
  const l = typeof lang === 'string' && lang ? lang : 'az'
  if (ready.has(l)) return Promise.resolve(ready.get(l))
  if (!pending.has(l)) {
    const job = BASE.includes(l)
      ? LOADERS[l]().then((m) => tableFor(l, mod(m)))
      : Promise.all([LOADERS.en(), LOADERS.intl()]).then(([en, intl]) => tableFor(l, null, mod(en), mod(intl)))
    pending.set(l, job
      .then((META) => { const api = makeMeta(META); ready.set(l, api); return api })
      .finally(() => pending.delete(l)))
  }
  return pending.get(l)
}

export const seoMetaSync = (lang) => ready.get(typeof lang === 'string' && lang ? lang : 'az') || null

/** Komponentlər üçün: cədvəl hazır olanda yenidən render (o vaxta qədər null). */
export function useSeoMeta(lang) {
  const [, setTick] = useState(0)
  const api = seoMetaSync(lang)
  useEffect(() => {
    if (seoMetaSync(lang)) return undefined
    let alive = true
    loadSeoMeta(lang).then(() => { if (alive) setTick((n) => n + 1) }).catch(() => {})
    return () => { alive = false }
  }, [lang])
  return api
}
