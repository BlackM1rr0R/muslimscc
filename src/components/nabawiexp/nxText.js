// ═══════════════════════════════════════════════════════
// /nabawi-expansions — «Məscidi-Nəbəvinin genişlənməsi» — interfeys və izah mətnləri (5 əsas dil).
// QAYDA: hər tarix və sahə nxData.js-dəki oxunmuş mənbədəndir; mənbələr fərqli deyəndə hər ikisi yazılır.
// Hədis mətni/mənası YOXDUR — yalnız mövzu adı və istinad. Fiqh hökmü yoxdur. Foto yoxdur.
// Say ifadələri bütöv cümlədir (times(n)).
// ═══════════════════════════════════════════════════════
const ruTimes = (n) => {
  const a = n % 10, b = n % 100
  return a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? 'раза' : 'раз'
}
const arTimes = (n) => (n === 2 ? 'نحو ضعفي مساحة المسجد الأول' : n <= 10 ? `نحو ${n} أضعاف مساحة المسجد الأول` : `نحو ${n} ضعفًا لمساحة المسجد الأول`)

export const NX_T = {
  az: {
    title: 'Məscidi-Nəbəvinin genişlənməsi',
    lead: 'Mədinədəki Peyğəmbər ﷺ məscidi hicrətin birinci ilində təxminən 1000 m² sahədə tikilib, bu gün isə həyətləri ilə birlikdə yüz minlərlə kvadratmetri tutur. Zaman sürgüsünü çəkin — plan dövrbədövr böyüyür; hər dövrün sahəsi və mənbəsi göstərilir.',
    how: 'Sürgünü sürüşdürün və ya «Oynat» düyməsini basın — görüntü hər dövrdə yeni sahəni kadra sığdırır.',
    planTitle: 'Dövrbədövr böyüyən plan',
    erasLabel: 'Genişlənmə dövrləri',
    eraOf: (i, n) => `Dövr ${i} / ${n}`,
    sliderLabel: 'Zaman',
    prev: 'Əvvəlki', next: 'Növbəti', play: 'Oynat', pause: 'Dayandır',
    north: 'Ş', unit: 'm',
    planLabel: (name) => `Məscidi-Nəbəvinin sxematik planı — ${name}: indiki sahə, əvvəlki dövrlərin konturları, Hücrə, minbər və Rövzənin mövqeyi`,
    legendCur: 'Bu dövrün sahəsi', legendOld: 'Əvvəlki dövrlər',
    hujrahOut: 'Hücrə — Aişənin otağı; bu gün Yaşıl günbəzin altındakı yer (TDV). Bu dövrdə otaqlar şərq divarına bitişik idi',
    hujrahIn: 'Hücrə — Aişənin otağı; bu gün Yaşıl günbəzin altındakı yer (TDV). Əl-Vəlidin genişlənməsindən bəri məscidin içindədir',
    minbar: 'Minbər (h. 7 və ya 8-də düzəldilib)',
    rawdah: 'Rövzə — Hücrə ilə minbər arası',
    schematic: 'Sxematik plan: hər dövrün forması mənbədəki sahəyə uyğun çəkilib, istiqamətlər mənbədəki qısa təsvirə görədir; dəqiq ölçülü rəsm deyil. İşarələr yalnız mövqeyi göstərir.',
    reduced: 'Hərəkət azaldılıb — plan yeni dövrə ani keçir.',
    sources: 'Mənbələr',
    area: (n) => `Sahə: təxminən ${n} m²`,
    areaAlt: (n) => `(digər rəqəm: ${n} m² — mənbələr fərqlidir)`,
    extra: {
      shade: (n) => `+ qərbdə ${n} m² kölgəli namaz sahəsi (ştrixli)`,
      court: (n) => `+ ətrafda ${n} m² həyət (ştrixli)`,
    },
    times: (n) => `İlk məsciddən təxminən ${n} dəfə böyük`,
    eras: {
      prophet1: { name: 'Peyğəmbərin ﷺ məscidi', when: 'h. 1 / 622–623',
        text: 'Hicrətdən sonra, Rəbiüləvvəl (sentyabr 622) ilə Şəvval (aprel 623) arasında tikilib. Daş təməl üzərində tək cərgə kərpicdən, təxminən adam boyu hündürlüyündə divar, üstü açıq; ölçüsü 60 × 70 zira (1022 m²). Şərq divarının cənub hissəsinə Peyğəmbərin ﷺ zövcələri üçün otaqlar tikilib. Qiblə əvvəl Qüdsə tərəf idi; hicrətdən on altı və ya on yeddi ay sonra Kəbəyə çevriləndə cənubdakı qapı bağlanıb, şimal divarında yeni qapı açılıb (TDV).' },
      prophet7: { name: 'Xeybərdən sonra genişlənmə', when: 'h. 7 / 628',
        text: 'Müsəlmanların sayı artdıqca məscid Xeybər dönüşündə qiblə tərəfindən başqa üç tərəfdən genişləndirilib və 100 × 100 zira (təxminən 2433 m²) ölçülü kvadrat plana çatıb (TDV). Minbər h. 7 və ya 8-ci ildə düzəldilib (TDV).' },
      umar: { name: 'Ömər ibn əl-Xəttab', when: 'h. 17 / 638',
        text: 'Ömər məscidin ətrafındakı bəzi evləri məscidə qatmaq üçün alıb; şimal divarı bir az geri çəkilib, ön divar bir sütun aralığı qədər irəli aparılıb. Qapıların sayı altıya çatıb, tavanın hündürlüyü 11 zira olub; ölçü 140 × 120 zira (4088 m²) olub. Döşəməyə Əqiq vadisindən gətirilən xırda daşlar döşənib (TDV).' },
      uthman: { name: 'Osman ibn Əffan', when: 'h. 29–30 / 649–650',
        text: 'Osman məscidi Rəbiüləvvəl 29-dan (noyabr 649) Məhərrəm 30-a (sentyabr 650) qədər genişləndirərək yenidən tikdirib; yonulmuş daş və əhəng işlədilib. Ölçü 170 × 130 və ya 160 × 130 zira (5378 və ya 5061,5 m²) olub (TDV).' },
      walid: { name: 'əl-Vəlid ibn Əbdülməlik', when: 'h. 88–91 / 707–710',
        text: 'Əməvi xəlifəsi əl-Vəlid h. 87 və ya 88-ci ildə Mədinə valisi Ömər ibn Əbdüləzizdən məscidi genişləndirməyi istəyib; iş h. 91-ci (710) ildə bitib. Peyğəmbərin ﷺ zövcələrinin otaqları məscidə qatılıb — Hücrə məscidin içinə düşüb. Şimal divarı 66,6 m, cənub divarı 82,63 m, qərb divarı 98,66 m — təxminən 7500 m². Minarə, niş şəkilli mehrab və şərəfə yeni ünsür kimi əlavə olunub (TDV).' },
      mahdi: { name: 'əl-Məhdi (Abbasi)', when: 'h. 161/162–165 / 777–782',
        // lang-ok[Vikipediya]: saytın adı (Wikipedia)
        text: 'Yalnız şimal tərəfə genişləndirilib və sahə təxminən 9309 m²-ə çatıb; sütunların sayı 290 olub (TDV). Vikipediya əlavə sahəni 2450 m² kimi verir — mənbələr fərqlidir.' },
      qaitbay: { name: 'Qayıtbay (Məmlük), yanğından sonra', when: 'h. 886–888 / 1481–1483',
        text: '13 Ramazan 886-da (5 noyabr 1481) cənub-şərq minarəsinə ildırım düşüb; yanğında Hücrənin üstündəki iç günbəzdən başqa iki tavan, minbər və məqsurə yanıb. Bərpa h. 888-ci (1483) ildə bitib; bundan sonra sahə 9429 m² olub (TDV).' },
      abdulmejid: { name: 'Sultan Əbdülməcid (Osmanlı)', when: 'h. 1266–1277 / 1849–1861',
        text: 'Osmanlı dövrünün ən böyük təmiri: qərar 1266-cı ilin əvvəlində (1849-un sonu) verilib, iş 1267-dən (1851) 1277-yə (1861) qədər görülüb. Bütün məscid yenilənib: qiblə divarı 86,25 m, şimal divarı 66 m, cəmi 10 939 m², 327 sütun. Yazıları xəttat Abdullah Zühdi yazıb (TDV).' },
      // lang-ok[Vikipediya]: saytın adı (Wikipedia)
      saudi1: { name: '1949/1951–1955 genişlənməsi (Kral Əbdüləziz)', nameNote: 'ad: Vikipediya', when: '1949/1951–1955',
        // lang-ok[Vikipediya]: saytın adı (Wikipedia)
        text: 'TDV: 1949-da başlayıb, 1955-də bitib, sahə 16 326 m²-ə çatıb; açılış mərasimi 22 oktyabr 1955-də olub. Vikipediya başlanğıcı 1951 (Kral Əbdüləziz), yeni minarələri 1952–1955 kimi verir — mənbələr fərqlidir. Qiblə tərəfindəki Osmanlı revaqları saxlanılıb, qalan hissə yenidən tikilib (TDV).' },
      // lang-ok[Vikipediya]: saytın adı (Wikipedia)
      faisal: { name: 'Kölgəli namaz sahələri, 1973–1974 (Kral Feysəl)', nameNote: 'ad: Vikipediya', when: '1973–1974',
        // lang-ok[Vikipediya]: saytın adı (Wikipedia)
        text: 'TDV: 1973-cü ildə məscidin qərb tərəfində namaz üçün 35 000 m² kölgəli sahə yaradılıb, bir müddət sonra ona 43 000 m² də əlavə olunub. Vikipediya: 1974-cü ildə Kral Feysəl məscidə 40 440 m² əlavə edib — mənbələr fərqlidir.' },
      // lang-ok[Vikipediya]: saytın adı (Wikipedia)
      fahd: { name: '1984–1994 genişlənməsi (Kral Fəhd)', nameNote: 'ad: Vikipediya', when: '1984/1985–1992/1994',
        // lang-ok[Vikipediya]: saytın adı (Wikipedia)
        text: 'Tarixdəki ən böyük genişlənmə: TDV onu 1984–1994, Vikipediya 1985–1992 kimi verir. Köhnə binanı şərq, qərb və şimaldan əhatə edən 82 000 m²-lik əlavə ilə sahə 98 326 m²-ə çatıb; damdakı 67 000 m²-lik namaz sahəsi ilə birlikdə 165 326 m² (TDV). 27 həyətin üstündə açılıb-bağlanan günbəzli dam var, hər biri 18 × 18 m (TDV, Vikipediya).' },
      later: { name: 'Həyətlər və sonrakı işlər', when: '1994-dən sonra',
        // lang-ok[Vikipediya]: saytın adı (Wikipedia)
        text: 'TDV: məscidi əhatə edən mərmər döşəli həyət 235 000 m²-dir; onunla birlikdə məscid eyni anda 650 000 nəfərin ibadət edə biləcəyi təxminən 400 000 m²-lik sahəyə çatıb. Vikipediya: 2010-cu ildə həyətlərə 250 açılıb-bağlanan nəhəng çətir qoyulub, onlar təxminən 143 000 m² sahəni kölgələyir; 2012-ci ildə yeni genişlənmə layihəsi elan olunub.' },
    },
    rawdahTitle: 'Rövzə',
    rawdahText: 'Rövzə (ər-Rövzətüş-Şərifə) Hücrə ilə minbər arasındadır. TDV-yə görə alimlər onun hüdudları və ifadənin həqiqi mənada, yoxsa məcazi olması barədə fərqli fikirlər söyləyiblər. Bu gün onun cənub tərəfi dəmir məhəccər və kitab rəfləri ilə ayrılıb; şərqdən qərbə təxminən 22 m, şimaldan cənuba 15 m — təxminən 330 m²-dir (TDV).',
    rawdahLabel: 'Rövzə barədə — Səhih əl-Buxaridə',
    virtueLabel: 'Üç məscid və bu məsciddə namaz barədə — Səhih əl-Buxaridə',
    readHadith: 'hədis kitabxanasında oxu',
    factsTitle: 'Bilirdinizmi?',
    facts: {
      cubit: 'TDV qeyd edir ki, mənbələrdəki fərqli ölçülər, ehtimal ki, əsas götürülən zira (arşın) vahidinin və onun metr qarşılığının fərqli olmasından irəli gəlir.',
      qibla: 'Məscidin ilk qibləsi Qüdsə tərəf idi; hicrətdən on altı və ya on yeddi ay sonra qiblə Kəbəyə çevriləndə yeni qiblə tərəfindəki qapı bağlanıb (TDV).',
      firstMinaret: 'Minarə, niş şəkilli mehrab və şərəfə məscidə ilk dəfə əl-Vəlidin genişlənməsində əlavə olunub (TDV).',
      // lang-ok[Vikipediya]: saytın adı (Wikipedia)
      domes: 'Kral Fəhdin genişlənməsində 27 həyətin üstünü rels üzərində hərəkət edən, havaya görə açılıb-bağlanan günbəzli dam örtür (TDV, Vikipediya).',
      columns: 'Sütunların sayı: əl-Məhdidən sonra 290, Əbdülməciddən sonra 327 (TDV).',
      rawdahSize: 'Rövzənin qərb tərəfində III Muradın hədiyyəsi olan minbər, ortasında Qayıtbay dövründən qalan mehrab durur (TDV).',
    },
    allSourcesTitle: 'Bütün mənbələr',
    noteTitle: 'Bu səhifə haqqında',
    note: 'Plan sxematikdir: formalar mənbədəki sahələrə uyğun çəkilib, dəqiq ölçülü rəsm deyil. Hücrə yalnız mövqe nöqtəsi kimi göstərilir; şəkil və foto yoxdur. Hədis mətni yazılmayıb — yalnız saytın hədis kitabxanasına istinad var.',
    relTitle: 'Əlaqəli bölmələr',
  },

  en: {
    title: 'Expansions of the Prophet’s Mosque',
    lead: 'The Prophet’s ﷺ Mosque in Madinah was built in the first year after the Hijra on about 1000 m²; today, with its courtyards, it covers hundreds of thousands of square metres. Drag the time slider — the plan grows era by era, with each era’s area and its source.',
    how: 'Move the slider or press “Play” — the view zooms out to fit each new footprint.',
    planTitle: 'The plan, era by era',
    erasLabel: 'Eras of expansion',
    eraOf: (i, n) => `Era ${i} of ${n}`,
    sliderLabel: 'Time',
    prev: 'Previous', next: 'Next', play: 'Play', pause: 'Pause',
    north: 'N', unit: 'm',
    planLabel: (name) => `Schematic plan of the Prophet’s Mosque — ${name}: the current footprint, outlines of earlier eras, and the positions of the Hujrah, the minbar and the Rawdah`,
    legendCur: 'Footprint in this era', legendOld: 'Earlier eras',
    hujrahOut: 'Hujrah (Hücre-i saâdet) — the room of Aisha; today the place under the Green Dome (TDV). In this era the rooms adjoined the east wall',
    hujrahIn: 'Hujrah (Hücre-i saâdet) — the room of Aisha; today the place under the Green Dome (TDV). Inside the mosque since al-Walid’s expansion',
    minbar: 'Minbar (made in 7 or 8 AH)',
    rawdah: 'Rawdah — between the Hujrah and the minbar',
    schematic: 'Schematic plan: each era’s shape is drawn to match the area in the source, and directions follow the source’s short description; it is not a measured drawing. The markers show positions only.',
    reduced: 'Motion is reduced — the plan switches to the new era at once.',
    sources: 'Sources',
    area: (n) => `Area: about ${n} m²`,
    areaAlt: (n) => `(other figure: ${n} m² — sources vary)`,
    extra: {
      shade: (n) => `+ ${n} m² shaded prayer area to the west (hatched)`,
      court: (n) => `+ ${n} m² of courtyards around it (hatched)`,
    },
    times: (n) => `About ${n} times the first mosque`,
    eras: {
      prophet1: { name: 'The Prophet’s ﷺ mosque', when: '1 AH / 622–623',
        text: 'Built after the Hijra, between Rabi al-Awwal (September 622) and Shawwal (April 623): a wall of single-row mud brick on a stone foundation, about a man’s height, open to the sky; 60 × 70 cubits (1022 m²). Rooms for the Prophet’s ﷺ wives were built against the southern part of the east wall. The qibla first faced Jerusalem; when it was turned towards the Kaaba sixteen or seventeen months after the Hijra, the southern door was closed and a new door opened in the north wall (TDV).' },
      prophet7: { name: 'Enlarged after Khaybar', when: '7 AH / 628',
        text: 'As the Muslims grew in number, the mosque was enlarged on the return from Khaybar on three sides, all except the qibla side, into a square of 100 × 100 cubits (about 2433 m²) (TDV). The minbar was made in 7 or 8 AH (TDV).' },
      umar: { name: 'Umar ibn al-Khattab', when: '17 AH / 638',
        text: 'Umar acquired some houses around the mosque to add them to it; the north wall was moved back a little and the front wall moved forward by one column interval. There were now six doors and a roof 11 cubits high; the size became 140 × 120 cubits (4088 m²). The floor was laid with small stones brought from the Aqiq valley (TDV).' },
      uthman: { name: 'Uthman ibn Affan', when: '29–30 AH / 649–650',
        text: 'Uthman enlarged and rebuilt the mosque from Rabi al-Awwal 29 (November 649) to Muharram 30 (September 650), using dressed stone and lime. Its size became 170 × 130 or 160 × 130 cubits (5378 or 5061.5 m²) (TDV).' },
      walid: { name: 'al-Walid ibn Abd al-Malik', when: '88–91 AH / 707–710',
        text: 'In 87 or 88 AH the Umayyad caliph al-Walid asked his governor of Madinah, Umar ibn Abd al-Aziz, to enlarge the mosque; the work ended in 91 AH (710). The rooms of the Prophet’s ﷺ wives were taken into the mosque, so the Hujrah came inside it. North wall 66.6 m, south wall 82.63 m, west wall 98.66 m — about 7500 m². A minaret, a niche-shaped mihrab and a minaret balcony were added as new elements (TDV).' },
      mahdi: { name: 'al-Mahdi (Abbasid)', when: '161/162–165 AH / 777–782',
        text: 'Enlarged to the north only, reaching about 9309 m²; the number of columns reached 290 (TDV). Wikipedia gives the addition as 2450 m² — sources vary.' },
      qaitbay: { name: 'Qaitbay (Mamluk), after the fire', when: '886–888 AH / 1481–1483',
        text: 'On 13 Ramadan 886 (5 November 1481) lightning struck the south-eastern minaret; the fire burned both ceilings, the minbar and the maqsura — all except the inner dome over the Hujrah. The renewal was finished in 888 AH (1483); afterwards the area was 9429 m² (TDV).' },
      abdulmejid: { name: 'Sultan Abdulmejid (Ottoman)', when: '1266–1277 AH / 1849–1861',
        text: 'The largest Ottoman rebuilding: decided at the start of 1266 (late 1849) and carried out from 1267 (1851) to 1277 (1861). The whole mosque was renewed: qibla wall 86.25 m, north wall 66 m, 10,939 m² in all, with 327 columns. The calligrapher Abdullah Zühdi wrote its inscriptions (TDV).' },
      saudi1: { name: 'The 1949/1951–1955 expansion (King Abdulaziz)', nameNote: 'name: Wikipedia', when: '1949/1951–1955',
        text: 'TDV: begun in 1949 and finished in 1955, reaching 16,326 m², with an opening ceremony on 22 October 1955. Wikipedia dates the start to 1951 (King Abdulaziz) and the new minarets to 1952–1955 — sources vary. The Ottoman halls on the qibla side were kept and the rest was rebuilt (TDV).' },
      faisal: { name: 'Shaded prayer areas, 1973–1974 (King Faisal)', nameNote: 'name: Wikipedia', when: '1973–1974',
        text: 'TDV: in 1973 a 35,000 m² shaded prayer area was created on the west side of the mosque, and later another 43,000 m² was added. Wikipedia: in 1974 King Faisal added 40,440 m² to the mosque — sources vary.' },
      fahd: { name: 'The 1984–1994 expansion (King Fahd)', nameNote: 'name: Wikipedia', when: '1984/1985–1992/1994',
        text: 'The largest expansion in its history: TDV dates it 1984–1994, Wikipedia 1985–1992. An 82,000 m² addition surrounding the old building on the east, west and north brought the mosque to 98,326 m²; with 67,000 m² of prayer space on the roof, 165,326 m² (TDV). Twenty-seven courtyards have domed roofs that slide open and shut, each 18 × 18 m (TDV, Wikipedia).' },
      later: { name: 'Courtyards and later work', when: 'after 1994',
        text: 'TDV: the marble-paved courtyard around the mosque covers 235,000 m²; with it the mosque reaches about 400,000 m², where 650,000 people can pray at once. Wikipedia: in 2010, 250 giant retractable umbrellas were installed in the courtyards, shading about 143,000 m², and a new expansion project was announced in 2012.' },
    },
    rawdahTitle: 'The Rawdah',
    rawdahText: 'The Rawdah (al-Rawdah al-Sharifah) lies between the Hujrah and the minbar. According to TDV, scholars have held different views on its extent and on whether the expression is meant literally or figuratively. Today its southern side is marked by iron railings and bookshelves; it measures about 22 m east to west and 15 m north to south — about 330 m² (TDV).',
    rawdahLabel: 'On the Rawdah — in Sahih al-Bukhari',
    virtueLabel: 'On the three mosques and on prayer in this mosque — in Sahih al-Bukhari',
    readHadith: 'read in the hadith library',
    factsTitle: 'Did you know?',
    facts: {
      cubit: 'TDV notes that the different measurements in the sources probably come from different values of the cubit (dhira) and of its metric equivalent.',
      qibla: 'The mosque’s first qibla faced Jerusalem; when it was turned to the Kaaba sixteen or seventeen months after the Hijra, the door on the new qibla side was closed (TDV).',
      firstMinaret: 'A minaret, a niche-shaped mihrab and a minaret balcony were first added to the mosque in al-Walid’s rebuilding (TDV).',
      domes: 'In King Fahd’s expansion, 27 courtyards are covered by domed roofs that move on rails and open or close with the weather (TDV, Wikipedia).',
      columns: 'Number of columns: 290 after al-Mahdi, 327 after Abdulmejid (TDV).',
      rawdahSize: 'On the west side of the Rawdah stands the minbar given by Murad III, and in its middle the mihrab from the time of Qaitbay (TDV).',
    },
    allSourcesTitle: 'All sources',
    noteTitle: 'About this page',
    note: 'The plan is schematic: the shapes are drawn to match the areas in the sources and are not measured drawings. The Hujrah is shown only as a position marker; there are no pictures or photographs. No hadith text is written here — only references to the site’s hadith library.',
    relTitle: 'Related sections',
  },

  ru: {
    title: 'Расширения Мечети Пророка',
    lead: 'Мечеть Пророка ﷺ в Медине построили в первый год после хиджры примерно на 1000 м², а сегодня вместе с дворами она занимает сотни тысяч квадратных метров. Двигайте ползунок времени — план растёт от эпохи к эпохе, с площадью и источником для каждой.',
    how: 'Двигайте ползунок или нажмите «Воспроизвести» — план отдаляется, чтобы вместить новую площадь.',
    planTitle: 'План от эпохи к эпохе',
    erasLabel: 'Эпохи расширения',
    eraOf: (i, n) => `Эпоха ${i} из ${n}`,
    sliderLabel: 'Время',
    prev: 'Назад', next: 'Далее', play: 'Воспроизвести', pause: 'Пауза',
    north: 'С', unit: 'м',
    planLabel: (name) => `Схематический план Мечети Пророка — ${name}: площадь этой эпохи, контуры прежних эпох, положение Худжры, минбара и Рауды`,
    legendCur: 'Площадь этой эпохи', legendOld: 'Прежние эпохи',
    // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
    hujrahOut: 'Худжра — комната Аиши; сегодня место под Зелёным куполом (Исламская энциклопедия TDV). В эту эпоху комнаты примыкали к восточной стене',
    // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
    hujrahIn: 'Худжра — комната Аиши; сегодня место под Зелёным куполом (Исламская энциклопедия TDV). Со времени расширения аль-Валида — внутри мечети',
    minbar: 'Минбар (сделан в 7 или 8 г. х.)',
    rawdah: 'Рауда — между Худжрой и минбаром',
    schematic: 'Схематический план: форма каждой эпохи начерчена по площади из источника, направления — по краткому описанию в нём; это не обмерный чертёж. Метки показывают только положение.',
    reduced: 'Движение уменьшено — план сразу переходит к новой эпохе.',
    sources: 'Источники',
    area: (n) => `Площадь: около ${n} м²`,
    areaAlt: (n) => `(другая цифра: ${n} м² — источники расходятся)`,
    extra: {
      shade: (n) => `+ ${n} м² затенённой площадки для молитвы на западе (штриховка)`,
      court: (n) => `+ ${n} м² дворов вокруг (штриховка)`,
    },
    times: (n) => `Примерно в ${n} ${ruTimes(n)} больше первой мечети`,
    eras: {
      prophet1: { name: 'Мечеть Пророка ﷺ', when: '1 г. х. / 622–623',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Построена после хиджры, между раби аль-авваль (сентябрь 622) и шаввалем (апрель 623): стена в один ряд сырцового кирпича на каменном фундаменте, высотой примерно в рост человека, без крыши; 60 × 70 локтей (1022 м²). У южной части восточной стены построили комнаты для жён Пророка ﷺ. Сначала кибла была обращена к Иерусалиму; когда через шестнадцать или семнадцать месяцев после хиджры её обратили к Каабе, южную дверь закрыли и открыли новую в северной стене (Исламская энциклопедия TDV).' },
      prophet7: { name: 'Расширение после Хайбара', when: '7 г. х. / 628',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Когда мусульман стало больше, мечеть по возвращении из Хайбара расширили с трёх сторон, кроме стороны киблы, до квадрата 100 × 100 локтей (около 2433 м²) (Исламская энциклопедия TDV). Минбар сделали в 7 или 8 г. х. (Исламская энциклопедия TDV).' },
      umar: { name: 'Умар ибн аль-Хаттаб', when: '17 г. х. / 638',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Умар выкупил несколько домов вокруг мечети, чтобы присоединить их; северную стену немного отодвинули назад, а переднюю вынесли вперёд на один пролёт между колоннами. Дверей стало шесть, высота кровли — 11 локтей; размер — 140 × 120 локтей (4088 м²). Пол засыпали мелкими камнями из долины Акик (Исламская энциклопедия TDV).' },
      uthman: { name: 'Усман ибн Аффан', when: '29–30 гг. х. / 649–650',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Усман расширил и перестроил мечеть с раби аль-авваля 29 (ноябрь 649) по мухаррам 30 (сентябрь 650), используя тёсаный камень и известь. Размер стал 170 × 130 или 160 × 130 локтей (5378 или 5061,5 м²) (Исламская энциклопедия TDV).' },
      walid: { name: 'аль-Валид ибн Абд аль-Малик', when: '88–91 гг. х. / 707–710',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'В 87 или 88 г. х. омейядский халиф аль-Валид поручил наместнику Медины Умару ибн Абд аль-Азизу расширить мечеть; работы завершились в 91 г. х. (710). Комнаты жён Пророка ﷺ вошли в мечеть, и Худжра оказалась внутри неё. Северная стена — 66,6 м, южная — 82,63 м, западная — 98,66 м, всего около 7500 м². Как новые элементы добавили минарет, михраб в виде ниши и балкон минарета (Исламская энциклопедия TDV).' },
      mahdi: { name: 'аль-Махди (Аббасиды)', when: '161/162–165 гг. х. / 777–782',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Расширение только на север — примерно до 9309 м²; колонн стало 290 (Исламская энциклопедия TDV). Википедия называет прирост в 2450 м² — источники расходятся.' },
      qaitbay: { name: 'Каитбай (мамлюки), после пожара', when: '886–888 гг. х. / 1481–1483',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: '13 рамадана 886 (5 ноября 1481) молния ударила в юго-восточный минарет; в пожаре сгорели оба перекрытия, минбар и максура — всё, кроме внутреннего купола над Худжрой. Восстановление завершили в 888 г. х. (1483); после него площадь составила 9429 м² (Исламская энциклопедия TDV).' },
      abdulmejid: { name: 'Султан Абдул-Меджид (Османы)', when: '1266–1277 гг. х. / 1849–1861',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Самая большая османская перестройка: решение принято в начале 1266 г. (конец 1849), работы шли с 1267 (1851) по 1277 (1861). Обновили всю мечеть: стена киблы — 86,25 м, северная — 66 м, всего 10 939 м², 327 колонн. Надписи выполнил каллиграф Абдулла Зухди (Исламская энциклопедия TDV).' },
      saudi1: { name: 'Расширение 1949/1951–1955 годов (король Абдул-Азиз)', nameNote: 'имя: Википедия', when: '1949/1951–1955',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Исламская энциклопедия TDV: начато в 1949 и завершено в 1955 году, площадь достигла 16 326 м², торжественное открытие — 22 октября 1955 года. Википедия относит начало к 1951 году (король Абдул-Азиз), а новые минареты — к 1952–1955 годам: источники расходятся. Османские галереи со стороны киблы сохранили, остальное перестроили (Исламская энциклопедия TDV).' },
      faisal: { name: 'Затенённые площадки, 1973–1974 (король Фейсал)', nameNote: 'имя: Википедия', when: '1973–1974',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Исламская энциклопедия TDV: в 1973 году на западной стороне мечети устроили затенённую площадку для молитвы в 35 000 м², позднее добавили ещё 43 000 м². Википедия: в 1974 году король Фейсал добавил к мечети 40 440 м² — источники расходятся.' },
      fahd: { name: 'Расширение 1984–1994 годов (король Фахд)', nameNote: 'имя: Википедия', when: '1984/1985–1992/1994',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Крупнейшее расширение в истории: Исламская энциклопедия TDV датирует его 1984–1994, Википедия — 1985–1992 годами. Пристройка в 82 000 м², охватившая старое здание с востока, запада и севера, довела площадь до 98 326 м²; вместе с 67 000 м² для молитвы на крыше — 165 326 м² (Исламская энциклопедия TDV). Над 27 дворами — раздвижные купольные крыши, каждая 18 × 18 м (Исламская энциклопедия TDV, Википедия).' },
      later: { name: 'Дворы и дальнейшие работы', when: 'после 1994',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'Исламская энциклопедия TDV: мощёный мрамором двор вокруг мечети — 235 000 м²; вместе с ним мечеть занимает около 400 000 м², где одновременно могут молиться 650 000 человек. Википедия: в 2010 году во дворах установили 250 огромных складных зонтов, затеняющих около 143 000 м², а в 2012 году объявили о новом проекте расширения.' },
    },
    rawdahTitle: 'Рауда',
    // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
    rawdahText: 'Рауда (ар-Рауда аш-Шарифа) находится между Худжрой и минбаром. По данным Исламской энциклопедии TDV, учёные расходились во мнениях о её границах и о том, понимать ли это выражение буквально или иносказательно. Сегодня её южная сторона отмечена железной оградой и книжными полками; она занимает около 22 м с востока на запад и 15 м с севера на юг — около 330 м² (Исламская энциклопедия TDV).',
    rawdahLabel: 'О Рауде — в «Сахихе» аль-Бухари',
    virtueLabel: 'О трёх мечетях и о молитве в этой мечети — в «Сахихе» аль-Бухари',
    readHadith: 'читать в библиотеке хадисов',
    factsTitle: 'Знаете ли вы?',
    facts: {
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      cubit: 'Исламская энциклопедия TDV отмечает, что разные размеры в источниках, вероятно, связаны с тем, что за основу брали разный локоть (зира) и разный его перевод в метры.',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      qibla: 'Первая кибла мечети была обращена к Иерусалиму; когда через шестнадцать или семнадцать месяцев после хиджры её обратили к Каабе, дверь на новой стороне киблы закрыли (Исламская энциклопедия TDV).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      firstMinaret: 'Минарет, михраб в виде ниши и балкон минарета впервые появились в мечети при перестройке аль-Валида (Исламская энциклопедия TDV).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      domes: 'При расширении короля Фахда 27 дворов накрыты купольными крышами, которые ездят по рельсам и открываются или закрываются в зависимости от погоды (Исламская энциклопедия TDV, Википедия).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      columns: 'Число колонн: 290 после аль-Махди, 327 после Абдул-Меджида (Исламская энциклопедия TDV).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      rawdahSize: 'На западной стороне Рауды стоит минбар — дар Мурада III, а в середине — михраб времени Каитбая (Исламская энциклопедия TDV).',
    },
    allSourcesTitle: 'Все источники',
    noteTitle: 'Об этой странице',
    note: 'План схематичен: формы начерчены по площадям из источников, это не обмерные чертежи. Худжра показана только меткой положения; рисунков и фотографий нет. Текста хадисов здесь нет — только ссылки на библиотеку хадисов сайта.',
    relTitle: 'Связанные разделы',
  },

  tr: {
    title: 'Mescid-i Nebevî’nin genişlemeleri',
    lead: 'Medine’deki Mescid-i Nebevî hicretin ilk yılında yaklaşık 1000 m²’lik bir alana yapıldı; bugün avlularıyla birlikte yüz binlerce metrekareyi kaplıyor. Zaman kaydırıcısını çekin: plan dönem dönem büyür; her dönemin alanı ve kaynağı gösterilir.',
    how: 'Kaydırıcıyı oynatın ya da “Oynat” düğmesine basın; görünüm her yeni alanı kadraja sığdırır.',
    planTitle: 'Dönem dönem büyüyen plan',
    erasLabel: 'Genişleme dönemleri',
    eraOf: (i, n) => `Dönem ${i} / ${n}`,
    sliderLabel: 'Zaman',
    prev: 'Geri', next: 'İleri', play: 'Oynat', pause: 'Durdur',
    north: 'K', unit: 'm',
    planLabel: (name) => `Mescid-i Nebevî’nin şematik planı (${name}): bu dönemin alanı, önceki dönemlerin dış çizgileri, Hücre, minber ve Ravza’nın yeri`,
    legendCur: 'Bu dönemin alanı', legendOld: 'Önceki dönemler',
    hujrahOut: 'Hücre-i saâdet: Hz. Âişe’nin odası; bugün Yeşil Kubbe’nin altındaki yer (TDV). Bu dönemde odalar doğu duvarına bitişikti',
    hujrahIn: 'Hücre-i saâdet: Hz. Âişe’nin odası; bugün Yeşil Kubbe’nin altındaki yer (TDV). Velîd’in genişletmesinden beri mescidin içindedir',
    minbar: 'Minber (7 veya 8. yılda yapıldı)',
    rawdah: 'Ravza: Hücre ile minber arası',
    schematic: 'Şematik plan: her dönemin şekli kaynaktaki alana uygun çizilmiş, yönler kaynaktaki kısa tarife dayanır; ölçülü bir rölöve değildir. İşaretler yalnızca yeri gösterir.',
    reduced: 'Hareket azaltıldı; plan yeni döneme hemen geçer.',
    sources: 'Kaynaklar',
    area: (n) => `Alan: yaklaşık ${n} m²`,
    areaAlt: (n) => `(diğer rakam: ${n} m²; kaynaklar farklıdır)`,
    extra: {
      shade: (n) => `+ batıda ${n} m² gölgelikli namaz alanı (taralı)`,
      court: (n) => `+ çevrede ${n} m² avlu (taralı)`,
    },
    times: (n) => `İlk mescidden yaklaşık ${n} kat büyük`,
    eras: {
      prophet1: { name: 'Hz. Peygamber’in ﷺ mescidi', when: 'H. 1 / 622–623',
        text: 'Hicretten sonra, Rebîülevvel (Eylül 622) ile Şevval (Nisan 623) arasında yapıldı: taş temel üzerine tek sıra kerpiçten, bir adam boyu yüksekliğinde, üstü açık bir duvar; 60 × 70 zirâ (1022 m²). Doğu duvarının güney kısmına Hz. Peygamber’in ﷺ hanımları için odalar yapıldı. Kıble önce Kudüs’e yönelikti; hicretten on altı veya on yedi ay sonra Kâbe’ye çevrilince güneydeki kapı kapatılıp kuzey duvarında yeni bir kapı açıldı (TDV).' },
      prophet7: { name: 'Hayber’den sonra genişleme', when: 'H. 7 / 628',
        text: 'Müslümanların sayısı artınca mescid Hayber dönüşü kıble tarafı hariç üç tarafından genişletilerek 100 × 100 zirâ (yaklaşık 2433 m²) ebadında kare planlı hâle getirildi (TDV). Minber 7 veya 8. yılda yapıldı (TDV).' },
      umar: { name: 'Hz. Ömer', when: 'H. 17 / 638',
        text: 'Hz. Ömer çevredeki bazı evleri mescide katmak için istimlâk etti; kuzey duvarı biraz geriye çekildi, ön duvar sütunların aralığı kadar ileri alındı. Kapı sayısı altıya çıktı, tavan yüksekliği 11 zirâ oldu; boyutlar 140 × 120 zirâya (4088 m²) ulaştı. Zemin Akīk vadisinden getirilen küçük taşlarla kaplandı (TDV).' },
      uthman: { name: 'Hz. Osman', when: 'H. 29–30 / 649–650',
        text: 'Hz. Osman mescidi 29 yılının Rebîülevvelinden (Kasım 649) 30. yılın Muharremine (Eylül 650) kadar genişleterek yeniden yaptırdı; yontma taş ve kireç kullanıldı. Boyutlar 170 × 130 veya 160 × 130 zirâ (5378 veya 5061,5 m²) oldu (TDV).' },
      walid: { name: 'Velîd b. Abdülmelik', when: 'H. 88–91 / 707–710',
        text: 'Emevî Halifesi Velîd, 87 veya 88 yılında Medine Valisi Ömer b. Abdülazîz’den mescidi genişletmesini istedi; çalışmalar 91 (710) yılında tamamlandı. Hz. Peygamber’in ﷺ hanımlarının odaları mescide katıldı, böylece Hücre-i saâdet mescidin içine alındı. Kuzey duvarı 66,6 m, güney duvarı 82,63 m, batı duvarı 98,66 m; yaklaşık 7500 m². Minare, niş tarzı mihrap ve şerefe yeni unsurlar olarak eklendi (TDV).' },
      mahdi: { name: 'Mehdî (Abbâsî)', when: 'H. 161/162–165 / 777–782',
        text: 'Yalnızca kuzey yönünde genişletilerek yaklaşık 9309 m²’ye ulaştı; sütun sayısı 290 oldu (TDV). Vikipedi eklenen alanı 2450 m² olarak verir; kaynaklar farklıdır.' },
      qaitbay: { name: 'Kayıtbay (Memlük), yangından sonra', when: 'H. 886–888 / 1481–1483',
        text: '13 Ramazan 886’da (5 Kasım 1481) güneydoğu minaresine yıldırım düştü; yangında Hücre-i saâdeti örten iç kubbe hariç iki tavan, minber ve maksûre yandı. Yenileme 888 (1483) yılında tamamlandı; bunun ardından alan 9429 m² oldu (TDV).' },
      abdulmejid: { name: 'Sultan Abdülmecid (Osmanlı)', when: 'H. 1266–1277 / 1849–1861',
        text: 'Osmanlı döneminin en büyük imarı: karar 1266 başında (1849 sonları) verildi, çalışmalar 1267’den (1851) 1277’ye (1861) kadar sürdü. Bütün mescid yenilendi: kıble duvarı 86,25 m, kuzey duvarı 66 m, toplam 10.939 m², 327 sütun. Yazıları Hattat Abdullah Zühdi yazdı (TDV).' },
      saudi1: { name: '1949/1951–1955 genişletmesi (Kral Abdülaziz)', nameNote: 'ad: Vikipedi', when: '1949/1951–1955',
        text: 'TDV: 1949’da başlayıp 1955’te tamamlandı, alan 16.326 m²’ye ulaştı; açılış töreni 22 Ekim 1955’te yapıldı. Vikipedi başlangıcı 1951 (Kral Abdülaziz), yeni minareleri 1952–1955 olarak verir; kaynaklar farklıdır. Kıble tarafındaki Osmanlı revakları korundu, geri kalanı yeniden yapıldı (TDV).' },
      faisal: { name: 'Gölgelikli namaz alanları, 1973–1974 (Kral Faysal)', nameNote: 'ad: Vikipedi', when: '1973–1974',
        text: 'TDV: 1973’te mescidin batı tarafında namaz kılmak için 35.000 m²’lik gölgelik bir alan oluşturuldu, bir süre sonra buna 43.000 m²’lik bir ilâve daha yapıldı. Vikipedi: 1974’te Kral Faysal mescide 40.440 m² ekledi; kaynaklar farklıdır.' },
      fahd: { name: '1984–1994 genişletmesi (Kral Fahd)', nameNote: 'ad: Vikipedi', when: '1984/1985–1992/1994',
        text: 'Tarihindeki en büyük genişletme: TDV 1984–1994, Vikipedi 1985–1992 olarak verir. Eski yapıyı doğu, batı ve kuzeyden kuşatan 82.000 m²’lik ilâveyle alan 98.326 m²’ye ulaştı; damdaki 67.000 m²’lik namaz alanıyla birlikte 165.326 m² (TDV). 27 avlunun üzerinde açılıp kapanan kubbeli çatılar vardır; her biri 18 × 18 m’dir (TDV, Vikipedi).' },
      later: { name: 'Avlular ve sonraki çalışmalar', when: '1994’ten sonra',
        text: 'TDV: mescidi kuşatan mermer döşeli avlu 235.000 m²’dir; bununla birlikte mescid aynı anda 650.000 kişinin ibadet edebileceği yaklaşık 400.000 m²’lik bir alana ulaştı. Vikipedi: 2010’da avlulara 250 dev açılır kapanır şemsiye kuruldu, yaklaşık 143.000 m²’yi gölgeliyor; 2012’de yeni bir genişletme projesi duyuruldu.' },
    },
    rawdahTitle: 'Ravza',
    rawdahText: 'Ravza (Ravza-i Mutahhara) Hücre-i saâdet ile minber arasındadır. TDV’ye göre âlimler bu yerin genişliği ve ifadenin hakiki mi mecazi mi olduğu konusunda farklı görüşler ileri sürmüştür. Bugün güneyi demir korkuluk ve kitap raflarıyla sınırlanmıştır; doğudan batıya yaklaşık 22 m, kuzeyden güneye 15 m olmak üzere yaklaşık 330 m²’dir (TDV).',
    rawdahLabel: 'Ravza hakkında: Sahîh-i Buhârî’de',
    virtueLabel: 'Üç mescid ve bu mesciddeki namaz hakkında: Sahîh-i Buhârî’de',
    readHadith: 'hadis kütüphanesinde oku',
    factsTitle: 'Biliyor muydunuz?',
    facts: {
      cubit: 'TDV, kaynaklardaki farklı ölçülerin esas alınan zirâın (arşın) ve metrik karşılığının farklılığından kaynaklanmış olması gerektiğini belirtir.',
      qibla: 'Mescidin ilk kıblesi Kudüs’e yönelikti; hicretten on altı veya on yedi ay sonra kıble Kâbe’ye çevrilince yeni kıble tarafına gelen kapı kapatıldı (TDV).',
      firstMinaret: 'Minare, niş tarzı mihrap ve şerefe mescide ilk kez Velîd’in genişletmesinde eklendi (TDV).',
      domes: 'Kral Fahd genişletmesinde 27 avlunun üstünü raylar üzerinde hareket eden, hava şartlarına göre açılıp kapanan kubbeli çatılar örter (TDV, Vikipedi).',
      columns: 'Sütun sayısı: Mehdî’den sonra 290, Abdülmecid’den sonra 327 (TDV).',
      rawdahSize: 'Ravza’nın batı tarafında III. Murad’ın armağanı olan minber, ortasında Kayıtbay döneminden kalan mihrap yer alır (TDV).',
    },
    allSourcesTitle: 'Bütün kaynaklar',
    noteTitle: 'Bu sayfa hakkında',
    note: 'Plan şematiktir: şekiller kaynaklardaki alanlara uygun çizilmiştir, ölçülü rölöve değildir. Hücre-i saâdet yalnızca yer işaretiyle gösterilir; resim ve fotoğraf yoktur. Hadis metni yazılmamıştır; yalnızca sitenin hadis kütüphanesine atıf vardır.',
    relTitle: 'İlgili bölümler',
  },

  ar: {
    title: 'توسعات المسجد النبوي',
    lead: 'بُني المسجد النبوي في المدينة في السنة الأولى من الهجرة على نحو 1000 م²، وهو اليوم مع ساحاته يشغل مئات الآلاف من الأمتار المربعة. اسحب شريط الزمن: يكبر المسقط عصرًا بعد عصر، مع مساحة كل عصر ومصدرها.',
    how: 'حرّك الشريط أو اضغط «تشغيل»: يبتعد المنظر ليتسع للمساحة الجديدة.',
    planTitle: 'المسقط عصرًا بعد عصر',
    erasLabel: 'عصور التوسعة',
    eraOf: (i, n) => `العصر ${i} من ${n}`,
    sliderLabel: 'الزمن',
    prev: 'السابق', next: 'التالي', play: 'تشغيل', pause: 'إيقاف',
    north: 'ش', unit: 'م',
    planLabel: (name) => `مسقط تخطيطي للمسجد النبوي، ${name}: مساحة هذا العصر وحدود العصور السابقة ومواضع الحجرة والمنبر والروضة`,
    legendCur: 'مساحة هذا العصر', legendOld: 'العصور السابقة',
    // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
    hujrahOut: 'الحجرة النبوية: حجرة عائشة، وهي اليوم الموضع الذي تحت القبة الخضراء (موسوعة الإسلام (TDV))؛ وفي هذا العصر كانت الحجرات ملاصقة للجدار الشرقي',
    // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
    hujrahIn: 'الحجرة النبوية: حجرة عائشة، وهي اليوم الموضع الذي تحت القبة الخضراء (موسوعة الإسلام (TDV))؛ وهي داخل المسجد منذ توسعة الوليد',
    minbar: 'المنبر (صُنع سنة 7 أو 8 هـ)',
    rawdah: 'الروضة: بين الحجرة والمنبر',
    schematic: 'مسقط تخطيطي: رُسم شكل كل عصر على قدر المساحة في المصدر، والاتجاهات بحسب وصفه الموجز، وليس رسمًا مقيسًا. والعلامات تبيّن المواضع فقط.',
    reduced: 'الحركة مخفّضة: ينتقل المسقط إلى العصر الجديد فورًا.',
    sources: 'المصادر',
    area: (n) => `المساحة: نحو ${n} م²`,
    areaAlt: (n) => `(رقم آخر: ${n} م²، والمصادر مختلفة)`,
    extra: {
      shade: (n) => `+ ${n} م² مصلى مظلل في الغرب (مخطط)`,
      court: (n) => `+ ${n} م² ساحات حوله (مخطط)`,
    },
    times: (n) => arTimes(n),
    eras: {
      prophet1: { name: 'مسجد النبي ﷺ', when: '1 هـ / 622–623',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'بُني بعد الهجرة بين ربيع الأول (سبتمبر 622) وشوال (أبريل 623): جدار من صف واحد من اللبن على أساس من الحجارة، بارتفاع قامة رجل تقريبًا، بلا سقف؛ 60 × 70 ذراعًا (1022 م²). وبُنيت حجرات لأزواج النبي ﷺ عند الجزء الجنوبي من الجدار الشرقي. وكانت القبلة أولًا إلى بيت المقدس، فلما حُوّلت إلى الكعبة بعد ستة عشر أو سبعة عشر شهرًا من الهجرة أُغلق الباب الجنوبي وفُتح باب جديد في الجدار الشمالي (موسوعة الإسلام (TDV)).' },
      prophet7: { name: 'التوسعة بعد خيبر', when: '7 هـ / 628',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'لما كثر المسلمون وُسّع المسجد عند الرجوع من خيبر من ثلاث جهات عدا جهة القبلة، فصار مربعًا 100 × 100 ذراع (نحو 2433 م²) (موسوعة الإسلام (TDV)). وصُنع المنبر سنة 7 أو 8 هـ (موسوعة الإسلام (TDV)).' },
      umar: { name: 'عمر بن الخطاب', when: '17 هـ / 638',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'اشترى عمر بعض البيوت حول المسجد ليضمها إليه، فأُخّر الجدار الشمالي قليلًا وقُدّم الجدار الأمامي بقدر ما بين عمودين. وصارت الأبواب ستة وارتفاع السقف 11 ذراعًا، وبلغ 140 × 120 ذراعًا (4088 م²). وفُرشت الأرض بحصى صغير من وادي العقيق (موسوعة الإسلام (TDV)).' },
      uthman: { name: 'عثمان بن عفان', when: '29–30 هـ / 649–650',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'وسّع عثمان المسجد وأعاد بناءه من ربيع الأول 29 (نوفمبر 649) إلى المحرم 30 (سبتمبر 650) بالحجارة المنقوشة والجص. وصار 170 × 130 أو 160 × 130 ذراعًا (5378 أو 5061٫5 م²) (موسوعة الإسلام (TDV)).' },
      walid: { name: 'الوليد بن عبد الملك', when: '88–91 هـ / 707–710',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'طلب الخليفة الأموي الوليد سنة 87 أو 88 هـ من واليه على المدينة عمر بن عبد العزيز توسعة المسجد، وانتهى العمل سنة 91 هـ (710). وأُدخلت حجرات أزواج النبي ﷺ في المسجد، فصارت الحجرة داخله. الجدار الشمالي 66٫6 م، والجنوبي 82٫63 م، والغربي 98٫66 م؛ نحو 7500 م². وأضيفت المئذنة والمحراب المجوّف والشرفة عناصرَ جديدة (موسوعة الإسلام (TDV)).' },
      mahdi: { name: 'المهدي (العباسي)', when: '161/162–165 هـ / 777–782',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'وُسّع من جهة الشمال وحدها فبلغ نحو 9309 م²، وصار عدد الأعمدة 290 (موسوعة الإسلام (TDV)). وتذكر ويكيبيديا أن الزيادة 2450 م²، والمصادر مختلفة.' },
      qaitbay: { name: 'قايتباي (المملوكي) بعد الحريق', when: '886–888 هـ / 1481–1483',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'في 13 رمضان 886 (5 نوفمبر 1481) أصابت صاعقة المئذنة الجنوبية الشرقية، فاحترق السقفان والمنبر والمقصورة إلا القبة الداخلية فوق الحجرة. وتمّ التجديد سنة 888 هـ (1483)، وصارت المساحة بعده 9429 م² (موسوعة الإسلام (TDV)).' },
      abdulmejid: { name: 'السلطان عبد المجيد (العثماني)', when: '1266–1277 هـ / 1849–1861',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'أكبر عمارة عثمانية: صدر القرار في أول سنة 1266 (أواخر 1849)، وجرى العمل من 1267 (1851) إلى 1277 (1861). وجُدّد المسجد كله: جدار القبلة 86٫25 م، والجدار الشمالي 66 م، والمجموع 10939 م²، و327 عمودًا. وكتب الخطاط عبد الله زهدي كتاباته (موسوعة الإسلام (TDV)).' },
      saudi1: { name: 'توسعة 1949/1951–1955 (الملك عبد العزيز)', nameNote: 'الاسم من ويكيبيديا', when: '1949/1951–1955',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'موسوعة الإسلام (TDV): بدأت سنة 1949 وانتهت سنة 1955، فبلغت المساحة 16326 م²، وأقيم حفل الافتتاح في 22 أكتوبر 1955. وتؤرخ ويكيبيديا البداية بسنة 1951 (الملك عبد العزيز) والمئذنتين الجديدتين بـ1952–1955، والمصادر مختلفة. وأُبقيت الأروقة العثمانية في جهة القبلة وأعيد بناء الباقي (موسوعة الإسلام (TDV)).' },
      faisal: { name: 'المصليات المظللة، 1973–1974 (الملك فيصل)', nameNote: 'الاسم من ويكيبيديا', when: '1973–1974',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'موسوعة الإسلام (TDV): أُنشئ سنة 1973 في غرب المسجد مصلى مظلل مساحته 35000 م²، ثم أضيف إليه بعد مدة 43000 م². ويكيبيديا: أضاف الملك فيصل سنة 1974 إلى المسجد 40440 م²، والمصادر مختلفة.' },
      fahd: { name: 'توسعة 1984–1994 (الملك فهد)', nameNote: 'الاسم من ويكيبيديا', when: '1984/1985–1992/1994',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'أكبر توسعة في تاريخه: تؤرخها موسوعة الإسلام (TDV) بـ1984–1994، وويكيبيديا بـ1985–1992. وبإضافة 82000 م² تحيط بالمبنى القديم من الشرق والغرب والشمال بلغت المساحة 98326 م²، ومع 67000 م² للصلاة على السطح 165326 م² (موسوعة الإسلام (TDV)). وفوق 27 صحنًا قباب متحركة تُفتح وتُغلق، كل منها 18 × 18 م (موسوعة الإسلام (TDV)، ويكيبيديا).' },
      later: { name: 'الساحات وما بعدها', when: 'بعد 1994',
        // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
        text: 'موسوعة الإسلام (TDV): الساحة المرصوفة بالرخام حول المسجد 235000 م²، وبها يبلغ المسجد نحو 400000 م² يصلي فيها 650000 شخص في وقت واحد. ويكيبيديا: رُكّبت سنة 2010 في الساحات 250 مظلة ضخمة قابلة للطي تظلل نحو 143000 م²، وأُعلن سنة 2012 عن مشروع توسعة جديد.' },
    },
    rawdahTitle: 'الروضة',
    // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
    rawdahText: 'الروضة الشريفة بين الحجرة والمنبر. وبحسب موسوعة الإسلام (TDV) اختلف العلماء في حدودها، وفي أن العبارة على الحقيقة أو على المجاز. ويحدّ جنوبها اليوم سياج حديدي ورفوف كتب، وهي نحو 22 م من الشرق إلى الغرب و15 م من الشمال إلى الجنوب، أي نحو 330 م² (موسوعة الإسلام (TDV)).',
    rawdahLabel: 'في الروضة: في صحيح البخاري',
    virtueLabel: 'في المساجد الثلاثة والصلاة في هذا المسجد: في صحيح البخاري',
    readHadith: 'اقرأ في مكتبة الحديث',
    factsTitle: 'هل تعلم؟',
    facts: {
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      cubit: 'تذكر موسوعة الإسلام (TDV) أن اختلاف المقاسات في المصادر يرجع على الأرجح إلى اختلاف الذراع المعتمد ومقابله بالمتر.',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      qibla: 'كانت القبلة الأولى للمسجد نحو بيت المقدس، فلما حُوّلت إلى الكعبة بعد ستة عشر أو سبعة عشر شهرًا من الهجرة أُغلق الباب الذي صار في جهة القبلة الجديدة (موسوعة الإسلام (TDV)).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      firstMinaret: 'أضيفت المئذنة والمحراب المجوّف والشرفة إلى المسجد أول مرة في عمارة الوليد (موسوعة الإسلام (TDV)).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      domes: 'في توسعة الملك فهد تغطي 27 صحنًا سقوف بقباب تتحرك على قضبان وتُفتح أو تُغلق بحسب الجو (موسوعة الإسلام (TDV)، ويكيبيديا).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      columns: 'عدد الأعمدة: 290 بعد المهدي، و327 بعد عبد المجيد (موسوعة الإسلام (TDV)).',
      // lang-ok[TDV]: mənbənin qısaltması (TDV İslâm Ansiklopedisi)
      rawdahSize: 'في غرب الروضة المنبر الذي أهداه مراد الثالث، وفي وسطها المحراب الباقي من عهد قايتباي (موسوعة الإسلام (TDV)).',
    },
    allSourcesTitle: 'كل المصادر',
    noteTitle: 'عن هذه الصفحة',
    note: 'المسقط تخطيطي: رُسمت الأشكال على قدر المساحات في المصادر وليست رسومًا مقيسة. والحجرة مبيّنة بعلامة موضع فقط، ولا صور ولا لقطات. ولا يُكتب هنا نص حديث، بل إحالات إلى مكتبة الحديث في الموقع.',
    relTitle: 'أقسام ذات صلة',
  },
}
