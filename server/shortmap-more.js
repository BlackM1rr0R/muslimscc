'use strict'
// ═══════════════════════════════════════════════════════════════════════
// Yeni hekayələrin şaquli XƏRİTƏ Short kəsikləri — server/shortmap-queue.js CUTS sxemi ilə eyni.
// Hər sətir hekayənin (server/longfilm-queue.js, indeks `i`) SÖZBƏSÖZ surətidir (tests/unit/shortmap-more.test.js yoxlayır).
// Hələ rotasiyaya QOŞULMAYIB; xəritələr (scripts/film/maps/<story>.js) hazır olub id MAP_READY-ə yazılmayınca hekayə hold-dur.
// Müddətlər (≤ 58 s) təxminidir: longFilm().plan() — real tilavət seqmentləri + 0.36 s/söz diktor.
// Sıra: əvvəl hər hekayənin əsas kəsiyi, sonra "-b", "-c" (ardıcıl slotlarda eyni hekayə düşməsin).
// ═══════════════════════════════════════════════════════════════════════
const CUTS = [
  {
    id: "s-l106-1", story: "l106-1", title: "The Winter and Summer Caravans of Quraysh — Quran 106:1-4", ayahs: [2],
    lines: [
      { src: "tafsir", i: 0, text: "It has also been said that the meaning of this (Ilaf) is what they would gather during their journey in the winter to Yemen and in the summer to Ash-Sham through trade and other than that." },
      { src: "tafsir", i: 1, text: "Then they would return to their city in safety during their journeys due to the respect that the people had for them because they were the residents of Allah's sanctuary." },
    ],
  },
  {
    id: "s-l95-1", story: "l95-1", title: "The Fig, the Olive, Mount Sinai and Makkah — Quran 95:1-3", ayahs: [1,2,3],
    lines: [
      { src: "tafsir", i: 2, text: "Some of the Imams have said that these are three different places, and that Allah sent a Messenger to each of them from the Leading Messengers, who delivered the Great Codes of Law." },
      { src: "tafsir", i: 3, text: "The first place is that of the fig and the olive, which was Jerusalem, where Allah sent `Isa bin Maryam." },
    ],
  },
  {
    id: "s-l2-127", story: "l2-127", title: "Raising the Foundations of the Ka`bah — Quran 2:127", ayahs: [127],
    lines: [
      { src: "hadith", i: 3, text: "Abraham said, Allah has ordered me to build a house here,' pointing to a hillock higher than the land surrounding it.\"" },
      { src: "hadith", i: 4, text: "The Prophet (ﷺ) added, \"Then they raised the foundations of the House (i.e. the Ka`ba)." },
    ],
  },
  {
    id: "s-l22-27", story: "l22-27", title: "The Call to Hajj and the Road to Makkah — Quran 22:27", ayahs: [27],
    lines: [
      { src: "hadith", i: 0, text: "The Prophet (ﷺ) with his companions started from Medina after combing and oiling his hair and putting on two sheets of Ihram (upper body cover and waist cover)." },
      { src: "hadith", i: 3, text: "And when he reached Mecca on the 4th of Dhul-Hijja he performed the Tawaf round the Ka`ba and performed the Tawaf between Safa and Marwa." },
    ],
  },
  {
    id: "s-l2-199", story: "l2-199", title: "From `Arafat to Al-Muzdalifah — Quran 2:199", ayahs: [199],
    lines: [
      { src: "tafsir", i: 2, text: "Al-Bukhari reported that `A'ishah said, \"Quraysh and their allies, who used to be called Al-Hums, used to stay in Al-Muzdalifah while the rest of the Arabs would stand at `Arafat." },
      { src: "tafsir", i: 3, text: "When Islam came, Allah commanded His Prophet to stand at `Arafat and then proceed from there." },
    ],
  },
  {
    id: "s-l28-22", story: "l28-22", title: "Musa Travels to Madyan — Quran 28:22-23", ayahs: [22],
    lines: [
      { src: "tafsir", i: 0, text: "When the man told Musa about how Fir`awn and his chiefs were conspiring against him, he left Egypt on his own." },
      { src: "tafsir", i: 2, text: "(And when he went towards (the land of) Madyan,) means, he took a smooth and easy route -- and he rejoiced because of that." },
    ],
  },
  {
    id: "s-l37-139", story: "l37-139", title: "Yunus and the Laden Ship — Quran 37:139-146", ayahs: [139,140],
    lines: [
      { src: "tafsir", i: 0, text: "Yunus bin Matta, upon him be peace, was sent by Allah to the people of Nineveh, which was a town in the area of Mawsil in northern Iraq." },
      { src: "tafsir", i: 1, text: "He called them to Allah, but they rejected him and persisted in their disbelief." },
      { src: "tafsir", i: 2, text: "Yunus, meanwhile, went and traveled with some people on a ship, which was tossed about on the sea." },
    ],
  },
  {
    id: "s-l29-56", story: "l29-56", title: "The Migration to Abyssinia — Quran 29:56", ayahs: [56],
    lines: [
      { src: "hadith", i: 0, text: "We received the news of the departure of the Prophet (to Medina) while we were in Yemen." },
      { src: "hadith", i: 1, text: "So we went on board a ship but our ship took us away to An-Najashi (the Negus) in Ethiopia." },
      { src: "hadith", i: 2, text: "The Prophet (ﷺ) said, \"O you people of the ship! You will have (the reward of) two migrations" },
    ],
  },
  {
    id: "s-l72-1", story: "l72-1", title: "Listening to the Quran at Nakhlah — Quran 72:1", ayahs: [1],
    lines: [
      { src: "tafsir", i: 0, text: "Allah's Messenger ﷺ was heading with a group of his Companions towards the `Ukaz market." },
      { src: "tafsir", i: 2, text: "He was leading his Companions in the Fajr prayer." },
      { src: "tafsir", i: 3, text: "When the Jinns heard the recitation of the Qur'an, they stopped to listen to it," },
    ],
  },
  {
    id: "s-l34-18", story: "l34-18", title: "The Road of Saba' from Yemen to Syria — Quran 34:18", ayahs: [18],
    lines: [
      { src: "tafsir", i: 3, text: "It means they used to travel from Yemen to Syria via towns easy to be seen and connected to one another." },
      { src: "tafsir", i: 6, text: "(Travel in them safely both by night and day.) means, those who travel in them will be safe both by night and by day." },
    ],
  },
  {
    id: "s-l106-1-b", story: "l106-1", title: "The Winter and Summer Caravans of Quraysh — Quran 106:1-4", ayahs: [4],
    lines: [
      { src: "tafsir", i: 6, text: "(Who has fed them against hunger,) meaning, He is the Lord of the House and He is the One Who feeds them against hunger." },
      { src: "tafsir", i: 7, text: "(And has made them safe from fear.) meaning, He favors them with safety and gentleness, so they should single Him out for worship alone, without any partner." },
    ],
  },
  {
    id: "s-l95-1-b", story: "l95-1", title: "The Fig, the Olive, Mount Sinai and Makkah — Quran 95:1-3", ayahs: [1,2,3],
    lines: [
      { src: "tafsir", i: 2, text: "Some of the Imams have said that these are three different places, and that Allah sent a Messenger to each of them from the Leading Messengers, who delivered the Great Codes of Law." },
      { src: "tafsir", i: 4, text: "The second place is Mount Sinin, which is Mount Sinai where Allah spoke to Musa bin `Imran." },
    ],
  },
  {
    id: "s-l2-127-b", story: "l2-127", title: "Raising the Foundations of the Ka`bah — Quran 2:127", ayahs: [127],
    lines: [
      { src: "hadith", i: 1, text: "Abraham said, 'O Ishmael! Allah has given me an order.' Ishmael said, 'Do what your Lord has ordered you to do.'" },
      { src: "hadith", i: 2, text: "Abraham asked, 'Will you help me?' Ishmael said, 'I will help you.'" },
    ],
  },
  {
    id: "s-l22-27-b", story: "l22-27", title: "The Call to Hajj and the Road to Makkah — Quran 22:27", ayahs: [27],
    lines: [
      { src: "tafsir", i: 1, text: "(And proclaim to mankind the Hajj) meaning, `announce the pilgrimage to mankind and call them to perform pilgrimage to this House which We have commanded you to build.'" },
      { src: "tafsir", i: 2, text: "(they will come from every Fajj) means every route," },
    ],
  },
  {
    id: "s-l2-199-b", story: "l2-199", title: "From `Arafat to Al-Muzdalifah — Quran 2:199", ayahs: [199],
    lines: [
      { src: "tafsir", i: 4, text: "Imam Ahmad reported that Jubayr bin Mut`im said, \"My camel was lost and I went out in search of it on the day of `Arafah, and I saw the Prophet standing in `Arafat." },
      { src: "tafsir", i: 5, text: "I said to myself, `By Allah he is from the Hums." },
      { src: "tafsir", i: 6, text: "What has brought him here\"'" },
    ],
  },
  {
    id: "s-l28-22-b", story: "l28-22", title: "Musa Travels to Madyan — Quran 28:22-23", ayahs: [22],
    lines: [
      { src: "tafsir", i: 4, text: "(And when he arrived at the water (a well) of Madyan,) means, when he reached Madyan and went to drink from its water, for it had a well where shepherds used to water their flocks," },
      { src: "tafsir", i: 6, text: "When Musa, peace be upon him, saw them, he felt sorry for them and took pity on them." },
    ],
  },
  {
    id: "s-l37-139-b", story: "l37-139", title: "Yunus and the Laden Ship — Quran 37:139-146", ayahs: [141,142],
    lines: [
      { src: "tafsir", i: 3, text: "The people were afraid that they would drown, so they cast lots to choose a man whom they would throw overboard." },
      { src: "tafsir", i: 4, text: "The lot fell to Yunus, but they refused to throw him overboard." },
      { src: "tafsir", i: 5, text: "This happened a second and a third time." },
      { src: "tafsir", i: 6, text: "meaning, the draw went against him, so Yunus stood up, removed his garment and cast himself into the sea." },
    ],
  },
  {
    id: "s-l29-56-b", story: "l29-56", title: "The Migration to Abyssinia — Quran 29:56", ayahs: [56],
    lines: [
      { src: "tafsir", i: 1, text: "When things became too difficult for the believers in Makkah who were in a weak position and were oppressed, they left and migrated to Ethiopia, where they were able to practice their religion." },
      { src: "tafsir", i: 2, text: "The Muslims found Ethiopia the best place for guest;" },
      { src: "tafsir", i: 3, text: "where Ashamah, the Negus or king, may Allah have mercy on him, gave them refuge, helped them, supported them, and honored them in his land." },
    ],
  },
  {
    id: "s-l72-1-b", story: "l72-1", title: "Listening to the Quran at Nakhlah — Quran 72:1", ayahs: [1],
    lines: [
      { src: "hadith", i: 3, text: "Then they returned to their people and said, \"O our people! We have really heard a wonderful recital (Qur'an)." },
      { src: "hadith", i: 4, text: "It gives guidance to the right, and we have believed therein." },
      { src: "hadith", i: 5, text: "Then Allah revealed to His Prophet (Surat al- Jinn): 'Say: It has been revealed to me that a group (3 to 9) of Jinns listened (to the Qur'an).'" },
    ],
  },
  {
    id: "s-l34-18-b", story: "l34-18", title: "The Road of Saba' from Yemen to Syria — Quran 34:18", ayahs: [18],
    lines: [
      { src: "tafsir", i: 1, text: "When they traveled, they had no need to carry provisions or water with them;" },
      { src: "tafsir", i: 5, text: "(and We made the stages (of journey) between them easy) meaning, `We made it in a way that met the needs of the travelers.'" },
    ],
  },
  {
    id: "s-l95-1-c", story: "l95-1", title: "The Fig, the Olive, Mount Sinai and Makkah — Quran 95:1-3", ayahs: [1,2,3],
    lines: [
      { src: "tafsir", i: 0, text: "(By this city of security.) meaning Makkah." },
      { src: "tafsir", i: 1, text: "There is no difference of opinion about this." },
      { src: "tafsir", i: 6, text: "It is also the city in which Muhammad was sent." },
    ],
  },
  {
    id: "s-l22-27-c", story: "l22-27", title: "The Call to Hajj and the Road to Makkah — Quran 22:27", ayahs: [27],
    lines: [
      { src: "tafsir", i: 2, text: "(they will come from every Fajj) means every route," },
      { src: "tafsir", i: 3, text: "There is no one among the Muslims who does not long to see the Ka`bah and perform Tawaf, people come to this spot from every corner of the world." },
    ],
  },
  {
    id: "s-l2-199-c", story: "l2-199", title: "From `Arafat to Al-Muzdalifah — Quran 2:199", ayahs: [199],
    lines: [
      { src: "tafsir", i: 0, text: "This Ayah contains Allah's order to those who stand at `Arafat to also move on to Al-Muzdalifah, so that they remember Allah at Al-Mash`ar Al-Haram." },
      { src: "tafsir", i: 1, text: "Allah commands the Muslim to stand with the rest of the pilgrims at `Arafat, unlike Quraysh who (before Islam) used to remain in the sanctuary, near Al-Muzdalifah, saying that they are the people of Allah's Town and the servants of His House." },
    ],
  },
  {
    id: "s-l29-56-c", story: "l29-56", title: "The Migration to Abyssinia — Quran 29:56", ayahs: [56],
    lines: [
      { src: "tafsir", i: 0, text: "Allah commands His believing servants to migrate from a land in which they are not able to establish Islam, to the spacious earth of Allah where they can do so, by declaring Allah to be One and worshipping Him as He has commanded." },
      { src: "tafsir", i: 4, text: "Later, the Messenger of Allah ﷺ and his remaining Companions migrated to Al-Madinah, formerly known as Yathrib, may Allah protect it." },
    ],
  },
]

module.exports = CUTS
