// ═══════════════════════════════════════════════════════
// Yay / qış saatına keçid gecəsi üçün düzəliş (saf)
//
// Geri sayımlar "divar saatı" fərqi ilə hesablanır (22:00 → sabah 05:00 = 7 saat). Həmin gecə saat
// dəyişirsə, real müddət 1 saat az və ya çoxdur (Mərakeşdə saat hər il məhz Ramazanın ətrafında dəyişir).
//
//   tzOffsetMs(tz, epoch)            → qurşağın həmin andakı UTC fərqi (ms)
//   dstShiftMs(tz, now, wallTarget)  → "indiki" fərqlə hesablanmış hədəf anına əlavə olunacaq ms
// tests/unit/tz-shift.test.js
// ═══════════════════════════════════════════════════════
const fmts = new Map()

export function tzOffsetMs(tz, epoch) {
  try {
    if (!fmts.has(tz)) {
      fmts.set(tz, new Intl.DateTimeFormat('en-GB', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
      }))
    }
    const p = {}
    for (const x of fmts.get(tz).formatToParts(new Date(epoch))) p[x.type] = Number(x.value)
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(epoch / 1000) * 1000
  } catch { return -new Date(epoch).getTimezoneOffset() * 60000 }
}

export const dstShiftMs = (tz, now, wallTarget) => tzOffsetMs(tz, now) - tzOffsetMs(tz, wallTarget)
