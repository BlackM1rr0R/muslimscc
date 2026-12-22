// /architecture — xəritənin proyeksiyası (saf; səhifə, testlər). Equal Earth, Atlantikdən Hindistana qədər.
import { geoEqualEarth } from 'd3-geo'

export const MAP_W = 1000
export const MAP_H = 560
// Görünən sahə: Kordova/Cenne (qərb) — Aqra (şərq), Cenne (cənub) — Mostar (şimal), kənarlarda ehtiyat
const BOX = { type: 'MultiPoint', coordinates: [[-20, 6], [86, 6], [-20, 49], [86, 49]] }

let cached = null
export function archProjection() {
  return (cached ||= geoEqualEarth().rotate([-33, 0]).fitExtent([[18, 18], [MAP_W - 18, MAP_H - 18]], BOX))
}

/** [lng, lat] → { x, y } faizlə (HTML düymələri SVG-nin üstündə mütləq mövqedədir) */
export function pinPos(lng, lat) {
  const [x, y] = archProjection()([lng, lat])
  return { x: +((x / MAP_W) * 100).toFixed(2), y: +((y / MAP_H) * 100).toFixed(2) }
}
