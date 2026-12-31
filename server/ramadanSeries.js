'use strict'
// ═══════════════════════════════════════════════════════════════════════
// RAMAZAN SERİYASI (1448): hər gün bir şaquli qısa film — ayə (tilavət + tərcümə) + sözbəsöz təfsir sətri.
// content-reviewer seçdi və sözbəsöz təsdiqlədi (2026-12-31, 30 gün). MƏTNİ DƏYİŞMƏYİN — hər dəyişiklik content-reviewer-dən keçir;
// render anında (scripts/film/render.mjs) nəşrlə yenidən yoxlanır. Yeni / AI dini mətn YOXDUR.
//   • Gün sayı: instagram-ramadan-data.js `years` (saytın Ümmül-Qura hesabı) — burada tarix YAZILMIR.
//   • 17-ci gün (Bədr) mövcud xəritə Short-udur; 19-cu gün (Məkkənin fəthi) təfsirdən sonra Səhih Muslim hədisi də oxunur.
//   • 30-cu gün yalnız ay 30 gün olanda çıxır (1448 — 29 gün).
// Növbəyə qoşulma: server/film-queue.js forDay (günün 1-ci slotu) + byId.
// ═══════════════════════════════════════════════════════════════════════
const DATA = require('./instagram-ramadan-data')

const DAYS = [
  { day: 1, id: "q2-183", s: 2, ayahs: [183], theme: "dawn",
    lines: ["This is because fasting purifies the souls and cleanses them from the evil that might mix with them and their ill behavior."] },
  { day: 2, id: "q13-28", s: 13, ayahs: [28], theme: "sea",
    lines: ["for their hearts find comfort on the side of Allah, become tranquil when He is remembered and pleased to have Him as their Protector and Supporter."] },
  { day: 3, id: "q40-60", s: 40, ayahs: [60], theme: "dawn",
    lines: ["By His grace and kindness, Allah encourages His servants to call upon Him, and He guarantees to respond."] },
  { day: 4, id: "q2-153", s: 2, ayahs: [153], theme: "desert",
    lines: ["Allah has stated that the best tools to help ease the effects of the afflictions are patience and prayer."] },
  { day: 5, id: "q17-9", s: 17, ayahs: [9], theme: "mountains",
    lines: ["Allah praises His noble Book, the Qur'an, which He revealed to His Messenger Muhammad ﷺ.", "It directs people to the best and clearest of ways."] },
  { day: 6, id: "q2-261", s: 2, ayahs: [261], theme: "garden",
    lines: ["This is a parable that Allah made of the multiplication of rewards for those who spend in His cause, seeking His pleasure."] },
  { day: 7, id: "q39-53", s: 39, ayahs: [53], theme: "water",
    lines: ["This Ayah is a call to all sinners, be they disbelievers or others, to repent and turn to Allah."] },
  { day: 8, id: "q2-152", s: 2, ayahs: [152], theme: "garden",
    lines: ["In this Ayah, Allah commands that He be thanked and appreciated, and promises even more rewards for thanking Him."] },
  { day: 9, id: "q29-69", s: 29, ayahs: [69], theme: "mountains",
    lines: ["We will help them to follow Our path in this world and the Hereafter."] },
  { day: 10, id: "q3-133", s: 3, ayahs: [133], theme: "garden",
    lines: ["Allah encourages His servants to perform righteous deeds and to rush to accomplish the acts of obedience."] },
  { day: 11, id: "q39-10", s: 39, ayahs: [10], theme: "sea",
    lines: ["Al-`Awza`i said, \"Their reward will not be weighed or measured; they will be given an immense reward.\""] },
  { day: 12, id: "q2-201", s: 2, ayahs: [201], theme: "water",
    lines: ["Allah encourages calling Him in supplication after remembering Him, because this will make it more likely that the supplication will be accepted."] },
  { day: 13, id: "q4-110", s: 4, ayahs: [110], theme: "water",
    lines: ["Allah emphasizes His generosity and kindness, in that He forgives whoever repents to Him from whatever evil they commit."] },
  { day: 14, id: "q33-41", s: 33, ayahs: [41, 42], theme: "dawn",
    lines: ["Allah commands His believing servants to remember their Lord much, Who has bestowed upon them all kinds of blessings and favors, because this will bring them a great reward and a wonderful destiny."] },
  { day: 15, id: "q34-39", s: 34, ayahs: [39], theme: "desert",
    lines: ["whatever you spend in the ways that He has commanded you and permitted you, He will compensate you for it in this world by giving you something else instead, and in the Hereafter by giving you reward."] },
  { day: 16, id: "q44-3", s: 44, ayahs: [3], theme: "cosmos",
    lines: ["Allah tells us that He revealed the Magnificent Qur'an on a blessed night, Laylatul-Qadr (the Night of Decree)", "This was in the month of Ramadan"] },
  { day: 17, map: "s-l3-123-d" }, // Bədr — mövcud xəritə Short-u (mətni server/shortmap-queue.js-dədir)
  { day: 18, id: "q14-7", s: 14, ayahs: [7], theme: "garden",
    lines: ["if you appreciate My favor on you, I will give you more of it"] },
  { day: 19, id: "q110-1", s: 110, ayahs: [1, 2, 3], theme: "dawn",
    lines: ["So when Allah gave him victory over Makkah, they entered into the religion of Allah (Islam) in crowds."],
    hadith: { ref: "Sahih Muslim 1114", api: "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-muslim/2610.json", lines: ["Allah's Messenger (ﷺ) went out to Mecca in Ramadan in the year of Victory"] } },
  { day: 20, id: "q97-1", s: 97, ayahs: [1, 2, 3], theme: "cosmos",
    lines: ["Allah informs that He sent the Qur'an down during the Night of Al-Qadr, and it is a blessed night"] },
  { day: 21, id: "q32-16", s: 32, ayahs: [16], theme: "cosmos",
    lines: ["they pray the voluntary night prayer and forego sleep and resting on a comfortable bed."] },
  { day: 22, id: "q97-4", s: 97, ayahs: [4, 5], theme: "dawn",
    lines: ["This means all of it is good and there is no evil in it until the coming of Fajr (dawn)."] },
  { day: 23, id: "q51-17", s: 51, ayahs: [17, 18], theme: "cosmos",
    lines: ["Ibn `Abbas said, \"Every night, they would worship Allah, even during a little part of the night.\""] },
  { day: 24, id: "q3-8", s: 3, ayahs: [8], theme: "mountains",
    lines: ["Do not deviate our hearts from the guidance after You allowed them to acquire it.", "Rather, make us remain firmly on Your straight path and true religion."] },
  { day: 25, id: "q94-5", s: 94, ayahs: [5, 6], theme: "dawn",
    lines: ["Allah informs that with difficulty there is ease, and then He reaffirms this information (by repeating it)"] },
  { day: 26, id: "q16-97", s: 16, ayahs: [97], theme: "garden",
    lines: ["The good life includes feeling tranquillity in all aspects of life."] },
  { day: 27, id: "q41-34", s: 41, ayahs: [34], theme: "garden",
    lines: ["if you treat well those who treat you badly, this good deed will lead to reconciliation, love and empathy"] },
  { day: 28, id: "q2-127", s: 2, ayahs: [127], theme: "desert",
    lines: ["The Prophets Ibrahim and Isma`il were performing a good deed, yet they asked Allah to accept this good deed from them."] },
  { day: 29, id: "q87-14", s: 87, ayahs: [14, 15], theme: "dawn",
    lines: ["We have already reported from the Commander of the believers, `Umar bin `Abdul-`Aziz, that he used to command the people to give the Sadaqat Al-Fitr"] },
  { day: 30, id: "q16-18", s: 16, ayahs: [18], theme: "garden",
    lines: ["If He were to ask you to thank Him for all of His blessings, you would not be able to do so, and if He were to command you to do so, you would be incapable of it."] },
]
const SERIES_YEARS = new Set([1448])

const range = (s, a) => `${s}:${a[0]}${a.length > 1 ? '-' + a[a.length - 1] : ''}`
const tafsirApi = (s, a) => `https://api.quran.com/api/v4/tafsirs/169/by_ayah/${s}:${a}`
/** Növbə elementləri (server/film-queue.js QUEUE ilə eyni sxem + istəyə bağlı hədis); xəritə günü burada yoxdur. */
const ITEMS = DAYS.filter((d) => d.id).map(({ day, id, s, ayahs, theme, lines, hadith }) => ({
  id, day, s, ayahs, theme, link: `/en/quran/${s}`,
  tafsir: { ref: `Tafsir Ibn Kathir (Abridged), ${range(s, ayahs)} · excerpts`, api: tafsirApi(s, ayahs[0]), lines },
  ...(hadith ? { hadith } : {}),
}))
const byId = (id) => ITEMS.find((f) => f.id === id) || null

const DAY_MS = 86400000
/** 'YYYY-MM-DD' (Asia/Baku) → Ramazanın günü (1…30) | null. Yalnız seriyanın illəri; son gün ayın öz uzunluğu ilə bitir. */
function dayOf(day, years = DATA.years) {
  const y = years.find((x) => SERIES_YEARS.has(x.y) && day >= x.s && day <= x.e)
  return y ? Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(y.s + 'T00:00:00Z')) / DAY_MS) + 1 : null
}
/** Günün seriya filminin id-si | null */
const idFor = (day, years) => { const n = dayOf(day, years), d = n && DAYS.find((x) => x.day === n); return d ? d.id || d.map : null }

module.exports = { DAYS, ITEMS, SERIES_YEARS, byId, dayOf, idFor }
