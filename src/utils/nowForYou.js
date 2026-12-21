// ═══════════════════════════════════════════════════════
// "İndi sizin üçün" (ana səhifə) — günün vaxtına, namaz vaxtlarına və hicri
// təqvimə görə saytın MÖVCUD bölmələrindən 1–3 təklif seçir. Saf məntiq
// (React-sız) — tests/unit/now-for-you.test.js.
//
//   pickNowItems({ secs, times, weekday, hijri, tomorrow, max })
//     secs     — şəhərin saat qurşağında gecə yarısından keçən saniyələr
//     times    — { fajr, sunrise, dhuhr, asr, maghrib, isha } (saniyə; bilinməyən — null)
//     weekday  — 0 (bazar) … 6 (şənbə); hijri — { year, month, day } (bu gün)
//     tomorrow — { weekday, hijri } (sabah) — sabahkı oruc / cümə üçün
//     ramadan  — { daysLeft, start } (utils/ramadanPrep.ramadanStatus — Ümmül-Qura) — Ramazana
//                1…RAMADAN_SOON_DAYS gün qalanda "Ramazana N gün qaldı" → /road-to-ramadan
//     goal     — ilk qurulumda / redaktorda seçilmiş məqsəd (utils/firstSetup): onun keçidi birinci olur
//   → [{ id, page, param?, hash?, icon, reason: { kind, … } }]
//
// QAYDALAR:
//   • Yeni dini mətn YOXDUR — başlıqlar interfeys yazısıdır, "səbəb" yalnız
//     məlumatdır: namaz vaxtı, hicri tarix, həftə günü, oruc gününün növü
//     (utils/fastStatus — /calendar-ın sünnə oruc qaydası ilə eyni).
//   • Cümə günü təklif yoxdur — ana səhifədəki Cümə kartı (JumuahCard: Kəhf,
//     salavat, geri sayım) artıq göstərilir və ondan yuxarıdadır.
//   • Bayram günləri — EidMode (qlobal) göstərir; burada ayrıca təklif yoxdur.
//   • Həmişə ən azı bir təklif var (kartın hündürlüyü sabit qalsın).
// ═══════════════════════════════════════════════════════
import { fastStatus } from './fastStatus'

const H = 3600
// Ana səhifədə Ramazan geri sayımı neçə gün əvvəldən görünür
export const RAMADAN_SOON_DAYS = 60
// Namaz vaxtları bilinmirsə — kobud cihaz saatı (yalnız təklif seçimi üçün)
const FALLBACK = { fajr: 5 * H, sunrise: 6.5 * H, dhuhr: 12.5 * H, asr: 15.5 * H, maghrib: 18 * H, isha: 19.5 * H }

/** 'HH:MM' → saniyə (səhvdirsə null) */
export function hmToSecs(hm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hm || ''))
  if (!m) return null
  const h = +m[1], mi = +m[2]
  return h < 24 && mi < 60 ? h * H + mi * 60 : null
}

const fill = (times) => {
  const t = {}
  for (const k of Object.keys(FALLBACK)) t[k] = Number.isFinite(times?.[k]) ? times[k] : FALLBACK[k]
  return t
}

// Oruc səbəbləri — ən xüsusisi birinci (həftə günü ən sonda)
const FAST_ORDER = ['arafah', 'ashura', 'tasua', 'bid', 'shawwal', 'mon', 'thu']
const fastReasons = (h, wd) => {
  if (!h) return []
  // Şabanın 29–30-u: Ramazandan bir-iki gün əvvəl oruc təklif olunmur (server/fasting.js → isExcluded ilə eyni)
  if (h.month === 8 && h.day >= 29) return []
  // fastStatus həftə gününü Date-dən oxuyur — yalnız getDay lazımdır
  const st = fastStatus(h, { getDay: () => wd })
  return Array.isArray(st) ? FAST_ORDER.filter((r) => st.includes(r)) : []
}

/** Növbəti fərz namaz (fallback təklifin səbəbi üçün) */
function nextPrayer(secs, t) {
  for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) if (t[k] > secs) return k
  return 'fajr'
}

// Seçilmiş məqsəd (utils/firstSetup → home_nudge_v1.g) → daimi bir keçid; siyahıda həmişə birincidir
export const GOAL_ITEMS = {
  pray: { id: 'goalPray', page: 'tracker', icon: 'tracker' },
  learnpray: { id: 'goalLearnpray', page: 'prayerguide', icon: 'prayerguide' },
  quran: { id: 'goalQuran', page: 'quran', icon: 'quran' },
  adhkar: { id: 'goalAdhkar', page: 'hisn', hash: 'adhkar', icon: 'dhikr' },
  learn: { id: 'goalLearn', page: 'learn', icon: 'learn' },
  new: { id: 'goalNew', page: 'newmuslim', icon: 'newmuslim' },
}

export function pickNowItems({ secs, times, weekday, hijri, tomorrow, ramadan, goal, max = 3 } = {}) {
  const t = fill(times)
  const s = Number.isFinite(secs) ? secs : 12 * H
  const out = []
  const add = (prio, item) => out.push({ prio, ...item })
  const hm = hijri?.month, hd = hijri?.day

  // ── Seçilmiş məqsəd ──
  if (Object.hasOwn(GOAL_ITEMS, goal || '')) add(5, { ...GOAL_ITEMS[goal], reason: { kind: 'goal' } })

  // ── Mövsüm ──
  if (hm === 9) {
    if (s < t.maghrib) add(10, { id: 'iftar', page: 'ramadan', icon: 'ramadan', reason: { kind: 'iftar', prayer: 'maghrib', at: t.maghrib } })
    // Ramazanın son günü axşamı artıq bayram gecəsidir — təravih təklif olunmur
    else if (tomorrow?.hijri?.month !== 10) add(10, { id: 'taraweeh', page: 'ramadan', hash: 'taraweeh-log', icon: 'moonStar', reason: { kind: 'hijri' } })
  }
  // İlk təravih Ramazandan ƏVVƏLKİ axşamdır (Şabanın son günü, məğribdən sonra)
  if (hm === 8 && tomorrow?.hijri?.month === 9 && s >= t.maghrib) add(14, { id: 'taraweeh', page: 'ramadan', hash: 'taraweeh-log', icon: 'moonStar', reason: { kind: 'hijri' } })
  // Ramazana 1…60 gün: gözlənilən başlanğıc (hilalın görülməsinə bağlıdır) → Ramazana hazırlıq yolu
  const rd = ramadan?.daysLeft
  if (hm !== 9 && Number.isInteger(rd) && rd >= 1 && rd <= RAMADAN_SOON_DAYS && ramadan.start) {
    add(15, { id: 'ramadanSoon', page: 'ramadanprep', icon: 'moonStar', reason: { kind: 'ramadanSoon', n: rd, start: ramadan.start } })
  }
  if (hm === 12 && hd === 9) add(11, { id: 'arafah', page: 'calendar', hash: 'cal-fasts', icon: 'calendar', reason: { kind: 'hijri' } })
  if (hm === 12 && hd === 8 && s >= t.asr) add(12, { id: 'arafahTomorrow', page: 'calendar', hash: 'cal-fasts', icon: 'calendar', reason: { kind: 'hijri' } })
  if (hm === 12 && hd >= 1 && hd <= 9) add(13, { id: 'dhulhijjah', page: 'learn', param: 'dhul-hijjah-ten', icon: 'moonStar', reason: { kind: 'hijri' } })

  // ── Sünnə orucları (bu gün — məğribə qədər; sabah — əsrdən sonra) ──
  const today = fastReasons(hijri, weekday).filter((r) => r !== 'arafah')
  if (today.length && s < t.maghrib) add(20, { id: 'fastToday', page: 'calendar', hash: 'cal-fasts', icon: 'calendar', reason: { kind: 'fast', r: today[0] } })
  const tmr = fastReasons(tomorrow?.hijri, tomorrow?.weekday).filter((r) => r !== 'arafah')
  if (tmr.length && s >= t.asr) add(40, { id: 'fastTomorrow', page: 'calendar', hash: 'cal-fasts', icon: 'calendar', reason: { kind: 'fast', r: tmr[0] } })

  // ── Cümə axşamı (məğribdən sonra) — cümənin fəzilət və hökmləri (/jamaat) ──
  if (weekday === 4 && s >= t.maghrib) add(25, { id: 'fridayEve', page: 'jamaat', icon: 'jamaat', reason: { kind: 'tomorrowFriday' } })

  // ── Günün vaxtı ──
  const morningEnd = Math.min(t.sunrise + 2.5 * H, t.dhuhr)
  if (s >= t.fajr && s < morningEnd) add(30, { id: 'morning', page: 'waking', icon: 'waking', reason: { kind: 'after', prayer: 'fajr', at: t.fajr } })
  if (s >= t.isha || s < t.fajr) add(30, { id: 'bedtime', page: 'bedtime', icon: 'bedtime', reason: { kind: 'after', prayer: 'isha', at: t.isha } })

  // ── Ehtiyat: həmişə ən azı bir təklif ──
  if (!out.some((x) => x.reason.kind !== 'goal')) {
    const k = nextPrayer(s, t)
    add(90, { id: 'focus', page: 'focus', icon: 'focus', reason: { kind: 'next', prayer: k, at: t[k] } })
  }

  const seen = new Set()
  return out
    .sort((a, b) => a.prio - b.prio)
    .filter((x) => (seen.has(x.id) ? false : seen.add(x.id)))
    .slice(0, Math.max(1, max))
    .map(({ prio, ...x }) => x) // eslint-disable-line no-unused-vars
}

/** saniyə → 'HH:MM' */
export const secsToHm = (v) => `${String(Math.floor(v / H) % 24).padStart(2, '0')}:${String(Math.floor((v % H) / 60)).padStart(2, '0')}`
