'use strict'
// ═══════════════════════════════════════════════════════════════════════
// Şaquli XƏRİTƏ Shorts (9:16, ≤ 90 s) — uzun film hekayələrindən (server/longfilm-queue.js) qısa "kəsiklər".
// content-reviewer seçdi və təsdiqlədi (2026-12-30, 23 kəsik; s-l8-5 çıxarıldı — dərəcəsiz Ibn Ishaq rəvayəti).
//
// 2026-12-30: daha 6 kəsik (-c / -d / -b) — eyni hekayələrin fərqli hissələri, hamısı ≤ 58 s. Id şəkilçisi tək hərfdir
// (-b, -c, …): render.mjs xəritəni hekayə id-sinə görə məhz bunu kəsib tapır.
// MƏTN QAYDALARI (sahib, qəti): heç bir AI/yeni dini mətn yoxdur. Hər sətir hekayənin ÖZ sətrinin (təfsir və ya hədis,
// indeks `i`) SÖZBƏSÖZ surətidir (tests/unit/shortmap-queue.test.js yoxlayır) və render anında nəşrlə yenidən yoxlanır
// (scripts/film/render.mjs). `ayahs` — hekayənin ayələrinin alt çoxluğu; tərcümə Saheeh International (render anında).
// `i` həm də xəritə xoreoqrafiyasının (scripts/film/maps/<story>.js beats) sətir indeksidir: təfsir → i, hədis → təfsir sayı + i.
// Dəyişməyin — hər dəyişiklik content-reviewer-dən keçməlidir.
//
// Sıra: əvvəl hər hekayənin əsas kəsiyi, sonra "-b", sonra "-c"/"-d" → bir günün 3 slotunda eyni hekayə düşmür (film-queue.js).
// ═══════════════════════════════════════════════════════════════════════
const LQ = require('./longfilm-queue')

const CUTS = [
  {
    id: "s-l8-42", story: "l8-42", title: "The Positions at Badr — Quran 8:42", ayahs: [42],
    lines: [
      { src: "tafsir", i: 0, text: "((And remember) when you (the Muslim army) were on the near side of the valley,) camping in the closest entrance of the valley towards Al-Madinah," },
      { src: "tafsir", i: 1, text: "(and they), the idolators, who were camped," },
      { src: "tafsir", i: 2, text: "(on the farther side), from Al-Madinah, towards Makkah." },
      { src: "tafsir", i: 5, text: "In a Hadith, Ka`b bin Malik said, \"The Messenger of Allah ﷺ and the Muslims marched to intercept the Quraysh caravan, but Allah made them meet their (armed) enemy without appointment.\"" },
    ],
  },
  {
    id: "s-l3-123", story: "l3-123", title: "The Day of Badr — Quran 3:123-126", ayahs: [123],
    lines: [
      { src: "tafsir", i: 2, text: "The Muslims numbered three hundred and thirteen men, with two horses and seventy camels. The rest were foot soldiers without enough supplies for the battle." },
      { src: "tafsir", i: 4, text: "However, Allah gave victory to His Messenger, supported His revelation, and illuminated success on the faces of the Prophet and his following.Allah also brought disgrace to Shaytan and his army." },
    ],
  },
  {
    id: "s-l8-9", story: "l8-9", title: "The Battle of Badr — Quran 8:9-10", ayahs: [9],
    lines: [
      { src: "tafsir", i: 3, text: "Al-Bukhari next narrated from Ibn `Abbas that on the day of Badr, the Prophet said," },
      { src: "tafsir", i: 4, text: "(O Allah! I invoke You for Your covenant and promise (victory). O Allah! If You decide so (cause our defeat), You will not be worshipped.)" },
      { src: "tafsir", i: 5, text: "Abu Bakr held the Prophet's hand and said, \"Enough.\"" },
    ],
  },
  {
    id: "s-l3-121", story: "l3-121", title: "The March to Uhud — Quran 3:121-122", ayahs: [121],
    lines: [
      { src: "tafsir", i: 2, text: "The caravan that Abu Sufyan led (before Badr) returned safely to Makkah, prompting the remaining Makkan leaders and the children of those who were killed at Badr to demand from Abu Sufyan to, \"Spend this money on fighting Muhammad!\"" },
      { src: "tafsir", i: 3, text: "They gathered three thousand soldiers and marched until they camped near Uhud facing Al-Madinah." },
    ],
  },
  {
    id: "s-l3-152", story: "l3-152", title: "The Archers at Uhud — Quran 3:152", ayahs: [152],
    lines: [
      { src: "hadith", i: 0, text: "We faced the pagans on that day (of the battle of Uhud) and the Prophet (ﷺ) placed a batch of archers (at a special place) and appointed `Abdullah (bin Jubair) as their commander and said," },
      { src: "hadith", i: 1, text: "\"Do not leave this place; if you should see us conquering the enemy, do not leave this place, and if you should see them conquering us, do not (come to) help us,\"" },
    ],
  },
  {
    id: "s-l33-9", story: "l33-9", title: "The Battle of the Trench (Al-Ahzab) — Quran 33:9-11", ayahs: [9],
    lines: [
      { src: "tafsir", i: 0, text: "That was the year of Al-Khandaq, in Shawwal of the year 5 AH according to the well-known correct view." },
      { src: "tafsir", i: 1, text: "In all they numbered nearly ten thousand." },
    ],
  },
  {
    id: "s-l9-40", story: "l9-40", title: "The Cave during the Hijrah — Quran 9:40", ayahs: [40],
    lines: [
      { src: "tafsir", i: 2, text: "During the year of the Hijrah, the idolators tried to kill, imprison or expel the Prophet , who escaped with his friend and Companion, Abu Bakr bin Abi Quhafah, to the cave of Thawr." },
      { src: "tafsir", i: 4, text: "While in the cave, Abu Bakr was afraid the pagans might discover them for fear that some harm might touch the Messenger ﷺ." },
      { src: "tafsir", i: 5, text: "The Prophet kept reassuring him and strengthening his resolve, saying," },
      { src: "tafsir", i: 6, text: "(O Abu Bakr! What do you think about two, with Allah as their third)" },
    ],
  },
  {
    id: "s-l48-25", story: "l48-25", title: "The Road to Al-Hudaybiyah — Quran 48:25-26", ayahs: [25],
    lines: [
      { src: "tafsir", i: 0, text: "\"Allah's Messenger ﷺ set out at the time of Al-Hudaybiyyah with several hundred of his Companions." },
      { src: "tafsir", i: 1, text: "When he reached Dhul-Hulayfah, he had the sacrificial animals garlanded and marked and resumed the state of Ihram for `Umrah." },
      { src: "tafsir", i: 2, text: "When he arrived at a village called Al-Ashtat, his advance regiment came back and said, `The Quraysh have gathered their forces against you, including Al-Ahabish tribes. They are intent on fighting you, stopping you, and preventing you.'" },
    ],
  },
  {
    id: "s-l48-24", story: "l48-24", title: "Restraint at Al-Hudaybiyah — Quran 48:24", ayahs: [24],
    lines: [
      { src: "tafsir", i: 5, text: "\"On the day of Hudaybiyyah, eighty armed men from Makkah went down the valley coming from Mount At-Tan`im to ambush" },
      { src: "tafsir", i: 6, text: "The Messenger invoked Allah against them, and they were taken prisoners.\"" },
      { src: "tafsir", i: 7, text: "The Messenger ﷺ pardoned them, and this Ayah was later on revealed," },
    ],
  },
  {
    id: "s-l9-25", story: "l9-25", title: "The Battle of Hunayn — Quran 9:25-26", ayahs: [25],
    lines: [
      { src: "tafsir", i: 0, text: "The battle of Hunayn occurred after the victory of Makkah, in the month of Shawwal of the eighth year of Hijrah." },
      { src: "tafsir", i: 3, text: "The battle started in the early part of the morning, when the Huwazin forces, who were lying in ambush, descended on the valley when the Muslims entered." },
      { src: "tafsir", i: 4, text: "Muslims were suddenly struck by the ambush, the arrows descended on them and the swords struck them." },
      { src: "tafsir", i: 5, text: "The Messenger of Allah ﷺ remained firm in his position while riding his mule, Ash-Shahba'." },
    ],
  },
  {
    id: "s-l9-118", story: "l9-118", title: "The Three Whose Case Was Deferred — Quran 9:118-119", ayahs: [119],
    lines: [
      { src: "tafsir", i: 0, text: "Ka`b bin Malik said, \"I did not remain behind Allah's Messenger ﷺ in any battle that he fought except the battle of Tabuk." },
      { src: "tafsir", i: 1, text: "When it was said that Allah's Messenger ﷺ had approached (Al-Madinah) all evil and false excuses abandoned my mind and I knew well that I could never come out of this problem by forging a false statement." },
      { src: "tafsir", i: 2, text: "Then I decided firmly to speak the truth." },
    ],
  },
  {
    id: "s-l17-1", story: "l17-1", title: "The Night Journey (Al-Isra) — Quran 17:1", ayahs: [1],
    lines: [
      { src: "tafsir", i: 1, text: "(from Al-Masjid Al-Haram) means the Masjid in Makkah." },
      { src: "tafsir", i: 2, text: "(to Al-Masjid Al-Aqsa,) means the Sacred House which is in Jerusalem, the origin of the Prophets from the time of Ibrahim Al-Khalil." },
    ],
  },
  {
    id: "s-l26-61", story: "l26-61", title: "Musa and the Parting of the Sea — Quran 26:61-63", ayahs: [61,62],
    lines: [
      { src: "tafsir", i: 1, text: "(So, they pursued them at sunrise.) means, they caught up with the Children of Israel at sunrise." },
      { src: "tafsir", i: 3, text: "(Musa) said: \"Nay, verily with me is my Lord. He will guide me.\")" },
    ],
  },
  {
    id: "s-l110-1", story: "l110-1", title: "The Conquest and Surah An-Nasr — Quran 110:1-3", ayahs: [1,2],
    lines: [
      { src: "tafsir", i: 1, text: "For indeed the different areas of the Arabs were waiting for the conquest of Makkah before they would accept Islam." },
      { src: "tafsir", i: 2, text: "So when Allah gave him victory over Makkah, they entered into the religion of Allah (Islam) in crowds." },
      { src: "tafsir", i: 3, text: "Thus, two years did not pass (after the conquest of Makkah) before the peninsula of the Arabs was laden with faith." },
    ],
  },
  {
    id: "s-l30-2", story: "l30-2", title: "The Romans and the Persians — Quran 30:2-5", ayahs: [2,3],
    lines: [
      { src: "tafsir", i: 0, text: "These Ayat were revealed about the victory of Sabur, the king of Persia, over Ash-Sham (Greater Syria), the adjoining partisan states of the Arabian Peninsula, and the outlying regions of the land of the Romans." },
      { src: "tafsir", i: 1, text: "Heraclius, the emperor of the Romans, was forced to flee to Constantinople where he was besieged for a lengthy period. Then Heraclius regained the upper hand." },
    ],
  },
  {
    id: "s-l3-123-b", story: "l3-123", title: "The Day of Badr — Quran 3:123-126", ayahs: [126],
    lines: [
      { src: "tafsir", i: 2, text: "The Muslims numbered three hundred and thirteen men, with two horses and seventy camels. The rest were foot soldiers without enough supplies for the battle." },
      { src: "tafsir", i: 5, text: "This Ayah reminds them that victory is only from Allah, not because of a large army and adequate supplies." },
    ],
  },
  {
    id: "s-l3-121-b", story: "l3-121", title: "The March to Uhud — Quran 3:121-122", ayahs: [122],
    lines: [
      { src: "tafsir", i: 6, text: "The Messenger of Allah ﷺ marched with a thousand of his Companions." },
      { src: "tafsir", i: 7, text: "When they reached the Shawt area, `Abdullah bin Ubayy went back to Al-Madinah with a third of the army, claiming he was angry the Prophet did not listen to his advice." },
    ],
  },
  {
    id: "s-l33-9-b", story: "l33-9", title: "The Battle of the Trench (Al-Ahzab) — Quran 33:9-11", ayahs: [9],
    lines: [
      { src: "tafsir", i: 6, text: "(O Hudhayfah, get up and bring us news of the people.) When he called me by name, I had no choice but to get up." },
      { src: "tafsir", i: 7, text: "So I went, walking as if I were walking among pigeons, until I came to them." },
      { src: "tafsir", i: 8, text: "I saw Abu Sufyan warming his back by the fire, and I put an arrow in my bow, wanting to shoot it at him, then I remembered what the Messenger of Allah ﷺ said," },
      { src: "tafsir", i: 9, text: "(Do not alarm them.) If I shot the arrow, I would have hit him." },
    ],
  },
  {
    id: "s-l48-25-b", story: "l48-25", title: "The Road to Al-Hudaybiyah — Quran 48:25-26", ayahs: [26],
    lines: [
      { src: "tafsir", i: 5, text: "The she-camel of the Prophet sat down. The people tried their best to cause her to rise, but it was in vain." },
      { src: "tafsir", i: 6, text: "(Al-Qaswa' has not become stubborn, for stubbornness is not her habit, but she was stopped by Him Who stopped the elephant.)" },
      { src: "tafsir", i: 7, text: "The Prophet then rebuked the she-camel and she got up." },
      { src: "tafsir", i: 8, text: "The Prophet changed his direction, until he dismounted at the farthest end of Al-Hudaybiyyah." },
    ],
  },
  {
    id: "s-l9-25-b", story: "l9-25", title: "The Battle of Hunayn — Quran 9:25-26", ayahs: [26],
    lines: [
      { src: "tafsir", i: 8, text: "When a large crowd gathered around the Messenger of Allah ﷺ, he commanded them to fight in sincerity and took a handful of sand and threw it in the faces of the disbelievers, after supplicating to Allah," },
      { src: "tafsir", i: 9, text: "(O Allah! Fulfill Your promise to me!)" },
      { src: "tafsir", i: 10, text: "Then he threw that handful of sand which entered the eyes and mouth of all the disbelievers, thus distracting them from fighting, and they retreated in defeat." },
    ],
  },
  {
    id: "s-l9-118-b", story: "l9-118", title: "The Three Whose Case Was Deferred — Quran 9:118-119", ayahs: [118],
    lines: [
      { src: "tafsir", i: 7, text: "We remained in that condition for fifty nights." },
      { src: "tafsir", i: 9, text: "There I heard the voice of a man who had ascended the mountain of Sal` calling with his loudest voice, `O Ka`b bin Malik! Be happy (by receiving good tidings).'" },
      { src: "tafsir", i: 10, text: "I fell down in prostration before Allah, realizing that relief has come with His forgiveness for us." },
      { src: "tafsir", i: 11, text: "When I greeted Allah's Messenger ﷺ, his face was bright with joy." },
    ],
  },
  {
    id: "s-l17-1-b", story: "l17-1", title: "The Night Journey (Al-Isra) — Quran 17:1", ayahs: [1],
    lines: [
      { src: "tafsir", i: 5, text: "Then the Mi`raj was brought to him, which is a ladder with steps which one climbs up. So he went up on it to the first heaven, then he went up to the rest of the seven heavens." },
      { src: "tafsir", i: 6, text: "He saw Paradise and Hell, and Allah enjoined upon him fifty prayers, then reduced it to five, as an act of mercy and kindness towards His servants. In this is a strong indication of the greatness and virtue of the prayers." },
    ],
  },
  {
    id: "s-l26-61-b", story: "l26-61", title: "Musa and the Parting of the Sea — Quran 26:61-63", ayahs: [63],
    lines: [
      { src: "tafsir", i: 5, text: "At that point Allah commanded his Prophet Musa, peace be upon him, to strike the sea with his staff, so he struck it, and it parted, by the will of Allah." },
      { src: "tafsir", i: 6, text: "(And it parted, and each separate part became like huge mountain.) meaning, like mighty mountains." },
    ],
  },
  {
    id: "s-l3-123-c", story: "l3-123", title: "The Day of Badr — Quran 3:123-126", ayahs: [123],
    lines: [
      { src: "tafsir", i: 1, text: "The day of Badr is known as Yawm Al-Furqan (the Day of the Clarification), by which Allah gave victory and dominance to Islam and its people and disgraced and destroyed Shirk, even though the Muslims were few." },
      { src: "tafsir", i: 3, text: "The enemy army consisted of nine hundred to a thousand men, having enough shields and supplies, battle-ready horses and even various adornments." },
    ],
  },
  {
    id: "s-l3-121-c", story: "l3-121", title: "The March to Uhud — Quran 3:121-122", ayahs: [121],
    lines: [
      { src: "tafsir", i: 8, text: "The Messenger of Allah ﷺ marched until he reached the hillside in the area of Uhud, where they camped in the valley with Mount Uhud behind them." },
      { src: "tafsir", i: 9, text: "He appointed `Abdullah bin Jubayr, from Bani `Amr bin `Awf, to lead the archers who were fifty men." },
    ],
  },
  {
    id: "s-l8-9-b", story: "l8-9", title: "The Battle of Badr — Quran 8:9-10", ayahs: [9],
    lines: [
      { src: "tafsir", i: 9, text: "Allah made sending down the angels and informing you of this fact as glad tidings," },
      { src: "tafsir", i: 10, text: "(and that your hearts be at rest therewith.) Surely, Allah is able to give you (O Muslims) victory over your enemies, and victory only comes from Him, without need to send the angels," },
    ],
  },
  {
    id: "s-l3-123-d", story: "l3-123", title: "The Day of Badr — Quran 3:123-126", ayahs: [123],
    lines: [
      { src: "tafsir", i: 0, text: "And Allah has already made you victorious at Badr,meaning, during the battle of Badr, which occurred on a Friday, the seventeenth of Ramadan, in the second year of Hijrah." },
      { src: "tafsir", i: 6, text: "Badr is an area between Makkah and Al-Madinah and is known by the well that bears its name, which in turn was so named after Badr bin An-Narayn, the person who dug the well." },
    ],
  },
  {
    id: "s-l33-9-c", story: "l33-9", title: "The Battle of the Trench (Al-Ahzab) — Quran 33:9-11", ayahs: [11],
    lines: [
      { src: "tafsir", i: 0, text: "That was the year of Al-Khandaq, in Shawwal of the year 5 AH according to the well-known correct view." },
      { src: "tafsir", i: 3, text: "Then Allah sent an intensely cold wind with strong gusts against the Confederates, and they were left with no tents or anything else; they could not light any fires or do anything, and so they departed, disappointed and defeated," },
    ],
  },
  {
    id: "s-l26-61-c", story: "l26-61", title: "Musa and the Parting of the Sea — Quran 26:61-63", ayahs: [63],
    lines: [
      { src: "tafsir", i: 9, text: "(And We saved Musa and all those with him. Then We drowned the others.)" },
      { src: "tafsir", i: 10, text: "meaning: `We saved Musa and the Children of Israel and whoever followed their religion, and none of them were destroyed, but Fir`awn and his troops were drowned and not one of them remained alive, but was destroyed.'" },
    ],
  },
]

// TOO_LONG: 90 s-i keçən kəsiklər (Instagram Reels həddi) — rotasiyadan avtomatik çıxır.
// scripts/film/render.mjs --id s-… --print-plan --allow-long ölçür; CI-də də 90 s həddi yoxlanır (keçərsə yüklənmir).
// 2026-12-30 ölçü (oxu tempi 0.36 s/söz): s-l8-42 92.6 s, s-l3-152 96.3 s, s-l9-40 100.1 s, s-l48-25 101.3 s.
// YouTube həddi ayrıdır (≤ 60 s, server/youtube.js SHORT_MAX_MS): 2026-12-30-da 12 kəsik ≤ 58 s-ə qısaldıldı (yalnız bütöv sətirlər).
const TOO_LONG = new Set(['s-l8-42', 's-l3-152', 's-l9-40', 's-l48-25'])

const byId = (id) => CUTS.find((c) => c.id === id) || null
const storyOf = (c) => LQ.byId(c.story)
/** Rotasiyaya düşən kəsiklər: hekayəsi hold deyil (MAP_READY, sahib baxışı) və 90 s-dən uzun deyil. */
const live = () => CUTS.filter((c) => { const e = storyOf(c); return e && !e.hold && !TOO_LONG.has(c.id) })
/** film-queue.js üçün vahid element (server/films.js refOf: s + ayahs; link). */
function queueItem(c) {
  const e = storyOf(c); if (!e) return null
  const it = e.items[0]
  return { id: c.id, kind: 'map', story: c.story, s: it.s, ayahs: c.ayahs.slice(), theme: it.theme || e.theme, link: e.link || `/en/quran/${it.s}` }
}
/**
 * Render üçün tam element (scripts/film/films.mjs mapShortFilm): hekayənin mənbə məlumatı (təfsir/hədis ref + API) + kəsiyin sətirləri.
 * beats — hər sətrin xəritə beat indeksi (hekayənin bütün sətirləri sırasında).
 */
function entry(id) {
  const c = byId(id); if (!c) return null
  const e = storyOf(c); if (!e) return null
  const it = e.items[0], nT = e.items.reduce((n, x) => n + x.tafsir.lines.length, 0)
  const tl = c.lines.filter((l) => l.src === 'tafsir'), hl = c.lines.filter((l) => l.src === 'hadith')
  return {
    id: c.id, kind: 'story', short: true, story: c.story, title: String(c.title).split(' — ')[0], link: e.link || `/en/quran/${it.s}`,
    items: [{ s: it.s, ayahs: c.ayahs.slice(), theme: it.theme || e.theme, tafsir: { ref: it.tafsir.ref, api: it.tafsir.api, lines: tl.map((l) => l.text) } }],
    hadith: hl.length && e.hadith ? { ...e.hadith, lines: hl.map((l) => l.text) } : null,
    beats: [...tl.map((l) => l.i), ...hl.map((l) => nT + l.i)],
  }
}

module.exports = { CUTS, TOO_LONG, byId, live, queueItem, entry }
