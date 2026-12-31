// ═══════════════════════════════════════════════════════
// Məscid plakatı (/prayer → components/prayer/MosquePoster): şəhərin namaz vaxtlarına aparan QR kod, A4 / A3
//
// • QR ünvanı həmişə canlı saytındır (BRAND.url), test / yerli hostun yox: çap olunan kağız illərlə qalır.
// • Yalnız öz səhifəsi olan şəhərlər (seo/detailSlugs → PRAYER_CITY_SLUGS).
// • Plakatda vaxt YAZILMIR (hər gün dəyişir) və dini mətn yoxdur.
// tests/unit/mosque-poster.test.js: matris müstəqil oxuyucu ilə geri oxunur, kətandakı kvadratlar ölçülür.
// ═══════════════════════════════════════════════════════
import { BRAND } from '../config/brand'
import { pathFor } from '../seo/routes'
import { PRAYER_CITY_SLUGS } from '../seo/detailSlugs'
import { prayerCity, cityName, citySlug, isAzCity } from '../seo/prayerCity'
import { qrMatrix } from './qrCode'

// Piksel ölçüsü: A4 — 300 dpi; A3 — iPhone kətan limitinə (16,7 M piksel) sığan ən böyük (~290 dpi)
export const SHEETS = { a4: [2480, 3508], a3: [3400, 4810] }
export const NAME_MAX = 60
export const QUIET = 4       // ISO/IEC 18004: ən azı 4 modul boş kənar

export const posterUrl = (lang, slug) => BRAND.url + pathFor('prayer', lang, slug)

/** Seçilmiş yerin (utils/prayerLocation) öz səhifəsi varsa slug-u, yoxdursa '' */
export function slugOfLocation(loc) {
  const slug = loc?.id && !loc.isCustom ? citySlug({ id: String(loc.id) }) : ''
  return PRAYER_CITY_SLUGS.includes(slug) ? slug : ''
}

/** Seçim siyahısı → { az: [{ slug, name }], world: [...] } (dilin əlifba sırası ilə) */
export function posterCities(lang) {
  const out = { az: [], world: [] }
  for (const slug of PRAYER_CITY_SLUGS) {
    const c = prayerCity(slug)
    if (c) out[isAzCity(c) ? 'az' : 'world'].push({ slug, name: cityName(c, lang) })
  }
  const col = new Intl.Collator(lang)
  for (const k of ['az', 'world']) out[k].sort((a, b) => col.compare(a.name, b.name))
  return out
}

/** Mətni verilən enə sığdır: ölçünü kiçilt, sığmırsa iki sətrə böl → { size, lines } */
function fit(ctx, text, max, size, min, weight, family) {
  const w = (s, px) => { ctx.font = `${weight} ${px}px ${family}`; return ctx.measureText(s).width }
  for (let px = size; px >= min; px -= Math.max(1, Math.round(size / 24))) if (w(text, px) <= max) return { size: px, lines: [text] }
  const words = text.split(' ')
  for (let px = size; ; px -= Math.max(1, Math.round(size / 24))) {
    for (let i = words.length - 1; i > 0; i--) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ')
      if (w(a, px) <= max && w(b, px) <= max) return { size: px, lines: [a, b] }
    }
    if (px <= min / 2) return { size: px, lines: [text] }
  }
}

const GREEN = '#0b4a37'
const INK = '#16211c'

/**
 * Plakatı kətana çəkir. o = { url, title, scan, name?, rtl, family } → { qr: { x, y, cell, n } } (test üçün)
 */
export function drawPoster(ctx, W, H, o) {
  const f = o.family || 'system-ui, sans-serif'
  const cx = W / 2, max = W * 0.8
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, W, H)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.direction = o.rtl ? 'rtl' : 'ltr'

  // Bir sakit ornament: səkkizguşəli ulduzun konturu
  const r = W * 0.045, oy = H * 0.085
  ctx.strokeStyle = GREEN
  ctx.lineWidth = Math.max(1, W * 0.0022)
  for (const a0 of [0, Math.PI / 4]) {
    ctx.beginPath()
    for (let i = 0; i < 4; i++) ctx[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a0 + (i * Math.PI) / 2), oy + r * Math.sin(a0 + (i * Math.PI) / 2))
    ctx.closePath()
    ctx.stroke()
  }

  let y = H * 0.185
  if (o.name) {
    const n = fit(ctx, o.name, max, W * 0.042, W * 0.028, 600, f)
    ctx.fillStyle = INK
    for (const l of n.lines) { ctx.font = `600 ${n.size}px ${f}`; ctx.fillText(l, cx, y); y += n.size * 1.3 }
    y += W * 0.025
  } else y += W * 0.02
  const t = fit(ctx, o.title, max, W * 0.092, W * 0.06, 800, f)
  ctx.fillStyle = GREEN
  y += t.size * 0.75
  for (const l of t.lines) { ctx.font = `800 ${t.size}px ${f}`; ctx.fillText(l, cx, y); y += t.size * 1.15 }

  // QR: tam piksel modul — kənarlar bulanıq olmasın
  const m = qrMatrix(o.url, { ecl: 'M' })
  const bottom = H * 0.81
  const side = Math.min(W * 0.64, bottom - y)
  const cell = Math.max(1, Math.floor(side / (m.size + QUIET * 2)))
  const box = cell * (m.size + QUIET * 2)
  const x0 = Math.round(cx - box / 2) + cell * QUIET
  const y0 = Math.round(y + (bottom - y - box) / 2) + cell * QUIET
  ctx.fillStyle = '#000'
  for (let j = 0; j < m.size; j++) {
    for (let i = 0; i < m.size; i++) if (m.modules[j][i]) ctx.fillRect(x0 + i * cell, y0 + j * cell, cell, cell)
  }

  const s = fit(ctx, o.scan, max, W * 0.04, W * 0.028, 600, f)
  ctx.fillStyle = INK
  let sy = H * 0.865
  for (const l of s.lines) { ctx.font = `600 ${s.size}px ${f}`; ctx.fillText(l, cx, sy); sy += s.size * 1.3 }
  // Ünvan mətnlə də yazılır: kamera olmayanda əl ilə yığmaq olsun
  ctx.direction = 'ltr'
  const u = fit(ctx, o.url.replace(/^https:\/\//, ''), max, W * 0.034, W * 0.02, 700, f)
  ctx.fillStyle = GREEN
  ctx.font = `700 ${u.size}px ${f}`
  ctx.fillText(u.lines.join(' '), cx, H * 0.945)
  return { qr: { x: x0, y: y0, cell, n: m.size } }
}
