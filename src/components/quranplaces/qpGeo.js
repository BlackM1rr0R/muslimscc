// /quran-places — saf köməkçilər (səhifə, statik blok, testlər): xəritənin proyeksiyası və ayədə adın yeri.
import { geoMercator } from 'd3-geo'
import { normalizeArabic } from '../../utils/hifzSrs.js'

export const QPM_W = 800
export const QPM_H = 820
// Görünən sahə: Nil deltası (qərb) — Oman (şərq), Yəmən (cənub) — Cudi dağı (şimal), kənarlarda ehtiyat
const BOX = { type: 'MultiPoint', coordinates: [[27.5, 12.5], [53, 12.5], [27.5, 39], [53, 39]] }

let cached = null
export function qpProjection() {
  return (cached ||= geoMercator().fitExtent([[16, 16], [QPM_W - 16, QPM_H - 16]], BOX))
}

/** [enlik, uzunluq] → { x, y } faizlə (HTML düymələri SVG-nin üstündə mütləq mövqedədir) */
export function qpPos(at) {
  const [x, y] = qpProjection()([at[1], at[0]])
  return { x: +((x / QPM_W) * 100).toFixed(2), y: +((y / QPM_H) * 100).toFixed(2) }
}

// Sözün önündəki bitişik hərflər: و ف ب ل (məs. «بِمِصْرَ», «لِسَبَإٍ», «وَٱلطُّورِ», «بِبَكَّةَ») — 0, 1 və ya 2 hərf
const PRE = 'وفبل'
export function wordIs(w, f) {
  if (w === f) return true
  if (PRE.includes(w[0]) && w.slice(1) === f) return true
  return PRE.includes(w[0]) && PRE.includes(w[1]) && w.slice(2) === f
}

/**
 * Ayənin mətnini hissələrə böl: adın keçdiyi söz(lər) { mark: true }.
 * forms — normallaşdırılmamış və ya normallaşdırılmış ad formaları (çoxsözlü ola bilər: «المسجد الحرام»).
 * Yalnız göstəriş üçündür: mətn dəyişmir, hissələr birləşəndə ilkin mətni verir.
 */
export function markForms(text, forms) {
  const parts = String(text).split(/(\s+)/)                      // sözlər və boşluqlar növbə ilə
  const words = parts.map((p, i) => (i % 2 === 0 ? normalizeArabic(p) : null))
  const fs = forms.map(f => normalizeArabic(f).split(' '))
  const hit = new Set()
  for (let i = 0; i < parts.length; i += 2) {
    for (const f of fs) {
      let ok = true
      for (let k = 0; k < f.length; k++) {
        const w = words[i + 2 * k]
        if (w == null) { ok = false; break }
        if (k === 0 ? !wordIs(w, f[k]) : w !== f[k]) { ok = false; break }
      }
      if (ok) for (let k = 0; k < f.length; k++) hit.add(i + 2 * k)
    }
  }
  const out = []
  parts.forEach((p, i) => {
    const mark = hit.has(i) || (i % 2 === 1 && hit.has(i - 1) && hit.has(i + 1))
    const last = out[out.length - 1]
    if (last && last.mark === mark) last.text += p
    else out.push({ text: p, mark })
  })
  return out
}
