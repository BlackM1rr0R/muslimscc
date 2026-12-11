// AVTOMATİK YARADILIB — scripts/build-hadith-sources.mjs (əl ilə dəyişməyin)
// Kiçik vidjetlərin hədisləri — src/data/hadiths.js qeydinin OLDUĞU KİMİ surəti (1 MB-lıq faylı yükləməsinlər deyə):
//   ar — hadith-api ərəb mətninin matnı (isnaddan sonrası), text — HadeethEnc.com tərcüməsi (he — id), g — dərəcə.
//   Tərcümə olmayan dildə ərəbcə + "lisenziyalı tərcümə yoxdur" (components/HeCredit.jsx → HadithTr).
// İstifadə: muddWater 1602, jamaat 35, jamaat 1915, jumua 347, jumua 870, jumua 1037, QiyamMode 1808, donate 546, donate 312, donate 552, donate 629. Yoxlama: tests/unit/hadith-text-verbatim.test.js, hadith-licensed-translations.test.js.
export const HADITH_SNIPPETS = {
 "35": {
  "id": 35,
  "source": "Buxari 645",
  "ar": "صَلاَةُ الْجَمَاعَةِ تَفْضُلُ صَلاَةَ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً ‏\"‏‏.‏",
  "text": {},
  "g": {
   "g": "s",
   "gb": "bukhari"
  }
 },
 "56": {
  "id": 56,
  "source": "Muslim 1631",
  "ar": "إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلاَّ مِنْ ثَلاَثَةٍ إِلاَّ مِنْ صَدَقَةٍ جَارِيَةٍ أَوْ عِلْمٍ يُنْتَفَعُ بِهِ أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ ‏\"‏ ‏.‏",
  "he": "65566",
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) rəvayət edilir ki, Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) buyurdu: \"İnsan vəfat etdikdə üç əməldən başqa bütün əməlləri dayanar: bu davamlı sədəqə, fayda verən elm və ya onun üçün dua edən saleh övladdır\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"When a person dies, his deeds come to an end except for three things: ongoing charity, beneficial knowledge, or a pious child who supplicates for him.\"",
   "ru": "Абу Хурайра (да будет доволен им Аллах) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: «Когда человек умирает, все его дела прекращаются, за исключением трёх: это непрерывная милостыня, знание, приносящее пользу, и праведный ребёнок, обращающийся к Аллаху с доброй мольбой за него».",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Bir insan öldüğü zaman, üç ameli dışında bütün amellerinin sevabı kesilir: Sadaka-i câriye, kendisinden faydalanılan ilim ve kendisine dua eden salih evlat.»"
  },
  "g": {
   "g": "s",
   "gb": "muslim"
  }
 },
 "159": {
  "id": 159,
  "source": "Buxari 1442",
  "ar": "مَا مِنْ يَوْمٍ يُصْبِحُ الْعِبَادُ فِيهِ إِلاَّ مَلَكَانِ يَنْزِلاَنِ فَيَقُولُ أَحَدُهُمَا اللَّهُمَّ أَعْطِ مُنْفِقًا خَلَفًا، وَيَقُولُ الآخَرُ اللَّهُمَّ أَعْطِ مُمْسِكًا تَلَفًا ‏\"‏‏.‏",
  "he": "3379",
  "text": {
   "en": "Abu Hurayrah (may Allah be pleased with him) reported that the Prophet (may Allah's peace and blessings be upon him) said: \"There is no day wherein the slaves reach the morning except that two angels descend. One of them says: O Allah, give the spender compensation; whereas the other one says: O Allah, give the withholder damage.\"",
   "ru": "Абу Хурайра (да будет доволен им Аллах) передаёт, что Пророк (мир ему и благословение Аллаха) сказал: «Каждый день, когда рабы [Аллаха] встают утром, непременно нисходят два ангела. Один из них говорит: “О Аллах, даруй расходующему [ради Тебя] благое возмещение!” А второй говорит: “О Аллах, пошли удерживающему ущерб!”».",
   "tr": "Ebu Hureyre –radıyallahu anh-’dan rivayet edildiğine göre Nebi -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Kulların sabaha eriştiği her gün, gökten iki melek iner. Onlardan biri: 'Allah'ım! Hayır yolunda harcayan (infak eden) kişiye harcadığının yerine yenisini ver' diye dua eder. Diğeri de: 'Allah'ım! Cimrilik edip vermeyenin malını telef et (yok et)' diye beddua eder.»"
  },
  "g": {
   "g": "s",
   "gb": "bukhari"
  }
 },
 "193": {
  "id": 193,
  "source": "Muslim 656",
  "ar": "مَنْ صَلَّى الْعِشَاءَ فِي جَمَاعَةٍ فَكَأَنَّمَا قَامَ نِصْفَ اللَّيْلِ وَمَنْ صَلَّى الصُّبْحَ فِي جَمَاعَةٍ فَكَأَنَّمَا صَلَّى اللَّيْلَ كُلَّهُ ‏\"‏ ‏.‏",
  "text": {},
  "g": {
   "g": "s",
   "gb": "muslim"
  }
 },
 "312": {
  "id": 312,
  "source": "Buxari 1410",
  "ar": "مَنْ تَصَدَّقَ بِعَدْلِ تَمْرَةٍ مِنْ كَسْبٍ طَيِّبٍ ـ وَلاَ يَقْبَلُ اللَّهُ إِلاَّ الطَّيِّبَ ـ وَإِنَّ اللَّهَ يَتَقَبَّلُهَا بِيَمِينِهِ، ثُمَّ يُرَبِّيهَا لِصَاحِبِهِ كَمَا يُرَبِّي أَحَدُكُمْ فَلُوَّهُ حَتَّى تَكُونَ مِثْلَ الْجَبَلِ ‏\"‏‏.‏ تَابَعَهُ سُلَيْمَانُ عَنِ ابْنِ دِينَارٍ‏.‏ وَقَالَ وَرْقَاءُ عَنِ ابْنِ دِينَارٍ، عَنْ سَعِيدِ بْنِ يَسَارٍ، عَنْ أَبِي هُرَيْرَةَ ـ رضى الله عنه ـ عَنِ النَّبِيِّ صلى الله عليه وسلم‏.‏ وَرَوَاهُ مُسْلِمُ بْنُ أَبِي مَرْيَمَ وَزَيْدُ بْنُ أَسْلَمَ وَسُهَيْلٌ عَنْ أَبِي صَالِحٍ عَنْ أَبِي هُرَيْرَةَ ـ رضى الله عنه ـ عَنِ النَّبِيِّ صلى الله عليه وسلم‏.‏",
  "he": "5862",
  "text": {
   "en": "Abu Hurayrah (may Allah be pleased with him) reported that the Prophet (may Allah's peace and blessings be upon him) said: \"He who gives in charity the value of a date which was lawfully earned, and Allah only accepts that which has been lawfully earned, then Allah will accept it with His right hand and nurture it for him, just as one of you nurtures his foal, until it becomes like a mountain.\"",
   "ru": "Абу Хурайра (да будет доволен им Аллах) передаёт, что Пророк (мир ему и благословение Аллаха) сказал: «Кто подаст в качестве милостыни что-нибудь, подобное финику, из своего имущества, приобретённого благим путём, — а Аллах не принимает ничего, кроме благого! — у того Аллах примет её Своей Правой рукой и станет выращивать [награду за] эту милостыню для подавшего её подобно тому, как любой из вас выращивает своего жеребёнка, пока не станет она размером с гору».",
   "tr": "Ebu Hureyre -radıyallahu anh'dan merfu olarak rivayet edildiğine göre Allah rasûlü -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Kim, helâl kazancından bir hurma kadar sadaka verirse, – ki Allah, helâlden başkasını kabul etmez– Allah o sadakayı sağı ile kabul eder. Sonra onu dağ gibi oluncaya kadar, herhangi birinizin tayını büyüttüğü gibi, sahibi adına ihtimamla büyütür.»"
  },
  "g": {
   "g": "s",
   "gb": "bukhari"
  }
 },
 "347": {
  "id": 347,
  "source": "Muslim 857",
  "ar": "مَنْ تَوَضَّأَ فَأَحْسَنَ الْوُضُوءَ ثُمَّ أَتَى الْجُمُعَةَ فَاسْتَمَعَ وَأَنْصَتَ غُفِرَ لَهُ مَا بَيْنَهُ وَبَيْنَ الْجُمُعَةِ وَزِيَادَةُ ثَلاَثَةِ أَيَّامٍ وَمَنْ مَسَّ الْحَصَى فَقَدْ لَغَا ‏\"‏ ‏.‏",
  "text": {},
  "g": {
   "g": "s",
   "gb": "muslim"
  }
 },
 "870": {
  "id": 870,
  "source": "Tirmizi 492",
  "ar": "مَنْ أَتَى الْجُمُعَةَ فَلْيَغْتَسِلْ ‏\"‏ ‏.‏ قَالَ وَفِي الْبَابِ عَنْ عُمَرَ وَأَبِي سَعِيدٍ وَجَابِرٍ وَالْبَرَاءِ وَعَائِشَةَ وَأَبِي الدَّرْدَاءِ ‏.‏ قَالَ أَبُو عِيسَى حَدِيثُ ابْنِ عُمَرَ حَدِيثٌ حَسَنٌ صَحِيحٌ ‏.‏",
  "text": {},
  "g": {
   "g": "s",
   "gb": "albani"
  }
 },
 "1028": {
  "id": 1028,
  "source": "Buxari 1145",
  "ar": "يَنْزِلُ رَبُّنَا تَبَارَكَ وَتَعَالَى كُلَّ لَيْلَةٍ إِلَى السَّمَاءِ الدُّنْيَا حِينَ يَبْقَى ثُلُثُ اللَّيْلِ الآخِرُ يَقُولُ مَنْ يَدْعُونِي فَأَسْتَجِيبَ لَهُ مَنْ يَسْأَلُنِي فَأُعْطِيَهُ مَنْ يَسْتَغْفِرُنِي فَأَغْفِرَ لَهُ ‏\"‏‏.‏",
  "he": "10412",
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) Allah Rəsulunun  (Allahın salavatı və salamı onun üzərinə olsun) belə söylədiyi rəvayət edilir: \"Hər gecə uca və müqəddəs Rəbbimiz gecənin son üçdə birində dünya səmasına enərək deyir: “Mənə dua edən varmı duasını qəbul edim? Məndən istəyən varmı ona istədiyini verim?  Məndən bağışlanma diləyən varmı onu bağışlayım?\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Our Lord, Glorified and Exalted, descends every night to the lowest heaven when the last third of the night remains and says: ‘Who supplicates Me so that I may answer him? Who asks Me so that I may give him? Who seeks forgiveness from Me so that I may forgive him?'\"",
   "ru": "Абу Хурайра (да будет доволен им Аллах) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: «С наступлением последней трети каждой ночи Всеблагой и Всевышний Господь наш нисходит к нижнему небу, говоря: “Кто станет обращаться ко Мне с мольбами, чтобы Я ответил ему? Кто станет просить Меня (о чём-нибудь), чтобы Я даровал ему (это)? Кто станет молить Меня о прощении, чтобы Я простил его?”».",
   "tr": "Ebu Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Her gece, Rabbimiz -Tebâreke ve Teâlâ- gecenin son üçte biri kaldığı zaman dünya semasına inerek şöyle buyurur: \"Bana kim dua eder, onun duasına icabet edeyim! Benden kim bir şey ister, ona dilediğini vereyim! Benden kim mağfiret diler, ona mağfiret edeyim!\"»"
  },
  "g": {
   "g": "s",
   "gb": "bukhari"
  }
 },
 "1037": {
  "id": 1037,
  "source": "Muslim 854",
  "ar": "خَيْرُ يَوْمٍ طَلَعَتْ عَلَيْهِ الشَّمْسُ يَوْمُ الْجُمُعَةِ فِيهِ خُلِقَ آدَمُ وَفِيهِ أُدْخِلَ الْجَنَّةَ وَفِيهِ أُخْرِجَ مِنْهَا ‏\"‏ ‏.‏",
  "text": {},
  "g": {
   "g": "s",
   "gb": "muslim"
  }
 },
 "1569": {
  "id": 1569,
  "source": "Muslim 2588",
  "ar": "مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ وَمَا زَادَ اللَّهُ عَبْدًا بِعَفْوٍ إِلاَّ عِزًّا وَمَا تَوَاضَعَ أَحَدٌ لِلَّهِ إِلاَّ رَفَعَهُ اللَّهُ ‏\"‏ ‏.‏",
  "he": "5512",
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) belə dediyi rəvayət edilir: \"Sədəqə, var-dövlətdən bir şey əksiltməz, nə qədər ki, qul mərhəmətlidir, əvəzində Allah da onun  izzətini artırar. Kim Allah üçün təvazökarlıq edərsə, Allah onu ucaldar\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Charity does not diminish wealth, and Allah does not increase a servant, on account of his forgiveness, except in honor, and no one humbles himself seeking the pleasure of Allah except that Allah will elevate him.\"",
   "ru": "От Абу Хурайры (да будет доволен им Аллах) передаётся, что Посланник Аллаха (да благословит его Аллах и приветствует) сказал: «Милостыня (садака) ничуть не уменьшает богатства. Аллах не добавит (Своему) рабу, про­щающему других, ничего, кроме славы, а любого, кто проявляет смирение ради Аллаха, Аллах непременно возвыша­ет».",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Sadaka vermek maldan bir şey eksiltmez. Allah hoşgörülü olan kulunun ancak izzetini artırır. Her kim Allah için tevazu gösterirse, Allah da onu yüceltir.»"
  },
  "g": {
   "g": "s",
   "gb": "muslim"
  }
 },
 "1602": {
  "id": 1602,
  "source": "Əbu Davud 93",
  "ar": "كَانَ رَسُولُ اللَّهِ صلى الله عليه وسلم يَغْتَسِلُ بِالصَّاعِ وَيَتَوَضَّأُ بِالْمُدِّ ‏.‏",
  "text": {},
  "g": {
   "g": "s",
   "gb": "albani"
  }
 }
}
