// Hədisin matnı (isnaddan sonrakı hissə) — başlıq, qısa mətn, bildiriş üçün. Mətn hadith-api-dən OLDUĞU KİMİDİR;
// m (matnın başlanğıcı, simvol indeksi) scripts/build-hadith-sources.mjs hesablayır. Heç nə dəyişdirilmir, yalnız
// başlanğıcdakı dırnaq/boşluq atlanır.
export const matnOf = (h) => {
  const s = String(h?.ar || h?.arText || '')
  const m = Number(h?.m) || 0
  return (m > 0 && m < s.length ? s.slice(m) : s).replace(/^[\s"«\u200f]+/, '').trim()
}
