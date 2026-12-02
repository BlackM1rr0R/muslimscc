// Rəqəm yazılışı (Intl-sız — döngələrdə və sürüşmədə ucuz; fmtKm ilə eyni ayırıcılar)
const SEP = { tr: '.', en: ',', ar: '\u066c' }
const DEC = { en: '.', ar: '\u066b' }

/** 2 mənalı rəqəmə yuvarlaq: 12756 → 13 000; 4.53 → 4.5. exact — olduğu kimi. */
export function num(n, lang, exact = false) {
  let v = n
  if (!exact && n > 0) { const m = Math.pow(10, Math.floor(Math.log10(n)) - 1); v = Math.round(n / m) * m }
  const r = Math.round(v * 100) / 100
  const [a, b] = String(r).split('.')
  const s = a.replace(/\B(?=(\d{3})+(?!\d))/g, SEP[lang] || '\u00a0')
  return b ? `${s}${DEC[lang] || ','}${b}` : s
}
