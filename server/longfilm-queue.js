'use strict'
// ═══════════════════════════════════════════════════════════════════════
// GÜNLÜK UZUN FİLM növbəsi (YouTube, 16:9, 2–3+ dəq): "ayənin hekayəsi / İslam tarixi".
// Hər gün 1 film (Asia/Baku günü) — deterministik "qarışıq" rotasiya (bütün növbə bitmədən təkrar yoxdur).
// scripts/film (render.mjs --long) ilə render olunur (.github/workflows/longfilm-render.yml), MP4 + yan-fayl
// "films" buraxılışına, longfilm.yml ci-gate "longfilm"/"longfilm-meta" ilə serverə, server/youtube.js 20:00-da yükləyir.
//
// MƏTN QAYDALARI (sahib, qəti): heç bir AI/yeni dini mətn yoxdur. Diktorun oxuduğu HƏR sətir nəşrin SÖZBƏSÖZ
// parçasıdır və render anında yenidən yoxlanır (uyğunsuzluqda render dayanır):
//   • Tərcümə — Saheeh International (api.alquran.cloud en.sahih), hər ayə.
//   • Təfsir  — Ibn Kathir (Abridged) 169: api.quran.com/api/v4/tafsirs/169/by_ayah/<tafsir.key>
//   • Hədis   — yalnız Səhih əl-Buxari / Səhih Muslim, ingiliscə: fawazahmed0/hadith-api eng-bukhari / eng-muslim /<n>.json
// Sətirləri content-reviewer seçir və yoxlayır, sahib təsdiqləyir. Burada heç nə əl ilə yazılmır/dəyişdirilmir.
//
// Sxem (bir element):
//   { id: 'l3-123', title: 'The Battle of Badr — Quran 3:123-126', theme: 'desert', s: 3, ayahs: [123, 124],
//     tafsir: { key: '3:123', ref: 'Tafsir Ibn Kathir (Abridged), 3:123-126', lines: ['…'] },
//     hadith: { book: 'bukhari' | 'muslim', n: 3952, ref: 'Sahih al-Bukhari 3952', lines: ['…'] } | null, words: 300 }
// ═══════════════════════════════════════════════════════════════════════

// ── HEKAYƏ (story) elementləri — content-reviewer 2026-12-29 sözbəsöz yoxladı (scratchpad longfilm-queue.json, BİRƏBİR köçürülüb).
//    `facts` — rəyçinin öz xülasəsidir: EKRANDA HEÇ VAXT GÖSTƏRİLMİR (yalnız xoreoqrafiya yoxlaması üçün).
//    `hold: true` — sahib/rəyçi qərarına qədər rotasiyadan çıxarılıb.
const ENTRIES = [
  {
    "kind": "story",
    "id": "l8-5",
    "title": "The March to Badr — Quran 8:5-8",
    "theme": "desert",
    "s": 8,
    "ayahs": [
      5,
      6,
      7,
      8
    ],
    "tafsir": {
      "key": "8:5",
      "ref": "Tafsir Ibn Kathir (Abridged), 8:5-8",
      "lines": [
        "When the Messenger of Allah ﷺ heard that Abu Sufyan had left the Sham area (headed towards Makkah with Quraysh's caravan), he encouraged the Muslims to march forth to intercept them, saying,",
        "(This is the caravan of Quraysh carrying their property, so march forth to intercept it, Allah might make it as war spoils for you.)",
        "Abu Sufyan was cautiously gathering information on the latest news spying on travelers he met, out of fear for the caravan, especially upon entering the area of Hijaz (Western Arabia).",
        "He was anxious and hired Damdam bin `Amr Al-Ghifari to go to Makkah and mobilize the Quraysh to protect their caravan, informing them that Muhammad ﷺ had mobilized his Companions to intercept the caravan.",
        "Meanwhile, the Messenger of Allah ﷺ marched with his companions until he reached a valley called Dhafiran.",
        "When he left the valley, he camped and was informed that the Quraysh had marched to protect their caravan.",
        "The Messenger of Allah ﷺ consulted the people for advice and conveyed the news about Quraysh to them.",
        "The Messenger of Allah ﷺ feared that the Ansar might think that they are not obliged to support him except from his enemies who attack Al-Madinah, not to march with him to an enemy in other areas.",
        "When the Prophet said this, Sa`d bin Mu`adh asked him, `O Allah's Messenger! Is it us whom you meant' The Prophet answered in the positive.",
        "Therefore, march, O Allah's Messenger, for what Allah has commanded you.",
        "Verily, by He Who has sent you in Truth, if you decided to cross this sea (the Red Sea), we will follow you in it, and none among us would stay behind.",
        "The Messenger of Allah ﷺ was pleased with what Sa`d said and was encouraged by it.",
        "(March with the blessing of Allah and receive the good news. For Allah has indeed promised me one of the two camps (confiscating the caravan or defeating the Quraysh army)."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Caravan leaves Ash-Sham for Makkah",
        "src": "Abu Sufyan had left the Sham area (headed towards Makkah",
        "from": "tafsir 8:5"
      },
      {
        "fact": "Damdam rides to Makkah",
        "src": "Damdam bin `Amr went in a hurry to Makkah.",
        "from": "tafsir 8:5"
      },
      {
        "fact": "Muslims march to Dhafiran valley",
        "src": "marched with his companions until he reached a valley called Dhafiran",
        "from": "tafsir 8:5"
      },
      {
        "fact": "Quraysh march out",
        "src": "the Quraysh had marched to protect their caravan",
        "from": "tafsir 8:5"
      },
      {
        "fact": "Majority with him were Ansar",
        "src": "the majority of the people with him then were the Ansar",
        "from": "tafsir 8:5"
      }
    ],
    "words": 325
  },
  {
    "kind": "story",
    "id": "l8-42",
    "title": "The Positions at Badr — Quran 8:42",
    "theme": "desert",
    "s": 8,
    "ayahs": [
      42
    ],
    "tafsir": {
      "key": "8:42",
      "ref": "Tafsir Ibn Kathir (Abridged), 8:42",
      "lines": [
        "((And remember) when you (the Muslim army) were on the near side of the valley,) camping in the closest entrance of the valley towards Al-Madinah,",
        "(and they), the idolators, who were camped,",
        "(on the farther side), from Al-Madinah, towards Makkah.",
        "(and the caravan), that was under the command of Abu Sufyan, with the wealth that it contained,",
        "(on the ground lower than you), closer to the sea,",
        "In a Hadith, Ka`b bin Malik said, \"The Messenger of Allah ﷺ and the Muslims marched to intercept the Quraysh caravan, but Allah made them meet their (armed) enemy without appointment.\"",
        "Muhammad bin Ishaq said that Yazid bin Ruwman narrated to him that `Urwah bin Az-Zubayr said, \"Upon approaching Badr, the Messenger of Allah ﷺ sent `Ali bin Abi Talib, Sa`d bin Abi Waqqas, Az-Zubayr bin Al-`Awwam and several other Companions to spy the pagans.",
        "They captured two boys, a servant of Bani Sa`id bin Al-`As and a servant of Bani Al-Hajjaj, while they were bringing water for Quraysh.",
        "Tell me the news about Quraysh.) The two boys said, `They are behind this hill that you see, on the far side of the valley.'",
        "(How many camels do they slaughter every day) They said, `Nine or ten a day.'",
        "(They are between nine-hundred and a thousand.)",
        "The Messenger of Allah ﷺ said to the people,",
        "(This is Makkah! She has brought you her most precious sons (its chiefs)!)",
        "Had there been an appointed meeting set between you and them and you came to know of their superior numbers and your few forces, you would not have met them,",
        "Allah had decreed that He would bring glory to Islam and its people, while disgracing Shirk and its people.",
        "He made you meet your enemy in one area without appointment, so that He gives you victory over them.'"
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Muslims: near side of valley, toward Al-Madinah",
        "src": "camping in the closest entrance of the valley towards Al-Madinah",
        "from": "tafsir 8:42"
      },
      {
        "fact": "Quraysh: farther side, toward Makkah",
        "src": "(on the farther side), from Al-Madinah, towards Makkah",
        "from": "tafsir 8:42"
      },
      {
        "fact": "Caravan: lower ground, toward the sea",
        "src": "(on the ground lower than you), closer to the sea",
        "from": "tafsir 8:42"
      },
      {
        "fact": "Caravan led by Abu Sufyan",
        "src": "under the command of Abu Sufyan",
        "from": "tafsir 8:42"
      },
      {
        "fact": "Enemy behind the hill",
        "src": "They are behind this hill that you see, on the far side of the valley.",
        "from": "tafsir 8:42"
      },
      {
        "fact": "Enemy: 900 to 1000",
        "src": "They are between nine-hundred and a thousand.",
        "from": "tafsir 8:42"
      }
    ],
    "words": 303
  },
  {
    "kind": "story",
    "id": "l3-123",
    "title": "The Day of Badr — Quran 3:123-126",
    "theme": "desert",
    "s": 3,
    "ayahs": [
      123,
      124,
      125,
      126
    ],
    "tafsir": {
      "key": "3:123",
      "ref": "Tafsir Ibn Kathir (Abridged), 3:121-123",
      "lines": [
        "And Allah has already made you victorious at Badr,meaning, during the battle of Badr, which occurred on a Friday, the seventeenth of Ramadan, in the second year of Hijrah.",
        "The day of Badr is known as Yawm Al-Furqan (the Day of the Clarification), by which Allah gave victory and dominance to Islam and its people and disgraced and destroyed Shirk, even though the Muslims were few.",
        "The Muslims numbered three hundred and thirteen men, with two horses and seventy camels. The rest were foot soldiers without enough supplies for the battle.",
        "The enemy army consisted of nine hundred to a thousand men, having enough shields and supplies, battle-ready horses and even various adornments.",
        "However, Allah gave victory to His Messenger, supported His revelation, and illuminated success on the faces of the Prophet and his following.Allah also brought disgrace to Shaytan and his army.",
        "This Ayah reminds them that victory is only from Allah, not because of a large army and adequate supplies.",
        "Badr is an area between Makkah and Al-Madinah and is known by the well that bears its name, which in turn was so named after Badr bin An-Narayn, the person who dug the well."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3957,
      "ref": "Sahih al-Bukhari 3957",
      "lines": [
        "The companions of (the Prophet) Muhammad who took part in Badr, told me that their number was that of Saul's (i.e. Talut's) companions who crossed the river (of Jordan) with him and they were over three-hundred-and-ten men. By Allah, none crossed the river with him but a believer."
      ]
    },
    "facts": [
      {
        "fact": "17 Ramadan, 2 AH",
        "src": "on a Friday, the seventeenth of Ramadan, in the second year of Hijrah",
        "from": "tafsir 3:123"
      },
      {
        "fact": "Muslims: 313 men",
        "src": "The Muslims numbered three hundred and thirteen men",
        "from": "tafsir 3:123"
      },
      {
        "fact": "2 horses, 70 camels",
        "src": "with two horses and seventy camels",
        "from": "tafsir 3:123"
      },
      {
        "fact": "Enemy: 900 to 1000",
        "src": "The enemy army consisted of nine hundred to a thousand men",
        "from": "tafsir 3:123"
      },
      {
        "fact": "Badr: between Makkah and Al-Madinah, at a well",
        "src": "Badr is an area between Makkah and Al-Madinah and is known by the well that bears its name",
        "from": "tafsir 3:123"
      },
      {
        "fact": "Outcome: victory at Badr",
        "src": "Allah gave victory to His Messenger",
        "from": "tafsir 3:123"
      }
    ],
    "words": 244
  },
  {
    "kind": "story",
    "id": "l8-9",
    "title": "The Battle of Badr — Quran 8:9-10",
    "theme": "desert",
    "s": 8,
    "ayahs": [
      9,
      10
    ],
    "tafsir": {
      "key": "8:9",
      "ref": "Tafsir Ibn Kathir (Abridged), 8:9-10",
      "lines": [
        "Ibn Mas`ud said, \"I was a witness to something that Al-Miqdad bin Al-Aswad did, that I would like more than almost anything else to have been the one who did it.",
        "Al-Miqdad came to the Prophet while he was invoking Allah against the idolators and proclaimed, `We will not say as the people of Musa said, \"So go you and your Lord and fight you two.\" Rather, we will fight to your right, to your left, before you and behind you.'",
        "I saw the Prophet's face beaming with pleasure because of what Al-Miqdad said to him.\"",
        "Al-Bukhari next narrated from Ibn `Abbas that on the day of Badr, the Prophet said,",
        "(O Allah! I invoke You for Your covenant and promise (victory). O Allah! If You decide so (cause our defeat), You will not be worshipped.)",
        "Abu Bakr held the Prophet's hand and said, \"Enough.\"",
        "The Prophet went out proclaiming,",
        "(Their multitude will be put to flight, and they will show their backs.)",
        "`Ali bin Abi Talhah Al-Walibi reported that Ibn `Abbas said, \"Allah supported His Prophet and the believers with a thousand angels, five hundred under the leadership of Jibril on one side and five hundred under the leadership of Mika'il on another side.\"",
        "Allah made sending down the angels and informing you of this fact as glad tidings,",
        "(and that your hearts be at rest therewith.) Surely, Allah is able to give you (O Muslims) victory over your enemies, and victory only comes from Him, without need to send the angels,"
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3953,
      "ref": "Sahih al-Bukhari 3953",
      "lines": [
        "On the day of the battle of Badr, the Prophet (ﷺ) said, \"O Allah! I appeal to You (to fulfill) Your Covenant and Promise.",
        "Then Abu Bakr took hold of him by the hand and said, \"This is sufficient for you.\" The Prophet came out saying, \"Their multitude will be put to flight and they will show their backs"
      ]
    },
    "words": 312,
    "facts": [
      {
        "fact": "Battle: Badr",
        "src": "on the day of Badr",
        "from": "tafsir 8:9"
      },
      {
        "fact": "Angels: a thousand",
        "src": "with a thousand angels",
        "from": "tafsir 8:9"
      },
      {
        "fact": "Two sides of five hundred",
        "src": "five hundred under the leadership of Jibril on one side",
        "from": "tafsir 8:9"
      },
      {
        "fact": "Seventy of the enemy killed, seventy captured",
        "src": "The Muslims killed seventy (pagans) in that battle and captured another seventy.",
        "from": "tafsir 8:9"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l3-121",
    "title": "The March to Uhud — Quran 3:121-122",
    "theme": "mountains",
    "s": 3,
    "ayahs": [
      121,
      122
    ],
    "tafsir": {
      "key": "3:121",
      "ref": "Tafsir Ibn Kathir (Abridged), 3:121-123",
      "lines": [
        "The battle of Uhud occurred on a Saturday, in the month of Shawwal on the third year of Hijrah.",
        "The idolators suffered many casualties among their noble men at the battle of Badr.",
        "The caravan that Abu Sufyan led (before Badr) returned safely to Makkah, prompting the remaining Makkan leaders and the children of those who were killed at Badr to demand from Abu Sufyan to, \"Spend this money on fighting Muhammad!\"",
        "They gathered three thousand soldiers and marched until they camped near Uhud facing Al-Madinah.",
        "The Prophet then asked the Muslims for advice, if they should march to meet the disbelievers, or fortify themselves in Al-Madinah.",
        "However, some companions who did not attend the battle of Badr advised that the Muslims should go out to Uhud to meet the disbelievers.",
        "The Messenger of Allah ﷺ marched with a thousand of his Companions.",
        "When they reached the Shawt area, `Abdullah bin Ubayy went back to Al-Madinah with a third of the army, claiming he was angry the Prophet did not listen to his advice.",
        "The Messenger of Allah ﷺ marched until he reached the hillside in the area of Uhud, where they camped in the valley with Mount Uhud behind them.",
        "He appointed `Abdullah bin Jubayr, from Bani `Amr bin `Awf, to lead the archers who were fifty men.",
        "The Quraysh mobilized their forces of three thousand men with two hundred horsemen on each flank. They appointed Khalid bin Al-Walid to lead the right side of the horsemen and `Ikrimah Ibn Abi Jahl on the left side."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4051,
      "ref": "Sahih al-Bukhari 4051",
      "lines": [
        "This Verse: \"When two of your parties almost Decided to fall away...\" was revealed in our connection, i.e. Bani Salama and Bani Haritha and I would not have liked that, if it was not revealed, for Allah said:-- But Allah was their Protector"
      ]
    },
    "facts": [
      {
        "fact": "Shawwal, 3 AH",
        "src": "in the month of Shawwal on the third year of Hijrah",
        "from": "tafsir 3:121"
      },
      {
        "fact": "Quraysh: 3000, camped near Uhud facing Al-Madinah",
        "src": "They gathered three thousand soldiers and marched until they camped near Uhud facing Al-Madinah.",
        "from": "tafsir 3:121"
      },
      {
        "fact": "Muslims set out with 1000",
        "src": "marched with a thousand of his Companions",
        "from": "tafsir 3:121"
      },
      {
        "fact": "A third turns back at Ash-Shawt",
        "src": "When they reached the Shawt area, `Abdullah bin Ubayy went back to Al-Madinah with a third of the army",
        "from": "tafsir 3:121"
      },
      {
        "fact": "Camp: valley, Mount Uhud behind",
        "src": "camped in the valley with Mount Uhud behind them",
        "from": "tafsir 3:121"
      },
      {
        "fact": "Army: 700",
        "src": "his army was seven hundred men",
        "from": "tafsir 3:121"
      },
      {
        "fact": "50 archers under Abdullah bin Jubayr",
        "src": "to lead the archers who were fifty men",
        "from": "tafsir 3:121"
      },
      {
        "fact": "200 horsemen on each flank; Khalid on the right, Ikrimah on the left",
        "src": "with two hundred horsemen on each flank. They appointed Khalid bin Al-Walid to lead the right side of the horsemen and `Ikrimah Ibn Abi Jahl on the left side.",
        "from": "tafsir 3:121"
      }
    ],
    "words": 300
  },
  {
    "kind": "story",
    "id": "l3-152",
    "title": "The Archers at Uhud — Quran 3:152",
    "theme": "desert",
    "s": 3,
    "ayahs": [
      152
    ],
    "tafsir": {
      "key": "3:152",
      "ref": "Tafsir Ibn Kathir (Abridged), 3:152",
      "lines": [
        "This Ayah means, Allah gave them the upper hand to try and test you, O believers,",
        "(but surely, He forgave you), He forgave the error you committed, because, and Allah knows best, the idolators were many and well supplied, while Muslims had few men and few supplies.",
        "Muhammad bin Ishaq said that, `Abdullah bin Az-Zubayr narrated that Az-Zubayr bin Al-`Awwam said, \"By Allah!",
        "However, the archers went down the mount when the enemy gave flight from the battlefield, seeking to collect the booty.",
        "They uncovered our back lines to the horsemen of the disbelievers, who took the chance and attacked us from behind.",
        "Then a person shouted, `Muhammad has been killed.'",
        "As-Suddi said, \"When the disbelievers attacked Muslim lines during the battle of Uhud and defeated them, some Muslims ran away to Al-Madinah, while some of them went up Mount Uhud, to a rock and stood on it.",
        "On that, the Messenger of Allah ﷺ kept heralding, `Come to me, O servants of Allah! Come to me, O servants of Allah!'",
        "Al-Bukhari recorded that Qays bin Abi Hazim said, \"I saw Talhah's hand, it was paralyzed, because he shielded the Prophet with it.\""
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4043,
      "ref": "Sahih al-Bukhari 4043",
      "lines": [
        "We faced the pagans on that day (of the battle of Uhud) and the Prophet (ﷺ) placed a batch of archers (at a special place) and appointed `Abdullah (bin Jubair) as their commander and said,",
        "\"Do not leave this place; if you should see us conquering the enemy, do not leave this place, and if you should see them conquering us, do not (come to) help us,\"",
        "The Muslims started saying, \"The booty, the booty!\" `Abdullah bin Jubair said, \"The Prophet (ﷺ) had taken a firm promise from me not to leave this place.\" But his companions refused (to stay).",
        "Abu Sufyan ascended a high place and said, \"Is Muhammad present amongst the people?\" The Prophet (ﷺ) said, \"Do not answer him.\"",
        "On that, `Umar could not help saying, \"You are a liar, O enemy of Allah! Allah has kept what will make you unhappy.\"",
        "Abu Sufyan said, \"Superior may be Hubal!\" On that the Prophet said (to his companions), \"Reply to him.\" They asked, \"What may we say?\" He said, \"Say: Allah is More Elevated and More Majestic!\""
      ]
    },
    "words": 372,
    "facts": [
      {
        "fact": "Archers leave the mount",
        "src": "the archers went down the mount when the enemy gave flight from the battlefield",
        "from": "tafsir 3:152"
      },
      {
        "fact": "Horsemen attack from behind",
        "src": "attacked us from behind",
        "from": "tafsir 3:152"
      },
      {
        "fact": "Some go up Mount Uhud, some to Al-Madinah",
        "src": "some Muslims ran away to Al-Madinah, while some of them went up Mount Uhud",
        "from": "tafsir 3:152"
      },
      {
        "fact": "Archers commanded by Abdullah bin Jubair",
        "src": "appointed `Abdullah (bin Jubair) as their commander",
        "from": "hadith bukhari 4043"
      },
      {
        "fact": "Seventy casualties",
        "src": "they suffered seventy casualties",
        "from": "hadith bukhari 4043"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l33-9",
    "title": "The Battle of the Trench (Al-Ahzab) — Quran 33:9-11",
    "theme": "desert",
    "s": 33,
    "ayahs": [
      9,
      10,
      11
    ],
    "tafsir": {
      "key": "33:9",
      "ref": "Tafsir Ibn Kathir (Abridged), 33:9-10",
      "lines": [
        "That was the year of Al-Khandaq, in Shawwal of the year 5 AH according to the well-known correct view.",
        "In all they numbered nearly ten thousand.",
        "When the Messenger of Allah ﷺ heard that they had set out, he commanded the Muslims to dig a ditch (Khandaq) around Al-Madinah from the east. This was on the advice of Salman Al-Farisi, may Allah be pleased with him.",
        "Then Allah sent an intensely cold wind with strong gusts against the Confederates, and they were left with no tents or anything else; they could not light any fires or do anything, and so they departed, disappointed and defeated,",
        "Hudhayfah said to him: `Would you really have done that I was present with the Messenger of Allah ﷺ during (the campaign) against the Confederates on a very cold and windy night, and the Messenger of Allah ﷺ said:",
        "(Is there any man who will bring me news of the people He will be with me on the Day of Resurrection.) None of us answered him, and he repeated it a second and a third time.",
        "(O Hudhayfah, get up and bring us news of the people.) When he called me by name, I had no choice but to get up.",
        "So I went, walking as if I were walking among pigeons, until I came to them.",
        "I saw Abu Sufyan warming his back by the fire, and I put an arrow in my bow, wanting to shoot it at him, then I remembered what the Messenger of Allah ﷺ said,",
        "(Do not alarm them.) If I shot the arrow, I would have hit him.",
        "So I came back, again walking as if I were walking among pigeons, and I came to the Messenger of Allah ﷺ . After my returning I began to feel very cold.",
        "I told the Messenger of Allah ﷺ and he gave me to wear a spare cloak of his which he used to pray in."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4103,
      "ref": "Sahih al-Bukhari 4103",
      "lines": [
        "As regards the following Qur'anic Verse:-- \"When they came on you from above and from below you (from east and west of the valley) and when the eyes grew wild and the hearts reached up to the throats.....\" (33.10) That happened on the day of Al-Khandaq (i.e. Trench)"
      ]
    },
    "words": 374,
    "facts": [
      {
        "fact": "Shawwal, 5 AH",
        "src": "in Shawwal of the year 5 AH",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Confederates: nearly 10,000",
        "src": "In all they numbered nearly ten thousand.",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Ditch dug east of Al-Madinah",
        "src": "dig a ditch (Khandaq) around Al-Madinah from the east",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Enemy camp north of Al-Madinah, near Uhud",
        "src": "made camp to the north of Al-Madinah, near Uhud",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Muslims: nearly 3,000 (another report: 700)",
        "src": "who numbered nearly three thousand, or it was said that they numbered seven hundred",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Mount Sal` behind, ditch between",
        "src": "They had their backs towards (the mountain of) Sal` and were facing the enemy, and the ditch",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Siege of almost a month",
        "src": "for almost a month",
        "from": "tafsir 33:9"
      },
      {
        "fact": "Outcome: cold wind, Confederates depart",
        "src": "so they departed, disappointed and defeated",
        "from": "tafsir 33:9"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l9-40",
    "title": "The Cave during the Hijrah — Quran 9:40",
    "theme": "mountains",
    "s": 9,
    "ayahs": [
      40
    ],
    "tafsir": {
      "key": "9:40",
      "ref": "Tafsir Ibn Kathir (Abridged), 9:40",
      "lines": [
        "(If you help him not), if you do not support His Prophet , then it does not matter, for Allah will help, support, suffice and protect him, just as He did,",
        "(when the disbelievers drove him out, the second of the two;)",
        "During the year of the Hijrah, the idolators tried to kill, imprison or expel the Prophet , who escaped with his friend and Companion, Abu Bakr bin Abi Quhafah, to the cave of Thawr.",
        "They remained in the cave for three days so that the pagans who were sent in their pursuit, returned (to Makkah), and they proceed to Al-Madinah.",
        "While in the cave, Abu Bakr was afraid the pagans might discover them for fear that some harm might touch the Messenger ﷺ.",
        "The Prophet kept reassuring him and strengthening his resolve, saying,",
        "(O Abu Bakr! What do you think about two, with Allah as their third)",
        "(Then Allah sent down His Sakinah upon him) sent His aid and triumph to His Messenger , or they say it refers to Abu Bakr,",
        "(and strengthened him with forces which you saw not), the angels,",
        "(and made the word of those who disbelieved the lowermost, while the Word of Allah that became the uppermost;)",
        "(and Allah is All-Mighty), in His revenge and taking retribution, He is the Most Formidable and those who seek refuge with Him and take shelter by adhering to what He instructs are never made to suffer injustice,"
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3653,
      "ref": "Sahih al-Bukhari 3653",
      "lines": [
        "I said to the Prophet (ﷺ) while I was in the Cave. \"If any of them should look under his feet, he would see us.\" He said, \"O Abu Bakr! What do you think of two (persons) the third of whom is Allah?"
      ]
    },
    "words": 284,
    "facts": [
      {
        "fact": "From Makkah to the cave of Thawr",
        "src": "to the cave of Thawr",
        "from": "tafsir 9:40"
      },
      {
        "fact": "Two: the Prophet and Abu Bakr",
        "src": "with his friend and Companion, Abu Bakr bin Abi Quhafah",
        "from": "tafsir 9:40"
      },
      {
        "fact": "Three days in the cave",
        "src": "They remained in the cave for three days",
        "from": "tafsir 9:40"
      },
      {
        "fact": "Then on to Al-Madinah",
        "src": "they proceed to Al-Madinah",
        "from": "tafsir 9:40"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l48-25",
    "title": "The Road to Al-Hudaybiyah — Quran 48:25-26",
    "theme": "mountains",
    "s": 48,
    "ayahs": [
      25,
      26
    ],
    "tafsir": {
      "key": "48:25",
      "ref": "Tafsir Ibn Kathir (Abridged), 48:25-26",
      "lines": [
        "\"Allah's Messenger ﷺ set out at the time of Al-Hudaybiyyah with several hundred of his Companions.",
        "When he reached Dhul-Hulayfah, he had the sacrificial animals garlanded and marked and resumed the state of Ihram for `Umrah.",
        "When he arrived at a village called Al-Ashtat, his advance regiment came back and said, `The Quraysh have gathered their forces against you, including Al-Ahabish tribes. They are intent on fighting you, stopping you, and preventing you.'",
        "(Khalid bin Al-Walid is leading the cavalry of Quraysh forming the front of the army, so take the path on the right.)",
        "By Allah, Khalid did not perceive the arrival of the Muslims until the dust arising from the march of the Muslim army reached him, then he turned back hurriedly to inform the Quraysh.",
        "The she-camel of the Prophet sat down. The people tried their best to cause her to rise, but it was in vain.",
        "(Al-Qaswa' has not become stubborn, for stubbornness is not her habit, but she was stopped by Him Who stopped the elephant.)",
        "The Prophet then rebuked the she-camel and she got up.",
        "The Prophet changed his direction, until he dismounted at the farthest end of Al-Hudaybiyyah.",
        "There was a pit containing a little water which the people used in small amounts, and after a short time the people exhausted all its water and complained of thirst to Allah's Messenger ﷺ."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4154,
      "ref": "Sahih al-Bukhari 4154",
      "lines": [
        "On the day of Al-Hudaibiya, Allah's Messenger (ﷺ) said to us' \"You are the best people on the earth!\" We were 1400 then."
      ]
    },
    "facts": [
      {
        "fact": "Start of route: Dhul-Hulayfah",
        "src": "When he reached Dhul-Hulayfah",
        "from": "tafsir 48:25"
      },
      {
        "fact": "Scout report at Al-Ashtat",
        "src": "a village called Al-Ashtat",
        "from": "tafsir 48:25"
      },
      {
        "fact": "Khalid's cavalry at the front",
        "src": "Khalid bin Al-Walid is leading the cavalry of Quraysh",
        "from": "tafsir 48:25"
      },
      {
        "fact": "Route turns to the right",
        "src": "so take the path on the right",
        "from": "tafsir 48:25"
      },
      {
        "fact": "1400 companions",
        "src": "We were 1400 then.",
        "from": "hadith bukhari 4154"
      },
      {
        "fact": "Halt at the far end of Al-Hudaibiya, at a well",
        "src": "he dismounted at the farthest end of Al-Hudaybiyyah",
        "from": "tafsir 48:25"
      }
    ],
    "words": 252
  },
  {
    "kind": "story",
    "id": "l48-24",
    "title": "Restraint at Al-Hudaybiyah — Quran 48:24",
    "theme": "mountains",
    "s": 48,
    "ayahs": [
      24
    ],
    "tafsir": {
      "key": "48:24",
      "ref": "Tafsir Ibn Kathir (Abridged), 48:20-24",
      "lines": [
        "Allah the Exalted reminds His faithful servants of His favor when He restrained the hands of the idolators, and thereby, no harm touched the Muslims from the idolators.",
        "Allah restrained the hands of the believers and they did not fight the idolaters near Al-Masjid Al-Haram.",
        "Rather, Allah saved both parties from battle and brought forth a peace treaty that produced good results for the believers, in addition to, earning them the good end in this life and the Hereafter.",
        "We stated a Hadith from Salamah bin Al-Akwa` in which he narrated that when the Muslims brought forth those seventy idolator prisoners, they tied and paraded them before the Messenger of Allah ﷺ, who looked at them and said,",
        "(Release them, so that they earn the burden of starting hostilities and its infamy.)",
        "\"On the day of Hudaybiyyah, eighty armed men from Makkah went down the valley coming from Mount At-Tan`im to ambush",
        "The Messenger invoked Allah against them, and they were taken prisoners.\"",
        "The Messenger ﷺ pardoned them, and this Ayah was later on revealed,",
        "(And He it is Who has withheld their hands from you and your hands from them in the midst of Makkah, after He had made you victors over them.)",
        "Had Makkah's Disbelievers fought at Al-Hudaybiyyah, They would have retreated in Defeat",
        "Whenever faith and disbelief meet at any distinguishing juncture, Allah gives victory to faith over disbelief, raises high truth and destroys falsehood."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "80 armed men come from Mount At-Tan`im",
        "src": "eighty armed men from Makkah went down the valley coming from Mount At-Tan`im",
        "from": "tafsir 48:24"
      },
      {
        "fact": "Taken prisoner, then pardoned",
        "src": "they were taken prisoners",
        "from": "tafsir 48:24"
      },
      {
        "fact": "No fighting near Al-Masjid Al-Haram",
        "src": "they did not fight the idolaters near Al-Masjid Al-Haram",
        "from": "tafsir 48:24"
      },
      {
        "fact": "Outcome: peace treaty",
        "src": "brought forth a peace treaty",
        "from": "tafsir 48:24"
      }
    ],
    "words": 238
  },
  {
    "kind": "story",
    "id": "l9-25",
    "title": "The Battle of Hunayn — Quran 9:25-26",
    "theme": "mountains",
    "s": 9,
    "ayahs": [
      25,
      26
    ],
    "tafsir": {
      "key": "9:25",
      "ref": "Tafsir Ibn Kathir (Abridged), 9:25-27",
      "lines": [
        "The battle of Hunayn occurred after the victory of Makkah, in the month of Shawwal of the eighth year of Hijrah.",
        "News came to the Messenger of Allah ﷺ that the tribe of Hawazin were gathering their forces to fight him, under the command of Malik bin `Awf An-Nadri,",
        "The Messenger of Allah ﷺ marched to meet them with the army that he brought to conquer Makkah, ten thousand from the Muhajirin, the Ansar and various Arab tribes.",
        "The battle started in the early part of the morning, when the Huwazin forces, who were lying in ambush, descended on the valley when the Muslims entered.",
        "Muslims were suddenly struck by the ambush, the arrows descended on them and the swords struck them.",
        "The Messenger of Allah ﷺ remained firm in his position while riding his mule, Ash-Shahba'.",
        "The Prophet commanded his uncle Al-`Abbas, whose voice was rather loud, to call at the top of his voice, \"O Companions of the Samurah tree\" referring to the Muhajirin and Ansar who gave their pledge under the tree during the pledge of Ridwan, not to run away and retreat.",
        "Upon hearing that, those heralded started saying, \"Here we are! Here we are!\" Muslims started returning in the direction of the Messenger of Allah ﷺ.",
        "When a large crowd gathered around the Messenger of Allah ﷺ, he commanded them to fight in sincerity and took a handful of sand and threw it in the faces of the disbelievers, after supplicating to Allah,",
        "(O Allah! Fulfill Your promise to me!)",
        "Then he threw that handful of sand which entered the eyes and mouth of all the disbelievers, thus distracting them from fighting, and they retreated in defeat."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4317,
      "ref": "Sahih al-Bukhari 4317",
      "lines": [
        "But Allah's Messenger (ﷺ) did not flee. The people of Hawazin were good archers, and when we attacked them, they fled. But rushing towards the booty, we were confronted by the arrows (of the enemy).",
        "I saw the Prophet (ﷺ) riding his white mule while Abu Sufyan was holding its reins, and the Prophet (ﷺ) was saying \"I am the Prophet (ﷺ) undoubtedly.\""
      ]
    },
    "words": 345,
    "facts": [
      {
        "fact": "Shawwal, 8 AH, after Makkah",
        "src": "after the victory of Makkah, in the month of Shawwal of the eighth year of Hijrah",
        "from": "tafsir 9:25"
      },
      {
        "fact": "Muslims: 10,000 plus 2,000",
        "src": "ten thousand from the Muhajirin",
        "from": "tafsir 9:25"
      },
      {
        "fact": "Two thousand Tulaqa",
        "src": "the Tulaqa' numbering two thousand men",
        "from": "tafsir 9:25"
      },
      {
        "fact": "Battlefield: valley between Makkah and At-Ta'if",
        "src": "a valley between Makkah and At-Ta'if",
        "from": "tafsir 9:25"
      },
      {
        "fact": "Hawazin ambush, descend on the valley",
        "src": "who were lying in ambush, descended on the valley",
        "from": "tafsir 9:25"
      },
      {
        "fact": "Muslims retreat, then return",
        "src": "Muslims started returning in the direction of the Messenger of Allah",
        "from": "tafsir 9:25"
      },
      {
        "fact": "Outcome: enemy retreats",
        "src": "and they retreated in defeat",
        "from": "tafsir 9:25"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l9-117",
    "title": "The Hardship of Tabuk — Quran 9:117",
    "theme": "desert",
    "s": 9,
    "ayahs": [
      117
    ],
    "tafsir": {
      "key": "9:117",
      "ref": "Tafsir Ibn Kathir (Abridged), 9:117",
      "lines": [
        "Mujahid and several others said, \"This Ayah was revealed concerning the battle of Tabuk. They left for that battle during a period of distress. It was a year with little rain, intense heat and scarcity of supplies and water.\"",
        "Qatadah said, \"They went to Ash-Sham during the year of the battle of Tabuk at a time when the heat was intense. Allah knew how hard things were, and they suffered great hardship.",
        "We were told that two men used to divide a date between themselves. Some of them would take turns in sucking on a date and drinking water, then give it to another man to suck on. Allah forgave them and allowed them to come back from that battle.\"",
        "Ibn Jarir reported that `Abdullah bin `Abbas said that `Umar bin Al-Khattab was reminded of the battle of distress (Tabuk) and `Umar said, \"We went with the Messenger of Allah ﷺ in the intense heat for Tabuk.",
        "We camped at a place in which we were stricken so hard by thirst that we thought that our necks would be severed.",
        "Abu Bakr As-Siddiq said, `O Allah's Messenger! Allah, the Exalted and Most Honored, has always accepted your invocation, so invoke Allah for us.'",
        "The Prophet said,",
        "(Would you like me to do that) Abu Bakr said, `Yes.'",
        "The Prophet raised his hands and did not put them down until rain fell from the sky in abundance. It rained and then stopped raining for a while, then rained again, so they filled their containers.",
        "We went out to see where the rain reached and found that it did not rain beyond our camp.\"'",
        "(but He accepted their repentance.) He directed them to repent to their Lord and renew their firmness on His religion,",
        "(Certainly, He is unto them full of kindness, Most Merciful.)"
      ]
    },
    "hadith": null,
    "words": 302,
    "facts": [
      {
        "fact": "Expedition: Tabuk, toward Ash-Sham",
        "src": "They went to Ash-Sham during the year of the battle of Tabuk",
        "from": "tafsir 9:117"
      },
      {
        "fact": "Intense heat, little water",
        "src": "intense heat and scarcity of supplies and water",
        "from": "tafsir 9:117"
      },
      {
        "fact": "Rain did not fall beyond the camp",
        "src": "it did not rain beyond our camp",
        "from": "tafsir 9:117"
      }
    ],
    "hold": true
  },
  {
    "kind": "story",
    "id": "l9-118",
    "title": "The Three Whose Case Was Deferred — Quran 9:118-119",
    "theme": "desert",
    "s": 9,
    "ayahs": [
      118,
      119
    ],
    "tafsir": {
      "key": "9:118",
      "ref": "Tafsir Ibn Kathir (Abridged), 9:118-119",
      "lines": [
        "Ka`b bin Malik said, \"I did not remain behind Allah's Messenger ﷺ in any battle that he fought except the battle of Tabuk.",
        "When it was said that Allah's Messenger ﷺ had approached (Al-Madinah) all evil and false excuses abandoned my mind and I knew well that I could never come out of this problem by forging a false statement.",
        "Then I decided firmly to speak the truth.",
        "So when he had done all that (this time), those who failed to join the battle came and started offering (false) excuses and taking oaths before him.",
        "They were over eighty men.",
        "Allah's Messenger ﷺ accepted the excuses they expressed outwardly, asked for Allah's forgiveness for them and left the secrets of their hearts for Allah to judge.",
        "Allah's Messenger ﷺ forbade all the Muslims from talking to us, the three aforesaid persons, out of all those who remained behind for that battle.",
        "We remained in that condition for fifty nights.",
        "When I had finished the Fajr prayer on the fiftieth morning on the roof of one of our houses, while sitting in the condition in which Allah described (in the Qur'an): my very soul seemed straitened to me and even the earth seemed narrow to me for all its spaciousness.",
        "There I heard the voice of a man who had ascended the mountain of Sal` calling with his loudest voice, `O Ka`b bin Malik! Be happy (by receiving good tidings).'",
        "I fell down in prostration before Allah, realizing that relief has come with His forgiveness for us.",
        "When I greeted Allah's Messenger ﷺ, his face was bright with joy.",
        "(`Be happy with the best day you have ever seen since your mother gave birth to you.) I said to the Prophet, `Is this forgiveness from you or from Allah' He said,",
        "(No, it is from Allah).",
        "By Allah, I do not know of any Muslim, whom Allah has helped to tell the truth more than I.",
        "Therefore, the consequence of being truthful was better for them, for they gained forgiveness."
      ]
    },
    "hadith": null,
    "words": 339,
    "facts": [
      {
        "fact": "Expedition: Tabuk",
        "src": "except the battle of Tabuk",
        "from": "tafsir 9:118"
      },
      {
        "fact": "Ka`b remains behind in Al-Madinah",
        "src": "walked among the people (who remained behind)",
        "from": "tafsir 9:118"
      },
      {
        "fact": "Fifty nights",
        "src": "We remained in that condition for fifty nights.",
        "from": "tafsir 9:118"
      },
      {
        "fact": "Good news called from Mount Sal`",
        "src": "who had ascended the mountain of Sal`",
        "from": "tafsir 9:118"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l59-2",
    "title": "The Departure of Banu Nadir — Quran 59:2",
    "theme": "desert",
    "s": 59,
    "ayahs": [
      2
    ],
    "tafsir": {
      "key": "59:2",
      "ref": "Tafsir Ibn Kathir (Abridged), 59:1-5",
      "lines": [
        "Ibn `Abbas used to call this chapter, `Surah Bani An-Nadir.'",
        "When the Messenger of Allah ﷺ migrated to Al-Madinah, he made a peace treaty with the Jews stipulating that he would not fight them and they would not fight him.",
        "They soon betrayed the treaty that they made with Allah's Messenger ﷺ.",
        "The Prophet forced them to evacuate and abandon their fortified forts that Muslims did not think they would ever control.",
        "The Jews thought that their fortifications will save them from Allah's torment, but they did not help them against Allah in the least.",
        "Then, that which they did not expect came to them from Allah, and Allah's Messenger ﷺ forced them to leave Al-Madinah.",
        "Some of them went to Adhri`at in the area of Ash-Sham, which is the area of the grand Gathering and Resurrection, while others went to Khaybar.",
        "The Prophet allowed them to evacuate their forts and take whatever their camels could carry. They destroyed the property that they could not carry.",
        "(they demolished their own dwellings with their own hands and the hands of the believers Then take admonition, O you with eyes.)",
        "meaning, \"Contemplate the end of those who defied Allah's command, contradicted His Messenger and denied His Book.",
        "Bani An-Nadir sent a message to the Prophet asking him to come with thirty of his Companions to meet thirty of their rabbis half way, from either side.",
        "They said that the rabbis would listen to the Prophet and if they believe in him, the rest of Bani An-Nadir would believe.",
        "They intended to kill the Messenger , and Allah informed His Messenger of this plot before they could harm him."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4882,
      "ref": "Sahih al-Bukhari 4882",
      "lines": [
        "I said, \"(What about) Surat Al-Hashr?\" He replied, \"It was revealed in connection with Bani an-Nadir"
      ]
    },
    "words": 292,
    "facts": [
      {
        "fact": "Place: Al-Madinah",
        "src": "forced them to leave Al-Madinah",
        "from": "tafsir 59:2"
      },
      {
        "fact": "Fortified forts",
        "src": "abandon their fortified forts",
        "from": "tafsir 59:2"
      },
      {
        "fact": "Some go to Adhri`at (Ash-Sham), others to Khaybar",
        "src": "Some of them went to Adhri`at in the area of Ash-Sham",
        "from": "tafsir 59:2"
      },
      {
        "fact": "Others to Khaybar",
        "src": "while others went to Khaybar",
        "from": "tafsir 59:2"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l17-1",
    "title": "The Night Journey (Al-Isra) — Quran 17:1",
    "theme": "cosmos",
    "s": 17,
    "ayahs": [
      1
    ],
    "tafsir": {
      "key": "17:1",
      "ref": "Tafsir Ibn Kathir (Abridged), 17:1",
      "lines": [
        "Allah glorifies Himself, for His ability to do that which none but He can do, for there is no God but He and no Lord besides Him.",
        "(from Al-Masjid Al-Haram) means the Masjid in Makkah.",
        "(to Al-Masjid Al-Aqsa,) means the Sacred House which is in Jerusalem, the origin of the Prophets from the time of Ibrahim Al-Khalil.",
        "The truth is that the Prophet was taken on the Night Journey when he was awake, not in a dream, and he went from Makkah to Bayt Al-Maqdis riding on Al-Buraq.",
        "When he reached the door of the sanctuary, he tied up his animal by the door and entered, where he prayed two Rak`ahs to `greet the Masjid'.",
        "Then the Mi`raj was brought to him, which is a ladder with steps which one climbs up. So he went up on it to the first heaven, then he went up to the rest of the seven heavens.",
        "He saw Paradise and Hell, and Allah enjoined upon him fifty prayers, then reduced it to five, as an act of mercy and kindness towards His servants. In this is a strong indication of the greatness and virtue of the prayers.",
        "Then he came back down to Bayt Al-Maqdis, and the Prophets came down with him and he led them in prayer there when the time for prayer came.",
        "Then he came out of Bayt Al-Maqdis and rode on Al-Buraq back to Makkah in the darkness of the night."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4710,
      "ref": "Sahih al-Bukhari 4710",
      "lines": [
        "When the Quraish disbelieved me (concerning my night journey), I stood up in Al- Hijr (the unroofed portion of the Ka`ba) and Allah displayed Bait-ul-Maqdis before me, and I started to inform them (Quraish) about its signs while looking at it"
      ]
    },
    "words": 283,
    "facts": [
      {
        "fact": "Start: Al-Masjid Al-Haram, Makkah",
        "src": "means the Masjid in Makkah",
        "from": "tafsir 17:1"
      },
      {
        "fact": "Destination: Al-Aqsa, Jerusalem",
        "src": "means the Sacred House which is in Jerusalem",
        "from": "tafsir 17:1"
      },
      {
        "fact": "Return to Makkah by night",
        "src": "back to Makkah in the darkness of the night",
        "from": "tafsir 17:1"
      },
      {
        "fact": "Jerusalem displayed at Al-Hijr",
        "src": "I stood up in Al- Hijr",
        "from": "hadith bukhari 4710"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l26-61",
    "title": "Musa and the Parting of the Sea — Quran 26:61-63",
    "theme": "sea",
    "s": 26,
    "ayahs": [
      61,
      62,
      63
    ],
    "tafsir": {
      "key": "26:61",
      "ref": "Tafsir Ibn Kathir (Abridged), 26:60-68",
      "lines": [
        "More than one of the scholars of Tafsir said that Fir`awn set out with a huge group, a group containing the leaders and entire government of Egypt at that time, i.e., the decision-makers and influential figures, princes, ministers, nobles, leaders and soldiers.",
        "(So, they pursued them at sunrise.) means, they caught up with the Children of Israel at sunrise.",
        "This was because Fir`awn and his people caught up with them on the shores of the Red Sea, so the sea was ahead of them and Fir`awn and his troops were behind them.",
        "(Musa) said: \"Nay, verily with me is my Lord. He will guide me.\")",
        "meaning, `nothing of what you fear will happen to you, for Allah is the One Who commanded me to bring you here, and He does not go back on His promise.'",
        "At that point Allah commanded his Prophet Musa, peace be upon him, to strike the sea with his staff, so he struck it, and it parted, by the will of Allah.",
        "(And it parted, and each separate part became like huge mountain.) meaning, like mighty mountains.",
        "Ibn `Abbas said, \"The sea divided into twelve paths, one for each of the tribes.\"",
        "Allah sent the wind to the sea bed to make it solid like the land.",
        "(And We saved Musa and all those with him. Then We drowned the others.)",
        "meaning: `We saved Musa and the Children of Israel and whoever followed their religion, and none of them were destroyed, but Fir`awn and his troops were drowned and not one of them remained alive, but was destroyed.'"
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3397,
      "ref": "Sahih al-Bukhari 3397",
      "lines": [
        "When the Prophet (ﷺ) came to Medina, he found (the Jews) fasting on the day of 'Ashura' (i.e. 10th of Muharram). They used to say: \"This is a great day on which Allah saved Moses and drowned the folk of Pharaoh.",
        "Moses observed the fast on this day, as a sign of gratitude to Allah.\" The Prophet (ﷺ) said, \"I am closer to Moses than they.\" So, he observed the fast (on that day) and ordered the Muslims to fast on it"
      ]
    },
    "words": 345,
    "facts": [
      {
        "fact": "Pursuit reaches them at sunrise",
        "src": "they caught up with the Children of Israel at sunrise",
        "from": "tafsir 26:61"
      },
      {
        "fact": "Sea ahead, pursuers behind (Red Sea shore)",
        "src": "on the shores of the Red Sea, so the sea was ahead of them and Fir`awn and his troops were behind them",
        "from": "tafsir 26:61"
      },
      {
        "fact": "Sea parts",
        "src": "to strike the sea with his staff, so he struck it, and it parted",
        "from": "tafsir 26:61"
      },
      {
        "fact": "Twelve paths",
        "src": "The sea divided into twelve paths",
        "from": "tafsir 26:61"
      },
      {
        "fact": "Outcome: Musa's people saved, pursuers drowned",
        "src": "We saved Musa and the Children of Israel",
        "from": "tafsir 26:61"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l2-144",
    "title": "The Change of the Qiblah — Quran 2:144",
    "theme": "desert",
    "s": 2,
    "ayahs": [
      144
    ],
    "tafsir": {
      "key": "2:144",
      "ref": "Tafsir Ibn Kathir (Abridged), 2:144",
      "lines": [
        "`Ali bin Abu Talhah related that Ibn `Abbas narrated: The first abrogated part in the Qur'an was about the Qiblah.",
        "When Allah's Messenger ﷺ migrated to Al-Madinah, the majority of its people were Jews, and Allah commanded him to face Bayt Al-Maqdis.",
        "Allah's Messenger ﷺ faced it for ten and some months, but he liked to face the Qiblah of Ibrahim (Ka`bah in Makkah).",
        "He used to supplicate to Allah and look up to the sky (awaiting Allah's command).",
        "(Verily, We have seen the turning of your (Muhammad's) face towards the heaven)",
        "(turn your faces (in prayer) in that direction.)"
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4486,
      "ref": "Sahih al-Bukhari 4486",
      "lines": [
        "The Prophet (ﷺ) prayed facing Bait-ulMaqdis (i.e. Jerusalem) for sixteen or seventeen months but he wished that his Qibla would be the Ka`ba (at Mecca). (So Allah Revealed (2.144) and he offered `Asr prayers(in his Mosque facing Ka`ba at Mecca) and some people prayed with him.",
        "A man from among those who had prayed with him, went out and passed by some people offering prayer in another mosque, and they were in the state of bowing. He said, \"I, (swearing by Allah,) testify that I have prayed with the Prophet (ﷺ) facing Mecca.\" Hearing that, they turned their faces to the Ka`ba while they were still bowing.",
        "Some men had died before the Qibla was changed towards the Ka`ba. They had been killed and we did not know what to say about them (i.e. whether their prayers towards Jerusalem were accepted or not). So Allah revealed:-- \"And Allah would never make your faith (i.e. prayer) to be lost (i.e. your prayers offered (towards Jerusalem). Truly Allah is Full of Pity, Most Merciful towards mankind"
      ]
    },
    "words": 274,
    "facts": [
      {
        "fact": "Earlier Qiblah: Bayt Al-Maqdis",
        "src": "Allah commanded him to face Bayt Al-Maqdis",
        "from": "tafsir 2:144"
      },
      {
        "fact": "New Qiblah: the Ka`bah in Makkah",
        "src": "(Ka`bah in Makkah)",
        "from": "tafsir 2:144"
      },
      {
        "fact": "16 or 17 months",
        "src": "for sixteen or seventeen months",
        "from": "hadith bukhari 4486"
      },
      {
        "fact": "Worshippers turn while bowing",
        "src": "they turned their faces to the Ka`ba while they were still bowing",
        "from": "hadith bukhari 4486"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l110-1",
    "title": "The Conquest and Surah An-Nasr — Quran 110:1-3",
    "theme": "dawn",
    "s": 110,
    "ayahs": [
      1,
      2,
      3
    ],
    "tafsir": {
      "key": "110:1",
      "ref": "Tafsir Ibn Kathir (Abridged), 110:1-3",
      "lines": [
        "The meaning of Al-Fath here is the conquest of Makkah, and there is only one view concerning it.",
        "For indeed the different areas of the Arabs were waiting for the conquest of Makkah before they would accept Islam.",
        "So when Allah gave him victory over Makkah, they entered into the religion of Allah (Islam) in crowds.",
        "Thus, two years did not pass (after the conquest of Makkah) before the peninsula of the Arabs was laden with faith.",
        "Al-Bukhari recorded that `A'ishah said, \"The Messenger of Allah ﷺ used to say often in his bowing and prostrating,",
        "(Glory to You, O Allah, our Lord, and praise be to You. O Allah, forgive me.)",
        "He did this as his interpretation of the Qur'an (i.e., showing its implementation).\""
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4970,
      "ref": "Sahih al-Bukhari 4970",
      "lines": [
        "`Umar used to make me sit with the elderly men who had fought in the Battle of Badr. Some of them felt it (did not like that) and said to `Umar \"Why do you bring in this boy to sit with us while we have sons like him?\"",
        "`Umar replied, \"Because of what you know of his position (i.e. his religious knowledge.)\" One day `Umar called me and made me sit in the gathering of those people; and I think that he called me just to show them. (my religious knowledge).",
        "`Umar then asked them (in my presence). \"What do you say about the interpretation of the Statement of Allah: 'When comes Help of Allah (to you O, Muhammad against your enemies) and the conquest (of Mecca).' (110.1) Some of them said, \"We are ordered to praise Allah and ask for His forgiveness when Allah's Help and the conquest (of Mecca) comes to us.\" Some others kept quiet and did not say anything.",
        "On that, `Umar asked me, \"Do you say the same, O Ibn `Abbas?\" I replied, \"No.\" He said, 'What do you say then?\" I replied, \"That is the sign of the death of Allah's Messenger (ﷺ) which Allah informed him of.",
        "On that `Umar said, \"I do not know anything about it other than what you have said"
      ]
    },
    "words": 346,
    "facts": [
      {
        "fact": "Event: conquest of Makkah",
        "src": "The meaning of Al-Fath here is the conquest of Makkah",
        "from": "tafsir 110:1"
      },
      {
        "fact": "Arab tribes then enter Islam",
        "src": "they entered into the religion of Allah (Islam) in crowds",
        "from": "tafsir 110:1"
      },
      {
        "fact": "Within two years, across the peninsula",
        "src": "two years did not pass (after the conquest of Makkah)",
        "from": "tafsir 110:1"
      }
    ]
  },
  {
    "kind": "story",
    "id": "l30-2",
    "title": "The Romans and the Persians — Quran 30:2-5",
    "theme": "sea",
    "s": 30,
    "ayahs": [
      2,
      3,
      4,
      5
    ],
    "tafsir": {
      "key": "30:2",
      "ref": "Tafsir Ibn Kathir (Abridged), 30:1-7",
      "lines": [
        "These Ayat were revealed about the victory of Sabur, the king of Persia, over Ash-Sham (Greater Syria), the adjoining partisan states of the Arabian Peninsula, and the outlying regions of the land of the Romans.",
        "Heraclius, the emperor of the Romans, was forced to flee to Constantinople where he was besieged for a lengthy period. Then Heraclius regained the upper hand.",
        "He said, \"The idolators wanted the Persians to prevail over the Romans, because they were idol worshippers, and the Muslims wanted the Romans to prevail over the Persians, because they were People of the Book.",
        "This was mentioned to Abu Bakr, who mentioned it to the Messenger of Allah ﷺ.",
        "(They will certainly prevail.) Abu Bakr mentioned this to the idolators, and they said, \"Set a time limit for that, and if we prevail, we will get such and such; and if you prevail, you will get such and such.\"",
        "So he set a limit of five years, and they (the Romans) did not prevail.",
        "Sa`id bin Jubayr said: \"Bid` means less than ten.\"",
        "(Alif Lam Mim. The Romans have been defeated. In the nearest land, and they, after their defeat, will be victorious.",
        "In Bid`i years. The decision of the matter, before and after is only with Allah. And on that day, the believers will rejoice -- with the help of Allah. He helps whom He wills, and He is the All-Mighty, the Most Merciful.)"
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Persia advances over Ash-Sham",
        "src": "the victory of Sabur, the king of Persia, over Ash-Sham (Greater Syria)",
        "from": "tafsir 30:2"
      },
      {
        "fact": "Heraclius besieged in Constantinople",
        "src": "forced to flee to Constantinople where he was besieged",
        "from": "tafsir 30:2"
      },
      {
        "fact": "Romans regain the upper hand",
        "src": "Then Heraclius regained the upper hand.",
        "from": "tafsir 30:2"
      },
      {
        "fact": "Within less than ten years",
        "src": "means less than ten",
        "from": "tafsir 30:2"
      }
    ],
    "words": 237
  },
  {
    "kind": "story",
    "id": "l11-44",
    "title": "The Ark Comes to Rest on Al-Judi — Quran 11:44",
    "theme": "water",
    "s": 11,
    "ayahs": [
      44
    ],
    "tafsir": {
      "key": "11:44",
      "ref": "Tafsir Ibn Kathir (Abridged), 11:44",
      "lines": [
        "Allah, the Exalted, informs that when the people of the earth were all drowned, except for the people on the ship, He commanded the earth to swallow its water, which had sprang from it and gathered upon it.",
        "Then He commanded the sky to cease raining.",
        "(And the water was made to subside) This means that it (the water) began to decrease.",
        "(and the decree was fulfilled.) This means that all of those who disbelieved in Allah were removed from the people of the earth. Not a single one of them remained upon the earth.",
        "(And it (the ship) rested) This is referring to the ship and those who were in it.",
        "Mujahid said, \"Judi is a mountain in Al-Jazirah (Northwest Mesopotamia) where the mountains sought to tower above each other on the day of the drowning. On that day of destruction, all the mountains sought to be higher (to avoid being overcome by the water). However, this mountain (Judi) humbled itself for Allah, the Mighty and Sublime, and therefore it was not drowned.",
        "This is why Nuh's ship anchored upon it.\"",
        "Qatadah said, \"The ship rested upon it (Mount Judi) for a month before they (the people) came down from it.",
        "Qatadah also said, \"Allah made Nuh's ship remain on Mount Judi in the land of Al-Jazirah, as a lesson and a sign.\"",
        "(and it was said: \"Away with the people who are wrongdoing!\") means destruction and loss for them."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "The ship rests on Mount Judi",
        "src": "(on (Mount) Judi.)",
        "from": "tafsir 11:44"
      },
      {
        "fact": "Judi: in Al-Jazirah (Northwest Mesopotamia)",
        "src": "Judi is a mountain in Al-Jazirah (Northwest Mesopotamia)",
        "from": "tafsir 11:44"
      },
      {
        "fact": "A month on the mountain",
        "src": "for a month before they (the people) came down from it",
        "from": "tafsir 11:44"
      }
    ],
    "words": 241,
    "hold": true
  },
  // ── Yeni hekayələr (2026-12-30): mənbədən sözbəsöz yoxlanıb; xəritələri hələ yoxdur (MAP_READY-də deyil → rotasiyaya düşmür).
  {
    "kind": "story",
    "id": "l106-1",
    "title": "The Winter and Summer Caravans of Quraysh — Quran 106:1-4",
    "theme": "desert",
    "s": 106,
    "ayahs": [
      1,
      2,
      3,
      4
    ],
    "tafsir": {
      "key": "106:1",
      "ref": "Tafsir Ibn Kathir (Abridged), 106:1-4",
      "lines": [
        "It has also been said that the meaning of this (Ilaf) is what they would gather during their journey in the winter to Yemen and in the summer to Ash-Sham through trade and other than that.",
        "Then they would return to their city in safety during their journeys due to the respect that the people had for them because they were the residents of Allah's sanctuary.",
        "Therefore, whoever knew them would honor them.",
        "Even those who came to them and traveled with them, would be safe because of them.",
        "This was their situation during their journeys and travels during their winter and summer.",
        "(So, let them worship the Lord of this House.) meaning, then let them single Him out for worship, just as He has given them a safe sanctuary and a Sacred House.",
        "(Who has fed them against hunger,) meaning, He is the Lord of the House and He is the One Who feeds them against hunger.",
        "(And has made them safe from fear.) meaning, He favors them with safety and gentleness, so they should single Him out for worship alone, without any partner."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Winter journey to Yemen, summer to Ash-Sham (reported view)",
        "src": "journey in the winter to Yemen and in the summer to Ash-Sham",
        "from": "tafsir 106:1"
      },
      {
        "fact": "They return to their city in safety",
        "src": "return to their city in safety",
        "from": "tafsir 106:1"
      },
      {
        "fact": "They live at the sanctuary and the House",
        "src": "a safe sanctuary and a Sacred House",
        "from": "tafsir 106:1"
      }
    ],
    "words": 228
  },
  {
    "kind": "story",
    "id": "l95-1",
    "shortsOnly": true,
    "title": "The Fig, the Olive, Mount Sinai and Makkah — Quran 95:1-3",
    "theme": "mountains",
    "s": 95,
    "ayahs": [
      1,
      2,
      3
    ],
    "tafsir": {
      "key": "95:1",
      "ref": "Tafsir Ibn Kathir (Abridged), 95:1-8",
      "lines": [
        "(By this city of security.) meaning Makkah.",
        "There is no difference of opinion about this.",
        "Mujahid said, \"It is this fig that you have.\"",
        "Mujahid and `Ikrimah said, \"It is this olive which you press (to extract the oil).\"",
        "Some of the Imams have said that these are three different places, and that Allah sent a Messenger to each of them from the Leading Messengers, who delivered the Great Codes of Law.",
        "The first place is that of the fig and the olive, which was Jerusalem, where Allah sent `Isa bin Maryam.",
        "The second place is Mount Sinin, which is Mount Sinai where Allah spoke to Musa bin `Imran.",
        "The third place is Makkah, and it is the city of security where whoever enters is safe.",
        "It is also the city in which Muhammad was sent."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "City of security is Makkah",
        "src": "meaning Makkah",
        "from": "tafsir 95:1"
      },
      {
        "fact": "Three places (view of some Imams)",
        "src": "Some of the Imams have said that these are three different places",
        "from": "tafsir 95:1"
      },
      {
        "fact": "Fig and olive: Jerusalem",
        "src": "fig and the olive, which was Jerusalem",
        "from": "tafsir 95:1"
      },
      {
        "fact": "Mount Sinai",
        "src": "Mount Sinin, which is Mount Sinai",
        "from": "tafsir 95:1"
      }
    ],
    "words": 152
  },

  {
    "kind": "story",
    "id": "l14-37",
    "title": "Hajar and Isma`il in the Valley of Makkah — Quran 14:37",
    "theme": "desert",
    "s": 14,
    "ayahs": [
      37
    ],
    "tafsir": {
      "key": "14:37",
      "ref": "Tafsir Ibn Kathir (Abridged), 14:37",
      "lines": [
        "Allah accepted Ibrahim's supplication,",
        "This only indicates Allah's compassion, kindness, mercy and blessing, in that there are no fruit producing trees in the Sacred City, Makkah, yet all kinds of fruits are being brought to it from all around;"
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3364,
      "ref": "Sahih al-Bukhari 3364",
      "lines": [
        "The first lady to use a girdle was the mother of Ishmael.",
        "Abraham brought her and her son Ishmael while she was suckling him, to a place near the Ka`ba under a tree on the spot of Zamzam, at the highest place in the mosque.",
        "During those days there was nobody in Mecca, nor was there any water So he made them sit over there and placed near them a leather bag containing some dates, and a small water-skin containing some water, and set out homeward.",
        "Ishmael's mother followed him saying, \"O Abraham! Where are you going, leaving us in this valley where there is no person whose company we may enjoy, nor is there anything (to enjoy)?\"",
        "Then she asked him, \"Has Allah ordered you to do so?\" He said, \"Yes.\" She said, \"Then He will not neglect us,\" and returned while Abraham proceeded onwards,",
        "When the water in the water-skin had all been used up, she became thirsty and her child also became thirsty.",
        "She started looking at him (i.e. Ishmael) tossing in agony; She left him, for she could not endure looking at him, and found that the mountain of Safa was the nearest mountain to her on that land.",
        "Then she descended from Safa and when she reached the valley, she tucked up her robe and ran in the valley like a person in distress and trouble, till she crossed the valley and reached the Marwa mountain",
        "And behold! She saw an angel at the place of Zamzam, digging the earth with his heel (or his wing), till water flowed from that place.",
        "She lived in that way till some people from the tribe of Jurhum or a family from Jurhum passed by her and her child, as they (i.e. the Jurhum people) were coming through the way of Kada'.",
        "They landed in the lower part of Mecca where they saw a bird that had the habit of flying around water and not leaving it.",
        "They said, 'This bird must be flying around water, though we know that there is no water in this valley.'",
        "They sent one or two messengers who discovered the source of water, and returned to inform them of the water.",
        "They asked her, 'Do you allow us to stay with you?\" She replied, 'Yes, but you will have no right to possess the water.'",
        "They agreed to that.\"",
        "So, they settled there, and later on they sent for their families who came and settled with them so that some families became permanent residents there."
      ]
    },
    "facts": [
      {
        "fact": "Ibrahim brings them to a place near the Ka`ba, on the spot of Zamzam",
        "src": "to a place near the Ka`ba under a tree on the spot of Zamzam",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "Safa the nearest mountain",
        "src": "the mountain of Safa was the nearest mountain",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "Across the valley to Marwa",
        "src": "crossed the valley and reached the Marwa mountain",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "Water flows at Zamzam",
        "src": "at the place of Zamzam",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "Jurhum arrive by the way of Kada'",
        "src": "coming through the way of Kada'",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "They camp in the lower part of Mecca",
        "src": "the lower part of Mecca",
        "from": "hadith bukhari 3364"
      }
    ],
    "words": 507
  },

  {
    "kind": "story",
    "id": "l2-127",
    "shortsOnly": true,
    "title": "Raising the Foundations of the Ka`bah — Quran 2:127",
    "theme": "desert",
    "s": 2,
    "ayahs": [
      127
    ],
    "tafsir": {
      "key": "2:127",
      "ref": "Tafsir Ibn Kathir (Abridged), 2:126-128",
      "lines": [
        "The Prophets Ibrahim and Isma`il were performing a good deed, yet they asked Allah to accept this good deed from them."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3364,
      "ref": "Sahih al-Bukhari 3364",
      "lines": [
        "Then Abraham stayed away from them for a period as long as Allah wished, and called on them afterwards.",
        "He saw Ishmael under a tree near Zamzam, sharpening his arrows.",
        "Abraham said, 'O Ishmael! Allah has given me an order.' Ishmael said, 'Do what your Lord has ordered you to do.'",
        "Abraham asked, 'Will you help me?' Ishmael said, 'I will help you.'",
        "Abraham said, Allah has ordered me to build a house here,' pointing to a hillock higher than the land surrounding it.\"",
        "The Prophet (ﷺ) added, \"Then they raised the foundations of the House (i.e. the Ka`ba).",
        "Ishmael brought the stones and Abraham was building, and when the walls became high, Ishmael brought this stone and put it for Abraham who stood over it and carried on building, while Ishmael was handing him the stones,",
        "and both of them were saying, 'O our Lord! Accept (this service) from us, Verily, You are the All-Hearing, the All-Knowing.'"
      ]
    },
    "facts": [
      {
        "fact": "Isma`il near Zamzam",
        "src": "under a tree near Zamzam",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "A hillock higher than the land around it",
        "src": "a hillock higher than the land surrounding it",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "The foundations of the House are raised",
        "src": "they raised the foundations of the House",
        "from": "hadith bukhari 3364"
      },
      {
        "fact": "The House is the Ka`bah",
        "src": "the House (i.e. the Ka`ba)",
        "from": "hadith bukhari 3364"
      }
    ],
    "words": 208
  },

  {
    "kind": "story",
    "id": "l2-158",
    "title": "As-Safa and Al-Marwah — Quran 2:158",
    "theme": "mountains",
    "s": 2,
    "ayahs": [
      158
    ],
    "tafsir": {
      "key": "2:158",
      "ref": "Tafsir Ibn Kathir (Abridged), 2:158",
      "lines": [
        "`A'ishah then said, \" Allah's Messenger ﷺ has made it the Sunnah to perform Tawaf between them (As-Safa and Al-Marwah), and thus, no one should abandon performing Tawaf between them.\"",
        "Earlier we mentioned the Hadith by Ibn `Abbas that the origin of Tawaf comes from the Tawaf of Hajar (Prophet Ibrahim's wife), between As-Safa and Al-Marwah seeking water for her son (Isma`il) Ibrahim had left them in Makkah, where there was no habitation for her.",
        "When Hajar feared that her son would die, she stood up and begged Allah for His help and kept going back and forth in that blessed area between As-Safa and Al-Marwah.",
        "She was humble, fearful, frightened and meek before Allah.",
        "Allah answered her prayers, relieved her of her loneliness, ended her dilemma and made the well of Zamzam bring forth its water for her,",
        "Therefore, whoever performs Sa`i between As-Safa and Al-Marwah should remember his meekness, humbleness and need for Allah to guide his heart, lead his affairs to success and forgive his sins.",
        "He should also want Allah to eliminate his shortcomings and errors and to guide him to the straight path.",
        "He should ask Allah to keep him firm on this path until he meets death, and to change his situation from that of sin and errors to that of perfection and being forgiven, --- the same providence which was provided to Hajar."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Between As-Safa and Al-Marwah",
        "src": "between As-Safa and Al-Marwah",
        "from": "tafsir 2:158"
      },
      {
        "fact": "In Makkah, no habitation",
        "src": "left them in Makkah",
        "from": "tafsir 2:158"
      },
      {
        "fact": "The well of Zamzam",
        "src": "the well of Zamzam",
        "from": "tafsir 2:158"
      }
    ],
    "words": 269
  },

  {
    "kind": "story",
    "id": "l22-27",
    "title": "The Call to Hajj and the Road to Makkah — Quran 22:27",
    "theme": "desert",
    "s": 22,
    "ayahs": [
      27
    ],
    "tafsir": {
      "key": "22:27",
      "ref": "Tafsir Ibn Kathir (Abridged), 22:26-27",
      "lines": [
        "Allah tells us that He showed Ibrahim the site of the `Atiq House, i.e., He guided him to it, entrusted it to him and granted him permission to build it.",
        "(And proclaim to mankind the Hajj) meaning, `announce the pilgrimage to mankind and call them to perform pilgrimage to this House which We have commanded you to build.'",
        "(they will come from every Fajj) means every route,",
        "There is no one among the Muslims who does not long to see the Ka`bah and perform Tawaf, people come to this spot from every corner of the world."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 1545,
      "ref": "Sahih al-Bukhari 1545",
      "lines": [
        "The Prophet (ﷺ) with his companions started from Medina after combing and oiling his hair and putting on two sheets of Ihram (upper body cover and waist cover).",
        "And so in the early morning, the Prophet (ﷺ) mounted his Mount while in Dhul-Hulaifa and set out till they reached Baida', where he and his companions recited Talbiya, and then they did the ceremony of Taqlid (which means to put the colored garlands around the necks of the Budn (camels for sacrifice).",
        "And all that happened on the 25th of Dhul-Qa'da.",
        "And when he reached Mecca on the 4th of Dhul-Hijja he performed the Tawaf round the Ka`ba and performed the Tawaf between Safa and Marwa.",
        "And as he had a Badana and had garlanded it, he did not finish his Ihram.",
        "He proceeded towards the highest places of Mecca near Al-Hajun and he was assuming the Ihram for Hajj and did not go near the Ka`ba after he performed Tawaf (round it) till he returned from `Arafat."
      ]
    },
    "facts": [
      {
        "fact": "Sets out from Medina",
        "src": "started from Medina",
        "from": "hadith bukhari 1545"
      },
      {
        "fact": "Dhul-Hulaifa then Baida'",
        "src": "in Dhul-Hulaifa and set out till they reached Baida'",
        "from": "hadith bukhari 1545"
      },
      {
        "fact": "Reaches Mecca on 4 Dhul-Hijja",
        "src": "reached Mecca on the 4th of Dhul-Hijja",
        "from": "hadith bukhari 1545"
      },
      {
        "fact": "Al-Hajun, highest places of Mecca",
        "src": "near Al-Hajun",
        "from": "hadith bukhari 1545"
      },
      {
        "fact": "Returns from `Arafat",
        "src": "returned from `Arafat",
        "from": "hadith bukhari 1545"
      }
    ],
    "words": 291
  },

  {
    "kind": "story",
    "id": "l2-199",
    "shortsOnly": true,
    "title": "From `Arafat to Al-Muzdalifah — Quran 2:199",
    "theme": "mountains",
    "s": 2,
    "ayahs": [
      199
    ],
    "tafsir": {
      "key": "2:199",
      "ref": "Tafsir Ibn Kathir (Abridged), 2:199",
      "lines": [
        "This Ayah contains Allah's order to those who stand at `Arafat to also move on to Al-Muzdalifah, so that they remember Allah at Al-Mash`ar Al-Haram.",
        "Allah commands the Muslim to stand with the rest of the pilgrims at `Arafat, unlike Quraysh who (before Islam) used to remain in the sanctuary, near Al-Muzdalifah, saying that they are the people of Allah's Town and the servants of His House.",
        "Al-Bukhari reported that `A'ishah said, \"Quraysh and their allies, who used to be called Al-Hums, used to stay in Al-Muzdalifah while the rest of the Arabs would stand at `Arafat.",
        "When Islam came, Allah commanded His Prophet to stand at `Arafat and then proceed from there.",
        "Imam Ahmad reported that Jubayr bin Mut`im said, \"My camel was lost and I went out in search of it on the day of `Arafah, and I saw the Prophet standing in `Arafat.",
        "I said to myself, `By Allah he is from the Hums.",
        "What has brought him here\"'",
        "This Hadith is also reported in the Sahihayn.",
        "Allah frequently orders remembrance of Him after acts of worship are finished."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "From `Arafat to Al-Muzdalifah",
        "src": "stand at `Arafat to also move on to Al-Muzdalifah",
        "from": "tafsir 2:199"
      },
      {
        "fact": "Al-Mash`ar Al-Haram",
        "src": "at Al-Mash`ar Al-Haram",
        "from": "tafsir 2:199"
      },
      {
        "fact": "Quraysh used to stay in Al-Muzdalifah",
        "src": "used to stay in Al-Muzdalifah",
        "from": "tafsir 2:199"
      }
    ],
    "words": 204
  },

  {
    "kind": "story",
    "id": "l28-22",
    "title": "Musa Travels to Madyan — Quran 28:22-23",
    "theme": "desert",
    "s": 28,
    "ayahs": [
      22,
      23
    ],
    "tafsir": {
      "key": "28:22",
      "ref": "Tafsir Ibn Kathir (Abridged), 28:21-24",
      "lines": [
        "When the man told Musa about how Fir`awn and his chiefs were conspiring against him, he left Egypt on his own.",
        "He was not used to being alone, because before that he had been living a life of luxury and ease, in a position of leadership.",
        "(And when he went towards (the land of) Madyan,) means, he took a smooth and easy route -- and he rejoiced because of that.",
        "(he said: \"It may be that my Lord guides me to the right way.\") meaning, the most straight route.",
        "And Allah did indeed do that, for He guided him to the straight path in this world and the Hereafter, and caused him to be guided and to guide others.",
        "(And when he arrived at the water (a well) of Madyan,) means, when he reached Madyan and went to drink from its water, for it had a well where shepherds used to water their flocks,",
        "(he found there a group of men watering, and besides them he found two women who were keeping back.) means, they were stopping their sheep from drinking with the sheep of those shepherds, lest some harm come to them.",
        "When Musa, peace be upon him, saw them, he felt sorry for them and took pity on them.",
        "(He said: \"What is the matter with you\") meaning, `why do you not water your flocks with these people'",
        "(And our father is a very old man.) means, `this is what has driven us to what you see.'"
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Musa leaves Egypt on his own",
        "src": "he left Egypt on his own",
        "from": "tafsir 28:22"
      },
      {
        "fact": "Toward Madyan",
        "src": "went towards (the land of) Madyan",
        "from": "tafsir 28:22"
      },
      {
        "fact": "A well where shepherds water flocks",
        "src": "a well where shepherds used to water their flocks",
        "from": "tafsir 28:22"
      }
    ],
    "words": 324
  },

  {
    "kind": "story",
    "id": "l28-29",
    "title": "The Fire at At-Tur — Quran 28:29-30",
    "theme": "mountains",
    "s": 28,
    "ayahs": [
      29,
      30
    ],
    "tafsir": {
      "key": "28:29",
      "ref": "Tafsir Ibn Kathir (Abridged), 28:29-32",
      "lines": [
        "(he saw a fire in the direction of At-Tur) he saw a fire burning from a far.",
        "(He said to his family: \"Wait, I have seen a fire...\") meaning, `wait while I go there, '",
        "This was because they lost their way.",
        "(or a burning firebrand that you may warm yourselves.) so that they could get warm and find relief from the cold.",
        "(So when he reached it (the fire), he was called from the right side of the valley,) From the side of the valley that adjoined the mountain on his right, to the west.",
        "He found the fire burning in a green bush on the side of the mountain adjoining the valley, and he stood there amazed at what he was seeing."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "A fire in the direction of At-Tur",
        "src": "he saw a fire in the direction of At-Tur",
        "from": "tafsir 28:29"
      },
      {
        "fact": "They had lost their way",
        "src": "This was because they lost their way.",
        "from": "tafsir 28:29"
      },
      {
        "fact": "Called from the right side of the valley",
        "src": "from the right side of the valley",
        "from": "tafsir 28:29"
      },
      {
        "fact": "Mountain to the west",
        "src": "the mountain on his right, to the west",
        "from": "tafsir 28:29"
      },
      {
        "fact": "A green bush beside the valley",
        "src": "a green bush on the side of the mountain adjoining the valley",
        "from": "tafsir 28:29"
      }
    ],
    "words": 214
  },

  {
    "kind": "story",
    "id": "l37-139",
    "title": "Yunus and the Laden Ship — Quran 37:139-141",
    "theme": "sea",
    "s": 37,
    "ayahs": [
      139,
      140,
      141
    ],
    "tafsir": {
      "key": "21:87",
      "ref": "Tafsir Ibn Kathir (Abridged), 21:87-88",
      "lines": [
        "Yunus bin Matta, upon him be peace, was sent by Allah to the people of Nineveh, which was a town in the area of Mawsil in northern Iraq.",
        "He called them to Allah, but they rejected him and persisted in their disbelief.",
        "(Was there any town that believed (after seeing the punishment), and its faith saved it Except the people of Yunus; when they believed, We removed from them the torment of disgrace in the life of the world, and permitted them to enjoy for a while) 10:98.",
        "Yunus, meanwhile, went and traveled with some people on a ship, which was tossed about on the sea.",
        "The people were afraid that they would drown, so they cast lots to choose a man whom they would throw overboard.",
        "The lot fell to Yunus, but they refused to throw him overboard.",
        "This happened a second and a third time.",
        "(Then he (agreed to) cast lots, and he was among the losers.) 37:141 meaning, the draw went against him, so Yunus stood up, removed his garment and cast himself into the sea."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "Nineveh, in the area of Mawsil, northern Iraq",
        "src": "the people of Nineveh, which was a town in the area of Mawsil in northern Iraq",
        "from": "tafsir 21:87"
      },
      {
        "fact": "Yunus leaves and travels on a ship",
        "src": "traveled with some people on a ship",
        "from": "tafsir 21:87"
      },
      {
        "fact": "The ship is tossed on the sea",
        "src": "tossed about on the sea",
        "from": "tafsir 21:87"
      },
      {
        "fact": "His people believed and were spared",
        "src": "when they believed, We removed from them the torment",
        "from": "tafsir 21:87"
      }
    ],
    "words": 204,
    "shortsOnly": true
  },

  {
    "kind": "story",
    "id": "l29-56",
    "shortsOnly": true,
    "title": "The Migration to Abyssinia — Quran 29:56",
    "theme": "sea",
    "s": 29,
    "ayahs": [
      56
    ],
    "tafsir": {
      "key": "29:56",
      "ref": "Tafsir Ibn Kathir (Abridged), 29:56-59",
      "lines": [
        "Allah commands His believing servants to migrate from a land in which they are not able to establish Islam, to the spacious earth of Allah where they can do so, by declaring Allah to be One and worshipping Him as He has commanded.",
        "When things became too difficult for the believers in Makkah who were in a weak position and were oppressed, they left and migrated to Ethiopia, where they were able to practice their religion.",
        "The Muslims found Ethiopia the best place for guest;",
        "where Ashamah, the Negus or king, may Allah have mercy on him, gave them refuge, helped them, supported them, and honored them in his land.",
        "Later, the Messenger of Allah ﷺ and his remaining Companions migrated to Al-Madinah, formerly known as Yathrib, may Allah protect it."
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 3876,
      "ref": "Sahih al-Bukhari 3876",
      "lines": [
        "We received the news of the departure of the Prophet (to Medina) while we were in Yemen.",
        "So we went on board a ship but our ship took us away to An-Najashi (the Negus) in Ethiopia.",
        "There we met Ja`far bin Abi Talib and stayed with him till we came (to Medina) by the time when the Prophet (ﷺ) had conquered Khaibar.",
        "The Prophet (ﷺ) said, \"O you people of the ship! You will have (the reward of) two migrations"
      ]
    },
    "facts": [
      {
        "fact": "From Makkah to Ethiopia",
        "src": "believers in Makkah",
        "from": "tafsir 29:56"
      },
      {
        "fact": "The Negus gives refuge",
        "src": "gave them refuge",
        "from": "tafsir 29:56"
      },
      {
        "fact": "Later to Al-Madinah",
        "src": "migrated to Al-Madinah",
        "from": "tafsir 29:56"
      },
      {
        "fact": "From Yemen by ship to Ethiopia",
        "src": "while we were in Yemen",
        "from": "hadith bukhari 3876"
      }
    ],
    "words": 226
  },

  {
    "kind": "story",
    "id": "l72-1",
    "shortsOnly": true,
    "title": "Listening to the Quran at Nakhlah — Quran 72:1",
    "theme": "cosmos",
    "s": 72,
    "ayahs": [
      1
    ],
    "tafsir": {
      "key": "46:29",
      "ref": "Tafsir Ibn Kathir (Abridged), 46:29-32",
      "lines": [
        "Allah's Messenger ﷺ was heading with a group of his Companions towards the `Ukaz market.",
        "At that time, the devils had been prevented from eavesdropping on the news of the heavens, and they were being attacked by burning flames (whenever they tried to listen).",
        "Thus they traveled all over the earth, east and west, seeking that which had obstructed them from eavesdropping on the news of the heavens.",
        "A group of them went towards Tihamah, and found Allah's Messenger ﷺ while he was at a place called Nakhlah along the way to the `Ukaz market.",
        "He was leading his Companions in the Fajr prayer.",
        "When the Jinns heard the recitation of the Qur'an, they stopped to listen to it,"
      ]
    },
    "hadith": {
      "book": "bukhari",
      "n": 4921,
      "ref": "Sahih al-Bukhari 4921",
      "lines": [
        "Allah's Messenger (ﷺ) went out along with a group of his companions towards `Ukaz Market.",
        "Those of the devils who had set out towards Tihama, went to Allah's Messenger (ﷺ) at Nakhla (a place between Mecca and Taif) while he was on his way to `Ukaz Market.",
        "When they heard the Holy Qur'an being recited (by Allah's Messenger (ﷺ)), they listened to it and said (to each other). This is the thing which has intervened between you and the news of the Heavens.\"",
        "Then they returned to their people and said, \"O our people! We have really heard a wonderful recital (Qur'an).",
        "It gives guidance to the right, and we have believed therein.",
        "Then Allah revealed to His Prophet (Surat al- Jinn): 'Say: It has been revealed to me that a group (3 to 9) of Jinns listened (to the Qur'an).'"
      ]
    },
    "facts": [
      {
        "fact": "Toward the `Ukaz market",
        "src": "towards the `Ukaz market",
        "from": "tafsir 46:29"
      },
      {
        "fact": "Nakhlah, between Mecca and Taif",
        "src": "at Nakhla (a place between Mecca and Taif)",
        "from": "hadith bukhari 4921"
      },
      {
        "fact": "Tihamah",
        "src": "went towards Tihamah",
        "from": "tafsir 46:29"
      },
      {
        "fact": "Fajr prayer",
        "src": "leading his Companions in the Fajr prayer",
        "from": "tafsir 46:29"
      }
    ],
    "words": 285
  },

  {
    "kind": "story",
    "id": "l34-18",
    "shortsOnly": true,
    "title": "The Road of Saba' from Yemen to Syria — Quran 34:18",
    "theme": "garden",
    "s": 34,
    "ayahs": [
      18
    ],
    "tafsir": {
      "key": "34:18",
      "ref": "Tafsir Ibn Kathir (Abridged), 34:18-19",
      "lines": [
        "Allah tells us about the blessings which the people of Saba' enjoyed, and the luxuries and plentiful provision which was theirs in their land, with its secure dwellings and towns which were joined to one another, with many trees, crops and fruits.",
        "When they traveled, they had no need to carry provisions or water with them;",
        "wherever they stopped, they would find water and fruits, so they could take their noontime rest in one town, and stay overnight in another, according to their needs on their journey.",
        "It means they used to travel from Yemen to Syria via towns easy to be seen and connected to one another.",
        "towns easy to be seen, meaning, clear and visible, known to travelers, so they could take their noontime rest in one town and stay overnight in another.",
        "(and We made the stages (of journey) between them easy) meaning, `We made it in a way that met the needs of the travelers.'",
        "(Travel in them safely both by night and day.) means, those who travel in them will be safe both by night and by day."
      ]
    },
    "hadith": null,
    "facts": [
      {
        "fact": "From Yemen to Syria through connected towns",
        "src": "travel from Yemen to Syria via towns",
        "from": "tafsir 34:18"
      },
      {
        "fact": "Noon rest in one town, night in another",
        "src": "take their noontime rest in one town",
        "from": "tafsir 34:18"
      },
      {
        "fact": "Safe by night and by day",
        "src": "safe both by night and by day",
        "from": "tafsir 34:18"
      }
    ],
    "words": 217
  },
]

// ── KOLLEKSİYA (collection) elementləri — mövzu üzrə 4–7 ayə (3D mövzu səhnələri). content-reviewer hazırlayır.
// content-reviewer 2026-12-29 sözbəsöz yoxladı (scratchpad longfilm-collections.json, BİRƏBİR köçürülüb).
const COLLECTIONS = [
  {
    "id": "c-patience",
    "kind": "collection",
    "title": "Patience in the Quran",
    "items": [
      {
        "s": 2,
        "ayahs": [
          153
        ],
        "theme": "desert",
        "tafsir": {
          "key": "2:153",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:153",
          "lines": [
            "It is a fact that the servant is either enjoying a bounty that he should be thankful for, or suffering a calamity that he should meet with patience.",
            "There is a third type of patience required in the face of the afflictions and hardships, which is mandatory, like repentance."
          ]
        }
      },
      {
        "s": 39,
        "ayahs": [
          10
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "39:10",
          "ref": "Tafsir Ibn Kathir (Abridged), 39:10",
          "lines": [
            "(Only those who are patient shall receive their reward in full, without reckoning.)",
            "Al-`Awza`i said, \"Their reward will not be weighed or measured; they will be given an immense reward.\""
          ]
        }
      },
      {
        "s": 3,
        "ayahs": [
          200
        ],
        "theme": "desert",
        "tafsir": {
          "key": "3:200",
          "ref": "Tafsir Ibn Kathir (Abridged), 3:200",
          "lines": [
            "Al-Hasan Al-Basri said, \"The believers are commanded to be patient in the religion that Allah chose for them, Islam.",
            "They are not allowed to abandon it in times of comfort or hardship, ease or calamity, until they die as Muslims."
          ]
        }
      },
      {
        "s": 2,
        "ayahs": [
          45
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "2:45",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:45",
          "lines": [
            "Allah commanded His servants to use patience and prayer to acquire the good of this life and the Hereafter.",
            "It was also said that `patience' in the Ayah means, refraining from evil, and this is why `patience' was mentioned along with practicing acts of worship, especially and foremost, the prayer."
          ]
        }
      },
      {
        "s": 31,
        "ayahs": [
          31
        ],
        "theme": "sea",
        "tafsir": {
          "key": "31:31",
          "ref": "Tafsir Ibn Kathir (Abridged), 31:31",
          "lines": [
            "(Verily, in this are signs for every patient, grateful.) means, every person who bears difficulty with patience and who gives thanks at times of ease."
          ]
        }
      },
      {
        "s": 94,
        "ayahs": [
          5,
          6
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "94:5",
          "ref": "Tafsir Ibn Kathir (Abridged), 94:5-6",
          "lines": [
            "Allah informs that with difficulty there is ease, and then He reaffirms this information (by repeating it)"
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 1469,
      "ref": "Sahih al-Bukhari 1469",
      "lines": [
        "And whoever remains patient, Allah will make him patient. Nobody can be given a blessing better and greater than patience"
      ]
    },
    "words": 231
  },
  {
    "id": "c-gratitude",
    "kind": "collection",
    "title": "Gratitude in the Quran",
    "items": [
      {
        "s": 2,
        "ayahs": [
          152
        ],
        "theme": "garden",
        "tafsir": {
          "key": "2:152",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:152",
          "lines": [
            "Al-Hasan Al-Basri commented about Allah's statement:",
            "(Therefore remember Me. I will remember you), \"Remember Me regarding what I have commanded you and I will remember you regarding what I have compelled Myself to do for your benefit (i.e., His rewards and forgiveness).\""
          ]
        }
      },
      {
        "s": 14,
        "ayahs": [
          7
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "14:7",
          "ref": "Tafsir Ibn Kathir (Abridged), 14:7",
          "lines": [
            "(If you give thanks, I will give you more;) meaning, `if you appreciate My favor on you, I will give you more of it,"
          ]
        }
      },
      {
        "s": 31,
        "ayahs": [
          12
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "31:12",
          "ref": "Tafsir Ibn Kathir (Abridged), 31:12",
          "lines": [
            "(saying: \"Give thanks to Allah.\") means, `We commanded him to give thanks to Allah for the blessings and favors that Allah had given to him alone among his people and contemporaries.'",
            "(And whoever gives thanks, he gives thanks for (the good of) himself.) meaning, the benefit of that will come back to him,"
          ]
        }
      },
      {
        "s": 16,
        "ayahs": [
          18
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "16:18",
          "ref": "Tafsir Ibn Kathir (Abridged), 16:18",
          "lines": [
            "If He were to ask you to thank Him for all of His blessings, you would not be able to do so, and if He were to command you to do so, you would be incapable of it."
          ]
        }
      },
      {
        "s": 16,
        "ayahs": [
          78
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "16:78",
          "ref": "Tafsir Ibn Kathir (Abridged), 16:78",
          "lines": [
            "Allah has created these faculties in man to enable him to worship his Lord, so he uses all these organs, abilities and strengths to obey his Master."
          ]
        }
      },
      {
        "s": 2,
        "ayahs": [
          172
        ],
        "theme": "garden",
        "tafsir": {
          "key": "2:172",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:172",
          "lines": [
            "Allah commands His believing servants to eat from the pure things that He has created for them and to thank Him for it, if they are truly His servants."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 1130,
      "ref": "Sahih al-Bukhari 1130",
      "lines": [
        "The Prophet (ﷺ) used to stand (in the prayer) or pray till both his feet or legs swelled. He was asked why (he offered such an unbearable prayer) and he said, \"Should I not be a thankful slave?"
      ]
    },
    "words": 251
  },
  {
    "id": "c-provision",
    "kind": "collection",
    "title": "Provision (Rizq) in the Quran",
    "items": [
      {
        "s": 11,
        "ayahs": [
          6
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "11:6",
          "ref": "Tafsir Ibn Kathir (Abridged), 11:6",
          "lines": [
            "Allah, the Exalted, informs that He is responsible for the provisions of all the creatures that dwell in the earth, whether they are small, large, sea-dwelling or land-dwelling.",
            "Allah informs us that all of this is written in a Book with Allah that explains it in detail."
          ]
        }
      },
      {
        "s": 29,
        "ayahs": [
          60
        ],
        "theme": "sea",
        "tafsir": {
          "key": "29:60",
          "ref": "Tafsir Ibn Kathir (Abridged), 29:60",
          "lines": [
            "Then Allah tells us that provision is not limited only to one place, but it is given to all His creatures no matter where they are.",
            "He sends provision to every creature in the appropriate manner, even the ants in the depths of the earth, the birds in the air and the fish in the sea."
          ]
        }
      },
      {
        "s": 42,
        "ayahs": [
          19
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "42:19",
          "ref": "Tafsir Ibn Kathir (Abridged), 42:19",
          "lines": [
            "Here Allah speaks of His kindness towards His creation, in that He provides for every last one of them and does not forget anyone.",
            "When it comes to His provision, the righteous and the sinner are alike."
          ]
        }
      },
      {
        "s": 67,
        "ayahs": [
          15
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "67:15",
          "ref": "Tafsir Ibn Kathir (Abridged), 67:15",
          "lines": [
            "Thus, striving by using the means (to attain something) does not negate the necessity of depending upon Allah (At-Tawakkul).",
            "He placed in it mountains and caused water springs to gush forth from it."
          ]
        }
      },
      {
        "s": 34,
        "ayahs": [
          39
        ],
        "theme": "garden",
        "tafsir": {
          "key": "34:39",
          "ref": "Tafsir Ibn Kathir (Abridged), 34:39",
          "lines": [
            "and whatsoever you spend of anything, He will replace it.) means, `whatever you spend in the ways that He has commanded you and permitted you, He will compensate you for it in this world by giving you something else instead, and in the Hereafter by giving you reward.'"
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 5986,
      "ref": "Sahih al-Bukhari 5986",
      "lines": [
        "\"Whoever loves that he be granted more wealth and that his lease of life be prolonged then he should keep good relations with his Kith and kin"
      ]
    },
    "words": 248
  },
  {
    "id": "c-tawakkul",
    "kind": "collection",
    "title": "Trust in Allah (Tawakkul) in the Quran",
    "items": [
      {
        "s": 65,
        "ayahs": [
          3
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "65:3",
          "ref": "Tafsir Ibn Kathir (Abridged), 65:3",
          "lines": [
            "(And whosoever puts his trust in Allah, then He will suffice him.)",
            "Imam Ahmad recorded that Ibn `Abbas said that he rode the Prophet's camel while sitting behind the Prophet , and the Messenger of Allah ﷺ said to him,",
            "(O boy! I will teach you words so learn them. Be mindful of Allah and He will protect you, be mindful of Allah and He will be on your side. If you ask, ask Allah, and if you seek help, seek it from Allah."
          ]
        }
      },
      {
        "s": 3,
        "ayahs": [
          159
        ],
        "theme": "desert",
        "tafsir": {
          "key": "3:159",
          "ref": "Tafsir Ibn Kathir (Abridged), 3:159",
          "lines": [
            "(Then when you have taken a decision, put your trust in Allah,) means, if you conduct the required consultation and you then make a decision, trust in Allah over your decision,",
            "(certainly, Allah loves those who put their trust (in Him))."
          ]
        }
      },
      {
        "s": 8,
        "ayahs": [
          2
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "8:2",
          "ref": "Tafsir Ibn Kathir (Abridged), 8:2",
          "lines": [
            "(and they put their trust in their Lord), having hope in none except Him.",
            "The quality of a true believer is that when Allah is mentioned, he feels a fear in his heart, and thus implements His orders and abstains from His prohibitions."
          ]
        }
      },
      {
        "s": 25,
        "ayahs": [
          58
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "25:58",
          "ref": "Tafsir Ibn Kathir (Abridged), 25:58",
          "lines": [
            "Allah is the One in Whom you should put your trust and to Whom you should turn for refuge, He will be sufficient for you and will be your helper and supporter, and will cause you to prevail."
          ]
        }
      },
      {
        "s": 9,
        "ayahs": [
          51
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "9:51",
          "ref": "Tafsir Ibn Kathir (Abridged), 9:51",
          "lines": [
            "Verily, He is sufficient for us and what an excellent guardian."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 4563,
      "ref": "Sahih al-Bukhari 4563",
      "lines": [
        "'Allah is Sufficient for us and He Is the Best Disposer of affairs,\" was said by Abraham when he was thrown into the fire; and it was said by Muhammad when they (i.e. hypocrites) said, \"A great army is gathering against you, therefore, fear them,\" but it only increased their faith and they said: \"Allah is Sufficient for us, and He is the Best Disposer (of affairs, for us)"
      ]
    },
    "words": 286
  },
  {
    "id": "c-remembrance",
    "kind": "collection",
    "title": "Remembrance of Allah in the Quran",
    "items": [
      {
        "s": 33,
        "ayahs": [
          41,
          42
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "33:41",
          "ref": "Tafsir Ibn Kathir (Abridged), 33:41-42",
          "lines": [
            "Allah commands His believing servants to remember their Lord much, Who has bestowed upon them all kinds of blessings and favors, because this will bring them a great reward and a wonderful destiny."
          ]
        }
      },
      {
        "s": 13,
        "ayahs": [
          28
        ],
        "theme": "garden",
        "tafsir": {
          "key": "13:28",
          "ref": "Tafsir Ibn Kathir (Abridged), 13:28",
          "lines": [
            "(Those who believed, and whose hearts find rest in the remembrance of Allah.) for their hearts find comfort on the side of Allah, become tranquil when He is remembered and pleased to have Him as their Protector and Supporter.",
            "(Verily, in the remembrance of Allah do hearts find rest.) and surely, He is worthy of it."
          ]
        }
      },
      {
        "s": 63,
        "ayahs": [
          9
        ],
        "theme": "desert",
        "tafsir": {
          "key": "63:9",
          "ref": "Tafsir Ibn Kathir (Abridged), 63:9",
          "lines": [
            "Allah the Exalted orders His faithful servants to remember Him frequently and to refrain from being distracted from His remembrance by indulging in their properties and children excessively."
          ]
        }
      },
      {
        "s": 7,
        "ayahs": [
          205
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "7:205",
          "ref": "Tafsir Ibn Kathir (Abridged), 7:205",
          "lines": [
            "Allah ordains that He be remembered more often in the mornings and the afternoons.",
            "Therefore, it is recommended that remembering Allah in Dhikr is not performed in a loud voice.",
            "These texts encourage the servants to invoke Allah in Dhikr often, especially in the mornings and afternoons, so that they are not among those who neglect remembering Him."
          ]
        }
      },
      {
        "s": 29,
        "ayahs": [
          45
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "29:45",
          "ref": "Tafsir Ibn Kathir (Abridged), 29:45",
          "lines": [
            "Then Allah commands His Messenger and the believers to recite the Qur'an, which means both reciting it and conveying it to people.",
            "praying regularly enables a person to give up these things."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 6407,
      "ref": "Sahih al-Bukhari 6407",
      "lines": [
        "\"The example of the one who celebrates the Praises of his Lord (Allah) in comparison to the one who does not celebrate the Praises of his Lord, is that of a living creature compared to a dead one"
      ]
    },
    "words": 245
  },
  {
    "id": "c-forgiveness",
    "kind": "collection",
    "title": "Mercy and Repentance in the Quran",
    "items": [
      {
        "s": 39,
        "ayahs": [
          53
        ],
        "theme": "water",
        "tafsir": {
          "key": "39:53",
          "ref": "Tafsir Ibn Kathir (Abridged), 39:53",
          "lines": [
            "This Ayah is a call to all sinners, be they disbelievers or others, to repent and turn to Allah.",
            "This Ayah tells us that Allah, may He be blessed and exalted, will forgive all the sins of those who repent to Him and turn back to Him, no matter what or how many his sins are, even if they are like the foam of the sea.",
            "Additionally, one must not despair of the mercy of Allah even if his sins are many and great, for the door of repentance and mercy is expansive."
          ]
        }
      },
      {
        "s": 4,
        "ayahs": [
          110
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "4:110",
          "ref": "Tafsir Ibn Kathir (Abridged), 4:110",
          "lines": [
            "Allah emphasizes His generosity and kindness, in that He forgives whoever repents to Him from whatever evil they commit.",
            "Ali bin Abi Talhah said that Ibn Abbas commented about this Ayah,\"Allah informs His servants of His forgiveness, forbearing generosity and expansive mercy."
          ]
        }
      },
      {
        "s": 42,
        "ayahs": [
          25
        ],
        "theme": "garden",
        "tafsir": {
          "key": "42:25",
          "ref": "Tafsir Ibn Kathir (Abridged), 42:25",
          "lines": [
            "Here Allah reminds His servants that He accepts repentance.",
            "He knows all your deeds and actions and words, yet He still accepts the repentance of those who repent to Him."
          ]
        }
      },
      {
        "s": 25,
        "ayahs": [
          70
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "25:70",
          "ref": "Tafsir Ibn Kathir (Abridged), 25:70",
          "lines": [
            "(for those, Allah will change their sins into good deeds, and Allah is Oft-Forgiving, Most Merciful.)"
          ]
        }
      },
      {
        "s": 3,
        "ayahs": [
          135
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "3:135",
          "ref": "Tafsir Ibn Kathir (Abridged), 3:135",
          "lines": [
            "Therefore, if they commit an error they follow it with repentance and ask forgiveness."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 6309,
      "ref": "Sahih al-Bukhari 6309",
      "lines": [
        "\"Allah is more pleased with the repentance of His slave than anyone of you is pleased with finding his camel which he had lost in the desert"
      ]
    },
    "words": 222
  },
  {
    "id": "c-creation",
    "kind": "collection",
    "title": "Signs in the Sky and the Earth",
    "items": [
      {
        "s": 88,
        "ayahs": [
          17,
          18
        ],
        "theme": "desert",
        "tafsir": {
          "key": "88:17",
          "ref": "Tafsir Ibn Kathir (Abridged), 88:17-18",
          "lines": [
            "Allah commands His servants to look at His creations that prove His power and greatness.",
            "His camel that he rides upon, the sky that is above his head, the mountain that faces him, and the earth that is under him, all of this is proof of the power of the Creator and Maker of these things."
          ]
        }
      },
      {
        "s": 3,
        "ayahs": [
          190
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "3:190",
          "ref": "Tafsir Ibn Kathir (Abridged), 3:190",
          "lines": [
            "(Verily, in the creation of the heavens and the Earth,) 3:190, referring to the sky in its height and spaciousness, the earth in its expanse and density, the tremendous features they have of rotating planets, seas, mountains, deserts, trees, plants, fruits, animals, metals and various beneficial colors, scents, tastes and elements."
          ]
        }
      },
      {
        "s": 51,
        "ayahs": [
          47
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "51:47",
          "ref": "Tafsir Ibn Kathir (Abridged), 51:47",
          "lines": [
            "(We constructed the heaven.) meaning, `We made it as a high roof, protected from falling,'",
            "(Verily, We are able to extend the vastness of space thereof.) means, `We made it vast and We brought its roof higher without pillars to support it, and thus it is hanging independently.'"
          ]
        }
      },
      {
        "s": 50,
        "ayahs": [
          6
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "50:6",
          "ref": "Tafsir Ibn Kathir (Abridged), 50:6",
          "lines": [
            "(Have they not looked at the heaven above them, how We have made it and adorned it,) with lamps;",
            "Others said that Furuj means, rifts, or cracks."
          ]
        }
      },
      {
        "s": 67,
        "ayahs": [
          3
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "67:3",
          "ref": "Tafsir Ibn Kathir (Abridged), 67:3",
          "lines": [
            "Then, after Allah negated any deficiency in the creation of the heavens, He explains their perfection and beauty."
          ]
        }
      },
      {
        "s": 17,
        "ayahs": [
          44
        ],
        "theme": "garden",
        "tafsir": {
          "key": "17:44",
          "ref": "Tafsir Ibn Kathir (Abridged), 17:44",
          "lines": [
            "In everything there is a sign of Allah indicating that He is One.",
            "This applies to all creatures generally, animal, inanimate and botanical."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 1042,
      "ref": "Sahih al-Bukhari 1042",
      "lines": [
        "\"The sun and the moon do not eclipse because of the death or life (i.e. birth) of someone but they are two signs amongst the signs of Allah. When you see them offer the prayer"
      ]
    },
    "words": 258
  },
  {
    "id": "c-rain",
    "kind": "collection",
    "title": "Rain and the Revival of the Earth",
    "items": [
      {
        "s": 30,
        "ayahs": [
          50
        ],
        "theme": "water",
        "tafsir": {
          "key": "30:50",
          "ref": "Tafsir Ibn Kathir (Abridged), 30:50",
          "lines": [
            "(Look then at the effects of Allah's mercy,) meaning, the rain.",
            "(how He revives the earth after its death.) Thus Allah draws attention to the revival of people's bodies after they have died and disintegrated into nothing.",
            "(Verily, that (Allah) shall indeed raise the dead.) means, the One Who does that is able to raise the dead."
          ]
        }
      },
      {
        "s": 25,
        "ayahs": [
          48
        ],
        "theme": "sea",
        "tafsir": {
          "key": "25:48",
          "ref": "Tafsir Ibn Kathir (Abridged), 25:48",
          "lines": [
            "Allah sends the winds as heralds of glad tidings, i.e., they bring the clouds behind them.",
            "Some of them form the clouds, others carry the clouds or drive them, and others come ahead of the clouds as heralds announcing their coming."
          ]
        }
      },
      {
        "s": 50,
        "ayahs": [
          9,
          10,
          11
        ],
        "theme": "garden",
        "tafsir": {
          "key": "50:9",
          "ref": "Tafsir Ibn Kathir (Abridged), 50:9-11",
          "lines": [
            "(A provision for (Allah's) servants.) for (Allah's) creation,",
            "(And We give life therewith to a dead land.) this is the land that was barren."
          ]
        }
      },
      {
        "s": 22,
        "ayahs": [
          63
        ],
        "theme": "desert",
        "tafsir": {
          "key": "22:63",
          "ref": "Tafsir Ibn Kathir (Abridged), 22:63",
          "lines": [
            "This is a further sign of His might and power; that he sends the winds to drive the clouds which deliver rain to the barren land where nothing grows, land which is dry, dusty and desiccated."
          ]
        }
      },
      {
        "s": 16,
        "ayahs": [
          65
        ],
        "theme": "water",
        "tafsir": {
          "key": "16:65",
          "ref": "Tafsir Ibn Kathir (Abridged), 16:65",
          "lines": [
            "Just as Allah causes the Qur'an to bring life to hearts that were dead from disbelief, so He brings the earth to life after it has died, by sending down water from the sky."
          ]
        }
      },
      {
        "s": 41,
        "ayahs": [
          39
        ],
        "theme": "garden",
        "tafsir": {
          "key": "41:39",
          "ref": "Tafsir Ibn Kathir (Abridged), 41:39",
          "lines": [
            "(but when We send down water (rain) to it, it is stirred to life and growth.) means, it brings forth all kinds of crops and fruits.",
            "(Verily, He Who gives it life, surely is able to give life to the dead. Indeed He is Able to do all things.)"
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 1032,
      "ref": "Sahih al-Bukhari 1032",
      "lines": [
        "Whenever Allah's Messenger (ﷺ) saw the rain, he used to say, \"O Allah! Let it be a strong fruitful rain"
      ]
    },
    "words": 261
  },
  {
    "id": "c-sea",
    "kind": "collection",
    "title": "The Sea and the Ships in the Quran",
    "items": [
      {
        "s": 16,
        "ayahs": [
          14
        ],
        "theme": "sea",
        "tafsir": {
          "key": "16:14",
          "ref": "Tafsir Ibn Kathir (Abridged), 16:14",
          "lines": [
            "He has created pearls and precious jewels in the oceans, and made it easy for His servants to recover ornaments that they can wear from the ocean floor.",
            "He made the sea such that it carries the ships which plow through it.",
            "He is the One Who taught mankind to make ships, which is the inheritance of their forefather Nuh."
          ]
        }
      },
      {
        "s": 45,
        "ayahs": [
          12
        ],
        "theme": "sea",
        "tafsir": {
          "key": "45:12",
          "ref": "Tafsir Ibn Kathir (Abridged), 45:12",
          "lines": [
            "(that ships may sail through the sea by His command,) i.e., of Allah the Exalted, Who ordered the sea to carry ships,",
            "(and that you may seek of His bounty,) in commercial and business transactions,"
          ]
        }
      },
      {
        "s": 31,
        "ayahs": [
          31
        ],
        "theme": "water",
        "tafsir": {
          "key": "31:31",
          "ref": "Tafsir Ibn Kathir (Abridged), 31:31",
          "lines": [
            "For if He did not give the water the strength to carry the ships, they would not sail."
          ]
        }
      },
      {
        "s": 14,
        "ayahs": [
          32
        ],
        "theme": "sea",
        "tafsir": {
          "key": "14:32",
          "ref": "Tafsir Ibn Kathir (Abridged), 14:32",
          "lines": [
            "Allah also made the ships sail on the surface of the water by His command and He made the sea able to carry these ships in order that travelers can transfer from one area to another to transport goods."
          ]
        }
      },
      {
        "s": 17,
        "ayahs": [
          66
        ],
        "theme": "water",
        "tafsir": {
          "key": "17:66",
          "ref": "Tafsir Ibn Kathir (Abridged), 17:66",
          "lines": [
            "Allah tells us of His kindness towards His servants by subjugating for them ships on the sea.",
            "He makes it easy for them to use ships to serve their interests, seeking His bounty through trade between one region and another."
          ]
        }
      },
      {
        "s": 55,
        "ayahs": [
          19,
          20
        ],
        "theme": "water",
        "tafsir": {
          "key": "55:19",
          "ref": "Tafsir Ibn Kathir (Abridged), 55:19-20",
          "lines": [
            "(He has Maraja the two seas), or let them loose, according to Ibn `Abbas.",
            "The two seas are the fresh and salty waters, the former coming from running rivers."
          ]
        }
      }
    ],
    "hadith": null,
    "words": 221
  },
  {
    "id": "c-nightday",
    "kind": "collection",
    "title": "Night and Day in the Quran",
    "items": [
      {
        "s": 36,
        "ayahs": [
          37
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "36:37",
          "ref": "Tafsir Ibn Kathir (Abridged), 36:37",
          "lines": [
            "(And a sign for them is the night. We withdraw therefrom the day,) meaning, `We take it away from it, so it goes away and the night comes.'"
          ]
        }
      },
      {
        "s": 17,
        "ayahs": [
          12
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "17:12",
          "ref": "Tafsir Ibn Kathir (Abridged), 17:12",
          "lines": [
            "Allah has made the night a sign having distinguishing features by which it is known.",
            "The day also has distinguishing features by which it is known; the light and the appearance of the shining sun."
          ]
        }
      },
      {
        "s": 28,
        "ayahs": [
          73
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "28:73",
          "ref": "Tafsir Ibn Kathir (Abridged), 28:73",
          "lines": [
            "Allah reminds His servants of His favors towards them by subjugating for them the night and day, without which they could not survive.",
            "(and that you may seek of His bounty) during the day, by traveling, moving about and working.",
            "(and in order that you may be grateful.) So that you may give thanks to Allah by performing all kinds of acts of worship at night and during the day."
          ]
        }
      },
      {
        "s": 10,
        "ayahs": [
          67
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "10:67",
          "ref": "Tafsir Ibn Kathir (Abridged), 10:67",
          "lines": [
            "He is the One Who made the night for His servants to rest therein from weariness and exhaustion.",
            "bright and clear for them to seek livelihood and to travel to fulfill their needs."
          ]
        }
      },
      {
        "s": 25,
        "ayahs": [
          62
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "25:62",
          "ref": "Tafsir Ibn Kathir (Abridged), 25:62",
          "lines": [
            "So whoever misses an act of worship during the night can make it up during the day, and whoever misses an act of worship during the day can make it up during the night."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 1145,
      "ref": "Sahih al-Bukhari 1145",
      "lines": [
        "\"Our Lord, the Blessed, the Superior, comes every night down on the nearest Heaven to us when the last third of the night remains, saying: \"Is there anyone to invoke Me, so that I may respond to invocation? Is there anyone to ask Me, so that I may grant him his request? Is there anyone seeking My forgiveness, so that I may forgive him?"
      ]
    },
    "words": 264
  },
  {
    "id": "c-parents",
    "kind": "collection",
    "title": "Kindness to Parents in the Quran",
    "items": [
      {
        "s": 17,
        "ayahs": [
          23
        ],
        "theme": "garden",
        "tafsir": {
          "key": "17:23",
          "ref": "Tafsir Ibn Kathir (Abridged), 17:23",
          "lines": [
            "Allah commands us to worship Him alone, with no partner or associate.",
            "The idea of worshipping Allah is connected to the idea of honoring one's parents."
          ]
        }
      },
      {
        "s": 17,
        "ayahs": [
          24
        ],
        "theme": "garden",
        "tafsir": {
          "key": "17:24",
          "ref": "Tafsir Ibn Kathir (Abridged), 17:24",
          "lines": [
            "Bestow on them Your Mercy as they did bring me up when I was young.\") means, say this when they grow old and when they die."
          ]
        }
      },
      {
        "s": 31,
        "ayahs": [
          14
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "31:14",
          "ref": "Tafsir Ibn Kathir (Abridged), 31:14",
          "lines": [
            "His mother bore him in weakness and hardship upon weakness and hardship,)",
            "Allah mentions how the mother brings the child up, and how she gets tired and suffers stress from staying up with the child night and day, to remind the son of her previous kind treatment of him."
          ]
        }
      },
      {
        "s": 46,
        "ayahs": [
          15
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "46:15",
          "ref": "Tafsir Ibn Kathir (Abridged), 46:15",
          "lines": [
            "(His mother bears him with hardship.) which means that the mother suffers hardship because of her child, such as fatigue, sickness, vomiting, heaviness, distress, and other forms of hardship that the pregnant women suffer."
          ]
        }
      },
      {
        "s": 29,
        "ayahs": [
          8
        ],
        "theme": "desert",
        "tafsir": {
          "key": "29:8",
          "ref": "Tafsir Ibn Kathir (Abridged), 29:8",
          "lines": [
            "Allah commands His servants to be dutiful to parents, after urging them to adhere to belief in His Tawhid, because a person's parents are the cause of his existence.",
            "So he must treat them with the utmost kindness and respect, his father for spending on him and his mother because of her compassion for him."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 5971,
      "ref": "Sahih al-Bukhari 5971",
      "lines": [
        "A man came to Allah's Messenger (ﷺ) and said, \"O Allah's Messenger (ﷺ)! Who is more entitled to be treated with the best companionship by me?\" The Prophet (ﷺ) said, \"Your mother.\" The man said. \"Who is next?\" The Prophet said, \"Your mother.\" The man further said, \"Who is next?\" The Prophet (ﷺ) said, \"Your mother.\" The man asked for the fourth time, \"Who is next?\" The Prophet (ﷺ) said, \"Your father"
      ]
    },
    "words": 262
  },
  {
    "id": "c-justice",
    "kind": "collection",
    "title": "Honesty and Justice in the Quran",
    "items": [
      {
        "s": 4,
        "ayahs": [
          135
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "4:135",
          "ref": "Tafsir Ibn Kathir (Abridged), 4:135",
          "lines": [
            "Allah commands His believing servants to stand up for justice and fairness and not to deviate from it, right or left.",
            "They should not fear the blame of anyone or allow anyone to prevent them from doing something for the sake of Allah.",
            "Testimony should be delivered precisely, for the sake of Allah, thus making the testimony correct, truly just, and free of alterations, changes or deletions."
          ]
        }
      },
      {
        "s": 5,
        "ayahs": [
          8
        ],
        "theme": "desert",
        "tafsir": {
          "key": "5:8",
          "ref": "Tafsir Ibn Kathir (Abridged), 5:8",
          "lines": [
            "Do not be carried away by your hatred for some people to avoid observing justice with them.",
            "Rather, be just with every one, whether a friend or an enemy."
          ]
        }
      },
      {
        "s": 16,
        "ayahs": [
          90
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "16:90",
          "ref": "Tafsir Ibn Kathir (Abridged), 16:90",
          "lines": [
            "Allah tells us that He commands His servant to be just, i.e., fair and moderate, and that He encourages kindness and good treatment."
          ]
        }
      },
      {
        "s": 33,
        "ayahs": [
          70
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "33:70",
          "ref": "Tafsir Ibn Kathir (Abridged), 33:70",
          "lines": [
            "(speak (always) the truth.) meaning, to speak in a straightforward manner, with no crookedness or distortion.",
            "He promises them that if they do that, He will reward them by making their deeds righteous, i.e., enabling them to do righteous deeds, and He will forgive them their past sins."
          ]
        }
      },
      {
        "s": 4,
        "ayahs": [
          58
        ],
        "theme": "garden",
        "tafsir": {
          "key": "4:58",
          "ref": "Tafsir Ibn Kathir (Abridged), 4:58",
          "lines": [
            "Allah commands that the trusts be returned to their rightful owners.",
            "(and that when you judge between men, you judge with justice.) commanding justice when judging between people."
          ]
        }
      },
      {
        "s": 55,
        "ayahs": [
          9
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "55:9",
          "ref": "Tafsir Ibn Kathir (Abridged), 55:9",
          "lines": [
            "meaning, do not cheat in the weights and measures, but rather observe justice and fairness,"
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 6094,
      "ref": "Sahih al-Bukhari 6094",
      "lines": [
        "\"Truthfulness leads to righteousness, and righteousness leads to Paradise. And a man keeps on telling the truth until he becomes a truthful person."
      ]
    },
    "words": 233
  },
  {
    "id": "c-paradise",
    "kind": "collection",
    "title": "Paradise in the Quran",
    "items": [
      {
        "s": 32,
        "ayahs": [
          17
        ],
        "theme": "garden",
        "tafsir": {
          "key": "32:17",
          "ref": "Tafsir Ibn Kathir (Abridged), 32:17",
          "lines": [
            "(No person knows what is kept hidden for them of delights of eyes) means, no one knows the vastness of what Allah has concealed for them of everlasting joy in Paradise and delights such as no one has ever seen.",
            "Because they conceal their good deeds, Allah conceals the reward for them, a fitting reward which will suit their deeds."
          ]
        }
      },
      {
        "s": 13,
        "ayahs": [
          35
        ],
        "theme": "water",
        "tafsir": {
          "key": "13:35",
          "ref": "Tafsir Ibn Kathir (Abridged), 13:35",
          "lines": [
            "(Underneath it rivers flow,) these rivers flow in the various parts and grades of Paradise and wherever its people wish they flow and gush forth for them."
          ]
        }
      },
      {
        "s": 41,
        "ayahs": [
          30
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "41:30",
          "ref": "Tafsir Ibn Kathir (Abridged), 41:30",
          "lines": [
            "(But receive the glad tidings of Paradise which you have been promised!)",
            "(nor grieve!) `for what you have left behind of worldly things, children, family, wealth and debt, for we will take care of it for you.'"
          ]
        }
      },
      {
        "s": 89,
        "ayahs": [
          27,
          28,
          29,
          30
        ],
        "theme": "garden",
        "tafsir": {
          "key": "89:27",
          "ref": "Tafsir Ibn Kathir (Abridged), 89:27-30",
          "lines": [
            "In reference to the pure and tranquil soul -- which is always at rest and abiding by the truth it will be said to it,",
            "(O tranquil soul! Come back to your Lord.) meaning, to His company, His reward and what He has prepared for His servants in His Paradise."
          ]
        }
      },
      {
        "s": 3,
        "ayahs": [
          133
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "3:133",
          "ref": "Tafsir Ibn Kathir (Abridged), 3:133",
          "lines": [
            "Allah encourages His servants to perform righteous deeds and to rush to accomplish the acts of obedience."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 3244,
      "ref": "Sahih al-Bukhari 3244",
      "lines": [
        "\"Allah said, \"I have prepared for My Pious slaves things which have never been seen by an eye, or heard by an ear, or imagined by a human being.\" If you wish, you can recite this Verse from the Holy Qur'an:--\"No soul knows what is kept hidden for them, of joy as a reward for what they used to do"
      ]
    },
    "words": 251
  },
  {
    "id": "c-prayer",
    "kind": "collection",
    "title": "Prayer in the Quran",
    "items": [
      {
        "s": 20,
        "ayahs": [
          14
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "20:14",
          "ref": "Tafsir Ibn Kathir (Abridged), 20:14",
          "lines": [
            "This is the first obligation upon all responsible people of age, that they know that there is no God worthy of worship except Allah alone, Who has no partners.",
            "It has also been said that it means, \"And establish the prayer whenever you remember Me.\""
          ]
        }
      },
      {
        "s": 20,
        "ayahs": [
          132
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "20:132",
          "ref": "Tafsir Ibn Kathir (Abridged), 20:132",
          "lines": [
            "(And enjoin the Salah on your family, and be patient in offering them.) This means to save them from the punishment of Allah by the establishment of the prayer, and you also be patient in performing it.",
            "This means that if you establish the prayer, your sustenance will come to you from where you did not expect."
          ]
        }
      },
      {
        "s": 23,
        "ayahs": [
          1,
          2
        ],
        "theme": "garden",
        "tafsir": {
          "key": "23:1",
          "ref": "Tafsir Ibn Kathir (Abridged), 23:1-2",
          "lines": [
            "(Successful indeed are the believers) means, they have attained victory and are blessed, for they have succeeded. These are the believers who have the following characteristics:",
            "Khushu` in prayer is only attained by the one who has emptied his heart totally, who does not pay attention to anything else besides it, and who prefers it above all else."
          ]
        }
      },
      {
        "s": 62,
        "ayahs": [
          9
        ],
        "theme": "desert",
        "tafsir": {
          "key": "62:9",
          "ref": "Tafsir Ibn Kathir (Abridged), 62:9",
          "lines": [
            "Friday is called Al-Jumu`ah because it is derived from Al-Jam`, literally, gathering.",
            "The people of Islam gather weekly, on every Friday in the major places of worship."
          ]
        }
      },
      {
        "s": 11,
        "ayahs": [
          114
        ],
        "theme": "cosmos",
        "tafsir": {
          "key": "11:114",
          "ref": "Tafsir Ibn Kathir (Abridged), 11:114",
          "lines": [
            "(Verily, the good deeds remove the evil deeds.) This is saying that the performance of good deeds is an expiation of previous sins."
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 528,
      "ref": "Sahih al-Bukhari 528",
      "lines": [
        "\"If there was a river at the door of anyone of you and he took a bath in it five times a day would you notice any dirt on him?\" They said, \"Not a trace of dirt would be left.\" The Prophet (ﷺ) added, \"That is the example of the five prayers with which Allah blots out (annuls) evil deeds"
      ]
    },
    "words": 270
  },
  {
    "id": "c-charity",
    "kind": "collection",
    "title": "Charity in the Quran",
    "items": [
      {
        "s": 2,
        "ayahs": [
          261
        ],
        "theme": "garden",
        "tafsir": {
          "key": "2:261",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:261",
          "lines": [
            "This is a parable that Allah made of the multiplication of rewards for those who spend in His cause, seeking His pleasure.",
            "This Ayah indicates that Allah `grows' the good deeds for its doers, just as He grows the plant for whoever sows it in fertile land."
          ]
        }
      },
      {
        "s": 2,
        "ayahs": [
          274
        ],
        "theme": "dawn",
        "tafsir": {
          "key": "2:274",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:274",
          "lines": [
            "This Ayah praises those who spend in charity for Allah's sake, seeking His pleasure, day and night, publicly and in secret, including what one spends on his family."
          ]
        }
      },
      {
        "s": 2,
        "ayahs": [
          271
        ],
        "theme": "mountains",
        "tafsir": {
          "key": "2:271",
          "ref": "Tafsir Ibn Kathir (Abridged), 2:271",
          "lines": [
            "However, if there is an apparent wisdom behind disclosing the charity, such as the people imitating this righteous act, then disclosing it becomes better than concealing it."
          ]
        }
      },
      {
        "s": 3,
        "ayahs": [
          92
        ],
        "theme": "garden",
        "tafsir": {
          "key": "3:92",
          "ref": "Tafsir Ibn Kathir (Abridged), 3:92",
          "lines": [
            "\"Abu Talhah had more property than any other among the Ansar in Al-Madinah, and the most beloved of his property to him was Bayruha' garden, which was in front of the (Messenger's) Masjid.",
            "So I want to give it in charity in Allah's cause, and I expect its reward and compensation from Allah.",
            "Then Abu Talhah distributed that garden among his relatives and cousins.\""
          ]
        }
      },
      {
        "s": 57,
        "ayahs": [
          11
        ],
        "theme": "desert",
        "tafsir": {
          "key": "57:11",
          "ref": "Tafsir Ibn Kathir (Abridged), 57:11",
          "lines": [
            "(Who is he that will lend Allah a handsome loan:)",
            "`Umar bin Al-Khattab said that this Ayah refers to spending in Allah's cause.",
            "Abu Ad-Dahdah said, `Verily, I have given my garden as a loan to my Lord.'"
          ]
        }
      }
    ],
    "hadith": {
      "book": "bukhari",
      "n": 1410,
      "ref": "Sahih al-Bukhari 1410",
      "lines": [
        "\"If one gives in charity what equals one date-fruit from the honestly earned money and Allah accepts only the honestly earned money --Allah takes it in His right (hand) and then enlarges its reward for that person (who has given it), as anyone of you brings up his baby horse, so much so that it becomes as big as a mountain"
      ]
    },
    "words": 265
  },
]

const THEMES = ['dawn', 'cosmos', 'water', 'mountains', 'desert', 'sea', 'garden']
const ID_RE = /^[a-z][a-z0-9-]{1,23}$/
const DAY_RE = /^20\d\d-\d\d-\d\d$/
const KEY_RE = /^(\d{1,3}):(\d{1,3})$/
const tafsirApi = (key) => `https://api.quran.com/api/v4/tafsirs/169/by_ayah/${key}`
const hadithApi = (book, n) => `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-${book}/${n}.json`
const okLines = (l) => Array.isArray(l) && l.length > 0 && l.length <= 40 && l.every((x) => typeof x === 'string' && x.trim() === x && x.length >= 3 && x.length <= 900)
const okAyahs = (s, a) => Number.isInteger(s) && s >= 1 && s <= 114 && Array.isArray(a) && a.length > 0 && a.length <= 8 && a.every((x, i) => Number.isInteger(x) && x >= 1 && x <= 286 && (!i || x === a[i - 1] + 1))
const okTafsir = (t) => Boolean(t) && KEY_RE.test(String(t.key || '')) && typeof t.ref === 'string' && t.ref.length > 0 && t.ref.length <= 120 && okLines(t.lines)
const okHadith = (h) => h == null || (['bukhari', 'muslim'].includes(h.book) && Number.isInteger(h.n) && h.n >= 1 && h.n <= 8000 && typeof h.ref === 'string' && h.ref.length > 0 && h.ref.length <= 80 && okLines(h.lines))
const kindOf = (e) => (e && e.kind === 'collection' ? 'collection' : 'story')   // köhnə sxem (kind yoxdur) = hekayə

/** Sxem yoxlaması (mətnin özü render anında nəşrlə yoxlanır; burada forma). → true | false */
function validEntry(e) {
  if (!e || typeof e !== 'object' || !ID_RE.test(String(e.id || ''))) return false
  if (typeof e.title !== 'string' || !e.title.trim() || e.title.length > 100 || /[<>]/.test(e.title)) return false
  if (!okHadith(e.hadith)) return false
  if (kindOf(e) === 'collection') {
    return Array.isArray(e.items) && e.items.length >= 2 && e.items.length <= 8
      && e.items.every((it) => it && okAyahs(it.s, it.ayahs) && THEMES.includes(it.theme) && okTafsir(it.tafsir))
  }
  return THEMES.includes(e.theme) && okAyahs(e.s, e.ayahs) && okTafsir(e.tafsir)
}
const withApi = (t) => ({ ...t, api: tafsirApi(t.key) })
/** Hər element vahid formaya: items[] (hekayədə 1 element), hədisin API ünvanı. */
function normalise(e) {
  const kind = kindOf(e)
  const items = kind === 'collection'
    ? e.items.map((it) => ({ s: it.s, ayahs: it.ayahs, theme: it.theme, tafsir: withApi(it.tafsir) }))
    : [{ s: e.s, ayahs: e.ayahs, theme: e.theme, tafsir: withApi(e.tafsir) }]
  const first = items[0]
  return {
    ...e, kind, items, link: `/en/quran/${first.s}`,
    ...(kind === 'story' ? { tafsir: items[0].tafsir } : {}),
    hadith: e.hadith ? { ...e.hadith, api: hadithApi(e.hadith.book, e.hadith.n) } : null,
  }
}

const ALL = [...ENTRIES, ...COLLECTIONS].filter(validEntry).map(normalise)
// Hekayə yalnız xəritə xoreoqrafiyası (scripts/film/maps/<id>.js) HAZIR olanda rotasiyaya girir — yoxsa boş xəritə çəkilərdi.
// Yeni xoreoqrafiya əlavə edəndə id-ni bura yazın (content-reviewer yoxlamasından sonra).
const MAP_READY = new Set(['l3-123', 'l8-5', 'l8-42', 'l8-9', 'l3-121', 'l3-152', 'l33-9', 'l9-40', 'l48-25', 'l48-24', 'l9-25', 'l9-118', 'l17-1', 'l26-61', 'l110-1', 'l30-2',
  'l106-1', 'l95-1', 'l14-37', 'l2-127', 'l2-158', 'l22-27', 'l2-199', 'l28-22', 'l28-29', 'l37-139', 'l29-56', 'l72-1', 'l34-18'])   // content-reviewer təsdiqi 2026-12-30
// Sahib baxana qədər saxlanılır (həssas mövzu: Mədinə yəhudiləri)
const OWNER_REVIEW = new Set(['l59-2', 'l2-144'])
for (const e of ALL) if (e.kind === 'story' && (!MAP_READY.has(e.id) || OWNER_REVIEW.has(e.id))) e.hold = true
// shortsOnly: true — 2 dəqiqəyə çatmır: yalnız Shorts kəsikləri üçün (xəritə hazır olsa da uzun film rotasiyasına girmir)
const QUEUE = ALL.filter((e) => !e.hold && !e.shortsOnly)
// Yalnız Quran (server/quran-queue.js): QURAN_FROM günündən uzun video = tam surə; köhnə növbə keçmiş günlər / yüklənmiş videolar üçündür
const QURAN = require('./quran-queue'), { surahTitle } = require('./quran-names')
const surahEntry = (e) => (e ? { ...e, title: surahTitle(e.s), items: [{ s: e.s, ayahs: e.ayahs }], hadith: null } : null)
const byId = (id, list = ALL) => list.find((f) => f.id === id) || surahEntry(QURAN.longById(id))
// Yeni hekayələr yalnız bu gündən rotasiyadadır: növbənin uzunluğu dəyişəndə artıq çəkilmiş sabahkı filmin seçimi sürüşməsin.
const POOL2_FROM = '2027-01-03'
const POOL2 = new Set(['l106-1', 'l95-1', 'l14-37', 'l2-127', 'l2-158', 'l22-27', 'l2-199', 'l28-22', 'l28-29', 'l37-139', 'l29-56', 'l72-1', 'l34-18'])
// Çıxarılmış (silinmir): bütünlüklə dərəcəsiz Ibn Ishaq rəvayətinə söykənir — POOL2_FROM günündən seçilmir; əvvəlki günlər dəyişmir.
const RETIRED = new Set(['l8-5'])
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const epochOf = (day) => Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000)
/** Növ daxilində deterministik "qarışıq" sıra: i = (k × addım) mod n (addım n ilə qarşılıqlı sadə) → n gündə hər biri bir dəfə. */
const pick = (list, k) => {
  const n = list.length
  const step = [7, 11, 13, 17, 19, 23, 29, 31].find((x) => gcd(x, n) === 1 && x % n !== 1) || 1
  return list[(((k * step) % n) + n) % n]
}
// CÜMƏ: içində Cümə ayəsi (62:9) olan yoxlanmış kolleksiya rotasiyadakı ÖZ günündən ən yaxın cüməyə çəkilir (həmin cümənin
// kolleksiyası ilə yerini dəyişir). Yeni mətn yoxdur, təkrar sayı artmır — hər kolleksiya yenə dövrdə bir dəfə çıxır.
// Əl-Kəhf elementi növbədə YOXDUR (docs/YOUTUBE.md → "Cümə"). Yalnız FRIDAY_FROM-dan sonra başlayan dövrlərdə: çəkilmiş filmlər sürüşməsin.
const FRIDAY_FROM = '2027-01-08'
const FRIDAY_IDS = new Set(['c-prayer'])
const isFriday = (ep) => ((ep % 7) + 7) % 7 === 1          // 1970-01-01 cümə axşamı idi
/** k-cı kolleksiya günü (gün nömrəsi 2k + 1) → element, cümə yerdəyişməsi ilə. */
function pickCollection(cols, k) {
  const n = cols.length, first = Math.floor(k / n) * n
  if (2 * first + 1 < epochOf(FRIDAY_FROM)) return pick(cols, k)
  const ks = Array.from({ length: n }, (_, i) => first + i)
  const own = ks.find((x) => FRIDAY_IDS.has(pick(cols, x).id))
  const fridays = ks.filter((x) => isFriday(2 * x + 1))
  if (own == null || !fridays.length) return pick(cols, k)
  const fri = fridays.reduce((a, b) => (Math.abs(b - own) < Math.abs(a - own) ? b : a))
  return pick(cols, k === fri ? own : k === own ? fri : k)
}
/**
 * Günün 1 uzun filmi. Növlər gün-gün NÖVBƏLƏŞİR (hekayə, kolleksiya, hekayə, …); növ boşdursa digəri.
 * Hər növ daxilində qarışıq sıra (yaxın günlərdə eyni hadisənin videoları ardıcıl gəlmir). hold: true — atlanır. → entry | null
 */
function forDay(day, list = QUEUE) {
  if (!DAY_RE.test(String(day || ''))) return null
  if (list === QUEUE && QURAN.isOn(day)) return surahEntry(QURAN.longForDay(day))
  const live = list.filter((e) => !e.hold && !(day < POOL2_FROM ? POOL2.has(e.id) : RETIRED.has(e.id)))
  const stories = live.filter((e) => e.kind !== 'collection'), cols = live.filter((e) => e.kind === 'collection')
  if (!stories.length && !cols.length) return null
  const ep = epochOf(day)
  if (!cols.length || !stories.length) return pick(stories.length ? stories : cols, ep)   // yalnız bir növ var — hər gün ondan
  return ep % 2 === 1 ? pickCollection(cols, Math.floor(ep / 2)) : pick(stories, Math.floor(ep / 2))
}

module.exports = { FRIDAY_FROM, FRIDAY_IDS, POOL2, POOL2_FROM, RETIRED, QUEUE, ALL, ENTRIES, COLLECTIONS, forDay, byId, validEntry, normalise, tafsirApi, hadithApi, THEMES }
