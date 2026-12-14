// ═══════════════════════════════════════════════════════
// Səhabə profilləri — 5 dil (az / en / ru / ar / tr)
//
// SahabePage.jsx-dən çıxarıldı ki, Node skriptləri (scripts/prerender.mjs —
// /sahaba/<slug> statik səhifələri) də oxuya bilsin: JSX faylından import
// etmək mümkün deyil. Məzmun dəyişdirilməyib.
// ═══════════════════════════════════════════════════════

/* ── Sahabi Data (20 companions) ──
   Hədislər (hadiths) burada YOXDUR — src/data/sahabaHadiths.js (avtomatik:
   scripts/build-sahaba-hadiths.mjs, qərarlar src/data/sahabaHadithSources.json).
   Sahibin hədis qaydası (2026-12-14): ərəbcə hadith-api-dən hərfi, tərcümə
   HadeethEnc, yoxdursa etiketli AI tərcüməsi; hərfi mənbəsi olmayan rəvayətlər
   (Əhməd, Hakim, İbn Kəsir, İbn Sad, nömrəsi mətnlə tutuşmayanlar) çıxarılıb. */
import { SAHABA_HADITHS } from './sahabaHadiths.js'

export const SAHABA = [
  {
    id: 1,
    name: { ar:'أبو بكر الصديق', az:'Əbu Bəkr əs-Siddiq', en:'Abu Bakr as-Siddiq', ru:'Абу Бакр ас-Сиддик', tr:'Ebu Bekir es-Sıddık' },
    title: { az:'Birinci xəlifə', en:'First Caliph', ru:'Первый Халиф', ar:'الخليفة الأول', tr:'İlk Halife' },
    bio: {
      az:'Əbu Bəkr əs-Siddiq İslama ilk iman gətirən kişilərdən biridir. Hz. Peyğəmbərin (s.a.s) ən yaxın dostu və qayınatası idi. Hicrət zamanı Peyğəmbərlə birlikdə mağarada gizləndi. Peyğəmbərdən sonra birinci xəlifə oldu və riddə müharibələrini idarə edərək İslam dövlətinin bütövlüyünü qorudu.',
      en:'Abu Bakr as-Siddiq was one of the first men to embrace Islam. He was the closest friend and father-in-law of Prophet Muhammad ﷺ. He accompanied the Prophet during the Hijra, hiding in the Cave of Thawr. After the Prophet\'s death, he became the first Caliph and preserved the unity of the Islamic state during the Ridda Wars.',
      ru:'Абу Бакр ас-Сиддик был одним из первых мужчин, принявших Ислам. Он был ближайшим другом и тестем Пророка Мухаммада ﷺ. Он сопровождал Пророка во время Хиджры, укрываясь в пещере Саур. После смерти Пророка он стал первым Халифом и сохранил единство исламского государства во время войн Ридда.',
      ar:'أبو بكر الصديق كان من أوائل الرجال الذين أسلموا. كان أقرب أصدقاء النبي محمد ﷺ وكان حماه. رافق النبي في الهجرة واختبأ معه في غار ثور. بعد وفاة النبي أصبح أول خليفة وحافظ على وحدة الدولة الإسلامية خلال حروب الردة.',
      tr:'Ebu Bekir es-Sıddık, İslam\'ı kabul eden ilk erkeklerden biriydi. Hz. Peygamber\'in (s.a.s) en yakın dostu ve kayınpederiydi. Hicret sırasında Peygamber\'le birlikte Sevr Mağarası\'nda saklandı. Peygamber\'in vefatından sonra ilk halife oldu ve Ridde Savaşları sırasında İslam devletinin birliğini korudu.',
    },
    facts: [
      { az:'İslama ilk iman gətirən azad kişidir', en:'First free man to accept Islam', ru:'Первый свободный мужчина, принявший Ислам', ar:'أول رجل حر أسلم', tr:'İslam\'ı kabul eden ilk hür erkek' },
      { az:'Bütün malını İslam yolunda xərcləmişdir', en:'Spent all his wealth for Islam', ru:'Потратил все свое состояние на пути Ислама', ar:'أنفق كل ماله في سبيل الإسلام', tr:'Tüm malını İslam yolunda harcadı' },
      { az:'Quranı ilk dəfə kitab şəklində topladı', en:'First to compile the Quran into a book', ru:'Первый, кто собрал Коран в книгу', ar:'أول من جمع القرآن في مصحف', tr:'Kur\'an\'ı ilk defa kitap haline getiren kişi' },
      { az:'2 il xəlifəlik etmişdir (632-634)', en:'Served as Caliph for 2 years (632-634)', ru:'Был Халифом 2 года (632-634)', ar:'تولى الخلافة سنتين (632-634)', tr:'2 yıl halifelik yaptı (632-634)' },
    ],
  },
  {
    id: 2,
    name: { ar:'عمر بن الخطاب', az:'Ömər ibn əl-Xəttab', en:'Umar ibn al-Khattab', ru:'Умар ибн аль-Хаттаб', tr:'Ömer ibn el-Hattab' },
    title: { az:'İkinci xəlifə', en:'Second Caliph', ru:'Второй Халиф', ar:'الخليفة الثاني', tr:'İkinci Halife' },
    bio: {
      az:'Ömər ibn əl-Xəttab İslamın ən güclü xəlifələrindən biridir. Əvvəlcə İslama düşmən idi, lakin sonra iman gətirib müsəlmanların ən böyük simalarından birinə çevrildi. Ədaləti ilə tanınırdı və xilafəti dövründə İslam dövləti böyük genişlənmə yaşadı.',
      en:'Umar ibn al-Khattab was one of the most powerful caliphs in Islam. Initially hostile to Islam, he later embraced it and became one of the greatest figures among Muslims. Known for his justice, the Islamic state experienced great expansion during his caliphate.',
      ru:'Умар ибн аль-Хаттаб был одним из самых могущественных халифов в Исламе. Сначала враждебный к Исламу, он позже принял его и стал одной из величайших фигур среди мусульман. Известный своей справедливостью, при его халифате Исламское государство пережило великое расширение.',
      ar:'عمر بن الخطاب كان من أقوى الخلفاء في الإسلام. كان في البداية معاديًا للإسلام ثم أسلم وأصبح من أعظم الشخصيات بين المسلمين. عُرف بعدله وشهدت الدولة الإسلامية توسعًا كبيرًا في عهد خلافته.',
      tr:'Ömer ibn el-Hattab, İslam\'ın en güçlü halifelerinden biriydi. Başlangıçta İslam\'a düşmandı, ancak daha sonra iman edip Müslümanların en büyük şahsiyetlerinden biri oldu. Adaleti ile tanınırdı ve halifeliği döneminde İslam devleti büyük bir genişleme yaşadı.',
    },
    facts: [
      { az:'Ədaləti ilə "Əl-Faruq" (haqqı batildən ayıran) ləqəbi verilmişdir', en:'Given the title "Al-Faruq" (the one who distinguishes truth from falsehood)', ru:'Получил прозвище «Аль-Фарук» (различающий истину от лжи)', ar:'لُقِّب بـ"الفاروق" لتمييزه الحق من الباطل', tr:'"El-Faruk" (hakkı batıldan ayıran) lakabı verilmiştir' },
      { az:'10 il xəlifəlik etmişdir (634-644)', en:'Served as Caliph for 10 years (634-644)', ru:'Был Халифом 10 лет (634-644)', ar:'تولى الخلافة عشر سنوات (634-644)', tr:'10 yıl halifelik yaptı (634-644)' },
      { az:'Hicri təqvimi tətbiq edən ilk xəlifədir', en:'First caliph to implement the Hijri calendar', ru:'Первый халиф, внедривший хиджрийский календарь', ar:'أول من وضع التقويم الهجري', tr:'Hicri takvimi uygulayan ilk halifedir' },
    ],
  },
  {
    id: 3,
    name: { ar:'عثمان بن عفان', az:'Osman ibn Əffan', en:'Uthman ibn Affan', ru:'Усман ибн Аффан', tr:'Osman ibn Affan' },
    title: { az:'Üçüncü xəlifə', en:'Third Caliph', ru:'Третий Халиф', ar:'الخليفة الثالث', tr:'Üçüncü Halife' },
    bio: {
      az:'Osman ibn Əffan səxavəti və həyası ilə tanınan səhabədir. Peyğəmbərin ﷺ iki qızı ilə evləndiyi üçün "Zun-Nureyn" (iki nur sahibi) ləqəbi verilmişdir. Quranın standart nüsxəsini hazırladı.',
      en:'Uthman ibn Affan was known for his generosity and modesty. He was given the title "Dhun-Nurayn" (possessor of two lights) because he married two daughters of the Prophet ﷺ. He standardized the Quran into a single text.',
      ru:'Усман ибн Аффан был известен своей щедростью и скромностью. Он получил прозвище «Зун-Нурайн» (обладатель двух светочей), так как женился на двух дочерях Пророка ﷺ. Он стандартизировал Коран в единый текст.',
      ar:'عثمان بن عفان كان معروفًا بكرمه وحيائه. لُقِّب بـ"ذو النورين" لأنه تزوج ابنتين من بنات النبي ﷺ. قام بتوحيد نسخ القرآن الكريم.',
      tr:'Osman ibn Affan, cömertliği ve hayâsı ile tanınan bir sahabeydi. Peygamber\'in ﷺ iki kızıyla evlendiği için "Zün-Nureyn" (iki nur sahibi) lakabı verilmiştir. Kur\'an\'ın standart nüshasını hazırladı.',
    },
    facts: [
      { az:'"Zun-Nureyn" — Peyğəmbərin iki qızı ilə evlənmişdir', en:'"Dhun-Nurayn" — married two daughters of the Prophet', ru:'«Зун-Нурайн» — женился на двух дочерях Пророка', ar:'"ذو النورين" — تزوج ابنتين من بنات النبي', tr:'"Zün-Nureyn" — Peygamber\'in iki kızıyla evlendi' },
      { az:'Quranı standart nüsxə halında topladı', en:'Compiled the standard version of the Quran', ru:'Составил стандартную версию Корана', ar:'جمع القرآن في مصحف واحد', tr:'Kur\'an\'ın standart nüshasını derledi' },
      { az:'12 il xəlifəlik etmişdir (644-656)', en:'Served as Caliph for 12 years (644-656)', ru:'Был Халифом 12 лет (644-656)', ar:'تولى الخلافة اثنتي عشرة سنة (644-656)', tr:'12 yıl halifelik yaptı (644-656)' },
    ],
  },
  {
    id: 4,
    name: { ar:'علي بن أبي طالب', az:'Əli ibn Əbu Talib', en:'Ali ibn Abi Talib', ru:'Али ибн Абу Талиб', tr:'Ali ibn Ebi Talib' },
    title: { az:'Dördüncü xəlifə', en:'Fourth Caliph', ru:'Четвёртый Халиф', ar:'الخليفة الرابع', tr:'Dördüncü Halife' },
    bio: {
      az:'Əli ibn Əbu Talib Peyğəmbərin ﷺ əmisi oğlu və kürəkəni idi. İslama iman gətirən ilk uşaqdır. Cəsarəti, elmi və ədaləti ilə tanınırdı. Dördüncü xəlifə olaraq xidmət etdi.',
      en:'Ali ibn Abi Talib was the cousin and son-in-law of Prophet Muhammad ﷺ. He was the first child to accept Islam. Known for his bravery, knowledge, and justice, he served as the fourth Caliph.',
      ru:'Али ибн Абу Талиб был двоюродным братом и зятем Пророка Мухаммада ﷺ. Он был первым ребёнком, принявшим Ислам. Известный своей храбростью, знаниями и справедливостью, он был четвёртым Халифом.',
      ar:'علي بن أبي طالب كان ابن عم النبي محمد ﷺ وصهره. كان أول طفل يُسلم. عُرف بشجاعته وعلمه وعدله. تولى الخلافة الرابعة.',
      tr:'Ali ibn Ebi Talib, Hz. Peygamber\'in ﷺ amcaoğlu ve damadıydı. İslam\'ı kabul eden ilk çocuktur. Cesareti, ilmi ve adaleti ile tanınırdı. Dördüncü halife olarak hizmet etti.',
    },
    facts: [
      { az:'İslama iman gətirən ilk uşaqdır', en:'First child to accept Islam', ru:'Первый ребёнок, принявший Ислам', ar:'أول طفل أسلم', tr:'İslam\'ı kabul eden ilk çocuk' },
      { az:'Peyğəmbərin qızı Fatimə ilə evlənmişdir', en:'Married Fatimah, daughter of the Prophet', ru:'Женился на Фатиме, дочери Пророка', ar:'تزوج فاطمة بنت النبي', tr:'Peygamber\'in kızı Fatıma ile evlendi' },
    ],
  },
  {
    id: 5,
    name: { ar:'خديجة بنت خويلد', az:'Xədicə bint Xüveylid', en:'Khadijah bint Khuwaylid', ru:'Хадиджа бинт Хувайлид', tr:'Hatice bint Huveylid' },
    title: { az:'Peyğəmbərin ilk xanımı', en:'First wife of the Prophet', ru:'Первая жена Пророка', ar:'أولى زوجات النبي', tr:'Peygamber\'in ilk eşi' },
    bio: {
      az:'Xədicə bint Xüveylid Peyğəmbərin ﷺ ilk xanımı və İslama iman gətirən ilk insandır. Varlı bir iş qadını idi və bütün malını İslam yolunda sərf etdi. Peyğəmbərin ən çətin anlarında onun ən böyük dayağı oldu.',
      en:'Khadijah bint Khuwaylid was the first wife of Prophet Muhammad ﷺ and the first person to accept Islam. She was a wealthy businesswoman who spent all her wealth for the cause of Islam. She was the greatest support for the Prophet during his most difficult times.',
      ru:'Хадиджа бинт Хувайлид была первой женой Пророка Мухаммада ﷺ и первым человеком, принявшим Ислам. Она была богатой предпринимательницей, потратившей всё своё состояние на дело Ислама. Она была главной опорой Пророка в самые трудные времена.',
      ar:'خديجة بنت خويلد كانت أولى زوجات النبي محمد ﷺ وأول من أسلم. كانت سيدة أعمال ثرية أنفقت كل مالها في سبيل الإسلام. كانت أعظم سند للنبي في أصعب أوقاته.',
      tr:'Hatice bint Huveylid, Hz. Peygamber\'in ﷺ ilk eşi ve İslam\'ı kabul eden ilk insandır. Zengin bir iş kadınıydı ve tüm malını İslam yolunda harcadı. Peygamber\'in en zor anlarında en büyük desteği oldu.',
    },
    facts: [
      { az:'İslama iman gətirən ilk insandır', en:'First person to accept Islam', ru:'Первый человек, принявший Ислам', ar:'أول من أسلم', tr:'İslam\'ı kabul eden ilk insan' },
      { az:'Uğurlu bir iş qadını idi', en:'Successful businesswoman', ru:'Успешная предпринимательница', ar:'كانت سيدة أعمال ناجحة', tr:'Başarılı bir iş kadınıydı' },
      { az:'Peyğəmbərlə 25 il evli qalmışdır', en:'Married to the Prophet for 25 years', ru:'Была замужем за Пророком 25 лет', ar:'بقيت زوجة النبي 25 عامًا', tr:'Peygamber ile 25 yıl evli kaldı' },
    ],
  },
  {
    id: 6,
    name: { ar:'عائشة بنت أبي بكر', az:'Aişə bint Əbu Bəkr', en:'Aisha bint Abi Bakr', ru:'Аиша бинт Абу Бакр', tr:'Ayşe bint Ebi Bekir' },
    title: { az:'Böyük alimə xanım', en:'Great female scholar', ru:'Великая учёная', ar:'العالمة الكبرى', tr:'Büyük kadın alim' },
    bio: {
      az:'Aişə bint Əbu Bəkr Peyğəmbərin ﷺ xanımı və Əbu Bəkrin qızı idi. İslamın ən böyük qadın alimlərindən biri olub, 2200-dən çox hədis rəvayət etmişdir.',
      en:'Aisha bint Abi Bakr was the wife of Prophet Muhammad ﷺ and daughter of Abu Bakr. She was one of the greatest female scholars in Islam, narrating over 2,200 hadiths.',
      ru:'Аиша бинт Абу Бакр была женой Пророка Мухаммада ﷺ и дочерью Абу Бакра. Она была одной из величайших женщин-учёных в Исламе, передавшей более 2200 хадисов.',
      ar:'عائشة بنت أبي بكر كانت زوجة النبي محمد ﷺ وابنة أبي بكر. كانت من أعظم العالمات في الإسلام وروت أكثر من 2200 حديث.',
      tr:'Ayşe bint Ebi Bekir, Hz. Peygamber\'in ﷺ eşi ve Ebu Bekir\'in kızıydı. İslam\'ın en büyük kadın alimlerinden biri olup, 2200\'den fazla hadis rivayet etmiştir.',
    },
    facts: [
      { az:'2200-dən çox hədis rəvayət etmişdir', en:'Narrated over 2,200 hadiths', ru:'Передала более 2200 хадисов', ar:'روت أكثر من 2200 حديث', tr:'2200\'den fazla hadis rivayet etti' },
      { az:'Fiqh, təfsir və tibb sahəsində dərin biliyə sahib idi', en:'Had deep knowledge in jurisprudence, exegesis, and medicine', ru:'Обладала глубокими знаниями в юриспруденции, толковании и медицине', ar:'كانت ذات علم عميق في الفقه والتفسير والطب', tr:'Fıkıh, tefsir ve tıp alanında derin bilgiye sahipti' },
      { az:'"Ümmül-Möminin" — Möminlərin anası ləqəbi verilmişdir', en:'Given the title "Umm al-Mu\'minin" — Mother of the Believers', ru:'Получила прозвище «Умм аль-Муминин» — Мать Верующих', ar:'لُقِّبت بـ"أم المؤمنين"', tr:'"Ümmü\'l-Mü\'minin" — Mü\'minlerin Annesi lakabı verilmiştir' },
    ],
  },
  {
    id: 7,
    name: { ar:'فاطمة بنت محمد', az:'Fatimə bint Muhəmməd', en:'Fatimah bint Muhammad', ru:'Фатима бинт Мухаммад', tr:'Fatıma bint Muhammed' },
    title: { az:'Peyğəmbərin qızı', en:'Daughter of the Prophet', ru:'Дочь Пророка', ar:'بنت النبي', tr:'Peygamber\'in kızı' },
    bio: {
      az:'Fatimə bint Muhəmməd Peyğəmbərin ﷺ ən kiçik və ən sevimli qızı idi. Əli ibn Əbu Taliblə evlənmiş, Həsən və Hüseynin anası olmuşdur. Səbri, ibadəti və təvazökarlığı ilə tanınırdı.',
      en:'Fatimah bint Muhammad was the youngest and most beloved daughter of Prophet Muhammad ﷺ. She married Ali ibn Abi Talib and was the mother of Hasan and Husayn. She was known for her patience, worship, and humility.',
      ru:'Фатима бинт Мухаммад была младшей и самой любимой дочерью Пророка Мухаммада ﷺ. Она вышла замуж за Али ибн Абу Талиба и была матерью Хасана и Хусейна. Она была известна своим терпением, поклонением и скромностью.',
      ar:'فاطمة بنت محمد كانت أصغر بنات النبي ﷺ وأحبهن إليه. تزوجت عليًا بن أبي طالب وكانت أم الحسن والحسين. عُرفت بصبرها وعبادتها وتواضعها.',
      tr:'Fatıma bint Muhammed, Hz. Peygamber\'in ﷺ en küçük ve en sevgili kızıydı. Ali ibn Ebi Talib ile evlendi, Hasan ve Hüseyin\'in annesi oldu. Sabrı, ibadeti ve tevazusu ile tanınırdı.',
    },
    facts: [
      { az:'"Əz-Zəhra" — Parlayan ləqəbi verilmişdir', en:'Given the title "Az-Zahra" — The Radiant', ru:'Получила прозвище «Аз-Захра» — Сияющая', ar:'لُقِّبت بـ"الزهراء"', tr:'"Ez-Zehra" — Parlayan lakabı verilmiştir' },
      { az:'Həsən və Hüseynin anasıdır', en:'Mother of Hasan and Husayn', ru:'Мать Хасана и Хусейна', ar:'أم الحسن والحسين', tr:'Hasan ve Hüseyin\'in annesidir' },
      { az:'Peyğəmbərdən ﷺ 6 ay sonra vəfat etmişdir', en:'Passed away 6 months after the Prophet ﷺ', ru:'Скончалась через 6 месяцев после Пророка ﷺ', ar:'توفيت بعد النبي ﷺ بستة أشهر', tr:'Peygamber\'den ﷺ 6 ay sonra vefat etti' },
    ],
  },
  {
    id: 8,
    name: { ar:'بلال بن رباح', az:'Bilal ibn Rəbah', en:'Bilal ibn Rabah', ru:'Биляль ибн Рабах', tr:'Bilal ibn Rebah' },
    title: { az:'İlk müəzzin', en:'First muezzin', ru:'Первый муэдзин', ar:'أول مؤذن في الإسلام', tr:'İlk müezzin' },
    bio: {
      az:'Bilal ibn Rəbah İslamın ilk müəzzinidir. Həbəşistanlı bir kölə idi və İslama iman gətirdiyinə görə ağır işgəncələrə məruz qaldı. Əbu Bəkr onu satın alıb azad etdi. "Əhad, Əhad" (Allah birdir) deyərək işgəncələrə dözdü.',
      en:'Bilal ibn Rabah was the first muezzin of Islam. He was an Abyssinian slave who faced severe torture for accepting Islam. Abu Bakr purchased and freed him. He endured torture while proclaiming "Ahad, Ahad" (God is One).',
      ru:'Биляль ибн Рабах был первым муэдзином в Исламе. Он был абиссинским рабом, подвергшимся жестоким пыткам за принятие Ислама. Абу Бакр купил и освободил его. Он переносил пытки, произнося «Ахад, Ахад» (Бог Один).',
      ar:'بلال بن رباح كان أول مؤذن في الإسلام. كان عبدًا حبشيًا تعرض لعذاب شديد بسبب إسلامه. اشتراه أبو بكر وأعتقه. تحمل العذاب وهو يردد "أحد أحد".',
      tr:'Bilal ibn Rebah, İslam\'ın ilk müezzinidir. Habeşistanlı bir köleydi ve İslam\'ı kabul ettiği için ağır işkencelere maruz kaldı. Ebu Bekir onu satın alıp azat etti. "Ehad, Ehad" (Allah birdir) diyerek işkencelere dayandı.',
    },
    facts: [
      { az:'İslama ilk iman gətirən kölələrdəndir', en:'Among the first slaves to accept Islam', ru:'Один из первых рабов, принявших Ислам', ar:'من أوائل العبيد الذين أسلموا', tr:'İslam\'ı kabul eden ilk kölelerden biri' },
      { az:'Bədr, Uhud və bütün döyüşlərdə iştirak etmişdir', en:'Participated in Badr, Uhud, and all battles', ru:'Участвовал в битвах при Бадре, Ухуде и всех остальных', ar:'شارك في بدر وأحد وجميع الغزوات', tr:'Bedir, Uhud ve tüm savaşlara katıldı' },
      { az:'Peyğəmbərdən ﷺ sonra azan verməmişdir', en:'Did not call the adhan after the Prophet ﷺ passed', ru:'Не читал азан после кончины Пророка ﷺ', ar:'لم يؤذن بعد وفاة النبي ﷺ', tr:'Peygamber\'den ﷺ sonra ezan okumadı' },
    ],
  },
  {
    id: 9,
    name: { ar:'أبو هريرة', az:'Əbu Hureyrə', en:'Abu Hurairah', ru:'Абу Хурайра', tr:'Ebu Hureyre' },
    title: { az:'Ən çox hədis rəvayət edən', en:'Most prolific hadith narrator', ru:'Самый плодовитый передатчик хадисов', ar:'أكثر الصحابة رواية للحديث', tr:'En çok hadis rivayet eden' },
    bio: {
      az:'Əbu Hureyrə 5374 hədis rəvayət etməklə ən çox hədis rəvayət edən səhabədir. Peyğəmbərlə ﷺ 3 il birlikdə olmasına baxmayaraq, güclü yaddaşı sayəsində ən çox hədis rəvayət edən kişi olmuşdur.',
      en:'Abu Hurairah narrated 5,374 hadiths, making him the most prolific hadith narrator among the companions. Despite being with the Prophet ﷺ for only 3 years, his strong memory made him the top narrator.',
      ru:'Абу Хурайра передал 5374 хадиса, что делает его самым плодовитым передатчиком хадисов среди сподвижников. Несмотря на то, что он был с Пророком ﷺ всего 3 года, его сильная память сделала его главным передатчиком.',
      ar:'أبو هريرة روى 5374 حديثًا مما يجعله أكثر الصحابة رواية للحديث. رغم صحبته للنبي ﷺ ثلاث سنوات فقط إلا أن ذاكرته القوية جعلته أكثر الرواة.',
      tr:'Ebu Hureyre, 5374 hadis rivayet ederek sahabeler arasında en çok hadis rivayet eden kişi olmuştur. Peygamber ﷺ ile sadece 3 yıl birlikte olmasına rağmen, güçlü hafızası onu en çok rivayet eden kişi yaptı.',
    },
    facts: [
      { az:'5374 hədis rəvayət etmişdir', en:'Narrated 5,374 hadiths', ru:'Передал 5374 хадиса', ar:'روى 5374 حديثًا', tr:'5374 hadis rivayet etti' },
      { az:'Əsl adı Əbdürrəhman ibn Saxr əd-Dövsidir', en:'Real name is Abdur-Rahman ibn Sakhr ad-Dawsi', ru:'Настоящее имя — Абдуррахман ибн Сахр ад-Дауси', ar:'اسمه الحقيقي عبد الرحمن بن صخر الدوسي', tr:'Gerçek adı Abdurrahman ibn Sahr ed-Devsi\'dir' },
      { az:'Pişik sevgisi üçün "Əbu Hureyrə" (pişiklərin atası) ləqəbi almışdır', en:'Got the name "Abu Hurairah" (father of kittens) for his love of cats', ru:'Получил имя «Абу Хурайра» (отец котят) за любовь к кошкам', ar:'سُمِّي "أبو هريرة" لحبه للقطط', tr:'Kedi sevgisi nedeniyle "Ebu Hureyre" (kedilerin babası) lakabını aldı' },
    ],
  },
  {
    id: 10,
    name: { ar:'عبد الله بن مسعود', az:'Abdullah ibn Məsud', en:'Abdullah ibn Masud', ru:'Абдуллах ибн Масуд', tr:'Abdullah ibn Mesud' },
    title: { az:'Quran mütəxəssisi', en:'Quran expert', ru:'Эксперт по Корану', ar:'خبير القرآن', tr:'Kur\'an uzmanı' },
    bio: {
      az:'Abdullah ibn Məsud İslama ilk iman gətirən altıncı şəxsdir. Quranı ən yaxşı bilən səhabələrdən biri idi. Peyğəmbər ﷺ onun Quran oxumasını dinləməyi çox sevərdi.',
      en:'Abdullah ibn Masud was the sixth person to accept Islam. He was one of the companions who knew the Quran best. The Prophet ﷺ loved listening to his Quran recitation.',
      ru:'Абдуллах ибн Масуд был шестым человеком, принявшим Ислам. Он был одним из сподвижников, лучше всех знавших Коран. Пророк ﷺ любил слушать его чтение Корана.',
      ar:'عبد الله بن مسعود كان سادس من أسلم. كان من أعلم الصحابة بالقرآن. كان النبي ﷺ يحب سماع تلاوته للقرآن.',
      tr:'Abdullah ibn Mesud, İslam\'ı kabul eden altıncı kişidir. Kur\'an\'ı en iyi bilen sahabelerden biriydi. Peygamber ﷺ onun Kur\'an okumasını dinlemeyi çok severdi.',
    },
    facts: [
      { az:'İslama iman gətirən altıncı şəxsdir', en:'Sixth person to accept Islam', ru:'Шестой человек, принявший Ислам', ar:'سادس من أسلم', tr:'İslam\'ı kabul eden altıncı kişi' },
      { az:'Peyğəmbər ﷺ onun Quran oxumasını dinləməyi sevərdi', en:'The Prophet ﷺ loved listening to his Quran recitation', ru:'Пророк ﷺ любил слушать его чтение Корана', ar:'كان النبي ﷺ يحب سماع تلاوته', tr:'Peygamber ﷺ onun Kur\'an okumasını dinlemeyi severdi' },
      { az:'Kufə elm məktəbinin qurucusudur', en:'Founder of the Kufa school of knowledge', ru:'Основатель куфийской школы знаний', ar:'مؤسس مدرسة الكوفة العلمية', tr:'Kûfe ilim okulunun kurucusudur' },
    ],
  },
  {
    id: 11,
    name: { ar:'سلمان الفارسي', az:'Salman əl-Farisi', en:'Salman al-Farisi', ru:'Сальман аль-Фариси', tr:'Selman el-Farisi' },
    title: { az:'Fars səhabə', en:'Persian companion', ru:'Персидский сподвижник', ar:'الصحابي الفارسي', tr:'Fars sahabe' },
    bio: {
      az:'Salman əl-Farisi İranın İsfahan şəhərindən olan səhabədir. Haqq dini axtararaq uzun bir səyahət etmiş, nəhayət Mədinədə Peyğəmbərə ﷺ qovuşmuşdur. Xəndək döyüşündə xəndək qazmaq fikrini vermişdir.',
      en:'Salman al-Farisi was a companion from Isfahan, Persia. He undertook a long journey seeking the true religion, finally meeting the Prophet ﷺ in Medina. He suggested digging the trench in the Battle of the Trench.',
      ru:'Сальман аль-Фариси был сподвижником из Исфахана, Персия. Он совершил долгое путешествие в поисках истинной религии, наконец встретив Пророка ﷺ в Медине. Он предложил выкопать ров в Битве у Рва.',
      ar:'سلمان الفارسي كان صحابيًا من أصفهان في فارس. قام برحلة طويلة بحثًا عن الدين الحق حتى التقى بالنبي ﷺ في المدينة. اقترح حفر الخندق في غزوة الخندق.',
      tr:'Selman el-Farisi, İran\'ın İsfahan şehrinden bir sahabeydi. Hak dini arayarak uzun bir yolculuk yaptı ve sonunda Medine\'de Peygamber\'le ﷺ buluştu. Hendek Savaşı\'nda hendek kazma fikrini verdi.',
    },
    facts: [
      { az:'İrandan gəlib İslamı qəbul etmişdir', en:'Came from Persia and accepted Islam', ru:'Пришёл из Персии и принял Ислам', ar:'جاء من فارس وأسلم', tr:'İran\'dan gelip İslam\'ı kabul etti' },
      { az:'Xəndək qazmaq fikrini vermişdir', en:'Suggested digging the trench', ru:'Предложил выкопать ров', ar:'اقترح حفر الخندق', tr:'Hendek kazma fikrini verdi' },
    ],
  },
  {
    id: 12,
    name: { ar:'أبو ذر الغفاري', az:'Əbu Zərr əl-Ğifari', en:'Abu Dharr al-Ghifari', ru:'Абу Зарр аль-Гифари', tr:'Ebu Zer el-Gıfari' },
    title: { az:'Zahid səhabə', en:'Ascetic companion', ru:'Аскетичный сподвижник', ar:'الصحابي الزاهد', tr:'Zahit sahabe' },
    bio: {
      az:'Əbu Zərr əl-Ğifari dünyadan uzaqlaşması, doğruluğu və səxavəti ilə tanınırdı. Peyğəmbər ﷺ onun doğruluğunu göyün altındakı ən doğru sözlü insana bənzətmişdir.',
      en:'Abu Dharr al-Ghifari was known for his asceticism, truthfulness, and generosity. The Prophet ﷺ compared his truthfulness to the most truthful person under the sky.',
      ru:'Абу Зарр аль-Гифари был известен своим аскетизмом, правдивостью и щедростью. Пророк ﷺ сравнил его правдивость с самым правдивым человеком под небом.',
      ar:'أبو ذر الغفاري كان معروفًا بزهده وصدقه وسخائه. شبَّه النبي ﷺ صدقه بأصدق من تحت السماء.',
      tr:'Ebu Zer el-Gıfari, zühdü, doğruluğu ve cömertliği ile tanınırdı. Peygamber ﷺ onun doğruluğunu gökyüzü altındaki en doğru sözlü insana benzetmiştir.',
    },
    facts: [
      { az:'İslama iman gətirən beşinci şəxsdir', en:'Fifth person to accept Islam', ru:'Пятый человек, принявший Ислам', ar:'خامس من أسلم', tr:'İslam\'ı kabul eden beşinci kişi' },
      { az:'Dünyadan uzaq, zahidanə bir həyat yaşamışdır', en:'Lived an ascetic life, far from worldly pleasures', ru:'Жил аскетической жизнью, далёкой от мирских удовольствий', ar:'عاش حياة زاهدة بعيدة عن الدنيا', tr:'Dünyadan uzak, zahidâne bir hayat yaşadı' },
    ],
  },
  {
    id: 13,
    name: { ar:'معاذ بن جبل', az:'Muaz ibn Cəbəl', en:'Muadh ibn Jabal', ru:'Муаз ибн Джабаль', tr:'Muaz ibn Cebel' },
    title: { az:'Halal-haram alimi', en:'Scholar of halal and haram', ru:'Учёный дозволенного и запретного', ar:'عالم الحلال والحرام', tr:'Helal-haram alimi' },
    bio: {
      az:'Muaz ibn Cəbəl halal və haramı ən yaxşı bilən səhabələrdən biri idi. Peyğəmbər ﷺ onu Yəmənə vali və müəllim olaraq göndərmişdir. Gənc yaşına baxmayaraq dərin elmi ilə seçilirdi.',
      en:'Muadh ibn Jabal was one of the companions who best knew halal and haram. The Prophet ﷺ sent him to Yemen as governor and teacher. Despite his young age, he was distinguished by his deep knowledge.',
      ru:'Муаз ибн Джабаль был одним из сподвижников, лучше всех знавших дозволенное и запретное. Пророк ﷺ отправил его в Йемен правителем и учителем. Несмотря на молодой возраст, он отличался глубокими знаниями.',
      ar:'معاذ بن جبل كان من أعلم الصحابة بالحلال والحرام. أرسله النبي ﷺ إلى اليمن واليًا ومعلمًا. تميز بعلمه الغزير رغم صغر سنه.',
      tr:'Muaz ibn Cebel, helal ve haramı en iyi bilen sahabelerden biriydi. Peygamber ﷺ onu Yemen\'e vali ve öğretmen olarak gönderdi. Genç yaşına rağmen derin ilmiyle öne çıkıyordu.',
    },
    facts: [
      { az:'Peyğəmbər ﷺ onu Yəmənə vali göndərmişdir', en:'The Prophet ﷺ sent him as governor to Yemen', ru:'Пророк ﷺ отправил его правителем в Йемен', ar:'أرسله النبي ﷺ واليًا إلى اليمن', tr:'Peygamber ﷺ onu Yemen\'e vali gönderdi' },
      { az:'Qiyamət günü alimlərin öndə gedəcəyi xəbər verilmişdir', en:'Told he would lead the scholars on the Day of Judgment', ru:'Было сообщено, что он будет впереди учёных в Судный день', ar:'أُخبر بأنه يتقدم العلماء يوم القيامة', tr:'Kıyamet günü alimlerin önünde yürüyeceği haber verildi' },
      { az:'34 yaşında Şamda vəba xəstəliyindən vəfat etmişdir', en:'Died of plague in Syria at age 34', ru:'Умер от чумы в Сирии в возрасте 34 лет', ar:'توفي بالطاعون في الشام وعمره 34 سنة', tr:'34 yaşında Şam\'da vebadan vefat etti' },
    ],
  },
  {
    id: 14,
    name: { ar:'زيد بن حارثة', az:'Zeyd ibn Harisə', en:'Zaid ibn Harithah', ru:'Зайд ибн Хариса', tr:'Zeyd ibn Harise' },
    title: { az:'Peyğəmbərin oğulluğu', en:'Adopted son of the Prophet', ru:'Приёмный сын Пророка', ar:'ابن النبي بالتبني', tr:'Peygamber\'in evlatlığı' },
    bio: {
      az:'Zeyd ibn Harisə Peyğəmbərin ﷺ oğulluğa götürdüyü səhabədir. Qurani-Kərimdə adı keçən yeganə səhabədir. Mutə döyüşündə şəhid olmuşdur.',
      en:'Zaid ibn Harithah was the companion adopted by Prophet Muhammad ﷺ. He is the only companion mentioned by name in the Quran. He was martyred in the Battle of Mu\'tah.',
      ru:'Зайд ибн Хариса был сподвижником, усыновлённым Пророком Мухаммадом ﷺ. Он единственный сподвижник, упомянутый по имени в Коране. Он пал мучеником в битве при Муте.',
      ar:'زيد بن حارثة كان الصحابي الذي تبناه النبي ﷺ. هو الصحابي الوحيد المذكور بالاسم في القرآن. استشهد في غزوة مؤتة.',
      tr:'Zeyd ibn Harise, Hz. Peygamber\'in ﷺ evlat edindiği sahabeydi. Kur\'an\'da ismiyle anılan tek sahabedir. Mute Savaşı\'nda şehit oldu.',
    },
    facts: [
      { az:'Quranda adı keçən yeganə səhabədir (Əhzab 37)', en:'Only companion mentioned by name in the Quran (Al-Ahzab 37)', ru:'Единственный сподвижник, упомянутый по имени в Коране (Аль-Ахзаб 37)', ar:'الصحابي الوحيد المذكور في القرآن بالاسم (الأحزاب 37)', tr:'Kur\'an\'da ismiyle anılan tek sahabe (Ahzab 37)' },
      { az:'İslama iman gətirən ilk azad edilmiş kölələrdəndir', en:'Among the first freed slaves to accept Islam', ru:'Один из первых освобождённых рабов, принявших Ислам', ar:'من أوائل الموالي الذين أسلموا', tr:'İslam\'ı kabul eden ilk azatlı kölelerden biri' },
      { az:'Mutə döyüşündə şəhid olmuşdur', en:'Martyred in the Battle of Mu\'tah', ru:'Пал мучеником в битве при Муте', ar:'استشهد في غزوة مؤتة', tr:'Mute Savaşı\'nda şehit oldu' },
    ],
  },
  {
    id: 15,
    name: { ar:'خالد بن الوليد', az:'Xalid ibn əl-Vəlid', en:'Khalid ibn al-Walid', ru:'Халид ибн аль-Валид', tr:'Halid ibn Velid' },
    title: { az:'Allahın Qılıncı', en:'Sword of Allah', ru:'Меч Аллаха', ar:'سيف الله المسلول', tr:'Allah\'ın Kılıcı' },
    bio: {
      az:'Xalid ibn əl-Vəlid İslam tarixinin ən böyük hərbi dahilərindən biridir. Əvvəlcə müsəlmanlara qarşı döyüşmüş, sonra İslama iman gətirərək ən uğurlu komandanlardan birinə çevrilmişdir.',
      en:'Khalid ibn al-Walid was one of the greatest military geniuses in Islamic history. Initially fighting against Muslims, he later accepted Islam and became one of the most successful commanders.',
      ru:'Халид ибн аль-Валид был одним из величайших военных гениев в истории Ислама. Сначала сражался против мусульман, затем принял Ислам и стал одним из самых успешных полководцев.',
      ar:'خالد بن الوليد كان من أعظم العبقريات العسكرية في التاريخ الإسلامي. قاتل المسلمين أولاً ثم أسلم وأصبح من أنجح القادة.',
      tr:'Halid ibn Velid, İslam tarihinin en büyük askeri dehalarından biriydi. Başlangıçta Müslümanlara karşı savaştı, sonra İslam\'ı kabul ederek en başarılı komutanlardan biri oldu.',
    },
    facts: [
      { az:'Peyğəmbər ﷺ ona "Seyfullah" (Allahın Qılıncı) ləqəbi vermişdir', en:'The Prophet ﷺ gave him the title "Saifullah" (Sword of Allah)', ru:'Пророк ﷺ дал ему прозвище «Сайфуллах» (Меч Аллаха)', ar:'لقبه النبي ﷺ بـ"سيف الله"', tr:'Peygamber ﷺ ona "Seyfullah" (Allah\'ın Kılıcı) lakabını verdi' },
      { az:'Yarmuk döyüşünün qalibi', en:'Victor of the Battle of Yarmouk', ru:'Победитель битвы при Ярмуке', ar:'بطل معركة اليرموك', tr:'Yermük Savaşı\'nın galibi' },
    ],
  },
  {
    id: 16,
    name: { ar:'سعد بن أبي وقاص', az:'Səd ibn Əbu Vəqqas', en:'Saad ibn Abi Waqqas', ru:'Саад ибн Абу Ваккас', tr:'Sad ibn Ebi Vakkas' },
    title: { az:'İran fatehi', en:'Conqueror of Persia', ru:'Завоеватель Персии', ar:'فاتح فارس', tr:'İran fatihi' },
    bio: {
      az:'Səd ibn Əbu Vəqqas İslama ilk iman gətirənlərdən və Cənnətlə müjdələnən on səhabədən biridir. Qadisiyyə döyüşündə İran imperiyasını məğlub etmişdir.',
      en:'Saad ibn Abi Waqqas was among the first to accept Islam and one of the ten companions promised Paradise. He defeated the Persian Empire at the Battle of Qadisiyyah.',
      ru:'Саад ибн Абу Ваккас был среди первых, принявших Ислам, и одним из десяти сподвижников, обещанных Раем. Он победил Персидскую империю в битве при Кадисии.',
      ar:'سعد بن أبي وقاص كان من أوائل المسلمين ومن العشرة المبشرين بالجنة. هزم الإمبراطورية الفارسية في معركة القادسية.',
      tr:'Sad ibn Ebi Vakkas, İslam\'ı ilk kabul edenlerden ve Cennet\'le müjdelenen on sahabeden biriydi. Kadisiye Savaşı\'nda İran İmparatorluğu\'nu yendi.',
    },
    facts: [
      { az:'Cənnətlə müjdələnən on səhabədən biridir', en:'One of the ten companions promised Paradise', ru:'Один из десяти сподвижников, обещанных Раем', ar:'من العشرة المبشرين بالجنة', tr:'Cennetle müjdelenen on sahabeden biri' },
      { az:'İslam yolunda ilk ox atan səhabədir', en:'First companion to shoot an arrow in the path of Islam', ru:'Первый сподвижник, выпустивший стрелу на пути Ислама', ar:'أول من رمى سهمًا في سبيل الله', tr:'İslam yolunda ilk ok atan sahabe' },
      { az:'Qadisiyyə döyüşünün komandanı', en:'Commander of the Battle of Qadisiyyah', ru:'Командир битвы при Кадисии', ar:'قائد معركة القادسية', tr:'Kadisiye Savaşı\'nın komutanı' },
    ],
  },
  {
    id: 17,
    name: { ar:'طلحة بن عبيد الله', az:'Talhə ibn Ubeydullah', en:'Talha ibn Ubaydullah', ru:'Тальха ибн Убайдуллах', tr:'Talha ibn Ubeydullah' },
    title: { az:'Uhud qalxanı', en:'Shield at Uhud', ru:'Щит при Ухуде', ar:'درع أحد', tr:'Uhud kalkanı' },
    bio: {
      az:'Talhə ibn Ubeydullah Cənnətlə müjdələnən on səhabədən biridir. Uhud döyüşündə bədəni ilə Peyğəmbəri ﷺ qorumuş və ağır yaralar almışdır.',
      en:'Talha ibn Ubaydullah was one of the ten companions promised Paradise. At the Battle of Uhud, he shielded the Prophet ﷺ with his own body and sustained severe wounds.',
      ru:'Тальха ибн Убайдуллах был одним из десяти сподвижников, обещанных Раем. В битве при Ухуде он прикрыл Пророка ﷺ собственным телом и получил тяжёлые ранения.',
      ar:'طلحة بن عبيد الله كان من العشرة المبشرين بالجنة. في معركة أحد حمى النبي ﷺ بجسده وأصيب بجراح بالغة.',
      tr:'Talha ibn Ubeydullah, Cennet\'le müjdelenen on sahabeden biriydi. Uhud Savaşı\'nda bedeniyle Peygamber\'i ﷺ korumuş ve ağır yaralar almıştır.',
    },
    facts: [
      { az:'Cənnətlə müjdələnən on səhabədən biridir', en:'One of the ten companions promised Paradise', ru:'Один из десяти сподвижников, обещанных Раем', ar:'من العشرة المبشرين بالجنة', tr:'Cennetle müjdelenen on sahabeden biri' },
      { az:'Uhudda Peyğəmbəri ﷺ bədəni ilə qorumuşdur', en:'Shielded the Prophet ﷺ with his body at Uhud', ru:'Прикрыл Пророка ﷺ своим телом при Ухуде', ar:'حمى النبي ﷺ بجسده في أحد', tr:'Uhud\'da Peygamber\'i ﷺ bedeniyle korudu' },
      { az:'75-dən çox yarası var idi Uhud döyüşündən', en:'Sustained over 75 wounds from the Battle of Uhud', ru:'Получил более 75 ран в битве при Ухуде', ar:'أصيب بأكثر من 75 جرحًا في أحد', tr:'Uhud Savaşı\'ndan 75\'ten fazla yarası vardı' },
    ],
  },
  {
    id: 18,
    name: { ar:'الزبير بن العوام', az:'Zübeyr ibn əl-Əvvam', en:'Zubayr ibn al-Awwam', ru:'Зубайр ибн аль-Аввам', tr:'Zübeyr ibn Avvam' },
    title: { az:'Peyğəmbərin həvarisi', en:'Disciple of the Prophet', ru:'Апостол Пророка', ar:'حواري النبي', tr:'Peygamber\'in havarisi' },
    bio: {
      az:'Zübeyr ibn əl-Əvvam Cənnətlə müjdələnən on səhabədən biridir. Peyğəmbərin ﷺ bibisi Safiyyənin oğlu idi. Cəsarəti ilə tanınır və "Peyğəmbərin həvarisi" adlandırılırdı.',
      en:'Zubayr ibn al-Awwam was one of the ten companions promised Paradise. He was the cousin of the Prophet ﷺ. Known for his bravery, he was called "the Disciple of the Prophet."',
      ru:'Зубайр ибн аль-Аввам был одним из десяти сподвижников, обещанных Раем. Он был двоюродным братом Пророка ﷺ. Известный своей храбростью, он назывался «Апостолом Пророка».',
      ar:'الزبير بن العوام كان من العشرة المبشرين بالجنة. كان ابن عمة النبي ﷺ. عُرف بشجاعته ولُقِّب بـ"حواري النبي".',
      tr:'Zübeyr ibn Avvam, Cennet\'le müjdelenen on sahabeden biriydi. Peygamber\'in ﷺ halaoğluydu. Cesareti ile tanınır ve "Peygamber\'in havarisi" olarak adlandırılırdı.',
    },
    facts: [
      { az:'Cənnətlə müjdələnən on səhabədən biridir', en:'One of the ten companions promised Paradise', ru:'Один из десяти сподвижников, обещанных Раем', ar:'من العشرة المبشرين بالجنة', tr:'Cennetle müjdelenen on sahabeden biri' },
      { az:'Həbəşistana iki dəfə hicrət etmişdir', en:'Migrated to Abyssinia twice', ru:'Дважды переселился в Абиссинию', ar:'هاجر إلى الحبشة مرتين', tr:'Habeşistan\'a iki kez hicret etti' },
    ],
  },
  {
    id: 19,
    name: { ar:'أنس بن مالك', az:'Ənəs ibn Malik', en:'Anas ibn Malik', ru:'Анас ибн Малик', tr:'Enes ibn Malik' },
    title: { az:'10 il Peyğəmbərin xidmətçisi', en:'Servant of the Prophet for 10 years', ru:'Слуга Пророка 10 лет', ar:'خادم النبي عشر سنين', tr:'10 yıl Peygamber\'in hizmetçisi' },
    bio: {
      az:'Ənəs ibn Malik 10 yaşında Peyğəmbərin ﷺ xidmətinə verilmiş və 10 il ona xidmət etmişdir. 2286 hədis rəvayət edərək ən çox hədis rəvayət edən üçüncü səhabədir.',
      en:'Anas ibn Malik was given to the Prophet ﷺ at age 10 and served him for 10 years. He narrated 2,286 hadiths, making him the third most prolific hadith narrator.',
      ru:'Анас ибн Малик был отдан Пророку ﷺ в 10 лет и служил ему 10 лет. Он передал 2286 хадисов, став третьим по количеству передатчиком хадисов.',
      ar:'أنس بن مالك خدم النبي ﷺ منذ سن العاشرة لمدة عشر سنوات. روى 2286 حديثًا وهو ثالث أكثر الصحابة رواية.',
      tr:'Enes ibn Malik, 10 yaşında Peygamber\'in ﷺ hizmetine verilmiş ve 10 yıl hizmet etmiştir. 2286 hadis rivayet ederek en çok hadis rivayet eden üçüncü sahabe olmuştur.',
    },
    facts: [
      { az:'2286 hədis rəvayət etmişdir', en:'Narrated 2,286 hadiths', ru:'Передал 2286 хадисов', ar:'روى 2286 حديثًا', tr:'2286 hadis rivayet etti' },
      { az:'103 yaşına qədər yaşamışdır', en:'Lived to the age of 103', ru:'Прожил до 103 лет', ar:'عاش حتى 103 سنوات', tr:'103 yaşına kadar yaşadı' },
      { az:'Peyğəmbər ﷺ ona uzun ömür və çox mal duası etmişdir', en:'The Prophet ﷺ prayed for his long life and abundant wealth', ru:'Пророк ﷺ молился о его долгой жизни и богатстве', ar:'دعا له النبي ﷺ بطول العمر وكثرة المال', tr:'Peygamber ﷺ ona uzun ömür ve çok mal duası etti' },
    ],
  },
  {
    id: 20,
    name: { ar:'أبو عبيدة بن الجراح', az:'Əbu Ubeydə ibn əl-Cərrah', en:'Abu Ubaidah ibn al-Jarrah', ru:'Абу Убайда ибн аль-Джаррах', tr:'Ebu Ubeyde ibn Cerrah' },
    title: { az:'Ümmətin əmini', en:'Trustee of the Ummah', ru:'Доверенный Уммы', ar:'أمين الأمة', tr:'Ümmetin emini' },
    bio: {
      az:'Əbu Ubeydə ibn əl-Cərrah Cənnətlə müjdələnən on səhabədən biridir. Peyğəmbər ﷺ onu "Ümmətin əmini" (etibarlı şəxsi) adlandırmışdır. Təvazökarlığı və əmanətdarlığı ilə tanınırdı.',
      en:'Abu Ubaidah ibn al-Jarrah was one of the ten companions promised Paradise. The Prophet ﷺ called him "the Trustee of the Ummah." He was known for his humility and trustworthiness.',
      ru:'Абу Убайда ибн аль-Джаррах был одним из десяти сподвижников, обещанных Раем. Пророк ﷺ назвал его «Доверенным Уммы». Он был известен своей скромностью и надёжностью.',
      ar:'أبو عبيدة بن الجراح كان من العشرة المبشرين بالجنة. لقبه النبي ﷺ بـ"أمين الأمة". عُرف بتواضعه وأمانته.',
      tr:'Ebu Ubeyde ibn Cerrah, Cennet\'le müjdelenen on sahabeden biriydi. Peygamber ﷺ onu "Ümmetin Emini" olarak adlandırdı. Tevazusu ve güvenilirliği ile tanınırdı.',
    },
    facts: [
      { az:'Cənnətlə müjdələnən on səhabədən biridir', en:'One of the ten companions promised Paradise', ru:'Один из десяти сподвижников, обещанных Раем', ar:'من العشرة المبشرين بالجنة', tr:'Cennetle müjdelenen on sahabeden biri' },
      { az:'Şam fəthinin baş komandanı', en:'Chief commander of the conquest of Syria', ru:'Главнокомандующий завоеванием Сирии', ar:'القائد العام لفتح الشام', tr:'Şam fethinin baş komutanı' },
      { az:'Vəba xəstəliyindən Şamda şəhid olmuşdur', en:'Died of plague in Syria', ru:'Скончался от чумы в Сирии', ar:'توفي بالطاعون في الشام', tr:'Şam\'da vebadan şehit oldu' },
    ],
  },
]

// URL üçün qısa ad: "Abu Bakr as-Siddiq" → "abu-bakr-as-siddiq" (/sahaba/<slug>).
// src/seo/detailSlugs.js-dəki SAHABA_SLUGS bununla eyni olmalıdır (unit test yoxlayır).
export const slugOf = (s) => s.name.en.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// Hədislər — yalnız hərfi mənbə (src/data/sahabaHadiths.js); { ar, source, he?, text?, mt?, hid? }
for (const s of SAHABA) s.hadiths = SAHABA_HADITHS[slugOf(s)] || []
