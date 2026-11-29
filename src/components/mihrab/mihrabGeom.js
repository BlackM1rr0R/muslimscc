// ═══════════════════════════════════════════════════════
// /mihrab — saf həndəsə (DOM yoxdur, tests/unit/mihrab.test.js):
// • Mehrabın önündən görünüşü (viewBox 0 0 320 400): niş, tağ, kavsara (yivli / ablaq / müqərnəs / kaşı),
//   sütunçələr, çərçivə, tepelik; yuxarıdan plan (yarımdairə / beş üzlü / düzbucaqlı).
// • Kompas: azimut (şimaldan saat əqrəbi ilə) → SVG nöqtəsi, şüa, sektor.
// • Ənənəvi istiqamətlər: üfüqdə doğma/batma azimutu cos A = sin δ / cos φ (həndəsi üfüq, refraksiyasız).
//   Süheyl (Canopus) — saytın ulduz kataloqu (data/brightStars.js, J2000), Günəşin dönüm meyli — ±ε.
// • Bugünkü qiblə — saytın ortaq böyük dairə hesabı (utils/rasdQibla.js → bearing, KAABA; /qibla ilə eyni).
// ═══════════════════════════════════════════════════════
import { bearing, KAABA } from '../../utils/rasdQibla'
import { BRIGHT_STARS } from '../../data/brightStars'

const RAD = Math.PI / 180
export const OBLIQUITY = 23.44
export const CANOPUS_DEC = BRIGHT_STARS.find(s => s.id === 'canopus').dec
const r1 = (x) => Math.round(x * 10) / 10
const norm = (d) => ((d % 360) + 360) % 360

/** Üfüqdə doğma azimutu (°, şimaldan şərqə); ulduz o enlikdə doğmursa (və ya batmırsa) — null */
export function riseAzimuth(dec, lat) {
  const c = Math.sin(dec * RAD) / Math.cos(lat * RAD)
  if (!Number.isFinite(c) || Math.abs(c) > 1) return null
  return Math.acos(c) / RAD
}

/** Ənənəvi qiblə istiqaməti (°) — mənbədəki təsvir əsasında astronomik hesab */
export function folkBearing(kind, lat) {
  switch (kind) {
    case 'equinoxSunrise': return 90
    case 'equinoxSunset': return 270
    case 'poleStar': return 0
    case 'canopusRise': return riseAzimuth(CANOPUS_DEC, lat)
    case 'canopusSet': { const a = riseAzimuth(CANOPUS_DEC, lat); return a == null ? null : 360 - a }
    case 'winterSunrise': return riseAzimuth(-OBLIQUITY, lat)
    case 'winterSunset': { const a = riseAzimuth(-OBLIQUITY, lat); return a == null ? null : 360 - a }
    case 'summerSunrise': return riseAzimuth(OBLIQUITY, lat)
    default: return null
  }
}

/** Bugünkü qiblə — böyük dairə istiqaməti Kəbəyə (saytın ortaq hesabı) */
export const modernQibla = (lat, lng) => bearing({ lat, lng }, KAABA)

/** İki istiqamət arasındakı ən kiçik fərq (0…180°) */
export const angleGap = (a, b) => { const d = Math.abs(norm(a) - norm(b)); return d > 180 ? 360 - d : d }

/** Tam dərəcə (360 → 0) */
export const roundDeg = (d) => Math.round(norm(d)) % 360

// ── Kompas ──
/** Azimut → SVG nöqtəsi (yuxarı — şimal) */
export function polar(cx, cy, r, deg) {
  const a = deg * RAD
  return [r1(cx + r * Math.sin(a)), r1(cy - r * Math.cos(a))]
}
/** Mərkəzdən şüa */
export function rayPath(cx, cy, r, deg) {
  const [x, y] = polar(cx, cy, r, deg)
  return `M${cx} ${cy} L${x} ${y}`
}
/** Sektor (a0 → a1, saat əqrəbi ilə) */
export function sectorPath(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0)
  const [x1, y1] = polar(cx, cy, r, a1)
  const large = norm(a1 - a0) > 180 ? 1 : 0
  return `M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`
}
/** Ox ucu (üçbucaq) şüanın sonunda */
export function arrowHead(cx, cy, r, deg, size = 8) {
  const tip = polar(cx, cy, r, deg)
  const l = polar(cx, cy, r - size, deg - (size * 0.9) / (r * RAD))
  const rr = polar(cx, cy, r - size, deg + (size * 0.9) / (r * RAD))
  return `M${tip[0]} ${tip[1]} L${l[0]} ${l[1]} L${rr[0]} ${rr[1]} Z`
}

// ── Mehrabın önündən görünüşü ──
export const ELEV = { w: 320, h: 400, floor: 380, x0: 104, x1: 216, spring: 176, frameX0: 54, frameX1: 266, frameY: 44 }

/** Tağın xətti (aşağıdan açıq): sol dayaqdan sağ dayağa; round — yarımdairə, pointed — iki mərkəzli */
export function archPath(kind, x0, x1, y) {
  const w = x1 - x0
  if (kind === 'round') {
    const r = w / 2
    return `M${x0} ${y} A${r} ${r} 0 0 1 ${x1} ${y}`
  }
  // iki mərkəzli sivri tağ: mərkəzlər açılışın 1/5 və 4/5 nöqtəsində, radius 4w/5
  const r = r1(w * 0.8)
  return `M${x0} ${y} A${r} ${r} 0 0 1 ${r1(x0 + w / 2)} ${r1(archApex(kind, x0, x1, y))} A${r} ${r} 0 0 1 ${x1} ${y}`
}
/** Tağın təpəsinin y-i */
export function archApex(kind, x0, x1, y) {
  const w = x1 - x0
  if (kind === 'round') return y - w / 2
  const r = w * 0.8
  const dx = w / 2 - w * 0.2 // təpənin mərkəzdən üfüqi məsafəsi
  return y - Math.sqrt(r * r - dx * dx)
}

/** Kavsaranın yivləri: tağın içində mərkəzdən şüalar (yivli/«balıqqulağı» kavsara) */
export function flutePaths(kind, x0, x1, y, n = 9) {
  const cx = (x0 + x1) / 2
  const apex = archApex(kind, x0, x1, y)
  const out = []
  for (let i = 1; i < n; i++) {
    const a = Math.PI - (i * Math.PI) / n // soldan sağa
    const rx = (x1 - x0) / 2, ry = y - apex
    out.push(`M${r1(cx)} ${y} L${r1(cx + rx * Math.cos(a) * 0.96)} ${r1(y - ry * Math.sin(a) * 0.96)}`)
  }
  return out
}

/** Ablaq tağ daşları: tağ zolağını n hissəyə bölür (növbə ilə iki rəng) */
export function voussoirs(kind, x0, x1, y, band = 12, n = 11) {
  const cx = (x0 + x1) / 2
  const apex = archApex(kind, x0, x1, y)
  const rx = (x1 - x0) / 2, ry = y - apex
  const pt = (t, k) => { const a = Math.PI - t * Math.PI; return [r1(cx + (rx + k) * Math.cos(a)), r1(y - (ry + k) * Math.sin(a))] }
  const out = []
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n
    const [a, b] = [pt(t0, 0), pt(t1, 0)]
    const [c, d] = [pt(t1, band), pt(t0, band)]
    out.push({ d: `M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]} L${d[0]} ${d[1]} Z`, alt: i % 2 === 1 })
  }
  return out
}

/** Müqərnəs kavsara: tağın içində pillə-pillə kiçik tağçalar (aşağıdan yuxarı — azalan sayda) */
export function muqarnasCells(x0, x1, y, apex, tiers = 4) {
  const cells = []
  const H = y - apex
  for (let k = 0; k < tiers; k++) {
    const n = tiers * 2 - 1 - k * 2 // 7, 5, 3, 1
    const yb = r1(y - (k * H) / tiers)
    const yt = r1(y - ((k + 1) * H) / tiers)
    // bu səviyyədə tağın eni (elipsə yaxın)
    const frac = Math.sqrt(Math.max(0, 1 - ((k + 0.5) / tiers) ** 2))
    const half = ((x1 - x0) / 2) * frac
    const cx = (x0 + x1) / 2
    const cw = (2 * half) / n
    for (let i = 0; i < n; i++) {
      const xa = r1(cx - half + i * cw), xb = r1(xa + cw)
      const xm = r1((xa + xb) / 2)
      cells.push({ tier: k, d: `M${xa} ${yb} L${xa} ${r1(yt + (yb - yt) * 0.45)} Q${xm} ${yt} ${xb} ${r1(yt + (yb - yt) * 0.45)} L${xb} ${yb} Z` })
    }
  }
  return cells
}

/** Burma sütunçə: maili zolaqlar */
export function twistLines(x, y0, y1, w, step = 10) {
  const out = []
  for (let y = y0; y + step <= y1; y += step) out.push(`M${x} ${y + step} L${x + w} ${y}`)
  return out
}

/** Tepelik: çərçivənin üstündə ucları sivri yarpaq sırası (n ədəd) */
export function crestPath(x0, x1, y, h = 22, n = 9) {
  const w = (x1 - x0) / n
  let d = `M${x0} ${y}`
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * w, xm = xa + w / 2, xb = xa + w
    const hh = i === (n - 1) / 2 ? h * 1.35 : h
    d += ` Q${r1(xa)} ${r1(y - hh * 0.55)} ${r1(xm)} ${r1(y - hh)} Q${r1(xb)} ${r1(y - hh * 0.55)} ${r1(xb)} ${y}`
  }
  return d
}

// ── Yuxarıdan plan (viewBox 0 0 200 90): divar zolağı + nişin forması; qiblə yuxarıdır (divarın içinə) ──
export const PLAN = { w: 200, h: 90, wallY: 30, wallH: 34, x0: 64, x1: 136 }
/** Nişin plan konturu: divarın iç üzündən (y = wallY + wallH) yuxarı, divarın qalınlığına doğru */
export function planPath(shape) {
  const { x0, x1, wallY, wallH } = PLAN
  const yb = wallY + wallH
  const w = x1 - x0
  if (shape === 'semi') return `M${x0} ${yb} A${w / 2} ${w / 2 * 0.72} 0 0 1 ${x1} ${yb} Z`
  if (shape === 'penta') {
    // yarım səkkizbucaqlı (beş üz: iki yan, iki maili, arxa)
    const d = wallH * 0.86, c = w * 0.22
    return `M${x0} ${yb} L${x0} ${r1(yb - d * 0.45)} L${r1(x0 + c)} ${r1(yb - d)} L${r1(x1 - c)} ${r1(yb - d)} L${x1} ${r1(yb - d * 0.45)} L${x1} ${yb} Z`
  }
  // düzbucaqlı, dayaz
  return `M${x0} ${yb} L${x0} ${r1(yb - wallH * 0.42)} L${x1} ${r1(yb - wallH * 0.42)} L${x1} ${yb} Z`
}
