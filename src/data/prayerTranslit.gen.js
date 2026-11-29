// ═══════════════════════════════════════════════════════
// AVTOMATİK YARADILIB — scripts/build-prayer-translit.mjs (əl ilə dəyişməyin)
// Namaz zikrlərinin işarəli transliterasiyası: ZIKR[*].ar mətnindən qayda
// əsaslı çevirici ilə (scripts/arabic-translit-lib.mjs). ḥ≠h, ṣ≠s, ḍ, ṭ≠t,
// ẓ, ḏ≠z, ṯ, ʿ, ʾ, q≠k, ğ, x; ā ī ū — uzun sait; qoşa hərf — şəddə.
// ═══════════════════════════════════════════════════════
export const PRAYER_TRANSLIT = {
  'az-Latn': {
    takbir: "Allāhu əkbar",
    istiftah: "Subḥānəkallāhummə və biḥəmdik, və təbārakəsmuk, və təʿālā cədduk, və lā ilāhə ğayruk",
    taawwudh: "Əʿūḏu billāhi minəş-şəyṭānir-racīm",
    fatiha: "Bismillāhir-raḥmānir-raḥīm. Əl-ḥəmdu lillāhi rabbil-ʿāləmīn. Ar-raḥmānir-raḥīm. Māliki yəvmid-dīn. İyyākə nəʿbudu və iyyākə nəstəʿīn. İhdinaṣ-ṣirāṭal-mustəqīm. Ṣirāṭalləḏīnə ənʿəmtə ʿələyhim ğayril-mağḍūbi ʿələyhim və laḍ-ḍāllīn",
    amin: "Āmīn",
    ikhlas: "Qul huvallāhu əḥəd. Allāhuṣ-ṣaməd. Ləm yəlid və ləm yūləd. Və ləm yəkul ləhū kufuvən əḥəd",
    ruku: "Subḥānə rabbiyəl-ʿəẓīm",
    sami: "Səmiʿallāhu limən ḥəmidəh",
    rabbana: "Rabbənā və ləkəl-ḥəmd",
    sujud: "Subḥānə rabbiyəl-əʿlā",
    jalsa: "Rabbiğfir lī, rabbiğfir lī",
    tashahhud: "Ət-təḥiyyātu lillāhi vaṣ-ṣaləvātu vaṭ-ṭayyibāt, əs-səlāmu ʿələykə əyyuhən-nəbiyyu və raḥmətullāhi və bərakātuh, əs-səlāmu ʿələynā və ʿəlā ʿibādillāhiṣ-ṣāliḥīn, əşhədu ən lā ilāhə illallāh, və əşhədu ənnə muḥəmmədən ʿəbduhū və rasūluh",
    salawat: "Allāhummə ṣalli ʿəlā muḥəmmədin və ʿəlā āli muḥəmməd, kəmā ṣalləytə ʿəlā ibrāhīmə və ʿəlā āli ibrāhīm, innəkə ḥəmīdun məcīd, Allāhummə bārik ʿəlā muḥəmmədin və ʿəlā āli muḥəmməd, kəmā bāraktə ʿəlā ibrāhīmə və ʿəlā āli ibrāhīm, innəkə ḥəmīdun məcīd",
    arba: "Allāhummə innī əʿūḏu bikə min ʿəḏābi cəhənnəm, və min ʿəḏābil-qabr, və min fitnətil-məḥyā vəl-məmāt, və min şarri fitnətil-məsīḥid-dəccāl",
    salam: "Əs-səlāmu ʿələykum və raḥmətullāh",
    bismillah: "Bismillāh",
    wuduDua: "Əşhədu ən lā ilāhə illallāhu vəḥdəhū lā şərīkə ləh, və əşhədu ənnə muḥəmmədən ʿəbduhū və rasūluh",
  },
  'en-Latn': {
    takbir: "Allāhu akbar",
    istiftah: "Subḥānakallāhumma wa biḥamdik, wa tabārakasmuk, wa taʿālā jadduk, wa lā ilāha ghayruk",
    taawwudh: "Aʿūdhu billāhi minash-shayṭānir-rajīm",
    fatiha: "Bismillāhir-raḥmānir-raḥīm. Al-ḥamdu lillāhi rabbil-ʿālamīn. Ar-raḥmānir-raḥīm. Māliki yawmid-dīn. Iyyāka naʿbudu wa iyyāka nastaʿīn. Ihdinaṣ-ṣirāṭal-mustaqīm. Ṣirāṭalladhīna anʿamta ʿalayhim ghayril-maghḍūbi ʿalayhim wa laḍ-ḍāllīn",
    amin: "Āmīn",
    ikhlas: "Qul huwallāhu aḥad. Allāhuṣ-ṣamad. Lam yalid wa lam yūlad. Wa lam yakul lahū kufuwan aḥad",
    ruku: "Subḥāna rabbiyal-ʿaẓīm",
    sami: "Samiʿallāhu liman ḥamidah",
    rabbana: "Rabbanā wa lakal-ḥamd",
    sujud: "Subḥāna rabbiyal-aʿlā",
    jalsa: "Rabbighfir lī, rabbighfir lī",
    tashahhud: "At-taḥiyyātu lillāhi waṣ-ṣalawātu waṭ-ṭayyibāt, as-salāmu ʿalayka ayyuhan-nabiyyu wa raḥmatullāhi wa barakātuh, as-salāmu ʿalaynā wa ʿalā ʿibādillāhiṣ-ṣāliḥīn, ashhadu an lā ilāha illallāh, wa ashhadu anna muḥammadan ʿabduhū wa rasūluh",
    salawat: "Allāhumma ṣalli ʿalā muḥammadin wa ʿalā āli muḥammad, kamā ṣallayta ʿalā ibrāhīma wa ʿalā āli ibrāhīm, innaka ḥamīdun majīd, Allāhumma bārik ʿalā muḥammadin wa ʿalā āli muḥammad, kamā bārakta ʿalā ibrāhīma wa ʿalā āli ibrāhīm, innaka ḥamīdun majīd",
    arba: "Allāhumma innī aʿūdhu bika min ʿadhābi jahannam, wa min ʿadhābil-qabr, wa min fitnatil-maḥyā wal-mamāt, wa min sharri fitnatil-masīḥid-dajjāl",
    salam: "As-salāmu ʿalaykum wa raḥmatullāh",
    bismillah: "Bismillāh",
    wuduDua: "Ashhadu an lā ilāha illallāhu waḥdahū lā sharīka lah, wa ashhadu anna muḥammadan ʿabduhū wa rasūluh",
  },
  'tr-Latn': {
    takbir: "Allāhu ekbar",
    istiftah: "Subḥānekallāhumme ve biḥemdik, ve tebārakesmuk, ve teʿālā cedduk, ve lā ilāhe ğayruk",
    taawwudh: "Eʿūḏu billāhi mineş-şeyṭānir-racīm",
    fatiha: "Bismillāhir-raḥmānir-raḥīm. El-ḥemdu lillāhi rabbil-ʿālemīn. Ar-raḥmānir-raḥīm. Māliki yevmid-dīn. İyyāke neʿbudu ve iyyāke nesteʿīn. İhdinaṣ-ṣirāṭal-musteḳīm. Ṣirāṭalleḏīne enʿemte ʿeleyhim ğayril-mağḍūbi ʿeleyhim ve laḍ-ḍāllīn",
    amin: "Āmīn",
    ikhlas: "Ḳul huvallāhu eḥed. Allāhuṣ-ṣamed. Lem yelid ve lem yūled. Ve lem yekul lehū kufuven eḥed",
    ruku: "Subḥāne rabbiyel-ʿeẓīm",
    sami: "Semiʿallāhu limen ḥemideh",
    rabbana: "Rabbenā ve lekel-ḥemd",
    sujud: "Subḥāne rabbiyel-eʿlā",
    jalsa: "Rabbiğfir lī, rabbiğfir lī",
    tashahhud: "Et-teḥiyyātu lillāhi vaṣ-ṣalevātu vaṭ-ṭayyibāt, es-selāmu ʿeleyke eyyuhen-nebiyyu ve raḥmetullāhi ve berakātuh, es-selāmu ʿeleynā ve ʿelā ʿibādillāhiṣ-ṣāliḥīn, eşhedu en lā ilāhe illallāh, ve eşhedu enne muḥemmeden ʿebduhū ve rasūluh",
    salawat: "Allāhumme ṣalli ʿelā muḥemmedin ve ʿelā āli muḥemmed, kemā ṣalleyte ʿelā ibrāhīme ve ʿelā āli ibrāhīm, inneke ḥemīdun mecīd, Allāhumme bārik ʿelā muḥemmedin ve ʿelā āli muḥemmed, kemā bārakte ʿelā ibrāhīme ve ʿelā āli ibrāhīm, inneke ḥemīdun mecīd",
    arba: "Allāhumme innī eʿūḏu bike min ʿeḏābi cehennem, ve min ʿeḏābil-ḳabr, ve min fitnetil-meḥyā vel-memāt, ve min şarri fitnetil-mesīḥid-deccāl",
    salam: "Es-selāmu ʿeleykum ve raḥmetullāh",
    bismillah: "Bismillāh",
    wuduDua: "Eşhedu en lā ilāhe illallāhu veḥdehū lā şerīke leh, ve eşhedu enne muḥemmeden ʿebduhū ve rasūluh",
  },
}

// Hərf açarı: çətin hərf → profildəki işarə (çeviricinin öz cədvəlindən)
export const PRAYER_TRANSLIT_MARKS = {
  'az-Latn': {"ح":"ḥ","ه":"h","ص":"ṣ","س":"s","ض":"ḍ","ظ":"ẓ","ذ":"ḏ","ز":"z","ط":"ṭ","ت":"t","ع":"ʿ","ء":"ʾ","ق":"q","ك":"k","غ":"ğ","خ":"x","ث":"ṯ"},
  'en-Latn': {"ح":"ḥ","ه":"h","ص":"ṣ","س":"s","ض":"ḍ","ظ":"ẓ","ذ":"dh","ز":"z","ط":"ṭ","ت":"t","ع":"ʿ","ء":"ʾ","ق":"q","ك":"k","غ":"gh","خ":"kh","ث":"th"},
  'tr-Latn': {"ح":"ḥ","ه":"h","ص":"ṣ","س":"s","ض":"ḍ","ظ":"ẓ","ذ":"ḏ","ز":"z","ط":"ṭ","ت":"t","ع":"ʿ","ء":"ʾ","ق":"ḳ","ك":"k","غ":"ğ","خ":"ḫ","ث":"ṯ"},
}
