// ═══════════════════════════════════════════════════════
// /dome-of-the-rock — planın və kəsiyin saf həndəsəsi (JSX-siz; testlər də işlədir).
// Creswell (1969, s. 72–74), Mauss nəzəriyyəsi:
//   1) R radiuslu dairəyə (rotondanın dayaqlarının oxu, Creswell: R = 11,15 m) iki çarpaz kvadrat çəkilir;
//   2) kvadratların tərəfləri uzadılır — kəsişmə nöqtələri orta səkkizbucağı verir (R′ — onun xarici radiusu);
//   3) bu səkkizbucağın tərəfləri uzadılır — iki böyük kvadrat; onların küncündən dairə (R″);
//   4) həmin dairəyə tərəfləri birinciyə paralel səkkizbucaq — xarici divar.
//   Həndəsədən: R′ = √(2+√2)·R ≈ 1,848·R, R″ = (1+√2)·R ≈ 2,414·R (Creswell-in cədvəli: 20,603 və 26,919 m).
// Oxlar: şimal yuxarıda (SVG-də y aşağı = cənub). Bucaq — şərqdən saat əqrəbi ilə (SVG y aşağı olduğu üçün).
// Səkkizbucaqların təpələri 22,5° + k·45° bucaqlarında — tərəflər şimala, şərqə, cənuba, qərbə baxır
// (TDV: dörd qapı əsas istiqamətlərdəki divarlarda).
// ═══════════════════════════════════════════════════════

/** Creswell-in ölçdüyü üç ölçü (m): R — rotonda dayaqlarının oxu, AB — orta, DE — xarici səkkizbucağın tərəfi */
export const CRESWELL = { R: 11.15, AB: 15.70, DE: 20.59 }
/** TDV: ölçülər (m) */
export const TDV_DIM = { domeD: 20.44, domeBase: 20.40, domeTop: 35.30, finial: 4.10, wallH: 9.50, wallT: 1.30, rockL: 17.70, rockW: 13.50, cave: 4.50 }

export const K1 = Math.sqrt(2 + Math.SQRT2) // R′ / R
export const K2 = 1 + Math.SQRT2 // R″ / R
const SIN_8 = Math.sin(Math.PI / 8)
const COS_8 = Math.cos(Math.PI / 8)
const rad = (d) => (d * Math.PI) / 180

/** Konstruksiyanın radiusları və tərəfləri (m) */
export function construction(R = CRESWELL.R) {
  const r1 = R * K1, r2 = R * K2
  return { R, r1, r2, ab: 2 * r1 * SIN_8, de: 2 * r2 * SIN_8, a1: r1 * COS_8, a2: r2 * COS_8 }
}

export const polar = (r, deg) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))]

/** İki xəttin kəsişməsi; xətt: n·p = a (n — vahid normal) */
export function meet(t1, a1, t2, a2) {
  const [c1, s1] = [Math.cos(rad(t1)), Math.sin(rad(t1))]
  const [c2, s2] = [Math.cos(rad(t2)), Math.sin(rad(t2))]
  const det = c1 * s2 - s1 * c2
  return [(a1 * s2 - a2 * s1) / det, (c1 * a2 - c2 * a1) / det]
}

/** n bucaqlının təpələri (radius, birinci təpənin bucağı) */
export const ngon = (n, r, start) => Array.from({ length: n }, (_, k) => polar(r, start + (k * 360) / n))

/** Dairəyə çəkilmiş iki çarpaz kvadrat: A — tərəfləri oxlara paralel (künclər 45°+k·90°), B — 45° fırlanmış */
export function crossedSquares(R) {
  return { a: ngon(4, R, 45), b: ngon(4, R, 0) }
}

/**
 * Kvadratların uzadılmış tərəfləri: normalı θ = k·45° olan hər xətt (apofem R/√2) normalı θ±135° olan
 * xətlərlə θ∓67,5° bucaqlarında kəsişir — həmin səkkiz nöqtə orta səkkizbucağın təpələridir.
 * Qaytarır: [{ theta, from, to }] — xəttin iki uzaq kəsişməsi arasındakı parça.
 */
export function prolongedSides(R) {
  const a = R / Math.SQRT2
  return Array.from({ length: 8 }, (_, k) => {
    const t = k * 45
    return { theta: t, from: meet(t, a, t - 135, a), to: meet(t, a, t + 135, a) }
  })
}

/** Orta səkkizbucağın təpələri — uzadılmış tərəflərin kəsişməsindən (həndəsi yoxlama üçün) */
export function octagonFromSquares(R) {
  const a = R / Math.SQRT2
  return Array.from({ length: 8 }, (_, k) => meet(k * 45, a, k * 45 + 135, a))
}

/** Orta səkkizbucağın tərəfləri uzadılanda alınan iki böyük kvadrat (künclər R″ dairəsindədir) */
export function bigSquares(R) {
  const { r2 } = construction(R)
  return { a: ngon(4, r2, 45), b: ngon(4, r2, 0) }
}

/** Dayaqlar və sütunlar.
 *  • Orta səkkizbucaq: 8 dayaq təpələrdə, hər tərəfdə 2 sütun (Britannica: 24 dayaq və sütun).
 *  • Rotonda: 16 dayaq/sütun 22,5° addımla; 4 dayaq — uzadılmış xətlərin dairəni kəsdiyi 45°+k·90° nöqtələrində
 *    (Creswell: «dörd dayağın yeri səkkizbucağın küncləri birləşdirilərək tapılır»), aralarında 3-ər sütun (TDV).
 */
export function supports(R = CRESWELL.R) {
  const { r1 } = construction(R)
  const v = ngon(8, r1, 22.5)
  const arcade = []
  v.forEach((p, i) => {
    const q = v[(i + 1) % 8]
    arcade.push({ kind: 'pier', p })
    for (const f of [1 / 3, 2 / 3]) arcade.push({ kind: 'col', p: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f] })
  })
  const rotunda = Array.from({ length: 16 }, (_, k) => {
    const deg = k * 22.5
    return { kind: (deg - 45) % 90 === 0 ? 'pier' : 'col', deg, p: polar(R, deg) }
  })
  return { arcade, rotunda }
}

/** Dörd qapı: xarici səkkizbucağın şimal, şərq, cənub və qərb tərəflərinin ortası (TDV: 2,80 m en) */
export function doors(R = CRESWELL.R) {
  const { a2 } = construction(R)
  return [['n', 270], ['e', 0], ['s', 90], ['w', 180]].map(([id, deg]) => ({ id, deg, p: polar(a2, deg) }))
}

// ── SVG köməkçiləri (plan: 1 m = S px, mərkəz 0,0) ──
export const S = 6
export const PLAN_VB = '-178 -178 356 356'
const f = (n) => Math.round(n * S * 100) / 100
export const pt = ([x, y]) => `${f(x)} ${f(y)}`
export const polyPath = (pts) => `M${pts.map(pt).join('L')}Z`
export const segPath = (a, b) => `M${pt(a)}L${pt(b)}`
export const px = (m) => f(m)

/** Qaya: qeyri-düzgün forma, ən geniş yeri 17,70 m, ən dar yeri 13,50 m (TDV) — sxematik */
export function rockPath() {
  const { rockL, rockW } = TDV_DIM
  const rx = rockL / 2, ry = rockW / 2
  // yumşaq, bir az qeyri-düzgün kontur (12 nöqtə; radiuslar sabitdir — prerender = ilk render)
  const k = [1, 0.93, 0.86, 0.95, 1, 0.9, 0.97, 0.88, 0.94, 1, 0.9, 0.96]
  const pts = k.map((m, i) => { const a = (i * 30 * Math.PI) / 180; return [rx * m * Math.cos(a), ry * m * Math.sin(a)] })
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  let d = `M${pt(mid(pts[11], pts[0]))}`
  pts.forEach((p, i) => { d += `Q${pt(p)} ${pt(mid(p, pts[(i + 1) % 12]))}` })
  return `${d}Z`
}

// ── Kəsik (1 m = SS px; y yuxarı mənfi; döşəmə y = 0) ──
export const SS = 5.4
export const SEC_VB = '-160 -232 320 252'
const g = (n) => Math.round(n * SS * 100) / 100
export const spt = (x, y) => `${g(x)} ${g(-y)}`

/** Günbəz profili: əsası 20,40 m-də, diametri 20,44 m, zirvəsi 35,30 m (TDV) — ucu azca sivri, sxematik */
export function domeProfile(inset = 0) {
  const { domeD, domeBase, domeTop } = TDV_DIM
  const w = domeD / 2 - inset, b = domeBase, h = domeTop - domeBase - inset
  return `M${spt(-w, b)}C${spt(-w, b + h * 0.62)} ${spt(-w * 0.5, b + h * 0.97)} ${spt(0, b + h)}` +
    `C${spt(w * 0.5, b + h * 0.97)} ${spt(w, b + h * 0.62)} ${spt(w, b)}Z`
}
