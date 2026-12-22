// ═══════════════════════════════════════════════════════
// Mehrab tağı formaları — kartın tağlı başı (.ui-arch maskası) və bölmə ayırıcısı
// (components/ornament/ArchDivider.jsx). Həndəsə utils/arches.js-dəndir: Osmanlı
// «pencî» kemeri (aşırım 5 hissəyə bölünür, mərkəzlər oxdan aşırım/10, r = 0,6·aşırım).
//
// Qövs ox boyunca qeyri-bərabər miqyaslananda ellips qövsü olur (dəqiq, nöqtələrə
// bölünmür). Kartın maskası ui.css-də hazır data-URI-dir — tests/unit/arch-shape.test.js
// onun bu funksiyanın nəticəsi ilə eyni olduğunu yoxlayır.
// ═══════════════════════════════════════════════════════
import { arcEnd, arcStart, buildArch } from './arches'

const n = (v) => +v.toFixed(2)

/**
 * Tağın daxili əyrisi w × h qutusuna sığdırılmış: dabanlar (0, h) və (w, h), təpə (w/2, 0).
 * closed — alt kənarla bağlanmış dolu forma (maska üçün), yoxsa yalnız xətt.
 */
export function archCurvePath(w = 100, h = 12, { closed = true, type = 'ottoman' } = {}) {
  const g = buildArch(type, 2)
  const apex = Math.max(...g.arcs.map((a) => Math.max(arcStart(a)[1], arcEnd(a)[1])))
  const sx = w / 2, sy = h / apex
  const X = (x) => n((x + 1) * sx), Y = (y) => n(h - y * sy)
  let d = ''
  g.arcs.forEach((arc, i) => {
    const p0 = arcStart(arc), p1 = arcEnd(arc)
    if (i === 0) d += `M${X(p0[0])} ${Y(p0[1])}`
    const large = arc.a1 - arc.a0 > Math.PI ? 1 : 0
    d += `A${n(arc.r * sx)} ${n(arc.r * sy)} 0 ${large} 0 ${X(p1[0])} ${Y(p1[1])}`
  })
  return closed ? `${d}Z` : d
}

/**
 * Kiçik mehrab (ayırıcının ortasındakı nişan): tağ + iki dik çiyin, w × h qutusunda,
 * tağın hündürlüyü eni ilə mütənasibdir (miqyas bərabərdir — forma təhrif olunmur).
 */
export function mihrabPath(w = 16, h = 20) {
  const g = buildArch('ottoman', 2)
  const apex = Math.max(...g.arcs.map((a) => Math.max(arcStart(a)[1], arcEnd(a)[1])))
  const archH = n(apex * (w / 2))
  // Əyri sağ dabandan (w, archH) sola gedir — əvvəlinə sağ çiyin, sonuna sol çiyin
  const curve = archCurvePath(w, archH, { closed: false }).replace(/^M[^A]+/, '')
  return `M${n(w)} ${n(h)}L${n(w)} ${archH}${curve}L0 ${n(h)}`
}

/** Mask üçün SVG data-URI (CSS-də url("…")) */
export function archMaskUri(w = 100, h = 12) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><path d='${archCurvePath(w, h)}'/></svg>`
  return `data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E')}`
}
