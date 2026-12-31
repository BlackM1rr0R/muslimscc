// Fitrə zəkatı — ərzağın miqdarı və (istəyə görə) onu almağın dəyəri (ZakatPage). tests/unit/ramadan-round50.test.js
//   saaKg — bir sa'nın çəkisi (ZakatPage → SAA_KG, mənbəsi orada); price — 1 kq-ın istifadəçinin yazdığı yerli qiyməti.
// Sayt nə qiymət təklif edir, nə də pulla verməyə hökm verir — bu, yalnız ərzağı almağın xərcidir.
const pos = (v) => (Number.isFinite(v) && v > 0 ? v : 0)

export function fitrTotals({ people, price, saaKg }) {
  const count = Math.floor(pos(people))   // 2.5 nəfər olmur
  const kg = count * saaKg
  return { count, kg, cost: kg * pos(price) }
}
