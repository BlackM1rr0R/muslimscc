// ═══════════════════════════════════════════════════════
// /minbar — saf həndəsə (DOM yoxdur, tests/unit/minbar.test.js):
// • Minbərin yandan sxematik görünüşü (viewBox 0 0 420 300, döşəmə y = 270): pillələr, yan üçbucaq,
//   məhəccər, nişançı (pillədəki «siz buradasınız» işarəsi — insan deyil, işıq nöqtəsi).
// • Kündəkari lövhəsi (viewBox 0 0 240 240): səkkizbucaq + kvadrat şəbəkəsi; qonşu parçaların lifi
//   əks istiqamətdədir (TDV: əyilmənin qarşısını alan əsas qayda); «hissələrə ayır» vektoru.
// ═══════════════════════════════════════════════════════

export const FLOOR = 270
const r1 = (x) => Math.round(x * 10) / 10

// Formaların ölçüləri (sxematik, miqyassız): x0 — birinci pillənin başlanğıcı, run — pillənin eni, rise — hündürlüyü
export const GEOM = {
  nabawi: { x0: 150, run: 40, rise: 26 },
  kutubiyya: { x0: 72, run: 25, rise: 15 },
  ottoman: { x0: 88, run: 24, rise: 15 },
}

/** k-cı pillənin üstündəki nöqtə (k = 0 — minbərin önündə döşəmə) */
export function stepPoint(formId, k) {
  const g = GEOM[formId]
  if (k <= 0) return [g.x0 - 22, FLOOR - 7]
  return [r1(g.x0 + (k - 0.5) * g.run), r1(FLOOR - k * g.rise - 7)]
}

/** Pillələrin konturu (yan görünüş): döşəmədən yuxarı meydançaya qədər pilləkən xətti, sonra aşağı */
export function stairPath(formId, n) {
  const g = GEOM[formId]
  let d = `M${g.x0} ${FLOOR}`
  for (let k = 1; k <= n; k++) {
    const x = g.x0 + (k - 1) * g.run, y = FLOOR - k * g.rise
    d += ` V${y} H${x + g.run}`
  }
  d += ` V${FLOOR} Z`
  return d
}

/** Yan üçbucaq (pilləkənin altı): [x0, döşəmə] → [son, döşəmə] → [son, yuxarı] */
export function flankPath(formId, n) {
  const g = GEOM[formId]
  const x1 = g.x0 + n * g.run, yTop = FLOOR - n * g.rise
  return `M${g.x0 + 4} ${FLOOR - 2} L${x1 - 2} ${FLOOR - 2} L${x1 - 2} ${yTop + 4} Z`
}

/** Məhəccər: pilləkənə paralel xətt (h — pillənin ucundan hündürlük) */
export function railLine(formId, n, h) {
  const g = GEOM[formId]
  const x1 = g.x0 + n * g.run
  return { x0: g.x0, y0: FLOOR - g.rise - h, x1, y1: FLOOR - n * g.rise - h }
}

// ── Kündəkari ──
export const PANEL = { w: 240, h: 240, s: 60 }
const OCT_R = (PANEL.s / 2) / Math.cos(Math.PI / 8) // səkkizbucağın xarici radiusu (üzdən üzə = s)
export const SQ_HALF = (PANEL.s / (1 + Math.SQRT2)) / Math.SQRT2 // künc kvadratının yarım diaqonalı

function poly(cx, cy, r, n, rot) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n
    pts.push(`${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`)
  }
  return `M${pts.join(' L')} Z`
}

/** Lövhənin parçaları: səkkizbucaqlar (şahmat qaydası ilə lif ±45°) və künc kvadratları (lif 0°) */
export function kundekariPieces() {
  const { w, h, s } = PANEL
  const out = []
  for (let j = 0; j < h / s; j++) {
    for (let i = 0; i < w / s; i++) {
      const cx = s / 2 + i * s, cy = s / 2 + j * s
      out.push({ id: `o${i}-${j}`, kind: 'oct', cx, cy, grain: (i + j) % 2 ? -45 : 45, d: poly(cx, cy, OCT_R, 8, Math.PI / 8) })
    }
  }
  for (let j = 1; j < h / s; j++) {
    for (let i = 1; i < w / s; i++) {
      const cx = i * s, cy = j * s
      out.push({ id: `q${i}-${j}`, kind: 'sq', cx, cy, grain: 0, d: poly(cx, cy, SQ_HALF, 4, 0) })
    }
  }
  return out
}

/** «Hissələrə ayır»: parçanı lövhənin mərkəzindən uzaqlaşdıran yerdəyişmə (px) */
export function explodeOffset(p, k = 0.22) {
  const dx = p.cx - PANEL.w / 2, dy = p.cy - PANEL.h / 2
  return [r1(dx * k), r1(dy * k)]
}
