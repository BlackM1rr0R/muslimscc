// ═══════════════════════════════════════════════════════
// /under-the-dome — «Qübbənin altında»: Səlimiyyə və Süleymaniyyə — ölçülər və saf hesab (dildən asılı olmayan hissə).
// QAYDA: ölçülər mənbədən (UD_SRC). Fərqlənən ölçülər mətndə birlikdə: Süleymaniyyə diametri TDV 27,40 / Vikipediya 26,5,
//   hündürlük TDV «50 m-dən bir az çox» / Vikipediya 53; Səlimiyyə: 31,28–31,30 və ~42–42,25; künclər mənbələrdə fərqlidir (mətn deyir).
// • Pəncərə sayı: Süleymaniyyə təbili — 32 (Türk Vikipediyası, tək mənbə); Səlimiyyə üçün oxunan mənbədə say yoxdur →
//   modeldə 32 sxematikdir (mətn deyir). «Qabırğa» xətləri sxematik bölgüdür: mənbələr konstruktiv qabırğadan danışmır.
// • Yazı YOXDUR: zirvə dairəsi və qurşaq boş. Süleymaniyyənin ana günbəzinin ortasında Fatir 41 yazıldığını Türk Vikipediyası deyir —
//   yalnız nömrə ilə istinad. Naxış yalnız həndəsi və nəbati, bizim sxemimizdir (bugünkü boyamanın surəti deyil).
// Mətnlər: udText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════
export const UD_SRC = {
  tdvSel: { label: 'TDV İslâm Ansiklopedisi — Selimiye Camii ve Külliyesi', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/selimiye-camii-ve-kulliyesi--edirne' },
  mwnf: { label: 'Museum With No Frontiers — Selimiye Mosque', lang: 'en', url: 'https://islamicart.museumwnf.org/database_item.php?id=monument;ISL;tr;Mon01;23;en' },
  wSel: { label: 'Wikipedia — Selimiye Mosque, Edirne', lang: 'en', url: 'https://en.wikipedia.org/wiki/Selimiye_Mosque,_Edirne' },
  tdvSul: { label: 'TDV İslâm Ansiklopedisi — Süleymaniye Camii ve Külliyesi', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/suleymaniye-camii-ve-kulliyesi' },
  wSul: { label: 'Wikipedia — Süleymaniye Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/S%C3%BCleymaniye_Mosque' },
  wSulTr: { label: 'Vikipedi — Süleymaniye Camii', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/S%C3%BCleymaniye_Camii' },
}
export const srcList = (ids) => ids.map(id => UD_SRC[id])

// d — diametr, h — döşəmədən zirvəyə (m); piers — dayaq sayı; windows — modeldəki təbil pəncərələri
export const UD_DOMES = [
  { id: 'selimiye', d: 31.3, h: 42.25, piers: 8, windows: 32, src: ['tdvSel', 'mwnf', 'wSel'] },
  { id: 'suleymaniye', d: 27.4, h: 53, piers: 4, windows: 32, src: ['tdvSul', 'wSul', 'wSulTr'] },
]
export const UD_VIEWS = [{ id: 'apex', pitch: 88 }, { id: 'windows', pitch: 52 }, { id: 'arches', pitch: 28 }]
export const UD_FACTS = [
  { id: 'selDome', src: ['tdvSel', 'wSel'] },
  { id: 'selPiers', src: ['tdvSel', 'mwnf', 'wSel'] },
  { id: 'sulDome', src: ['tdvSul', 'wSul'] },
  { id: 'sulPiers', src: ['tdvSul'] },
  { id: 'paint', src: ['wSel', 'wSul'] },
  { id: 'writing', src: ['wSulTr'] },
]

/** Yarımkürənin başladığı hündürlük: zirvə − radius */
export const springY = (dome) => dome.h - dome.d / 2
export const norm360 = (a) => ((a % 360) + 360) % 360
export const clampPitch = (p) => Math.min(90, Math.max(8, p))

/**
 * Telefonun istiqaməti (alpha, beta, gamma və ekranın dönməsi, dərəcə) → baxış (f) və «yuxarı» (u) vektorları,
 * three.js oxlarında (x şərq, y yuxarı, −z şimal). Baxış telefonun arxa tərəfinədir: arxası göyə — zirvəyə baxış.
 * R = Rz(alpha)·Rx(beta)·Ry(gamma) (W3C DeviceOrientation).
 */
export function orientBasis(alpha, beta, gamma, screen = 0) {
  const D = Math.PI / 180
  const ca = Math.cos(alpha * D), sa = Math.sin(alpha * D), cb = Math.cos(beta * D), sb = Math.sin(beta * D), cg = Math.cos(gamma * D), sg = Math.sin(gamma * D)
  const rot = ([x, y, z]) => {
    const x1 = cg * x + sg * z, z1 = -sg * x + cg * z          // Ry
    const y2 = cb * y - sb * z1, z2 = sb * y + cb * z1          // Rx
    return [ca * x1 - sa * y2, sa * x1 + ca * y2, z2]           // Rz
  }
  const three = ([e, n, u]) => [e, u, -n]
  const s = screen * D
  return { f: three(rot([0, 0, -1])), u: three(rot([Math.sin(s), Math.cos(s), 0])) }
}
