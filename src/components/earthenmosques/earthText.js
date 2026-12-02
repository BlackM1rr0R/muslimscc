// ═══════════════════════════════════════════════════════
// /earthen-mosques — interfeys və izah mətnləri (5 əsas dil; əlavə dillər i18n lüğəti ilə).
// QAYDA: earthData.js-dəki mənbələrdən kənar iddia yoxdur; mübahisəli yerlərdə hər iki rəy deyilir.
// ═══════════════════════════════════════════════════════

export const EM_T = {
  az: {
    // lang-ok[Cenne]: Azərbaycan sözü / xüsusi ad
    title: 'Timbuktu və Cenne: torpaqdan məscidlər',
    // lang-ok[Cenne]: Azərbaycan sözü / xüsusi ad
    lead: 'Malidəki Cenne və Timbuktu məscidləri günəşdə qurudulmuş kərpic, palçıq və palma ağacından tikilib. Cennenin Böyük məscidi hər il yenidən suvanır — bu evlər qulluqla yaşayır.',
    how: 'Divarı qat-qat qurun, sonra bir ilini və gecə-gündüz istiliyini izləyin.',
    labTitle: 'Torpaq divar necə qurulur',
    wallLabel: 'Torpaq divarın sxematik kəsiyi: yüksəldilmiş özül, kərpic sıraları, palçıq, kənara çıxan toron dəstələri, suvaq və damdan çıxan novça',
    schematic: 'Sxem: qatların qalınlığı və ölçülər miqyaslı deyil.',
    modeLabel: 'Nəyə baxaq', modes: { build: 'Divarı qurun', year: 'Bir il', heat: 'Gecə-gündüz' },
    prev: 'Əvvəlki', next: 'Növbəti', outside: 'bayır', inside: 'içəri', pit: 'suvaq çuxuru',
    sources: 'Mənbələr',
    steps: {
      build: {
        // lang-ok[Vikipediyaya,Cenne]: Azərbaycan sözü / xüsusi ad
        base: { name: 'Yüksək özül', text: 'Vikipediyaya görə Cenne məscidi ölçüsü təxminən 75 × 75 m olan və bazar meydanından təxminən 3 m hündür duran özül üstündədir. Bu, Bani çayı daşanda binanı qoruyur.' },
        // lang-ok[Vikipediyaya,cenne]: Azərbaycan sözü / xüsusi ad
        brick: { name: 'Kərpic', text: 'Vikipediyaya görə kərpiclər çay sahilində torpaq və doğranmış samandan qəliblə kəsilib günəşdə qurudulur; adətən ölçüsü 36 × 18 × 8 sm olur. 1930-cu illərə qədər əllə yoğrulan silindrik «cenne-ferey» kərpici işlənirdi.' },
        // lang-ok[Vikipediyaya]: Azərbaycan sözü / xüsusi ad
        mortar: { name: 'Palçıq', text: 'Vikipediyaya görə kərpiclərin arasına qum və torpaqdan adətən təxminən 2 sm palçıq qoyulur.' },
        // lang-ok[Vikipediyaya]: Azərbaycan sözü / xüsusi ad
        toron: { name: 'Toron', text: 'Toron — divara salınmış palma çubuqlarının dəstəsidir; Vikipediyaya görə bayıra təxminən 60 sm çıxır. Həm bəzəkdir, həm də hər il təmir üçün hazır iskələ; fransızca Vikipediyaya görə temperatur və rütubət dəyişəndə yaranan gərginliyi də udur.' },
        // lang-ok[Vikipediyaya]: Azərbaycan sözü / xüsusi ad
        plaster: { name: 'Suvaq', text: 'Vikipediyaya görə bütün kərpiclər torpaq və düyü qabığından hazırlanan qoruyucu suvaqla örtülür; divara hamar, əllə yoğrulmuş kimi görünüş verən də odur.' },
        gutter: { name: 'Novça', text: 'Damdan çıxan bişmiş gil novçalar yağış suyunu divardan uzağa atır.' },
      },
      year: {
        fresh: { name: 'Təzə suvaq', text: 'Suvaqdan sonra divar hamardır və su kərpicə keçmir.' },
        // lang-ok[Temperatur]: Azərbaycan sözü / xüsusi ad
        dry: { name: 'Quru fəsil', text: 'Temperatur və rütubət dəyişdikcə suvaqda çatlar yaranır.' },
        // lang-ok[Cennenin]: Azərbaycan sözü / xüsusi ad
        rain: { name: 'Daşqın və yağışlar', text: 'TDV-yə görə avqust, sentyabr və oktyabrda çay daşır, Cennenin ətrafını su basır və şəhər adaya bənzəyir. Vikipediyaya görə məscidə dəyən ziyan əsasən illik yağışların yuyub aparmasındandır.' },
        replaster: { name: 'Yenidən suvamaq', text: 'Suvaq çuxurlarda bir neçə gün hazırlanır. Şəhər sakinləri bənnalar birliyinin rəhbərliyi ilə toronların və nərdivanların üstündən bütün divarı yenidən suvayır. Böyük məscid hər il, evlər ən azı iki ildən bir suvanır.' },
      },
      heat: {
        day: { name: 'Gündüz', text: 'Belə qalın torpaq divar, adətən, günün istisini yavaş-yavaş alır, içəri isə nisbətən sərin qalır.' },
        // lang-ok[temperaturu]: Azərbaycan sözü / xüsusi ad
        night: { name: 'Gecə', text: 'Gün batandan sonra belə divar, adətən, yığdığı istini bir neçə saat geri verir. Günləri isti, gecələri sərin olan iqlimdə bu, içəridəki temperaturu yumşaldır.' },
      },
    },
    mosquesTitle: 'Dörd məscid',
    mosques: {
      // lang-ok[Cenne,Vikipediya]: Azərbaycan sözü / xüsusi ad
      djenne: { name: 'Cenne — Böyük məscid', text: 'İlk məscid TDV-nin nəql etdiyi rəvayətə görə XII əsrdə müsəlman olan Sultan Konboro tərəfindən qurulub; Vikipediya 1200–1330-cu illər arasını göstərir. İndiki bina 1906–1907-ci illərdə tikilib. Üç böyük qüllə qiblə divarındadır, ortadakı təxminən 16 m-dir; namaz salonunda 90 dördkünc sütun var.' },
      // lang-ok[Cingereybər]: Azərbaycan sözü / xüsusi ad
      djinguereber: { name: 'Timbuktu — Cingereybər', text: 'UNESCO-ya görə ilk tikilişi həccdən qayıdan Mənsə Musaya gedib çıxır; 1570–1583-cü illərdə qazi əl-Aqib yenidən qurub genişləndirib. Torpaq, lif, saman və ağacdandır; minarəsi və şimal divarının bir hissəsi daşdır.' },
      // lang-ok[Sankore,Vikipediyaya]: Azərbaycan sözü / xüsusi ad
      sankore: { name: 'Timbuktu — Sankore', text: 'XIV əsrdə (Vikipediyaya görə XIV–XV əsrlərdə) tikilib. 1578–1582-ci illərdə əl-Aqib onu bərpa edib və ibadət yerini Kəbənin ölçülərinə uyğun yenidən qurub.' },
      // lang-ok[Vikipediya]: Azərbaycan sözü / xüsusi ad
      sidiyahya: { name: 'Timbuktu — Sidi Yəhya', text: 'UNESCO-ya görə təxminən 1400-cü ildə Şeyx əl-Muxtar Həmallah tikdirib, imamı Sidi Yəhyanın adını daşıyır; UNESCO bərpanı 1577–1578-ci illərə aid edir. Vikipediya tikintini 1400–1440-cı illərə, bərpanı 1569-cu ilə aid edir. Vikipediyaya görə qapıları 2012-ci ildə qırılıb, 2013-də yerli ağac ustaları UNESCO-nun dəstəyi ilə məscidi bərpa edib, müqəddəs sayılan qapı 2016-da yerinə qoyulub.' },
    },
    factsTitle: 'Bilmək maraqlıdır',
    facts: {
      // lang-ok[material]: Azərbaycan sözü / xüsusi ad
      why: 'Niyə torpaq? UNESCO torpaq memarlığını əldə olan vəsaitlə tikməyin güclü nümunəsi sayır: material yerindədir və ucuzdur. Quru iqlimdə belə binalar çox davamlıdır, amma su onların zəif yeridir.',
      // lang-ok[Cennenin]: Azərbaycan sözü / xüsusi ad
      debate: 'Cennenin 1907-ci il binasında fransız təsiri mübahisəlidir. Vikipediyaya görə Prussin işin «fransız hərbi mühəndislərinin məsləhəti ilə» getdiyini yazır; Burjua fransız mühəndislərinin binada birbaşa işlədiyini az ehtimallı sayır və layihəni «əsasən Afrikaya məxsus» adlandırır. Bənnalar birliyinin başçısı İsmayıl Traore idi.',
      // lang-ok[Cingereybəri]: Azərbaycan sözü / xüsusi ad
      sahili: 'TDV Cingereybəri Əndəlüslü Əbu İshaq əs-Sahilinin tikdiyini yazır. Vikipediyada gətirilən Hanvikin araşdırmasına görə isə ərəb mənbələri onu yalnız Mali şəhərindəki qəbul salonu ilə bağlayır.',
      // lang-ok[Cenne]: Azərbaycan sözü / xüsusi ad
      tower: '2009-cu il 5 noyabrda bir gündə 75 mm yağışdan sonra Cenne məscidinin cənub qülləsinin yuxarısı uçdu; Ağa Xan Mədəniyyət Fondu bərpanı maliyyələşdirdi. Fondun 2010-da başa çatan işlərində 180-dən çox bənna təlim aldı.',
      masons: 'UNESCO-ya görə Cennedə torpaqla tikmək sənətini «Barey» bənnalar birliyi nəsildən-nəslə ötürür.',
      // lang-ok[Sankore]: Azərbaycan sözü / xüsusi ad
      books: 'Timbuktu elm şəhəri idi: XVI əsrin əvvəlində ən gəlirli ticarət kitab ticarəti sayılırdı. UNESCO «Sankore universiteti»ndən və 25 000 tələbədən yazır; Vikipediyaya görə isə mərkəzləşmiş universitet olduğuna dəlil yoxdur — dərs ayrı-ayrı alimlərin yanında keçilirdi.',
    },
    allSourcesTitle: 'Bütün mənbələr',
    noteTitle: 'Qeyd',
    // lang-ok[Cenne]: Azərbaycan sözü / xüsusi ad
    note: 'Divarın quruluşu Cenne nümunəsinə görədir; Timbuktuda torpaqla yanaşı daş da işlədilir. Şəkil sxematikdir.',
    relTitle: 'Əlaqəli bölmələr',
  },
  en: {
    title: 'Timbuktu and Djenné: mosques of earth',
    lead: 'The mosques of Djenné and Timbuktu in Mali are built of sun-dried brick, mud and palm wood. The Great Mosque of Djenné is replastered every year — these buildings live by being cared for.',
    how: 'Build the wall layer by layer, then follow one year of its life and the heat of day and night.',
    labTitle: 'How an earthen wall is built',
    wallLabel: 'A schematic section of an earthen wall: raised platform, courses of brick, mortar, projecting bundles of toron, plaster and a spout from the roof',
    schematic: 'A diagram: the thickness of the layers and the sizes are not to scale.',
    modeLabel: 'What to look at', modes: { build: 'Build the wall', year: 'One year', heat: 'Day and night' },
    prev: 'Previous', next: 'Next', outside: 'outside', inside: 'inside', pit: 'plaster pit',
    sources: 'Sources',
    steps: {
      build: {
        base: { name: 'Raised platform', text: 'According to Wikipedia the Djenné mosque stands on a platform of about 75 × 75 m, raised about 3 m above the marketplace. It protects the building when the Bani River floods.' },
        brick: { name: 'Brick', text: 'According to Wikipedia, bricks are made on the river bank in a mould from earth and chopped straw and dried in the sun; they typically measure 36 × 18 × 8 cm. Until the 1930s hand-moulded cylindrical bricks called djenné-ferey were used.' },
        mortar: { name: 'Mortar', text: 'According to Wikipedia, typically about 2 cm of sand-and-earth mortar is laid between the bricks.' },
        toron: { name: 'Toron', text: 'Toron are bundles of palm sticks set into the wall; according to Wikipedia they project about 60 cm. They are decoration and at the same time a ready scaffold for the yearly repairs; according to French Wikipedia they also take up stresses as temperature and humidity change.' },
        plaster: { name: 'Plaster', text: 'According to Wikipedia all the brickwork is covered with a protective plaster of earth and rice husks; it gives the walls their smooth, sculpted look.' },
        gutter: { name: 'Roof spouts', text: 'Ceramic half-pipes extending from the roofline throw the rainwater clear of the walls.' },
      },
      year: {
        fresh: { name: 'Fresh plaster', text: 'After plastering the wall is smooth and water does not reach the bricks.' },
        dry: { name: 'Dry season', text: 'As temperature and humidity change, cracks appear in the plaster.' },
        rain: { name: 'Flood and rains', text: 'According to TDV the river overflows in August, September and October, the land around Djenné floods and the town looks like an island. According to Wikipedia the yearly damage to the mosque is mostly erosion by the annual rains.' },
        replaster: { name: 'Replastering', text: 'The plaster is prepared in pits for several days. Directed by the masons’ guild, the townspeople coat the whole wall again from the toron and ladders. The Great Mosque is replastered every year, houses at least every other year.' },
      },
      heat: {
        day: { name: 'Day', text: 'A thick earthen wall like this typically takes in the heat of the day slowly while the inside stays relatively cool.' },
        night: { name: 'Night', text: 'After sunset such a wall typically gives back its stored heat for several hours. In a climate of hot days and cool nights this evens out the temperature inside.' },
      },
    },
    mosquesTitle: 'Four mosques',
    mosques: {
      djenne: { name: 'Djenné — the Great Mosque', text: 'According to the account TDV quotes, the first mosque was founded by Sultan Konboro, who became Muslim in the 12th century; Wikipedia gives dates between 1200 and 1330. The present building dates from 1906–1907. Three large towers stand on the qibla wall, the middle one about 16 m high; the prayer hall has ninety rectangular pillars.' },
      djinguereber: { name: 'Timbuktu — Djinguereber', text: 'According to UNESCO its first building goes back to Mansa Musa on his return from the hajj; between 1570 and 1583 the qadi al-Aqib rebuilt and enlarged it. It is of earth, fibre, straw and wood; the minaret and part of the north wall are of stone.' },
      sankore: { name: 'Timbuktu — Sankoré', text: 'Built in the 14th century (Wikipedia: 14th–15th). Between 1578 and 1582 al-Aqib restored it and rebuilt the sanctuary to the dimensions of the Kaaba.' },
      sidiyahya: { name: 'Timbuktu — Sidi Yahya', text: 'According to UNESCO it was built around 1400 by Sheikh al-Mukhtar Hamallah and bears the name of its imam Sidi Yahya; UNESCO dates a restoration to 1577–1578. Wikipedia gives 1400–1440 and a restoration in 1569. According to Wikipedia its doors were broken in 2012, local woodworkers restored the mosque with UNESCO support in 2013, and the sacred gate was reinstalled in 2016.' },
    },
    factsTitle: 'Worth knowing',
    facts: {
      why: 'Why earth? UNESCO sees earthen architecture as a powerful example of building with what is at hand: the material is there and it is cheap. In a dry climate such buildings last very long, but water is their weak point.',
      debate: 'French influence on the 1907 building in Djenné is debated. According to Wikipedia, Prussin writes that it was built “according to the advice of French military engineers”, while Bourgeois thinks it unlikely that French engineers worked directly on the building and calls the design “basically African”. The head of the masons’ guild was Ismaila Traoré.',
      sahili: 'TDV writes that Abu Ishaq al-Sahili of al-Andalus built Djinguereber. According to Hunwick’s study cited by Wikipedia, the Arabic sources link him only to an audience chamber in the city of Mali.',
      tower: 'On 5 November 2009, after 75 mm of rain in a day, the upper part of the southern tower of the Djenné mosque collapsed; the Aga Khan Trust for Culture funded its rebuilding. In its work completed in 2010 more than 180 masons were trained.',
      masons: 'According to UNESCO, in Djenné the techniques of building in earth are handed down from generation to generation by the Barey guild of masons.',
      books: 'Timbuktu was a city of learning: in the early 16th century the book trade was considered its most profitable. UNESCO writes of a “University of Sankore” and 25,000 students; according to Wikipedia there is no evidence of a centralised university — teaching took place with individual scholars.',
    },
    allSourcesTitle: 'All sources',
    noteTitle: 'Note',
    note: 'The build-up of the wall follows the example of Djenné; in Timbuktu stone is used as well as earth. The picture is schematic.',
    relTitle: 'Related pages',
  },
  ru: {
    title: 'Тимбукту и Дженне: мечети из земли',
    lead: 'Мечети Дженне и Тимбукту в Мали построены из высушенного на солнце кирпича, глины и пальмового дерева. Большую мечеть Дженне штукатурят заново каждый год: эти здания живут уходом.',
    how: 'Постройте стену слой за слоем, затем проследите год её жизни и тепло дня и ночи.',
    labTitle: 'Как строится земляная стена',
    wallLabel: 'Схематичный разрез земляной стены: приподнятая платформа, ряды кирпича, раствор, выступающие пучки торона, штукатурка и водосток с крыши',
    schematic: 'Схема: толщина слоёв и размеры не в масштабе.',
    modeLabel: 'Что смотреть', modes: { build: 'Построить стену', year: 'Один год', heat: 'День и ночь' },
    prev: 'Назад', next: 'Дальше', outside: 'снаружи', inside: 'внутри', pit: 'яма с раствором',
    sources: 'Источники',
    steps: {
      build: {
        base: { name: 'Приподнятая платформа', text: 'По Википедии, мечеть Дженне стоит на платформе примерно 75 × 75 м, поднятой примерно на 3 м над рыночной площадью. Она защищает здание при разливе реки Бани.' },
        brick: { name: 'Кирпич', text: 'По Википедии, кирпичи делают на берегу реки в форме из земли и рубленой соломы и сушат на солнце; обычно их размер 36 × 18 × 8 см. До 1930-х годов применяли цилиндрические кирпичи ручной лепки — «дженне-ферей».' },
        mortar: { name: 'Раствор', text: 'По Википедии, между кирпичами обычно кладут около 2 см раствора из песка и земли.' },
        toron: { name: 'Торон', text: 'Торон — пучки пальмовых палок в стене; по Википедии, они выступают примерно на 60 см. Это и украшение, и готовые леса для ежегодного ремонта; по французской Википедии, они ещё гасят напряжения при смене температуры и влажности.' },
        plaster: { name: 'Штукатурка', text: 'По Википедии, всю кладку покрывают защитной штукатуркой из земли и рисовой шелухи; она и придаёт стенам гладкий, словно вылепленный вид.' },
        gutter: { name: 'Водостоки', text: 'Керамические желоба, выходящие с края крыши, отводят дождевую воду от стен.' },
      },
      year: {
        fresh: { name: 'Свежая штукатурка', text: 'После штукатурки стена гладкая, и вода не доходит до кирпичей.' },
        dry: { name: 'Сухой сезон', text: 'Из-за смены температуры и влажности в штукатурке появляются трещины.' },
        rain: { name: 'Разлив и дожди', text: 'По Турецкой исламской энциклопедии, в августе, сентябре и октябре река разливается, земли вокруг Дженне затопляет, и город похож на остров. По Википедии, ежегодный ущерб мечети наносит прежде всего размыв дождями.' },
        replaster: { name: 'Новая штукатурка', text: 'Раствор несколько дней готовят в ямах. Под руководством цеха каменщиков горожане с торонов и лестниц заново покрывают всю стену. Большую мечеть штукатурят каждый год, дома — не реже чем раз в два года.' },
      },
      heat: {
        day: { name: 'День', text: 'Толстая земляная стена обычно медленно вбирает дневное тепло, а внутри остаётся сравнительно прохладно.' },
        night: { name: 'Ночь', text: 'После заката такая стена обычно несколько часов отдаёт накопленное тепло. Там, где дни жаркие, а ночи прохладные, это сглаживает температуру внутри.' },
      },
    },
    mosquesTitle: 'Четыре мечети',
    mosques: {
      djenne: { name: 'Дженне — Большая мечеть', text: 'По рассказу, который приводит Турецкая исламская энциклопедия, первую мечеть основал султан Конборо, принявший ислам в XII веке; Википедия называет годы между 1200 и 1330. Нынешнее здание построено в 1906–1907 годах. На стене киблы три большие башни, средняя высотой около 16 м; в молитвенном зале девяносто прямоугольных столбов.' },
      djinguereber: { name: 'Тимбукту — Джингеребер', text: 'По данным ЮНЕСКО, первая постройка восходит к Мансе Мусе, вернувшемуся из хаджа; в 1570–1583 годах кади аль-Акиб перестроил и расширил её. Она из земли, волокна, соломы и дерева; минарет и часть северной стены — из камня.' },
      sankore: { name: 'Тимбукту — Санкоре', text: 'Построена в XIV веке (по Википедии — в XIV–XV). В 1578–1582 годах аль-Акиб восстановил её и перестроил место молитвы по размерам Каабы.' },
      sidiyahya: { name: 'Тимбукту — Сиди Яхья', text: 'По данным ЮНЕСКО, её построил около 1400 года шейх аль-Мухтар Хамалла, она носит имя имама Сиди Яхьи; восстановление ЮНЕСКО относит к 1577–1578 годам. Википедия даёт 1400–1440 годы и восстановление в 1569 году. По Википедии, её двери сломали в 2012 году, в 2013 году местные резчики по дереву восстановили мечеть при поддержке ЮНЕСКО, а священные ворота вернули на место в 2016 году.' },
    },
    factsTitle: 'Полезно знать',
    facts: {
      why: 'Почему земля? ЮНЕСКО видит в земляной архитектуре яркий пример строительства из того, что под рукой: материал рядом и дёшев. В сухом климате такие здания очень долговечны, но вода — их слабое место.',
      debate: 'Французское влияние на здание 1907 года в Дженне спорно. По Википедии, Прюссен пишет, что строили «по совету французских военных инженеров»; Буржуа считает маловероятным, что французские инженеры работали прямо на здании, и называет замысел «в основе своей африканским». Главой цеха каменщиков был Исмаила Траоре.',
      sahili: 'Турецкая исламская энциклопедия пишет, что Джингеребер построил Абу Исхак ас-Сахили из аль-Андалуса. По исследованию Ханвика, приведённому в Википедии, арабские источники связывают его только с залом приёмов в городе Мали.',
      tower: '5 ноября 2009 года после 75 мм дождя за сутки обрушился верх южной башни мечети Дженне; восстановление оплатил Фонд культуры Ага Хана. В его работах, завершённых в 2010 году, обучили более 180 каменщиков.',
      masons: 'По данным ЮНЕСКО, в Дженне приёмы строительства из земли передаёт из поколения в поколение цех каменщиков «Барей».',
      books: 'Тимбукту был городом знания: в начале XVI века самой прибыльной считалась торговля книгами. ЮНЕСКО пишет об «университете Санкоре» и 25 000 учеников; по Википедии, свидетельств единого университета нет — учились у отдельных учёных.',
    },
    allSourcesTitle: 'Все источники',
    noteTitle: 'Примечание',
    note: 'Строение стены показано по примеру Дженне; в Тимбукту наряду с землёй применяют и камень. Рисунок схематичен.',
    relTitle: 'Связанные страницы',
  },
  tr: {
    title: 'Timbuktu ve Cenne: topraktan camiler',
    lead: 'Mali’deki Cenne ve Timbuktu camileri güneşte kurutulmuş kerpiç, çamur ve palmiye ağacından yapılmıştır. Cenne Ulucamii her yıl yeniden sıvanır: bu yapılar bakımla yaşar.',
    how: 'Duvarı kat kat kurun, sonra bir yılını ve gece gündüz ısısını izleyin.',
    labTitle: 'Toprak duvar nasıl kurulur',
    wallLabel: 'Toprak duvarın şematik kesiti: yükseltilmiş platform, kerpiç sıraları, çamur harcı, dışarı çıkan toron demetleri, sıva ve damdan çıkan oluk',
    schematic: 'Şema: katların kalınlığı ve ölçüler ölçekli değildir.',
    modeLabel: 'Neye bakalım', modes: { build: 'Duvarı kurun', year: 'Bir yıl', heat: 'Gece ve gündüz' },
    prev: 'Önceki', next: 'Sonraki', outside: 'dışarı', inside: 'içeri', pit: 'sıva çukuru',
    sources: 'Kaynaklar',
    steps: {
      build: {
        base: { name: 'Yüksek platform', text: 'Vikipedi’ye göre Cenne camii, yaklaşık 75 × 75 m ölçüsünde ve pazar meydanından yaklaşık 3 m yüksekteki bir platform üzerindedir. Bani nehri taştığında binayı korur.' },
        brick: { name: 'Kerpiç', text: 'Vikipedi’ye göre kerpiçler nehir kıyısında toprak ve kıyılmış samandan kalıpla yapılıp güneşte kurutulur; genellikle 36 × 18 × 8 santimdir. 1930’lara kadar elle yapılan silindir biçimli «cenne-ferey» kullanılırdı.' },
        mortar: { name: 'Harç', text: 'Vikipedi’ye göre kerpiçlerin arasına genellikle kum ve topraktan yaklaşık 2 santim harç konur.' },
        toron: { name: 'Toron', text: 'Toron, duvara gömülen palmiye çubuğu demetleridir; Vikipedi’ye göre dışarı yaklaşık 60 santim çıkar. Hem süstür hem de yıllık onarım için hazır iskele; Fransızca Vikipedi’ye göre sıcaklık ve nem değişirken oluşan gerilimi de alır.' },
        plaster: { name: 'Sıva', text: 'Vikipedi’ye göre bütün kerpiçler toprak ve pirinç kabuğundan yapılan koruyucu sıvayla kaplanır; duvara yumuşak, elle yoğrulmuş görünüşü veren de odur.' },
        gutter: { name: 'Oluklar', text: 'Damdan çıkan pişmiş toprak oluklar yağmur suyunu duvardan uzağa atar.' },
      },
      year: {
        fresh: { name: 'Taze sıva', text: 'Sıvadan sonra duvar düzgündür ve su kerpice ulaşmaz.' },
        dry: { name: 'Kurak mevsim', text: 'Sıcaklık ve nem değiştikçe sıvada çatlaklar oluşur.' },
        rain: { name: 'Taşkın ve yağmurlar', text: 'TDV’ye göre ağustos, eylül ve ekim aylarında nehir taşar, Cenne’nin çevresini su basar ve şehir adaya benzer. Vikipedi’ye göre camiye her yıl gelen zarar çoğunlukla yıllık yağmurların aşındırmasındandır.' },
        replaster: { name: 'Yeniden sıvamak', text: 'Sıva birkaç gün çukurlarda hazırlanır. Halk, duvarcılar loncasının yönetiminde toronların ve merdivenlerin üzerinden bütün duvarı yeniden sıvar. Ulucami her yıl, evler en az iki yılda bir sıvanır.' },
      },
      heat: {
        day: { name: 'Gündüz', text: 'Böyle kalın bir toprak duvar genellikle günün sıcağını yavaş yavaş alır, içerisi görece serin kalır.' },
        night: { name: 'Gece', text: 'Güneş battıktan sonra böyle bir duvar genellikle biriktirdiği ısıyı birkaç saat geri verir. Günleri sıcak, geceleri serin iklimde bu, içerideki sıcaklığı dengeler.' },
      },
    },
    mosquesTitle: 'Dört cami',
    mosques: {
      djenne: { name: 'Cenne — Ulucami', text: 'TDV’nin aktardığına göre ilk camiyi on ikinci yüzyılda müslüman olan Sultan Konboro kurdu; Vikipedi 1200–1330 arasını verir. Bugünkü bina 1906–1907’de yapıldı. Kıble duvarında üç büyük kule vardır, ortadaki yaklaşık 16 m’dir; namaz salonunda doksan dikdörtgen ayak bulunur.' },
      djinguereber: { name: 'Timbuktu — Cingereybîr', text: 'UNESCO’ya göre ilk yapısı hac dönüşünde Mense Mûsâ’ya dayanır; 1570–1583’te kadı el-Âkıb yeniden yapıp genişletti. Toprak, lif, saman ve ahşaptandır; minaresi ve kuzey duvarının bir kısmı taştır.' },
      sankore: { name: 'Timbuktu — Sankore', text: 'On dördüncü yüzyılda (Vikipedi: on dördüncü–on beşinci) yapıldı. 1578–1582’de el-Âkıb onardı ve ibadet yerini Kâbe’nin ölçülerine göre yeniden yaptı.' },
      sidiyahya: { name: 'Timbuktu — Sîdî Yahyâ', text: 'UNESCO’ya göre yaklaşık 1400’de Şeyh el-Muhtâr Hamâllah yaptırdı, imamı Sîdî Yahyâ’nın adını taşır; UNESCO onarımı 1577–1578’e tarihler. Vikipedi 1400–1440 yıllarını ve 1569’daki onarımı verir. Vikipedi’ye göre kapıları 2012’de kırıldı, 2013’te yerel ahşap ustaları UNESCO’nun desteğiyle camiyi onardı, kutsal sayılan kapı 2016’da yerine kondu.' },
    },
    factsTitle: 'Bilmekte fayda var',
    facts: {
      why: 'Neden toprak? UNESCO toprak mimarisini eldeki malzemeyle yapmanın güçlü bir örneği sayar: malzeme yerindedir ve ucuzdur. Kurak iklimde böyle yapılar çok dayanıklıdır, ama su zayıf noktalarıdır.',
      debate: 'Cenne’deki 1907 binasında Fransız etkisi tartışmalıdır. Vikipedi’ye göre Prussin yapının «Fransız askerî mühendislerinin tavsiyesiyle» yürütüldüğünü yazar; Bourgeois ise Fransız mühendislerin binada doğrudan çalışmış olmasını pek olası görmez ve tasarıma «temelde Afrikalı» der. Duvarcılar loncasının başı Ismaila Traoré idi.',
      sahili: 'TDV, Cingereybîr’i Endülüslü Ebû İshak es-Sâhilî’nin yaptığını yazar. Vikipedi’nin aktardığı Hunwick’in araştırmasına göre Arapça kaynaklar onu yalnızca Mali şehrindeki kabul salonuyla ilişkilendirir.',
      tower: '5 Kasım 2009’da bir günde 75 mm yağmurdan sonra Cenne camiinin güney kulesinin üst kısmı yıkıldı; Ağa Han Kültür Vakfı onarımı karşıladı. Vakfın 2010’da biten çalışmasında 180’den fazla duvarcı eğitildi.',
      masons: 'UNESCO’ya göre Cenne’de toprakla yapı tekniklerini «Barey» duvarcılar loncası nesilden nesile aktarır.',
      books: 'Timbuktu bir ilim şehriydi: on altıncı yüzyılın başında en kazançlı ticaret kitap ticareti sayılırdı. UNESCO «Sankore Üniversitesi»nden ve 25.000 öğrenciden söz eder; Vikipedi’ye göre merkezî bir üniversite olduğuna kanıt yoktur — ders ayrı ayrı âlimlerin yanında görülürdü.',
    },
    allSourcesTitle: 'Bütün kaynaklar',
    noteTitle: 'Not',
    note: 'Duvarın kuruluşu Cenne örneğine göredir; Timbuktu’da toprağın yanında taş da kullanılır. Resim şematiktir.',
    relTitle: 'İlgili sayfalar',
  },
  ar: {
    title: 'تمبكتو وجنّي: مساجد من الطين',
    lead: 'بُنيت مساجد جنّي وتمبكتو في مالي من اللبن المجفف في الشمس والطين وخشب النخيل. ويُعاد تلييس جامع جنّي الكبير كل سنة؛ فهذه المباني تعيش بالعناية.',
    how: 'ابنِ الجدار طبقة بعد طبقة، ثم تابع سنة من عمره وحرارة النهار والليل.',
    labTitle: 'كيف يُبنى الجدار الطيني',
    wallLabel: 'مقطع تخطيطي في جدار طيني: مصطبة مرتفعة، وصفوف اللبن، والملاط، وحزم التورون البارزة، واللياسة، ومزراب من السطح',
    schematic: 'رسم توضيحي: سماكة الطبقات والمقاسات ليست بمقياس.',
    modeLabel: 'ما الذي ننظر إليه', modes: { build: 'ابنِ الجدار', year: 'سنة واحدة', heat: 'النهار والليل' },
    prev: 'السابق', next: 'التالي', outside: 'الخارج', inside: 'الداخل', pit: 'حفرة اللياسة',
    sources: 'المصادر',
    steps: {
      build: {
        base: { name: 'مصطبة مرتفعة', text: 'بحسب ويكيبيديا يقوم جامع جنّي على مصطبة نحو 75 × 75 م ترتفع نحو 3 م عن ساحة السوق، وهي تحمي المبنى عند فيضان نهر باني.' },
        brick: { name: 'اللبن', text: 'بحسب ويكيبيديا يُصنع اللبن على ضفة النهر بقالب من التراب والتبن المقطّع ويُجفف في الشمس، ومقاسه عادة 36 × 18 × 8 سم. وحتى ثلاثينيات القرن العشرين كان يُستعمل لبن أسطواني يُشكَّل باليد يسمى «جنّي فيري».' },
        mortar: { name: 'الملاط', text: 'بحسب ويكيبيديا يوضع بين اللبنات عادة نحو 2 سم من ملاط الرمل والتراب.' },
        toron: { name: 'التورون', text: 'التورون حزم من عصيّ النخيل مغروسة في الجدار، وبحسب ويكيبيديا تبرز نحو 60 سم. وهي زينة وسقالة جاهزة للترميم السنوي، وبحسب ويكيبيديا الفرنسية تمتص الإجهاد عند تغيّر الحرارة والرطوبة.' },
        plaster: { name: 'اللياسة', text: 'بحسب ويكيبيديا يُغطّى اللبن كله بلياسة واقية من التراب وقشر الأرز، وهي التي تعطي الجدار مظهره الأملس كأنه منحوت.' },
        gutter: { name: 'المزاريب', text: 'مزاريب من الفخار تمتد من حافة السطح وتلقي ماء المطر بعيدًا عن الجدران.' },
      },
      year: {
        fresh: { name: 'لياسة جديدة', text: 'بعد التلييس يكون الجدار أملس ولا يصل الماء إلى اللبن.' },
        dry: { name: 'موسم الجفاف', text: 'مع تغيّر الحرارة والرطوبة تظهر شقوق في اللياسة.' },
        rain: { name: 'الفيضان والأمطار', text: 'بحسب الموسوعة الإسلامية التركية يفيض النهر في أغسطس وسبتمبر وأكتوبر فتغمر المياه ما حول جنّي وتبدو المدينة كالجزيرة. وبحسب ويكيبيديا فإن أكثر ما يصيب المسجد كل سنة من ضرر سببه جرف الأمطار السنوية.' },
        replaster: { name: 'إعادة التلييس', text: 'تُحضّر اللياسة أيامًا في حفر. ثم يعيد أهل المدينة بإشراف نقابة البنّائين تغطية الجدار كله من فوق التورون والسلالم. ويُليَّس الجامع الكبير كل سنة، والبيوت مرة كل سنتين على الأقل.' },
      },
      heat: {
        day: { name: 'النهار', text: 'يأخذ الجدار الطيني السميك عادة حرارة النهار ببطء ويبقى الداخل باردًا نسبيًا.' },
        night: { name: 'الليل', text: 'بعد الغروب يردّ مثل هذا الجدار عادة ما اختزنه من حرارة عدة ساعات. وفي مناخ نهاره حار وليله بارد يلطّف ذلك حرارة الداخل.' },
      },
    },
    mosquesTitle: 'أربعة مساجد',
    mosques: {
      djenne: { name: 'جنّي — الجامع الكبير', text: 'بحسب ما تنقله الموسوعة الإسلامية التركية أسس المسجد الأول السلطان كنبورو الذي أسلم في القرن الثاني عشر، وتذكر ويكيبيديا ما بين 1200 و1330. أما المبنى الحالي فمن 1906–1907. على جدار القبلة ثلاثة أبراج كبيرة أوسطها نحو 16 م، وفي قاعة الصلاة تسعون دعامة مستطيلة.' },
      djinguereber: { name: 'تمبكتو — جينغربير', text: 'بحسب اليونسكو يعود بناؤه الأول إلى منسا موسى عند عودته من الحج، ثم أعاد القاضي العاقب بناءه ووسّعه بين 1570 و1583. وهو من التراب والألياف والتبن والخشب، ومئذنته وجزء من جداره الشمالي من الحجر.' },
      sankore: { name: 'تمبكتو — سنكوري', text: 'بُني في القرن الرابع عشر (وفي ويكيبيديا: الرابع عشر والخامس عشر). ورمّمه العاقب بين 1578 و1582 وأعاد بناء المصلى على مقاسات الكعبة.' },
      sidiyahya: { name: 'تمبكتو — سيدي يحيى', text: 'بحسب اليونسكو بناه نحو سنة 1400 الشيخ المختار حماه الله، ويحمل اسم إمامه سيدي يحيى، وتؤرخ اليونسكو ترميمه بسنتي 1577–1578. وتذكر ويكيبيديا 1400–1440 وترميمًا سنة 1569. وبحسب ويكيبيديا كُسرت أبوابه سنة 2012، ورمّم نجارون محليون المسجد سنة 2013 بدعم اليونسكو، وأُعيد الباب المعدود مقدسًا إلى مكانه سنة 2016.' },
    },
    factsTitle: 'معلومات مفيدة',
    facts: {
      why: 'لماذا الطين؟ ترى اليونسكو في عمارة الطين مثالًا قويًا على البناء بالمتاح: فالمادة في مكانها ورخيصة. وهذه المباني في المناخ الجاف تدوم طويلًا، لكن الماء نقطة ضعفها.',
      debate: 'التأثير الفرنسي في مبنى جنّي لسنة 1907 محل خلاف. بحسب ويكيبيديا يكتب بروسان أن البناء جرى «بمشورة مهندسين عسكريين فرنسيين»، ويستبعد بورجوا أن يكون مهندسون فرنسيون قد عملوا في المبنى مباشرة ويصف التصميم بأنه «أفريقي في أساسه». وكان رئيس نقابة البنّائين إسماعيلا تراوري.',
      sahili: 'تذكر الموسوعة التركية أن أبا إسحاق الساحلي الأندلسي هو من بنى جينغربير. وبحسب دراسة هنويك التي تنقلها ويكيبيديا لا تربطه المصادر العربية إلا بقاعة استقبال في مدينة مالي.',
      tower: 'في 5 نوفمبر 2009، بعد 75 مم من المطر في يوم واحد، انهار أعلى البرج الجنوبي لجامع جنّي، وموّلت مؤسسة الآغا خان للثقافة إعادة بنائه. وفي أعمالها المنتهية سنة 2010 تدرّب أكثر من 180 بنّاءً.',
      masons: 'بحسب اليونسكو تتوارث نقابة البنّائين «باري» في جنّي تقنيات البناء بالطين جيلًا بعد جيل.',
      books: 'كانت تمبكتو مدينة علم: وفي أوائل القرن السادس عشر عُدّت تجارة الكتب أربح تجارتها. وتتحدث اليونسكو عن «جامعة سنكوري» و25000 طالب، وبحسب ويكيبيديا لا دليل على جامعة مركزية، بل كان التعليم عند العلماء كلٌّ على حدة.',
    },
    allSourcesTitle: 'كل المصادر',
    noteTitle: 'ملاحظة',
    note: 'تركيب الجدار على مثال جنّي، وفي تمبكتو يُستعمل الحجر مع الطين. والرسم تخطيطي.',
    relTitle: 'صفحات ذات صلة',
  },
}
