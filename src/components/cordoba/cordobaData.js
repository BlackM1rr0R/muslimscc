// ═══════════════════════════════════════════════════════
// /cordoba-mosque — «Kordova: sütunlar meşəsi»: mərhələlər, sxematik plan və tağ həndəsəsi (dildən asılı olmayan hissə).
// QAYDA: nef, tağ gözü və tarixlər TDV-yə görədir (CB_SRC); ölçülər (addım, hündürlük) sxematikdir.
// • Başlanğıc ili: TDV 786, Vikipediya 785/786; II Əbdürrəhman: TDV 833 və 848; Mənsur: TDV 987 → mətn hədləri deyir.
// • Sütun sayı: TDV 860, Vikipediya ~850; model bundan azdır (xor, kafedral və yan hissələr yoxdur).
// • Kitabə, mozaika və canlı təsviri YOXDUR; mehrab sadə nal tağıdır.
// Mətnlər: cordobaText.js (5 əsas dil). Nal tağının qurulması — ArchBuilder (/history), burada təkrar yoxdur.
// ═══════════════════════════════════════════════════════
export const CB_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Kurtuba Ulucamii', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kurtuba-ulucamii' },
  wiki: { label: 'Wikipedia — Mosque–Cathedral of Córdoba', lang: 'en', url: 'https://en.wikipedia.org/wiki/Mosque%E2%80%93Cathedral_of_C%C3%B3rdoba' },
  unesco: { label: 'UNESCO — Historic Centre of Cordoba', lang: 'en', url: 'https://whc.unesco.org/en/list/313/' },
}

// bays — nefin uzunluğu boyunca tağ gözlərinin ümumi sayı; naves — neflərin sayı (11 → şərqə +8 = 19)
export const CB_PHASES = [
  { id: 'rahman1', year: '786', bays: 12, naves: 11, src: ['tdv', 'wiki'] },
  { id: 'rahman2', year: '833–848', bays: 20, naves: 11, src: ['tdv', 'wiki'] },
  { id: 'hakam', year: '961', bays: 32, naves: 11, src: ['tdv', 'wiki'] },
  { id: 'mansur', year: '987', bays: 32, naves: 19, src: ['tdv', 'wiki'] },
]
export const CB_FACTS = [
  { id: 'tiers', src: ['tdv', 'wiki'] },
  { id: 'spolia', src: ['tdv', 'wiki'] },
  { id: 'count', src: ['tdv', 'wiki'] },
  { id: 'later', src: ['tdv', 'wiki', 'unesco'] },
]
export const srcList = (ids) => ids.map(id => CB_SRC[id])

// ── Sxematik ölçülər (vahid ≈ metr) ──
export const BAY = 3.4      // tağ gözü
export const NAVE = 6.2     // nef eni
export const H = { col: 3.0, cap: 0.6, imp: 0.35, pier: 3.0, roof: 9.2 }

/** Sütun sıraları: x koordinatları. Cənuba (−z) baxanda qərb sağdadır (+x), şərq solda (−x). Əsas nef x = 0. */
export function rowXs(naves) {
  const xs = []
  for (let i = 0; i <= 9; i++) xs.push((i - 4.5) * NAVE)               // 11 nef → 10 sıra
  for (let i = 1; i <= naves - 11; i++) xs.push((-4.5 - i) * NAVE)     // şərqə əlavə neflər
  return xs
}
export const hallLength = (bays) => bays * BAY
export const columnCount = (ph) => rowXs(ph.naves).length * (ph.bays + 1)

/**
 * Tağ daşları (voussoir): bir tağ → [{ a0, a1 }] bucaqları (radian, 0 = sağ, π = sol), alternativ rəng indekslə.
 * below — üfüqdən aşağı düşən bucaq (nal tağı: > 0; yarımdairə: 0).
 */
export function voussoirAngles(n, below) {
  const from = -below, to = Math.PI + below, s = (to - from) / n
  return Array.from({ length: n }, (_, i) => ({ a0: from + i * s, a1: from + (i + 1) * s, red: i % 2 === 0 }))
}
export const LOWER = { r: 1.28, t: 0.5, below: 0.42, n: 13 }   // nal tağı
export const UPPER = { r: 1.42, t: 0.62, below: 0, n: 15 }     // yarımdairə
/** Tağın mərkəzinin hündürlüyü */
export const lowerY = () => H.col + H.cap + H.imp + LOWER.r * Math.sin(LOWER.below)
export const upperY = () => H.col + H.cap + H.imp + H.pier
