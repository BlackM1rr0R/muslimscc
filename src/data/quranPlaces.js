// ═══════════════════════════════════════════════════════
// /quran-places — «Quranda adı keçən yerlər»: xəritə və hər yerin adı keçən ayələr
//
// AYƏLƏR: hər hissənin (part) forms-u saytın Osmani mətnində (seo-data/quran/quran-uthmani.json,
//   utils/hifzSrs → normalizeArabic, söz sərhədi, önlük و ف ب ل) axtarılıb. tests/unit/quran-places.test.js
//   axtarışı təkrarlayır: tapılan ayələr = refs + skip. skip — söz keçir, amma bu yer deyil (səbəbi ilə).
//   Ərəbcə mətn və tərcümələr generatorladır: node scripts/build-quran-places-ayah.mjs.
// YER (loc):
//   'exact' — məşhur, qəbul olunmuş yer; nöqtə (at — [enlik, uzunluq])
//   'area'  — təxmini sahə; nöqtə yox, r dərəcəlik dairə (r) — dəqiq yer bilinmir və ya geniş ərazidir
//   disputed: true — yeri mübahisəlidir (səhifədə «yeri mübahisəlidir» nişanı)
//   'none'  — yeri mübahisəlidir, xəritədə nöqtə yoxdur
// note — niyə orada göstərildiyi (content-reviewer üçün; səhifədə də görünür). Yer adları və ayələr UI mətni deyil.
// ═══════════════════════════════════════════════════════

const OTHER_CITY = 'other-city'   // «əl-mədinə» (şəhər) başqa şəhər mənasında
const STONE = 'hajar'             // «əl-həcər» (daş), «əl-Hicr» deyil — hərəkələr fərqlidir

export const QP_PLACES = [
  { id: 'makkah', loc: 'exact', at: [21.4225, 39.8262],
    name: { az: 'Məkkə', en: 'Makkah', ru: 'Мекка', tr: 'Mekke', ar: 'مكة' },
    note: {
      az: 'Nöqtə — Məscidül-Haramdakı Kəbə. Ərəfat, Məşərül-Haram (alimlərin əksəriyyətinə görə Müzdəlifədə), Səfa və Mərvə Məkkədə və onun ətrafındadır, ona görə burada birlikdə verilib.',
      en: 'Pin: the Kaaba in al-Masjid al-Haram. ʿArafat, al-Mashʿar al-Haram (at Muzdalifah, according to the majority of the scholars), and as-Safa and al-Marwah are in and around Makkah, so they are listed here with it.',
      ru: 'Точка — Кааба в Запретной мечети. Арафат, аль-Машар аль-Харам (в Муздалифе, по мнению большинства учёных), Сафа и Марва находятся в Мекке и вокруг неё, поэтому они указаны здесь вместе с ней.',
      tr: 'Nokta: Mescid-i Haram’daki Kâbe. Arafat, Meş‘ar-i Haram (âlimlerin çoğunluğuna göre Müzdelife’de), Safâ ve Merve Mekke’de ve çevresinde olduğu için burada birlikte verildi.',
      ar: 'النقطة: الكعبة في المسجد الحرام. وعرفات والمشعر الحرام (بمزدلفة عند جمهور العلماء) والصفا والمروة في مكة وحولها، فذُكرت هنا معها.',
    },
    parts: [
      { id: 'makkah', ar: 'مكة', forms: ['مكة'], refs: ['48:24'] },
      { id: 'bakkah', ar: 'بكة', forms: ['بكة'], refs: ['3:96'],
        name: { az: 'Bəkkə', en: 'Bakkah', ru: 'Бекка', tr: 'Bekke', ar: 'بكة' } },
      { id: 'haram', ar: 'المسجد الحرام', forms: ['المسجد الحرام'],
        refs: ['2:144', '2:149', '2:150', '2:191', '2:196', '2:217', '5:2', '8:34', '9:7', '9:19', '9:28', '17:1', '22:25', '48:25', '48:27'],
        name: { az: 'Məscidül-Haram', en: 'al-Masjid al-Haram', ru: 'Запретная мечеть (аль-Масджид аль-Харам)', tr: 'Mescid-i Haram', ar: 'المسجد الحرام' } },
      // Osmani yazıda «عَرَفَٰتٍ» — əlifsiz (normallaşdırılmış: عرفت)
      { id: 'arafat', ar: 'عرفات', forms: ['عرفت'], refs: ['2:198'],
        name: { az: 'Ərəfat', en: 'ʿArafat', ru: 'Арафат', tr: 'Arafat', ar: 'عرفات' } },
      { id: 'mashar', ar: 'المشعر الحرام', forms: ['المشعر الحرام'], refs: ['2:198'],
        name: { az: 'Məşərül-Haram', en: 'al-Mashʿar al-Haram', ru: 'аль-Машар аль-Харам', tr: 'Meş‘ar-i Haram', ar: 'المشعر الحرام' } },
      { id: 'safa', ar: 'الصفا والمروة', forms: ['الصفا', 'المروة'], refs: ['2:158'],
        name: { az: 'Səfa və Mərvə', en: 'as-Safa and al-Marwah', ru: 'Сафа и Марва', tr: 'Safâ ve Merve', ar: 'الصفا والمروة' } },
    ] },

  { id: 'madinah', loc: 'exact', at: [24.4672, 39.6112],
    name: { az: 'Mədinə', en: 'Madinah', ru: 'Медина', tr: 'Medine', ar: 'المدينة' },
    note: {
      az: 'Nöqtə — Peyğəmbər məscidi. Yəsrib (33:13) şəhərin Hicrətdən əvvəlki adıdır. «Əl-mədinə» («şəhər») sözü Quranda başqa şəhərlər üçün də işlənir (məs. 12:30, 18:19, 28:15) — yalnız Peyğəmbərin ﷺ şəhəri barədə olan ayələr verilib.',
      en: 'Pin: the Prophet’s Mosque. Yathrib (33:13) is the city’s name before the Hijrah. The word al-madinah (“the city”) also refers to other cities in the Quran (e.g. 12:30, 18:19, 28:15); only the ayahs about the Prophet’s ﷺ city are listed.',
      ru: 'Точка — Мечеть Пророка. Ясриб (33:13) — название города до хиджры. Слово «аль-мадина» («город») в Коране относится и к другим городам (напр. 12:30, 18:19, 28:15); приведены только аяты о городе Пророка ﷺ.',
      tr: 'Nokta: Mescid-i Nebevî. Yesrib (33:13) şehrin hicretten önceki adıdır. «El-medîne» («şehir») kelimesi Kur’an’da başka şehirler için de geçer (ör. 12:30, 18:19, 28:15); yalnızca Peygamber’in ﷺ şehriyle ilgili âyetler verildi.',
      ar: 'النقطة: المسجد النبوي. ويثرب (33:13) اسم المدينة قبل الهجرة. وكلمة «المدينة» تأتي في القرآن لمدن أخرى أيضًا (مثل 12:30 و18:19 و28:15)؛ ولم تُذكر هنا إلا الآيات التي في مدينة النبي ﷺ.',
    },
    parts: [
      { id: 'madinah', ar: 'المدينة', forms: ['المدينة'], refs: ['9:101', '9:120', '33:60', '63:8'],
        skip: { '7:123': OTHER_CITY, '12:30': OTHER_CITY, '15:67': OTHER_CITY, '18:19': OTHER_CITY, '18:82': OTHER_CITY, '27:48': OTHER_CITY,
          '28:15': OTHER_CITY, '28:18': OTHER_CITY, '28:20': OTHER_CITY, '36:20': OTHER_CITY } },
      { id: 'yathrib', ar: 'يثرب', forms: ['يثرب'], refs: ['33:13'],
        name: { az: 'Yəsrib', en: 'Yathrib', ru: 'Ясриб', tr: 'Yesrib', ar: 'يثرب' } },
    ] },

  { id: 'badr', loc: 'exact', at: [23.7333, 38.7667],
    name: { az: 'Bədr', en: 'Badr', ru: 'Бадр', tr: 'Bedir', ar: 'بدر' },
    note: {
      az: 'Nöqtə — Mədinənin cənub-qərbindəki bugünkü Bədr qəsəbəsi.',
      en: 'Pin: the present-day town of Badr, south-west of Madinah.',
      ru: 'Точка — нынешний город Бадр к юго-западу от Медины.',
      tr: 'Nokta: Medine’nin güneybatısındaki bugünkü Bedir kasabası.',
      ar: 'النقطة: بلدة بدر اليوم، جنوب غرب المدينة.',
    },
    parts: [{ id: 'badr', ar: 'بدر', forms: ['بدر'], refs: ['3:123'] }] },

  { id: 'hunayn', loc: 'area', at: [21.5, 40.1], r: 0.35,
    name: { az: 'Hüneyn', en: 'Hunayn', ru: 'Хунайн', tr: 'Huneyn', ar: 'حنين' },
    note: {
      az: 'Məkkə ilə Taif arasındakı vadi; dəqiq yeri məlum olmadığından yalnız təxmini sahə göstərilib.',
      en: 'A valley between Makkah and Taʾif; its exact place is not certain, so only an approximate area is shown.',
      ru: 'Долина между Меккой и Таифом; точное место не установлено, поэтому показана лишь примерная область.',
      tr: 'Mekke ile Tâif arasındaki vadi; tam yeri kesin olmadığından yalnızca yaklaşık bir alan gösterildi.',
      ar: 'وادٍ بين مكة والطائف؛ ولأن موضعه الدقيق غير مؤكد عُرضت منطقة تقريبية فقط.',
    },
    parts: [{ id: 'hunayn', ar: 'حنين', forms: ['حنين'], refs: ['9:25'] }] },

  { id: 'misr', loc: 'area', at: [30.05, 31.25], r: 1.4,
    name: { az: 'Misir', en: 'Egypt (Misr)', ru: 'Египет (Миср)', tr: 'Mısır', ar: 'مصر' },
    note: {
      az: 'Ölkənin adıdır, ayələrdə şəhər göstərilmir — sahə bugünkü Qahirə ətrafındakı Nil vadisidir. 2:61-də qeyri-müəyyən «misran» işlənir, ona görə siyahıda yoxdur.',
      en: 'The name of the land; the ayahs name no city, so the area shown is the Nile valley around present-day Cairo. 2:61 uses the indefinite miṣran and is not listed.',
      ru: 'Название страны; город в аятах не назван, поэтому показана долина Нила около нынешнего Каира. В 2:61 стоит неопределённое «мисран», этот аят не включён.',
      tr: 'Ülkenin adıdır; âyetlerde şehir belirtilmez, bu yüzden gösterilen alan bugünkü Kahire çevresindeki Nil vadisidir. 2:61’de belirsiz «mısran» geçer, listede yoktur.',
      ar: 'اسم البلد؛ ولا تسمّي الآيات مدينة، فالمنطقة المعروضة وادي النيل حول القاهرة اليوم. وفي 2:61 جاءت «مِصْرًا» نكرة، فلم تُدرج.',
    },
    parts: [{ id: 'misr', ar: 'مصر', forms: ['مصر'], refs: ['10:87', '12:21', '12:99', '43:51'] }] },

  { id: 'babil', loc: 'exact', at: [32.5422, 44.4211],
    name: { az: 'Babil', en: 'Babylon (Babil)', ru: 'Вавилон', tr: 'Babil', ar: 'بابل' },
    note: {
      az: 'Nöqtə — İraqda, əl-Hillə yaxınlığındakı qədim Babil xarabalıqları.',
      en: 'Pin: the ruins of ancient Babylon near al-Hillah, Iraq.',
      ru: 'Точка — руины древнего Вавилона около аль-Хиллы, Ирак.',
      tr: 'Nokta: Irak’ta Hille yakınlarındaki eski Babil kalıntıları.',
      ar: 'النقطة: أطلال بابل القديمة قرب الحلة في العراق.',
    },
    parts: [{ id: 'babil', ar: 'بابل', forms: ['بابل'], refs: ['2:102'] }] },

  { id: 'saba', loc: 'area', at: [15.43, 45.33], r: 1.1,
    name: { az: 'Səba', en: 'Saba’ (Sheba)', ru: 'Саба', tr: 'Sebe', ar: 'سبأ' },
    note: {
      az: 'Səba həm xalqın, həm Yəməndəki ölkəsinin adıdır; sahə onların qədim paytaxtı Məarib ətrafıdır.',
      en: 'Saba’ is the name of a people and of their land in Yemen; the area shown is around Maʾrib, their ancient capital.',
      ru: 'Саба — название народа и его земли в Йемене; показана область вокруг Мариба, их древней столицы.',
      tr: 'Sebe hem bir kavmin hem de Yemen’deki yurdunun adıdır; gösterilen alan eski başkentleri Me’rib çevresidir.',
      ar: 'سبأ اسم قوم وأرضهم في اليمن؛ والمنطقة المعروضة حول مأرب عاصمتهم القديمة.',
    },
    parts: [{ id: 'saba', ar: 'سبأ', forms: ['سبا'], refs: ['27:22', '34:15'] }] },

  { id: 'madyan', loc: 'area', at: [28.4, 35.1], r: 0.9,
    name: { az: 'Mədyən', en: 'Madyan', ru: 'Мадьян', tr: 'Medyen', ar: 'مدين' },
    note: {
      az: 'Həm xalqın, həm yurdunun adıdır. Adətən Ərəbistanın şimal-qərbində, Əqəbə körfəzinin şərqində (əl-Bəd ətrafı) göstərilir; sərhədləri məlum deyil, ona görə təxmini sahədir.',
      en: 'The name of a people and of their land. It is usually placed in north-west Arabia, east of the Gulf of Aqaba (around al-Badʿ); its bounds are not known, so the area is approximate.',
      ru: 'Название народа и его земли. Обычно её помещают на северо-западе Аравии, к востоку от залива Акаба (около аль-Бада); границы неизвестны, поэтому область приблизительна.',
      tr: 'Hem bir kavmin hem de yurdunun adıdır. Genellikle Arabistan’ın kuzeybatısında, Akabe Körfezi’nin doğusunda (el-Bed‘ çevresi) gösterilir; sınırları bilinmediğinden alan yaklaşıktır.',
      ar: 'اسم قوم وأرضهم، ويُجعل عادةً في شمال غرب الجزيرة العربية شرقي خليج العقبة (حول البدع)؛ وحدوده غير معروفة، فالمنطقة تقريبية.',
    },
    parts: [{ id: 'madyan', ar: 'مدين', forms: ['مدين'], refs: ['7:85', '9:70', '11:84', '11:95', '20:40', '22:44', '28:22', '28:23', '28:45', '29:36'] }] },

  { id: 'tur', loc: 'area', disputed: true, at: [28.55, 33.95], r: 0.8,
    name: { az: 'Tur dağı', en: 'Mount at-Tur', ru: 'Гора Тур', tr: 'Tûr Dağı', ar: 'الطور' },
    note: {
      az: 'Allahın Musa ilə danışdığı dağ Sinada göstərilir; hansı zirvə olduğu mübahisəlidir (ənənəvi olaraq Cəbəl Musa), ona görə yalnız Sinanın cənubunda sahə verilib. Tuva eyni hekayədə adı çəkilən vadidir (20:12, 79:16).',
      en: 'The mountain where Musa was spoken to is placed in Sinai; which peak it is is disputed (traditionally Jabal Musa), so only an area in southern Sinai is shown. Tuwa is the valley named in the same story (20:12, 79:16).',
      ru: 'Гору, на которой Аллах говорил с Мусой, помещают на Синае; какая это вершина — спорно (по преданию — Джебель Муса), поэтому показана лишь область на юге Синая. Тува — долина, названная в том же рассказе (20:12, 79:16).',
      tr: 'Mûsâ ile konuşulan dağ Sînâ’da gösterilir; hangi zirve olduğu tartışmalıdır (geleneksel olarak Cebel-i Mûsâ), bu yüzden yalnızca Sînâ’nın güneyinde bir alan verildi. Tuvâ aynı kıssada adı geçen vadidir (20:12, 79:16).',
      ar: 'الجبل الذي كُلّم عنده موسى يُجعل في سيناء، وأيّ قمة هو مختلف فيه (والمشهور جبل موسى)، فعُرضت منطقة في جنوب سيناء فقط. وطُوى الوادي المذكور في القصة نفسها (20:12، 79:16).',
    },
    parts: [
      { id: 'tur', ar: 'الطور', forms: ['الطور'], refs: ['2:63', '2:93', '4:154', '19:52', '20:80', '28:29', '28:46', '52:1'] },
      { id: 'tursina', ar: 'طور سيناء · طور سينين', forms: ['طور سيناء', 'طور سينين'], refs: ['23:20', '95:2'],
        name: { az: 'Turi-Sina (Sinin)', en: 'Tur Sinai (Sinin)', ru: 'Тур Синай (Синин)', tr: 'Tûr-i Sînâ (Sînîn)', ar: 'طور سيناء · طور سينين' } },
      { id: 'tuwa', ar: 'طوى', forms: ['طوى'], refs: ['20:12', '79:16'],
        name: { az: 'Tuva vadisi', en: 'The valley of Tuwa', ru: 'Долина Тува', tr: 'Tuvâ vadisi', ar: 'طُوى' } },
    ] },

  { id: 'aqsa', loc: 'exact', at: [31.7761, 35.2358],
    name: { az: 'Məscidül-Əqsa', en: 'al-Masjid al-Aqsa', ru: 'аль-Масджид аль-Акса', tr: 'Mescid-i Aksâ', ar: 'المسجد الأقصى' },
    note: {
      az: 'Nöqtə — Qüdsdəki Məscidül-Əqsa. Eyni ayədə (17:1) Məscidül-Haram da adlanır.',
      en: 'Pin: al-Masjid al-Aqsa in Jerusalem (al-Quds). The same ayah (17:1) also names al-Masjid al-Haram.',
      ru: 'Точка — аль-Масджид аль-Акса в Иерусалиме (аль-Кудс). В том же аяте (17:1) названа и Запретная мечеть.',
      tr: 'Nokta: Kudüs’teki Mescid-i Aksâ. Aynı âyette (17:1) Mescid-i Haram da anılır.',
      ar: 'النقطة: المسجد الأقصى في القدس. وفي الآية نفسها (17:1) ذُكر المسجد الحرام أيضًا.',
    },
    parts: [{ id: 'aqsa', ar: 'المسجد الأقصى', forms: ['المسجد الاقصا'], refs: ['17:1'] }] },

  { id: 'ahqaf', loc: 'area', disputed: true, at: [18.2, 49.5], r: 2.6,
    name: { az: 'Əhqaf', en: 'al-Ahqaf', ru: 'аль-Ахкаф', tr: 'Ahkâf', ar: 'الأحقاف' },
    note: {
      az: 'Ad xalqının yurdu. Əhqaf («qum təpələri») Cənubi Ərəbistanda, Yəmənlə Oman arasında, Rübül-Xali səhrasının kənarında göstərilir; sərhədləri mübahisəlidir, ona görə yalnız geniş sahə verilib.',
      en: 'The land of ʿAd. Al-Ahqaf (“the sand dunes”) is placed in southern Arabia between Yemen and Oman, at the edge of the Empty Quarter; its extent is disputed, so only a broad area is shown.',
      ru: 'Земля адитов. Аль-Ахкаф («песчаные холмы») помещают на юге Аравии между Йеменом и Оманом, на краю пустыни Руб-эль-Хали; её границы спорны, поэтому показана лишь широкая область.',
      tr: 'Âd kavminin yurdu. Ahkâf («kum tepeleri») Güney Arabistan’da, Yemen ile Umman arasında, Rub‘ul-Hâlî çölünün kenarında gösterilir; sınırları tartışmalı olduğundan yalnızca geniş bir alan verildi.',
      ar: 'ديار عاد. والأحقاف (الرمال المستطيلة) تُجعل في جنوب الجزيرة العربية بين اليمن وعُمان على طرف الربع الخالي؛ وحدودها مختلف فيها، فعُرضت منطقة واسعة فقط.',
    },
    parts: [{ id: 'ahqaf', ar: 'الأحقاف', forms: ['الاحقاف'], refs: ['46:21'] }] },

  { id: 'hijr', loc: 'exact', at: [26.79, 37.95],
    name: { az: 'Hicr', en: 'al-Hijr', ru: 'аль-Хиджр', tr: 'Hicr', ar: 'الحجر' },
    note: {
      az: 'Səmud xalqının yurdu; adətən Ərəbistanın şimal-qərbində, əl-Ula yaxınlığındakı Hegra (Mədain Saleh) ilə eyniləşdirilir. Nöqtə — Hegra (bu eyniləşdirmə ənənəvidir, ayədə deyilmir).',
      en: 'The land of Thamud; it is usually identified with Hegra (Madaʾin Salih) near al-ʿUla in north-west Arabia. Pin: Hegra (the identification is traditional, not stated in the ayah).',
      ru: 'Земля самудян; её обычно отождествляют с Хегрой (Мадаин Салих) около аль-Улы на северо-западе Аравии. Точка — Хегра (это отождествление традиционное, в аяте оно не названо).',
      tr: 'Semûd kavminin yurdu; genellikle Arabistan’ın kuzeybatısında, el-Ulâ yakınlarındaki Hegra (Medâin-i Sâlih) ile özdeşleştirilir. Nokta: Hegra (bu özdeşleştirme gelenekseldir, ayette belirtilmez).',
      ar: 'ديار ثمود، وتُطابَق عادةً بالحِجر (مدائن صالح) قرب العُلا في شمال غرب الجزيرة العربية. النقطة: الحِجر (وهذا التعيين تقليدي، لم يُذكر في الآية).',
    },
    // «ٱلْحِجْرِ» (15:80) — «ٱلْحَجَرَ» (daş, 2:60, 7:160) normallaşdırılmış mətndə eynidir
    parts: [{ id: 'hijr', ar: 'الحجر', forms: ['الحجر'], refs: ['15:80'], skip: { '2:60': STONE, '7:160': STONE } }] },

  { id: 'iram', loc: 'none', disputed: true,
    name: { az: 'İrəm', en: 'Iram', ru: 'Ирам', tr: 'İrem', ar: 'إرم' },
    note: {
      az: '«Sütunlu İrəm» (89:7) Ad xalqı ilə birgə çəkilir; onun şəhər, xalq, yoxsa əcdad olduğu və harada olduğu mübahisəlidir, ona görə xəritədə nöqtəsi yoxdur.',
      en: 'Iram “of the pillars” (89:7) is named together with ʿAd; whether it was a city, a people or an ancestor, and where it was, is disputed, so it has no pin on the map.',
      ru: 'Ирам «с колоннами» (89:7) назван вместе с адитами; был ли это город, народ или предок и где он находился — спорно, поэтому на карте точки нет.',
      tr: '«Sütunlarla dolu İrem» (89:7) Âd kavmiyle birlikte anılır; bir şehir mi, bir kavim mi yoksa bir ata mı olduğu ve nerede olduğu tartışmalı olduğundan haritada noktası yoktur.',
      ar: '«إرم ذات العماد» (89:7) ذُكرت مع عاد؛ واختُلف أهي مدينة أم قبيلة أم جدّ، واختُلف في موضعها، فليس لها نقطة على الخريطة.',
    },
    parts: [{ id: 'iram', ar: 'إرم', forms: ['ارم'], refs: ['89:7'] }] },

  { id: 'rass', loc: 'none', disputed: true,
    name: { az: 'Rəss', en: 'ar-Rass', ru: 'ар-Расс', tr: 'Res', ar: 'الرس' },
    note: {
      az: '«Rəss əhli» (25:38, 50:12); yer dəqiq müəyyən edilməyib, ona görə xəritədə nöqtəsi yoxdur.',
      en: 'The people of ar-Rass (25:38, 50:12); the place has not been identified with certainty, so it has no pin on the map.',
      ru: '«Обитатели ар-Расса» (25:38, 50:12); место точно не установлено, поэтому на карте точки нет.',
      tr: '«Res halkı» (25:38, 50:12); yer kesin olarak belirlenmediği için haritada noktası yoktur.',
      ar: '«أصحاب الرس» (25:38، 50:12)؛ ولم يُحدَّد الموضع بيقين، فليس له نقطة على الخريطة.',
    },
    parts: [{ id: 'rass', ar: 'الرس', forms: ['الرس'], refs: ['25:38', '50:12'] }] },

  // Osmani yazıda 26:176 və 38:13 — «لْـَٔيْكَةِ» (əlifsiz: ليكة), 15:78 və 50:14 — «ٱلْأَيْكَةِ»
  { id: 'aykah', loc: 'none', disputed: true,
    name: { az: 'Əykə', en: 'al-Aykah', ru: 'аль-Айка', tr: 'Eyke', ar: 'الأيكة' },
    note: {
      az: '«Əykə əhli» («sıx ağaclıq»), onlara Şueyb göndərilib (26:176–177). Bəziləri onu Mədyənlə bağlayır, digərləri isə bunları iki ayrı xalq sayır, ona görə ayrıca nöqtəsi yoxdur.',
      en: 'The people of al-Aykah (“the thicket”), to whom Shuʿayb was sent (26:176–177). Some link it with Madyan, others treat them as two peoples, so it has no pin of its own.',
      ru: '«Обитатели аль-Айки» («чащи»), к которым был послан Шуайб (26:176–177). Одни связывают её с Мадьяном, другие считают их двумя народами, поэтому отдельной точки нет.',
      tr: '«Eyke halkı» («sık ağaçlık»), onlara Şuayb gönderildi (26:176–177). Bazıları onu Medyen ile ilişkilendirir, bazıları ise bunları iki ayrı kavim sayar; bu yüzden ayrı bir noktası yoktur.',
      ar: '«أصحاب الأيكة» (الشجر الملتف)، أُرسل إليهم شعيب (26:176–177). فبعضهم يربطها بمدين، وبعضهم يعدّهما قومين، فليس لها نقطة مستقلة.',
    },
    parts: [{ id: 'aykah', ar: 'الأيكة', forms: ['الايكة', 'ليكة'], refs: ['15:78', '26:176', '38:13', '50:14'] }] },

  { id: 'judi', loc: 'area', disputed: true, at: [37.37, 42.35], r: 0.55,
    name: { az: 'Cudi dağı', en: 'Mount al-Judi', ru: 'Гора аль-Джуди', tr: 'Cûdi Dağı', ar: 'الجودي' },
    note: {
      az: 'Gəminin dayandığı dağ (11:44). Yeri mübahisəlidir; göstərilən sahə — ənənəvi eyniləşdirmələrdən biri, Türkiyənin cənub-şərqindəki Cudi dağı.',
      en: 'The mountain where the Ark came to rest (11:44). Its location is disputed; the area shown is one traditional identification, Mount Cudi in south-eastern Turkey.',
      ru: 'Гора, на которой остановился ковчег (11:44). Её местоположение спорно; показана область одного из традиционных отождествлений — гора Джуди на юго-востоке Турции.',
      tr: 'Geminin durduğu dağ (11:44). Yeri tartışmalıdır; gösterilen alan geleneksel özdeşleştirmelerden biri olan Türkiye’nin güneydoğusundaki Cûdi Dağı’dır.',
      ar: 'الجبل الذي استوت عليه السفينة (11:44). وموضعه مختلف فيه؛ والمنطقة المعروضة أحد التعيينات التقليدية: جبل الجودي في جنوب شرق تركيا.',
    },
    parts: [{ id: 'judi', ar: 'الجودي', forms: ['الجودي'], refs: ['11:44'] }] },
]

/** Yerin bütün ayələri (təkrarsız, mushaf sırası ilə) */
export function placeRefs(p) {
  const all = [...new Set(p.parts.flatMap(x => x.refs))]
  const n = (r) => { const [s, a] = r.split(':').map(Number); return s * 1000 + a }
  return all.sort((a, b) => n(a) - n(b))
}

/** Bütün ayələr (generator və testlər) */
export const QP_REFS = [...new Set(QP_PLACES.flatMap(placeRefs))]

/** Surədə adı keçən yerlər (mushaf sırası ilə): [{ place, ref }] — ref: surədəki ilk ayə. «Surə bir baxışda» → xəritəyə keçid */
export const placesOfSurah = (n) => QP_PLACES
  .map(place => ({ place, ref: placeRefs(place).find(r => r.startsWith(`${n}:`)) }))
  .filter(x => x.ref)
  .sort((a, b) => a.ref.split(':')[1] - b.ref.split(':')[1])

/** Hissənin adı: öz adı yoxdursa — yerin adı */
export const partName = (place, part) => part.name || place.name
