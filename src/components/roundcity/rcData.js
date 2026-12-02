// ═══════════════════════════════════════════════════════
// /round-city-baghdad — «Dairəvi şəhər»: addımlar, darvazalar və sxematik ölçülər (dildən asılı olmayan hissə).
// QAYDA: təsvir TDV-nin «Bağdat» maddəsinə (A. ed-Dûrî) görədir; Kresvel / Herzfeldin çertyojları oxunmayıb — mətn
//   onları yalnız «rekonstruksiya edənlər» kimi (Vikipediyaya görə) anır. Ölçülər rəvayətlərə görə fərqlidir.
// • Darvazaların istiqaməti: Xorasan (şimal-şərq) və Şam (şimal-qərb) — iki mənbədə eynidir; Kufə / Bəsrə üçün TDV
//   (Bəsrə cənub-qərb, Kufə cənub-şərq) və Vikipediya (əksinə) fərqlidir → model Vikipediyadakı kimi, mətn fərqi deyir.
// • Yaşıl qübbənin rəngi çəkilmir (neytral daş). İnsan və heyvan yoxdur.
// Mətnlər: rcText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════
export const RC_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — Bağdat', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/bagdat' },
  iranica: { label: 'Encyclopaedia Iranica — Baghdad i.', lang: 'en', url: 'https://www.iranicaonline.org/articles/baghdad-i' },
  wRound: { label: 'Wikipedia — Round City of Baghdad', lang: 'en', url: 'https://en.wikipedia.org/wiki/Round_City_of_Baghdad' },
  wHist: { label: 'Wikipedia — History of Baghdad', lang: 'en', url: 'https://en.wikipedia.org/wiki/History_of_Baghdad' },
}
export const srcList = (ids) => ids.map(id => RC_SRC[id])

export const RC_STEPS = [
  { id: 'plan', src: ['tdv'] },
  { id: 'moat', src: ['tdv'] },
  { id: 'walls', src: ['tdv'] },
  { id: 'gates', src: ['tdv', 'wHist'] },
  { id: 'ring', src: ['tdv'] },
  { id: 'centre', src: ['tdv', 'wHist'] },
]
export const RC_LAST = RC_STEPS.length - 1

// az — pusula azimutu (şimaldan saat əqrəbi ilə). Səhnədə şimal = −z, şərq = +x.
export const RC_GATES = [
  { id: 'khurasan', az: 45, src: ['tdv', 'wHist'] },
  { id: 'basra', az: 135, src: ['wHist', 'tdv'] },
  { id: 'kufa', az: 225, src: ['wHist', 'tdv'] },
  { id: 'sham', az: 315, src: ['tdv', 'wHist'] },
]
export const RC_FACTS = [
  { id: 'dates', src: ['tdv'] },
  { id: 'size', src: ['tdv'] },
  { id: 'precedent', src: ['tdv', 'iranica'] },
  { id: 'markets', src: ['tdv'] },
  { id: 'dome', src: ['tdv'] },
  { id: 'lost', src: ['wRound'] },
]

// Sxematik radiuslar (vahid = 100 m): diametr TDV-dəki rəvayətlərdən birinə görə 2352 m → r ≈ 11.76.
// 57 m boş zolaq, 170 m evlər zolağı (TDV) nisbətlə; hündürlüklər görünmək üçün BÖYÜDÜLÜB.
export const RC = { moatOut: 12.6, moatIn: 11.9, wall1: 11.5, main: 10.9, ringOut: 10.5, ringIn: 8.8, inner: 8.5 }

/** Azimut → səhnə koordinatı (radius r) */
export const atAz = (az, r) => { const a = az * Math.PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r] }

/** Dairə üzrə bloklar: n ədəd, darvaza yollarının qarşısı (±gap dərəcə) boş. Azimut dərəcələri. */
export function ringSlots(n, gap) {
  const out = []
  for (let i = 0; i < n; i++) {
    const az = (i + 0.5) * 360 / n
    if (RC_GATES.every(g => Math.abs(((az - g.az + 540) % 360) - 180) > gap)) out.push(az)
  }
  return out
}
