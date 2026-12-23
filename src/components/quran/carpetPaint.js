// ═══════════════════════════════════════════════════════
// «Oxuduqca toxunan xalça» — kətana çəkmə (components/quran/QuranCarpet.jsx)
//
// paintCarpet(ctx, codes, pal, k, ox, oy) — bütün xalçanı BİR DƏFƏ çəkir (k — ilmənin ölçüsü,
// cihaz pikselində tam ədəd). Animasiya dövrü yoxdur: komponent nəticəni gizli kətanda saxlayır və
// yalnız göstəriciyə görə vurğunu üstünə çəkir. Rənglərə görə qruplaşdırılıb: hər rəng — bir fill().
//   1) çılpaq dəzgah: əriş rəngi + şaquli əriş ipləri; toxunmamış yerlərdə naxışın solğun
//      «kartonu» (toxucunun baxdığı sxem kimi)
//   2) toxunan ilmələr — boya rəngi; ilmənin alt hissəsində kölgə (ilmə cərgələri seçilir)
//   3) «abraş» — təbii boyanın cərgədən cərgəyə yüngül ton fərqi (determinist)
// ═══════════════════════════════════════════════════════
import { W, H, WOVEN, COLOR_KEYS } from '../../utils/quranCarpet'

// Determinist kiçik heş (abraş zolaqları üçün)
const hash = (n) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x ^ (x >>> 13)) >>> 0 }

export function paintCarpet(ctx, codes, pal, k, ox = 0, oy = 0) {
  const n = COLOR_KEYS.length
  const woven = Array.from({ length: n }, () => [])
  const ghost = Array.from({ length: n }, () => [])
  for (let i = 0; i < codes.length; i++) {
    const c = codes[i]
    if (c & WOVEN) woven[c & 7].push(i)
    else if ((c & 7) !== 0) ghost[c & 7].push(i)
  }
  // 1) dəzgah
  ctx.globalAlpha = 1
  ctx.fillStyle = pal.warp
  ctx.fillRect(ox, oy, W * k, H * k)
  ctx.globalAlpha = 0.16
  for (let c = 1; c < n; c++) {
    if (!ghost[c].length) continue
    ctx.fillStyle = pal[COLOR_KEYS[c]]
    ctx.beginPath()
    for (const i of ghost[c]) ctx.rect(ox + (i % W) * k, oy + Math.floor(i / W) * k, k, k)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = pal.thread
  const tw = Math.max(1, Math.round(k * 0.24))
  const off = Math.floor((k - tw) / 2)
  for (let x = 0; x < W; x++) ctx.fillRect(ox + x * k + off, oy, tw, H * k)

  // 2) ilmələr
  for (let c = 0; c < n; c++) {
    if (!woven[c].length) continue
    ctx.fillStyle = pal[COLOR_KEYS[c]]
    ctx.beginPath()
    for (const i of woven[c]) ctx.rect(ox + (i % W) * k, oy + Math.floor(i / W) * k, k, k)
    ctx.fill()
  }
  if (k >= 3) {
    const sh = Math.max(1, Math.round(k * 0.3))
    ctx.fillStyle = 'rgba(0,0,0,0.13)'
    ctx.beginPath()
    for (let c = 0; c < n; c++) for (const i of woven[c]) ctx.rect(ox + (i % W) * k, oy + Math.floor(i / W) * k + k - sh, k, sh)
    ctx.fill()
  }
  // 3) abraş — 3 sıralıq zolaqlar, təxminən hər beşindən biri bir az tünd / açıq
  const dark = [], light = []
  for (let y = 0; y < H; y++) {
    const h = hash(Math.floor(y / 3) + 17) % 10
    if (h === 0) dark.push(y)
    else if (h === 1) light.push(y)
  }
  const band = (rows, fill) => {
    if (!rows.length) return
    const set = new Set(rows)
    ctx.fillStyle = fill
    ctx.beginPath()
    for (let c = 0; c < n; c++) for (const i of woven[c]) { const y = Math.floor(i / W); if (set.has(y)) ctx.rect(ox + (i % W) * k, oy + y * k, k, k) }
    ctx.fill()
  }
  band(dark, 'rgba(0,0,0,0.07)')
  band(light, 'rgba(255,255,255,0.06)')
}

/**
 * Vurğu: surənin sıra parçaları (utils/quranCarpet → surahRuns) — açıq örtük + kontur.
 * runs: [{ y, x0, x1 }] sahə koordinatında; border — haşiyənin eni (ilmə).
 */
export function paintHighlight(ctx, runs, k, border) {
  if (!runs?.length) return
  ctx.fillStyle = 'rgba(255,255,255,0.32)'
  for (const r of runs) ctx.fillRect((r.x0 + border) * k, (r.y + border) * k, (r.x1 - r.x0 + 1) * k, k)
  const lw = Math.max(1, Math.round(k * 0.3))
  ctx.lineWidth = lw
  ctx.strokeStyle = 'rgba(20,14,10,0.9)'
  for (const r of runs) ctx.strokeRect((r.x0 + border) * k - lw / 2, (r.y + border) * k - lw / 2, (r.x1 - r.x0 + 1) * k + lw, k + lw)
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = Math.max(1, Math.round(lw / 2))
  for (const r of runs) ctx.strokeRect((r.x0 + border) * k + 0.5, (r.y + border) * k + 0.5, (r.x1 - r.x0 + 1) * k - 1, k - 1)
}

/** Saçaq (poster üçün): ip cütləri, düyünlü — y0-dan uzunluq len (aşağı +, yuxarı −) */
export function paintFringe(ctx, x0, y0, width, k, len, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1, k * 0.28)
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let x = x0 + k; x < x0 + width - k / 2; x += k * 2) {
    ctx.moveTo(x, y0)
    ctx.lineTo(x + (Math.sign(len) * k) * 0.1, y0 + len)
  }
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  for (let x = x0 + k; x < x0 + width - k / 2; x += k * 2) ctx.rect(x - k * 0.35, y0 + len * 0.22 - k * 0.25, k * 0.7, k * 0.5)
  ctx.fill()
}
