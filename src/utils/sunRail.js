// B «Günəş yolu relsi» (components/home/HomeSunRail.jsx) — saf riyaziyyat; tests/unit/sun-rail.test.js

/**
 * Saf funksiya (test olunur): dayanacaqların ekrandakı yuxarı kənarları + aktiv xətt →
 * { idx, p } — idx aktiv dayanacaq, p 0..1 (günəş k-cı nöqtəni düz həmin bölmə xətti keçəndə keçir)
 */
export function sunProgress(tops, line) {
  const n = tops.length
  let idx = 0
  for (let k = 0; k < n; k++) if (tops[k] <= line) idx = k
  if (n < 2) return { idx, p: 0 }
  if (tops[0] > line) return { idx: 0, p: 0 }
  if (idx >= n - 1) return { idx: n - 1, p: 1 }
  const a = tops[idx], b = tops[idx + 1]
  const frac = b > a ? Math.min(1, Math.max(0, (line - a) / (b - a))) : 1
  return { idx, p: (idx + frac) / (n - 1) }
}

/** Elementi olmayan (gizlədilmiş) dayanacaq növbətinin yerini götürür; sonuncular — əvvəlkinin */
export function fillStops(raw) {
  const tops = raw.slice()
  for (let k = tops.length - 2; k >= 0; k--) if (Number.isNaN(tops[k])) tops[k] = tops[k + 1]
  for (let k = 1; k < tops.length; k++) if (Number.isNaN(tops[k])) tops[k] = tops[k - 1]
  return tops
}

/** Görünən slotların sırası → [{ id, anchor }]: n-ci slot fazası 1 + ⌊n·5/N⌋, hər fazanın ilk slotu id alır */
export function slotAnchors(ids, stops) {
  const seen = new Set()
  const last = stops.length - 1
  return ids.map((id, n) => {
    const k = stops[1 + Math.floor((n * last) / ids.length)]
    const anchor = seen.has(k) ? undefined : `hs-${k}`
    seen.add(k)
    return { id, anchor }
  })
}
