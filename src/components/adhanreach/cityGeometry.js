// ═══════════════════════════════════════════════════════
// /adhan-reach — şəkillərin həndəsəsi (təmiz funksiyalar; React yoxdur)
//
// • Yuxarıdan görünüş (TOP): mərkəzdə məscid və minarə (səs mənbəyi nöqtəsi), ətrafda bloklar.
//   Məsafə kvadrat kök şkalası ilə (yaxın 40 m də, uzaq 1500 m də görünsün) — dairəvi məsafə xətləri
//   (100 / 500 / 1000 / 1500 m) imzalanır ki, şkala aydın olsun.
// • Kəsik (SIDE): minarə, damlar və şərəfədən dinləyiciyə düz xətt; üfüqi şkala sxematikdir
//   (dinləyici həmişə sağda), şaquli şkala minarə və binalar üçün eynidir — xəttin damlardan
//   aşağı düşdüyü nöqtə modeldəki ilə üst-üstə düşür.
// • İnsan və ya canlı təsviri yoxdur: müəzzin və dinləyici yalnız nöqtədir.
// ═══════════════════════════════════════════════════════
import { BUILDINGS, EAR_H, mulberry32, pathBelowRoofs } from './reachModel'

export const TOP = { w: 360, h: 360, cx: 180, cy: 180, rPx: 168, rangeM: 1500 }
export const DIST_RINGS = [100, 500, 1000, 1500]

/** Metr → piksel (kvadrat kök şkalası). */
export function topPx(m) {
  return TOP.rPx * Math.sqrt(Math.max(0, Math.min(m, TOP.rangeM)) / TOP.rangeM)
}

/** Kontur (reachModel.contour) → mənbəyə nisbətən SVG nöqtələri ("x,y x,y …"). */
export function contourPoints(cont) {
  let s = ''
  for (let i = 0; i < cont.length; i++) {
    const { a, r } = cont[i]
    const p = topPx(r)
    s += `${i ? ' ' : ''}${(p * Math.cos(a)).toFixed(1)},${(p * Math.sin(a)).toFixed(1)}`
  }
  return s
}

// Blokların toxumlu düzülüşü (hər dəfə eyni şəkil)
const CELL = { open: 40, low: 20, dense: 14 }
const FILL = { open: 0.28, low: 0.55, dense: 0.85 }

/** Yuxarıdan görünüş üçün bloklar: [{ x, y, w, h, kind }] — kind: 'field' | 'house'. */
export function cityBlocks(buildingId) {
  const cell = CELL[buildingId] || CELL.low
  const fill = FILL[buildingId] ?? 0.5
  const rnd = mulberry32(buildingId === 'open' ? 11 : buildingId === 'low' ? 23 : 37)
  const out = []
  const kind = buildingId === 'open' ? 'field' : 'house'
  const gap = buildingId === 'dense' ? 2 : buildingId === 'low' ? 5 : 8
  for (let y = 0; y < TOP.h; y += cell) {
    for (let x = 0; x < TOP.w; x += cell) {
      const mx = x + cell / 2 - TOP.cx, my = y + cell / 2 - TOP.cy
      if (Math.hypot(mx, my) < 26) continue // məscidin həyəti
      if (rnd() > fill) continue
      const w = cell - gap - rnd() * (buildingId === 'dense' ? 2 : cell * 0.35)
      const h = cell - gap - rnd() * (buildingId === 'dense' ? 2 : cell * 0.35)
      out.push({ x: +(x + gap / 2).toFixed(1), y: +(y + gap / 2).toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1), kind })
    }
  }
  return out
}

// ── Kəsik ──
export const SIDE = { w: 360, h: 156, ground: 138, x0: 30, x1: 334, pxPerM: 1.6, capM: 7 }

/** Kəsik şəkli üçün bütün ölçülər. */
export function sideSection(balconyH, buildingId) {
  const b = BUILDINGS[buildingId] || BUILDINGS.open
  const { ground, x0, x1, pxPerM, capM } = SIDE
  const y = (m) => +(ground - m * pxPerM).toFixed(1)
  const yH = y(balconyH)
  const yEar = y(EAR_H)
  // Binalar: minarədən dinləyiciyə qədər bərabər addımla (sxematik)
  const roofs = []
  if (b.h > 0) {
    const n = buildingId === 'dense' ? 14 : 9
    const span = (x1 - 14) - (x0 + 18)
    const step = span / n
    const wFrac = buildingId === 'dense' ? 0.86 : 0.6
    for (let i = 0; i < n; i++) {
      const bx = x0 + 18 + i * step
      roofs.push({ x: +bx.toFixed(1), w: +(step * wFrac).toFixed(1), y: y(b.h), h: +(b.h * pxPerM).toFixed(1) })
    }
  }
  // Xəttin damlardan aşağıda qalan hissəsi (model ilə eyni nisbət)
  const frac = b.h > 0 ? pathBelowRoofs(1, balconyH, b.h) : 0
  const xBelow = +(x1 - frac * (x1 - x0)).toFixed(1)
  const yAt = (x) => +(yH + ((yEar - yH) * (x - x0)) / (x1 - x0)).toFixed(1)
  return {
    yH, yEar, roofY: b.h > 0 ? y(b.h) : null, roofs,
    shaft: { x: x0 - 4, y: y(balconyH + capM * 0.4), width: 8, height: +(ground - y(balconyH + capM * 0.4)).toFixed(1) },
    balcony: { x: x0 - 8, y: +(yH + 1).toFixed(1), width: 16, height: 3 },
    cap: `M${x0 - 4} ${y(balconyH + capM * 0.4)}L${x0} ${y(balconyH + capM)}L${x0 + 4} ${y(balconyH + capM * 0.4)}Z`,
    below: frac > 0 ? { x: xBelow, y: yAt(xBelow) } : null,
    frac,
  }
}
