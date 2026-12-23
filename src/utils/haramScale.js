// ═══════════════════════════════════════════════════════
// /haram-scale — miqyas riyaziyyatı (saf funksiyalar, Node-da da işləyir)
//
// Xəritə: Web Mercator (EPSG:3857), OSM kafelləri 256 piksel.
// Kontur: istinad nöqtəsindən [şərq, şimal] metrlə (src/data/haramOutline.json).
// Ekranda doğru miqyas: Mercator-da yerli miqyas enlikdən asılıdır —
// bir piksel = 156543.03392·cos(φ)/2^z metr (ekvatorda z=0 üçün).
// Kontur ~500 m-dir: bu ölçüdə Mercator təhrifi (φ-nin dəyişməsi) 0,01%-dən azdır.
// ═══════════════════════════════════════════════════════

export const TILE = 256
// WGS84 ekvator radiusu ilə Mercator: 2π·6378137 / 256
const M_PER_PX_Z0 = 156543.03392804097
const RAD = Math.PI / 180
export const MAX_LAT = 85.05112878

const clampLat = (lat) => Math.max(-MAX_LAT, Math.min(MAX_LAT, lat))

// Bir ekran pikselində neçə metr (enlik φ, zum z)
export function metresPerPixel(lat, z) {
  return (M_PER_PX_Z0 * Math.cos(clampLat(lat) * RAD)) / 2 ** z
}
export const metresToPixels = (m, lat, z) => m / metresPerPixel(lat, z)
export const pixelsToMetres = (px, lat, z) => px * metresPerPixel(lat, z)

// Coğrafi koordinat → "dünya pikseli" (zum z-də bütün dünya 256·2^z)
export function lonLatToWorld(lon, lat, z) {
  const s = TILE * 2 ** z
  const φ = clampLat(lat) * RAD
  return {
    x: ((lon + 180) / 360) * s,
    y: ((1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2) * s,
  }
}
export function worldToLonLat(x, y, z) {
  const s = TILE * 2 ** z
  const lon = (x / s) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / s
  return { lon: ((((lon + 180) % 360) + 360) % 360) - 180, lat: Math.atan(Math.sinh(n)) / RAD }
}

// Bir dərəcə enlik/uzunluq neçə metrdir (WGS84 ellipsoidi, sıra açılışı; ±1 sm dəqiqlik)
export function metresPerDegree(lat) {
  const φ = lat * RAD
  return {
    lat: 111132.92 - 559.82 * Math.cos(2 * φ) + 1.175 * Math.cos(4 * φ) - 0.0023 * Math.cos(6 * φ),
    lon: 111412.84 * Math.cos(φ) - 93.5 * Math.cos(3 * φ) + 0.118 * Math.cos(5 * φ),
  }
}

// [[lon, lat], ...] → [[şərq, şimal], ...] metrlə, ref = { lon, lat } ətrafında (yerli müstəvi)
export function toLocalMetres(ring, ref) {
  const k = metresPerDegree(ref.lat)
  return ring.map(([lon, lat]) => [(lon - ref.lon) * k.lon, (lat - ref.lat) * k.lat])
}
// Metr sürüşməsi → koordinat (yerli müstəvi; kiçik məsafələr üçün)
export function offsetLonLat(ref, east, north) {
  const k = metresPerDegree(ref.lat)
  return { lon: ref.lon + east / k.lon, lat: ref.lat + north / k.lat }
}

// Çoxbucaqlının işarəli sahəsi (m²; saat əqrəbinin əksinə müsbət) — Qauss (shoelace)
export function ringAreaM2(ring) {
  let a = 0
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % n]
    a += x1 * y2 - x2 * y1
  }
  return a / 2
}
export function ringPerimeter(ring) {
  let p = 0
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % n]
    p += Math.hypot(x2 - x1, y2 - y1)
  }
  return p
}
// Ən uzun ölçü — iki təpə arasındakı ən böyük məsafə (m)
export function ringMaxSpan(ring) {
  let best = 0
  for (let i = 0; i < ring.length; i++) {
    for (let j = i + 1; j < ring.length; j++) {
      const d = Math.hypot(ring[j][0] - ring[i][0], ring[j][1] - ring[i][1])
      if (d > best) best = d
    }
  }
  return best
}

// Douglas–Peucker (açıq xətt); halqa üçün simplifyRing
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}
export function simplifyLine(pts, tol) {
  if (pts.length < 3) return pts.slice()
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [s, e] = stack.pop()
    let max = 0, idx = -1
    for (let i = s + 1; i < e; i++) {
      const d = segDist(pts[i], pts[s], pts[e])
      if (d > max) { max = d; idx = i }
    }
    if (idx > 0 && max > tol) { keep[idx] = 1; stack.push([s, idx], [idx, e]) }
  }
  return pts.filter((_, i) => keep[i])
}
// Qapalı halqa (son nöqtə = ilk nöqtə): ilk nöqtədən ən uzaq təpədə iki yerə bölüb sadələşdir
export function simplifyRing(ring, tol) {
  const open = ring.slice(0, -1)
  if (open.length < 4) return ring.slice()
  let far = 0, fd = -1
  for (let i = 1; i < open.length; i++) {
    const d = Math.hypot(open[i][0] - open[0][0], open[i][1] - open[0][1])
    if (d > fd) { fd = d; far = i }
  }
  const a = simplifyLine(ring.slice(0, far + 1), tol)
  const b = simplifyLine(ring.slice(far), tol)
  return a.concat(b.slice(1))
}

// Nöqtəni bucaq qədər fırlat (dərəcə, saat əqrəbi istiqamətində — xəritədə şimaldan şərqə)
export function rotateMetres([x, y], deg) {
  const a = -deg * RAD
  const c = Math.cos(a), s = Math.sin(a)
  return [x * c - y * s, x * s + y * c]
}

// Kontur → SVG yolu: mərkəz (cx, cy) ekran pikseli, mpp = metr/piksel, rot = dərəcə
export function ringToPath(ring, cx, cy, mpp, rot = 0) {
  let d = ''
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = rot ? rotateMetres(ring[i], rot) : ring[i]
    d += (i ? 'L' : 'M') + (cx + x / mpp).toFixed(1) + ' ' + (cy - y / mpp).toFixed(1)
  }
  return d + 'Z'
}

// Görünən kafellər: mərkəz (lon, lat), zum z, ekran ölçüsü w×h → [{ x, y, z, left, top }]
// x dünya ətrafında sarınır, y kənardan çıxanlar atılır.
export function visibleTiles(lon, lat, z, w, h) {
  const c = lonLatToWorld(lon, lat, z)
  const x0 = c.x - w / 2, y0 = c.y - h / 2
  const n = 2 ** z
  const out = []
  for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y0 + h) / TILE); ty++) {
    if (ty < 0 || ty >= n) continue
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x0 + w) / TILE); tx++) {
      out.push({ x: ((tx % n) + n) % n, y: ty, z, left: Math.round(tx * TILE - x0), top: Math.round(ty * TILE - y0) })
    }
  }
  return out
}

// Müqayisə: futbol meydanı — FIFA «Laws of the Game», beynəlxalq oyunlar üçün tövsiyə: 105 × 68 m
export const PITCH = { length: 105, width: 68 }
export const PITCH_AREA = PITCH.length * PITCH.width
export const pitchesFor = (areaM2) => areaM2 / PITCH_AREA

// Fırladılmış halqaların sərhəd qutusu (metr): { minX, maxX, minY, maxY, cx, cy, w, h }
export function ringsBBox(rings, rot = 0) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const r of rings) {
    for (const p of r) {
      const [x, y] = rot ? rotateMetres(p, rot) : p
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  return { minX, maxX, minY, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY }
}

// Konturu w×h ekrana sığdıran görünüş: { center: { lon, lat }, z } (tam zum, zMin…zMax)
export function fitView(rings, anchor, rot, w, h, { pad = 0.84, zMin = 12, zMax = 19 } = {}) {
  const b = ringsBBox(rings, rot)
  const need = Math.max(b.w / Math.max(1, w * pad), b.h / Math.max(1, h * pad))
  const z0 = Math.floor(Math.log2((M_PER_PX_Z0 * Math.cos(clampLat(anchor.lat) * RAD)) / need))
  const z = Math.max(zMin, Math.min(zMax, z0))
  return { center: offsetLonLat(anchor, b.cx, b.cy), z }
}

// Miqyas xətti üçün «yuvarlaq» uzunluq: maxPx-dən uzun olmayan ən böyük 1·2·5 dəyəri (m)
export function niceScale(mpp, maxPx = 120) {
  const max = mpp * maxPx
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
  let best = steps[0]
  for (const s of steps) if (s <= max) best = s
  return { m: best, px: best / mpp }
}

// Bütün halqaların nöqtələri üzrə: ən uzun ölçü və istinad nöqtəsindən (Kəbədən) ən uzaq məsafə (m)
export function outlineStats(rings) {
  const pts = rings.flat()
  let far = 0
  for (const [x, y] of pts) far = Math.max(far, Math.hypot(x, y))
  return { span: ringMaxSpan(pts), far }
}
