// /silk-road — sxematik xəritənin proyeksiyası (saf; skript və brauzer üçün ortaq).
// Bərabər məsafəli, standart paralel 36°: 1° uzunluq = cos 36° · 1° en.
export const MAP = { lon0: 29, lon1: 121, lat0: 21, lat1: 48, ky: 10 }
MAP.kx = +(MAP.ky * Math.cos(36 * Math.PI / 180)).toFixed(4)
MAP.w = Math.round((MAP.lon1 - MAP.lon0) * MAP.kx)
MAP.h = Math.round((MAP.lat1 - MAP.lat0) * MAP.ky)
/** [uzunluq, en] → [x, y] */
export const proj = ([lon, lat]) => [+((lon - MAP.lon0) * MAP.kx).toFixed(1), +((MAP.lat1 - lat) * MAP.ky).toFixed(1)]
/** Nöqtələrdən yumşaq yol (Catmull-Rom → Bezier; SiraMaps-dakı üsul) */
export function smoothPath(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2
    const c = (a, b, q, s) => [(a[0] + s * (b[0] - q[0]) / 6).toFixed(1), (a[1] + s * (b[1] - q[1]) / 6).toFixed(1)]
    d += ` C${c(p1, p2, p0, 1).join(' ')} ${c(p2, p3, p1, -1).join(' ')} ${p2[0]} ${p2[1]}`
  }
  return d
}
