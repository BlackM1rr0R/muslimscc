// ═══════════════════════════════════════════════════════
// Möhürün PNG şəkli (/seal) — yalnız brauzerdə, düyməyə basanda
//
//   renderSealPng(params, { format: 'square' | 'wall', name, arabic }) → Promise<Blob>
//
// • Möhür — utils/seal.sealSvg sətri → data: URL → <img> → canvas (vektordan, istənilən ölçüdə kəskin).
// • Ad canvas mətni kimi yazılır (SVG-<img> daxilində veb şriftlər işləmir): əvvəl document.fonts.load,
//   ərəb hərfi varsa direction = 'rtl' — brauzer hərfləri düzgün birləşdirir.
// • Heç nə göndərilmir: şəkil cihazda yaranır.
// ═══════════════════════════════════════════════════════
import { sealSvg, SEAL_PALETTES } from './seal.js'

export const SEAL_FORMATS = { square: [1080, 1080], wall: [1080, 1920] }
export const NAME_FONT = "'Amiri', 'Noto Serif', Georgia, 'Times New Roman', serif"
export const hasArabic = (s) => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(String(s || ''))

function loadImage(url) {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = () => rej(new Error('img'))
    img.src = url
  })
}

/** Mətni enə sığdır (ölçünü kiçildərək) */
function fitText(ctx, text, maxW, size, weight = 400) {
  let s = size
  for (; s > 18; s -= 4) {
    ctx.font = `${weight} ${s}px ${NAME_FONT}`
    if (ctx.measureText(text).width <= maxW) break
  }
  return s
}

export async function renderSealPng(params, { format = 'square', name = '', arabic = '' } = {}) {
  const [W, H] = SEAL_FORMATS[format] || SEAL_FORMATS.square
  const pal = SEAL_PALETTES[params.pal] || SEAL_PALETTES[0]
  const sealSize = format === 'wall' ? 900 : 680
  const svg = sealSvg(params, sealSize, { square: false })
  // data: URL — Safari-də blob: SVG kətanı "çirkləndirə" bilirdi
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  const label = String(name || '').trim()
  if (document.fonts?.load) {
    await Promise.all([
      label && document.fonts.load(`700 80px 'Amiri'`, label).catch(() => {}),
      arabic && document.fonts.load(`400 80px 'Amiri'`, arabic).catch(() => {}),
    ])
  }
  const img = await loadImage(url)
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  // Fon: palitranın fonu + mərkəzdə yumşaq vurğu işığı
  ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H)
  const cy = format === 'wall' ? H * 0.42 : 420
  const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, Math.max(W, H) * 0.7)
  g.addColorStop(0, pal.dark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.6)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.drawImage(img, (W - sealSize) / 2, cy - sealSize / 2, sealSize, sealSize)
  // Ad (və lüğətdən ərəbcə yazılışı)
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  let y = cy + sealSize / 2 + (format === 'wall' ? 150 : 105)
  if (label) {
    ctx.direction = hasArabic(label) ? 'rtl' : 'ltr'
    // Ərəb hərfləri eyni ölçüdə latından kiçik görünür — bir az iri
    const s = fitText(ctx, label, W - 160, (format === 'wall' ? 104 : 84) * (hasArabic(label) ? 1.3 : 1), 700)
    ctx.font = `700 ${s}px ${NAME_FONT}`
    ctx.fillStyle = pal.ink
    ctx.fillText(label, W / 2, y)
    y += s * 0.95
  }
  if (arabic && arabic !== label) {
    ctx.direction = 'rtl'
    const s = fitText(ctx, arabic, W - 200, format === 'wall' ? 84 : 64)
    ctx.font = `400 ${s}px ${NAME_FONT}`
    ctx.fillStyle = pal.accent
    ctx.fillText(arabic, W / 2, y)
  }
  ctx.direction = 'ltr'
  ctx.font = `600 26px ${NAME_FONT}`
  ctx.fillStyle = pal.ink; ctx.globalAlpha = 0.55
  ctx.fillText('muslims.cc', W / 2, H - 48)
  ctx.globalAlpha = 1
  return await new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'))
}
