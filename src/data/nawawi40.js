// Avtomatik yaradılır: node scripts/build-nawawi40.mjs — əl ilə redaktə etmə
// Nəvəvinin 40 hədisi: əsas (ərəb mətni, mənbə, HadeethEnc id) — nawawi40Base.js; tərcümə, başlıq, faydalar,
// dərəcə — HadeethEnc.com rəsmi CSV-sindən OLDUĞU KİMİ (şərtlər: dəyişməmək, mənbə + versiya; səhifədə HeCredit).
// Dildə HadeethEnc tərcüməsi yoxdursa açar yazılmır: səhifə yalnız ərəbcəni + "lisenziyalı tərcümə yoxdur" göstərir.
import { NAWAWI_BASE } from './nawawi40Base.js'

export { NAWAWI_INTRO, NAWAWI_SOURCES } from './nawawi40Base.js'

/** HadeethEnc CSV versiyası (dil → versiya) */
export const NAWAWI_HE_VERSION = {"az":"1.31.0","en":"1.25.0","ru":"2.25.0","tr":"1.71.0"}

const HE = {
 "1": {
  "title": {
   "ar": "إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى",
   "az": "Əməllər niyyətlərə görədir. Hər kəsə yalnız niyyət etdiyi şey vardır",
   "en": "Verily, the reward of deeds depends on intentions, and each person will be rewarded according to what he intended",
   "ru": "“Поистине, все дела [оцениваются] только по намерениям, и, поистине, каждому человеку [достанется] лишь то, что он намеревался [обрести]",
   "tr": "Ameller ancak niyetlere göredir. Herkes için ancak niyet ettiği şey vardır"
  },
  "text": {
   "az": "Möminlərin əmiri Əbu Hafs Ömər bin Xattab (Allah ondan razı olsun) demişdir: Mən Allah Rəsulunun (salləllahu aleyhi va səlləm) belə dediyini eşitdim: \"Əməllər niyyətlərə görədir. Hər kəsə yalnız niyyət etdiyi şey vardır. Kimin hicrəti Allah və Onun Rəsulu üçün olarsa, onun hicrəti, Allah və Onun Rəsulu üçün olar. Kimin də hicrəti, əldə edəcəyi dünya malına və ya evlənəcəyi qadına görə olarsa, onun hicrəti hicrət etdiyi şey üçün olar\".",
   "en": "The Commander of the Believers, Abu Hafs ‘Umar ibn al-Khattāb (may Allah be pleased with him) reported: I heard the Messenger of Allah (ﷺ) say: \"Verily, the reward of deeds depends on intentions, and each person will be rewarded according to what he intended. So, he whose emigration is for the sake of Allah and His Messenger, his emigration will be for the sake of Allah and His Messenger, and he whose emigration is to achieve some worldly gain or take some woman in marriage, his migration will be for what he has migrated for.\"",
   "ru": "Повелитель правоверных Абу Хафс ‘Умар ибн аль-Хаттаб, да будет доволен им Аллах, передал: «Я слышал, как Посланник Аллаха, да благословит его Аллах и приветствует, сказал: “Поистине, все дела [оцениваются] только по намерениям, и, поистине, каждому человеку [достанется] лишь то, что он намеревался [обрести]. Тот, чье переселение было к Аллаху и Его Посланнику, переселится к Аллаху и Его Посланнику, а тот, чье переселение было ради обретения мирских благ или ради женитьбы на женщине, переселится [лишь] к тому, к чему он переселялся”»",
   "tr": "Müminlerin Emiri Ebû Hafs Ömer İbnu'l-Hattâb -radıyallahu anh-'dan rivayet edildiğine göre, o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem-'i şöyle buyururken işittim: «Ameller ancak niyetlere göredir. Herkes için ancak niyet ettiği şey vardır.  Kimin hicreti Allah'a ve Rasûlüne ise, onun hicreti Allah'a ve Rasûlünedir. Kim de elde edeceği bir dünyalığa veya evleneceği bir kadına kavuşmak için hicret etmişse, onun hicreti de hicret ettiği şeyedir.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الحث على الإخلاص، فإن الله لا يقبل من العمل إلا ما ابتُغي به وجهه.",
    "الأعمال التي يُتَقَرَّبُ بها إلى الله عز وجل إذا فعلها المكلف على سبيل العادة ليس له ثواب عليها، حتى يقصِدَ بها التقرب إلى الله.",
    "النية يفرق بها بين العبادات بعضها عن بعض وأيضًا العبادات عن العادات."
   ],
   "az": [
    "İxlasa təşviq, çünki Allah yalnız Onun razılığı üçün edilmiş əməli qəbul edir.",
    "İzzət və cəlal sahibi olan Allaha yaxınlaşdıran əməlləri mükəlləf olan insan adət olaraq edərsə, bunları Allah üçün etmədikcə, savab əldə etməz.",
    "Niyyət ibadətləri bir-birindən, həmçinin ibadətlərlə adətləri bir-birindən ayırır."
   ],
   "en": [
    "The Hadīth urges us to be sincere, for Allah only accepts the deeds that are intended for His sake.",
    "If a legally accountable person performs the deeds that are to be done to gain Allah's pleasure by way of habit, he will only be rewarded for them if he intends to draw close to Allah Almighty by doing them.",
    "The intention serves to distinguish between acts of worship themselves and also separates acts of worship from habits."
   ],
   "ru": [
    "Побуждение к искренности, ведь Аллах принимает только те дела, которые совершены ради Его лика.",
    "Если дееспособный человек совершает деяния, посредством которых приближаются к Всемогущему и Великому Аллаху, но делает их по привычке, то он не получит за них вознаграждения до тех пор, пока не вознамерится совершать их с целью приближения к Аллаху.",
    "Именно посредством намерения можно отличить одни виды поклонения от других, а также отделить поклонение от обычных действий."
   ],
   "tr": [
    "İhlaslı olmak teşvik edilmiştir. Zira Allah Teâlâ rızası için yapılan amelden başkasını kabul etmez.",
    "Allah -Azze ve Celle-'ye yaklaştıran amelleri âdet olarak yapan kimse, Allah'a yakınlaşmayı kastetmedikçe kendisine bir sevap verilmez.",
    "Niyet, ibadetlerin birbirinden ayırt edilmesini sağladığı gibi, ibadetlerle âdetlerin birbirinden ayrılmasını da sağlar."
   ]
  }
 },
 "2": {
  "title": {
   "ar": "الإسلام أن تشهد أن لا إله إلا الله، وأن محمدا رسول الله، وتقيم الصلاة، وتؤتي الزكاة، وتصوم رمضان، وتحج البيت إن استطعت إليه سبيلا",
   "az": "İslam, Allahdan başqa ibadətə layiq ilah olmadığına, Muhəmmədin Allahın elçisi olduğuna şəhadət etməyin, namaz qılmağın, zəkat verməyin, Ramazan ayının orucunu tutmağın və imkanın olduğu təqdirdə Allahın evini (Kəbəni) həcc etməyindir",
   "en": "Islam is to testify that there is no god but Allah and that Muhammad is the Messenger of Allah, to establish prayer, to pay Zakah, to fast Ramadan, and to perform Hajj to the House if you are able to find a way thereto",
   "ru": "Суть ислама заключается в том, чтобы ты засвидетельствовал, что нет божества достойного поклонения, кроме Аллаха, и что Мухаммад — Посланник Аллаха, совершал молитвы, давал закят, соблюдал пост во время рамадана и совершил хадж к Дому (Каабе), если у тебя будет такая возможность",
   "tr": "İslâm, Allah’tan başka hak ilah olmadığına ve Muhammed’in Allah’ın rasûlü olduğuna şahitlik etmen, namazı dosdoğru kılman, zekâtı (tastamam) vermen, ramazan orucunu (eksiksiz) tutman, yoluna güç yetirebilirsen Kâbe’yi hac etmendir"
  },
  "text": {
   "az": "Ömər bin Əl Xattabdan (Allah ondan razı olsun) rəvayət edildiyinə görə o belə dedi: Bir gün biz Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) ətrafında oturduğumuz zaman qəflətən içəriyə dümağ paltarlı, zil qara saçlı, üzərində səfərdən əsər-əlamət olmayan və  heç birimizin  tanımıdığı bir adam daxil oldu. O Peyğəmbərin (Allahın salavatı və salamı onun üzərinə olsun)  önündə oturub, dizlərini onun dizlərinə söykədi. Sonra əllərini dizləri üzərinə qoyub belə dedi:\n\"Ey Muhəmməd, mənə islam haqqında xəbər ver!\"\nAllah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) buyurdu: \"İslam, Allahdan başqa ibadətə layiq ilah olmadığına, Muhəmmədin Allahın elçisi olduğuna şəhadət etməyin, namaz qılmağın, zəkat verməyin, Ramazan ayının orucunu tutmağın və imkanın olduğu təqdirdə Allahın evini (Kəbəni) həcc etməyindir.\" \nSual verən şəxs: \"doğru söylədin\" - dedi. \n\"Biz buna təəccübləndik, o həm soruşur, həm də təsdiqləyirdi.\"\nSonra o dedi: \"Ey Muhəmməd, mənə iman haqqında xəbər ver!\". Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) dedi: \"İman: Allaha, Onun mələklərinə, peyğəmbərlərinə, kitablarına, axirət gününə və qədərə - xeyrinə və şərinə - inanmağındır.\"\nSual sahibi: \"Doğru söylədin.\" dedi. Sonra: \"Ey Muhamməd! Mənə İhsan haqqında söylə\" deyə buyurdu. Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun):\n\"İhsan odur ki, Allaha ibadəti  sanki Onu görürmüşsən kimi edirsən, əgər bunu bacarmasan, O səni görürmüş kimi ibadət et.\" deyə cavab verdi. \nSual sahibi (bu dəfə): \"Qiyamət nə vaxt qopacaq?\" deyə soruşdu. Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun):\n\"Soruşulan bu xüsusda  soruşandan daha məlumatlı deyildir.\" - deyə cavab verdi. Həmin adam təkrar sual verdi: \"O halda, Qiyamətin əlamətləri nədir?\". Peyğəmbər (Allahın salavatı və salamı onun üzərinə olsun) buyurdu:\n\"Cariyənin öz ağasını dünyaya gətirməsi, həmçinin yalın ayaq, çılpaq, yoxsul çobanların (yəni bədəvilərin), yüksək binalar tikməkdə bir birilərilə yarışdıqlarını görməyindir.\" \nSonra həmin şəxs çıxıb getdi.\n(Ömər dedi): Bir müddət dayandım, sonra Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) mənə:\n\"Ey Ömər! O sualları soruşan şəxsin kim olduğunu bilirsənmi?\" deyərək soruşdu. Dedim: \"Allah və Rəsulu doğrusunu bilir.\" Peyəmbər (Allahın salavatı və salamı onun üzərinə olsun) buyurdu: \"O, Cəbrayıl idir. Sizə dininizi öyrətmək üçün gəlmişdi.\"",
   "en": "‘Umar ibn al-Khattāb (may Allah be pleased with him) reported: One day, we were sitting with the Messenger of Allah (may Allah's peace and blessings be upon him) when there appeared before us a man dressed in extremely white clothes and had very black hair. No traces of travel were visible on him, and none of us knew him. He came in and sat down opposite the Prophet (may Allah's peace and blessings be upon him), rested his knees against his, and placed the palms of his hands on his (the Prophet's) thighs. He said: \"O Muhammad, tell me about Islam.\" The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Islam is to testify that there is no god but Allah and that Muhammad is the Messenger of Allah, to establish prayer, to pay Zakah, to fast Ramadan, and to perform Hajj to the House if you are able to find a way thereto.\" He said: \"You have spoken the truth.\" We wondered how he asked him and affirmed his truthfulness. Then, he said: \"Tell me about Imān (faith).\" He said: \"It is to believe in Allah, His angels, His books, His messengers, and the Last Day, and believe in the divine decree, the pleasant and unpleasant aspects thereof.\" Then, he said: \"You have spoken the truth.\" Then, he said: \"Tell me about ihsān.\" He said: \"It is to worship Allah as if you see Him, for if you do not see Him, He sees you.\" He said: \"Tell me about the Hour.\" He said: \"The one questioned about it knows no more than the questioner.\" He said: \"Then, tell me about its signs.\" He said: \"The slave girl will give birth to her mistress, and you will see the barefoot, naked, and destitute herdsmen competing in constructing lofty buildings.\" Then, he departed. I stayed for a while, and then he said to me: \"O 'Umar, do you know who the questioner was?\" I said: \"Allah and His Messenger know best.\" He said: \"He was Jibrīl (Gabriel). He came to teach you your religion.\"",
   "ru": "Передаётся, что ‘Умар ибн аль-Хаттаб (да будет доволен им Аллах) сказал: «Однажды, когда мы находились в обществе Посланника Аллаха (да благословит его Аллах и приветствует), к нам неожиданно подошел какой-то человек в ослепительно белых одеждах с иссиня-черными волосами, по виду которого нельзя было сказать, что он находится в пути, и которого никто из нас не знал. Он сел напротив Пророка (да благословит его Аллах и приветствует) так, что колени их соприкоснулись, положил свои ладони себе на бедра и сказал: “О Мухаммад, поведай мне об исламе”. Посланник Аллаха (да благословит его Аллах и приветствует) сказал: “Суть ислама заключается в том, чтобы ты засвидетельствовал, что нет божества достойного поклонения, кроме Аллаха, и что Мухаммад — Посланник Аллаха, совершал молитвы, давал закят, соблюдал пост во время рамадана и совершил хадж к Дому (Каабе), если у тебя будет такая возможность”. Этот человек сказал: “Ты сказал правду”, — а мы подивились тому, что он задает Пророку (да благословит его Аллах и приветствует) вопросы и подтверждает правдивость его слов. Потом он сказал: “А теперь поведай мне о вере”. Посланник Аллаха (да благословит его Аллах и приветствует) сказал: “Суть веры заключается в том, чтобы ты уверовал в Аллаха, и в Его ангелов, и в Его Писания, и в Его посланников и в Последний день, а также в том, чтобы уверовал ты в предопределенность как хорошего, так и дурного”, — и этот человек снова сказал: “Ты сказал правду”. Потом он сказал: “Поведай мне о чистосердечии (ихсан)”. Посланник Аллаха (да благословит его Аллах и приветствует) сказал: “Суть чистосердечия в том, чтобы ты поклонялся Аллаху так, будто видишь Его, а если ты Его не видишь, то помня о том, что Он, поистине, видит тебя”. Потом он сказал: “А теперь поведай мне об этом Часе”. Посланник Аллаха (да благословит его Аллах и приветствует) сказал: “Тот, кого спрашивают о нем, знает не больше задающего вопрос”. Он сказал: “Тогда поведай мне о его признаках”. Посланник Аллаха (да благословит его Аллах и приветствует) сказал: “Признаком приближения этого Часа станет то, что рабыня породит свою госпожу, и то, что ты увидишь, как босые, нагие и неимущие пастухи овец будут стараться превзойти друг друга в высоте своих жилищ”. А потом этот человек ушел. Когда же прошло некоторое время, Посланник Аллаха (да благословит его Аллах и приветствует) спросил: “О ‘Умар, известно ли тебе, кто задавал эти вопросы?” Я сказал: “Аллах и Посланник Его знают об этом лучше”. Тогда он сказал: “Поистине это — Джибриль, явившийся к вам, чтобы научить вас вашей религии”».",
   "tr": "Ömer b. el-Hattâb -radıyallahu anh-'dan rivayet edildiğine göre şöyle demiştir: Bir gün Rasûlullah -sallallahu aleyhi ve sellem-’in yanında bulunduğumuz sırada, elbisesi beyaz mı beyaz, saçları siyah mı siyah, yoldan gelmiş bir hali olmayan ve içimizden kimsenin tanımadığı bir adam çıkageldi. Nebi -sallallahu aleyhi ve sellem-’in önüne oturdu, dizlerini Peygamber Efendimiz ’in dizlerine dayadı, ellerini (kendi) dizlerinin üstüne koydu ve: \"Ey Muhammed, bana İslam’ı anlat!\" dedi. Rasûlullah -sallallahu aleyhi ve sellem-: «İslâm, Allah’tan başka hak ilah olmadığına ve Muhammed’in Allah’ın rasûlü olduğuna şahitlik etmen, namazı dosdoğru kılman, zekâtı (tastamam) vermen, ramazan orucunu (eksiksiz) tutman, yoluna güç yetirebilirsen Kâbe’yi hac etmendir.» diye buyurdu. Adam: \"Doğru söyledin\" dedi. Onun hem sorup hem de tasdik etmesine şaşırdık. Adam: \"Şimdi de imanı anlat bana\" dedi. Rasûlullah sallallahu aleyhi ve sellem: «Allah’a, meleklerine, kitaplarına, peygamberlerine, ahiret gününe iman etmendir. Yine hayrı ve şerri ile kadere iman etmendir.» diye buyurdu. Adam tekrar: \"Doğru söyledin\", diye tasdik etti ve: \"Peki ihsan nedir, onu da anlat\", dedi. Rasûlullah -sallallahu aleyhi ve sellem-: «İhsan, Allah’a O'nu görüyor gibi ibadet etmendir. Sen, O'nu görmüyorsan da O seni mutlaka görür.» diye buyurdu. Adam yine: \"Doğru söyledin\" dedi, sonra da: \"Kıyamet ne zaman kopacak?\" diye sordu. Nebi -sallallahu aleyhi ve sellem-: «Kendisine soru yöneltilen, bu konuda sorandan daha bilgili değildir.» cevabını verdi. Adam: \"O halde alametlerini  söyle\", dedi. Rasûlullah -sallallahu aleyhi ve sellem-: «Annelerin, kendilerine cariye muamelesi yapacak çocuklar doğurması, yalın ayak, çıplak koyun çobanlarının, yüksek binalar yapmakta birbirleriyle yarışmalarıdır.» buyurdu. Adam kalkıp gitti. Ben bir süre öylece kalakaldım. Daha sonra Peygamber Efendimiz -sallallahu aleyhi ve sellem-: « Ey Ömer! Soru soran kişi kimdi, biliyor musun?» diye buyurdu. Ben: \"Allah ve Rasûlü daha iyi bilir\", dedim. Rasûlullah -sallallahu aleyhi ve sellem-: « O Cebrâil’di, size dininizi öğretmeye geldi.» diye buyurdu."
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "حُسْن خُلُقِ النبي صلى الله عليه وسلم، وأنه يجلس مع أصحابه ويجلسون إليه.",
    "مشروعية الرفق بالسائل وتقريبه، ليتمكن من السؤال غير مُنْقَبِضٍ ولا خائف.",
    "الأدب مع المعلِّم كما فعل جبريل عليه السلام، حيث جلس أمام النبي صلى الله عليه وسلم جِلْسَة المتأدِّب ليأخذ منه.",
    "أركان الإسلام خمسة، وأصولَ الإيمان ستة.",
    "عند اجتماع الإسلام والإيمان يُفسَّر الإسلام بالأمور الظاهرة، والإيمان بالأمور الباطنة.",
    "بيان أن الدين درجات متفاوتة، فالدرجة الأولى :الإسلام، والثانية :الإيمان، والثالثة: الإحسان، وهو أعلاها.",
    "الأصل في السائل عدم العلم، والجهل هو الباعث على السؤال، لذلك عَجِب الصحابةُ من سؤالِه وتصديقِه.",
    "البدء بالأهمِّ فالأهمِّ؛ لأنَّه بُدىء بالشهادَتين في تفسير الإسلام، وبُدىء بالإيمان بالله في تفسير الإيمان.",
    "سؤال أهل العلم ما لا يجهله السائل، ليعلم غيره.",
    "علم الساعة مِمَّا استأثر الله بعلمه."
   ],
   "az": [
    "Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) sahabələrlə birgə oturması və səhabələrin də onun ətrafında toplanması, onun gözəl əxlaqının göstəricisindəndir.",
    "Soruşan kəsin qorxmadan və sıxınmadan sual verə bilməsi üçün ona qarşı yumşaq olmaq və yaxınlaşmasına icazə vermək.",
    "Müəllimə qarşı ədəb. Cəbrayıl (Allahın salamı üzərinə olsun) Peyğəmbərin (Allahın salavatı və salamı onun üzərinə olsun) önündə öyrənmək istəyən ədəbli bir tələbə  kimi əyləşir.",
    "İslamın rükunları beşdir, imanın əsasları altıdır.",
    "İslam və iman bir yerdə qeyd edilkdə, İslam zahiri əməllər, iman isə daxili əməllər olaraq şərh edilir.",
    "Dinin dərəcələrinin ardıcıllıqla fərqliliyi bəyan edilmişdir, ilk dərəcə İslamdır, ikinci iman, üçüncü isə ihsandır ki, o da ən yüksək dərəcədir.",
    "Adətən sual verən kəs bilmədiyi şeyi soruşar, bilmədiyi üçün sual verər. Ona görə sahabələr verilən suala və onun təsdiqinə təəccüb etdilər.",
    "Məsələlər ən önəmli olanlarla başlanır. Buna görə də İslamın izahında birinci olaraq şəhadət kəliməsi ilə, imanın izahında isə Allaha imanla başlanılmışdır.",
    "Sual verən kəsin bildiyi bir şeyi başqalarının öyrənməsi üçün elm əhlindən soruşması.",
    "Qiyamətin qopacaq vaxtının bilgisi yalnız Allaha məxsusdur."
   ],
   "en": [
    "The Hadīth shows the Prophet’s good manners and that he would sit with his Companions, and they would attend to him.",
    "A questioner should be treated in a gentle and friendly manner so that he can pose the question without reservation or fear.",
    "A teacher should be treated in a polite manner, as Jibrīl (peace be upon him) sat down before the Prophet (may Allah’s peace and blessings be upon him) in a polite way to learn from him.",
    "The pillars of Islam are five and the fundamentals of faith are six.",
    "When Islam and faith are mentioned together, Islam is taken to refer to the outward aspects, whereas faith is taken to refer to the inward ones.",
    "Religion has varying levels. The first level is Islam, the second is Imān (faith), and the third is ihsān, which is the highest one.",
    "A questioner typically lacks knowledge, and it is his ignorance that drives him to ask. Therefore, the Companions wondered that he posed the question and affirmed the soundness of the answer.",
    "First things first. He began with the two testimonies of faith when defining Islam and began with belief in Allah when defining faith.",
    "A scholar may be asked about something the questioner already knows so that others can learn it.",
    "Knowledge about the Hour is part of the knowledge Allah kept to Himself alone."
   ],
   "ru": [
    "Этот хадис описывает прекрасный нрав Пророка (да благословит его Аллах и приветствует) и то, что он сидел со своими сподвижниками (да будет доволен ими Аллах) и они сидели в его обществе.",
    "Узаконенность шариатом проявления доброты к вопрошающему и сближение с ним, дабы он мог обращаться без смущения и страха.",
    "Вежливость по отношению к учителю, подобно тому, как поступил Джибриль (мир ему), когда он сел перед Пророком (да благословит его Аллах и приветствует) порядочным образом, чтобы перенять у него знания.",
    "Ислам имеет пять столпов, а иман (вера) имеет шесть основ.",
    "Когда ислам и иман (вера) объединяются и используются в одном контексте, ислам интерпретируется как внешние дела, а иман (вера) - как внутренние.",
    "Разъяснение того, что религия имеет различные степени. Первая — это Ислам, вторая — это Иман (вера) и третья — это Аль-Ихсан (чистосердечие), которая является самой наивысшей среди них.",
    "Обычно у задающего вопрос отсутствует знание, а невежество побуждает к тому, чтобы задавать вопрос. Поэтому сподвижники удивились тому, что он задавал вопрос и сам же подтверждал правоту ответа.",
    "Начинать следует с самого важного, ведь объяснение Ислама было начато с двух свидетельств, а объяснение веры (имана) - с веры в Аллаха.",
    "Задавать вопрос обладающим знанием относительно того, о чём сам спрашивающий осведомлён с целью того, чтобы об этом узнали и другие.",
    "Знание о Судном Часе — это то, что известно исключительно Аллаху."
   ],
   "tr": [
    "Nebi -sallallahu aleyhi ve sellem-'in güzel ahlakı ifade edilmiştir. Ashabı ile oturması ve onların etrafında toplanmaları bunun bir örneğidir.",
    "Soru soran kişiye karşı nazik olmak, sıkılıp korkmadan soru sorabilmesi için yakınına gelmesine izin verilmesinin meşru oluşu ifade edilmiştir.",
    "Cebrâil -aleyhisselam-'ın Nebi -sallallahu aleyhi ve sellem-'in önüne oturduğunda yaptığı gibi hocaya karşı edepli olmak gerekir. Cebrâil -aleyhisselam- öğrenmek isteyen edepli bir öğrenci şeklinde oturmuştur.",
    "İslam'ın şartı beş, imanın şartı ise altıdır.",
    "İslam ile iman bir arada zikredildiğinde İslam zahiri ameller, iman ise batini ameller olarak tefsir edilir.",
    "Dinin farklı mertebeleri olduğu açıklanmıştır. Birincisi İslam, ikincisi iman, üçüncüsü ihsandır ve bu mertebeler arasında en üstünü budur.",
    "Soru soran kişi asılda bilgisi olmayan şeyi sorar. Bilgisizliği onu soru sormaya yöneltir. Bundan dolayı sahabeler bu adamın hem sorup hem de cevabı doğrulamasına şaşırmıştır.",
    "Öncelik sırasına göre en önemli olandan başlanır. İslam'ın şartlarında kelime-i şahadet ile, imanın şartlarında ise Allah'a iman ile başlanmıştır.",
    "Soru soran kişinin bildiği bir şeyi, başkaları da öğrensin diye âlimlere sorması caizdir.",
    "Kıyametin ne zaman kopacağı yalnızca Yüce Allah'ın bildiği bir husustur."
   ]
  }
 },
 "3": {
  "title": {
   "ar": "بني الإسلام على خمس",
   "az": "İslam beş təməl üzərində qurulub",
   "en": "Islam is built on five",
   "ru": "Ислам построен на пяти",
   "tr": "İslam dini beş esas üzerine bina edilmiştir"
  },
  "text": {
   "az": "Əbu Abdurrahman Abdullah bin Ömər bin Xattab (Allah ondan razı olsun) demişdir: Mən Allah Rəsulunun (salləllahu aleyhi va səlləm) belə dediyini eşitdim: \"İslam beş təməl üzərində qurulub: Allahdan başqa ibadətə layiq haqq məbud olmadığına, Muhəmmədin Onun qulu və rəsulu olduğuna şəhadət etmək, namaz qılmaq, zəkat vermək, Allahın evini həcc etmək və Ramazan orucunu tutmaq\".",
   "en": "Abu ‘Abdur-Rahmān ‘Abdullah ibn ‘Umar ibn al-Khattāb (may Allah be pleased with him) reported: I heard the Messenger of Allah (ﷺ) say: \"Islam is built on five: testifying that there is no god but Allah and that Muhammad is His slave and Messenger, establishing prayer, giving Zakah, performing Hajj to the (Sacred) House, and fasting Ramadān.\"",
   "ru": "Абу ‘Абд-ар-Рахман ‘Абдаллах ибн ‘Умар ибн аль-Хаттаб, да будет доволен Аллах им и его отцом, передал: «Я слышал, как Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Ислам построен на пяти - на свидетельстве, что нет божества кроме Аллаха, и что Мухаммад посланник Аллаха, на выстаивании молитвы, на выплате закята, на совершении паломничества и на посте в месяц рамадан».",
   "tr": "Ebû Abdurrahman Abdullah b. Ömer İbnu'l-Hattâb -radıyallahu anh-'dan rivayet edildiğine göre, o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem-'i şöyle buyururken işittim: «İslam dini beş esas üzerine bina edilmiştir: Allah'tan başka hak ilah olmadığına ve Muhammed'in Allah'ın kulu ve rasûlü olduğuna şehadet etmek, namaz kılmak, zekât vermek, hacca gitmek ve Ramazan orucunu tutmak.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "تلازم الشهادتين، فلا تصح أحدهما إلا بالأخرى؛ لذا جعلهما ركنًا واحدًا.",
    "الشهادتان هما أساس الدين، فلا يُقبل قولٌ ولا عملٌ إلا بهما."
   ],
   "az": [
    "İki şəhadətin bir-birindən ayrılmazlığı, ona görə də onlardan biri digəri olmadan etibarlı deyil. Buna görə də, şəriət onları birlikdə - bir sütun edib.",
    "İki şəhadətin dinin əsası olması, bu iki şəhadətsiz nə söz, nə də əməl qəbul deyildir."
   ],
   "en": [
    "The two testimonies of faith are inseparable, i.e., none of them is valid without the other; hence, he considered them one pillar.",
    "The two testimonies of faith are the core of the religion; hence, they are essential for the validity of any saying or deed."
   ],
   "ru": [
    "Неотделимость двух свидетельств: одно из них не действительно без другого, и именно поэтому они объединены в один столп.",
    "Два свидетельства единобожия — это основа религии, и никакие слова или деяния не принимаются без них."
   ],
   "tr": [
    "İslam'ın ilk şartındaki kelime-i tevhide şahitlik etmenin iki kısmı birbirinden ayrılmaz. Dolayısıyla biri olmadan diğeri geçerli değildir. Bundan dolayı bir şart olarak belirlenmiştir.",
    "Kelime-i tevhide şahitlik etmek dinin temelidir ve bunlar olmadan hiçbir söz ve amel kabul edilmez."
   ]
  }
 },
 "4": {
  "title": {
   "ar": "إن أحدكم يجمع خلقه في بطن أمه أربعين يوما",
   "az": "Sizlərdən birinizin yaradılışı (embrion) anasının bətnində qırx gündə cəm edilir",
   "en": "The creation of each one of you is brought together in his mother's womb for forty days",
   "ru": "“Поистине, каждый из вас формируется во чреве своей матери в течение сорока дней в виде капли,",
   "tr": "Sizden birinizin yaratılışı annesinin karnında kırk gün boyunca nutfe (sperm) olarak toplanır"
  },
  "text": {
   "az": "Əbu Abdurrahman Abdullah bin Məsud (Allah ondan razı olsun) belə demişdir: Doğru söz sahibi və doğruluğu təsdiqlənmiş Allah Rəsulu (salləllahu aleyhi va səlləm) bizə belə buyurdu: \"Sizlərdən birinizin yaradılışı (embrion) anasının bətnində qırx gündə cəm edilir, sonra həmin müddətdə laxtalanmış qana çevrilir, sonra növbəti qırx gündə ət parçasına çevrilir, sonra ona mələk göndərilir və mələk ona ruh üfürür. Ona dörd şeyi: ruzisini, əcəlini, əməlini, bədbəxt və ya xoşbəxt olacağını - yazmaq əmr edilir. Özündən başqa heç bir ilah olmayana and olsun ki, sizlərdən biriniz Cənnət əhlinin əməlini edər, onun Cənnətə daxil olmasına bir qarış qalmış, ana bətnində yazılmış qədəri onu qabaqlayar və o, Cəhənnəm əhlinin əməlini edərək Cəhənnəmə daxil olar. Sizlərdən biriniz Cəhənnəm əhlinin əməlini edər, onun Cəhənnəmə düşməsinə bir qarış qalmış, ana bətnində yazılmış qədəri onu qabaqlayar və o, Cənnət əhlinin əməlini edərək cənnətə daxil olar\".",
   "en": "Abu ‘Abdur-Rahmān ‘Abdullah ibn Mas‘ūd (may Allah be pleased with him) reported: The Messenger of Allah (ﷺ) related to us, and he is the truthful and the trusted one; he said: \"The creation of each one of you is brought together in his mother's womb for forty days. Then, he becomes a clinging clot for a similar period, then a lump (of flesh) for a similar period. Then, the angel is sent to him, who breathes life into him and is commanded to write down four things: his provision, lifespan, deeds, and whether miserable or happy. By the One other than Whom there is no god, one of you would do the deeds of the people of Paradise until he is only an arm's length away from it, but the predestination overtakes him, causing him to do the deed of the people of Hellfire, and he enters it; and one of you would do the deeds of the people of Hellfire until he is only an arm's length away from it, but the predestination overtakes him, causing him to do the deed of the people of Paradise, and he enters it.\"",
   "ru": "Абу ‘Абд-ар-Рахман ‘Абдаллах ибн Мас‘уд, да будет доволен им Аллах, передал: «Посланник Аллаха, да благословит его Аллах и приветствует, который был правдив и который получал лишь правдивые известия, нам рассказал: “Поистине, каждый из вас формируется во чреве своей матери в течение сорока дней в виде капли, затем он столько же пребывает [там] в виде сгустка крови, затем ещё столько же — в виде кусочка мяса, а затем к нему посылается ангел, который вдувает в него дух. И он получает веление записать четыре вещи: удел [человека], срок его [жизни], его дела, а также то, счастливым он будет или несчастным. Клянусь Аллахом, помимо Которого нет истинного бога, любой из вас может совершать дела обитателей Рая, пока не останется между ним и Раем [расстояния всего лишь] одного локтя, после чего настигнет его предписанное, и он станет совершать дела обитателей Ада и войдёт туда. И, поистине, любой из вас может совершать дела обитателей Ада, пока не останется между ним и Адом [расстояния всего лишь] одного локтя, после чего настигнет его предписанное, и он станет совершать дела обитателей Рая и войдёт туда”»",
   "tr": "Ebû Abdurrahman Abdullah b. Mes'ûd -radıyallahu anh-'dan rivayet edildiğine göre, o şöyle demiştir: Bize, doğru söyleyen, doğruluğu tasdik edilmiş ve kabul görmüş olan Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurdu: «Sizden birinizin yaratılışı annesinin karnında kırk gün boyunca nutfe (sperm) olarak toplanır. Sonra aynı süreyle alaka (kan pıhtısı) olur. Sonra yine aynı süreyle mudğa (bir çiğnem et parçası) olur. Sonra Allah bir meleği gönderir, ona ruh üfler. Bu melek dört şeyle; anne rahmindeki canlının rızkını, ecelini, amelini, iyi biri mi, yoksa kötü biri mi olacağını yazmakla emrolunur. Kendisinden başka hak ilah olmayana yemin ederim ki, sizden biriniz Cennet ehlinin ameliyle amel eder; Cennetle arasında bir arşın mesafe kalır, fakat yazısı (kaderi) öne geçer, Cehennem ehlinin ameliyle amel eder ve oraya girer. Sizden biriniz Cehennem ehlinin ameliyle amel eder; Cehennemle arasında bir arşın mesafe kalır, fakat yazısı (kaderi) öne geçer, Cennet ehlinin ameliyle amel eder ve oraya girer."
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "بيان مراحل خلق الإنسان.",
    "الإيمان بالقضاء والقدر.",
    "الخوف من سوء العاقبة، والحث على سؤال الله الثبات إلى الممات.",
    "التحذير من الاغترار بصور الأعمال؛ فإنما الأعمال بالخواتيم.",
    "هذا الحديث في حق من لا يعمل إخلاصًا وإيمانًا، بل يعمل بعمل أهل الجنة فيما يبدو للناس فقط، أما من يعمل بعمل أهل الجنة حقيقة، إخلاصًا وإيمانًا، فالله تعالى أعدل وأكرم وأرحم من أن يخذله في نهاية عمره، قال تعالى: {يُثَبِّتُ اللَّهُ الَّذِينَ آمَنُوا بِالْقَوْلِ الثَّابِتِ فِي الْحَيَاةِ الدُّنْيَا وَفِي الْآخِرَةِ وَيُضِلُّ اللَّهُ الظَّالِمِينَ وَيَفْعَلُ اللَّهُ مَا يَشَاءُ}."
   ],
   "az": [
    "İnsanın yaradılış mərhələlərinin bəyanı.",
    "Qəza və qədərə iman.",
    "Hər bir məsələ sonda qədərdə yazıldığı kimi olur və təqdir edilən reallaşır.",
    "\"Əməllərə güvənib aldanmamaq\" - xəbərdarlığı, çünki əməllər sonuna görə dəyərləndirilir."
   ],
   "en": [
    "It demonstrates the phases of human's creation.",
    "Belief in the divine decree and predestination.",
    "The outcome of things goes in the course determined by divine decree and predestination.",
    "The Hadīth warns us of getting deceived by the appearance of deeds, for deeds are only judged by their endings."
   ],
   "ru": [
    "Разъяснение этапов создания человека.",
    "Вера в судьбу и предопределение",
    "Участью дел впоследствии является то, что им предопределено и предначертано.",
    "Предостережение от того, чтобы быть обманутым внешним состоянием деяний, ибо в делах важно то, как они будут завершены."
   ],
   "tr": [
    "İnsanın yaratılış aşamaları anlatılmaktadır.",
    "Kaza ve kadere iman edilmesinin gerekliliği ifade edilmiştir.",
    "Sonuç olarak işler kaza ve kaderde yazıldığı gibi olur ve takdir edilen gerçekleşir.",
    "Amellerin zahirine aldanmak sakındırılmıştır. Çünkü ameller sonlarına göre değerlendirilir."
   ]
  }
 },
 "5": {
  "title": {
   "ar": "من أحدث في أمرنا هذا ما ليس منه فهو رد",
   "az": "Kim bizim bu işimizdə (dinimizdə) onda olmayan bir yenilik edərsə o, rədd olunar",
   "en": "Whoever introduces something into this matter of ours that is not part of it will have it rejected",
   "ru": "“[Если] кто внесёт в это наше дело то, что к нему не относится, это будет отвергнуто",
   "tr": "Kim bizim bu işimizde (dinimizde) ondan olmayan bir şeyi ihdas ederse o merduttur"
  },
  "text": {
   "az": "Möminlərin anası Ummu Abdullah Aişə (Allah ondan razı olsun) rəvayət edir ki, Allah Rəsulu (salləllahu aleyhi va səlləm) belə buyurmuşdur: \"Kim bizim bu işimizdə (dinimizdə) onda olmayan bir yenilik edərsə o, rədd olunar\". Müslimin rəvayətinə isə: “Kim bizim əməlimizə uyğun olmayan bir əməl işləyərsə, o rədd olunar”.",
   "en": "The Mother of the Believers, ’Umm ‘Abdullah ‘Ā’ishah (may Allah be pleased with her) reported: The Messenger of Allah (ﷺ) said: \"Whoever introduces something into this matter of ours that is not part of it will have it rejected.\" A version by Muslim reads: \"Whoever does an action that is not part of this matter of ours will have it rejected.\"",
   "ru": "Мать правоверных Умм ‘Абдуллах ‘Аиша, да будет доволен ею Аллах, передала: «Посланник Аллаха, да благословит его Аллах и приветствует, сказал: “[Если] кто внесёт в это наше дело то, что к нему не относится, это будет отвергнуто”» А в другой версии хадиса, которую привёл Муслим, сказано: «[Если] кто совершит деяние, на которое нет нашего указания, оно будет отвергнуто».",
   "tr": "Müminlerin annesi Ümmü Abdullah Âişe -radıyallahu anha-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Kim bizim bu işimizde (dinimizde) ondan olmayan bir şeyi ihdas ederse o merduttur.» Müslim'in rivayetinde: «Kim bizim dinimizde olmayan bir şey yaparsa o merduttur, makbul değildir.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "العبادات مبناها على ما جاء في الكتاب والسنة، فلا نعبد الله تعالى إلا بما شَرَعَ لا بالبدع والمُحْدَثات.",
    "الدين ليس بالرأي والاستحسان، وإنما بالاتباع للرسول صلى الله عليه وسلم.",
    "هذا الحديث دليلٌ على كمال الدين.",
    "البدعة هي كل ما أُحْدِثَ في الدين ولم يَكنْ على عهدِ النبي صلى الله عليه وسلم وأصحابه من عقيدةٍ أو قولٍ أو عملٍ.",
    "هذا الحديث أصلٌ من أصول الإسلام، وهو كالميزان للأعمال، فكما أنَّ كلَّ عَمَلٍ لا يُراد به وجه الله تعالى، فليس لعامله فيه ثواب، فكذلك كلُّ عمل لا يكون وِفْقَ ما جاء به رسول الله صلى الله عليه وسلم فهو مردود على عامله.",
    "الحديث قاعدة في رد البدع المحدثات والمنكرات الواقعات.",
    "المُحْدَثات المنهي عنها ما كان من أمور الدين وليس الدنيا."
   ],
   "az": [
    "İbadətlər Quran və sünnədə gələn dəlillərə əsaslanır, ona görə də biz uca Allaha dinə artırılmış yeniliklər və ya sonradan uydurulmuş bidətlərlə deyil, Onun əmr etdiyi qayda-qanunlara tam uyğun olaraq ibadət edirik.",
    "Din hər hansı bir kəsin fikri və xoşuna gəldiyi tərzdə deyil, Allah Rəsuluna (Allahın salavatı və salamı onun üzərinə olsun) tabe olmaqla gerçəkləşir.",
    "Bu hədis dinin kamilliyinə dəlildir.",
    "Bidət, Peyğəmbərin (Allahın salavatı və salamı onun üzərinə olsun) və onun səhabələrinin dövründə öz əksini və təsdiqini tapmayan əqidədə, eləcə də söz və əməldə sonradan əlavə edilən yeniliklərdir.",
    "Bu hədis İslamın əsaslarından biridir və əməllər üçün tərəzi misalındadır. Necə ki, uca Allahın razılığı umulmayan hər bir işin savabı olmadığı kimi, Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) buyurduğu şəriətə uyğun olmayan əməl də onu edən üçün faydasız olar.",
    "Hədis, sonradan yaranan bidətləri və ortaya çıxan münkərləri rədd edən bir qaydadır.",
    "Qadağan olunan yeniliklər dini məsələləri əhatə edir, dünya işlərindəki yeniliklərə aid deyildir."
   ],
   "en": [
    "Acts of worship are based on what is prescribed in the Qur’an and Sunnah. We worship Allah Almighty only in accordance with what He has prescribed and not in accordance with religious innovations and heresies.",
    "Religion is not based on reason or juristic discretion; rather, it is based on following the Messenger of Allah (may Allah's peace and blessings be upon him).",
    "This Hadīth is proof of the perfection of the religion.",
    "\"Bid‘ah\" (religious innovation): It is every belief, saying, or act that is newly introduced in the religion, which neither existed during the time of the Prophet (may Allah's peace and blessings be upon him) nor during the time of his Companions.",
    "This Hadīth represents one of the fundamentals of Islam. It acts as a criterion for deeds. Every deed that is not exclusively devoted to Allah Almighty, its doer will not be rewarded for it and the same rule applies to every deed that does not conform with the Prophet's Sunnah will be rejected upon its doer.",
    "The Hadīth constitutes a rule for rejecting religious innovations and evil acts that may arise.",
    "The prohibited innovations are those related to religion and not those related to worldly affairs."
   ],
   "ru": [
    "Акты поклонения должны основываются исключительно на том, что установлено в Коране и Сунне. Мы поклоняемся Всевышнему Аллаху только тем способом, который Он узаконил, избегая любых нововведений и выдуманных обрядов.",
    "Религия не основывается на личных мнениях и предпочтениях, а на следовании Посланнику (да благословит его Аллах и приветствует).",
    "Этот хадис свидетельствует о совершенстве религии.",
    "Нововведение (бид'а) — это всё, что было привнесено в религию и не существовало во времена Пророка (да благословит его Аллах и приветствует) и его сподвижников, будь то убеждения, слова или действия.",
    "Этот хадис является одним из основополагающих принципов ислама и служит своего рода мерилом для деяний. Подобно тому, как любое дело, которое не совершается ради Лика Аллаха Всевышнего, не приносит совершающему его вознаграждения, точно так же любое деяние, не соответствующее тому, с чем был послан Посланник Аллаха (да благословит его Аллах и приветствует), будет отвергнуто тому, кто его совершил.",
    "Этот хадис — основа в осуждении религиозных нововведений и происходящих порицаемых явлений.",
    "Запрещённые нововведения — это те, которые касаются религиозных дел, а не мирских."
   ],
   "tr": [
    "İbadetler Kur'an ve sünnette belirtilenlere göre yapılır. Biz, Allah Teâlâ'ya bidat ve uydurulan şeyler ile değil, O'nun din olarak belirlediği şeyler ile ibadet ederiz.",
    "Din; görüş ve güzel görülen şeyler ile değil, Rasûlullah -sallallahu aleyhi ve sellem-'e tabi olmak ile yaşanır.",
    "Bu hadis dinin mükemmelliğine delildir.",
    "Bidat, Peygamber Efendimiz -sallallahu aleyhi ve sellem- ve ashabının yaşadığı zamanda akide, söz ve amellerden olmayan din adına uydurulan her şeydir.",
    "Bu hadis İslam'ın asıllarından birisidir. Amellerin terazisi hükmündedir. Nasıl ki Allah Teâlâ'nın rızası gözetilmeyen ameli işleyen kimse bir ecir alamıyorsa, aynı şekilde Rasûlullah -sallallahu aleyhi ve sellem-'in sünnetine uygun olmayan amel de sahibinden kabul edilmez.",
    "Hadis, ortaya çıkan yeni bidatleri ve toplumda meydana gelen yanlışlıkları düzeltmek ve reddetmek için konulan bir kural hükmündedir.",
    "Yasaklanan bidatler dünyevi olan meseleler ile alakalı değil, din ile alakalı olanlardır."
   ]
  }
 },
 "6": {
  "title": {
   "ar": "إن الحلال بين، وإن الحرام بين",
   "az": "Şübhəsiz ki, halal olan şeylər bəllidir, haram olan şeylər bəllidir",
   "en": "Verily, the lawful is clear, and the unlawful is clear",
   "ru": "Поистине, дозволенное очевидно, и запретное очевидно",
   "tr": "Helal olan şeyler belli, haram olan şeyler de bellidir"
  },
  "text": {
   "az": "Əbu Abdullah Numən bin Bəşir (Allah ondan razı olsun) demişdir: Mən Allah Rəsulunun (salləllahu aleyhi va səlləm) belə dediyini eşitdim: \"Şübhəsiz ki, halal olan şeylər bəllidir, haram olan şeylər bəllidir, onların arasında əksər insanların bilmədiyi şübhəli məsələlər var. Kim şübhələrdən çəkinərsə, dinini və şərəfini qorumuş olar. Lakin kim şübhələrə uyarsa, harama düşmüş olar. (Onun misalı) Qoruğun ətrafında sürüsünü otaran çobanın misalı kimidir, onun sürüsü sanki qadağan edilən qoruğa daxil olmaq istəyir. Bilin ki, hər hökmdarın öz qoruğu vardır. Allahın qoruğu da, onun haramlarıdır. Agah olun ki, bədəndə bir ət parçası vardır ki, o sağlam olarsa bütün bədən sağlam olar, o pozularsa, bədənin bütün əzaları pozular. Bilin ki, bu qəlbdir\".",
   "en": "Abu ‘Abdullah an-Nu‘mān ibn Bashīr (may Allah be pleased with him) reported: I heard the Messenger of Allah (ﷺ) say: \"Verily, the lawful is clear, and the unlawful is clear, and between them are doubtful matters many people do not know. Whoever avoids doubtful matters clears his liability regarding his religion and his honor, and whoever falls into doubtful matters will fall into the unlawful, just like the shepherd who grazes his animals in the vicinity of a prohibited pasture and is thus likely to graze therein. Verily, every king has a protected area, and the protected area of Allah is His prohibitions. Verily, in the body, there is a piece of flesh; if it is sound, the entire body will be sound, and if it is corrupt, the entire body will be corrupt; verily, that is the heart.\"",
   "ru": "Абу ‘Абдуллах ан-Ну‘ман ибн Башир, да будет доволен ими обоими Аллах, передал: «Я слышал, как Посланник Аллаха , да благословит его Аллах и приветствует, говорил: «Поистине, дозволенное очевидно, и запретное очевидно, а между тем и другим находится сомнительное, о котором многие люди не знают. Остерегающийся сомнительного очищает свою религию и свою честь, а тот, кто занимается сомнительным, подобен пастуху, который пасёт (своё стадо) около заповедного места и вот-вот окажется там. Поистине, у каждого владыки есть своё заповедное место, и, поистине, заповедным местом Аллаха является то, что запрещено Им. Поистине, есть в теле кусочек плоти, который, будучи хорошим, делает хорошим и всё тело, а когда приходит в негодность, то портит и всё тело, и, поистине, это − сердце”».",
   "tr": "Ebû Abdullah Nu'mân b. Beşîr -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Ben Rasûlullah -sallallahu aleyhi ve sellem-'i şöyle buyururken işittim: «Helal olan şeyler belli, haram olan şeyler de bellidir. Bu ikisinin arasında, halkın birçoğunun helal mi, haram mı olduğunu bilmediği şüpheli konular vardır. Şüpheli konulardan sakınanlar, dinini ve ırzını korumuş olur. Şüpheli konulardan sakınmayanlar ise gitgide harama dalar. Tıpkı sürüsünü başkasına ait bir arazinin etrafında otlatan çoban gibi ki, onun bu araziye girme tehlikesi vardır. Dikkat edin! Her hükümdarın girilmesi yasak bir arazisi vardır. Unutmayın ki, Allah’ın yasak arazisi de haram kıldığı şeylerdir. Şunu iyi bilin ki, insan vücudunda küçücük bir et parçası vardır. Eğer bu et parçası iyi olursa, bütün vücut iyi olur. Eğer o bozulursa, bütün vücut bozulur. İşte bu et parçası kalptir.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الحديث قاعدة في اتقاء الشبهات.",
    "الترغيب في ترك المشتبِه، الذي لم يَتبيّن حكمُه."
   ],
   "az": [
    "Bu hədis şübhəli şeylərdən uzaq durmaqda qaydadır.",
    "Hökmü bəlli olmayan şübhəli məsələni tərk etməyə rəğbətləndirmək."
   ],
   "en": [
    "The Hadīth represents a rule for avoiding suspicious matters.",
    "The Hadīth urges us to avoid suspicious matters with unclear rulings."
   ],
   "ru": [
    "Этот хадис является основополагающим в вопросе избегания сомнительного.",
    "Побуждение к оставлению сомнительного, относительно которого неизвестно постановление шариата."
   ],
   "tr": [
    "Hadis, şüpheden uzak durmak için bir esas hükmündedir.",
    "Hükmü belli olmayan şüpheli şeyleri terk etmek teşvik edilmiştir."
   ]
  }
 },
 "7": {
  "title": {
   "ar": "الدين النصيحة",
   "az": "Din nəsihətdir",
   "en": "Religion is sincerity",
   "ru": "Религия есть проявление искренности",
   "tr": "Din samimiyettir"
  },
  "text": {
   "az": "Əbu Ruqayya Təmim bin Ovs əd-Dəri (Allah ondan razı olsun) rəvayət edir ki, Peyğəmbər (sallallahu aleyhi va səlləm) belə demişdir: \"Din nəsihətdir\". Biz dedik: Kimə? Peyğəmərimiz (Allahın salavatı və salamı onun üzərinə olsun): \"Allaha, kitabına, rəsuluna, müsəlmanların rəhbərlərinə və bütün müsəmanlara\" - deyə buyurdu.",
   "en": "Abu Ruqayyah Tamīm ibn Aws ad-Dāri (may Allah be pleased with him) reported that the Prophet (ﷺ) said: \"Religion is sincerity.\" We said: \"To whom?\" He said: \"To Allah, to His Book, to His Messenger, to the Muslim leaders and their common folk.\"",
   "ru": "Абу Рукайя Тамим ибн Аус ад-Дари, да будет доволен им Аллах, передал, что Пророк, да благословит его Аллах и приветствует, сказал: «Религия есть проявление искренности». Мы спросили: «По отношению к кому?» Он сказал: «(По отношению) к Аллаху, и к Его Книге, и к Его Посланнику, и к руководителям мусульман и ко всем мусульманам вообще».",
   "tr": "Ebû Rukayye Temîm b. Evs ed-Dârî -radıyallahu anh-'dan rivayet edildiğine göre Nebî -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Din samimiyettir.» Biz kendisine: Kime karşı? diye sorduk. Peygamber Efendimiz: «Allah'a, kitabına, Rasûlüne, Müminlerin yöneticileri ve tüm Müslümanlara.» diye buyurdu."
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الأمر بالنصيحة للجميع.",
    "عِظَم منزلة النصيحة من الدين.",
    "اشتمال الدين على الاعتقادات والأقوال والأعمال.",
    "من النصيحة تصفية النفس من الغش للمنصوح له وإرادة الخير له.",
    "حسن تعليم الرسول صلى الله عليه وسلم حيث يذكر الشيء مُجملًا ثم يُفصّله.",
    "البداءة بالأهم فالأهم، حيث بدأ النبي صلى الله عليه وسلم بالنصيحة لله، ثم لكتابه، ثم لرسوله صلى الله عليه وسلم ثم لأئمة المسلمين، ثم عامتهم."
   ],
   "az": [
    "Hər kəs üçün nəsihət əmr edilmişdir.",
    "Dində nəsihətin məqamının ucalığı.",
    "Din, etiqad, söz və əməllləri əhatə edir.",
    "İnsanın nəsihət olunan üçün qəlbini ona qarşı saxtakarlıqdan təmizləməsi və ona xeyir istəməsi nəsihətdən sayılır.",
    "Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) gözəl təlimi, belə ki, o, bir məsələni ümumi olaraq qeyd edir, sonra onun təfsilatını açıqlayır.",
    "Ən önəmli olandan başlamaq. Belə ki, Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) ilk olaraq Allah üçün, sonra kitabı üçün, sonra rəsulu üçün, sonra müsəlmanların rəhbərlərinə, daha sonra isə bütün müsəlmanlar üçün olan nəsihəti qeyd etmişdir."
   ],
   "en": [
    "The Hadīth commands us to be sincere to everyone.",
    "Sincerity occupies great status in the religion.",
    "The religion comprises beliefs, words, and deeds.",
    "An aspect of sincerity is to rid oneself of deception toward the one to whom sincerity is addressed and to wish good for him.",
    "The Hadīth highlights the Prophet's good approach to teaching, as he would briefly mention something and then explain it in detail.",
    "First things first. The Prophet (may Allah's peace and blessings be upon him) began with sincerity to Allah, then to His Book, then to His Messenger (may Allah's peace and blessings be upon him), then to the leaders of the Muslims, and then to the common Muslims."
   ],
   "ru": [
    "Приказ проявлять искренность по отношению ко всем.",
    "Высокое положение искренности в Исламской религии.",
    "Религия включает в себя убеждения, слова и дела.",
    "К проявлению искренности относится очищение души от обмана по отношению к тому, кому будет дан совет и наставление, а также желание для него добра.",
    "Прекрасная манера обучения Пророка (да благословит его Аллах и приветствует), когда он сначала упоминает тему в общем виде, а затем разъясняет её в деталях.",
    "Следует начинать с самого важного, Пророк (да благословит его Аллах и приветствует) сначала повелел проявлять искренность к Аллаху, затем — Его Книге, потом — Его Посланнику (да благословит его Аллах и приветствует), затем — руководителям мусульман, а потом — ко всем мусульманам."
   ],
   "tr": [
    "Herkese karşı samimiyet emredilmiştir.",
    "Dinde samimiyetin yeri ifade edilmiştir.",
    "Din; itikat, söz ve ameli kapsar.",
    "Nasihat edilecek kişiyi aldatmayı terk etmek ve onun hayrını istemek samimiyettir.",
    "Rasûlullah -sallallahu aleyhi ve sellem-'in öğretim metodunun güzelliği ifade edilmiştir. Bir şeyden genel olarak bahsetmiş sonra da onu detaylandırmıştır.",
    "Öncelik sırasına göre başlamak gerekir. Bundan dolayı Nebi -sallallahu aleyhi ve sellem- önce Allah'a karşı samimiyeti sonra kitabına karşı samimiyeti sonra Rasûlüne karşı samimiyeti sonra Müslümanların yöneticilerine karşı samimiyeti son olarak bütün Müslümanlara karşı olan samimiyeti zikretmiştir."
   ]
  }
 },
 "8": {
  "title": {
   "ar": "أمرت أن أقاتل الناس حتى يشهدوا أن لا إله إلا الله، وأن محمدا رسول الله، ويقيموا الصلاة، ويؤتوا الزكاة",
   "az": "İnsanlar Allahdan başqa ibadətə layiq haqq məbudun olmadığına və Muhəmmədin də Allahın Rəsulu olduğuna şahidlik edənə, namaz qılana və zəkat verənə qədər onlarla vuruşmaqla əmr olundum",
   "en": "I have been commanded to fight people until they testify that there is no god but Allah and that Muhammad is the Messenger of Allah, establish prayer, and pay Zakah",
   "ru": "Мне было велено сражаться с людьми, пока они не засвидетельствуют, что нет бога, кроме Аллаха, и что Мухаммад — Посланник Аллаха, и не станут выстаивать молитву и выплачивать закят",
   "tr": "Ben, Allah’tan başka hak ilah bulunmadığına, Muhammed’in Allah’ın Rasûlü olduğuna şehadet edip, namazı dosdoğru kılıncaya ve zekâtı hakkıyla verinceye kadar insanlarla savaşmakla emrolundum"
  },
  "text": {
   "az": "İbn Ömərdən (Allah hər ikisindən razı olsun) Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) belə dediyi rəvayət edilir: \"İnsanlar Allahdan başqa ibadətə layiq haqq məbudun olmadığına və Muhəmmədin də Allahın Rəsulu olduğuna şahidlik edənə, namaz qılana və zəkat verənə qədər onlarla vuruşmaqla əmr olundum. Əgər bunları edərlərsə, İslamın haqqı (icazəli etdiyi hallar) istisna olmaqla, qanlarını və mallarını məndən qorumuş olarlar, haqq-hesab çəkmək isə  Allaha aiddir\"",
   "en": "Ibn ‘Umar (may Allah be pleased with him and his father) reported that the Messenger of Allah (may Allah's peace and blessings be upon him) said: \"I have been commanded to fight people until they testify that there is no god but Allah and that Muhammad is the Messenger of Allah, establish prayer, and pay Zakah; if they do so, they protect their blood and properties from me, except through the right of Islam; and their reckoning is with Allah.\"",
   "ru": "Ибн ‘Умар (да будет доволен Аллах им и его отцом) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: Мне было велено сражаться с людьми, пока они не засвидетельствуют, что нет бога, кроме Аллаха, и что Мухаммад — Посланник Аллаха, и не станут выстаивать молитву и выплачивать закят. Если же они сделают это, то их кровь и имущество станут неприкосновенными для меня, и не могут быть отняты у них иначе как по праву ислама, а их расчет будет у Аллаха».",
   "tr": "İbn Ömer -radıyallahu anhuma-'dan rivayet edildiğine göre, Rasûlullah –sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Ben, Allah’tan başka hak ilah bulunmadığına, Muhammed’in Allah’ın Rasûlü olduğuna şehadet edip, namazı dosdoğru kılıncaya ve zekâtı hakkıyla verinceye kadar insanlarla savaşmakla emrolundum.  Bunları yaptıkları takdirde, kanlarını ve mallarını benden korumuş olurlar. İslâm’ın gerektirdiği haklar ise bunların dışındadır. Onların gizli hallerinin hesabı Allah’a aittir.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الأحكام إنما تَجْرِي على الظواهر، والله يتولَّى السرائر.",
    "أهمية الدعوة إلى التوحيد وأنه أول ما يُبدأ به في الدعوة.",
    "لا يعني هذا الحديث إكراه المشركين على الدخول في الإسلام، بل هم مُخَيَّرون بين الدخول في الإسلام أو دفع الجزية؛ فإنْ أبوا إلا مَنع الدعوة إلى الإسلام، فليس إلا المقاتلة بموجب أحكام الإسلام."
   ],
   "az": [
    "Hökmlər yalnız zahirə görə tətbiq olunar və xəlvəti isə Allaha aiddir.",
    "Tövhidə dəvət etməyin əhəmiyyəti və dəvətdə ilk başlanılan məsələ də odur.",
    "Bu hədis, müşriklərin İslam dinini qəbul etməyə məcbur edildiyi mənasına gəlmir, əksinə onların İslamı qəbul etmək və ya cizyə- (kiçik miqdar vergi) vermək seçimləri vardır. Əgər bu seçimlərdən birini qəbul etməyib və İslam dəvətinə də mane olarlarsa, bu zaman İslamın hökmlərinə əsasən onlarla vuruşulur."
   ],
   "en": [
    "External aspects are what count in rulings, whereas the intentions are judged by Allah.",
    "The importance of calling to Tawhīd (monotheism) and the fact that it is the first thing to start with in Da‘wah (calling to Allah).",
    "This Hadīth does not imply forcing the polytheists to embrace Islam; rather, they have the choice either to enter Islam or pay Jizyah (protection tax). However, if they insist on preventing the call to Islam, then, the only option is to fight them in compliance with the rulings of Islam."
   ],
   "ru": [
    "Нормы шариата применяют, исходя из явного положения людей, а за сокрытое с них спросит Всевышний.",
    "Важность призыва к единобожию, и именно с него надлежит начинать призыв.",
    "Этот хадис не означает, что многобожников надлежит принуждать к принятию ислама. Им предоставляется выбор между принятием ислама и выплатой подати [джизьи]. Если же они упорно препятствуют призыву, то не остаётся другого выбора, кроме как сражаться с ними, согласно предписаниям ислама."
   ],
   "tr": [
    "Hükümler sadece zahire göre uygulanır ve gizli olanların hesabını görmeyi Yüce Allah üstlenmiştir.",
    "Tevhide davetin önemi vurgulanmıştır. Şüphesiz tevhit, davette ilk başlanılması gereken husustur.",
    "Bu hadis, müşriklerin İslam'a girmeye zorlandığı anlamına gelmemektedir. Aksine onlara İslam'a girmek veya vergi ödemek arasında bir seçim hakkı tanındığı anlamına gelmektedir. Bunu kabul etmezler ve eğer İslam'a davete engel olurlarsa, ancak o zaman İslam'ın hükümlerine göre onlarla savaşılabilir."
   ]
  }
 },
 "9": {
  "title": {
   "ar": "ما نهيتكم عنه فاجتنبوه، وما أمرتكم به فافعلوا منه ما استطعتم",
   "az": "Mən sizə nəyi qadağan edirəmsə, ondan çəkinin, nəyi də sizə əmr edirəmsə, onu bacardığınız qədər yerinə yetirin",
   "en": "Avoid what I have forbidden you from, and do as much as you can of what I have ordered you",
   "ru": "“Избегайте того, что я вам запретил, а из того, что я вам повелел, делайте то, что сможете!",
   "tr": "Size herhangi bir şeyi yasakladığım zaman ondan kesinlikle sakının, bir şeyi emrettiğimde de onu, gücünüz yettiği ölçüde yerine getirin"
  },
  "text": {
   "az": "Əbu Hureyra Abdurrahmən bin Saxr (Allah ondan razı olsun) demişdir: Mən Allah Rəsulunun (salləllahu aleyhi va səlləm) belə dediyini eşitdim: \"Mən sizə nəyi qadağan edirəmsə, ondan çəkinin, nəyi də sizə əmr edirəmsə, onu bacardığınız qədər yerinə yetirin. Həqiqətən, sizdən əvvəlki ümmətləri, çoxlu sual verməkləri və öz peyğəmbərlərinə müxalif olmaqları həlak etmişdir\".",
   "en": "Abu Hurayrah ‘Abdur-Rahmān ibn Sakhr (may Allah be pleased with him) reported: I heard the Messenger of Allah (ﷺ) say: \"Avoid what I have forbidden you from, and do as much as you can of what I have ordered you. Indeed, those before you were ruined because of their excessive questioning and disagreeing with their prophets.\"",
   "ru": "Абу Хурайра ‘Абд-ар-Рахман ибн Сахр, да будет доволен им Аллах, передал: «Я слышал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: “Избегайте того, что я вам запретил, а из того, что я вам повелел, делайте то, что сможете! Поистине, тех, кто жил до вас, погубило множество задаваемых ими вопросов и их разногласия со своими пророками”»",
   "tr": "Ebû Hureyre Abdurrahman b. Sahr -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Ben, Rasûlullah -sallallahu aleyhi ve sellem-'i şöyle buyururken işittim: «Size herhangi bir şeyi yasakladığım zaman ondan kesinlikle sakının, bir şeyi emrettiğimde de onu, gücünüz yettiği ölçüde yerine getirin Sizden önceki ümmetleri çok soru sormaları ve peygamberlerine muhalefet etmeleri helak etti.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الحديث قاعدة في بيان الواجب في إتيان المأمور واجتناب المحظور.",
    "النهي لم يرخص في ارتكاب شيء منه، والأمر قيد بالاستطاعة؛ لأن الترك مقدور والفعل يحتاج إلى قدرة على إيجاد الفعل المأمور به.",
    "النهي عن كثرة السؤال، قد قسم العلماء السؤال إلى قسمين: أحدهما: ما كان على وجه التعليم لما يحتاج إليه من أمر الدين، فهذا مأمور به ومن هذا النوع أسئلة الصحابة. والثاني: ما كان على وجه التعنت والتكلف وهذا هو المنهي عنه.",
    "تحذير هذه الأمة من مخالفة نبيها، كما وقع في الأمم التي قبلها.",
    "المنهي عنه يشمل القليل والكثير؛ لأنه لا يتأتّى اجتنابه إلا باجتناب قليله وكثيره، فمثلًا: نهانا عن الرِّبا فيشمل قليله وكثيره.",
    "ترك الأسباب المفضية إلى المحرم؛ لأن ذلك من معنى الاجتناب.",
    "لا ينبغي للإنسان إذا سمع أمر الرسول صلى الله عليه وسلم أن يقول: هل هو واجب أم مستحبّ، بل عليه بالمبادرة إلى الفعل؛ لقوله: «فَأْتُوا مِنْهُ مَا استَطَعْتُمْ».",
    "كثرة المسائل سبب للهلاك ولا سيّما في الأمور التي لا يمكن الوصول إليها مثل المسائل الغيبية، وكيفية أحوال يوم القيامة، لا تكثر السؤال فيها فتهلك، وتكون متنطّعًا متعمّقًا."
   ],
   "az": [
    "Bu hədis, əmr edilənləri yerinə yetirmək və qadağan olunanlardan çəkinməkdə vacib olanı izah edən bir qaydadır.",
    "Qadağalardan heç birini işləmək icazəli deyil, əmr edilənlər isə insanın gücü çatan qədər yerinə yetirilməlidir. Çünki bir şeyi tərk etmək daima mümkündür, lakin əmr olunan bir işi yerinə yetirmək üçün isə güc və qüdrət lazımdır.",
    "Çox sual verməyin qadağan edilməsi. Alimlər sualı iki qismə bölmüşdür: Onlardan biri: Din məsələsində ehtiyac duyulan şeyləri öyrənmək üçün  olandır ki, bunun özü əmr edilmişdir. Səhabələrin sualları da bu növdəndir.  İkincisi: İnadkarlıq və çətinləşdirmə şəklində olan suallar və bu növ qadağan olunandır.",
    "Bu ümmət, öncəki ümmətlərin etdiyi kimi edib peyğəmbərinə müxalif olmaqdan qadağan edilmişdir.",
    "Qadağan olunan şey azı da, çoxu da əhatə edir. Çünki qadağan olunan şeydən çəkinmək yalnız onun azından və çoxundan çəkinməklə mümkündür. Məsələn: Allah bizə sələmi (faizi) qadağan etmişdir ki, bu sələmin həm azını, həm də çoxunu əhatə edir.",
    "Haram olan şeyə aparan səbəbləri tərk etmək lazımdır. Çünki bu da \"çəkinmək\" anlayışına daxildir.",
    "İnsan, Peyğəmbərin (sallallahu əleyhi va səlləm) əmrini eşitdikdə, \"Bu vacibdirmi yoxsa müstəhəbdirmi?\" – deməməlidir. Əksinə, o, dərhal buna əməl etməyə tələsməlidir. Çünki Peyğəmbər (sallallahu əleyhi va səlləm) belə buyurmuşdur: \"Onu bacardığınız qədər yerinə yetirin\".",
    "Çoxlu sual vermək — xüsusilə də qeybə aid məsələlər və Qiyamət gününün necə baş verəcəyi kimi bilinməsi mümkün olmayan mövzularda — insanı həlaka aparan bir səbəbdir. Bu kimi mövzularda çoxlu sual vermə, yoxsa həlak olar, həddi aşan və ifrata varan kimsələrdən olarsan."
   ],
   "en": [
    "This Hadīth represents a rule that demonstrates the duty of doing what is commanded and avoiding what is prohibited.",
    "We are not permitted to do any of the prohibitions. With regard to the commands, however, we are required to comply according to our abilities. This is because the abandonment of something is within one's capacity, whereas doing something requires ability.",
    "Forbidding the act of asking too many questions. Scholars divided questions into two categories: First: Questions that are meant for learning what one needs of the religion, and this kind of question is required, and an example of this is the Companions' questions. Second: Questions that are asked by way of obstinacy and affectation, and this is the kind of forbidden question.",
    "Warning this Ummah of disobeying their Prophet as what occurred in the previous nations.",
    "When something is prohibited, this applies to any part of it, great or small, for avoiding it requires avoidance of the action altogether. For example, we are prohibited from usury, and this applies to any amount of it, big or small.",
    "We are required to shun the means conducive to something prohibited, for this falls under the meaning of avoidance.",
    "When a person hears a command from the Prophet (ﷺ), he should not ask whether it is obligatory or recommended; rather, he must hasten to act upon it, for he said: \"Do it as much as you can.\"",
    "Asking too many questions leads to ruin, especially about matters that cannot be grasped, like issues related to the unseen and the detailed description of the conditions of the Day of Judgment. A person should not ask a lot about such matters lest he be ruined and become pretentious and pedantic."
   ],
   "ru": [
    "Этот хадис является разъясняющей основой обязательного в вопросе исполнения повелений и избегания запретного.",
    "От того, что запрещено, следует полностью воздержаться без каких-либо исключений, а при выполнении повелений учитываются возможности, потому что отказаться от чего-то человек способен всегда, а вот сделать нечто возможно при наличии силы и способности для выполнения приказа.",
    "Запрет задавать множество вопросов: учёные разделили вопросы на две категории. Первая: вопросы, задаваемые с целью получения необходимых религиозных знаний. Это велено делать, и именно к этой категории относились вопросы сподвижников. Вторая: вопросы, задаваемые без практической цели, из упрямства. Такие вопросы запрещено было задавать.",
    "Предостережение этой общины от противоречия Пророку (мир ему и благословение Аллаха), как это имело место у других общин в отношении их пророков.",
    "Запрет охватывает как малое, так и большое количество, поскольку полное избегание возможно лишь при воздержании от малого и большого. Например, запрет на ростовщичество (риба) касается как малого, так и большого количества лихвы.",
    "Следует избегать не только запретного, но и всего, что к нему приводит. Ибо это также входит в понятие \"отстранение и оставление запрещённого\".",
    "Когда человек слышит повеление Пророка, да благословит его Аллах и приветствует, он не должен уточнять, является ли это обязательным или желательным, а должен поспешить к исполнению, опираясь на слова: «Делайте то, что сможете из него!»",
    "Многочисленные вопросы — причина гибели, особенно в том, что недоступно пониманию. Например, вопросы о сокровенном или подробности Судного дня. Не стоит задаваться ими, чтобы не погибнуть и не оказаться из числа привередливых и щепетильных."
   ],
   "tr": [
    "Hadis, emredilenleri yapmanın, yasaklananlardan da kaçınmanın farz olduğunu açıklayan bir esastır.",
    "Yasak konusunda, ondan herhangi bir şeyin işlenmesine ruhsat verilmemiştir. Emir ise, güç yetirebilme şartına bağlanmıştır; çünkü terk etmek insanın elindedir, fakat emredilen fiili yapmak, o fiili gerçekleştirecek bir kudrete sahip olmayı gerektirir.",
    "Çok soru sormak yasaklanmıştır. Âlimler soru sormayı iki kısma ayırmışlardır: Biri; bir kimsenin emrolunduğu üzere din konusunda ihtiyaç duyulan şeyin öğrenme yönüyle olması. Bu amaçla soru sormak yapılması emredilen işlerdendir. Sahabelerin sorduğu da bu türden sorulardır. İkincisi ise; inat ve yapması gerekli olmayan bir şeyi kendi kendine gerekli kılma niyetiyle sorulan sorular olup, bu tür sorular yasaklanmıştır.",
    "Bu ümmet, kendisinden önceki ümmetlerde olduğu gibi, peygamberine itaatsizlikten sakındırılmıştır.",
    "Yasaklanan şey, azını da çoğunu da kapsar; çünkü ondan sakınmak, ancak azından da çoğundan da sakınmakla mümkün olur. Örneğin; Yüce Allah, bize faizi haram kılmıştır. Bu yasak faizin azını da çoğunu da kapsamaktadır.",
    "Harama götüren sebepleri terk etmek gerekir; çünkü bu da kaçınmak anlamına gelmektedir.",
    "Bir kimse, Rasûlullah -sallallahu aleyhi ve sellem-'in bir emrini duyduğunda, farz mıdır, müstehap mıdır diye sormamalıdır. Aksine Rasûlullah -sallallahu aleyhi ve sellem-'in «O halde gücünüz yettiği kadarını yapın.» sözüne binaen hemen o işi yapmalıdır.",
    "Özellikle de bilgisine ulaşılması kolay olmayan —gaybî meseleler, kıyamet gününün halleri gibi— konularda çok fazla soru sormak helak olma sebebidir. Bu konularda çok soru sormayın ki helak olmayasınız ve kendinizi gereksiz derinliklere kaptırmayasınız."
   ]
  }
 },
 "10": {
  "title": {
   "ar": "إن الله طيب لا يقبل إلا طيبا، وإن الله أمر المؤمنين بما أمر به المرسلين",
   "az": "“Ey insanlar, həqiqətən, Uca Allah pakdır və yalnız pak olanları qəbul edər. Allah peyğəmbərlərə əmr etdiyini möminlərə də  əmr etmişdir",
   "en": "O people, indeed, Allah is good and does not accept except what is good. Indeed, Allah has commanded the believers with what he commanded the messengers",
   "ru": "О люди! Поистине, Всевышний Аллах — Благой, и Он не принимает ничего, кроме благого. И, поистине, Аллах повелел верующим то же, что повелел посланникам",
   "tr": "Allah Teâlâ temizdir ve ancak temiz olanı kabul eder. Allah Teâlâ peygamberlere emrettiğini Müminlere de emretti"
  },
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) rəvayət edilir ki, Allahın Rəsulu (sallallahu aleyhi və səlləm) belə demişdir: \"Həqiqətən, Uca Allah Pakdır və yalnız Pak olanları qəbul edər. Həqiqətən, Allah peyğəmbərlərə əmr etdiyini möminlərə də əmr etmişdir. Uca Allah buyurur: (Ey Peyğəmbərlər, təmiz və halal nemətlərdən yeyin və yaxşı işlər görün!). O, həmçinin, buyurur: (Ey iman gətirənlər! Sizə ruzi olaraq verdiyimiz təmiz və halal nemətlərdən yeyin). Sonra Peyğəmbər (sallallahu əleyhi va səlləm) uzun müddətli səfərə çıxmış, saçları dağınıq, üst-başı da toz-torpaq içində olan və bu halda əllərini göyə qaldırıb: “Ya Rəbb, ya Rəbb!” – deyə yalvaran birisini xatırlatdı. Peyğəmbər (sallallahu əleyhi va səlləm) davam edib belə dedi: Onun yediyi, haram, içdiyi haram, geydiyi haram və haramla qidalanmışdır. Beləsinin duası necə qəbul ola bilər?!\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Indeed, Allah is Good and accepts only what is good, and indeed Allah has ordered the believers with what He ordered the messengers; He Almighty says: {O messengers, eat from the lawful things and act righteously.} He Almighty also says: {O you who believe, eat of the good things We have provided for you.} Then, he mentioned a man who travels far away, with disheveled hair, covered with dust, and stretches his hands toward the sky (saying): 'O Lord, O Lord,' while his food is unlawful, his drink is unlawful, his clothing is unlawful, and he has been nourished by the unlawful. So, how could that be answered?\"",
   "ru": "От Абу Хурайры, да будет доволен им Аллах, передаётся, что посланник Аллаха, да благословит его Аллах и приветствует, сказал: “Поистине, Аллах — Благой, и Он не принимает ничего, кроме благого. И, поистине, Аллах повелел верующим то же, что Он велел посланникам. Так, Он сказал: \"О посланники! Вкушайте благое и совершайте праведные дела!\" (сура 23 «Верующие», аят 51). Он также сказал: \"О те, кто уверовал! Вкушайте дозволенные блага, которыми Мы наделили вас\" (сура 2 «Корова», аят 172). Затем Пророк, да благословит его Аллах и приветствует, упомянул о покрытом пылью человеке с растрёпанными волосами, который уже долго находится в пути и протягивает свои руки к небу, повторяя: “О Господь, о Господь!” — однако он ест запретное, и пьёт запретное, и одежду носит запретную, и вскормлен он был запретным, так как же может быть дан ему ответ [на мольбу]?!»",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Şüphesiz Allah Teâlâ temizdir, ancak temiz olanı kabul eder. Allah Teâlâ  Rasûllere emrettiğini Müminlere de emretti. Nitekim  Allah Teâlâ şöyle buyurdu: (Ey Rasûller! Helâl ve güzel olan şeylerden yiyin ve salih amel işleyin.\" (Müminûn Suresi: 51)» Yine buyurdu ki: (Ey iman edenler! Size verdiğimiz rızıkların temiz olanlarından yiyin.) (Bakara Suresi: 172) Sonra Rasûlullah -sallallahu aleyhi ve sellem-: Uzun bir yolculuğa çıkmış, saçı başı dağınık, toza toprağa bulanmış bir adamdan bahsetti. Bu kimse ellerini semaya kaldırarak: ‘Ey Rabbim! Ey Rabbim!’ diye dua eder. Halbuki yediği haram, içtiği haram, giydiği haram ve haramla beslenmiş; o halde bunun duası nasıl kabul edilsin?»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "كمال الله عزّ وجل في ذاته، وصفاته، وأفعاله، وأحكامه.",
    "الأمر بإخلاص العمل لله عز وجل، والمتابعة للنبي صلى الله عليه وسلم.",
    "استعمال ما يُشجِّع على العمل، حيث قال النبي صلى الله عليه وسلم: \"إِنَّ الله أَمَرَ المُؤمنينَ بِمَا أَمَرَ بِهِ المُرسَلِيْنَ\"، فإذا علم المؤمن أن هذا من مأمورات المرسلين فإنه يتقوَّى ويتشجّع على الامتثال.",
    "من موانع استجابة الدعاء أكل الحرام.",
    "من أسباب إجابة الدعاء خمسة أشياء: أحدها: إطالة السفر لما فيه من الانكسار الذي هو من أعظم أسباب الإجابة، الثاني: حالة الإضطرار، الثالث: مَدُّ اليدين إلى السماء، الرابع: الإلحاح على الله بتكرير ذكر ربوبيته، وهو من أعظم ما يُطلَب به إجابة الدعاء، الخامس: إطابة المأكل والمشرب.",
    "أكل الحلال الطيِّب من الأسباب المُعينة للعمل الصالح.",
    "قال القاضي: الطيب ضد الخبيث، فإذا وصف به تعالى أريد به أنه مُنزَّه عن النقائص مُقدَّس عن الآفات، وإذا وُصِف به العبد مطلقًا أريد به أنه المُتعرِّي عن رذائل الأخلاق وقبائح الأعمال والمتحلي بأضداد ذلك، وإذا وُصف به الأموال أريد به كونه حلالًا من خيار الأموال."
   ],
   "az": [
    "Uca Allahın zatında, sifətlərində, feillərində və hökmlərində kamilliyi.",
    "Əməlin ixlasla, yalnız Allah üçün və Peyğəmbərin (sallallahu aleyhi və səlləm) sünnəsinə müvafiq şəkildə edilməsinin əmr olunması.",
    "Dəvət edərkən Peyğəmbərin (sallallahu aleyhi və səlləm) hədisdə: \"Allah peyğəmbərlərə əmr etdiyini möminlərə də əmr etmişdir\" buyurduğu kimi, əmələ təşviq edən üslubdan istifadə etmək. Əgər mömin bunun peyğəmbərlərə əmr edilmiş şeylərdən biri olduğunu bilərsə, bu zaman o, əməl etməyə özündə qüvvət toplayar və tabe olmağa həvəslənər.",
    "Duanın qəbul olunmasına mane olan səbəblərdən biri də haram yeməkdir.",
    "Duanın qəbul olunması səbəbləri arasında beş şey vardır ki, onlardan birincisi: uzun müddətli məşəqqətli bir səfər səbəbi ilə yaranan, duanın qəbul edilməsinin ən əzəmətli səbəblərindən biri olan nəfsin sınmağı. İkincisi: zərurət halı. Üçüncüsü: İki əli səmaya qaldırmaq. Dördüncüsü: Uca Allahın rübubiyyətini təkrar-təkrar zikr edərək Ona israrla dua etmək. Bu, duaya cavab verilməsinin ən əzəmətli səbəblərindən biridir. Beşincisi: Halal olan şeylərdən yemək və içmək.",
    "Yemək-içməyin halal, təmiz olması saleh əməl işləməyə yardım edən səbəblərdən biridir.",
    "Qadi belə demişdir: Yaxşı sözü xəbis sözünün ziddidir. Əgər Uca Allah \"Yaxşı\" sözü ilə vəsf edilərsə bu, Onun nöqsanlardan və eyib sifətlərdən pak və uzaq olduğu anlamındadır. Əgər bir qul ümumilikdə \"Yaxşı\" sözü ilə vəsf olunarsa, bu, onun pis əxlaqlardan və çirkin əməllərdən uzaq olduğunu və bu xüsusiyyətlərin əksinə, gözəl əxlaq və yaxşı əməllərə sahib olduğu anlamındadır. Əgər mal-dövlət \"Yaxşı\" sözü ilə vəsf edilərsə bu, o mal-dövlətin halal və ən xeyirli mal-dövlət olduğu anlamındadır."
   ],
   "en": [
    "Allah Almighty is perfect in His essence, attributes, actions, and rulings.",
    "We are commanded to sincerely devote our deeds to Allah Almighty and to follow the Prophet (may Allah's peace and blessings be upon him).",
    "Using encouraging methods, as the Prophet (may Allah's peace and blessings be upon him) said: \"Indeed, Allah has commanded the believers with what he commanded the messengers.\" So, when the believer realizes that the messengers were commanded to do such things, he becomes motivated and encouraged to comply.",
    "Consuming what is unlawful is one of the reasons for not answering supplications.",
    "The means of answering supplications include five things: 1. Going on long journeys, given the state of despondency, which is one of the major reasons for having a supplication answered. 2. The state of dire need. 3. Stretching the hands toward the sky. 4. Invoking Allah persistently by mentioning His Lordship repeatedly, as it is one of the greatest means of seeking a response for supplications. 5. Eating and drinking what is lawful.",
    "Consuming that which is good and lawful is among the means that help one perform righteous deeds.",
    "Al-Qādi said: Good is the opposite of evil. When \"good\" is used to describe Allah Almighty, it means that He is exalted and extolled far above deficiencies and shortcomings. However, when \"good\" is used as a general description of the slave, it means that he is free of vices and evil deeds and possesses the opposite of that. When \"good,\" on the other hand, is used to describe properties, it means that such properties are lawful and of the best type."
   ],
   "ru": [
    "Совершенство Всемогущего и Великого Аллаха заключается в Его сущности, качествах, деяниях и предписаниях.",
    "Повеление совершать деяния искренне ради Всемогущего и Великого Аллаха и следовать примеру Пророка, да благословит его Аллах и приветствует.",
    "Использование того, что побуждает к действию: Пророк, да благословит его Аллах и приветствует, сказал: \"Воистину, Аллах повелел верующим то же, что повелел посланникам\". И когда верующий осознаёт, что это относится к числу повелений, обращённых к посланникам, он тем самым укрепляется и обретает решимость в исполнении (предписаний).",
    "Одним из препятствий для принятия мольбы является потребление запретного (харам).",
    "Причинами принятия мольбы являются пять вещей: Первая — продолжительное путешествие, ибо оно сопровождается смирением, что относится к величайшим причинам принятия мольбы. Вторая — состояние крайней нужды и необходимости. Третья — поднятие рук к небу. Четвёртая — настойчивое обращение к Аллаху с повторяющимся упоминанием Его господства, что является одним из величайших средств для принятия мольбы. Пятая — употребление дозволенной пищи и питья.",
    "Потребление дозволенного и чистого является одним из факторов, способствующих совершению праведных деяний.",
    "Аль-Кади [‘Ияд] сказал: «Слово «благой» (الطيب) противоположно слову «скверный» (الخبيث). Если этот эпитет относится ко Всевышнему, то он означает, что Аллах свободен и пречист от всяких недостатков и пороков. Если он в общем описывает человека, то указывает на его удалённость от дурных нравов и скверных поступков, а также украшенность противоположными качествами. Если же он описывает имущество, то имеется в виду его дозволенность и отборность»."
   ],
   "tr": [
    "Allah -Azze ve Celle- zatında, sıfatlarında, fiillerinde ve hükümlerinde kamildir.",
    "Amelin samimi bir şekilde Allah -Azze ve Celle-'nin rızasını kazanmak ve Peygamber -sallallahu aleyhi ve sellem-'e uymak için yapılması emredilmiştir.",
    "İbadet ve salih amelleri teşvik eden şeylerin kullanılması: Peygamber -sallallahu aleyhi ve sellem- şöyle buyurmuştur: Yüce Allah, peygamberlerine emrettiği şeyleri Müminlere de emretmiştir. Eğer bir Mümin bunun peygamberlere emredilen şeylerden olduğunu bilirse, emirleri yerine getirip, onlara uyma hususunda kendinde güç bulur ve cesaretlenir.",
    "Duanın kabulüne engel olan şeylerden biri de haram yemektir.",
    "Duanın kabul edilmesinin beş sebebi vardır: Birincisi: Uzun yolculuk yapılması; çünkü bu, kulda tevazu ve kırılganlık hâli meydana getirir ve duanın kabulü için en büyük vesilelerden biridir. İkincisi: Zaruret hâli (muhtaç ve çaresiz durumda olmak). Üçüncüsü: Ellerinin semaya kaldırılması. Dördüncüsü: Allah’a ısrarla dua etmek ve O’nun rububiyetini sürekli zikredilmesi; bu, duanın kabulü için en önemli yollardan biridir. Beşincisi: Yiyeceğin ve içeceğin helal olması.",
    "Helal ve temiz yemek, salih amel işlemeye yardımcı olan vesilelerden biridir.",
    "Kâdî şöyle demiştir: ‘Et-Tayyib’ (temiz, iyi) kelimesi, kötü ve pis olanın zıddıdır. Allah Teâlâ için bu kullanılırsa; O’nun eksikliklerden münezzeh ve kendisine herhangi bir şeyin zarar vermesinden uzak olduğu kastedilir. Eğer bir kul bu sıfatla nitelendirilirse, bununla kastedilen, ahlaki kusurlardan ve kötü işlerden arınmış, bunların zıddı olan güzelliklerle donanmış olmasıdır. Eğer mal ve mülk bu sıfatla nitelendirilirse, bununla kastedilen helâl ve en iyi mallardan olmasıdır."
   ]
  }
 },
 "11": {
  "title": {
   "ar": "دع ما يريبك إلى ما لا يريبك",
   "az": "Sənə şübhə verən şeyi, şübhə verməyən şeylə dəyiş",
   "en": "Leave what you doubt for what you do not doubt",
   "ru": "Оставь то, что внушает тебе сомнения, и обратись к тому, что сомнений у тебя не вызывает",
   "tr": "Sana şüphe veren şeyi bırak, şüphe vermeyene bak"
  },
  "text": {
   "az": "Rəsulullahın (sallallahu aleyhi və səlləm) reyhan qoxulu nəvəsi Əbu Muhəmməd Həsən ibn Əli ibn Əbu Talib (Allah onların hər ikisindən razı olsun) demişdir: Mən Rəsulullahın (sallallahu aleyhi və səlləm) belə buyurduğunu yadda saxlamışam: \"Sənə şübhə verən şeyi, şübhə verməyən şeylə dəyiş\".",
   "en": "Abu Muhammad al-Hasan ibn ‘Ali ibn Abi Tālib—the grandson of the Messenger of Allah (ﷺ) and his beloved— reported: I memorized from the words of the Messenger of Allah (ﷺ): \"Leave what you doubt for what you do not doubt.\"",
   "ru": "Абу Мухаммад аль-Хасан ибн ‘Али ибн Абу Талиб, да будет доволен Аллах им и его отцом, внук Посланника Аллаха, да благословит его Аллах и приветствует, и его благоуханный цветок (базилик), передал: «Я запомнил, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Оставь то, что внушает тебе сомнения, и обратись к тому, что сомнений у тебя не вызывает».",
   "tr": "Ebû Muhammed el-Hasen b. Ali b. Ebî Tâlib Rasûlullah -sallallahu aleyhi ve sellem-'in çok sevdiği torunu şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem-'den şöyle buyurduğunu ezberledim: «Sana şüphe veren şeyi bırak, şüphe vermeyene bak.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "على المسلم بناء أموره على اليقين وترك المشكوك فيه، وأن يكون في دينه على بصيرة.",
    "النهي عن الوقوع في الشبهات.",
    "إذا أردتَ الطمأنينةَ والاستراحة فاترك المشكوك فيه واطرحه جانبًا.",
    "رحمة الله بعباده إذ أمرَهم بما فيه راحة النفس والبال ونهاهم عمّا فيه قَلَقٌ وحَيْرة."
   ],
   "az": [
    "Müsəlman öz işlərini yəqinlik üzərində qurmalı, şübhəli olan şeyləri tərk etməli və dinində bəsirətli olmalıdır.",
    "Şübhəli şeylərə düşməyin qadağan olunması.",
    "Əgər arxayınlıq və rahatlıq istəyirsənsə, şübhə etdiyin şeyi tərk et və onu bir kənara qoy.",
    "Allahın qullarına olan rəhməti. Belə ki, Uca Allah onlara nəfsə və ağıla rahatlıq gətirən işləri əmr etmiş, onları narahatlıq və çaşqınlıqa salan şeylərdən isə çəkindirmişdir."
   ],
   "en": [
    "A Muslim should set up his affairs upon certainty and leave whatever is doubtful and should be insightful regarding his religion.",
    "The prohibition of falling into suspicious matters.",
    "If you are seeking tranquility and comfort, then abandon what is doubtful and leave it aside.",
    "Allah is Merciful to His slaves, as He has commanded them with what brings comfort to the soul and mind and has forbidden them from what causes anxiety and confusion."
   ],
   "ru": [
    "Мусульманину надлежит основывать свои дела на уверенности и оставлять то, что вызывает сомнения, стремясь к ясности и осознанности в своей религии.",
    "Запрет на совершение деяний, вызывающих сомнения (шубухат).",
    "Если ты хочешь обрести спокойствие и умиротворение, оставь всё сомнительное и отбрось его в сторону.",
    "Милость Аллаха по отношению к Своим рабам проявляется в том, что Он повелел им то, что приносит душевный покой и умиротворение, и запретил им то, что вызывает тревогу и смятение."
   ],
   "tr": [
    "Müslüman, işlerini yakîn (kesin bilgi) üzerine kurmalı, şüpheli olanı terk etmeli ve dininde basiret sahibi olmalıdır.",
    "Şüpheli şeylere düşmek sakındırılmıştır.",
    "Eğer huzur ve gönül rahatlığı istiyorsan, şüpheli olanı bırak ve onu bir kenara at.",
    "Allah'ın kullarına rahmeti, onlara gönül ve akıl huzuru veren şeyleri emretmesi ve onları kaygı ve şaşkınlık veren şeyleri yapmaktan nehyetmesidir."
   ]
  }
 },
 "12": {
  "title": {
   "ar": "من حسن إسلام المرء تركه ما لا يعنيه",
   "az": "Kişinin, özünə aid olmayan şeyi tərk etməsi, onun İslamının gözəlliyindəndir",
   "en": "Part of a person's excellence in Islam is his leaving what does not concern him",
   "ru": "“Признак хорошего исповедания Ислама человеком — оставление им того, что его не касается”",
   "tr": "Kişinin kendisini ilgilendirmeyen şeyleri terk etmesi iyi bir Müslüman olmasının alametlerindendir"
  },
  "text": {
   "az": "Əbu Hureyra (Allah ondan razı olsun) rəvayət edir ki, Allah Rəsulu (sallallahu əleyhi va səlləm) belə demişdir: \"Kişinin, özünə aid olmayan şeyi tərk etməsi, onun İslamının gözəlliyindəndir\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (ﷺ) said: \"Part of a person's excellence in Islam is his leaving what does not concern him.\"",
   "ru": "Абу Хурайра, да будет доволен им Аллах, передал: «Посланник Аллаха, да благословит его Аллах и приветствует, сказал: “Признак хорошего исповедания Ислама человеком — оставление им того, что его не касается”»",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Kişinin kendisini ilgilendirmeyen şeyleri terk etmesi iyi bir Müslüman olmasının alametlerindendir.»"
  },
  "grade": {
   "ar": "قال النووي: حديث حسن",
   "az": "[قال النووي: حديث حسن]",
   "en": "[An-Nawawi said: It is a Hasan (sound) Hadīth]",
   "ru": "[Ан-Навави сказал: «Это — хороший хадис»]",
   "tr": "[Nevevî şöyle demiştir: Hasen bir hadistir]"
  },
  "benefits": {
   "ar": [
    "الناس يتفاوتون في الإسلام، وأنه يزداد حسنًا ببعض الأعمال.",
    "ترك اللغو والفضول من الأقول والأفعال دليل على كمال إسلام المرء.",
    "الحث على الاشتغال فيما يعني المرءَ من شؤون دِينه ودنياه، فإذا كان مِن حُسن إسلام المرء تركه ما لا يعنيه، فمِن حُسنه إذًا اشتغالُه فيما يعنيه.",
    "قال ابن القيم رحمه الله : وقد جمع النبي صلى الله عليه وسلم الورع كله في كلمة واحدة، فقال: «من حسن إسلام المرء: تركُه ما لا يعنيه»، فهذا يعم الترك لما لا يعني: من الكلام، والنظر، والاستماع، والبطش، والمشي، والفكر، وسائر الحركات الظاهرة والباطنة، فهذه كلمة شافية في الورع.",
    "قال ابن رجب: هذا الحديث أصل من أصول الأدب.",
    "الحث على طلب العلم؛ لأن به بعرف الإنسان ما يعنيه مما لا يعنيه.",
    "الأمر بالمعروف والنهي عن المنكر والنصيحة مما تعني الإنسان؛ لأنه مأمور بها.",
    "يدخل في عموم معنى الحديث: الابتعاد عما لا يعني مما حرم الله عزوجل وما كرهه النبي صلى الله عليه وسلم، وكذلك ما لا يحتاج إليه من أمور أخروية كحقائق الغيب وتفاصيل الحكم في الخلق والأمر، ومنها السؤال والبحث عن مسائل مقدرة ومفترضة لم تقع، أو لا تكاد تقع، أو لا يتصور وقوعها."
   ],
   "az": [
    "İnsanlar İslamda fərqli səviyyələrdədirlər və o bəzi əməllərlə daha da gözəlləşir.",
    "Lağlağı və artıq söz və hərəkətlərdən uzaq durmaq, insanın İslamının kamilliyinin göstəricisidir.",
    "İnsanı, dininə və dünyasına aid olan işlərlə məşğul olmasına  təşviq etmək. Əgər insanın İslamının gözəlliyindən biri, ona aid olmayan şeyləri tərk etməsidirsə, deməli onun İslamının gözəlliyindən biri də, ona aidiyyəti olan şeylərlə məşğul olmasıdır.",
    "İbn Qayyim (Allah ona rəhmət etsin) belə demişdir: “Peyğəmbər (sallallahu əleyhi va səlləm) bütün təqva anlayışını bir cümlədə cəmləmişdir və bu cür demişdir: \"Kişinin, özünə aid olmayan şeyləri tərk etməsi, onun İslamının gözəlliyindəndir\". Bu ifadə, insana aidiyyəti olmayan hər şeyin: istər söz, baxış, dinləmə, toxunma, yerimə, düşüncə, istərsə də digər zahiri və batini hərəkətlərin tərkini əhatə edir. Bu, təqva haqqında kifayət edən bir kəlamdır”.",
    "İbn Rəcəb belə demişdir: Bu hədis ədəb qaydalarının əsaslarından bir əsasdır.",
    "Elm öyrənməyə təşviq etmək. Çünki insan məhz elm vasitəsilə, nəyin ona aid olduğunu və nəyin ona aid olmadığını ayırd edə bilir.",
    "Yaxşılığı əmr etmək, pislikdən çəkindirmək və nəsihət vermək insana aid olan işlərdəndir. Çünki o, bu şeylərlə əmr olunmuşdur.",
    "Hədisin ümumi mənasına aşağıdakılar da daxildir: Uca Allahın haram buyurduğu və Peyğəmbərin (sallallahu əleyhi va səlləm) bəyənmədiyi — insana aid olmayan — işlərdən uzaq durmaq. Həmçinin insanın ehtiyac duymadığı axirət məsələləri, məsələn: qeyb aləminin həqiqətləri və yaradılışda və ilahi hökmdəki təfərrüatlar kimi şeylər də bu qəbildəndir. Eləcə də hələ baş verməmiş, çox nadir hallarda baş verə biləcək və ya heç vaxt baş verməsi mümkün olmayan ehtimal və fərziyyəvi məsələləri soruşmaq və müzakirə etmək bu hədisin əhatə dairəsinə daxildir."
   ],
   "en": [
    "People are of varying degrees in terms of their Islam, and it grows more excellent through some deeds.",
    "Abandonment of idle and intrusive talk and action is a sign of the excellence of a person's Islam.",
    "We are urged to preoccupy ourselves with religious and worldly matters that concern us. If it is part of the excellence of a person's Islam that he leaves what does not concern him, it is also part of its excellence that he gets preoccupied with what concerns him.",
    "Ibn al-Qayyim (may Allah have mercy upon him) said: The Prophet (ﷺ) summarized Wara‘ (piety/caution) in one sentence, saying: \"Part of a person’s excellence in Islam is his leaving what does not concern him.\" This includes abandonment of what does not concern a person, like certain speech, looking, listening, striking, walking, thinking, and other movements, inward and outward. This is a sufficient and adequate statement on Wara‘.",
    "Ibn Rajab said: This Hadīth is a fundamental principle of good manners.",
    "We are urged to seek knowledge, for this is the means by which a person knows what concerns him and what does not.",
    "Enjoining good and forbidding evil and rendering advice are among the things that should concern a person, for he is required to do them.",
    "It falls under the general meaning of this Hadīth that we should keep away from what does not concern us among the things prohibited by Allah Almighty and disliked by the Prophet (ﷺ), and also those needless matters related to the Hereafter, like the facts of the unseen, and the details of the judgment among the creation; this also includes asking and searching about supposed issues that have not occurred, are unlikely to occur, or their occurrence is inconceivable."
   ],
   "ru": [
    "Люди различаются по степени своего ислама, и их исповедание ислама улучшается за счёт некоторых благих дел.",
    "Оставление пустых и излишних слов и действий — признак совершенства исповедания ислама человеком.",
    "В этом хадисе содержится побуждение заниматься тем, что действительно касается человека — как в религиозных, так и в мирских делах. Если к хорошему исповеданию ислама человеком относится отказ от того, что его не касается, то верно и противоположное: к хорошему исповеданию ислама относится занятие тем, что непосредственно касается человека.",
    "Ибн аль-Кайим, да помилует его Аллах, сказал: «Пророк, да благословит его Аллах и приветствует, собрал всю благочестивую осмотрительность (аль-уара'а) в одной фразе: “Признак хорошего исповедания ислама человеком — оставление им того, что его не касается”. Это охватывает оставление всего, что не касается человека: слов, мнений (или - взглядов т.е. лицезрения - Прим. Ред.), слушания, хватания руками, хождения, размышлений и всех остальных внешних и внутренних движений. Это исчерпывающая формулировка сути благочестивой осмотрительности».",
    "Ибн Раджаб сказал: «Этот хадис — один из важнейших принципов, лежащих в основе благопристойности (аль-адаб)».",
    "В хадисе содержится побуждение к поиску и изучению религиозных знаний, так как с их помощью человек отличает то, что его касается, от того, что его не касается.",
    "Побуждение к одобряемому и запрещение порицаемого, а также наставление на путь истины (чистосердечное отношение), входят в число того, что касается человека, потому что это возложено на него.",
    "В общий смысл данного хадиса также входит: избегать того, что не касается человека из числа запрещённого Аллахом, Свят Он и Велик, и порицаемого пророком, мир ему и благословение Аллаха, а также излишних вопросов [не приносящих пользы] особенно касающихся Последней жизни: как истинная суть сокровенного (аль-'гайб), подробностей мудрости в устройстве мироздания и [в Божьих] приказах, а также вопрос и поиск гипотетических ситуаций, которые не произошли, едва ли произойдут или вообще невозможны."
   ],
   "tr": [
    "İslam'da insanlar dereceleri bakımından farklılık arz ederler, bazı amellerle imanında güzel bir artış olur.",
    "Gereksiz boş söz ve davranışları terk etmek, kişinin İslamının kemâline delildir.",
    "Kişinin din ve dünya işlerinden kendisini ilgilendiren şeylerle meşgul olması teşvik edilmiştir. Bir kimsenin kendisini ilgilendirmeyen şeyleri terk etmesi iyi bir Müslüman olduğunun göstergesi ise, kendisini ilgilendiren şeylerle meşgul olması da iyiliğindendir.",
    "İbnü'l Kayyim -rahimehullah- şöyle demiştir: Nebî -sallallahu aleyhi ve sellem- takvanın bütününü tek bir sözle özetlemiştir: «Kişinin kendisini ilgilendirmeyen şeyleri terk etmesi iyi bir Müslüman olmasının alametlerindendir.» Bu, kendisini ilgilendirmeyen hususlarda; konuşmak, bakmak, dinlemek, vurmak, yürümek, düşünmek ve diğer gizli ve açık tüm davranışları terk etmeyi de kapsar. Bu, takva hakkında kapsamlı bir ifadedir.",
    "İbn Recep şöyle demiştir: Bu hadis, güzel ahlakın temel bir ilkesidir.",
    "İnsanın kendisini ilgilendiren ile ilgilendirmeyeni ayırt etmesi ilimle mümkün olduğundan, ilim talebine teşvik edilmiştir.",
    "İyiliği emretmek, kötülükten sakındırmak, nasihatte bulunmak insanları ilgilendiren şeylerdir; çünkü insan bunları yapmakla emrolunmuştur.",
    "Allah -Azze ve Celle-’nin haram kıldığı ve Nebî -sallallahu aleyhi ve sellem-'in hoş görmediği şeylerden uzak durmak da hadisin  genel kapsamına girmektedir. Aynı şekilde âhiretle ilgili olup ihtiyaç duyulmayan konular da buna girmektedir; gaybın hakikatleri, yaratılış ve emir hususlarındaki tafsilatlar gibi. Buna ayrıca, gerçekleşmemiş veya gerçekleşmesi muhtemel olmayan yahut gerçekleşmesi tasavvur edilemeyecek farazî meseleler hakkında soru sormak ve araştırmak da dâhildir."
   ]
  }
 },
 "13": {
  "title": {
   "ar": "لا يؤمن أحدكم، حتى يحب لأخيه ما يحب لنفسه",
   "az": "Sizlərdən biriniz özü üçün istədiyini qardaşına istəmədikcə (kamil) iman gətirmiş olmaz",
   "en": "None of you believes until he loves for his brother what he loves for himself",
   "ru": "Не уверует никто из вас [по-настоящему], пока не станет желать своему брату [по вере] того же, чего желает он самому себе",
   "tr": "Sizden biriniz kendisi için istediği şeyi din kardeşi için de istemedikçe (kâmil manada) iman etmiş olmaz"
  },
  "text": {
   "az": "Rəsulullahın (salləllahu aleyhi va səlləm) xidmətçisi olan Əbu Həmzə Ənəs ibn Malik (Allah ondan razı olsun) rəvayət edir ki, Peyğəmbər (salləllahu aleyhi va səlləm) belə buyurmuşdur: \"Sizlərdən biriniz özü üçün istədiyini qardaşına istəmədikcə (kamil) iman gətirmiş olmaz\".",
   "en": "Abu Hamzah Anas ibn Mālik (may Allah be pleased with him)—the servant of the Messenger of Allah (ﷺ)—reported that the Prophet (ﷺ) said: \"None of you believes until he loves for his brother what he loves for himself.\"",
   "ru": "Слуга Посланника Аллаха, да благословит его Аллах и приветствует, Абу Хамза Анас ибн Малик, да будет доволен им Аллах, передал, что Пророк, да благословит его Аллах и приветствует, сказал: «Не уверует никто из вас [по-настоящему], пока не станет желать своему брату [по вере] того же, чего желает он самому себе».",
   "tr": "Rasûlullah -sallallahu aleyhi ve sellem-'in hizmetçisi Ebû Hamza Enes b. Mâlik -radıyallahu anh-'dan rivayet edildiğine göre, Nebî -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Sizden biriniz kendisi için istediği şeyi din kardeşi için de istemedikçe (kâmil manada) iman etmiş olmaz.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "وجوب محبة المرء لأخيه ما يحبُّ لنفسه؛ لأن نفي الإيمان عمن لا يحب لأخيه ما يحب لنفسه يدل على وجوب ذلك.",
    "الأُخوّة في الله فوق أخوّة النسب، فحقُّها أوجب.",
    "تحريم كل ما ينافي هذه المحبة من الأقوال والأفعال كالغش والغيبة والحسد والعدوان على نفس المسلم أو ماله أو عرضه.",
    "استخدام بعض الألفاظ المحفِّزة على الفعل؛ لقوله \"لأخيه\".",
    "قال الكِرْماني رحمه الله: ومن الإيمان أيضًا أنْ يُبغِضَ لأخيه ما يبغض لنفسه من الشر، ولم يذكره؛ لأنَّ حب الشيء مستلزم لبغض نقيضه، فترك التنصيص عليه اكتفاء."
   ],
   "az": [
    "İnsanın özü üçün sevdiyini qardaşı üçün də sevməsinin vacibliyi. Çünki özü üçün sevdiyini qardaşı üçün sevməyən bir kəsdən imanın inkar olunması bunun vacibliyinə dəlalət edir.",
    "Allah üçün olan qardaşlıq nəsil (qan) qardaşlığından üstündür, ona görə də onun haqqı daha vacibdir.",
    "Aldatma, qeybət, həsəd, müsəlmanın özünə, malına və namusuna təcavüz kimi sevgiyə zidd olan bütün söz və hərəkətlərin haram olması.",
    "(İnsanı) həvəsləndirəcək - \"Qardaşına” sözü kimi bəzi sözlərdən istifadə etmək.",
    "Əl-Kirmani - rahiməhullah - demişdir: “Özünün sevmədiyi şərri qardaşı üçün də sevməməyi imandandır və o, bunu qeyd etməmişdir. Çünki bir şeyi sevmək onun əksinə nifrət etməyi zəruri edir, ona görə də (qeyd olunanlarla) kifayətlənərək bunu deməmişdir\"."
   ],
   "en": [
    "It is obligatory for a person to love for his brother what he loves for himself, as the negation of Imān from someone who does not love for his brother what he loves for himself indicates the obligation of doing that.",
    "The bond of brotherhood for the sake of Allah is superior to biological brotherhood, and so its right is more worthy of fulfillment.",
    "Anything that contradicts this love is prohibited, including words and deeds like cheating, backbiting, envy, and transgression against the life, property, or honor of a Muslim.",
    "We should use some words of motivation, as he said: \"for his brother\".",
    "Al-Kirmāni (may Allah have mercy upon him) said: It is also part of Imān that a person should dislike bad things for his brother as he dislikes them for himself. He did not mention it because the love of something entails dislike for its opposite. So, this was needless to say."
   ],
   "ru": [
    "Обязанность человека желать своему брату по вере того же, чего он желает самому себе, поскольку упоминание об отсутствии веры у того, кто не желает брату по вере того же, чего желает себе, указывает на обязательность этого.",
    "Братство по вере важнее кровного братства, и обязанности, которые оно налагает на человека, весомее.",
    "Запрет всего, что противоречит этому пожеланию единоверцу того же, чего желаешь себе, будь то слова, или действия (например обман, злословие, зависть, покушение на жизнь, имущество и честь мусульманина).",
    "Использование некоторых фраз, побуждающих к действию, в частности слова: «своему брату».",
    "Аль-Кирмани (да помилует его Аллах) сказал: «К проявлениям веры относится также то, что он должен не желать брату своему того же, чего он не желает самому себе. Об этом не упоминается потому, что желание чего-то и так подразумевает нежелание противоположного ему, поэтому об этом не говорится отдельно, ибо тут достаточно сказанного»."
   ],
   "tr": [
    "Bir kimsenin, kendisi için sevdiği şeyi kardeşi için de sevmesinin farz oluşu ifade edilmiştir. Çünkü kardeşi için sevmediğinde imanın nefyedilmesi, bunun farz olduğuna delalet eder.",
    "Allah için kardeşlik, soy kardeşliğinden daha üstündür. Bundan dolayı bu kardeşliğin hakkı daha önce gelir.",
    "Hile yapmak, gıybet etmek, haset etmek; Müslümanın canına, malına, namusuna düşmanca göz dikmek gibi bu sevgiye aykırı her türlü söz ve eylem haramdır.",
    "Sevgiyi fiile dökmeyi teşvik eden \"Kardeşi için\" gibi bazı kelimeler kullanılmıştır.",
    "Kirmânî -rahimehullah- şöyle demiştir: “Kişinin, kendisi için hoşlanmadığı bir kötülüğü kardeşi için de istememesi imanın bir parçasıdır. Ancak bunu açıkça belirtmemiştir; çünkü bir şeyi sevmek, onun zıddını sevmemeyi gerektirir. Bu nedenle, bunu açıkça ifade etmeye gerek duymamıştır.”"
   ]
  }
 },
 "14": {
  "title": {
   "ar": "لا يحل دم امرئ مسلم إلا بإحدى ثلاث",
   "en": "The blood of a Muslim is inviolable except by one of three",
   "ru": "Кровь мусульманина является недозволенной, кроме как в трёх случаях",
   "tr": "Bir Müslümanın kanı ancak üç sebepten biriyle helâl olur"
  },
  "text": {
   "en": "Ibn Mas‘ūd (may Allah be pleased with him) reported: The Messenger of Allah (ﷺ) said: \"The blood of a Muslim is inviolable except by one of three: adultery of a married person, a life for a life (homicide), and abandoning Islam and separating from the Islamic body.''",
   "ru": "От Ибн Мас‘уда, да будет доволен им Аллах, передается, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Кровь мусульманина является недозволенной, кроме как в трёх случаях: наказание прелюбодея, совершившего это, будучи женатым или состоявшим в браке; убийство за убийство; и казнь вероотступника, оставившего свою религию и покинувшего мусульманскую общину».",
   "tr": "İbni Mes'ûd -radıyallahu anh-'dan rivayet edildiğine göre, o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Bir Müslümanın kanı ancak üç sebepten biriyle helâl olur: Zina eden evli bir insan, cana karşılık can (kısas) ve dinini terk edip cemaatten ayrılan kimse.»"
  },
  "grade": {
   "ar": "صحيح",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "تحريم فعل هذه الخصال الثلاث، وأن من فعل واحدة منها استحق عقوبة القتل: إما كفرًا، وهو المرتد عن الإسلام، وإما حدًّا، وهما: الثيب الزاني، والقاتل عمدًا.",
    "وجوب حفظ الأعراض ونقائها.",
    "وجوب احترام المسلم، وأنه معصوم الدم.",
    "الحث على التزام جماعة المسلمين وعدم مفارقتهم.",
    "حسن تعليم النبي صلى الله عليه وسلم حيث يَرِدُ كلامُه أحيانًا بالتقسيم؛ لأن التقسيم يحصر المسائل ويجمعها وهو أسرع حفظًا.",
    "شرع الله الحدودَ؛ لردع الجناة، ولحماية المجتمع ووقايتِه من الجرائم.",
    "تطبيق هذه الحدود هو من اختصاص ولي الأمر.",
    "أسباب القتل أكثر من ثلاثة، ولكنها لا تخرج عنها، قال ابن العربي المالكي: ولا تخرج عن هذه الثلاثة بحال، فإنَّ مَن سَحَرَ أو سب نبيَّ الله كفر، فهو داخل في التارك لدينه."
   ],
   "en": [
    "It is prohibited to do any of these three things. He who commits any of them deserves the death penalty, either for Kufr (disbelief), which applies to apostates from Islam, or as a legal punishment, which applies in the cases of a married adulterer and an intentional murderer.",
    "It is obligatory to safeguard our honor and keep it untainted.",
    "The Hadīth indicates that it is obligatory to respect Muslims and that their blood is inviolable.",
    "We are urged to stick to the Muslim community and not to separate from it.",
    "The excellence of the Prophet's method of teaching (ﷺ) as his speech is sometimes divided into points, such that the issues are listed and combined. This is quicker to memorize.",
    "Allah legislated legal punishments to deter criminals, protect society, and preserve it from crimes.",
    "Implementation of the legal punishments lies within the authority of the ruler.",
    "The causes that warrant killing are more than three, but they do not fall outside these categories. Ibn al-‘Arabi al-Māliki said: They never go beyond these three under any circumstance; for whoever practices sorcery or insults a Prophet of Allah has committed disbelief, and thus falls under the category of the one who has abandoned his religion."
   ],
   "ru": [
    "Запрет на совершение этих трёх деяний, и тот, кто совершит одно из них, заслуживает наказания в виде казни: либо за неверие — как вероотступник, оставивший ислам, либо в качестве установленного шариатом наказания — как женатый прелюбодей или тот, кто умышленно лишил жизни другого человека.",
    "Обязанность оберегать и очищать свою честь.",
    "Обязанность почитать мусульманина, и пояснение того, что его кровь неприкосновенна.",
    "Побуждение придерживаться общины мусульман и не отделяться от неё.",
    "Прекрасный метод наставления Пророка, да благословит его Аллах и приветствует, заключается в том, что его слова нередко излагаются в форме классификации и разграничения, ведь такой способ охватывает и упорядочивает темы, а также способствует их более быстрому запоминанию.",
    "Аллах установил наказания, дабы удерживать преступников от злодеяний и оберегать общество, защищая его от преступлений и порока.",
    "Приведение этих наказаний в исполнение относится к исключительной компетенции правителя.",
    "Причин для применения смертной казни больше трёх, однако все они сводятся к этим трём. Ибн аль-Араби аль-Малики сказал: «Они ни при каких обстоятельствах не выходят за пределы этих трёх, ведь тот, кто занимается колдовством или поносит пророка Аллаха, становится неверным, а значит, входит в число оставивших свою религию»."
   ],
   "tr": [
    "Bu üç fiilin haram kılındığı ve bunlardan herhangi birini işleyen kimsenin öldürülme cezasını hak ettiği açıklanmıştır: Bu ceza ya küfür sebebiyledir ki bu, İslâm’dan dönen (mürted) kimse için söz konusudur; ya da had cezası sebebiyledir ki bunlar da iki kişidir: Evli olduğu hâlde zina eden kimse ve kasten adam öldüren kimsedir.",
    "Namusun korunup temiz kalmasının gerekli olduğu ifade edilmiştir.",
    "Müslümana ihtiram etmek farzdır ve canı korunmuştur.",
    "Müslüman topluluğuna bağlılık ve ondan ayrılmamak teşvik edilmiştir.",
    "Nebi -sallallahu aleyhi ve sellem-'in güzel ve etkili öğretim yöntemi: Zira onun sözleri bazen bölümlere ayırma şeklinde gelir. Çünkü bu, meseleleri sınırlar ve bir araya toplar; ayrıca ezberlenmesi daha kolaydır.",
    "Allah Teâlâ, suçluları caydırmak ve toplumu koruyup suçlardan muhafaza etmek için had cezalarını meşru kılmıştır.",
    "Bu had cezalarının uygulanması yöneticinin sorumluluğundadır.",
    "Öldürmeyi gerektiren sebepler üçten fazladır; ancak sonuçta bu üç başlığın dışına çıkmaz. İbnu'l-Arabî el-Mâlikî şöyle demiştir: Hiçbir hâlde bu üç durumun dışına çıkmaz. Çünkü kim sihir yapar ya da Allah’ın bir peygamberine söverse küfre girmiş olur; dolayısıyla dinini terk eden kimse kapsamına girer."
   ]
  }
 },
 "15": {
  "title": {
   "ar": "من كان يؤمن بالله واليوم الآخر فليقل خيرا أو ليصمت",
   "az": "Allaha və axirət gününə iman gətirən, ya xeyir söyləsin, ya da sussun",
   "en": "Whoever believes in Allah and the Last Day should say what is good or keep silent",
   "ru": "Тот, кто верует в Аллаха и в Последний День, пусть говорит благое или молчит",
   "tr": "Allah’a ve ahiret gününe iman eden kişi ya hayır söylesin ya da sussun"
  },
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) belə dediyi rəvayət edilir: \"Allaha və axirət gününə iman gətirən, ya xeyir söyləsin, ya da sussun, Allaha və axirət gününə iman gətirən qonşusuna yaxşılıq etsin, kim Allaha və axirət gününə iman gətirirsə, qonağına qarşı səxavətli və əliaçıq olsun\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Whoever believes in Allah and the Last Day should say what is good or keep silent. Whoever believes in Allah and the Last Day should honor his neighbor. Whoever believes in Allah and the Last Day should honor his guest.\"",
   "ru": "От Абу Хурайры (да будет доволен им Аллах) передаётся, что Посланник Аллаха (да благословит его Аллах и приветствует) сказал: «Тот, кто верует в Аллаха и в Последний День, пусть говорит благое или молчит! Тот, кто верует в Аллаха и в Последний День, пусть проявляет почтение к своему соседу! Тот, кто верует в Аллаха и в Последний День, пусть проявляет почтение к своему гостю!».",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Allah’a ve ahiret gününe iman eden kişi ya hayır söylesin ya da sussun. Allah’a ve ahiret gününe iman eden kişi komşusuna ikramda bulunsun. Allah’a ve ahiret gününe iman eden kişi misafirine ikramda bulunsun.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الإيمان بالله واليوم الآخر أَصْلٌ لكلِّ خير، ويَبعث على فعل الخير.",
    "التحذير من آفات اللسان.",
    "دين الإسلام دين الأُلفة والكرم.",
    "هذه الخصال من شُعَب الإيمان ومن الآداب المحمودة.",
    "كثرة الكلام قد تَجُرُّ إلى المكروه أو المحرَّم، والسلامة في عدم الكلام إلا في الخير."
   ],
   "az": [
    "Allaha və axirət gününə iman etmək bütün xeyirlərin əsasıdir, iman xeyir işlər görməyə həvəsləndirir.",
    "Dilin bəlalarından çəkindirmək.",
    "İslam dini ülfət, birlik və səxavət dinidir.",
    "Bu xüsusiyyətlər imanın şaxələrindən və tərifəlayiq ədəblərdəndir.",
    "Çox danışmaq bəzən bəyənilməyənə və ya haram sözə gətirib çıxara bilər, salamatlıq yalnız xeyir söyləməkdədir."
   ],
   "en": [
    "Belief in Allah and the Last Day is the basis of all goodness, prompting people to do good.",
    "The Hadīth warns against the bad use of the tongue.",
    "Islam is a religion of cordiality and generosity.",
    "These traits fall under the branches of faith and belong to sublime ethics.",
    "Speaking a lot may lead one to what is disliked or prohibited. Safety lies in keeping silent unless one says something good."
   ],
   "ru": [
    "Вера в Аллаха и Судный день - основа всякого блага и побуждение к совершению благодеяний.",
    "Предостережение от бед, к которым приводит язык.",
    "Религия Ислам - это религия доброты и щедрости.",
    "Эти качества являются ответвлениями веры и относятся к числу похвальных нравов.",
    "Многословие может привести к нежелательным или запретным последствиям, а благополучие заключается в отсутствии речи, кроме как о благом."
   ],
   "tr": [
    "Allah'a ve ahiret gününe iman etmek bütün hayırların aslıdır ve insanı hayırlar işlemeye teşvik eder.",
    "Dilin başa bela olmasından sakındırılmıştır.",
    "İslam dini, dostluk ve cömertlik dinidir.",
    "Bu özellikler imanın şubelerinden ve güzel ahlaktandır.",
    "Aşırı konuşmak, mekruh ya da haram olan şeylere sevk edebilir. Bundan kurtulmanın yolu da sadece hayır olan şeylerde konuşmaktır."
   ]
  }
 },
 "16": {
  "title": {
   "ar": "لا تغضب",
   "az": "Qəzəblənmə",
   "en": "Do not get angry",
   "ru": "Не гневайся",
   "tr": "Kızma/öfkelenme!"
  },
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) belə dediyi rəvayət edilir: Bir kişi Allah Rəsuluna (Allahın salavatı və salamı onun üzərinə olsun) dedi: Mənə nəsihət et. Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) ona buyurdu:\" Qəzəblənmə\". Kişi istədiyini bir neçə dəfə təkrarladı, Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) yenə: \"Qəzəblənmə\" - dedi.",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: A man came to the Prophet (may Allah's peace and blessings be upon him) and said: \"Advise me.\" He said: \"Do not get angry.\" He repeated that several times, and every time, he would say: \"Do not get angry.\"",
   "ru": "От Абу Хурайры (да будет доволен им Аллах) передаётся, что один человек попросил Пророка (да благословит его Аллах и приветствует): «Дай мне наставление». Он сказал: «Не гневайся». Тот человек несколько раз повторил свою просьбу, но каждый раз [Пророк (да благословит его Аллах и приветствует)] говорил: «Не гневайся».",
   "tr": "Ebu Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, şöyle demiştir: Bir adam, Nebi -sallallahu aleyhi ve sellem-’e gelip bana tavsiyede (nasihatte) bulun dedi. Nebi -sallallahu aleyhi ve sellem-: «Kızma/öfkelenme!» dedi. Adam, isteğini tekrarladı. Nebi -sallallahu aleyhi ve sellem-: «Kızma/öfkelenme!» diye buyurdu."
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "التحذير من الغضب وأسبابه، فإنه جِماعُ الشر، والتحرُّزُ منه جماعُ الخير.",
    "الغضب لله كالغضب عند انتهاك محارم الله من الغضب المحمود.",
    "تَكرار الكلام عند الحاجة حتى يَعِيَه السامعُ ويُدرك أهميتَه.",
    "فضيلة طلب الوصية من العالِم."
   ],
   "az": [
    "Qəzəbdən və səbəblərindən çəkindirmə, çünki o şərin birləşməsidir, ondan uzaqlaşmaq isə xeyirlərin cəmidir.",
    "Allahın haramları baş verəndə qəzəblənmək kimi olan Allah üçün olan qəzəb, dində öyülən, təriflənən qəzəbdir.",
    "Dinləyənin məsələnin mahiyyətinə varması və əhəmiyyətini dərk etməsi üçün lazm gəldikdə sözlərin təkrarlanması.",
    "Alimdən nəsihət istəməyin fəziləti."
   ],
   "en": [
    "The Hadīth warns against anger and its causes, for it combines all evil, and avoiding it leads to all goodness.",
    "Anger for the sake of Allah, like getting angry when Allah's prohibitions are violated, is commendable.",
    "If needed, one may repeat the speech so that the addressed person can understand it and realize its significance.",
    "It shows the merit of seeking advice from a knowledgeable person."
   ],
   "ru": [
    "Предостережение от гнева и причин ведущих к нему, так как гнев — совокупность зла, а избегание его — совокупность блага.",
    "Гнев ради Аллаха, как, например, гнев при несоблюдении запретов Аллаха, относится к числу похвального гнева.",
    "Повторение слов при необходимости, пока слушатель не поймет их и не осознает их важность.",
    "Достоинство обращения к ученому за советом."
   ],
   "tr": [
    "Kızıp öfkelenmek ve buna sebep olan şeyler hakkında uyarıda bulunulmuştur. Çünkü kızmak kötülükleri bir araya toplar. Kızmaktan kaçınmak ise hayırlı olan şeyleri bir araya toplar.",
    "Yüce Allah'ın haramları işlendiğindeki kızma, Allah için olan bir öfkedir ve övülmüştür.",
    "Dinleyici farkında olana ve önemini anlayana kadar gerektiğinde konuşma tekrarlanabilir.",
    "Âlimden nasihat istemenin fazileti ifade edilmiştir."
   ]
  }
 },
 "17": {
  "title": {
   "ar": "إن الله كتب الإحسان على كل شيء",
   "az": "Allah hər bir şeylə gözəl davranmağı əmr etmişdir",
   "en": "Indeed, Allah has enjoined Ihsān (kindness/excellence) in all things",
   "ru": "Поистине, Аллах предписал всё делать хорошо",
   "tr": "Yüce Allah her şeyde ihsanı (güzel davranmayı) emretmiştir"
  },
  "text": {
   "az": "Əbu Yə'lə Şəddəd bin Ovs (Allah ondan razı olsun) rəvayət edir ki, Rəsulullah (sallallahu aleyhi va səlləm) belə buyurmuşdur: \"Allah hər bir şeylə gözəl davranmağı əmr etmişdir. Elə isə (haqlı olaraq) birisini öldürdükdə, onu gözəl tərzdə öldürün. Habelə, heyvan kəsdikdə, onu gözəl tərzdə kəsin. Sizdən biriniz bıçağını itiləsin və kəsəcəyi heyvanı rahatlasın\".",
   "en": "Abu Ya‘la Shaddād ibn Aws (may Allah be pleased with him) reported that the Messenger of Allah (ﷺ) said: \"Indeed, Allah has enjoined Ihsān (kindness/excellence) in all things. So, when you kill, kill with kindness; and when you slaughter, slaughter with kindness. Let one of you sharpen his blade and spare the animal he slaughters suffering.\"",
   "ru": "Абу Я‘ля Шаддад ибн Аус, да будет доволен им Аллах, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Поистине, Аллах предписал всё делать хорошо: если вам [придётся] убивать, то делайте это наилучшим образом, и если вы будете резать животное, то делайте это наилучшим образом! И пусть каждый из вас [как следует] наточит свой нож и пусть избавит животное от мучений!»",
   "tr": "Ebû Ya'lâ Şeddâd b. Evs -radıyallahu anh-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Yüce Allah her şeyde ihsanı (güzel davranmayı) emretmiştir. Öldürürken (dahi) güzel bir şekilde öldürün! Hayvanı keserken de güzel bir şekilde kesin! Biriniz (hayvan keseceğinde) bıçağını bilesin ve hayvanını rahatlatsın!»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "رحمة الله عزّ وجل ولطفه بالخلق.",
    "إحسان القتل والذبح بأن يكون على الوجه المشروع.",
    "كمال الشريعة واشتمالها على كل خير، ومن ذلك رحمة الحيوان والرفق به.",
    "النهي عن المُثْلة بالإنسان بعد قتله.",
    "تحريم كل ما فيه تعذيب للحيوان."
   ],
   "az": [
    "İzzət və Cəlal sahibi Allahın qullarına lütfü və rəhməti.",
    "Qətl və heyvan kəsimində ihsan, şəriətə uyğun olmasıdır.",
    "Şəriətin kamiliyyi və bütün xeyirləri əhatə etməsi. Heyvana rəhmət və şəfqət də buna misaldır.",
    "Bir insanın öldürüldükdən sonra orqanlarını kəsməyin (eybəcərləşdirməyin) qadağan edilməsi.",
    "Heyvana əziyyət verən hər bir şeyin haramlığı."
   ],
   "en": [
    "The Hadīth shows Allah's mercy and kindness toward His creation.",
    "Ihsān in killing and slaughtering is to do it in the manner prescribed by the Shariah.",
    "The Shariah is perfect and comprises all forms of goodness, one of which is mercy and kindness toward animals.",
    "It is prohibited to mutilate a person after killing him.",
    "Anything that causes suffering to animals is prohibited."
   ],
   "ru": [
    "Милость и доброта Всемогущего и Великого Аллаха по отношению к творениям.",
    "Совершение убийства и забоя с проявлением милосердия заключается в том, чтобы это совершалось в соответствии с предписаниями шариата.",
    "Совершенство шариата и его охват всего благого, включая в себя доброту по отношению к животным и заботу о них.",
    "Запрещено уродовать (расчленять) человека после его убийства.",
    "Запрет на всё то, что содержит в себе причинение мучений животным."
   ],
   "tr": [
    "Allah -Azze ve Celle-'nin yaratmış olduğu mahlukatına lütfu ve rahmeti ifade edilmiştir.",
    "Öldürmede ve hayvan kesmedeki ihsan, bunun meşru ve uygun şekilde yapılmasıdır.",
    "İslam dininin mükemmelliği ve her türlü hayrı içermesi ifade edilmiştir. Hayvanlara olan rahmet ve şefkat bunun bir örneğidir.",
    "Bir insan öldürüldükten sonra organlarını kesmek yasaklanmıştır.",
    "Hayvanlara eziyet veren her şey yasaklanmıştır."
   ]
  }
 },
 "18": {
  "title": {
   "ar": "اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن",
   "en": "Fear Allah wherever you are; follow a bad deed with a good deed and it will erase it; and treat people with good morals",
   "ru": "Бойся Аллаха, где бы ты ни был! Вслед за дурным деянием соверши благое, которое его сотрёт. И придерживайся благонравия в отношениях с людьми!",
   "tr": "Nerede olursan ol, Allah’a karşı gelmekten sakın! Yaptığın kötülüğün arkasından bir iyilik yap ki, bu onu yok etsin. İnsanlara karşı güzel ahlakın gereğine göre davran"
  },
  "text": {
   "en": "Abu Dharr, Jundub ibn Junādah, and Abu ‘Abdur-Rahmān, Mu‘ādh ibn Jabal (may Allah be pleased with both of them) reported that the Messenger of Allah (ﷺ) said: \"Fear Allah wherever you are; follow a bad deed with a good deed and it will erase it; and treat people with good morals.\"",
   "ru": "От Абу Зарра Джундуба ибн Джунады и Абу ‘Абдуррахмана Му‘аза ибн Джабаля, да будет доволен ими Аллах, передаётся, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Бойся Аллаха, где бы ты ни был! Вслед за дурным деянием соверши благое, которое его сотрёт. И придерживайся благонравия в отношениях с людьми!».",
   "tr": "Ebû Zer, Cündüp b. Cünâde ve Ebû Abdurrahman, Muâz b. Cebel -radıyallahu anhuma-’nın Rasûlullah -sallallahu aleyhi ve sellem-'den rivayet ettikleri hadiste o, şöyle buyurmuştur: «Nerede olursan ol, Allah’a karşı gelmekten sakın! Yaptığın kötülüğün arkasından bir iyilik yap ki, bu onu yok etsin. İnsanlara karşı güzel ahlakın gereğine göre davran.»"
  },
  "grade": {
   "ar": "قال الترمذي: حديث حسن",
   "en": "[At-Tirmidhi said: It is a Hasan (sound) Hadīth]",
   "ru": "[Ат-Тирмизи сказал: \"Хороший хадис\"]",
   "tr": "[Tirmizî şöyle demiştir: Hasen bir hadistir]"
  },
  "benefits": {
   "ar": [
    "فضل الله عزّ وجل على العباد في رحمته ومغفرته وعفوه.",
    "اشتمل الحديث على الحقوق الثالثة: حق الله بالتقوى، وحق النفس بفعل الحسنات بعد السيئات، وحق الناس بالمعاملة بالأخلاق الحسنة.",
    "الترغيب في فعل الحسنات بعد السيئات، وحسن الخلق من خصال التقوى، وإنما أفرد بالذكر للحاجة إلى بيانها."
   ],
   "en": [
    "The Hadīth shows Allah's grace toward His servants through His mercy, forgiveness, and pardon.",
    "The Hadīth comprises three rights: the right of Allah, which is to fear Him; the right of oneself, which is to perform good deeds after bad ones; and the right of people, which is to treat them with noble manners.",
    "The Hadīth encourages us to do good deeds after bad ones and to possess good morals. These two are among the traits of piety, and he singled them out to clarify them."
   ],
   "ru": [
    "Благоволение Всемогущего и Великого Аллаха по отношению к Своим рабам проявляется в Его милости, прощении и снисхождении.",
    "Хадис охватывает в себе три права: право Аллаха — в проявлении богобоязненности, право души — в совершении благого дела после дурного поступка, и право людей — в проявлении доброго обращения и благонравия.",
    "Побуждение к совершению благих дел после дурных поступков и проявление доброго нрава относятся к качествам богобоязненности, однако их отдельное упоминание обусловлено необходимостью разъяснения их смысла."
   ],
   "tr": [
    "Allah -Azze ve Celle-'nin kullarına olan lütfu, rahmeti, mağfireti ve bağışlaması ifade edilmiştir.",
    "Bu hadis üç hakkıda ihtiva eder: Takvâ ile Allah’ın hakkı, günahlardan sonra iyilikler yapmak suretiyle nefsin hakkı ve insanlarla güzel ahlâk üzere muamele etmekle insanların hakkı.",
    "Günahlardan sonra iyilikler yapmaya teşvik edilmiştir. Güzel ahlâk ise takvânın özelliklerindendir. Ancak, açıklanmasına duyulan ihtiyaç sebebiyle ayrıca zikredilmiştir."
   ]
  }
 },
 "19": {
  "title": {
   "ar": "يا غلام إني أعلمك كلمات: احفظ الله يحفظك، احفظ الله تجده تجاهك، إذا سألت فاسأل الله، وإذا استعنت فاستعن بالله",
   "az": "“Ey oğul! Mən sənə bir neçə kəlmə öyrədəcəm: Allahı qoru ki, (yəni günahlardan çəkin, yalnız ona ibadət et) Allah da səni qorusun. Allahı qoru ki, Onu öz qarşında görəsən. Bir şey istədikdə, Allahdan istə. Kömək istədikdə, yenə də Allahdan kömək istə",
   "en": "Hey boy, I shall teach you some words: Be mindful of Allah, and Allah will protect you. Be mindful of Allah, and you will find Him at your side. If you ask, ask Allah; if you seek help, seek help from Allah",
   "ru": "“О мальчик! Я научу тебя нескольким словам: храни [память об] Аллахе — и Он будет хранить тебя; храни [память об] Аллахе — и ты обнаружишь Его перед собой. Если просишь [о чём-то], проси Аллаха, а если обращаешься за помощью, обращайся за ней к Аллаху!",
   "tr": "Ey çocuk! Sana birkaç kelime öğreteceğim. Sen Allah’ı (dinini) koru ki, Allah da seni korusun; sen Allah’ı (dinini) koru ki, Allah’ı yanında bulursun. İstediğin zaman Allah’tan iste, yardım dilediğin zaman Allah’tan yardım dile"
  },
  "text": {
   "az": "Əbul-Abbas Abdullah bin Abbas (Allah onların hər ikisindən razı olsun) demişdir: Bir gün mən minik üzərində Rəsulullahın (sallallahu aleyhi və səlləm) arxa tərəfində idim, o, belə buyurdu: “Ey oğul! Mən sənə bir neçə kəlmə öyrədəcəm: Allahı qoru ki, (yəni günahlardan çəkin, yalnız ona ibadət et) Allah da səni qorusun. Allahı qoru ki, Onu öz qarşında görəsən. Bir şey istədikdə, Allahdan istə. Kömək istədikdə, yenə də Allahdan kömək istə. Bil ki, əgər bütün insanlar sənə xeyir vermək üçün bir yerə yığışsalar belə, Allahın (sənin qədərinə) yazdığından başqa sənə heç bir xeyir verə bilməzlər. Əgər sənə zərər vermək üçün bir yerə yığışsalar, yenə də Allahın (sənin qədərinə) yazdığından başqa sənə heç bir zərər verə bilməzlər. (Artıq) qələmlər qaldırılmış, səhifələr qurumuşdur”. Tirmizidən başqa bir rəvayətdə belə buyurulur:\n\"Allahı qoru ki, Onu qarşında görəsən. Xoş gündə Allahı tanı ki, dar gündə, O, səni tanısın. Bil ki, səndən yan keçən bir şey, heç vaxt sənin başına gələ bilməzdi. Sənin başına gələn şey isə heç vaxt səndən yan keçə bilməzdi. Bil ki, qələbə səbirlə, çıxış yolu isə sıxıntı ilə birlikdədir və hər bir çətinliklə birlikdə asanlıq vardır”.",
   "en": "Abu al-‘Abbās, ‘Abdullah ibn ‘Abbās (may Allah be pleased with him and his father) reported: I was riding behind the Messenger of Allah (ﷺ) one day and he said: \"Hey boy, I shall teach you some words: Be mindful of Allah, and Allah will protect you. Be mindful of Allah, and you will find Him at your side. If you ask, ask Allah; if you seek help, seek help from Allah. And know that if the whole people gathered to benefit you with something, they would not benefit you except with what Allah has decreed for you, and if they gathered to harm you with something, they would not harm you except with what Allah has decreed against you. The pens have been lifted, and the scrolls have dried.\" In another version by other than At-Tirmidhi, it reads: \"Be mindful of Allah, you will find Him before you. Recognize Allah at the time of prosperity, and He will recognize you at the time of adversity. And know that what had missed you was not going to befall you, and what had befallen you was not going to miss you. And know that victory comes with patience, relief comes with distress, and ease comes with hardship.\"",
   "ru": "Абу аль-'Аббас ‘Абдуллах ибн ‘Аббас, да будет доволен Аллах им и его отцом, передал: «Однажды, когда я был позади Посланника Аллаха, да благословит его Аллах и приветствует, он сказал: “О мальчик! Я научу тебя нескольким словам: храни [память об] Аллахе — и Он будет хранить тебя; храни [память об] Аллахе — и ты обнаружишь Его перед собой. Если просишь [о чём-то], проси Аллаха, а если обращаешься за помощью, обращайся за ней к Аллаху! И знай, что, если все творения соберутся вместе, чтобы сделать для тебя что-нибудь полезное, они принесут тебе пользу лишь в том, что тебе уже предначертал Аллах, и если соберутся они вместе, чтобы нанести тебе вред, они повредят тебе лишь в том, что тебе предначертал Аллах, ибо перья уже подняты, а страницы высохли”» В другой версии этого хадиса, которую не привёл ат-Тирмизи, сказано: «Храни [память об] Аллахе — и ты обнаружишь Его перед собой; стремись к познанию Аллаха в благоденствии — и Он узнает тебя в беде; знай, что обошедшее тебя стороной не должно было постичь тебя, а постигшее тебя не должно было обойти тебя стороной; и знай, что победа [приходит] с терпением, радость [сменяет] скорбь, а облегчение [наступает после] тягости».",
   "tr": "Ebu'l-Abbas Abdullah b. Abbas -radıyallahu anhuma-'dan rivayet edildiğine göre o şöyle demiştir: Ben, bir gün Rasûlullah -sallallahu aleyhi ve sellem-'in (bineğinin) arkasındaydım ve o, şöyle buyurdu: «Ey çocuk! Sana birkaç kelime öğreteceğim. Sen Allah’ı (dinini) koru ki, Allah da seni korusun; sen Allah’ı (dinini) koru ki, Allah’ı yanında bulursun. İstediğin zaman Allah’tan iste, yardım dilediğin zaman Allah’tan yardım dile. Bil ki, bütün insanlar eğer sana bir şeyle fayda vermek üzere toplansa, sana ancak Allah’ın senin lehine yazdığı şey ile fayda verebilirler ve eğer sana bir şey ile zarar vermek üzere toplansa ancak Allah’ın senin aleyhine yazdığı şeyle sana zarar verebilirler. Kalemler kaldırıldı ve sahifeler kurudu.» Tirmizî'deki rivayetin dışında başka bir rivayette: «Allah’ın emir ve yasaklarını gözet ki; O’nun yardım ve desteğini daima önünde bulasın. Bolluk zamanlarında Allah’ın emirlerine bağlı kalmakla O’nu tanı ki; O da darlığa düşünce seni kurtarmak suretiyle seni tanısın. Bil ki, (senin için takdir edilmemiş) musibet sana isabet edecek değildir. Başına gelecek musibet ise (muhakkak sana dokunarak sıkıntı verecektir) hata yapmaz. Şunu da iyi bil ki; yardım sabırla birlikte gelir, sıkıntıyla beraber ferahlık vardır; her bir zorlukla beraber kolaylık vardır.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "أهمية تعليم الصغار والأطفال أمورَ الدين من التوحيد والآداب وغير ذلك.",
    "الجزاء من جنس العمل.",
    "الأمر بالاعتماد على الله، والتوكل عليه دون غيره، وهو نعم الوكيل.",
    "الإيمان بالقضاء والقدر والرضا به، وأن الله قدر كل شيء.",
    "من أضاع أمر الله فإن الله يُضَيِّعُه ولا يَحفظُه.",
    "البشارة العظيمة أن الإنسان إذا أصابه العسر فلينتظر اليسر.",
    "تسلية العبد عند حصول المصيبة، وفوات المحبوب في قوله: «وَاعْلَم أن مَا أَصَابَكَ لَمْ يَكُن لِيُخطِئكَ، وَمَا أخطأَكَ لَمْ يَكُن لِيصيبَك» فالجملة الأولى تسلية في حصول المكروه، والثانية تسلية في فوات المحبوب."
   ],
   "az": [
    "Azyaşlılara və uşaqlara tövhid (Allahın təkliyi), ədəb və digər dini məsələlərinin öyrədilməsinin əhəmiyyəti.",
    "Əməlin mükafatı yaxud cəzası, onun növündəndir.",
    "Yalnız Allaha təvəkkül edib, ona etimad etmək əmr edilmişdir. O nə gözəl qoruyandır.",
    "Qəza və qədərə iman edib, ondan razı qalmaq, (bilmək lazımdır ki) həqiqətən Allah hər şeyi təqdir etmişdir.",
    "Kim Allahın əmrinə riayət etməzsə, Allah da onu qoruyub, mühafizə etməz.",
    "Ən böyük sevindirici xəbər budur ki, insan çətinliyə düşərsə, ardından gələcək rahatlığı gözləməlidir.",
    "Qula müsibət baş verdikdə və sevdiyi bir şeyi itirdikdə təsəlli verici söz, Peyğəmbərin (sallallahu aleyhi va səlləm) bu kəlamındadır: \"Bil ki, sənin başına gələn şey - heç vaxt səndən yan keçə bilməzdi. Və səndən yan keçən bir şey isə, heç vaxt sənin başına gələ bilməzdi\". Birinci cümlə xoşagəlməz bir hadisə baş verdikdə təsəllidir. İkinci cümlə isə sevilən bir şey əldən çıxdıqda təsəllidir."
   ],
   "en": [
    "The Hadīth shows the significance of teaching children the religious matters of monotheism, ethics, and so on.",
    "Recompense is of the same type as one's deed.",
    "We are required to trust and rely upon Allah Almighty alone. He is the best Disposer of affairs.",
    "We are required to believe in and be content with the divine decree and predestination and that Allah has predestined everything.",
    "Whoever neglects the commands of Allah, Allah will abandon him and will not protect him.",
    "It gives great news that when a person is tested with a hardship, ease is soon to come.",
    "It contains solace and comfort to whoever is afflicted by a disaster or the loss of something dear, as suggested by his words: \"And know that what had befallen you was not going to miss you, and what had missed you was not going to befall you.\" The first sentence provides comfort in case of the occurrence of something unpleasant, while the second addresses the loss of something dear."
   ],
   "ru": [
    "Важность обучения детей религии. Например, единобожию, этике и другим вопросам религии.",
    "Воздаяние соответствует деянию.",
    "Повеление уповать на Аллаха и полагаться только на Него, и Он прекрасный Попечитель!",
    "Вера в судьбу и предопределение и принятие этого, а также того, что Аллах всё предопределил.",
    "Кто пренебрегает повелением Аллаха, того Аллах оставит без защиты и не будет беречь.",
    "Великая радость: если человека постигла трудность, пусть он ожидает облегчения.",
    "Утешение для раба Аллаха в случае бедствия или утраты желаемого — в словах: «Знай: то, что постигло тебя, не могло миновать тебя, а то, что миновало тебя, не могло постичь тебя». Первая часть — утешение при наступлении нежеланного, а вторая часть — утешение при утрате желаемого."
   ],
   "tr": [
    "Küçük çocuklara tevhit ve edep kuralları gibi dini meseleleri öğretmenin önemi ifade edilmiştir.",
    "Karşılık, yapılan amelin türündendir.",
    "Yalnızca Allah'a itimat edip tevekkül etmek emredilmiştir. O ne güzel vekildir.",
    "Kaza ve kadere iman edip bundan razı olmak ifade edilmiştir. Şüphesiz Allah Teâlâ her şeyi takdir etmiştir.",
    "Kim Allah'ın emrini ihmal ederse, Allah Teâlâ da o kulunu koruyup muhafaza etmez.",
    "Müjdeli haber şudur ki, bir kimse sıkıntıya düştüğünde kolaylığı beklemelidir.",
    "Kulun başına bir musibet geldiğinde ve sevdiğini bir şeyi kaybettiğinde duyduğu teselli, O'nun şu sözündedir: «Bil ki, (senin için takdir edilmemiş) musibet sana isabet edecek değildir. Başına gelecek musibet ise (muhakkak sana dokunarak sıkıntı verecektir) hata yapmaz.» Birinci cümle hoşlanılmayan şeyin gelmesinden dolayı bir teselli, ikinci cümle ise sevilen bir şeyin kaybedilmesinden dolayı bir tesellidir."
   ]
  }
 },
 "20": {
  "title": {
   "ar": "إن مما أدرك الناس من كلام النبوة الأولى: إذا لم تستحي فاصنع ما شئت",
   "az": "İnsanların ilkin peyğəmbəlik kəlamından bildikləri sözlərdən biri: Utanmırsansa, istədiyini et\" - sözüdür",
   "en": "Verily, some of what reached people from the speech of the early prophets: If you feel no shame, then do whatever you wish",
   "ru": "Воистину, из того, что дошло до людей из слов первого пророчества: если ты не испытываешь стыда, поступай так, как пожелаешь",
   "tr": "İnsanların ilk nübüvvetten beri (bütün peygamberlerden) duyduğu sözlerden biri; utanmazsan dilediğini yap.» sözüdür"
  },
  "text": {
   "az": "Əbu Məs'ud 'Uqbə bin 'Amr əl-Ənsari əl-Bədri (Allah ondan razı olsun) rəvayət edir ki, Rəsulullah (sallallahu aleyhi va səlləm) belə demişdir: \"İnsanların ilkin peyğəmbəlik kəlamından bildikləri sözlərdən biri: Utanmırsansa, istədiyini et\" - sözüdür.",
   "en": "Abu Mas‘ūd ‘Uqbah ibn ‘Amr al-Ansāri al-Badri (may Allah be pleased with him) reported: \"Verily, some of what reached people from the speech of the early prophets: If you feel no shame, then do whatever you wish.\"",
   "ru": "Абу Мас‘уд ‘Укба ибн ‘Амр аль-Ансари аль-Бадри, да будет доволен им Аллах, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Воистину, из того, что дошло до людей из слов первого пророчества: если ты не испытываешь стыда, поступай так, как пожелаешь».",
   "tr": "Ebû Mesûd Ukbe b. Amr el-Ensârî el-Bedrî -radıyallahu anh-’dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «İnsanların ilk nübüvvetten beri (bütün peygamberlerden) duyduğu sözlerden biri; utanmazsan dilediğini yap.» sözüdür."
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الحياء أصل الأخلاق الكريمة.",
    "الحياء صفة من صفات الأنبياء عليهم السلام، وهو من المأثور عنهم.",
    "الحياء هو الذي يجعل المرء المسلم يفعل ما يُجَمِّلُ ويَزِيْن، ويَترك ما يُدّنِّس ويَشَيْن.",
    "قال النووي: الأمر فيه للإباحة، أي: إذا أردت فعل شيء فإن كان مما لا تستحي إذا فعلتَه من الله ولا من الناس فافعله، وإلا فلا، وعلى هذا مدار الإسلام، وتوجيه ذلك أنَّ المأمورَ به الواجب والمندوب يُستحيَى مِن تَرْكِه، والمنهي عنه الحرام والمكروه يُستحيى من فعله، وأما المباح فالحياء من فعله جائز، وكذا مِن تركه، فتضمن الحديث الأحكام الخمسة، وقيل: هو أمرُ تهديد، ومعناه: إذا نُزِع مِنك الحياء فافعل ما شئت؛ فإنّ الله مجازيك عليه، وقيل: هو أمرٌ بمعنى الخبر، أي: مَن لا يَستحيي يَصنع ما أراد."
   ],
   "az": [
    "Həya, gözəl əxlaqın əsasıdır.",
    "Həya, Peyğəmbərlərin (əleyhimu-ssələm) xüsusiyyətlərindəndir və onlardan bizə gəlib çatan şeylərdəndir.",
    "Həya, müsəlmanı şərəfli və gözəl işlər görməyə, pis və çirkin işlərdən əl çəkməyə vadar edir.",
    "ən-Nəvəvi demişdir: \"Hədisdəki əmr, bunun caiz olduğunu bildirir. Yəni: Bir işi görmək istədikdə, əgər o iş, Allahdan və ya insanlardan utanmayacağın bir işdirsə, onu et, əks halda etmə. İslamın əsası da bunun üzərindədır. Bunun əsas səbəbi odur ki, əmr edilən vacib və ya müstəhəb olanı tərk etməkdən, qadağan edilən haram və məkruh olanı isə etməkdən - utanmaq lazımdır. Amma mübah olan bir şeyə gəldikdə isə onu etməkdən və ya etməməkdən utanmaq caizdir. Hədisdə beş hökm vardır. Bəziləri bunun: hədə-qorxu şəklində bir əmr olduğunu deyib. Bunun mənası belədir: Əgər həya səndən uzaqlaşdırılarsa, o zaman nə istəyirsən et. Allah sənə bunun əvəzini verəcəkdir. Bəziləri isə bunun: xəbər mənasında bir əmr olduğunu deyib. Yəni: Utanmayan kimsə istədiyini edər."
   ],
   "en": [
    "Modesty is the core of noble morals.",
    "Modesty is from the prophets' traits and it has been reported from them.",
    "Modesty is what makes a Muslim engage in whatever brings beauty and adornment and abandon whatever causes defilement and disgrace.",
    "An-Nawawi said: The command here indicates permissibility, i.e., if you want to do something, then do it if it does not cause you to feel ashamed before Allah and people; otherwise, do not do it. This is the keystone of Islam. This means that one should feel ashamed of abandoning what is commanded, namely the obligatory and the recommended, and should feel ashamed of doing what is prohibited, namely the unlawful and the disliked. As for what is permissible, one is allowed to feel ashamed of doing or abandoning it. The Hadīth, thus, includes the five rulings. It is said: The command here is meant as a threat, meaning: If modesty is taken from you, then do whatever you want, and Allah will recompense you for it. It is said: It is an order meant to be a statement, i.e., whoever does not feel shame does whatever he wants."
   ],
   "ru": [
    "Стыдливость — основа благородных нравов.",
    "Стыдливость — одно из качеств пророков, мир им, и передаётся, что они обладали этим качеством.",
    "Стыдливость — это то, что побуждает мусульманина совершать поступки, которые украшают и облагораживают его, и удерживает от того, что порочит и унижает.",
    "Имам ан-Навави сказал: «Повеление в этом хадисе указывает на дозволенность. То есть: если ты намерен совершить какое-либо действие и оно не вызывает у тебя стыда перед Аллахом и людьми — совершай его; если же вызывает, то оставь. На этом и строится основа ислама. В таком понимании обязательные и рекомендуемые деяния вызывают стыд при их оставлении, а запретные и порицаемые поступки вызывают стыд при их совершении. Что же касается дозволенного, то допустимо испытывать стыдливость как при его совершении, так и при его оставлении. Следовательно, хадис охватывает все пять категорий предписаний. Также ученые считали, что это повеление имеет значение угрозы: если у тебя исчезнет стыд — делай, что хочешь, ведь Аллах воздаст тебе за это. А согласно другому мнению, это повеление носит характер сообщения, то есть тот, кто не стыдится, делает всё, что пожелает»."
   ],
   "tr": [
    "Hayâ, güzel ahlâkın aslıdır.",
    "Hayâ, peygamberler -aleyhimessalâtu vesselâm-'ın özelliklerinden ve bu onlardan aktarılan şeylerdendir.",
    "Hayâ, Müslümanı güzelleştiren ve süsleyen şeyleri yaptıran, çirkin ve rezil olan şeyleri terk ettiren duygudur.",
    "Nevevî şöyle demiştir: “Buradaki emir kipi, mübahlık ifade eder. Yani bir şey yapmak istediğinde, eğer onu yaptığında Allah’tan ve insanlardan utanmayacağın bir şey ise onu yap, değilse yapma. İslam’ın temeli de bunun üzerine kuruludur. Bunun izahı şudur: Emredilen şeyler, yani farz ve menduplar terk edilince utanılır; yasaklanan şeyler, yani haram ve mekruhlar ise yapıldığında utanılır. Mübah olan şeylerde ise hem yapmakta hem de terk etmekte hayâ edilmesi câizdir. Dolayısıyla hadis beş hükmü (farz, haram, mendup, mekruh, mübah) kapsamaktadır. Bir başka görüşe göre ise bu emir, tehdit anlamındadır. Yani Senden hayâ kaldırılmışsa dilediğini yap; çünkü Allah seni onun karşılığında hesaba çekecektir. Bir diğer görüşe göre ise emir, haber anlamındadır: Kimde hayâ yoksa dilediğini yapar."
   ]
  }
 },
 "21": {
  "title": {
   "ar": "قل لي في الإسلام قولا لا أسأل عنه أحدا غيرك، قال: قل: آمنت بالله، ثم استقم",
   "az": "mənə İslamda elə bir şey söylə ki, onu səndən başqa heç kimdən soruşmayım. Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) buyurdu: De ki: \"Allaha iman gətirdim, ardınca da doğru yolu tut",
   "en": "tell me something about Islam regarding which I can ask none but you. He (may Allah's peace and blessings be upon him) said: \"Say: I believe in Allah, then remain steadfast",
   "ru": "О посланник Аллаха, скажи мне об исламе такие слова, чтобы после этого я уже не спрашивал о нём никого другого после тебя”. Он сказал: «Говори: “Я уверовал в Аллаха”, — а потом придерживайся прямого пути",
   "tr": "Bana İslam hakkında öyle bir söz söyle ki, bu hususta senden başkasına bir şey sormaya gerek duymayayım. Rasûlullah şöyle buyurdu: «Allah’a iman ettim, de. Sonra dosdoğru ol"
  },
  "text": {
   "az": "Əbu Amr – yaxud Əbu Amra – Sufyan bin Abdullah (Allah ondan razı olsun) belə demişdir: Dedim: “Ey Allahın Rəsulu, mənə İslamda elə bir şey söylə ki, onu səndən başqa heç kimdən soruşmayım. Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) buyurdu: De ki: \"Allaha iman gətirdim, ardınca da doğru yolu tut\".",
   "en": "Abu ‘Amr—and it was said: Abu ‘Amrah—Sufyān ibn ‘Abdullah (may Allah be pleased with him) reported: I said: O Messenger of Allah, tell me something about Islam regarding which I can ask none but you. He (may Allah's peace and blessings be upon him) said: \"Say: I believe in Allah, then remain steadfast.\"",
   "ru": "Абу ‘Амр (или Абу ‘Амра) Суфьян ибн ‘Абдаллах [ас-Сакафи], да будет доволен им Аллах, передал: «(Однажды) я попросил: “О посланник Аллаха, скажи мне об исламе такие слова, чтобы после этого я уже не спрашивал о нём никого другого после тебя”. Он сказал: «Говори: “Я уверовал в Аллаха”, — а потом придерживайся прямого пути».",
   "tr": "Ebû Amr -Ebû Amra- da denilmiştir, Süfyân b. Abdullah -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Ey Allah'ın Rasûlü! Bana İslam hakkında öyle bir söz söyle ki, bu hususta senden başkasına bir şey sormaya gerek duymayayım. Rasûlullah şöyle buyurdu: «Allah’a iman ettim, de. Sonra dosdoğru ol.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "أصلُ الدين هو الإيمان بالله بروبيته وألوهيته وأسمائه وصفاته.",
    "أهمية الاستقامة بعد الإيمان، والاستمرار في العبادة، والثبات على ذلك.",
    "الإيمان شرط لقبول الأعمال .",
    "الإيمان بالله، يشمل ما يجب اعتقادُه من عقائد الإيمان وأصوله، وما يتبع ذلك من أعمال القلوب، والانقياد والاستسلام لله باطنًا وظاهرًا.",
    "الاستقامةُ مُلازَمَةُ الطريق، بفعل الواجبات وترك المنهيات."
   ],
   "az": [
    "Dinin əsası Allahın rububiyyətinə, uluhiyyətinə, isim və sifətlərinə iman gətirməkdir.",
    "İman gətirdikdən sonra doğru yola riayət etməyin, ibadətlərdə davamlı olmağın və bunun üzərində sabit qalmağın əhəmiyyəti.",
    "İman əməlin qəbul olunması üçün şərtdir.",
    "Allaha iman özündə, əqidə ilə etiqad edilən imanı və onun əsaslarını, bundan irəli gələn qəlblərin əməllərini, daxilən və zahirən Allaha təslim olub və Ona boyun əyməyi ehtiva edir.",
    "Doğru yol - vaciblərə əməl edib, qadağaları tərk etməklə  bu yolda davamlı olmaqdır."
   ],
   "en": [
    "The essence of the religion is to believe in Allah, His Lordship, His Worship, and His Names and Attributes.",
    "The importance of being upright after Imān (faith), persistence in worship, and steadfastness.",
    "Imān is a condition for the acceptance of deeds.",
    "Belief in Allah includes the beliefs and basic principles of Imān that must be adopted and the subsequent acts of the heart along with compliance and submission to Allah inwardly and outwardly.",
    "Uprightness is adherence to the straight path by carrying out the duties and avoiding the prohibitions."
   ],
   "ru": [
    "Основой религии является вера в Аллаха, в Его Господство, Божественность, а также в Его имена и качества.",
    "Важность постоянства и проявления стойкости после веры, продолжение в поклонении и твёрдость на этом пути.",
    "Вера — условие принятия деяний.",
    "Вера в Аллаха включает в себя всё, во что необходимо верить из основ вероубеждений и её принципов, а также во всё то, что следует за этим, а именно деяния сердца, покорность и полное подчинение Аллаху как внутренне (на уровне убеждений), так и внешне (на уровне слов и деяний).",
    "Стойкость — это следование прямому пути посредством выполнения обязательств и отказа от запретного."
   ],
   "tr": [
    "Dinin aslı Yüce Allah'ın rububiyetine, uluhiyetine, isim ve sıfatlarına iman etmektir.",
    "İman ettikten sonra istikamet üzere olmanın, ibadete devam etmenin ve bunda sebat etmenin önemi ifade edilmiştir.",
    "İman, amellerin kabul şartıdır.",
    "Allah'a iman; inanılması gereken iman esas ve itikatlarını, buna tabi olan kalp amellerini, gizli ve açık olarak Yüce Allah'a teslim olup boyun eğmeyi içerir.",
    "İstikamet üzere olmak, emirleri yerine getirip yasaklardan kaçınarak doğru yolda ilerlemektir."
   ]
  }
 },
 "22": {
  "title": {
   "ar": "أرأيت إذا صليت المكتوبات، وصمت رمضان، وأحللت الحلال، وحرمت الحرام",
   "az": "Əgər mən gündəlik fərz namazlarını qılıb, Ramazan orucunu tutsam, Allahın halalını halal, haramını haram saysam",
   "en": "If I were to pray the obligatory prayers, fast Ramadan, adopt the lawful, as lawful and adopt the unlawful as unlawful",
   "ru": "Как ты полагаешь, если я буду совершать предписанные молитвы, поститься во время рамадана и считать дозволенное дозволенным, а запретное запретным",
   "tr": "Farz namazları kılsam, Ramazan orucunu tutsam, helalleri helal, haramları haram kabul etsem"
  },
  "text": {
   "az": "Əbu Abdullah Cabir bin Abdullah əl-Ənsari (Allah onların hər ikisindən razı olsun) belə demişdir: Bir kişi Allah Rəsulundan (sallallahu aleyhi va səlləm) soruşaraq belə dedi: Əgər mən gündəlik fərz namazlarını qılıb, Ramazan orucunu tutsam, Allahın halalını halal, haramını haram saysam və bunlara başqa heç bir əməl əlavə etməsəm, Cənnətə daxil olarammı? Allah Rəsulu (sallallahu aleyhi va səlləm) ona: \"Bəli\" – deyərək cavab verdi.",
   "en": "Abu ‘Abdullah Jābir ibn ‘Abdullah al-Ansāri (may Allah be pleased with him and his father) reported: A man asked the Messenger of Allah (ﷺ) and said: If I were to pray the obligatory prayers, fast Ramadan, adopt the lawful, as lawful and adopt the unlawful as unlawful, and do not do anything else beyond that, will I enter Paradise? He said: \"Yes.\"",
   "ru": "Абу ‘Абдуллах Джабир ибн ‘Абдуллах аль-Ансари, да будет доволен Аллах им и его отцом, передал, что один человек обратился к Посланнику Аллаха, да благословит его Аллах и приветствует, с вопросом, сказав: «Как ты полагаешь, если я буду совершать предписанные молитвы, поститься во время рамадана и считать дозволенное дозволенным, а запретное запретным, ничего не добавляя к этому, войду ли я в Рай?» — и тот ответил: «Да».",
   "tr": "Ebû Abdullah Câbir b. Abdullah el-Ensârî -radıyallahu anhuma-'dan rivayet edildiğine göre: Bir adam, Rasûlullah -sallallahu aleyhi ve sellem-’e şöyle sordu:  Farz namazları kılsam, Ramazan orucunu tutsam, helalleri helal, haramları haram kabul etsem ve bundan fazla bir şey yapmasam Cennet'e girer miyim? Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurdu: «Evet!»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "حرص المسلم على فعل الفرائض وترك المحرمات، وأن تكون غايته دخول الجنة.",
    "أهمية فعل الحلال واعتقاد حِلَّه، وتحريم الحرام واعتقاد حرمته.",
    "فعل الواجبات وترك المحرمات سبب لدخول الجنة."
   ],
   "az": [
    "Müsəlman, fərzləri yerinə yetirməyə və haramları tərk etməyə həris olmalı və əsas qayəsi də Cənnətə daxil olmaq olmalıdır.",
    "Hədisdə, halalı halal olaraq etiqad edib, onu etməyin və haramı da haram olaraq etiqad edib, ondan çəkinməyin əhəmiyyəti vurğulanmışdır.",
    "Vacibləri yerinə yetirmək və haramlardan çəkinmək Cənnətə daxil olmaq üçün səbəbidir."
   ],
   "en": [
    "A Muslim should be keen on performing obligations and avoiding prohibited things, and his goal should be entering Paradise.",
    "The Hadīth highlights the significance of doing what is lawful and regarding it as lawful and avoiding what is unlawful and regarding it as unlawful.",
    "Fulfilling obligations and avoiding the prohibitions is a means leading to Paradise."
   ],
   "ru": [
    "Стремление мусульманина выполнять обязательные предписания и избегать запретные, а целью его должно быть попадание в Рай.",
    "Важность совершения дозволенного и иметь убеждение его дозволенности, а также сторониться запретного и иметь убеждение его запретности.",
    "Совершение дозволенного и оставление запретного — причина попадания в Рай."
   ],
   "tr": [
    "Müslüman, farzları yapmada ve haramları terk etmede hırslıdır ve amacı Cennet'e girmektir.",
    "Helal olan şeylerin yapılması ve bunların helal olduğuna iman edilmesinin, haram olan şeylerden uzak durulması ve bunların haram olduğuna iman edilmesinin önemi vurgulanmıştır.",
    "Farzları yerine getirmek ve haramlardan kaçınmak Cennet'e girmek için bir vesiledir."
   ]
  }
 },
 "23": {
  "title": {
   "ar": "الطهور شطر الإيمان، والحمد لله تملأ الميزان، وسبحان الله والحمد لله تملآن أو تملأ ما بين السماء والأرض",
   "az": "Təmizlik imanın yarısıdır. Əlhəmdulilləh zikri tərəzini doldurur. Subhənallah və Əlhəmdulilləh sözləri isə göylə yer arasını doldurur",
   "en": "Purity is half of faith, al-hamdulillāh (praise be to Allah) fills the Scale, and subhānallāh wa al-hamdulillāh (glory and praise be to Allah) fills what is between the heavens and the earth",
   "ru": "Очищение — половина веры, (слова) “Хвала Аллаху” /Аль-хамду ли-Лляхи/ заполнят собой Весы, (слова) “Пречист Аллах и хвала Аллаху” /Субхана-Ллахи ва-ль-хамду ли-Лляхи/ заполнят собой (пространство) между небесами и землёй",
   "tr": "Temizlik imanın yarısıdır. \"Elhamdülillah\" mizanı doldurur, “Subhânallâhi velhamdulillâh\" bu iki söz -ya da söz- ise yer ile gökler arasını doldurur"
  },
  "text": {
   "az": "Əbu Malik əl-Həris bin Asim əl-Əşari (Allah ondan razı olsun) rəvayət edir ki, Allah Rəsulu (sallallahu aleyhi va səlləm) belə demişdir: \"Təmizlik imanın yarısıdır. Əlhəmdulilləh zikri tərəzini doldurur. Subhənallah və Əlhəmdulilləh sözləri isə göylə yer arasını doldurur. Namaz nurdur. Sədəqə burhandır (dəlildir). Səbr işıqdır (parıltıdır). Quran isə sənin ya lehinə ya da əleyhinə hüccətdir. Hər kəs sabahlayaraq öz nəfsini satar, kimisi (Allaha itaət etməklə Cəhənnəm əzabından) onu azad edər, kimisi isə (şeytana tabe olmaqla) onu həlak edər\".",
   "en": "Abu Mālik al-Hārith ibn ‘Āsim al-Ash‘ari (may Allah be pleased with him) reported: The Messenger of Allah (ﷺ) said: \"Purity is half of faith, al-hamdulillāh (praise be to Allah) fills the Scale, and subhānallāh wa al-hamdulillāh (glory and praise be to Allah) fills what is between the heavens and the earth. Prayer is light, charity is proof, patience is radiance, and the Qur’an is an argument either for you or against you. Every person goes out in the morning and sells his soul; he either saves it from doom or throws it into destruction.\"",
   "ru": "Абу Малик аль-Харис ибн ‘Асым аль-Аш‘ари, да будет доволен им Аллах, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Очищение — половина веры, (слова) “Хвала Аллаху” /Аль-хамду ли-Лляхи/ заполнят собой Весы, (слова) “Пречист Аллах и хвала Аллаху” /Субхана-Ллахи ва-ль-хамду ли-Лляхи/ заполнят собой (пространство) между небесами и землёй, молитва — свет, милостыня /садакъа/ — доказательство, терпение — сияние, а Коран — аргумент за тебя или против тебя. Все люди отправляются утром (по своим делам), и продающий душу свою либо освобождает её, либо губит».",
   "tr": "Ebû Mâlik el-Hâris b. Âsım el-Eş'arî -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Temizlik imanın yarısıdır. \"Elhamdülillah\" mizanı doldurur, “Subhânallâhi velhamdulillâh\" bu iki söz -ya da söz- ise yer ile gökler arasını doldurur.  Namaz nurdur, sadaka burhandır, sabır aydınlıktır. Kur’an senin ya lehinde ya da aleyhinde delildir. Her insan sabaha çıkar; kimi nefsini azat eder (kurtarır), kimi de onu helake sürükler.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الطهارة طهارتان: طهارة الظاهر تكون بالوضوء والغسل، وطهارة الباطن تكون بالتوحيد والإيمان والعمل الصالح.",
    "أهمية المحافظة على الصلاة فهي نور للعبد في الدنيا ويوم القيامة.",
    "الصدقة دليل على صدق الإيمان.",
    "أهمية العمل بالقرآن وتصديقه ليكون حجة لك لا عليك.",
    "النفس إن لم تشغلها بالطاعة شغلتك بالمعصية.",
    "كل إنسان لا بد أن يعمل؛ فإما أن يعتق نفسه بالطاعة، أو يوبقها بالمعصية.",
    "الصبر يحتاج إلى تَحَمُّلٍ واحتسابٍ وفيه مشقة."
   ],
   "az": [
    "Təmizlik iki növdür: Zahiri təmizlik və bu, dəstəmaz və qüslla baş verir. Daxili təmizlik - bu isə iman, tövhid və saleh əməllərlə hasil olur.",
    "Namazlara diqqət edib, vaxtında qılmağın əhəmiyyəti və onun bu dünyada da, qiyamət günündə də, insan üçün nur olması.",
    "Sədəqə imanın səmimiliyinə dəlildir.",
    "Quranın hökmlərinə əməl etməyin əhəmiyyəti və onun sənin əleyhinə yox, leyhinə dəlil olması üçün təsdiq etməyin önəmi.",
    "Nəfsi itaətlə məşğul etməsən, səni günahlarla məşğul edər.",
    "Hər bir insanın müəyyən əməllər etməsi qaçılmazdır, o ya itaətlə özünü cəhənnəmdən xilas edər, ya da asiliklə özünü cəhənnəmə atar.",
    "Səbr dözümlülüyü və qarşılığını Allahdan gözləməyi tələb edir və bunda da çətinlik var."
   ],
   "en": [
    "Purity is of two kinds: outward purity, which is attained by ablution and washing up, and inward purity, which is attained by Tawhīd (monotheism), faith, and righteous deeds.",
    "It points out the significance of observing the prayer, as it is light for people in this world and on the Day of Judgment.",
    "Charity is evidence of the sincerity of faith.",
    "It is important for a person to act upon the Qur’an and believe in it, so that it will be proof for him, not against him.",
    "If a person does not preoccupy himself with worship, he will preoccupy it with sin.",
    "Everyone must work, and one either saves his soul with obedience to Allah or destroys it with sins.",
    "Patience needs endurance and the pursuit of Allah's reward, and it involves hardship."
   ],
   "ru": [
    "Очищение бывает двух видов. Внешнее очищение, такие как малое и большое омовение. И внутреннее очищение, к которому относятся единобожие, вера и совершение праведных деяний.",
    "Важность оберегания соблюдения молитвы, поскольку она является светом для раба в этом мире и в Судный день.",
    "Милостыня - признак искренности веры.",
    "Важность совершения деяний в соответствии с Кораном и подтверждения его правдивости, дабы он стал аргументом за тебя, а не против тебя.",
    "Если ты не займешь душу поклонением Аллаху, то она займет тебя совершением греха.",
    "Каждый человек непременно совершает деяния. Либо он спасет себя, совершая повиновение Аллаху, либо погубит, совершая ослушание.",
    "Терпение требует проявления выдержки и довольства. В его проявлении содержится трудность."
   ],
   "tr": [
    "Temizlik iki çeşittir: Dış temizlik abdest ve gusül ile, iç temizlik ise tevhit, iman ve salih amel ile olur.",
    "Bu dünyada ve kıyamet gününde kul için bir nur olduğu için namazı kılmanın önemi vurgulanmıştır.",
    "Sadaka vermek imanın samimiyetine delildir.",
    "Kur'an'ı tasdik edip onunla amel etmek çok önemlidir. Çünkü ya lehine ya da aleyhine hüccet olacaktır.",
    "Nefis  itaatler ile meşgul edilmezse, o seni günahlarla meşgul eder.",
    "Her insan çalışmak zorundadır. Ya itaatler ile kendini özgür bırakır ya da itaatsizlik ederek kendini helak eder.",
    "Sabır, tahammül ve ecrini Allah'tan beklemeyi gerektirir ve sabırda meşakkat vardır."
   ]
  }
 },
 "24": {
  "title": {
   "ar": "يا عبادي إني حرمت الظلم على نفسي، وجعلته بينكم محرما، فلا تظالموا",
   "az": "Ey qullarım, Mən zülmü Özümə haram etdim və sizin də aranızda  onu haram buyurdum, elə isə bir-birinizə zülm etməyin",
   "en": "O My slaves, I have made oppression forbidden for Myself, and I have made it forbidden amongst you, so do not oppress one another",
   "ru": "О рабы Мои, поистине, Я запретил несправедливость Себе и сделал её запретной меж вами, так не притесняйте же друг друга!",
   "tr": "Ey Kullarım! Ben zulmü nefsime haram kıldım ve sizin aranızda da haram kıldım, - birbirinize zulmetmeyin"
  },
  "text": {
   "az": "Əbu Zərrdən (Allah odan razı olsun) belə ediyi rəvayət edilir: Allah Rəsulu (Allahın salavatı və salamı onun üzərinə olsun) Uca Allahdan belə rəvayət  etmişdir: \"Ey qullarım, Mən zülmü Özümə haram etdim və sizin də aranızda  onu haram buyurdum, elə isə bir-birinizə zülm etməyin. Ey qullarım! Hidayət verdiyim kəslərdən başqa hamınız zəlalətdəsiniz, elə isə Məndən hidayət diləyin, sizi doğru yola yönəldim. Ey qullarım! Mənim yedirdiyim kəslərdən başqa hamınız acsınız, elə isə Məndən yemək istəyin, sizi yedirdim. Ey qullarım! Mənim geyindirdiyim kəslərdən başqa hamınız çıplaqsınız! Elə isə Məndən geyim istəyin, sizi geyindirim. Ey qullarım! Siz gecə-gündüz günah işlər görürsünüz. Mən isə bu günahların hamısını bağışlayıram. Elə isə Mən­dən bağışlanma diləyin, Mən də sizi bağış­la­yım. Ey qullarım! Siz heç vaxt Mənə zərər verə bilməzsiniz və siz heç vaxt Mənə fayda verə bilməzsiniz. Ey qullarım! Əgər sizdən əvvəlkilər və sonrakılar, insan­larınız və cinləriniz bütövlüklə, aranızda Allahdan ən çox qorxan adamın qəlbinə sahib olsalar belə, bu, Mənim mülkümdə  bir şeyi belə artırmaz. Ey qullarım! Sizdən əvvəlkilər və sonrakılar, insan­larınız və cinləriniz bütövlüklə, aranızdakı ən günahkar adamın qəlbinə sahib olsalar belə, bu, Mənim mülkümdən heç nəyi əskiltməz. Ey qullarım! Sizdən əvvəlkilər və sonrakılar, insan­larınız və cinləriniz bir yerə toplanıb Məndən istəsələr və Mən onların hər birinin istə­diyini versəm, bu, sanki nəhəng dənizə iynəni batırıb çıxaran zaman dəniz suyunun əskilmədiyi kimi, Mənim də mülkümdən heçnə əskilməz. Ey qullarım, bu sizin əməllərinizdir. Onları sizin üçün hesaba alıram, sonra əvəzini verəcəm. Odur ki, kim xeyir tapsa, Allaha həmd etsin, əks halda qoy kimsə özündən başqa heç kəsi qınamasın”.",
   "en": "Abu Dharr (may Allah be pleased with him) reported: The Prophet (may Allah's peace and blessings be upon him), as part of what he narrated from his Lord, said that Allah Almighty said: \"O My slaves, I have made oppression forbidden for Myself, and I have made it forbidden amongst you, so do not oppress one another. O My slaves, all of you are misguided except those whom I guide, so seek guidance from Me, and I shall guide you. O My slaves, all of you are hungry except those whom I feed, so ask Me for food, and I shall feed you. O My slaves, all of you are naked except those whom I clothe, so ask Me for clothes, and I shall clothe you. O My slaves, you commit sins by night and day, and I forgive all sins, so ask Me for forgiveness, and I shall forgive you. O, My slaves, you can neither do Me harm nor do Me any good. O My slaves, if the first and the last amongst you and all humans and jinn were all as pious as the most pious heart of any man amongst you, that would add nothing to My dominion. O My slaves, if the first and the last amongst you and all humans and jinn were all as wicked as the most wicked heart of any man amongst you, this would cause no loss to My dominion. O My slaves, if the first and the last amongst you and all humans and jinn were all to stand together in one place and ask of Me, and I were to give everyone what he asked for, that would not decrease what I possess, except what is decreased of the sea when a needle is dipped into it. O, My slaves, it is only your deeds that I record for, and I shall recompense you for them. So, whoever finds good should praise Allah, and whoever finds other than that should blame no one but himself.\"",
   "ru": "От Абу Зарра (да будет доволен им Аллах) передаётся, что Пророк (да благословит его Аллах и приветствует) передал, что его Всеблагой и Всевышний Господь сказал:\n«О рабы Мои, поистине, Я запретил несправедливость Себе и сделал её запретной меж вами, так не притесняйте же друг друга! О рабы Мои, все вы (были) заблудшими, кроме тех, кому указал Я правильный путь, так просите же Меня направить вас на правильный путь и Я направлю вас! О рабы Мои, все вы останетесь голодными, кроме тех, кого накормлю Я, так просите же Меня накормить вас, и Я накормлю вас! О рабы Мои, все вы останетесь нагими, кроме тех, кого Я одену, так просите же Меня одеть вас, и Я одену вас! О рабы Мои, поистине, грешите вы ночью и днём, а Я прощаю все грехи, так просите же Меня о прощении, и Я прощу вас! О рабы Мои, поистине, никогда не сможете вы ни причинить Мне вред, ни принести пользу! О рабы Мои, если бы первые и последние из вас, люди и джинны, были такими же благочестивыми, как и сердце благочестивейшего человека из вас, это ничего не добавило бы к тому, чем Я владею! О рабы Мои, если бы первые и последние из вас, люди и джинны, были такими же нечестивыми, как и сердце самого нечестивого из вас, это никак не уменьшило бы того, чем Я владею! О рабы Мои, если бы первые и последние из вас, люди и джинны, встали на одном месте и попросили Меня (о чём-нибудь), а Я дал бы каждому то, о чём он просил, это уменьшило бы то, что у Меня есть, настолько же, насколько игла, опущенная в море, уменьшает (количество его воды)! О рабы Мои, поистине, это — только ваши дела, которые Я исчислю для вас, а потом сполна воздам вам за них, и тогда пусть тот, кто обретёт благо, воздаст хвалу Аллаху, а кто обретёт нечто иное, пусть не пеняет ни на кого, кроме самого себя!».",
   "tr": "Ebû Zer -radıyallahu anh-'dan rivayet edildiğine göre; Nebi -sallallahu aleyhi ve sellem-’in Allah Teâlâ'dan rivayet ettiği hadiste Allah Teâlâ şöyle buyurmuştur: «Ey Kullarım! Ben zulmü nefsime haram kıldım ve sizin aranızda da haram kıldım, - birbirinize zulmetmeyin. Ey kullarım! Hepiniz dalalettesiniz. Ancak benim hidayet ettiğim müstesna. Benden hidayet isteyin, size hidayet edeyim. Ey kullarım! Hepiniz açsınız, ancak benim yedirdiğim müstesna. Benden yemek isteyin, sizi yedireyim. Ey kullarım! Hepiniz çıplaksınız, ancak benim giydirdiğim müstesna. Benden elbise giydirmemi isteyin, sizi giydireyim. Ey kullarım! Siz gece gündüz hata ediyorsunuz ve ben günahların hepsini bağışlıyorum. Benden bağışlanma isteyin, sizi bağışlayayım. Ey kullarım! Siz bana zarar veremezsiniz ve bana fayda da veremezsiniz. Ey kullarım! Eğer sizden evvelkiler, son olarak gelenleriniz, insanlarınız, cinleriniz içinizdeki en takva sahibi bir adamın kalbi üzere olsa bu benim mülküme hiç bir şey ilave etmez. Ey kullarım! Eğer sizden evvelkiler, son olarak gelenleriniz, insanlarınız, cinleriniz içinizden en fasık bir adamın kalbi üzere olsanız benim mülkümden bir şeyi eksiltmez. Ey kullarım! Eğer sizden evvelkiler, son olarak gelenleriniz, insanlarınız, cinleriniz bir yerde toplanıp benden istese, herkese istediğini veririm de bu benim katımdakilerden ancak, iğnenin denize daldırıldığı zaman denizden eksilttiği kadar eksiltir. Ey kullarım! Yaptıklarınız ancak sizin amellerinizdir, ben onları yazıyorum, sonra size tam karşılığını vereceğim. Kim bir hayır bulursa Allah’a hamt etsin. Kim bundan başka bir şey bulursa, nefsinden başkasını kınamasın.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "هذا الحديث مما يرويه النبي صلى الله عليه وسلم عن ربه، ويسمى بالحديث القدسي أو الإلهي، وهو الذي لفظه ومعناه من الله، غير أنه ليست فيه خصائص القرآن التي امتاز بها عما سواه ، من التعبد بتلاوته والطهارة له والتحدي والإعجاز وغير ذلك.",
    "ما يحصل للعباد من علم أو اهتداء، فبهداية الله وتعليمه.",
    "ما أصاب العبد من خير فمن فضل الله تعالى، وما أصابه من شر فمن نفسه وهواه.",
    "من أحسن فبتوفيق الله، وجزاؤه فضل من الله فله الحمد، ومن أساء فلا يلومن إلا نفسه."
   ],
   "az": [
    "Bu hədis Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) Rəbbindən rəvayət etdiyi hədislərdən biridir. Bu hədislər Qüdsü və ya İlahi hədis adlanır ki, ləfzi və mənası Allahdandır. Lakin bu hədislərdə Quran oxumaq savabı kimi, ona dəstəmazlı toxunmaq kimi, Quranın əhkamlarına əməl etmək kimi, bəlağəti və ecazkarlığı kimi fərqli xüsusiyyətləri yoxdur.",
    "Qulun əldə etdiyi elm və hidayət, Allahın hidayəti və təlimi ilə baş verir.",
    "Qulun xeyirə nail olması uca Allahın lütfündən, başına gələn  şər isə öz nəfsindən və nəfsinin tamahındandır.",
    "Kim xeyir iş görərsə, bu Allahın onu müvəffəq etməsinə görədir,  mükafatı Onun lütfüdür və həmd Ona məxsusdur. Kim də pis əməl sahibidirsə, özündən başqa heç kimi qınamasın."
   ],
   "en": [
    "This is one of the Hadīths the Prophet (may Allah's peace and blessings be upon him) narrated about his Lord. It is called a Qudsi or divine Hadīth, and its wording and meaning are attributed to Allah. However, Qudsi Hadīths do not possess the traits of the Qur'an, which is distinguished from anything else, such as reciting it as a form of worship, getting purified for it, presenting it as a challenge, its miraculousness, etc.",
    "Any knowledge or guidance that people possess comes from Allah’s guidance and teaching.",
    "Any good that happens to a person comes from Allah's grace, and any evil that afflicts him stems from his soul and vain desire.",
    "Whoever acts rightly is due to guidance from his Lord, and the good recompense he gets is a favour from Allah, to Whom all praise is due. And whoever does wrong should not blame anyone but himself."
   ],
   "ru": [
    "Этот хадис является одним из тех, которые Пророк (да благословит его Аллах и приветствует) передал от своего Господа. Подобные хадисы называются аль-кудсий (священный) или аль-иляхий (божественный). Это означает, что его слова и смысл принадлежат Аллаху, но он не обладает такими же характеристиками, как Коран, которые отличают его от любых других преданий. К этим отличительным качествам Корана относится осуществление поклонения его чтением, необходимость находиться в состоянии ритуальной чистоты для его чтения, его феноменальность и невозможность его повторить, неподражаемость и чудо его аятов и другие особенности.",
    "Всё знание и верное руководство, которое обретают рабы Аллаха, происходит по наставлению Аллаха на это верное руководство и обучению Аллахом раба этим знаниям.",
    "Всякое благо, выпадающее на долю раба, происходит по милости Всевышнего Аллаха, а всякое зло, постигающее раба, происходит по вине его самого и его страстей.",
    "Тот, кто совершает добро, делает это с помощью Аллаха, и наградой ему будет милость от Аллаха, и вся хвала Ему. А тот, кто совершает зло, пусть не винит никого, кроме себя."
   ],
   "tr": [
    "Bu hadis, Nebi -sallallahu aleyhi ve sellem-'in Rabbinden rivayet ettiği bir hadistir. Kutsi ya da ilahi hadis olarak isimlendirilir. Lafzı ve manası Yüce Allah'a aittir. Ancak Kur'an-ı Kerim'i diğerlerinden ayıran; okunduğunda sevap kazanılan, taharet üzere dokunulması gereken, insanların benzerini getiremeyecekleri hususunda meydan okunan mucizevi bir kitap olmasıdır.",
    "Kulların elde ettikleri hidayet ve ilim, Yüce Allah'ın hidayeti ve öğretmesindendir.",
    "Kulun elde ettiği her hayır Allah Teâlâ'nın lütfudur. Kula isabet eden her şer de nefsi ve hevasından dolayıdır.",
    "Kime iyilikte bulunulursa Allah'ın muvaffak kılmasıyladır ve verilen mükâfat Allah'ın lütfudur ve kulun Allah'a hamt etmesi gerekir. Kim de yaptığı amellere karşılık kötülük bulursa kendisinden başka kimseyi suçlamasın."
   ]
  }
 },
 "25": {
  "title": {
   "ar": "أوليس قد جعل الله لكم ما تصدقون؟ إن بكل تسبيحة صدقة، وكل تكبيرة صدقة، وكل تحميدة صدقة، وكل تهليلة صدقة، وأمر بالمعروف صدقة، ونهي عن منكر صدقة، وفي بضع أحدكم صدقة",
   "az": "Məgər Allah sizə sədəqə edəcək şey verməmişdirmi?! Həqiqətən, hər bir təsbih (sübhənallah kəlməsi) sədəqədir, hər bir təkbir (Allahu Əkbər kəlməsi) sədəqədir, hər bir təhmid (Əlhəmdulilləh kəlməsi) sədəqədir, hər bir təhlil (\"Lə iləhə illəllah\" kəlməsi) sədəqədir, yaxşılığı əmr etmək sədəqədir, pis işlərdən çəkindirmək sədəqədir, habelə, sizdən birinizin (öz zövcəsi ilə) yaxınlıq etməsi də sədəqədir",
   "en": "Has Allah not provided for you that which you can give as charity? Every Tasbīh (saying: Glory be to Allah) is charity; every Takbīr (saying: Allah is the Greatest) is charity; every Tahmīd (saying: Praise be to Allah) is charity; and every Tahlīl (saying: There is no God but Allah) is charity. Enjoining good is charity, forbidding evil is charity, and even in fulfilling the sexual desire of one of you there is charity",
   "ru": "“А разве Аллах не дал вам то, посредством чего вы можете подавать милостыню? Поистине, каждое произнесение слов ‹Пречист Аллах› — милостыня, и каждое произнесение слов ‹Аллах Велик› — милостыня, и каждое произнесение слов ‹хвала Аллаху› — милостыня, и каждое произнесение слов ‹нет бога, кроме Аллаха› — милостыня, и побуждение к одобряемому — милостыня, и удержание от порицаемого — милостыня, и даже близость [с женой] записывается любому из вас как поданная милостыня”",
   "tr": "Allah sizin için sadaka verilecek şeyleri zaten belirlemedi mi? Her tesbih bir sadaka, her tekbir bir sadaka, her hamd bir sadaka, her tehlil (Lâ ilahe illallah) bir sadaka, iyiliği emretmek bir sadaka, kötülükten sakındırmak bir sadakadır. Sizden birinizin cinsi münasebetinde bile sadaka vardır."
  },
  "text": {
   "az": "Əbu Zər (Allah ondan razı olsun) belə demişdir: Peyğəmbərin (sallallahu aleyhi va səlləm) səhabələrindən bir dəstə adam ona bele dedi: “Ey Allahın Rəsulu, var-dövlət sahibləri bizdən çox savab qazanırlar. Onlar bizim kimi namaz qılır, bizim kimi oruc tutur və üstəlik mallarının artığını sədəqə verirlər”. Peyğəmbər (sallallahu aleyhi va səlləm) dedi: \"Məgər Allah sizə sədəqə edəcək şey verməmişdirmi?! Həqiqətən, hər bir təsbih (sübhənallah kəlməsi) sədəqədir, hər bir təkbir (Allahu Əkbər kəlməsi) sədəqədir, hər bir təhmid (Əlhəmdulilləh kəlməsi) sədəqədir, hər bir təhlil (\"Lə iləhə illəllah\" kəlməsi) sədəqədir, yaxşılığı əmr etmək sədəqədir, pis işlərdən çəkindirmək sədəqədir, habelə, sizdən birinizin (öz zövcəsi ilə) yaxınlıq etməsi də sədəqədir\". Səhabələr soruşdular: “Ey Allahın Rəsulu! Birimiz (öz zövcəsi ilə) yaxınlıq edir və buna görə savabmı qazanır?” Peyğəmbər (sallallahu aleyhi va səlləm) belə dedi: \"Məgər haram yolla yaxınlıq etdikdə, buna görə günah qazanmır?! Eləcə də, halalı ilə yaxınlıq etdikdə, savab qazanır\".",
   "en": "Abu Dharr (may Allah be pleased with him) reported: Some of the Companions of the Prophet (may Allah's peace and blessings be upon him) said to the Prophet (may Allah's peace and blessings be upon him): O Messenger of Allah, the wealthy have taken all the rewards. They pray as we pray, fast as we fast, and give charity from their surplus wealth. He said: \"Has Allah not provided for you that which you can give as charity? Every Tasbīh (saying: Glory be to Allah) is charity; every Takbīr (saying: Allah is the Greatest) is charity; every Tahmīd (saying: Praise be to Allah) is charity; and every Tahlīl (saying: There is no God but Allah) is charity. Enjoining good is charity, forbidding evil is charity, and even in fulfilling the sexual desire of one of you there is charity.\" They said: O Messenger of Allah, does one of us fulfill his desire and get rewarded for it? He said: \"Do you not see that if he were to fulfill it in a forbidden way, would he incur a sin? Similarly, if he fulfills it lawfully, he will have a reward.\"",
   "ru": "Абу Зарр (да будет доволен им Аллах) передаёт: «Люди из числа сподвижников Пророка (мир ему и благословение Аллаха) сказали Пророку (мир ему и благословение Аллаха): “О Посланник Аллаха! Состоятельным достанется вся награда, ведь они молятся, как молимся мы, и постятся, как постимся мы, но при этом они ещё и отдают в качестве милостыни излишки своего имущества!” Он сказал: “А разве Аллах не дал вам то, посредством чего вы можете подавать милостыню? Поистине, каждое произнесение слов ‹Пречист Аллах› — милостыня, и каждое произнесение слов ‹Аллах Велик› — милостыня, и каждое произнесение слов ‹хвала Аллаху› — милостыня, и каждое произнесение слов ‹нет бога, кроме Аллаха› — милостыня, и побуждение к одобряемому — милостыня, и удержание от порицаемого — милостыня, и даже близость [с женой] записывается любому из вас как поданная милостыня”. Его спросили: “О Посланник Аллаха! Неужели удовлетворение страсти может быть записано любому из нас как поданная милостыня?” Он ответил: “Если бы он удовлетворил её запретным образом, разве ему не записался бы грех? Так же и когда он удовлетворяет страсть дозволенным образом, ему полагается награда”».",
   "tr": "Ebû Zer -radıyallahu anh-'dan rivayet edildiğine göre; Nebî -sallallahu aleyhi ve sellem-’in ashabından bazı kişiler, Nebî -sallallahu aleyhi ve sellem-’e şöyle dediler: \"Ya Rasûlallah! Zenginler sevapları alıp götürdüler. Zira bizim kıldığımız gibi namaz kılıyor, bizim gibi oruç tutuyor ve fazladan sahip oldukları malları sadaka olarak veriyorlar.\" Nebî -sallallahu aleyhi ve sellem- cevaben onlara şöyle buyurdu: « Allah sizin için sadaka verilecek şeyleri zaten belirlemedi mi? Her tesbih bir sadaka, her tekbir bir sadaka, her hamd bir sadaka, her tehlil (Lâ ilahe illallah) bir sadaka, iyiliği emretmek bir sadaka, kötülükten sakındırmak bir sadakadır. Sizden birinizin cinsi münasebetinde bile sadaka vardır. » Sahabeler: \"Ya Rasûlallah! Birimiz şehvetini giderdiğinde, onda da ecir varmı? diye sordu. Nebî -sallallahu aleyhi ve sellem- şöyle buyurdu: «Ne dersiniz? Bir kimse şehvetini haram işleyerek (zina ederek)  giderirse, o kimse günaha girer mi? İşte aynı şekilde şehvetini helalde giderdiği zaman da o kimseye ecir verilir.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "تنافُس الصحابة على فعل الخيرات، وحرصهم في نيل عظيم الأجر والفضل من عند الله تعالى.",
    "كثرة وجوه أعمال الخير، وأنها تشمل كلَّ عمل يقوم به المسلم بنية صالحة وقَصْد حَسَن.",
    "يسر الإسلام وسهولته، فكل مسلم يجد ما يَعمله ليطيع الله به.",
    "قال النووي: وفي هذا دليل على أنَّ المباحات تصير طاعات بالنيات الصادقات، فالجماع يكون عبادة إذا نَوَى به قضاء حقّ الزوجة ومعاشرتها بالمعروف الذي أمر الله تعالى به، أو طلب ولد صالح، أو إعفاف نفسه أو إعفاف الزوجة ومنعهما جميعًا من النظر إلى حرام، أو الفكر فيه، أو الهم به، أو غير ذلك من المقاصد الصالحة.",
    "ضرب المثل والقياس؛ ليكون أوضح وأوقع في نفس السامع."
   ],
   "az": [
    "Səhabələrin xeyir işlərdə bir-birləri ilə yarışması və Uca Allahın böyük mükafatını və lütfünü qazanmağa həris olmaları.",
    "Xeyir işlərin çoxluğu və onların, müsəlmanın saleh niyyət və gözəl məqsədlə etdiyi hər bir əməli əhatə etməsi.",
    "İslamın asanlığı və rahatlığı. Belə ki, hər bir müsəlman Allaha itaət etmək üçün edə biləcək əməl tapa bilər.",
    "ən-Nəvəvi belə demişdir: Bu hədisdə mübah işlərin ixlaslı niyyətlərlə ibadətə çevrilməsinə dair dəlil vardır. Belə ki, insan, zövcəsi ilə yaxınlıq edərkən, əgər bunu zövcənin haqqını ödəmək və onunla Allahın əmri olan \"gözəl şəkildə\" davranmaq, saleh övlad istəmək, özünü və həyat yoldaşını günahdan qorumaq, harama baxmaqdan, haram düşüncələrdən, istəklərdən çəkinmək və ya digər bunun kimi saleh məqsədlərlə edərsə, o zaman bu, ibadət sayılır.",
    "Dinləyənə daha aydın və qəlbinə daha təsirli olması üçün misal və qiyasdan istifadə edilməsi."
   ],
   "en": [
    "The Companions competed with one another in doing good deeds and were keen on attaining great rewards and favor from Allah Almighty.",
    "The abundance of the fields of goodness and the fact that they include every act that a Muslim does with a righteous intention and for a good purpose.",
    "The ease and simplicity of Islam, for every Muslim can find something to do in obedience to Allah.",
    "An-Nawawi said: This is evidence that permissible actions can become acts of obedience through sincere intentions. Sexual intercourse with one's spouse becomes an act of worship if the person intends to fulfill the rights of the wife, treat her kindly as Allah Almighty has commanded, seek a righteous child, maintain one's or the wife's chastity, or prevent both from looking at the forbidden, thinking about it, or desiring it, or for any other righteous purpose.",
    "Giving examples and using analogies to make the topic clearer and of a stronger impact on the listener."
   ],
   "ru": [
    "Сподвижники состязались в благих делах и стремились получить огромную награду и снискать милость Всевышнего Аллаха.",
    "Множество разновидностей благих деяний: к ним относится всякое деяние, которое мусульманин совершает с благим и правильным намерением.",
    "Лёгкость ислама, так что каждый мусульманин найдёт для себя проявления покорности Аллаху, которые соответствуют его положению.",
    "Ан-Навави сказал: «В хадисе содержится доказательство того, что разрешённые действия становятся поклонением благодаря правильным намерениям. И даже половое сношение может засчитаться человеку как поклонение, если он совершает его с намерением соблюсти право жены и проявить хорошее отношение к ней, которое повелевает Всевышний Аллах, или в надежде получить праведное потомство или помочь в соблюдении целомудрия себе или жене и удержать таким образом её и себя от того, чтобы смотреть на запретное, думать о нём или стремиться совершить его, или с иной благой целью».",
    "Приведение примеров и проведение аналогий, дабы слушатели лучше поняли сказанное и оно произвело на них более сильное впечатление."
   ],
   "tr": [
    "Sahabeler hayır işlerinde yarışıyorlar, Allah Teâlâ katındaki büyük sevabı ve lütfu kazanmak için can atıyorlardı.",
    "İyiliğin pek çok çeşidi vardır ve bunlar bir Müslümanın iyi niyet ve güzel bir amaçla yaptığı her eylemi kapsar.",
    "İslam; kolay ve müsamahakâr bir dindir, bu yüzden her Müslüman Allah'a itaat etmek için kolayına gelen bir amel bulur.",
    "Nevevî şöyle demiştir: Bu (hadis), mübah olan şeylerin, samimi niyetlerle yapıldığında ibadet hâline geldiğine delildir. Örneğin, cinsel ilişki, eğer niyeti eşin hakkını yerine getirmek ve onunla Allah’ın emrettiği şekilde geçinmek, hayırlı bir evlat istemek, kendi nefsi veya eşini korumak ve her ikisini de harama bakmaktan men etmek, haramı düşünmekten veya arzulamaktan alıkoymak ya da başka hayırlı maksatlar için olursa ibadet sayılır.",
    "Dinleyici üzerinde daha net ve etkili bir izlenim bırakması amacıyla örnekleme ve benzetme yapılmıştır."
   ]
  }
 },
 "26": {
  "title": {
   "ar": "كل سلامى من الناس عليه صدقة",
   "az": "İnsandakı hər bir oynaq sümüyünə görə sədəqə vermək lazımdır",
   "en": "There is a charity to be given for each joint of the human body",
   "ru": "На каждом суставе людей лежит обязанность подавать милостыню",
   "tr": "İnsanın her bir eklemi adına sadaka vermesi gerekir"
  },
  "text": {
   "az": "Əbu Hureyradan (Allah ondan razı olsun) Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) belə söylədiyi rəvayət edilir: \"İnsanın oynaqlarından hər biri üçün bir sədəqə vardır. Günəşin doğduğu hər gün iki insanın arasında ədalətlə hökm verməyin sədəqədir. Bir kişiyə öz miniyinə minməkdə yardım etməyin və ya onun əşyasını qaldırıb miniyinin üzərinə qoymağın sədəqədir. Gözəl söz sədəqədir. Namaz qılmağa getdikdə atdığın hər bir addım sədəqədir. Yoldan insanlara əziyyət verən şeyi kənarlaşdırmağın sədəqədir\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Charity is due upon every joint in a person's body each day the sun rises: to judge justly between two people is a charity. To help a man with his mount, lifting him onto it or hoisting up his belongings onto it, is a charity. Saying a good word is a charity. Every step that you take towards the prayer is a charity, and removing a harmful object from the road is a charity.\"",
   "ru": "Абу Хурайра (мир ему и благословение Аллаха) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: «Каждый день, когда восходит солнце, следует давать милостыню за столько суставов, сколько их [имеется в телах] людей: [если] ты проявишь справедливость между двумя [людьми, это будет] милостыня, и [если] ты поможешь человеку сесть на верховое животное или погрузишь на [животное] его поклажу, [это будет] милостыня, и доброе слово — милостыня, и за каждый шаг, который ты делаешь на пути к молитве, [тебе записывается] милостыня, и когда ты убираешь с пути то, что причиняет людям вред, [тебе тоже записывается] милостыня»",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «İnsanın her bir eklemi için sadaka gerekir:  Güneşin doğduğu her gün iki kişinin arasını bulman, (haklarında adaletle hükmetmen) bir sadakadır. Bir kimseye bineğine binerken yardımcı olman veya yükünü hayvanına yüklemesine yardım etmen bir sadakadır. Güzel bir söz söylemek sadakadır. Namaza giderken attığın her adıma bir sadaka sevabı vardır. Gelip geçenleri rahatsız eden bir şeyi yoldan alıp kaldırman bir sadakadır.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "تركيب عظام الآدمي وسلامتها من أعظم نعم الله تعالى عليه، فيحتاج كل عظم منها إلى تصدق عنه بخصوصه ليتم شكر تلك النعمة.",
    "الترغيب في تجديد الشكر كل يوم لدوام تلك النعم.",
    "الترغيب في المداومة على النوافل والصدقات كل يوم.",
    "فضل الإصلاح بين الناس.",
    "الحث على معونة الرجل أخاه؛ لأن معونته إياه صدقة.",
    "الحث على حضور الجماعات والمشي إليها، وعمارة المساجد بذلك.",
    "وجوب احترام طرق المسلمين بتجنب ما يؤذيهم أو يضر بهم."
   ],
   "az": [
    "İnsan sümüklərinin quruluşu və sağlamlığı Uca Allahın ona verdiyi ən böyük nemətlərdən biridir. Bu nemətə  tam şükür etmək üçün hər bir sümüyə görə xüsusi olaraq bir sədəqə verməyə ehtiyac vardır.",
    "Bu nemətlərin davamlı olduğuna görə hər gün şükürü təzələməyə təşviq etmək.",
    "Hər gün nafilə ibadətlər etmək və sədəqə verməkdə davamlı olmağa təşviq etmək.",
    "İnsanların arasını islah etməyin fəziləti.",
    "İnsanı, qardaşına kömək etməyə təşviq etmək; çünki, ona kömək etməyi sədəqədir.",
    "İnsanları camaat namazlarında iştirak etməyə və ona tərəf getməyə və bununla məscidləri abadlaşdırmağa təşviq etmək.",
    "Müsəlmanlara əziyyət və ya zərər verən hər şeydən uzaq durmaqla, onların (üzərində gəzdiyi) yollarına hörmət etməyin vacibliyi."
   ],
   "en": [
    "The structure of the bones of human beings and their soundness are among the greatest blessings of Allah Almighty upon them. Hence, each bone needs charity to be given on its behalf to show due gratitude for such a blessing.",
    "Encouraging the act of renewing gratitude daily to maintain such blessings.",
    "Encouraging the constant observance of voluntary acts of worship and charity on a daily basis.",
    "The merit of reconciling between people.",
    "Encouraging a Muslim to help his fellow Muslim as this counts as a charity.",
    "Encouraging the attendance of the congregational prayers and walking thereto and maintaining mosques.",
    "It is obligatory to respect the Muslims' roads by avoiding what hurts or harms them."
   ],
   "ru": [
    "Строение человеческих костей и их здоровье относятся к величайшим милостям Аллаха, и каждая кость нуждается в том, чтобы за неё подавалась милостыня в качестве благодарности за эту милость.",
    "Побуждение к ежедневному обновлению благодарности, дабы обеспечить постоянство этой милости.",
    "Побуждение к каждодневному совершению дополнительного поклонения и милостыни.",
    "Достоинство примирения людей.",
    "Побуждение человека к оказанию помощи своему брату по вере, потому что помощь эта записывается ему как поданная милостыня.",
    "Побуждение к посещению коллективных молитв, приходу на них пешком и оживлению мечетей посредством них.",
    "Обязанность уважительно относиться к дорогам мусульман, избегая на них всего того, что может причинить людям беспокойство или нанести им вред."
   ],
   "tr": [
    "İnsan kemiklerinin yapısı ve bütünlüğü, Allah Teâlâ'nın insana bahşettiği en büyük nimetlerinden biridir. Dolayısıyla bu nimetin şükrünü yerine getirmek adına her bir kemik için sadaka verilmesi gerekir.",
    "Bu nimetlerin devamlılığı için her gün şükür etmeyi yenilemek teşvik edilmiştir.",
    "Her gün nafile ibadetlere ve sadaka vermeye devam etmek teşvik edilmiştir.",
    "İnsanlar arasını ıslah etmenin fazileti ifade edilmiştir.",
    "Bir adamın din kardeşine yardım etmesi teşvik edilmiştir. Çünkü kardeşine yaptığı yardım sadakadır.",
    "Cemaatle kılınan namazlara katılmak, camiye yürüyerek gitmek ve bu şekilde camileri canlı tutmak teşvik edilmiştir.",
    "Müslümanların yollarına zarar verecek veya onlara eziyet edecek şeylerden kaçınarak yollarına saygı göstermek gerekir."
   ]
  }
 },
 "27": {
  "title": {
   "ar": "البر: حسن الخلق، والإثم ما حاك في صدرك، وكرهت أن يطلع عليه الناس",
   "az": "Yaxşılıq: gözəl əxlaqdır. Günah isə qəlbini narahat edən və insanların bilməsini istəmədiyin şeydir",
   "en": "Righteousness is good character, and sin is what wavers in your heart, and you dislike that people know about it",
   "ru": "Праведность — это благонравие, а греховное — это то, что теребит твою душу, и ты не желаешь, чтобы об этом узнали люди",
   "tr": "Birr: Güzel ahlaktır. Günah, nefsinde tereddüt yaşayıp, sıkıldığın ve insanların bilmesinden hoşlanmadığın şeydir"
  },
  "text": {
   "az": "Nəvvas bin Siman (Allah ondan razı olsun) rəvayət edir ki, Peyğəmbər (salləllahu aleyhi va səlləm) belə demişdir: \"Yaxşılıq: gözəl əxlaqdır. Günah isə qəlbini narahat edən və insanların bilməsini istəmədiyin şeydir\". Vabisə bin Mə'bəd (Allah ondan razı olsun) belə demişdir: Bir gün mən Rəsulullahın (salləllahu aleyhi va səlləm) yanına gəldim və O, məndən soruşdu: \"Sən yaxşılıq və günah barəsində soruşmağa gəlmisən?\". Mən: “Bəli!” – deyə cavab verdikdə, Rəsulullah (salləllahu aleyhi va səlləm) belə buyurdu: \"(Bunu) Qəlbindən soruş! Yaxşılıq, insanın nəfsinin rahatlıq tapdığı və qəlbinin arxayın olduğu şeydir. Günah isə, nəfsində tərəddüd doğuran və sinəndə narahatlıq yaradan şeydir, hətta insanlar sənə (onun doğru olduğunu) təkrar-təkrar desələr də belə\".",
   "en": "An-Nawwās ibn Sim‘ān (may Allah be pleased with him) reported that the Prophet (ﷺ) said: \"Righteousness is good character, and sin is what wavers in your heart, and you dislike that people know about it.\" Wābisah ibn Ma‘bad (may Allah be pleased with him) reported: I went to the Messenger of Allah (ﷺ) and he said: \"You have come to inquire about righteousness and sin.\" I said: Yes. He said: \"Ask your heart. Righteousness is that which the soul feels at ease with and the heart feels tranquil about. And sin is that which wavers in your soul and causes uneasiness in your chest, even if people give you legal opinions and give you more opinions (in its favor).\"",
   "ru": "Ан-Наввас ибн Сим‘ан, да будет доволен им Аллах, передал, что Пророк, да благословит его Аллах и приветствует, сказал: «Праведность — это благонравие, а греховное — это то, что теребит твою душу, и ты не желаешь, чтобы об этом узнали люди» Вабиса ибн Ма‘бад, да будет доволен им Аллах, передал: «Однажды я пришёл к Посланнику Аллаха, да благословит его Аллах и приветствует, и он сказал: “Ты пришёл, чтобы спросить о благочестии и греховном?” Я ответил: “Да”. Он сказал: “Обратись за суждением к своему сердцу и своей душе”, — [повторив эти слова трижды], — “ибо благочестие есть то, в чём находит умиротворение душа и обретает спокойствие сердце, а греховное — это то, что теребит душу и волнует грудь, даже если люди неоднократно сочтут тебя правым”»",
   "tr": "Nevvâs b. Sem'ân el-Ensârî -radıyallahu anh-'dan rivayet edildiğine göre Nebî -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Birr: Güzel ahlaktır. Günah, nefsinde tereddüt yaşayıp, sıkıldığın ve insanların bilmesinden hoşlanmadığın şeydir.» Vâbisa b. Ma'bed -radıyallahu anh-’dan şöyle dediği rivayet edilmiştir: Rasûlullah –sallallahu aleyhi ve sellem-’e geldim, bana «İyilik ve günah hakkında soru sormak için mi geldin?» diye buyurdu. “Evet” dedim. Bunun üzerine şöyle buyurdu: «Kalbine sor. Birr: İyilik, nefsinin ve kalbinin huzur bulduğu şeydir. Günah ise, nefsinde tereddüt yaşayıp, sıkıldığın şeydir; insanlar sana fetva verse veya seni onaylasa bile.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الحثُّ على مكارم الأخلاق؛ لأنّ حسن الخلق من أعظم خصال البر.",
    "الحق والباطل لا يلتبس أمرُهما على المؤمن، بل يعرف الحق بالنور الذي في قلبه، وينفر عن الباطل فينكره.",
    "من علامات الإثم قلق القلب واضطرابه، وكراهة اطلاع الناس عليه.",
    "قال السندي: هذا في المشتبهات من الأمور التي لا يعلم الناس فيها بتعيين أحد الطرفين؛ وإلا فالمأمور به في الشرع من غير ظهور دليل فيه على خلاف ذلك من البر، والمنهي عنه كذلك من الإثم، ولا حاجة فيهما إلى استفتاء القلب وطمأنينته.",
    "المخاطَب في الحديث أصحاب الفطرة السليمة، لا أصحاب القلوب المنكوسة التي لا تعرف معروفًا ولا تنكر منكرًا إلا ما أُشرِبتْ من هواها.",
    "قال الطيبي: قيل فُسِّرَ البر في الحديث بمعان شتى، ففسَّره في موضع بما اطمأنت إليه النفس واطمأن إليه القلب، وفسره في موضع بالإيمان، وفي موضع بما يقربك إلى الله، وهنا بحسن الخلق، وفسر حسن الخلق: باحتمال الأذى وقلة الغضب وبسط الوجه وطيب الكلام، وكلها متقاربة في المعنى."
   ],
   "az": [
    "Gözəl əxlaqa təşviq etmək. Çünki gözəl əxlaq, yaxşılığın ən böyük göstəricilərindən biridir.",
    "Haqq ilə batil möminə qarışıq gəlməz. Əksinə, o, haqqı qəlbindəki nur ilə tanıyar, batildən isə uzaq durar və onu inkar edər.",
    "Günahın əlamətləridən biri də: qəlbin narahatlığı, təlaşı və insanların bunu bilməsini xoşlamamasıdır.",
    "əs-Sindi belə demişdir: Bu, insanların hansı tərəfin doğru olduğunu dəqiq bilmədiyi şübhəli işlər haqqındadır. Əks təqdirdə, şəriətdə əmr olunan və ona zidd heç bir dəlil olmadan şey, yaxşılıq hesab edilir. Eləcə də, qadağan edilən şey günahdır. Belə halda nə qəlbə müraciət etməyə, nə də onun rahatlıq tapmasına ehtiyac yoxdur.‏",
    "Hədisdə xitab olunan insanlar, sağlam fitrətə sahib olan insanlardır. Heç də qəlbi tərsinə dönmüş, yalnız nəfsinin istəklərinə uyğun olanı qəbul edən, yaxşılığı tanımayan və pisliyi inkar etməyən insanlar deyildir. ‏",
    "ət-Tibi belə demişdir: Hədisdəki (yaxşılıq) ləfzinin müxtəlif mənalarda izah edildiyi deyilmişdir. Belə ki, Peyğəmbər (sallallahu aleyhi və səlləm) (yaxşılıq) ləfzini bir yerdə \"nəfsin və qəlbin rahatlıq tapdığı şey olaraq\" - izah etmişdir. Bir yerdə imanla izah etmişdir. Digər bir yerdə insanı Allaha yaxınlaşdıran əməl ilə izah etmişdir. Bu hədisdə isə ‏(yaxşılıq) ləfzini gözəl əxlaq ilə izah etmişdir. Gözəl əxlaq isə insanlardan gələn əziyyətlərə səbr etmək, az qəzəblənmək, insalara təbəssüm etmək (mehriban üz ifadəsi), gözəl sözlər danışmaq və s. bu kimi gözəl xüsusiyyətlərlə izah edilmişdir. Bunların hamısı bir-birinə yaxın olan mənalardır."
   ],
   "en": [
    "Encouraging the act of adopting noble morals because good morals are among the greatest aspects of righteousness.",
    "The believer does not feel confused about the truth and falsehood; rather, he knows the truth through the light in his heart and turns away from falsehood and disapproves of it.",
    "Anxiety and uneasiness of the heart along with disliking the idea of making it known to people are among the signs of sinfulness.",
    "As-Sindi said: This applies to suspicious matters when people are not aware of the right choice. Otherwise, what is enjoined in the Shariah, without the existence of a relevant proof, falls under righteousness, and what is prohibited falls under sinfulness, and there is no need to refer to the heart and its tranquility in both cases.",
    "The Hadīth addresses those who possess a sound natural disposition, not those with reversed hearts that do not recognize what is good or reject what is evil except what is engraved therein of their whims.",
    "At-Tībi said: It was said that righteousness in the Hadīth was interpreted in various ways. He interpreted it in one position as what the soul and the heart feel at ease about. In another position, he interpreted it as faith, and in a different position as what brings you close to Allah, and here as good morals, and he defined good morals as the endurance of harm, the avoidance of anger, having a cheerful face, and speaking good words, which are all close in meaning."
   ],
   "ru": [
    "Побуждение к благим нравственным проявлениям, ибо благонравие относится к величайшим проявлениям благочестия.",
    "Для верующего истинное и ложное не смешивается, он знает истину благодаря свету в своём сердце, и он питает отвращение к ложному и осуждает.",
    "К признакам греха относится беспокойство и тревожность сердца и нежелание, чтобы люди знали об этом поступке.",
    "Ас-Синди сказал: «Это касается сомнительных дел, о которых людям точно неизвестно, греховны они или нет. В противном же случае, то, что предписано шариатом и в отношении чего не имеется доказательств обратного, относится к благочестию. А запрещённое в шариате относится к греховному. И в отношении этих двух категорий нет потребности слушать своё сердце и смотреть, спокойно ли оно в отношении данного действия».",
    "В хадисе содержится обращение к обладателям нормальной естественной природы, а не к обладателям извращённых сердец, которые не одобряют одобряемое религией и не порицают порицаемое религией, и вообще признают лишь то, что соответствует их страстям.",
    "Ат-Тыби сказал: «Учёные сказали, что упомянутому в хадисе благочестию дано несколько толкований. Согласно одному из толкований, это то, в отношении чего спокойны душа и сердце. Согласно другому, подразумевается вера. Согласно ещё одному толкованию, это то, что приближает тебя к Аллаху. Здесь же сказано, что это благонравие. А благонравие толкуется как терпеливое перенесение обид, сдерживание гнева, приветливое выражение лица и произнесение благих слов, а все эти понятия близки по смыслу»."
   ],
   "tr": [
    "Hadis, güzel ahlakı teşvik etmiştir. Çünkü güzel ahlak, iyiliğin en önemli özelliklerinden biridir.",
    "Hak ve batıl, Mümin için karışmaz; hakkı, kalbindeki nurla tanır ve batıldan uzak durur, onu reddeder.",
    "Günahın alametlerinden biri, kalbin huzursuz ve çalkantılı olması, ayrıca insanların bunu görmesini istememektir.",
    "Sindî şöyle demiştir: \"Bu (hadis), insanların hangi tarafın doğru olduğu hususunda kesin bilgiye sahip olmadıkları şüpheli konularla ilgilidir. Aksi takdirde şeriatta bir şey emredilmiş aksini gösteren bir delil açıkça bulunmuyorsa bu iyilik kapsamına girer. Yasaklanan şey de aynı böyledir, o da günah/kötülük kapsamına girer. Bu gibi durumlarda kalbe danışmaya veya onun huzur bulmasına gerek yoktur.\"",
    "Hadiste bahsedilen kimseler, temiz bir fıtrat üzere olan kimselerdir; yoksa, hevâ sahibi, marufu tanımayan, münkerden sakındırmayan kalbi altüst olmuş kimseler değildir.",
    "Et-Tîbî şöyle demiştir: Denilmiştir ki; hadiste geçen ‘birr’ (iyilik) çeşitli anlamlarla açıklanmıştır. Bir yerde, nefse huzur veren ve kalbin yatıştığı şey olarak tefsir edilmiştir; başka bir yerde iman olarak; başka bir yerde seni Allah’a yaklaştıran şey olarak; burada ise güzel ahlâk olarak açıklanmıştır. Güzel ahlâk ise; eziyete katlanmak, öfkeye hakim olmak, güler yüzlü ve sözlü olmak şeklinde tarif edilmiştir. Bütün bu anlamlar, birbirine yakın anlamlardır."
   ]
  }
 },
 "28": {
  "title": {
   "ar": "أوصيكم بتقوى الله، والسمع والطاعة، وإن تأمر عليكم عبد، فإنه من يعش منكم بعدي فسيرى اختلافا كثيرا، فعليكم بسنتي وسنة الخلفاء الراشدين المهديين",
   "az": "“Sizə Allahdan qorxmağı, əmiriniz bir kölə olsa belə, ona tabe olub, itaət etməyi tövsiyyə edirəm. Məndən sonra sizdən kim yaşasa çoxlu ixtilaflar görəcəkdir. Belə olduğu təqdirdə siz mənim və doğru yolda olan raşidi xəlifələrin yoluna tabe olun",
   "en": "I advise you to fear Allah, and to listen and obey even if a slave is appointed as your leader. Whosoever among you shall live after me will see much discord. So hold fast to my Sunnah and the Sunnah of the Rightly-Guided Caliphs",
   "ru": "“Я завещаю вам бояться Великого и Всемогущего Аллаха, слушаться и повиноваться, даже если повелевать вами будет раб! Поистине, тот из вас, кто проживёт [долго] после меня, увидит много раздоров, и поэтому вам следует придерживаться моей сунны и сунны праведных халифов, ведомых правильным путём,",
   "tr": "Size; Allah’a karşı takvalı olmanızı, başınıza bir köle bile yönetici olsa, onu dinleyip itaat etmenizi tavsiye ederim. Benden sonra pek çok ihtilaf göreceksiniz. O zaman sizin üzerinize gerekli olan, benim sünnetime ve doğru yolda olan Hulefâ-i Râşidîn'in sünnetine sarılmanızdır"
  },
  "text": {
   "az": "Əbu Nəcih İrbəd bin Səriyə (Allah ondan razı olsun) demişdir: Rəsulullah (sallallahu aleyhi va səlləm) bizə elə təsirli bir moizə etdi ki, bundan qəlblər titrədi və gözlər yaşla doldu. Biz: “Ey Allahın elçisi, sanki bu, vidalaşan birinin moizəsidir. Elə isə bizə tövsiyə et!” – dedik. Rəsulullah (sallallahu aleyhi va səlləm) belə dedi: “Sizə Allahdan qorxmağı, əmiriniz bir kölə olsa belə, ona tabe olub, itaət etməyi tövsiyyə edirəm. Məndən sonra sizdən kim yaşasa çoxlu ixtilaflar görəcəkdir. Belə olduğu təqdirdə siz mənim və doğru yolda olan raşidi xəlifələrin yoluna tabe olun. Bundan azı dişlərinizlə yapışın. Dinə əlavə edilmiş yeniliklərdən çəkinin, çünki hər bir yenilik zəlalətdir”.",
   "en": "Abu Najīh al-‘Irbād ibn Sāriyah (may Allah be pleased with him) reported: The Messenger of Allah (ﷺ) gave us an exhortation at which hearts trembled and eyes shed tears. So we said: O Messenger of Allah, it is as though this is the exhortation of one bidding farewell; so advise us. He said: \"I advise you to fear Allah, and to listen and obey even if a slave is appointed as your leader. Whosoever among you shall live after me will see much discord. So hold fast to my Sunnah and the Sunnah of the Rightly-Guided Caliphs, and cling to them firmly. Beware of new things (in religion) because every religious innovation is a misguidance.\"",
   "ru": "Абу Наджих аль-‘Ирбад ибн Сарийа, да будет доволен им Аллах, передал: «[Однажды] Посланник Аллаха, да благословит его Аллах и приветствует, обратился к нам с увещеванием, от которого сердца наши испытали страх, а из глаз потекли слёзы, и мы сказали: “О Посланник Аллаха, это похоже на увещевание прощающегося, так дай же нам наставление!” Он сказал: “Я завещаю вам бояться Великого и Всемогущего Аллаха, слушаться и повиноваться, даже если повелевать вами будет раб! Поистине, тот из вас, кто проживёт [долго] после меня, увидит много раздоров, и поэтому вам следует придерживаться моей сунны и сунны праведных халифов, ведомых правильным путём, вцепившись в неё коренными зубами. И тщательно избегайте новшеств в делах [религии], [ибо каждое новшество — это ересь], и каждая ересь — это заблуждение”»",
   "tr": "Ebû Necîh İrbâd b. Sâriye -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- bize etkileyici bir hutbe verdi, kalpler ürperdi, gözlerimiz yaşla doldu. Biz de; \"Ey Allah'ın Rasûlü! Bu veda eden birisinin hutbesine benziyor dedik. Bize nasihat et.\" O da şöyle buyurdu: «Size; Allah’a karşı takvalı olmanızı, başınıza bir köle bile yönetici olsa, onu dinleyip itaat etmenizi tavsiye ederim. Benden sonra pek çok ihtilaf göreceksiniz. O zaman sizin üzerinize gerekli olan, benim sünnetime ve doğru yolda olan Hulefâ-i Râşidîn'in sünnetine sarılmanızdır. Bu sünnetlere azı dişlerinizle sımsıkı sarılın. Sonradan ortaya çıkarılmış şeylerden (bidatlerden) şiddetle kaçının. Sonradan çıkarılmış (din adına) her şey bidattir. Her bidat de sapıklıktır.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "أهمية التَّمَسُّكِ بالسُّنّة واتباعها.",
    "العناية بالمواعظ وترقيق القلوب.",
    "الأمر باتباع الخُلَفاء الراشدين المهديين الأربعة مِن بعده، وهم أبو بكر وعمر وعثمان وعلي رضي الله عنهم.",
    "النهيُ عن الابتداع في الدِّين، وأنّ كل البدع ضلالة.",
    "السمع والطاعة لمَن تولَّى أمر المؤمنين في غير معصية.",
    "أهمية تقوى الله عز وجل في كل الأوقات والأحوال.",
    "الاختلاف واقع في هذه الأمة، وعند حدوثِهِ يلزم الرجوعُ إلى سُنّة رسول الله صلى الله عليه وسلم والخلفاء الراشدين."
   ],
   "az": [
    "Sünnəyə sarılmaq və ona tabe olmağın əhəmiyyəti.",
    "Moizələrə və qəlblərin yumşalmasına verilən önəm.",
    "Ondan sonra gələn raşidi xəlifələrinə - Əbu Bəkr əs-Siddiq, Ömər bin Əl-Xəttab, Osman bin Əffan və Əli bin Əbi Talibə (Allah onların hamısından razı olsun) tabe olmağın əmr edilməsi.",
    "Dində yeniliyin qadağan edilməsi və dindəki hər yeniliyin zəlalət olması.",
    "Möminlərə rəhbərlik edən şəxsə -günahlardan başqa- digər məsələlərdə tabe olub, itaət etməyin əmr edilməsi.",
    "Bütün zaman və hallarda izzət və cəlal sahibi olan Allahdan qorxmağın əhəmiyyəti.",
    "Bu ümmətdə ixtilaflar baş verəcək, bu baş verdikdə Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) və raşidi xəlifələrinin yoluna müraciət etməyin vacibliyi."
   ],
   "en": [
    "The importance of following and adhering to the Sunnah.",
    "Attention should be given to admonitions and softening of hearts.",
    "The commandment to follow the four rightly guided Caliphs, namely Abu Bakr, ‘Umar, ‘Uthmān, and ‘Ali (may Allah be pleased with them all), after the Prophet.",
    "The prohibition of introducing new things into the religion, and the fact that all religious innovations are misguidance.",
    "Hearing and obeying whoever is in charge of the believers without disobeying Allah.",
    "The importance of fearing Allah Almighty at all times and in all situations.",
    "Discord will inevitably occur in this Ummah and when it occurs, Muslims must refer and adhere to the Sunnah of the Prophet (may Allah's peace and blessings be upon him) and to that of the rightly guided Caliphs."
   ],
   "ru": [
    "Важность твёрдо держаться за Сунну и следовать ей.",
    "Особое внимание выделяется наставлениям и смягчению сердец.",
    "Повеление следовать праведным халифам, ведомым прямым путём, после Пророка (да благословит его Аллах и приветствует), а именно Абу Бакру, Умару, Усману и Али (да будет доволен ими Аллах).",
    "Запрет на нововведения в религии и утверждение того, что всякое нововведение — это заблуждение.",
    "Повиновение и послушание тому, кто назначен правителем верующих в том, что не является греховным.",
    "Важность богобоязненности перед Всемогущим и Великим Аллахом всегда и при любых обстоятельствах.",
    "В этой Умме происходят разногласия, и при их возникновении следует обращаться к Сунне Посланника Аллаха (да благословит его Аллах и приветствует) и праведных халифов."
   ],
   "tr": [
    "Sünnete sımsıkı sarılıp tabi olmanın önemi ifade edilmiştir.",
    "Vaaz vermeye ve kalpleri yumuşatmaya özen gösterilmelidir.",
    "Rasûlullah -sallallahu aleyhi ve sellem-'den sonra gelen hidayet üzere olan dört Raşid Halife'nin sünnetine tabi olmak emredilmiştir. Onlar Ebû Bekir, Ömer, Osman ve Ali -radıyallahu anhum-'dur.",
    "Dinde bidat çıkarmak yasaklanmıştır. Çünkü her bidat sapıklıktır.",
    "Günah olmayan hususlarda Müminlerin yönetimini üstlenen yöneticileri dinleyip itaat etmek gerekir.",
    "Her durum ve zamanda Allah -Azze ve Celle-'ye karşı takvalı olmanın önemi ifade edilmiştir.",
    "Bu ümmette ihtilaf gerçekleşecektir. Bu gerçekleştiğinde Rasûlullah -sallallahu aleyhi ve sellem-'in ve Raşit Halifelerin sünnetine dönmek gerekir."
   ]
  }
 },
 "29": {
  "title": {
   "ar": "لقد سألت عن عظيم، وإنه ليسير على من يسره الله عليه",
   "az": "Sən məndən əzəmətli bir şey barədə soruşdun. Həqiqətən o Allahın asanlaşdırdığı kimsələr üçün asandır",
   "en": "You have asked about something grave, but it is easy for whomever Allah makes it easy for",
   "ru": "“Ты спросил о великом [деле], но, поистине, оно будет лёгким для того, кому Аллах облегчит его",
   "tr": "Bana gerçekten büyük bir şey hakkında sordun. Ancak Allah’ın kolaylaştırdığı kimse için bu elbette kolaydır"
  },
  "text": {
   "az": "Muaz bin Cəbəl (Allah ondan razı olsun) demişdir: Mən Peyğəmbərə (sallallahu aleyhi və səlləm) dedim: “Ey Allahın elçisi, məni Cənnətə daxil edəcək və Cəhənnəmdən uzaqlaşdıracaq əməl barədə mənə xəbər ver!”. Peyğəmbər (sallallahu aleyhi və səlləm) belə buyurdu: \"Sən məndən əzəmətli bir şey barədə soruşdun. Həqiqətən o Allahın asanlaşdırdığı kimsələr üçün asandır: Allaha ibadət et və Ona heç bir şeyi şərik qoşma, namaz qıl, zəkat ver, Ramazan orucunu tut və Beytullahı (Kəbəni) həcc et”. Sonra Peyğəmbər (sallallahu aleyhi va səlləm) dedi: “Səni xeyir qapılarına yönəldimmi? Oruc qalxandır. Sədəqə, suyun odu söndürdüyü kimi günahları söndürür (silir). Kişinin gecənin ortasında qıldığı namazı da, habelə”. Sonra Peyğəmbər (sallallahu aleyhi va səlləm) bu ayəni oxudu: “Onlar gecə namazını qılmaq üçün böyürlərini yataqdan qaldırır, qorxu və ümid içində öz Rəbbinə yalvarır və onlara verdiyimiz ruzilərdən Allah yolunda xərcləyirlər. Etdikləri əməllərin mükafatı olaraq onlar üçün gözlərinə sevinc gətirəcək nələr saxlandığını heç kəs bilmir”. Sonra Peyğəmbər (sallallahu aleyhi va səlləm) dedi: “Sənə dinin başı, onun dirəyi və ən uca zirvəsi barədə xəbər verimmi?”. Mən: “Bəli, Ey Allahın Rəsulu!” – dedim. O, buyurdu: “Dinin başı İslam, dirəyi namaz, ən uca zirvəsi isə cihaddır”. Sonra Peyğəmbər (sallallahu aleyhi va səlləm) dedi: “Sənə bunların hamısını özündə cəm edən xislət barədə xəbər verimmi?”. Mən: “Əlbəttə, Ey Allahın Rəsulu” – dedim. O, əli ilə öz dilini tutub dedi: “Bunu, saxla!”. Mən: “Ey Allahın Peyğəmbəri! Məgər biz, danışdığımız sözlərə görə hesaba çəkiləcəyik?!” – dedim. Peyğəmbər (sallallahu aleyhi va səlləm) dedi: “Anan səni itirsin ey Muaz! Məgər insanları üzüstə yaxud burunları üzərində Cəhənnəmə sürükləyən yalnız dilləri ilə biçdikləri (dilləri ilə etdikləri) günahlar deyilmi?!”.",
   "en": "Mu‘ādh ibn Jabal (may Allah be pleased with him) reported: I said: O Messenger of Allah, tell me of an action that lets me enter Paradise and keep me away from Hellfire. He said: \"You have asked about something grave, but it is easy for whomever Allah makes it easy for. Worship Allah, without associating anything with Him, offer the prayer, pay Zakah, fast Ramadan, and perform Hajj. Then, he said: Shall I not guide you to the gates of goodness? Fasting is a shield, charity extinguishes sins as water extinguishes fire, and a man's prayer in the middle of night. Then, he recited: {Their sides forsake their beds} until he reached {what they used to do.} Then he added: Shall I tell you of the essence of the matter, its pillar, and its peak? I replied: Yes, O Messenger of Allah. He said: The essence of this matter is Islam, its pillar is the prayer, and its peak is Jihad. Then he said: Shall I tell you of what holds all these things? I said: Yes, O Messenger of Allah. He took hold of his tongue and said: Keep this under control. I asked: O Prophet of Allah, shall we be held accountable for what we say? He replied: May your mother lose you! What else can cast people on their faces—or on their noses—except the harvest of their tongues?!\"",
   "ru": "Му‘аз ибн Джабаль, да будет доволен им Аллах, передал: «[Однажды] я сказал: “О Посланник Аллаха, сообщи мне о таком деле, которое позволит мне войти в Рай и удалит меня от Огня!” Он сказал: “Ты спросил о великом [деле], но, поистине, оно будет лёгким для того, кому Аллах облегчит его: поклоняйся Аллаху и не придавай Ему ни в чём сотоварища, совершай молитву, выплачивай закят, постись во время рамадана и соверши хадж к Дому”. Потом он сказал: “Не указать ли тебе на врата блага? [Это] пост, [который является] щитом, и милостыня, которая тушит прегрешения подобно тому, как вода тушит огонь, и молитва человека глубокой ночью”, — после чего прочитал: “Они отрывают свои бока от постелей, взывая к своему Господу со страхом и надеждой, и расходуют из того, чем Мы их наделили. Ни один человек не знает, какие услады для глаз сокрыты для них в воздаяние за то, что они совершали” (сура 32 «Земной поклон», аяты 16–17). Потом он сказал: “Не поведать ли тебе о самом главном деле, его столпе и его вершине?” Я ответил: “Конечно, о Посланник Аллаха”. Он сказал: “Самое главное — это ислам, опора его — молитва, а вершина его — джихад”. Потом он сказал: “Не поведать ли тебе о наиважнейшем из всего этого?” Я сказал: “Да, о Посланник Аллаха”. Тогда он взялся за свой язык и сказал: “Придерживай его!” Я сказал: “О Пророк Аллаха, разве с нас спросится за то, что мы говорим?” Он сказал: “Да лишится тебя твоя мать [о Му‘аз!] А разве будут ввергать людей лицами [в другой версии: носами] в Огонь за что-либо, кроме греховных речей?!”»",
   "tr": "Muâz b. Cebel -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Ya Rasûlullah! Beni Cennet'e sokacak, Cehennem'den uzaklaştıracak bir ameli haber verir misin?\" dedim. O da şöyle buyurdu: «Bana gerçekten büyük bir şey hakkında sordun. Ancak Allah’ın kolaylaştırdığı kimse için bu elbette kolaydır: Allah'a ibadet edersin. O'na hiçbir şeyi ortak koşmazsın, namazı dosdoğru kılarsın, zekâtı verirsin, Ramazan orucunu tutarsın, Beyti (Kâbe'yi) haccedersin.» Sonra şöyle buyurdu: «Sana hayır kapılarını göstereyim mi? Oruç kalkandır, sadaka suyun ateşi söndürdüğü gibi günahı söndürür, bir de insanın gecenin ortasında kıldığı namaz vardır.» Sonra {Onların yanları yataklardan uzaklaşır...} (Secde, 16) ayetini {...yaparlardı} kısmına kadar okudu. Sonra şöyle dedi: «Sana işin başını, direğini ve zirvesini haber vereyim mi?» Ben: “Evet, Ya Rasûlullah!” dedim. O da şöyle dedi: «İşin başı İslam, direği namaz, zirvesi cihattır.» Sonra şöyle buyurdu: «Bütün bunların da özünü sana haber vereyim mi?» Ben, evet Ya Rasûlullah! dedim. Dilini (eliyle) tuttu ve «İşte bunu koru» buyurdu. Ben de: Ey Allah'ın Peygamberi! Biz söylediğimiz sözlerden dolayı hesaba mı çekileceğiz? dedim. O da şöyle buyurdu: «Annen seni kaybetsin ey Muâz! İnsanları yüzükoyun Cehennem'e sürükleyen şey, dillerinin ekip biçtiğidir.»!"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "حرص الصحابة رضي الله عنهم على العِلْم، ولهذا يَكثُرُ منهم سؤال النبي صلى الله عليه وسلم عنه.",
    "فقه الصحابة رضي الله عنهم لعلمهم أنَّ الأعمال سبب لدخول الجنة.",
    "السؤال الذي صَدَر من معاذ رضي الله عنه سؤال عظيم؛ لأنه في الحقيقة هو سِرُّ الحياة والوجود، فكل موجود في هذه الدنيا من بني آدم أو من الجنّ غايته إما الجنة وإما النار، فلذلك كان هذا السؤال عظيمًا.",
    "ترتُّب دخوله الجنة على الإتيان بأركان الإسلام الخمسة، وهي: الشهادتان والصلاة والزكاة والصيام والحج.",
    "رأس الدين وأغلى المُهمّات وأعلى الواجبات توحيد الله، بعبادته وحده لا شريك له.",
    "رحمة الله بعباده أنْ فتح لهم أبواب الخير ليتزوَّدوا من أسباب الأجر ومغفرة الذنوب.",
    "فضل التقرب بالنوافل بعد أداء الفرائض.",
    "الصلاة من الإسلام بمنزلة العمود الذي تقوم عليه الخَيْمَة، يَذهب الإسلام بذهابها، كما تسقط الخيمة بسقوط عمودها.",
    "وجوب حفظ اللسان عما يضر الإنسان في دينه.",
    "كَفُّ اللسان وضبطُه وحَبسُه هو أصل الخير كله."
   ],
   "az": [
    "Səhabələrin (Allah onlardan razı olsun) elmə olan hərisliyi. Buna görə də onlar Peyğəmbərə (sallallahu aleyhi və səlləm) çoxlu suallar verərdilər.",
    "Səhabələrin (Allah onlardan razı olsun) əməllərin Cənnətə daxil olmaq üçün səbəb olduğunu bilmələri onların dini bilgilərindən qaynaqlanırdı.",
    "Muazın (Allah ondan razı olsun) verdiyi sual əzəmətli sualdır. Çünki əslində bu sual, həyatın və varlığın sirridir. İstər insan, istərsə də cin olmasından aslı olmayaraq dünyada mövcud olan varlığın sonu ya Cənnətdir va da Cəhənnəm. Ona görə də bu sual əzəmətli sual idi.",
    "Cənnətə daxil olmaq İslamın beş şərtinə əməl etməkdən asılıdır. Bunlar: İki şəhadət kəlməsini (mənasını anlayaraq) tələffüz etmək, namaz qılmaq, oruc tutmaq, zəkat vermək və Həccə getməkdir.",
    "Dinin başı, işlərin ən qiymətlisi və vacibərin ən üstünü heç bir şəriki olmayan Tək Uca Allahı ibadətdə təkləşdirməkdir.",
    "Uca Allah öz qullarına xeyir qapılarını açmaqla onlara rəhm edir ki, onlar savab qazanmaq və günahlarının bağışlanması üçün vasitələr əldə etsinlər.",
    "Fərz ibadətləri yerinə yetirdikdən sonra nafilə ibadətlərlə Uca Allaha yaxınlaşmağın fəziləti.",
    "İslamda namaz, çadırın üzərində dayandığı dirəyinə (sütununa) bənzəyir. Dirək yıxıldıqda çadır da yıxıldığı kimi, namaz da olmasa İslam yox olub gedər.",
    "Dili, insana dinində zərər verən şeylərdən qorumaq vacibdir.",
    "Dili cilovlamaq, ona nəzarət etmək və qoruyub-saxlamaq hər bir xeyirin əsasıdır."
   ],
   "en": [
    "The Companions' keenness on acquiring knowledge; hence, they used to ask the Prophet (may Allah's peace and blessings be upon him) frequently about it.",
    "The Companions' good understanding of the religion, as they knew that deeds are a means of entering Paradise.",
    "The question posed by Mu‘ādh (may Allah be pleased with him) is of great significance because it is in reality the secret of life and existence. The goal of every existent being in this world from mankind or the jinn is either Paradise or Hellfire, and this is the reason why such a question has great significance.",
    "Admittance to Paradise is contingent on fulfilling the five pillars of Islam, which are: the two testimonies of faith, prayer, Zakah, fasting, and Hajj.",
    "The head of the religion, the most precious mission, and the most important duty is belief in the oneness of Allah by worshiping Him alone with no partner.",
    "As a token of Allah's mercy towards His slaves, He opened for them the gates of goodness to take provision from the causes leading to rewards and forgiveness of sins.",
    "The merit of drawing closer to Allah by performing voluntary acts of worship after performing the obligatory ones.",
    "Prayer, in relation to Islam, is like the pillar upon which a tent is set up, and without prayer, there is no Islam just as a tent collapses with the collapse of its pillar.",
    "It is obligatory to restrain the tongue from whatever negatively affects man's religion.",
    "Restraining, controlling, and curbing the tongue is the basis of all goodness."
   ],
   "ru": [
    "Стремление сподвижников, да будет доволен ими Аллах, к знаниям было велико, и именно поэтому они часто обращались к пророку, мир ему и благословение Аллаха, с вопросами.",
    "Глубокое понимание религиозных вопросов сподвижниками, да будет доволен ими Аллах, заключалось в их осознании того, что благие деяния являются причиной вхождения в Рай.",
    "Вопрос, заданный Му'азом, да будет доволен им Аллах, является великим, поскольку, по сути, он затрагивает самую суть жизни и существования. Ведь цель каждого существа в этом мире, будь то человек или джинн, заключается в том, чтобы обрести либо Рай, либо Ад. Поэтому данный вопрос имеет столь великое значение.",
    "Вхождение в Рай зависит от выполнения пяти столпов ислама, а именно: два свидетельства веры, молитва, закят, пост и хадж.",
    "Главной основой религии, наивысшей задачей и важнейшей из всех обязанностей является единобожие — поклонение одному Аллаху, не придавая Ему сотоварищей.",
    "Милость Аллаха к Его рабам проявляется в том, что Он открыл перед ними врата блага, чтобы они могли запастись средствами для обретения награды и прощения грехов.",
    "Достоинство приближения к Аллаху посредством дополнительных деяний после выполнения обязательных предписаний.",
    "Молитва в исламе занимает такое же положение, как опора для шатра: с исчезновением молитвы исчезает и ислам, так же и шатёр рушится с падением его опоры.",
    "Обязанность оберегать язык от того, что может навредить религии человека.",
    "Сдерживание языка, контроль над ним и удержание его являются основой всех благ."
   ],
   "tr": [
    "Sahabeler -radıyallahu anhum- ilme son derece önem verirdi. Bu sebeple, Rasûlullah -sallallahu aleyhi ve sellem-'e bu konuda çokça soru sorarlardı.",
    "Sahabenin -radıyallahu anhum- derin anlayışlarının sebebi, amellerin Cennet'e girmeye vesile olduğunu bilmeleriydi.",
    "Muâz -radıyallahu anh-'tan gelen soru çok büyük bir sorudur. Çünkü gerçekte hayatın ve varoluşun sırrı budur. Bu dünyada var olan her şey, ister insanlardan olsun ister cinlerden, varacağı yer ya Cennet ya da Cehennem'dir. Bu sebeple, bu soru büyük bir öneme sahiptir.",
    "Cennet'e girmek İslâm’ın beş şartını yerine getirmeye bağlıdır: İki şehadet, namaz, zekât, oruç ve hac.",
    "Dinin başı, en değerli görevi ve farzların en yücesi, hiçbir ortağı olmaksızın yalnızca Yüce Allah'a kulluk ederek O'nu birlemektir.",
    "Allah'ın kullarına olan merhameti, onlara iyilik kapılarını açması, böylece sevap ve günahların bağışlanmasına vesile olmasıdır.",
    "Farzları eda ettikten sonra nafile ibadetlerle Allah’a yaklaşmanın fazileti.",
    "Namaz, İslâm’da, bir çadırı ayakta tutan direk gibidir; direk yıkılırsa çadır yıkılır. Aynı şekilde namaz insanın hayatında olmazsa İslâm da ortadan kalkar.",
    "İnsanın dinine zarar verecek sözlerden dilini koruması gerekir.",
    "Dile hakim olmak, kontrol etmek ve dizginlemek her türlü iyiliğin temelidir."
   ]
  }
 },
 "30": {
  "title": {
   "ar": "إن الله فرض فرائض فلا تضيعوها، وحد حدودا فلا تعتدوها، وحرم أشياء فلا تنتهكوها، وسكت عن أشياء رحمة لكم غير نسيان فلا تبحثوا عنها",
   "az": "Uca Allah bəzi əməlləri fərz etmişdir, onları zay etməyin. Bəzi hüdudlar qoymuşdur, onları aşmayın. Bəzi şeyləri isə haram buyurmuşdur, onları etməyin. Bəzi işlər barədə unutqanlıqdan deyil də, lakin sizə mərhəmət olaraq susmuşdur, elə isə onları araşdırmayın",
   "en": "Indeed, Allah Almighty has enjoined obligations, so do not violate them; He has set limits, so do not transgress them; He has forbidden things, so do not commit them; and He has kept silent about things out of mercy for you, not out of forgetfulness, so do not search for them",
   "ru": "Поистине, Всевышний Аллах возложил обязанности, так не пренебрегайте же ими, и установил границы, так не преступайте же их, и запретил [определённые] вещи, так не нарушайте же [эти запреты], и умолчал [о некоторых] вещах по милости к вам, а не по забывчивости, так не доискивайтесь же их!",
   "tr": "Muhakkak yüce Allah birtakım farzları farz kılmıştır, onları zayi etmeyin. Birtakım hadler de tespit etmiştir, onları da aşmayın. Bazı şeyleri haram kılmıştır, onları çiğnemeyin. Bazı şeyler hakkında da unutmaktan dolayı değil de sizin için rahmet olsun diye susmuştur. Onları araştırıp durmayın"
  },
  "text": {
   "az": "Əbu Sələbə əl-Xuşəni Cursum bin Nəşir (Allah ondan razı olsun)  Rəsulullahın (sallallahu aleyhi və səlləm) belə dediyini rəvayət edir: \"Uca Allah bəzi əməlləri fərz etmişdir, onları zay etməyin. Bəzi hüdudlar qoymuşdur, onları aşmayın. Bəzi şeyləri isə haram buyurmuşdur, onları etməyin. Bəzi işlər barədə unutqanlıqdan deyil də, lakin sizə mərhəmət olaraq susmuşdur, elə isə onları araşdırmayın\".",
   "en": "Abu Tha‘labah al-Khushani Jurthūm ibn Nāshir (may Allah be pleased with him) reported that the Messenger of Allah (ﷺ) said: \"Indeed, Allah Almighty has enjoined obligations, so do not violate them; He has set limits, so do not transgress them; He has forbidden things, so do not commit them; and He has kept silent about things out of mercy for you, not out of forgetfulness, so do not search for them.\"",
   "ru": "Абу Са‘ляба аль-Хушани Джурсум ибн Нашир, да будет доволен им Аллах, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Поистине, Всевышний Аллах возложил обязанности, так не пренебрегайте же ими, и установил границы, так не преступайте же их, и запретил [определённые] вещи, так не нарушайте же [эти запреты], и умолчал [о некоторых] вещах по милости к вам, а не по забывчивости, так не доискивайтесь же их!»",
   "tr": "Ebû Sa’lebe el-Huşanî Cürsûm b. Nâşir -radıyallahu anh-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Muhakkak yüce Allah birtakım farzları farz kılmıştır, onları zayi etmeyin. Birtakım hadler de tespit etmiştir, onları da aşmayın. Bazı şeyleri haram kılmıştır, onları çiğnemeyin. Bazı şeyler hakkında da unutmaktan dolayı değil de sizin için rahmet olsun diye susmuştur. Onları araştırıp durmayın.»"
  },
  "grade": {
   "ar": "قال النووي: حديث حسن",
   "az": "[قال النووي: حديث حسن]",
   "en": "[An-Nawawi said: It is a Hasan (sound) Hadīth]",
   "ru": "[Ан-Навави сказал: «Это — хороший хадис»]",
   "tr": "[Nevevî şöyle demiştir: Hasen bir hadistir]"
  },
  "benefits": {
   "ar": [
    "الحديث دليل على أن الله هو المشرع فالأمر بيده سبحانه.",
    "تضمن الحديث قواعد الشرع حكمًا وإباحةً؛ إذ الحكم الشرعي إمَّا مسكوتٌ عنه أو متكلَّم به، وهو إما: مأمورٌ به وجوبًا أو ندبًا، أو منهيٌّ عنه تحريمًا أو كراهةً، أو مباحٌ.",
    "أن ما سكت الله عنه فلم يفرضه، ولم يحده، ولم ينه عنه فهو الحلال.",
    "حسن بيان النبي صلى الله عليه وسلم حيث ساق الحديث بهذا التقسيم الواضح البين .",
    "وجوب المحافظة على فرائض الله تعالى.",
    "تحريم التعدي على حدود الله تعالى."
   ],
   "az": [
    "Bu hədis, Allahın hökm verən (şəriət qoyan) olduğuna dəlildir. Əmr yalnız Onun Əlindədir.",
    "Bu hədis şəri qaydaları – hökm və icazəni – əhatə etmişdir. Çünki şəri hökmlər ya haqqında susulmuş, ya da barəsində bir açıqlama verilmişdir. Bu (şəri hökm) ya vacib və ya da müstəhəb olaraq əmr olunmuşdur, yaxud haram və ya məkruh olaraq qadağan edilmişdir yaxud da mübah (icazə verilmiş) sayılır.",
    "Allahın, barəsində susduğu, nə vacib etmədiyi, nə sərhədlər təyin etmədiyi, nə də qadağan etmədiyi şey, halaldır.",
    "Peyğəmbərin (sallallahu aleyhi va səlləm) gözəl bəyanı ondadır ki, hədisi çox aydın və başa düşülən şəkildə bölərək izah etmişdir.",
    "Uca Allahın fərz buyurduğu şeyləri qorumağın (yerinə yetirməyin) vacib olması.",
    "Uca Allahın qoyduğu hədləri aşmaq haramdır."
   ],
   "en": [
    "The Hadīth is a proof that Allah is the Lawgiver, as all command lies in His Hand, Exalted be He.",
    "The Hadīth comprises the Shar‘i (legal) rules regarding rulings and permissibility. A Shar‘i ruling is either subject to silence or spoken about. It either pertains to something enjoined by way of obligation or desirability or prohibited by way of prohibition or undesirability, or it is permissible.",
    "What Allah remained silent about—as He has neither enjoined it, set a limit for it, nor forbidden it—is then lawful.",
    "The Prophet's (ﷺ) eloquence is evident in the way he presented the Hadīth with such clear and distinct division.",
    "It is a duty to observe the obligations enjoined by Allah Almighty.",
    "It is prohibited to transgress the limits set by Allah Almighty."
   ],
   "ru": [
    "Хадис указывает на то, что законодатель — это только Аллах, и решение принадлежит исключительно Ему, Свят Он и Велик.",
    "В хадисе изложены основные принципы шариата — постановления и дозволенности. Шариатское постановление либо оставлено без упоминания, либо явно озвучено. Явно озвученное шариатское постановление делится на - повеление в виде обязательного или желательного, либо запретное в виде строго запрещённого или порицаемого, либо дозволенное.",
    "Всё, о чём Аллах умолчал, не сделав это обязательным, не установив границ и не запретив — дозволено.",
    "Прекрасная ясность изложения Пророка, да благословит его Аллах и приветствует, проявившаяся структурированном и чётком разделении тем данного хадиса.",
    "Необходимость строго соблюдать установленные Всевышним Аллахом предписания.",
    "Запрещено преступать установленные Всевышним Аллахом границы."
   ],
   "tr": [
    "Hadis, Allah'ın kanun koyucu olduğunu, dolayısıyla işlerin bütün noksanlıklardan münezzeh olan Allah'ın elinde olduğunu göstermektedir.",
    "Hadis, şer‘î hükümlerin gerek bağlayıcılık gerekse mübah oluşla ilgili kaidelerini kapsamaktadır. Çünkü şer‘î hüküm ya hakkında sükût edilmiş ya da hakkında konuşulmuş (açık hüküm bildirilmiş) bir şeydir. Açık hüküm ise ya vacip veya mendup olan bir emir, yahut haram veya mekruh olan bir nehiy ya da mübah (serbest bırakılmış) bir şeydir.",
    "Yüce Allah'ın hakkında sükût ettiği; ne farz kıldığı, ne sınır çizdiği, ne de yasakladığı şey helaldir.",
    "Nebî -sallallahu aleyhi ve sellem- sözlerini güzel bir üslupla açık ve net bir şekilde beyan etmiştir.",
    "Allah Teâlâ''nın farz kıldıklarını yerine getirmenin gerekliliği ifade edilmiştir.",
    "Allah Teâlâ'nın koyduğu sınırları aşmanın haram olduğu beyan edilmiştir."
   ]
  }
 },
 "31": {
  "title": {
   "ar": "ازهد في الدنيا يحبك الله، وازهد فيما عند الناس يحبك الناس",
   "az": "“Dünyada zahid ol, Allah səni sevsin, insanların əlindəkinə də göz dikmə, insanlar səni sevsin”",
   "en": "Be indifferent to worldly life; Allah will love you, and be indifferent to what people have; people will love you",
   "ru": "“Проявляй воздержанность и аскетизм (зухд) в том, что касается этого мира, и тебя полюбит Аллах! И проявляй воздержанность в том, что есть у людей, и тебя будут любить люди!”",
   "tr": "Dünyaya karşı zâhid ol (ondan yüz çevir), Allah seni sever. İnsanların elindekine karşı zâhid ol (göz dikme), insanlar da seni sever"
  },
  "text": {
   "az": "Əbul-Abbas Səhl bin Sə'd əs-Səidi (Allah ondan razı olsun) demişdir: Bir kişi Peyğəmbərin (sallallahu aleyhi va səlləm) yanına gəlib dedi: “Ey Allahın elçisi! Mənə elə bir əməl öyrət ki, mən onu edəndə, məni həm Allah, həm də insanlar sevsin”. Peyğəmbər (sallallahu aleyhi va səlləm) belə buyurdu: “Dünyada zahid ol, Allah səni sevsin, insanların əlindəkinə də göz dikmə, insanlar səni sevsin”.",
   "en": "Abu al-‘Abbās Sahl ibn Sa‘d as-Sā‘idi (may Allah be pleased with him) reported: A man came to the Prophet (ﷺ) and said: O Messenger of Allah, guide me to a deed which, if I do it, Allah will love me and people will love me. He said: \"Be indifferent to worldly life; Allah will love you, and be indifferent to what people have; people will love you.\"",
   "ru": "Абу аль-‘Аббас Сахль ибн Са‘д ас-Са‘иди, да будет доволен им Аллах, передал: «[Однажды] к Пророку, да благословит его Аллах и приветствует, пришёл какой-то человек и попросил: “О Посланник Аллаха, укажи мне на такое дело, за совершение которого меня полюбит Аллах и будут любить люди”. [В ответ] он сказал: “Проявляй воздержанность и аскетизм (зухд) в том, что касается этого мира, и тебя полюбит Аллах! И проявляй воздержанность в том, что есть у людей, и тебя будут любить люди!”»",
   "tr": "Ebu'l-Abbas Sehl b. Sa'd es-Sâidî -radıyallahu anh-'dan rivayet edildiğine göre bir adam Nebî –sallallahu aleyhi ve sellem-’e gelip şöyle demiştir: Ey Allah'ın Rasûlü! Bana öyle bir amel göster ki, onu yaptığım takdirde Allah da beni sevsin, insanlar da beni sevsin. Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Dünyaya karşı zâhid ol (ondan yüz çevir), Allah seni sever. İnsanların elindekine karşı zâhid ol (göz dikme), insanlar da seni sever.»"
  },
  "grade": {
   "ar": "قال النووي: حديث حسن",
   "az": "[قال النووي: حديث حسن]",
   "en": "[An-Nawawi said: It is a Hasan (sound) Hadīth]",
   "ru": "[Ан-Навави сказал: «Это — хороший хадис»]",
   "tr": "[Nevevî şöyle demiştir: Hasen bir hadistir]"
  },
  "benefits": {
   "ar": [
    "فضيلة الزهد في الدنيا، وهو: أن يترك ما لا ينفع في الآخرة.",
    "الزهد مرتبته أعلى من الورع؛ لأن الورع ترك ما قد يضر، والزهد ترك ما لا ينفع في الآخرة.",
    "قال السندي: إن الدنيا محبوبة عند الناس فمن يزاحمهم فيها يصير مبغوضًا عندهم بقدر ذلك، ومن تركهم ومحبوبهم يكون محبوبًا في قلوبهم بقدر ذلك."
   ],
   "az": [
    "Dünyada zahid olmağın fəziləti, insanın axirətdə ona faydası olmayan şeyləri tərk etməsidir.",
    "Zahidlik, \"vər'a-dan\" (Allah qorxusu ilə haramı tərk etməkdən) daha yüksək mərtəbədir. Çünki vəra, zərər verə biləcək şeyləri tərk etməkdir. Zahidlik isə, axirətdə faydası olmayan şeyləri tərk etməkdir.",
    "əs-Sindi demişdir: \"Dünya insanlar üçün sevimlidir. Kim onlarla bu dünya malı uğrunda rəqabət apararsa, bir o qədər onların nifrətini qazanar. Kim isə onları sevdikləri (yəni dünya) ilə baş-başa buraxarsa, bir o qədər də onların qəlbində sevilər\"."
   ],
   "en": [
    "The Hadīth highlights the merit of asceticism, which is to renounce what is not beneficial in the Hereafter.",
    "Asceticism is a rank higher than Wara‘ (piety/restraint), since Wara‘ is giving up what may be harmful for one's religion, while asceticism is to leave what is of no benefit in the Hereafter.",
    "As-Sindi said: Worldly life is loved by people. So, if anyone competes with them over it, he becomes as hateful to them as he does that, and if anyone leaves them and their loved thing, he becomes beloved in their hearts to that degree."
   ],
   "ru": [
    "Добродетель равнодушия к мирским благам — это отказ от всего, что не принесёт пользы в Последней жизни.",
    "Степень равнодушия к мирским благам (аз-зухд) выше, чем степень благочестивой осмотрительности (аль-уара‘). Дело в том, что благочестивая осмотрительность — это отказ от того, что может навредить, тогда как равнодушие к мирским благам — это отказ от того, что не принесёт пользы в Последней жизни.",
    "Ас-Синди сказал: «Мирское любимо людьми, и если кто-либо соперничает с ними в этом, они начинают его ненавидеть настолько, насколько он соперничает с ними. А если он оставляет им то, что они любят, то становится любим в их сердцах настолько, насколько он оставил им это»."
   ],
   "tr": [
    "Dünyada zühdün fazileti; yani, âhirette fayda vermeyecek olanı terk etmektir.",
    "Zühdün mertebesi, takvadan daha yüksektir; çünkü takva, zararlı olabilecek şeylerden sakınmayı kapsar, züht ise âhirette fayda vermeyecek olanı terk etmektir.",
    "Sindî şöyle demiştir: Dünya, insanlar arasında sevilen bir şeydir; kim onlarla bu konuda yarışırsa, onların gözünde o ölçüde sevilmez olur. Kim onlara sevdiklerini bırakırsa, bıraktıkları ölçüde kalpleri onları sever."
   ]
  }
 },
 "32": {
  "title": {
   "ar": "لا ضرر ولا ضرار",
   "az": "Dində (başqasına) zərər vermək və zərəri zərər ilə qarşılamaq da olmaz",
   "en": "There should be no harm or reciprocal harm",
   "ru": "Нельзя причинять вред изначально, и нельзя причинять вред в ответ",
   "tr": "Zarar vermek yoktur, zarara zararla karşılık vermek de yoktur"
  },
  "text": {
   "az": "Əbu Səid Səd bin Malik bin Sinan əl-Xudri (Allah ondan razı olsun) rəvayət edir ki, Rəsulullah (sallallahu aleyhi və səlləm) belə demişdir: \"Dində (başqasına) zərər vermək və zərəri zərər ilə qarşılamaq da olmaz\".",
   "en": "Abu Sa‘īd Sa‘d ibn Mālik ibn Sinān al-Khudri (may Allah be pleased with him) reported that the Messenger of Allah (ﷺ) said: \"There should be no harm or reciprocal harm.\"",
   "ru": "Абу Саид Са‘д ибн Малик ибн Синан аль-Худри, да будет доволен им Аллах, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Нельзя причинять вред изначально, и нельзя причинять вред в ответ».",
   "tr": "Ebû Saîd Sa'd b. Mâlik b. Sinân el-Hudrî -radıyallahu anh-'dan rivayet edildiğine göre Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Zarar vermek yoktur, zarara zararla karşılık vermek de yoktur.»"
  },
  "grade": {
   "ar": "حسن",
   "az": "[Həsən]",
   "en": "[Hasan]",
   "ru": "[Хороший хадис]",
   "tr": "[Hasen hadis]"
  },
  "benefits": {
   "ar": [
    "النهي عن المجازاة بأكثر من المِثْل.",
    "لم يأمر اللهُ عبادَه بشيء يضرُّهم.",
    "الحديث قاعدة في تحريم الضرر، والضرار بالقول أو بالفعل أو بالترك.",
    "من قواعد الشريعة: أن \"الضرر يُزال\"، فالشريعة لا تُقِرُّ الضرر، وتنكر الإضرار."
   ],
   "az": [
    "Günahın mislindən artıq cəza verilməsinin qadağan edilməsi.",
    "Allah qullarına, onlara zərər verəcək şeyi əmr etməz.",
    "Bu hədis sözlə, əməllə və ya səhlənkarlıqla (tərk etməklə) zərər verməyin haram olduğunu bildirən fiqhi qaydadır.",
    "Şəriətin qaydalarından biri də: \"Zərər aradan qalxmalıdır\" qaydasıdır və şəriət zərəri qəbul etmir və başqalarına zərər verməyi də inkar edir."
   ],
   "en": [
    "It is prohibited to respond to harm with more than its equivalent.",
    "Allah did not enjoin upon His servants anything harmful to them.",
    "The Hadīth represents a rule on the prohibition of harm and reciprocal harm by words, deeds, or lack of action.",
    "One of the Sha‘i rules is that \"harm should be removed\", for the Shariah disapproves of harming and condemns harming."
   ],
   "ru": [
    "Запрет на возмездие, превышающее причинённый вред.",
    "Аллах не повелел Своим рабам то, что причиняет им вред.",
    "Этот хадис — основа запрета на причинение вреда в общем или в ответ, будь то словом, делом или бездействием.",
    "Из установленных правил шариата: \"Вред должен быть устранен\". Таким образом шариат не одобряет вред и порицает его причинение другим."
   ],
   "tr": [
    "Benzerinden daha fazlası ile karşılık vermek yasaklanmıştır.",
    "Allah Teâlâ, kendilerine zarar verecek hiçbir şeyi kullarına emretmemiştir.",
    "Hadis; sözle, fiille veya terk ederek zarar vermeyi yasaklayan bir esas hükmündedir.",
    "Dini kural ve kaidelere göre zarar ortadan kaldırılır. Din, zarara uğramayı kabul etmez ve başkalarına zarar vermeyi de reddeder."
   ]
  }
 },
 "33": {
  "title": {
   "ar": "لو يعطى الناس بدعواهم لادعى رجال أموال قوم ودماءهم، لكن البينة على المدعى، واليمين على من أنكر",
   "az": "“İnsanlara iddialarına görə istədikləri verilsəydi, insanlar başqalarının malını və qanını tələb edərdilər, lakin dəlil iddia edənin, and isə inkar edənin üzərinə vacibdir”",
   "en": "Were people to be given everything they claimed, some men would claim the properties and blood of (other) people. However, the onus of proof is on the plaintiff and the oath is upon the one who denies the claim (defendant)",
   "ru": "Если бы людям давали [то, на что они претендуют] просто на основе их утверждений, то одни люди [ложно] заявили бы свои права на имущество и жизнь других… Но истец обязан привести доказательства, а ответчику на [предъявленное ему необоснованное обвинение] достаточно поклясться [в своей невиновности]",
   "tr": "Eğer insanlar yalnızca iddialarıyla (delilsiz) haklı kabul edilselerdi, bazı kimseler başkalarının mallarını ve kanlarını (canlarını) talep ederdi. Ancak, delil getirmek iddia sahibine, yemin etmek ise inkâr eden kişiye aittir"
  },
  "text": {
   "az": "İbn Abbasdan  (Allah ondan və atasından razı olsun) Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) belə buyurduğu  rəvayət edilir: “Əgər insanların istədikləri onlara iddialarına görə verilmiş olsaydı, o zaman onların bir qismi digərlərinin qanını və malını iddia etmiş olardı. Lakin iddia edən şəxs dəlil-sübut gətirməli, bu iddianı inkar edən şəxs isə and içməlidir”.",
   "en": "Ibn ‘Abbās (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Were people to be given everything they claimed, some men would claim the properties and blood of other people. However, the onus of proof is on the plaintiff, and the oath is upon the one who denies the claim (defendant).\"",
   "ru": "Ибн ‘Аббас (да будет доволен Аллах им и его отцом) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: «Если людям будут давать [то, что они требуют], только на основании их (необоснованных) притязаний, то они непременно станут покушаться на имущество и жизнь других. Поэтому притязающему следует представить доказательство, а отрицающему — принести клятву».",
   "tr": "İbn Abbâs -radıyallahu anhumâ-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Eğer insanlara sadece iddialarıyla (istedikleri) verilseydi, bazı kimseler başkalarının mallarını ve canlarını (haksız yere) talep ederlerdi. Ancak; delil getirmek iddia sahibine, yemin etmek ise inkâr eden kişiye aittir.»"
  },
  "grade": {
   "ar": "حسن",
   "az": "[Həsən]",
   "en": "[Hasan]",
   "ru": "[Хороший хадис]",
   "tr": "[Hasen hadis]"
  },
  "benefits": {
   "ar": [
    "قال ابن دقيق العيد: وهذا الحديث أصل من أصول الأحكام، وأعظم مرجع عند التنازع والخصام.",
    "الشريعة جاءت لحماية أموال الناس ودمائهم عن التلاعب.",
    "القاضي لا يَحكم بعلمه وإنما يَرجع إلى البينات.",
    "كل من ادّعى دعوى خالية عن برهان فهي مردودة، وسواء كانت في الحقوق والمعاملات أو في مسائل الإيمان والعلم."
   ],
   "az": [
    "İbn Dəqiq Əl-İd (Allah ona rəhmət etsin) demişdir: Bu hədis şəriət hökmlərinin əsaslarından bir əsasdır, ixtilaf və mübahisə zamanı ən böyük qayıdış yeridir.",
    "Şəriət insanların malını və qanını manipulyasiyadan qorumaq üçün gəlmişdir.",
    "Hakim öz biliyinə əsaslanaraq hökm çıxarmır, yalnız sübutlara əsaslanır.",
    "İstər insanların hüquq və münasibətləri, istərsə də iman və elm məsələlərində olsun, dəlillərə əsaslanmayan bütün iddialar rədd olunur."
   ],
   "en": [
    "Ibn Daqīq al-Eid said: This Hadīth constitutes one of the fundamentals of rulings and the best reference when dispute and conflict occurs.",
    "The Shariah came to protect people’s property and blood from manipulation.",
    "A judge should not rule according to his knowledge, but he should refer to clear evidence.",
    "If anyone claims without evidence, it shall be rejected, whether it pertains to rights and transactions or the issues of Imān and knowledge."
   ],
   "ru": [
    "Ибн Дакык аль-‘Ид сказал: «Этот хадис является одной из основ шариатских норм и одним из величайших источников, к которым обращаются при возникновении разногласий».",
    "К целям шариата относится оберегание имущества и крови людей от различных манипуляций.",
    "Судья выносит решение не на основе своего знания, а обращается к доказательствам.",
    "Утверждения и притязания, не подкреплённые доказательствами, отклоняются, и это касается как прав и взаимоотношений людей, так и вопросов веры и знания."
   ],
   "tr": [
    "İbn Dakîki'l-Îd şöyle demiştir: “Bu hadis, hükümlerin temel ilkelerinden biridir ve anlaşmazlık ve davalarda en önemli başvuru kaynağıdır.”",
    "Şeriat, insanların mallarını ve canlarını haksızlıktan korumak için gelmiştir.",
    "Hakim, bilgisine göre karar vermez, delillere dayanır.",
    "Delilden yoksun her iddia reddedilir; bu, haklar ve muameleler konularında olduğu gibi iman ve ilim meselelerinde de geçerlidir."
   ]
  }
 },
 "34": {
  "title": {
   "ar": "من رأى منكم منكرا فليغيره بيده، فإن لم يستطع فبلسانه، فإن لم يستطع فبقلبه، وذلك أضعف الإيمان",
   "az": "Sizlərdən biriniz bir münkər gördükdə, onu əli ilə dəyişsin, əgər bacarmırsa, dili ilə dəyişsin, əgər onu da bacarmırsa, qəlbi ilə dəyişsin, bu isə imanın ən zəif dərəcəsidir",
   "en": "Whoever of you sees something evil, let him change it with his hand; and if he is not able, then with his tongue; and if he is not able, then with his heart, and that is the weakest of faith",
   "ru": "Пусть тот из вас, кто увидит порицаемое, изменит его собственноручно. Если он не сможет сделать это, пусть изменит порицаемое своим языком, а если не сможет и этого, то пусть осудит это своим сердцем, и это будет наиболее слабым проявлением веры”",
   "tr": "‌Kim bir kötülük görürse, onu eliyle değiştirsin. Şayet eliyle değiştirmeye gücü yetmezse, diliyle değiştirsin. Diliyle değiştirmeye de gücü yetmezse, kalbiyle buğzetsin, bu imanın en zayıf derecesidir"
  },
  "text": {
   "az": "Əbu Səid əl-Xudridən (Allah ondan razı olsun) rəvayətə görə o belə demişdir: Mən, Allah Rəsulunun (Allahın salamı və salavatı onun üzərinə olsun) belə dediyini eşitdim: \"Sizlərdən biriniz bir münkər gördükdə, onu əli ilə dəyişsin, əgər bacarmırsa, dili ilə dəyişsin, əgər onu da bacarmırsa, qəlbi ilə dəyişsin, bu isə imanın ən zəif dərəcəsidir\".",
   "en": "Abu Sa‘īd al-Khudri (may Allah be pleased with him) reported: I heard the Messenger of Allah (may Allah's peace and blessings be upon him) say: \"Whoever of you sees something evil, let him change it with his hand; and if he is not able, then with his tongue; and if he is not able, then with his heart, and that is the weakest of faith.\"",
   "ru": "От Абу Са’ида Аль-Худри (да будет доволен им Аллах) передаётся, что он сказал: \"Я слышал, как Посланник Аллаха (да благословит его Аллах и приветствует) говорил: «Пусть тот из вас, кто увидит порицаемое, изменит его собственноручно. Если он не сможет сделать это, пусть изменит порицаемое своим языком, а если не сможет и этого, то пусть осудит это своим сердцем, и это будет наиболее слабым проявлением веры”».",
   "tr": "Ebû Saîd el-Hudrî -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir. Rasûlullah -sallallahu aleyhi ve sellem-'in şöyle söylediğini işittim: «‌Kim bir kötülük görürse, onu eliyle değiştirsin. Şayet eliyle değiştirmeye gücü yetmezse, diliyle değiştirsin. Diliyle değiştirmeye de gücü yetmezse, kalbiyle buğzetsin, bu imanın en zayıf derecesidir.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الحديث أصل في بيان مراتب تغيير المنكر.",
    "الأمر بالتَّدَرُّج في النهي عن المنكر، كلٌّ بحسب استطاعته وقدراته.",
    "النهي عن المنكر باب عظيم في الدين ولا يسقط عن أحد، ويُكَلَّف به كل مسلم بحسب استطاعته.",
    "الأمر بالمعروف والنهي عن المنكر من خصال الإيمان، والإيمان يزيد وينقص.",
    "يشترط في النهي عن المنكر: العلم بكون ذلك الفعل منكرًا.",
    "يشترط في تغيير المنكر: أن لا يترتب عليه منكر أعظم منه.",
    "للنهي عن المنكر آداب وشروط ينبغي على المسلم أن يتعلمها.",
    "إنكار المنكر يحتاج إلى سياسة شرعية، وإلى علم وبصيرة.",
    "عدم الإنكار بالقلب يدل على ضعف الإيمان."
   ],
   "az": [
    "Bu hədis, münkərin dəyişdirilmə mərtəbələrini izah edən əsas hədisdir.",
    "Münkəri qadağan etməkdə mərhələlər və hər kəsin bacarığı və qüdrəti daxilində olmasının əmr ediməsi.",
    "Münkərdən çəkindirmək, dində hər bir müsəlmana vacib olan əzəmətli mövzudur və hər bir müsəlman da bacardığı qədər bununla mükəlləfdir.",
    "Yaxşılığı əmr edib, münkərdən çəkindirmək imanın xüsusiyyətlərindəndir. İman artır və azalır.",
    "Edilən bir felin münkər olduğunu bilmək, münkərdən çəkindirməkdə şərtdir.",
    "Həmçinin münkəri dəyişdirdikdə, ondan da daha böyük bir münkərin ortaya çıxmaması, münkəri dəyişdirməkdə olan şərtlərdən biridir.",
    "Münkərdən çəkindirmənin ədəb və şərtləri vardır ki, müsəlmanın onları öyrənməsi lazımdır.",
    "Münkəri inkar etmək, şəri siyasəti bilməyi və həmçinin elm və bəsirət sahibi olmağı tələb edir.",
    "Münkəri qəlb ilə də olsa inkar etməmək, imanın zəif olduğuna dəlalət edir."
   ],
   "en": [
    "This Hadīth is a key source in outlining the levels of changing evil deeds.",
    "We are enjoined to adopt gradation in forbidding evil deeds, each according to his capacity and ability.",
    "Forbidding evil deeds is a fundamental element in religion, and it does not cease to be due upon everyone. Rather, every Muslim is obligated in accordance with his ability.",
    "Enjoining what is right and forbidding what is evil is one of the characteristics of faith, and faith increases and decreases.",
    "For forbidding evil, it is required to know that the act in question is evil.",
    "For changing something evil, it is required that this does not lead to greater evil.",
    "Forbidding evil has certain etiquettes and requirements that should be learned by Muslims.",
    "Forbidding evil needs a Shar‘i policy, knowledge, and insight.",
    "The lack of disapproval of something evil within the heart is an indication of weak faith."
   ],
   "ru": [
    "Этот хадис является основой в разъяснении ступеней изменения порицаемого.",
    "Повеление соблюдать постепенность в удержании от совершения порицаемого. Каждый должен это делать в соответствии со своими возможностями и способностями.",
    "Запрет совершения порицаемого — это великий раздел в религии, обязанность которого не спадает ни с кого, и каждый мусульманин обязан соблюдать эту обязанность в соответствии со своими возможностями.",
    "Призыв к одобряемому и запрещение порицаемого — это одна из характерных особенностей веры, а вера в свою очередь увеличивается и уменьшается.",
    "Запрещение порицаемого обусловлено наличием знания о том, что данное действие является порицаемым.",
    "Изменение порицаемого обусловлено тем, чтобы оно не повлекло за собой нечто более порицаемое.",
    "Запрещение порицаемого имеет свои этикеты и условия, которые должен изучить мусульманин.",
    "Для осуждения порицаемого необходимо понимание шариатской политики, а также знаний и проницательности.",
    "Отсутствие осуждения порицаемого сердцем указывает на слабость веры."
   ],
   "tr": [
    "Bu hadis, kötülüğü değiştirme mertebelerinin açıklanmasındaki asılları ifade etmektedir.",
    "Kötülüğü yasaklamak kademeli olarak emredilmiştir. Herkes gücü ve kudreti ölçüsünde değiştirmeye çalışır.",
    "Kötülükten sakındırmak, dinde sorumluluğu hiç kimseden düşmeyen büyük bir husustur ve her Müslüman, gücüne göre onunla sorumlu tutulur.",
    "İyiliği emredip kötülükten sakındırmak imanın özelliklerindendir ve iman artar ve eksilir.",
    "Kötülüğü yasaklarken yapılan bu işin kötü olduğu ilmine sahip olma şartı vardır.",
    "Kötülüğü inkâr ederken kendisinden daha büyük bir kötülükle sonuçlanmama şartı vardır.",
    "Kötülükten sakındırma hususunda bir Müslümanın öğrenmesi gereken adabı ve şartları vardır.",
    "Kötülüğü inkâr ederken şeri siyaset, ilim ve basirete ihtiyaç vardır.",
    "Kalp ile bu kötülüğü inkâr etmemek imanın zayıflığına işaret eder."
   ]
  }
 },
 "35": {
  "title": {
   "ar": "لا تحاسدوا، ولا تناجشوا، ولا تباغضوا، ولا تدابروا، ولا يبع بعضكم على بيع بعض، وكونوا عباد الله إخوانا",
   "az": "Bir-birinizə həsəd etməyin, bir-birinizi aldadaraq qiyməti qaldırmayın, bir-birinizə nifrət bəsləməyin, bir-birinizə arxa çevirməyin, biriniz digərinizin satışı üzərinə satış etməsin. Ey Allahın qulları, qardaş olun!",
   "en": "Do not envy one another, do not raise prices by overbidding against one another, do not hate one another, do not turn your backs on one another, and do not undercut one another in trade; and be, O slaves of Allah, our brothers",
   "ru": "Не завидуйте друг другу, не набивайте цены, откажитесь от взаимной ненависти, не поворачивайтесь друг к другу спиной, и пусть одни из вас не перебивают торговлю другим. И будьте, о рабы Аллаха, братьями",
   "tr": "Birbirinize haset etmeyin, aldatmak için fiyat yükseltmeyin, birbirinize buğz etmeyin, birbirinize sırt çevirmeyin. Biriniz, kardeşinin satışı üzerine satış yapmasın. Allah’ın kulları kardeşler olun!"
  },
  "text": {
   "az": "Əbu Hureyra (Allah ondan razı olsun) rəvayət edir ki, Allahın Rəsulu (sallallahu aleyhi va səlləm) belə demişdir: \"Bir-birinizə həsəd etməyin, bir-birinizi aldadaraq qiyməti qaldırmayın, bir-birinizə nifrət bəsləməyin, bir-birinizə arxa çevirməyin, biriniz digərinizin satışı üzərinə satış etməsin. Ey Allahın qulları, qardaş olun!. Müsəlman müsəlmanın qardaşıdır, ona zülm etməz, onu köməksiz qoymaz və onu alçatmaz\". Peyğəmbər (sallallahu aleyhi va səlləm) sinəsinə işarə edərək üç dəfə: \"Təqva buradadır\" – deyə təkrar etdi. \"Kişiyə müsəlman qardaşını alçaltması şər olaraq kifayət edər. Hər bir müsəlman üçün digər bir müsəlmanın qanı, malı və namusu haramdır\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Do not envy one another, do not raise prices by overbidding against one another, do not hate one another, do not turn your backs on one another, and do not undercut one another in trade; and be, O slaves of Allah, our brothers. A Muslim is the brother of a Muslim; he does not wrong him, he does not fail him, and he does not despise him. Piety lies here,\" and he pointed to his chest three times. \"It is enough evil for a person to look down upon his Muslim brother. All of a Muslim is inviolable to another Muslim: his blood, his property, and his honor.\"",
   "ru": "Абу Хурайра (да будет доволен им Аллах) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: «Не завидуйте друг другу, не набивайте цены, откажитесь от взаимной ненависти, не поворачивайтесь друг к другу спиной, и пусть одни из вас не перебивают торговлю другим. И будьте, о рабы Аллаха, братьями. Мусульманин мусульманину брат, и он не притесняет его, не оставляет его без поддержки и не презирает его. А богобоязненность — вот здесь! (при этом он показывал себе на грудь, повторяя эти слова трижды). Достаточно зла совершает человек, презирающий своего брата-мусульманина. Для каждого мусульманина неприкосновенны кровь, имущество и честь другого мусульманина».",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Birbirinize haset etmeyin, aldatmak için fiyat yükseltmeyin, birbirinize buğz etmeyin, birbirinize sırt çevirmeyin. Biriniz, kardeşinin satışı üzerine satış yapmasın. Allah’ın kulları kardeşler olun!  Müslüman, Müslümanın kardeşidir; ona zulmetmez, onu yüzüstü bırakmaz, onu küçük görmez. Takva işte buradadır.» Rasûlullah üç kere göğsünü işaret etti. «Kişiye Müslüman kardeşini hakir görmesi şer olarak yeter. Müslümanın, Müslümana kanı, malı ve ırzı haramdır.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "الأمر بكلِّ ما تقتضيه الأخوة الإيمانية، والنهي عن ما يضادها من الأقوال والأعمال.",
    "عمدة التقوى ما في القلب من معرفة الله، وخشيته ومراقبته، وهذه التقوى ينتج عنها الأعمال الصالحة.",
    "الانحراف الظاهر يدلُّ على ضعف تقوى القلب.",
    "النهي عن أذية المسلم بأي وجه من الوجوه من قول أو فعل.",
    "ليس من الحسد أن يتمنى المسلم أن يكون مثل غيره، دون تمني زوالها عن الآخر، وهذا يسمى غبطة؛ وهي جائزة تعين على المسابقة إلى الخيرات.",
    "الإنسان بطبعه يكره أن يفوقَه أحد في شيء من الفضائل، فإن أحب زوالها عن الآخر فهو الحسد المذموم، وإن أحب المسابقة فهي الغبطة الجائزة.",
    "ليس من بيع المسلم عَلَى بَيْعِ أخيه أن يبيّن للمشتري أنه خدع في شرائه خداعًا فاحشًا؛ فهذا من مقتضيات النصيحة، بشرط أن تكون نيته نصح أخيه المشتري لا الإضرار بالبائع، والأعمال بالنيات.",
    "ليس من بيع المسلم عَلَى بَيْعِ أخيه  إذا كان البائعان لم يتراضيا ولم يستقر الثمن.",
    "ليس من التباغض المنهي عنه في الحديث: البغض في الله، فهو واجب، ومِن أوثق عرى الإيمان."
   ],
   "az": [
    "İman qardaşlığının tələb etdiyi hər bir şey əmr edilmiş və ona zidd olan söz və əməllər isə qadağan olunmuşdur.",
    "Təqvanın təməli qəlbdə Allahı tanımaq, Ondan qorxmaq və Onun nəzarətini hiss etməkdir. Bu təqva nəticəsində, saleh əməllər meydana gəlir.",
    "Zahiri azğınlıq, qəlbdə təqvanın zəifliyinə dəlalət edir.",
    "Müsəlmana hər hansı bir şəkildə, istər sözlə, istərsə də əməllə əziyyət vermək qadağandır.",
    "Bir müsəlmanın başqasının sahib olduğu nemətlərin ondan getməsini istəmədən, onda olan nemətlərə sahib olmağı istəməsi həsəd sayılmaz, buna \"qibtə\" deyilir. Qibtə icazlidir və insana xeyir işlərdə yarışmağa yardım edir.",
    "İnsan təbiəti etibarı ilə istəmir ki, kimsə fəzilət baxımından hər hansısa bir şeydə onu üstələsin. Əgər o, başqasının sahib olduğu nemətlərin ondan getməsini arzulayırsa, bu, məzəmmət olunan \"həsəd\"-dir. Amma xeyir işlərdə onunla yarışmağı istəyərsə, bu, icazəli olan \"qibtə\"-dir.",
    "Bir müsəlmanın, müştəriyə aldığı malda çox aldadıldığını başa salması, \"müsəlman qardaşın satışı üzərinə satış etməkdən\" deyil. Bu, müsəlman qardaşına nəsihət verməyin tələblərindəndir. Lakin bu, müştəri qardaşına nəsihət etmək niyyəti ilə olmalıdır, heç də satıcıya zərər vermək niyyəti ilə deyil. Çünki əməllər niyyətlərə görədir.",
    "Əgər alıcı və satıcı razılaşmayıbsa və qiymət hələ müəyyən edilməyibsə, (başqa bir satıcının müştəriyə öz malını təklif etməsi) müsəlman qardaşının satışı üzərinə satış etməkdən sayılmaz.",
    "\"Allah üçün nifrət etmək\" hədisdə qadağan olunan nifrətdən deyil. Çünki bu, vacibdir və imanın ən möhkəm bağlarından biridir."
   ],
   "en": [
    "The Hadīth commands all that is entailed by faith-oriented brotherliness and prohibits all words and deeds that contradict it.",
    "The essence of piety is the knowledge of Allah and the fear and heedfulness of Him that lie in the heart. This piety leads to the performance of righteous deeds.",
    "Outward deviation indicates weakness of piety in the heart.",
    "Harming a Muslim in any way, by word or action, is prohibited.",
    "It is not part of envy that a Muslim wishes to be like someone else without hoping for the removal of the blessing from him. This is called \"Ghibtah\", and it is permissible and it prompts people to compete for good things.",
    "By nature, man dislikes being surpassed by others in any virtue. If he wishes for the removal of that virtue from another, it is the blameworthy envy. However, if he desires to compete for it, it is the permissible Ghibtah.",
    "A Muslim is not regarded to be undercutting his fellow Muslim in trade if he alerts the buyer that he has been grossly deceived in a certain transaction. In fact, this falls under sincere advice, provided that his intention is to advise his brother, the buyer, not to harm the seller, and actions depend on the intentions.",
    "A Muslim is not regarded to be undercutting his fellow Muslim in trade if the buyer and seller have not agreed and settled over a price.",
    "Hatred for the sake of Allah does not fall under the hatred prohibited in the Hadīth; rather, it is a duty and one of the firmest handholds of faith."
   ],
   "ru": [
    "Веление делать всё, что предполагает братство по вере, и запрет всех слов и действий, противоречащих этому братству.",
    "Опорой богобоязненности является то, что в сердце (знание об Аллахе, страх перед Ним, осознание своей ответственности перед Ним) и следствием этой богобоязненности становятся благие деяния.",
    "Явные отклонения от прямого пути свидетельствуют о слабой богобоязненности в сердце.",
    "Запрет обижать мусульманина любым образом, хоть словом, хоть делом.",
    "К запретной зависти не относится тот случай, когда мусульманин желает иметь нечто подобное тому, что есть у другого, но не желает, чтобы тот, у кого есть это благо, лишился его. Это называется «белой завистью». Она является дозволенной и способствует состязанию в благом.",
    "Человек по природе своей не желает, чтобы кто-то превосходил его в чём-либо из достоинств и достижений, и если он желает, чтобы другой лишился своих благ, то это порицаемая зависть, а если он просто хочет иметь подобное, то это уже дозволенная «белая зависть».",
    "К перебиванию торговли другому не относится тот случай, когда человек разъясняет покупателю, что его значительно обманули в торговле (например, продали ему товар по очень завышенной цене), ибо этого требует чистосердечное отношение к брату по вере, при условии, что он делает это именно с намерением дать благой совет брату по вере, а не навредить продавцу, поскольку дела оцениваются по намерениям.",
    "К перебиванию торговли не относится и тот случай, когда продавец и покупатель ещё не договорились и цена не была утверждена.",
    "К запретной взаимной ненависти, упомянутой в данном хадисе, не относится ненависть ради Аллаха. Она является обязательной и относится к главным опорам веры."
   ],
   "tr": [
    "İman kardeşliğinin gerektirdiği her şeyin emredilmesi ve ona aykırı olan söz ve davranışların yasaklanması ifade edilmiştir.",
    "Takvanın özü, kalpte Allah’ı tanıma, O’ndan korkma ve O’nun murakabesini (gözetimini) hissetmedir. Bu takvadan da salih ameller doğar.",
    "Açık (gözle görülür) sapma, kalpteki takvanın zayıflığına delalet eder.",
    "Bir Müslümana sözle veya fiille eziyet vermek yasaklanmıştır.",
    "Bir Müslümanın, başkasındaki nimetin yok olmasını istemeksizin, onun gibi olmayı arzu etmesi haset değildir. Buna gıpta denir; bu da caizdir ve hayırlarda yarışmaya teşvik eder.",
    "İnsan, tabiatı gereği, herhangi bir fazilet bakımından kendisinden üstün olan birinden hoşlanmaz. nefret eder. Eğer başkasındaki üstünlüğün yok olmasını isterse bu, kötü hasettir; eğer onunla yarışmayı isterse, bu ise caiz olan gıptadır.",
    "Bir Müslümanın, kardeşinin alışverişinde ona, satın aldığı şeyde büyük bir aldatılma olduğunu göstermesi onun alışverişine müdahale etmek sayılmaz; çünkü bu, kardeşine nasihat etmenin gereğidir. Ancak niyeti, satıcıya zarar vermek değil, alıcı kardeşini uyarmak olmalıdır. Ameller niyetlere göredir.",
    "Eğer alıcı ve satıcı anlaşmamış ve fiyat üzerinde uzlaşmamışlarsa, Müslümanın, kardeşinin satışı tamamlanmadan bu satışa dahil olması caiz değildir.",
    "Hadiste yasaklanan düşmanlık; Allah yolunda olan düşmanlık değildir. Bu düşmanlık farzdır ve imanın en sağlam bağlarından biridir."
   ]
  }
 },
 "36": {
  "title": {
   "ar": "من نفس عن مؤمن كربة من كرب الدنيا نفس الله عنه كربة من كرب يوم القيامة",
   "az": "Kim bir mömini dünya sıxıntılarının birindən qurtararsa, Allah da onu Qiyamət gününün sıxıntılarının birindən qurtarar",
   "en": "Whoever relieves a believer from one of the hardships of this world, Allah will relieve him from one of the hardships of the Day of Judgment",
   "ru": "Того, кто избавит верующего от одной из печалей мира этого, Аллах избавит от одной из печалей Дня воскресения",
   "tr": "Kim bir Müminin dünyevi sıkıntılarından birini giderirse, Allah da onun kıyamet günü sıkıntılarından birini giderir"
  },
  "text": {
   "az": "Əbu Hureyra (Allah ondan razı olsun) rəvayət edir ki, Allahın Rəsulu (salləllahu aleyhi va səlləm) belə demişdir: \"Kim bir mömini dünya sıxıntılarının birindən qurtararsa, Allah da onu Qiyamət gününün sıxıntılarının birindən qurtarar. Kim borcunu qaytara bilməyən bir kimsənin işini asanlaşdırarsa, Allah da onun dünya və axirətdəki işlərini asanlaşdırar. Kim bir müsəlmanın eyblərini örtərsə, Allah da onun həm bu dünyada, həm də axirətdə eyblərini örtər. Kişi mömin qardaşına kömək etdiyi müddətdə, Allah da ona kömək edər. Kim elm öyrənmək üçün yola çıxarsa, Allah bununla onun Cənnətə gedən yolunu asanlaşdırar. Əgər bir toplum Allahın evlərindən hər hansı birində yığışıb Allahın Kitabını oxuyarsa və onu bir-birinə öyrədərsə, onların üzərinə sükunət nazil olar, rəhmət onları bürüyər, mələklər onları əhatə edər və Allah onları Öz yanında olanlar arasında yad edər. Kimin əməli onu geriyə çəkərsə, nəsəbi onu irəliyə apara bilməz\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) said: \"Whoever relieves a believer from one of the hardships of this world, Allah will relieve him from one of the hardships of the Day of Judgment. Whoever makes things easy for someone in difficulty, Allah will make things easy for him in this world and the Hereafter. Whoever covers a Muslim, Allah will cover him in this world and the Hereafter. Allah is in the aid of the slave as long as the slave is in the aid of his brother. Whoever treads a path seeking knowledge, Allah will make easy for him a path to Paradise. No group of people gather in one of the houses of Allah, reciting the Book of Allah and studying it among themselves, except that tranquility descends upon them, mercy envelops them, the angels surround them, and Allah mentions them to those near Him. And whoever is slowed down by his deeds will not be hastened forward by his lineage.\"",
   "ru": "Абу Хурайра (да будет доволен им Аллах) передаёт, что Посланник Аллаха (мир ему и благословение Аллаха) сказал: «Того, кто избавит верующего от одной из печалей мира этого, Аллах избавит от одной из печалей Дня воскресения. Тому, кто облегчит положение несостоятельного должника, Аллах облегчит положение его и в мире этом, и в мире вечном. А того, кто покроет мусульманина, Аллах покроет и в мире этом, и в мире вечном. Аллах будет помогать [Своему] рабу до тех пор, пока сам он помогает своему брату по вере. И тому, кто отправляется в путь ради получения знаний, Аллах облегчит за это путь в Рай. А когда люди собираются в одном из домов Аллаха, где они вместе читают и изучают Книгу Аллаха, на них обязательно нисходит спокойствие, и их покрывает милость, и их окружают ангелы, и Аллах поминает их среди тех, кто у Него. И кого задержали деяния его, тому не поможет продвинуться вперёд происхождение его».",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre, o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Kim bir Müminin dünyevi sıkıntılarından birini giderirse, Allah da onun kıyamet günü sıkıntılarından birini giderir. Kim darda kalana kolaylık gösterirse, Allah da o kimsenin dünya ve ahiretteki işlerini kolaylaştırır. Kim bir Müslümanın ayıbını örterse, Allah da onun dünya ve ahirette ayıbını örter. Kişi kardeşine yardım ettiği müddetçe, Allah da onun yardımındadır. Kim ilim talep etmek için bir yola girerse, Allah onun için Cennet'e  giden yolu kolaylaştırır. Bir grup, Allah'ın kitabını okumak ve aralarında onu müzakare etmek üzere Allah'ın evlerinden birinde toplanırsa, üzerlerine mutlaka sekinet iner ve onları rahmet kaplar, melekler etraflarını kuşatır ve sarar. Allah da onları kendi katında bulunanların arasında anar. Bir kimseyi ameli yavaşlatırsa, nesebi ileri götüremez.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "قال ابن دقيق العيد: هذا حديث عظيم، جامع لأنواع من العلوم والقواعد والآداب، فيه فضل قضاء حوائج المسلمين ونفعهم بما يتيسر، مِن علم، أو مال، أو معاونة، أو إشارة بمصلحة، أو نصيحة، أو غير ذلك.",
    "الترغيب في التيسير على المعسر.",
    "الحث على عون العبد المسلم، وأن الله تعالى يُعين المعين حسب إعانته لأخيه.",
    "مِن سِتْر المسلم: عدمُ تتبُّع عوراته، وقد رُوي عن بعض السلف أنه قال: أدركت قومًا لم يكن لهم عيوب، فذكروا عيوبَ الناس، فَذَكَر الناسُ لهم عيوبًا، وأدركت قومًا كانت لهم عيوب، فَكَفُّوا عن عيوب الناس، فنُسِيت عيوبُهم.",
    "ليس من لوازم الستر على الناس ترك المنكر وعدم تغييره، بل يُغَيِّر ويَسْتُر، وهذا في حقِّ مَن لا يُعرَف بالفساد والتَّمَادِيْ في الطغيان، وأما من عُرِف بذلك فإنه لا يُستحب الستر عليه، بل يرفع أمره إلى مَن له الولاية، إذا لم يخَفْ مِن ذلك مفسدة؛ وذلك لأن الستر عليه يُغْرِيْهِ على الفساد، ويُجَرِّئهُ على أذية العباد، ويُجرّئ غيره من أهل الشر والعناد.",
    "الحث على طلب العلم وتلاوة القرآن وتدارسه.",
    "قال النووي: في هذا دليل لفضل الاجتماع على تلاوة القرآن في المسجد... ويلحق بالمسجد في تحصيل هذه الفضيلة الاجتماع في مدرسة ورباط ونحوهما إن شاء الله تعالى.",
    "الجزاء إنما رتَّبَه الله على الأعمال لا على الأنساب."
   ],
   "az": [
    "İbn Dəqiq əl-İd belə demişdir: \"Bu, əzəmətli bir hədisdir, özündə müxtəlif elm növlərini, qaydaları və ədəbləri cəm edir. Bu hədisdə müsəlmanların ehtiyaclarını mümkün qədər ödəməyin və onlara elm, mal, fiziki yardım, məsləhət, nəsihət və digər yollarla fayda verməyin fəziləti qeyd olunur\".",
    "Çətin vəziyyətdə olana (borcu qaytara bilməyənə) asanlıq göstərməyə təşviq etmək.",
    "Müsəlman qula kömək etməyə təşviq etmək. Çünki Uca Allah da qardaşına kömək edən kimsəyə, köməyi qədərində yardım edər.",
    "Bir müsəlmanı örtmək: onun eyiblərini axtarmamaq anlamındadır. Bəzi sələflərin belə dediyi rəvayət olunur: \"Elə bir qövmə rast gəldim ki, onların eyibləri yox idi. Lakin başqalarının eyiblərini danışdılar və nəticədə - insanlar da onların eyiblərini aşkara çıxartdı. Elə bir qövmə də rast gəldim ki, onların eyibləri var idi. Lakin başqalarının eyiblərini ört-basdır etdilər və nəticədə onların eyibləri də unuduldu\".",
    "İnsanların eyiblərini örtmək, heç də pisliyi görməməzlikdən gəlmək və onu dəyişdirməmək anlamına gəlmir. Əksinə, pislik aradan qaldırılmalı və eyib örtülməlidir. Bu, xüsusən fəsad törətməklə tanınmayan və azğınlıqda israrlı olmayan kəslər üçün tətbiq edilir. Amma bu cür tanınan şəxsə gəldikdə isə, onun eyibini örtmək bəyənilmir. Əksinə, əgər fitnə-fəsadın çıxması qorxusu olmasa, onun işi səlahiyyətli şəxslərə çatdırılmalıdır. Çünki onun eyibini örtmək, onu fəsadda daha da cəsarətləndirər, insanlara zərər verməyə təşviq edər və digər pis niyyətli, inadkar insanları da bu yolda davam etməyə sövq edər.",
    "Elm öyrənməyə, Quran oxumağa və öyrətməyə təşviq etmək.",
    "Nəvəvi belə demişdir: \"Bu hədisdə məsciddə Quran oxumaq üçün bir araya gəlməyin fəzilətinə dəlil vardır... Məscidlə yanaşı, bu fəziləti əldə etmək üçün məktəb, qarnizon və ya buna bənzər yerlərdə bir araya gəlmək də bura daxildir\". ‏",
    "Allah yalnız əməllərə görə mükafat verir, nəsil-nəcabətə görə deyil.‏"
   ],
   "en": [
    "Ibn Daqīq al-‘Īd said: This is a great Hadīth, comprising various types of knowledge, rules, and etiquettes. It highlights the merit of fulfilling the needs of Muslims and benefiting them in whatever way is possible, whether through knowledge, wealth, assistance, offering useful advice, giving counsel, or other means.",
    "Encouraging the act of making things easy for the one in difficulty.",
    "A Muslim is encouraged to help other Muslims, as Allah Almighty helps the one who helps his brother in proportion to his help.",
    "Among the ways of concealing a Muslim’s faults is: to refrain from seeking out his shortcomings. One of the predecessors is reported to have said: I met people who had no faults, yet they spoke about the faults of others, so people started mentioning their faults. And I met people who had faults but refrained from mentioning the faults of others, so their faults were forgotten.",
    "It is not a requirement of concealing the faults of others to neglect the prohibition of evil and not to change it. Rather, it should be changed and concealed at the same time, and this applies to those who are not known for corruption or persistence in transgression. As for one who is known for such behavior, it is not recommended to conceal his faults; instead, his affair should be referred to those in authority, provided that this does not lead to greater harm. This is because concealing his faults encourages him in his corruption and emboldens him to harm others, as well as emboldening others from among the wicked and stubborn.",
    "Encouraging the act of seeking knowledge, reciting, and studying the Qur’an.",
    "An-Nawawi said: This is evidence of the merit of gathering to recite the Quran in the mosque... and similar gatherings in a school, a garrison, or the like also attain this merit, Allah willing.",
    "Allah has made the recompense contingent upon deeds, not upon lineages."
   ],
   "ru": [
    "Ибн Дакык аль-'Ид сказал: «Это великий хадис, вобравший в себя все виды знаний, правил и этикета. В нём содержится указание на достоинство удовлетворения потребностей мусульман и принесения им пользы в соответствии с нашими возможностями, будь то знание, имущество, физическая помощь, указание на что-то полезное, благой совет и так далее».",
    "Побуждение облегчать положение несостоятельного должника.",
    "Побуждение помогать мусульманину, ибо Аллах помогает человеку в соответствии с тем, как тот помогает брату своему.",
    "Покрытие мусульманина предполагает, в том числе, и отказ от выслеживания его и выискивания в нём недостатков. От одного из наших праведных предшественников передают такую историю: «Я застал людей, у которых не было пороков, однако они стали говорить о пороках других, и люди стали приписывать им пороки. И я застал людей, у которых были пороки, однако они не говорили о пороках других, и их собственные пороки были преданы забвению».",
    "Покрывать людей — не значит в обязательном порядке оставлять порицаемое как есть и не пытаться изменить его. Нет, надлежит изменять порицаемое и при этом покрывать совершившего его. Это относится к тому, кто не имеет репутации нечестивца и не снискал дурной славы заядлого грешника. Что же касается широко известного своей нечестивостью, то покрывать такого не является желательным действием. Наоборот, о его действиях сообщают представителям власти, если нет риска скверных последствий, потому что покрытие его лишь соблазняет его упорствовать в своём нечестии и заставляет его осмелеть и обижать рабов Аллаха, а также поощряет других злодеев и упорствующих в грехах.",
    "Побуждение приобретать знание, читать и изучать Коран.",
    "Ан-Навави сказал: «В хадисе содержится доказательство достоинства собрания для чтения Корана в мечети... К мечети в достоинстве этого деяния приравнивается и собрание в медресе, гарнизоне и так далее, с позволения Всевышнего Аллаха».",
    "Награду Аллах дарует за деяния, а не за происхождение."
   ],
   "tr": [
    "İbn Dakîki'l-Îd şöyle demiştir: Bu, ilimlerin, kaidelerin ve adap kurallarının pek çok çeşidini içine alan büyük bir hadistir. Müslümanların ihtiyaçlarını gidermenin ve onlara ister ilimle, ister mal ile, ister yardımlaşma ile, ister bir maslahat hususunda yol göstermekle, ister nasihat ile yahut başka yollarla faydalı olmanın faziletini ihtiva eder.",
    "Zor durumda olana kolaylık göstermek teşvik edilmiştir.",
    "Hadiste Müslüman kardeşine yardım etmek teşvik edilmiştir. Şüphesiz Allah Teâlâ da kuluna, kardeşine yaptığı yardıma göre yardım eder.",
    "Bir Müslümanın kusurlarını örtmenin bir yolu da onun kusurlarını araştırmamaktır. Nitekim bazı selef alimlerinden şöyle rivayet edilmiştir: Öyle bir topluluğa yetiştim ki, onların herhangi bir kusurları yoktu; fakat insanların kusurlarını dile getirdiler, bunun üzerine insanlar da onlara kusurlar nispet ettiler. Yine öyle bir topluluğa yetiştim ki, onların kusurları vardı; fakat insanların kusurlarını söylemekten sakındılar, bu sebeple de kendi kusurları unutuldu.",
    "İnsanların ayıplarını örtmek, kötülüğü görmezden gelmek ve onu değiştirmemek anlamına gelmez. Bilakis kötülük ortadan kaldırılır ve (failin) ayıbı örtülür. Bu ise, fesat ve azgınlıkta ısrar etmediği bilinen kimseler hakkında geçerlidir. Fakat fesadıyla tanınan kimse hakkında hatasını örtmek müstehap değildir; aksine, bir fitne ve zarar doğurmayacaksa durumu yetki sahibine bildirilir. Çünkü bozguncunun ayıbının örtülmesi, onu fesat çıkarmaya, insanlara zarar vermeye teşvik eder ve diğer kötü niyetlileri de aynı şekilde cesaretlendirir.",
    "İlim talep etmek, Kur’ân okumak ve onu müzakere etmek teşvik edilmiştir.",
    "Nevevî şöyle demiştir: Bu hadiste, mescitte Kur’ân okumak için toplanmanın faziletine delil vardır… Allah'ın izniyle, bu fazileti elde etme hususunda, medrese, ribât ve benzeri yerlerde toplanmak da mescide kıyas edilir.",
    "Allah Teâlâ, mükâfatı soylara göre değil, amele göre takdir etmiştir."
   ]
  }
 },
 "37": {
  "title": {
   "ar": "إن الله كتب الحسنات والسيئات، ثم بين ذلك",
   "az": "“Allah yaxşı və pis əməlləri yazmış, sonra da bunları bəyan etmişdir",
   "en": "Allah has written the good deeds and bad deeds, then clarified that",
   "ru": "Поистине, Аллах записал добрые и дурные дела, после чего разъяснил это",
   "tr": "Allah Teâlâ, iyilik ve kötülükleri takdir edip yazdıktan sonra bunların iyi ve kötü oluşunu şöyle açıkladı"
  },
  "text": {
   "az": "İbn Abbas (Allah onların hər ikisindən razı olsun) rəvayət edir ki, Rəsulullah (sallallahu aleyhi va səlləm) Mübarək və Uca olan Rəbbindən belə rəvayət etmişdir: “Allah yaxşı və pis əməlləri yazmış, sonra da bunları bəyan etmişdir. Kim bir yaxşı iş görməyə niyyət edərsə, sonra bunu etməzsə, Allah onu Öz dərgahında tam bir savab olaraq yazar. Əgər o yaxşı iş görməyə niyyət edərsə, sonra bunu edərsə, Allah onu Öz dərgahında on savabdan yeddi yüzədək, hətta bundan qat-qat artıq savab olaraq yazar. Kim bir pis iş görməyə niyyət edərsə, sonra bunu etməzsə, Allah onu Öz dərgahında tam bir savab olaraq yazar. Əgər o, pis iş görməyə niyyət edərsə və bunu edərsə, Allah onu yalnız bir günah olaraq yazar”.",
   "en": "Ibn ‘Abbās (may Allah be pleased with him and his father) reported that the Messenger of Allah (ﷺ) said, reporting from his Almighty Lord: \"Allah has written the good deeds and bad deeds, then clarified that. If someone intends to do a good deed but does not do it, Allah writes it as a complete good deed for him, and if he does it, Allah writes it as ten good deeds, multiplied up to seven-hundred times and plenty more times. If someone intends to do a sin but does not do it, Allah writes it as a complete good deed. If he intends to do a sin and does it, Allah writes it as one sin.\"",
   "ru": "Ибн ‘Аббас, да будет доволен Аллах им и его отцом, сообщил, что Посланник Аллаха, да благословит его Аллах и приветствует, передававший слова своего Всеблагого и Всевышнего Господа, сказал: «Поистине, Аллах записал добрые и дурные дела, после чего разъяснил это: “За тем, кто решит совершить доброе дело, но не совершит его, Аллах запишет у Себя совершённое полное доброе дело. Если он решит [совершить доброе дело] и совершит его, Аллах запишет у Себя [совершение] от десяти до семисот добрых дел, или даже больше. Если он решит совершить дурное дело, но не совершит его, Аллах запишет [за ним] у Себя совершённое полное доброе дело. А если он решит [совершить дурное дело] и совершит его, то Аллах запишет [за ним, лишь] одно дурное дело”»",
   "tr": "İbni Abbas -radıyallahu anhuma-’dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- Rabbi -Tebâreke ve Teâlâ-'dan rivayet ettiği bir hadiste şöyle buyurmuştur: «Allah Teâlâ, iyilik ve kötülükleri takdir edip yazdıktan sonra bunların iyi ve kötü oluşunu şöyle açıkladı: Kim bir iyilik yapmak ister de yapamazsa, Allah bunu yapılmış tam bir iyilik olarak yazar. Şayet bir kimse iyilik yapmak ister sonra da onu yaparsa, Allah o iyiliği on mislinden başlayıp yedi yüz misliyle, hatta kat kat fazlasıyla yazar. Şayet insan bir kötülük yapmak ister de onu yapmadan vazgeçerse, Allah bunu ona tam bir sevap olarak yazar. Eğer bu kötülüğü yapmak ister ve bu kötülüğü yaparsa, Allah; o kötülüğe sadece bir günah olarak yazar.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "هذا الحديث مما يرويه النبي صلى الله عليه وسلم عن ربه، ويسمى بالحديث القدسي أو الإلهي، وهو الذي لفظه ومعناه من الله، غير أنه ليست فيه خصائص القرآن التي امتاز بها عما سواه ، من التعبد بتلاوته والطهارة له والتحدي والإعجاز وغير ذلك.",
    "إثبات كتابة الله تعالى الحسنات والسيئات، ثم بيانه ذلك لعباده حتى يعلموا ذلك، ويكونوا على بصيرة من أمرهم، فيمتثلوا أمره ويجتنبوا نهيه على هدى من ربّهم.",
    "بيانُ فضل الله تعالى العظيم على هذه الأمة في كتابة الحسنات ومضاعفتها، وعدم كتابة السيئات إلا بعد فعلها وكتابتها سيئة واحدة.",
    "الزيادة في مضاعفة الحسنات بحسب ما في القلب من الإخلاص وتَعَدِّي النَّفْع ونحو ذلك، فيضاعفها الله برحمته وفضله.",
    "بيان الفضل الذي يترتب للعبد على ترك السيئة وهِجران لذته، وترك شهوته من أجل ربه عز وجل رغبةً في ثوابه، ورهبةً من عقابه.",
    "من لطف الله تعالى بالأمة أن ضاعف لها حسناتها ولم يضاعف سيئاتها.",
    "كتابة الملائكة لجميع الأعمال من أعمال القلوب والجوارح."
   ],
   "az": [
    "Xeyir əməlin savabının qat-qat artması, bunun Allah dərgahında yazılması və pis əməllərin sadəcə misliylə əvəzinin verilməsi, Allahın bu ümmətə olan böyük lütfüdür.",
    "Əməllərdə niyyətin əhəmiyyəti və onlara təsiri.",
    "İzzət və cəlal sahibi olan Allahın lütfü, şəfqəti və rəhmətidir ki, kim bir xeyir əmələ niyyət edərsə, lakin ona müvəffəq olmazsa, Allah həmin niyyəti xeyir əməl olaraq yazar."
   ],
   "en": [
    "The Hadīth highlights Allah's great favor upon this Ummah as He multiplies their good deeds and writes them down with Himself and does not multiply their bad deeds.",
    "It shows the significance of intention in terms of deeds and their effect.",
    "It demonstrates Allah's grace, kindness, and benevolence, for if a person intends to do a good deed yet does not perform it, Allah writes it down as a good deed."
   ],
   "ru": [
    "Хадис содержит в себе указание на великую милость Аллаха по отношению к этой умме (общине мусульман), которая состоит в том, что благие дела записываются пред Аллахом приумножаясь, а плохие поступки - без приумножения.",
    "Значимость и влияние намерения при совершении дел.",
    "Щедрость, доброта и милость Всемогущего и Великого Аллаха. Намеревающемуся совершить благодеяние, но не совершившему его, Аллах записывает как одно совершенное благое дело."
   ],
   "tr": [
    "İşlenen hayırların karşılığının kat kat verilmesi ve Yüce Allah'ın katında bunların yazılması, işlenen günahın sadece karşılığının verilmesi ile Allah'ın bu ümmet üzerindeki büyük lütfu beyan edilmiştir.",
    "Amellerde niyetin önemi ve tesiri ifade edilmiştir.",
    "İyiliği yapmak isteyip yapamayan kimseye tam bir sevap verilmesi Allah -Azze ve Celle-'nin lütfu, ihsanı ve cömertliğidir."
   ]
  }
 },
 "38": {
  "title": {
   "ar": "إن الله تعالى قال: من عادى لي وليا فقد آذنته بالحرب، وما تقرب إلي عبدي بشيء أحب إلي مما افترضت عليه",
   "az": "Uca Allah belə demişdir: Kim mənim bir vəlimə (dostuma, yaxın quluma) düşmənçilik edərsə, mən ona müharibə elan edərəm. Qulum Mənə, ona fərz etdiyim ibadətlərdən daha sevimli başqa bir şeylə yaxınlaşa bilməz",
   "en": "Allah Almighty says: I will declare war against one who shows hostility to a close ally of Mine. And the most beloved thing with which My slave comes nearer to Me is what I have enjoined upon him",
   "ru": "Поистине, Всевышний Аллах сказал: “Тому, кто враждует с Моим приближённым, Я объявил войну! Любимейшее из всего, что [делает] раб Мой в стремлении приблизиться ко Мне, для Меня то, что Я вменил ему в обязанность",
   "tr": "Allah Teâlâ şöyle buyurmuştur: Her kim beni tanıyan ve ihlâs ile bana ibadet eden bir kuluma düşmanlık ederse, ben de ona savaş ilan ederim. Kulum bana, kendisine farz kıldığım şeylerden daha sevgili olan bir şeyle yaklaşamaz"
  },
  "text": {
   "az": "Əbu Hureyra (Allah ondan razı olsun) rəvayət edir ki, Rəsulullah (sallallahu aleyhi va səlləm) belə buyurmuşdur: \"Uca Allah belə demişdir: Kim mənim bir vəlimə (dostuma, yaxın quluma) düşmənçilik edərsə, mən ona müharibə elan edərəm. Qulum Mənə, ona fərz etdiyim ibadətlərdən daha sevimli başqa bir şeylə yaxınlaşa bilməz. Qulum mənə nafilə ibadətlərlə o qədər yaxınlaşar ki, Mən onu sevərəm. Mən onu sevdikdə, onun eşidən qulağı, görən gözü, tutan əli və yeriyən ayağı olaram. Məndən bir şey istəsə, ona verərəm, Mənə sığınsa, onu qoruyaram\".",
   "en": "Abu Hurayrah (may Allah be pleased with him) reported: The Messenger of Allah (ﷺ) said: \"Allah Almighty says: I will declare war against one who shows hostility to a close ally of Mine. And the most beloved thing with which My slave comes nearer to Me is what I have enjoined upon him; and My slave keeps on coming closer to Me through performing supererogatory acts of worship till I love him. When I love him, I become his hearing with which he hears, his sight with which he sees, his hand with which he seizes, and his leg with which he walks; and if he asks (something) from Me, I will surely give it to him, and if he asks My Protection (refuge), I will surely protect him.\"",
   "ru": "Абу Хурайра, да будет доволен им Аллах, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Поистине, Всевышний Аллах сказал: “Тому, кто враждует с Моим приближённым, Я объявил войну! Любимейшее из всего, что [делает] раб Мой в стремлении приблизиться ко Мне, для Меня то, что Я вменил ему в обязанность. И не перестаёт раб Мой приближаться ко Мне, совершая дополнительные дела [поклонения], пока Я не полюблю его. Когда же Я полюблю его, то стану его слухом, посредством которого он будет слышать, и его зрением, посредством которого он будет видеть, и его рукой, которой он будет хватать, и его ногой, с помощью которой он будет ходить. И если он попросит Меня [о чём-нибудь], Я обязательно дарую ему [это], а если обратится ко Мне за защитой, Я обязательно защищу его”»",
   "tr": "Ebû Hureyre -radıyallahu anh-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Allah Teâlâ şöyle buyurmuştur: Her kim beni tanıyan ve ihlâs ile bana ibadet eden bir kuluma düşmanlık ederse, ben de ona savaş ilan ederim. Kulum bana, kendisine farz kıldığım şeylerden daha sevgili olan bir şeyle yaklaşamaz. Kulum bana nafile ibadetlerle yaklaşmaya devam eder; nihayet ben onu severim. Onu sevdiğim zaman, artık onun işiten kulağı, gören gözü, tutan eli ve yürüyen ayağı olurum. Benden bir şey isterse mutlaka ona veririm. Benden sığınma dilerse, mutlaka onu korurum.»"
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "هذا الحديث ممّا يَرويه النبيُّ صلى الله عليه وسلم عن ربه، ويُسمّى بالحديث القُدْسِي أو الإلهي، وهو الذي لَفْظُه ومعناه مِن الله، غير أنه ليست فيه خصائصُ القرآن التي امتاز بها عما سواه، من التعبُّدِ بتلاوتِه والطهارة له والتَّحَدِّي والإعجاز، وغير ذلك.",
    "النهي عن إيذاء أولياء الله والترغيب في حُبِّهم، والاعتراف بفضلهم.",
    "الأمر بمعاداة أعداء الله وتحريم موالاتهم.",
    "مَن ادَّعَى ولايةَ اللهِ بدون اتّباع شرعِه فهو كاذبٌ في دعواه.",
    "تُنالُ ولايةُ الله بفعل الواجبات وترك المحرمات.",
    "مِن أسباب محبة الله للعبد وإجابة دعوته فِعْلُ النوافل بعد القيام بالواجبات وترك المحرمات.",
    "الدلالة على شرف الأولياء ورفعة منزلتهم."
   ],
   "az": [
    "Bu hədis Peyğəmbərin (Allahın salavatı və salamı onun üzərinə olsun) öz Rəbbindən rəvayət etdiyi hədislərdən biridir, Qüdsi və ya ilahi hədis adlanır. Bu, mənası və sözləri Allah tərəfindən olan hədisdir. Lakin bu hədislərdə, Qurana xas olan və Quranı başqalarından fərqlənirən xüsusiyyətlər yoxdur. Məsələn, onu oxumaqla ibadət etmək, onun üçün pak olmaq, onunla meydan oxumaq, möcüzəvi olması və s. (bu xüsusiyyətlər yalnız Qurana xasdır, qüdsi hədisdə yoxdur).",
    "Allahın dostlarına əziyyət verməyin qadağan edilməsi, onları sevmək və fəzilətlərini etiraf etməyə isə təşviq etmək.",
    "Allahın düşmənləri ilə düşmənçilik etməyin əmr olunması və onlarla dostluq etməyin qadağan olunması.",
    "Hər kim Allahın şəriətinə tabe olmadan Onun dostu olduğunu iddia edərsə, o, iddiasında yalançıdır.",
    "Allahın dostluğu vacibləri yerinə yetirmək və haramları tərk etməklə əldə edilir.",
    "Allahın qulu sevməsinin və onun duasına cavab verməsinin səbəblərindən biri də, vacibləri yerinə yetirib, haramları tərk etdikdən sonra nafilə (vacib olmayan əlavə) ibadətlər etməkdir.",
    "Allah dostlarının şərəfinə və onların Allah qatında yüksək məqama sahib olmalarına işarə."
   ],
   "en": [
    "This Hadīth is part of what the Prophet (may Allah's peace and blessings be upon him) narrates from his Lord, and it is called a Qudsi or Divine Hadīth. Its wording and meaning are from Allah; however, it does not have the unique characteristics of the Qur'an that include reciting it as a form of worship, getting purified for it, presenting it as a challenge, its miraculousness, etc.",
    "It is prohibited to harm the pious worshippers of Allah, but loving them and acknowledging their merits are encouraged.",
    "It is commanded to show enmity towards the enemies of Allah and it is prohibited to take them as allies.",
    "Whoever claims to be a pious worshipper of Allah without following His Shariah is a liar in his claim.",
    "Being a pious worshipper of Allah can be attained by carrying out religious duties and refraining from prohibitions.",
    "Among the means that lead one to attain the love of Allah and to have his supplication answered is performing supererogatory deeds after carrying out the duties and refraining from the prohibitions.",
    "Indicating the honor and high status of the pious worshippers."
   ],
   "ru": [
    "Этот хадис относится к тому, что Пророк (мир ему и благословение Аллаха) передаёт от Господа своего. Такие хадисы получили название кудси (священный) или иляхи (божественный). Фразы и смысл таких хадисов исходят от Аллаха, однако они не обладают особенностями, которые отличают Коран от всего остального: мусульмане поклоняются Аллаху посредством чтения Корана, входят в состояние ритуальной чистоты для его чтения, людям брошен вызов попытаться придумать нечто подобное Корану, и Коран абсолютно уникален и неповторим. Имеются в виду эти и другие особенности Корана.",
    "Запрет обижать приближённых Аллаха и побуждение любить их, а также признание их достоинств.",
    "Веление враждовать с врагами Аллаха и запрет лояльности по отношению к ним.",
    "Кто объявляет себя приближённым Аллаха и при этом не следует шариату, тот лжёт в своём утверждении.",
    "Приближёнными Аллаха люди становятся посредством исполнения Его велений и соблюдения Его запретов.",
    "К причинам любви Аллаха к Его рабу и ответа на его мольбы относится совершение дополнительного поклонения после совершения обязательного и отдаления от запретного.",
    "Указание на достоинства приближённых Аллаха и высокое положение, отведённое им."
   ],
   "tr": [
    "Bu hadis Peygamber Efendimiz -sallallahu aleyhi ve sellem-'in Rabbinden rivayet ettiği bir hadistir. Kutsi hadis veya ilahî hadis olarak isimlendirilir, lafzı ve manası Allah'tandır. Fakat Kur'an'ı diğer şeylerden ayıran, tilavetiyle ibadet yapılıyor olması, Kur'an okumak için abdest alma, mucize oluşu ve diğer özellikleri kutsi hadiste bulunmaz.",
    "Allah veli kullarına zarar vermek yasaklanmış ve onları sevmek ve faziletlerini kabul etmek teşvik edilmiştir.",
    "Allah'ın düşmanlarına karşı düşmanlık yapmak emredilmiş, Allah'ın düşmanlarına dost olmak haram kılınmıştır.",
    "Her kim Allah'ın dinine uymadan O'nun dostluğunu iddia ederse, iddiasında yalan söylüyordur.",
    "Allah'ın dostluğu, farzları yerine getirmek ve haramları terk etmekle olur.",
    "Allah'ın kulunu sevmesinin ve duasına icabet etmesinin sebeplerinden biri de, farzları eda ettikten ve haramları terk ettikten sonra nafile ibadetleri yapmasıdır.",
    "Bu hadis veli kulların saygınlık ve yüksek makamlara sahip olduklarını gösterir."
   ]
  }
 },
 "39": {
  "title": {
   "ar": "إن الله تجاوز لي عن أمتي الخطأ والنسيان وما استكرهوا عليه",
   "az": "Həqiqətən Allah mənim xətrimə ümmətimin xətadan, unutqanlıq üzündən və məcburiyyət qarşısında qalıb etdiyi günahlarından keçmişdir",
   "en": "Allah has pardoned for me the mistakes and forgetfulness of my Ummah, and what they were coerced into doing",
   "ru": "Поистине, Аллах простит моей общине ради меня то, что совершено по ошибке, по забывчивости или по принуждению",
   "tr": "Şüphesiz Allah, ümmetim hakkında hatalarını, unutmalarını ve zorla yapmaya mecbur kaldıklarını bağışlamıştır"
  },
  "text": {
   "az": "İbn Abbas (Allah ondan və atasından razı olsun) rəvayət edir ki, Allah Rəsulu (sallallahu aleyhi va səlləm) belə demişdir: \"Həqiqətən Allah mənim xətrimə ümmətimin xətadan, unutqanlıq üzündən və məcburiyyət qarşısında qalıb etdiyi günahlarından keçmişdir\".",
   "en": "Ibn ‘Abbās (may Allah be pleased with him and his father) reported that the Messenger of Allah (ﷺ) said: \"Allah has pardoned for me the mistakes and forgetfulness of my Ummah, and what they were coerced into doing.\"",
   "ru": "Ибн ‘Аббас, да будет доволен Аллах им и его отцом, передал, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Поистине, Аллах простит моей общине ради меня то, что совершено по ошибке, по забывчивости или по принуждению»",
   "tr": "İbn Abbâs -radıyallahu anhuma-'dan rivayet edildiğine göre, Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Şüphesiz Allah, ümmetim hakkında hatalarını, unutmalarını ve zorla yapmaya mecbur kaldıklarını bağışlamıştır.»"
  },
  "grade": {
   "ar": "قال النووي: حديث حسن",
   "az": "[قال النووي: حديث حسن]",
   "en": "[An-Nawawi said: It is a Hasan (sound) Hadīth]",
   "ru": "[Ан-Навави сказал: «Это — хороший хадис»]",
   "tr": "[Nevevî şöyle demiştir: Hasen bir hadistir]"
  },
  "benefits": {
   "ar": [
    "سعة رحمة الله -عزّ وجل- ولطفه بعباده حيث رفع عنهم الإثم إذا صدرت منهم المعصية على هذه الأحوال الثلاثة.",
    "فضل الله على النبي محمد صلى الله عليه وسلم وأمته.",
    "رفعُ الإثم لا يعني رفع الحكم أو الضمان، فمثلًا من نسي الوضوء، وصلى ظانًّا أنه متطهر، فلا إثم عليه بذلك، ولكن عليه الوضوء وإعادة الصلاة.",
    "لا بد في رفع الإثم بالإكراه من توفر الشروط، مثل أن يكون المكِره قادرًا على تنفيذ ما هدد به."
   ],
   "az": [
    "Uca Allahın qullarına olan geniş mərhəməti və lütfü. Belə ki, O, qullarının bu üç halda etdikləri günahları bağışlamışdır.",
    "Uca Allahın Muhəmməd peyğəmbərə (sallallahu əleyhi va səlləm) və onun ümmətinə olan neməti.",
    "Günahın götürülməsi (bağışlanması) hökmün və ya məsuliyyətin aradan qalxması anlamında deyil. Məsələn: Bir kəs dəstəmaz almağı unudaraq təharətli olduğunu zənn edib namaz qılarsa, buna görə ona günah yazılmaz. Lakin o, yenidən dəstəmaz almalı və namazı təkrar qılmalıdır.",
    "Məcburiyyət halında günahın götürülməsi üçün bəzi şərtlərin mövcud olması vacibdir. Onlardan biri də budur ki, məcbur edən şəxs, etdiyi təhdidi həyata keçirməyə həqiqətən qadir olmalıdır."
   ],
   "en": [
    "It demonstrates Allah's vast mercy and kindness toward His servants, as He places no sin on them if they do anything wrong under these three conditions.",
    "It indicates the favor Allah Almighty bestowed upon Prophet Muhammad (ﷺ) and his Ummah.",
    "Removal of sin does not mean removal of the relevant ruling or compensation. For example, if a person forgets to perform ablution and offers prayer thinking that he is in a state of ritual purity, he incurs no sin, but he is required to make ablution and repeat the prayer.",
    "For the removal of sin in the case of coercion, certain requirements should be met, such as the case that the coercive person can implement his threat."
   ],
   "ru": [
    "Безграничная милость Великого и Всемогущего Аллаха и Его забота о Своих рабах, заключающаяся в снятии с них греха в этих трёх ситуациях.",
    "Проявление милости Аллаха к Пророку Мухаммаду, да благословит его Аллах и приветствует, и его общине.",
    "Снятие греха не означает отмену шариатского предписания или ответственности. Например, если человек забыл, что у него нет ритуального омовения, и совершил молитву полагая что он в состоянии очищения, то за это греха на нём нет, но он обязан совершить омовение и повторить молитву.",
    "Для снятия греха по причине принуждения (икрах) необходимо наличие условий, например, чтобы угрожающий действительно мог осуществить свою угрозу."
   ],
   "tr": [
    "Allah -Azze ve Celle-'nin rahmetinin genişliği ve kullarına olan lütfu, bu üç hâl üzere kendilerinden günah meydana geldiğinde onlardan sorumluluğu kaldırmış olmasıdır.",
    "Allah'ın, Peygamberi Muhammed -sallallahu aleyhi ve sellem- ve ümmetinin üzerine olan lütfu ifade edilmiştir.",
    "Günahın kaldırılması, hükmün veya tazminin kaldırılması anlamına gelmez. Mesela abdest almayı unutan ve abdestli olduğunu zannederek namaz kılan kimse bu sebeple günaha girmez; fakat ona düşen abdest alıp namazı yeniden kılmaktır.",
    "Zorlama sebebiyle günahın düşmesi için bazı şartların bulunması gerekir. Mesela, zorlayan kimsenin tehdidini yerine getirebilecek güçte olması gibi."
   ]
  }
 },
 "40": {
  "title": {
   "ar": "كن في الدنيا كأنك غريب أو عابر سبيل",
   "az": "Dünyada bir qərib və ya bir müsafir kimi ol!",
   "en": "Be in this world as if you are a stranger or a wayfarer",
   "ru": "Будь в этом мире словно чужестранец или путник",
   "tr": "Dünyada bir garip gibi veya bir yolcu gibi ol"
  },
  "text": {
   "az": "Abdullah bin Ömərdən (Allah onların hər ikisindən razı olsun) rəvayət edilir ki, o, demişdir: Peyğəmbər (sallallahu aleyhi və səlləm) mənim çiynimdən tutub dedi: \"Dünyada bir qərib və ya bir müsafir kimi ol!\". İbn Ömər (bu hədisi danışandan sonra) deyərdi: Axşama çıxdığın zaman səhəri, səhərə çıxdığın zaman da axşamı gözləmə! Xəstəliyin üçün sağlamlığında, ölümün üçün həyatında hazırlıq gör.",
   "en": "‘Abdullah ibn ‘Umar (may Allah be pleased with him and his father) reported: The Messenger of Allah (may Allah's peace and blessings be upon him) took me by the shoulder and said: \"Be in this world as if you are a stranger or a wayfarer.\" Ibn ‘Umar used to say: If you reach the evening, do not wait for the morning, and if you reach the morning, do not wait for the evening. Take from your health for your sickness and from your life for your death.",
   "ru": "От ‘Абдуллах ибн ‘Умар, да будет доволен Аллах им и его отцом, передаётся, что он сказал: «Однажды Посланник Аллаха (да благословит его Аллах и приветствует) взял меня за плечо и сказал: «Будь в этом мире словно чужестранец или путник».\nА Ибн Умар, да будет доволен Аллах им и его отцом, говорил: «Когда настанет вечер — не ожидай утра, а когда наступит утро — не ожидай вечера. Пользуйся своим здоровьем до наступления болезни и своей жизнью до наступления смерти».",
   "tr": "Abdullah b. Ömer -radıyallahu anhuma-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah –sallallahu aleyhi ve sellem- omzumdan tutup bana şöyle buyurdu: «Dünyada bir garip gibi veya bir yolcu gibi ol.» İbn Ömer -radıyallahu anhuma- şöyle diyordu: \"Akşama erdin mi sabahı bekleme, sabaha erdin mi akşamı bekleme. Sağlıklı olduğun sırada hastalık hali için hazırlık yap. Hayatta iken de ölümün için hazırlık yap.\""
  },
  "grade": {
   "ar": "صحيح",
   "az": "[Səhih]",
   "en": "[Authentic]",
   "ru": "[Достоверный хадис]",
   "tr": "[Sahih Hadis]"
  },
  "benefits": {
   "ar": [
    "وضع المُعلّم كفَّه على كتف المتعلم عند التعليم للتأنيس والتنبيه.",
    "الابتداء بالنصيحة والإرشاد لمن لم يطلب ذلك.",
    "حسن تعليم النبي صلى الله عليه وسلم بضرب الأمثال المُقْنِعَة، بقوله: \"كُنْ فِي الدُّنْيَا كَأَنَّكَ غَريْبٌ أَوْ عَابِرُ سَبِيْلٍ\".",
    "اختلاف الناس في سيْرهم إلى الآخرة؛ فعابر السبيل، منزلة أعلى في الزهد من منزلة الغريب.",
    "بيان قِصَر الأمل، والاستعداد للموت.",
    "الحديث لا يدل على ترك الرزق وتحريم ملذات الدنيا؛ ولكن يدل على الترغيب في الزهد فيها، والتَّقَلُّل منها.",
    "المسارعة إلى الأعمال الصالحة قبل أن لا يقدر عليها، ويحول مرض أو موت.",
    "فضيلة عبد الله بن عمر رضي الله عنهما حيث تأثّر بهذه الموعظة من رسول الله صلى الله عليه وسلم.",
    "وطن المؤمنين هي الجنة فهو غريب على الدنيا، وهو مسافر للدار الآخرة، فلا يُعلِّق قلبه بشيء من بلد الغربة، بل قلبه متعلق بوطنه الذي يرجع إليه، وإقامته في الدنيا ليقضي حاجته وجهازه للرجوع إلى وطنه."
   ],
   "az": [
    "Öyrədərkən ​​ünsiyyət qurmaq və diqqəti cəlb etmək üçün müəllimin əlini tələbənin çiyninə qoyması.",
    "Nəsihət istəməyən kimsəyə nəsihət və doğru yol göstərməklə başlamaq.",
    "Peyğəmbərin (sallallahu aleyhi və səlləm) qaneedici misallar çəkməklə gözəl bir üsulda elm öyrətməsi. Buna misal Peyğəmbərin (sallallahu aleyhi və səlləm): \"Dünyada bir qərib yaxud bir müsafir kimi ol!\" - hədisidir.",
    "İnsanların axirətə gedən yolda müxtəlif olmaları. Yoldan keçən yolçu zahidlikdə qəribdən daha yüksək dərəcəyə malikdir.",
    "Ümidin qısa olması və ölümə hazırlaşmanın bəyan edilməsi.",
    "Hədis ruzini tərk etməyə və dünya ləzzətlərini qadağan etməyə dəlalət etmir, lakin hədis, dünyada zahid olmağa və az ilə kifayətlənməyə dəlalət edir.",
    "Saleh əməllərə, xəstəlik və ya ölüm onların qarşısını alıb insanı aciz buraxmadan əvvəl tələsmək.",
    "Abdullah bin Ömərin (Allah onların hər ikisindən razı olsun) fəziləti. Belə ki o, Peyğəmbərin (sallallahu aleyhi və səlləm) bu nəsihətindən təsirlənmişdir.",
    "Möminlərin vətəni Cənnətdir. O, bu dünyaya, axirət yolçuluğuna səfərə çıxmış qərib bir kimsədir. Buna görə də o, qəlbini qürbət yurdunda heç bir şeyə bağlamır. Əksinə, onun qəlbi, qayıdacağı vətəninə bağlıdır. Onun bu dünyada qalması, ehtiyacını ödəmək və vətəninə (Cənnətə) qayıtmağa hazırlaşması üçündür."
   ],
   "en": [
    "A teacher may put his hand on his student's shoulder as he instructs him as an expression of cordiality and to attract his attention.",
    "One may offer advice and guidance to those who do not ask for it.",
    "The Prophet's excellent approach in teaching by making convincing comparisons, as he said: \"Be in this world as if you are a stranger or a wayfarer.\"",
    "People vary in their advance towards the Hereafter, bearing in mind that the status of the wayfarer is higher than that of the stranger in terms of asceticism.",
    "One should have simple ambitions in this world and should be prepared for death.",
    "The Hadīth does not denote the renunciation of sustenance or the prohibition of worldly pleasures; rather, it denotes asceticism in such things and consuming less thereof.",
    "Hastening to righteous deeds before one is unable to perform them due to sickness or death.",
    "The merit of ‘Abdullah ibn ‘Umar (may Allah be pleased with him and his father) as he was influenced by this advice from the Messenger of Allah (may Allah's peace and blessings be upon him).",
    "Paradise is the believer's homeland; hence, he is a stranger in this world and a traveler to the Hereafter. He does not allow his heart to be attached to anything of this foreign land; rather, his heart is attached to his homeland, to which he will return. His stay in this world is to fulfill his needs and get prepared to return to his homeland."
   ],
   "ru": [
    "Учитель кладёт свою руку на плечо ученика во время обучения для создания дружеской атмосферы и привлечения его внимания.",
    "Начинать с предоставления совета и наставления тем, кто сам об этом не просил.",
    "Прекрасный способ обучения Пророка, да благословит его Аллах и приветствует, заключается в использовании убедительных примеров, как в его словах: «Будь в этом мире, словно чужестранец или путник».",
    "Люди различаются в своём пути к вечной жизни: путник занимает более высокое положение в аскетизме, чем чужестранец.",
    "Разъяснение краткости земных надежд и настоятельная необходимость постоянной готовности к смерти.",
    "Хадис не говорит о полном отказе от средств к существованию или запрете мирских удовольствий, но побуждает к сдержанности и ограничению в их использовании.",
    "Поспешность в совершении праведных дел до того, как болезнь или смерть лишат такой возможности.",
    "Достоинство Абдуллаха ибн Умара, да будет доволен Аллах ими обоими, заключается в том, что он глубоко проникся этим наставлением от Посланника Аллаха, да благословит его Аллах и приветствует.",
    "Родина верующих — это Рай, поэтому они являются чужестранцами в этом мире. Они путники, направляющиеся к вечной обители, и потому не привязывают сердца ни к чему в этой временной жизни. Их сердце связано с родиной, к которой они стремятся вернуться. Пребывание в этом мире для них лишь временное, чтобы выполнить свои нужды и подготовиться к возвращению на истинную родину."
   ],
   "tr": [
    "Öğretmenin, eğitim-öğretimde öğrencinin omzuna elini koyması, yakınlık ve dikkatini çekmek içindir.",
    "Bir kimse talep etmemiş olsa bile ona nasihat ve rehberlik edilir.",
    "Peygamber -sallallahu aleyhi ve sellem-’in, “Dünyada kendini bir garip veya bir yolcu gibi kabul et.” sözüyle ikna edici misaller vererek yaptığı eğitimin güzelliği ifade edilmiştir.",
    "İnsanların ahirete yolculukları farklılık gösterir. Yolcunun zahitlik derecesi, gurbette yaşayandan daha yüksektir.",
    "Uzun emellerden sakınmak ve ölüme hazırlıklı olmak ifade edilmiştir.",
    "Hadis, rızkı terk etmeye veya dünyanın helâl nimetlerini haram kılmaya delalet etmez; bilakis dünyaya karşı zühde teşvik eder ve ondan mümkün olduğunca az ile yetinmeye yönlendirir.",
    "Salih amelleri işlemede, hastalık veya ölüm engel olmadan önce acele etmek gerekir.",
    "Rasûlullah -sallallahu aleyhi ve sellem-'in bu öğüdünden etkilenmesi, Abdullah b. Ömer -radıyallahu anhuma-'nın faziletini ifade eder.",
    "Müminlerin vatanı Cennet'tir. O, dünyaya yabancıdır ve ahirete yolculuk etmektedir. Kalbini gurbetteki hiçbir şeye bağlamaz; kalbi, döneceği asıl yurduna bağlıdır. Bu dünyada bulunmasının amacı; ihtiyaçlarını karşılamak ve vatanına dönüş için hazırlık yapmaktır."
   ]
  }
 },
 "41": {
  "title": {
   "ar": "لا يؤمن أحدكم حتى يكون هواه تبعا لما جئت به",
   "az": "“Sizin heç biriniz nəfsi istəkləri mənim gətirdiyimə tabe olmadıqca, iman etmiş olmaz”",
   "en": "None of you (truly) believes until his personal desire complies with what I have come with",
   "ru": "Никто из вас не уверует до тех пор, пока его страсть - не последует за тем, с чем я пришёл",
   "tr": "Sizden hiçbiriniz, arzusu benim getirdiğime tâbi olmadıkça gerçek iman etmiş olamaz"
  },
  "text": {
   "az": "Əbu Muhəmməd Abdullah bin Amr bin əl-As (Allah onların hər ikisindən razı olsun) rəvayət edir ki, Rəsulullah (sallallahu aleyhi va səlləm) belə demişdir: “Sizin heç biriniz nəfsi istəkləri mənim gətirdiyimə tabe olmadıqca, iman etmiş olmaz”.",
   "en": "Abu Muhammad ‘Abdullah ibn ‘Amr ibn al-‘Ās (may Allah be pleased with him and his father) reported: The Messenger of Allah (ﷺ) said: \"None of you (truly) believes until his personal desire complies with what I have come with.\"",
   "ru": "Передают со слов Абу Мухаммада ‘Абдаллаха ибн ‘Амра ибн аль-‘Аса, да будет доволен Аллах им и его отцом, что Посланник Аллаха, да благословит его Аллах и приветствует, сказал: «Никто из вас не уверует до тех пор, пока его страсть - не последует за тем, с чем я пришёл».",
   "tr": "Ebû Muhammed Abdullah b. Amr b. el-Âs -radıyallahu anhuma-'dan rivayet edildiğine göre o şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem- şöyle buyurmuştur: «Sizden hiçbiriniz, arzusu benim getirdiğime tâbi olmadıkça gerçek iman etmiş olamaz.»"
  },
  "grade": {
   "ar": "قال النووي: حديث صحيح",
   "az": "[قال النووي: حديث صحيح]",
   "en": "[An-Nawawi said: This is an authentic Hadīth]",
   "ru": "[Ан-Навави сказал: \"Это — достоверный хадис\"]",
   "tr": "[Nevevî şöyle demiştir: Sahih bir hadistir]"
  },
  "benefits": {
   "ar": [
    "الحديث قاعدة في التسليم للشرع والانقياد له.",
    "تحذير الإنسان من أن من يحكم العقل أو العادة ويقدمه على ما جاء به الرسول صلى الله عليه وسلم، ففاعل ذلك قد نُفي الإيمان عنه.",
    "وجوب تحكيم الشريعة في كل شيء، لقوله: «لِمَا جِئتُ به».",
    "أن الإيمان يزيد بالطاعة وينقص بالمعصية."
   ],
   "az": [
    "Bu hədis, şəriətə təslim olmaq və ona boyun əymək mövzusunda bir qaydadır.",
    "İnsan, ağıla və ya adət-ənənəyə üstünlük verərək bunu Peyğəmbərin (sallallahu əleyhi va səlləm) gətirdiklərindən üstün tutmasından çəkindirilmişdir. Çünki şəriət bunu edən şəxsdən imanı inkar etmişdir.",
    "Peyğəmbərin (sallallahu əleyhi va səlləm) \"Mənim gətirdiyimə tabe olmadıqca\" sözünə əsasən şəriətin hər sahədə hakim tutulması vacibdir.",
    "İman itaətlə artır və asiliklə azalır."
   ],
   "en": [
    "The Hadīth represents a rule of yielding to the Shariah and submitting to it.",
    "It warns us not to refer to our minds or habits for judgment and give them precedence over what the Messenger (ﷺ) came with. Imān (faith) is negated from those who act like that.",
    "It is obligatory to refer for judgment to the Shariah in all matters, based on his statement: \"with what I have come with.\"",
    "Imān increases by good deeds and decreases by sins."
   ],
   "ru": [
    "Этот хадис является основой в вопросе покорности шариату и полного подчинения ему.",
    "В нём содержится предостережение человеку от того, чтобы руководствоваться (обращаясь за решением к) разуму или привычке или ставить их выше того, с чем пришёл Пророк, да благословит его Аллах и приветствует, — ведь в отношении того, кто так поступает, приводится отрицание веры.",
    "Обязанность подчинять все дела шариату, ведь в его словах сказано: «за тем, с чем пришёл я».",
    "Из этого следует, что вера увеличивается через повиновение [Аллаху] и уменьшается из-за ослушания [Аллаха]."
   ],
   "tr": [
    "Hadis, şeriata teslimiyet ve itaat hususunda bir esastır.",
    "İnsana şu uyarı yapılmaktadır: Kim akıl veya örf ile hükmeder ve Rasûlullah -sallallahu aleyhi ve sellem-'in getirdiğinin önüne geçirerek aklı ve örfü üstün tutarsa, işte bunu yapan kimsenin imanı gitmiş olur.",
    "\"Benim getirdiğime\" ifadesinden dolayı, her konuda şeriatı hakem kılmak (ölçü edinmek) vaciptir.",
    "İman itaatler ile artar, günahlar ile azalır."
   ]
  }
 },
 "42": {
  "title": {
   "ar": "يا ابن آدم إنك ما دعوتني ورجوتني غفرت لك على ما كان فيك ولا أبالي",
   "az": "Ey Adəm oğlu, nə qədər ki, Mənə dua edib ümid bəsləyirsən, sənin etdiyin günahları bağışlayaram və onlara əhəmiyyət vermərəm",
   "en": "O son of Adam, so long as you call upon Me and ask of Me, I shall forgive you for what you have done, and I shall not mind. O son of Adam, were your sins to reach the clouds of the sky and were you then to ask forgiveness of Me, I shall forgive you",
   "ru": "‘О сын Адама, поистине, Я непременно буду прощать тебя, не обращая внимания на то, какие грехи ты совершил, до тех пор, пока ты не перестанешь взывать ко Мне и надеяться на Меня!",
   "tr": "Ey âdemoğlu! Sen bana dua edip, (affımı) ümit ettikçe, ben senden her ne sadır olsa aldırmam, seni affederim"
  },
  "text": {
   "az": "Ənəs bin Malikdən (Allah ondan razı olsun) belə dediyi rəvayət edilir: Allah Rəsulunun (Allahın salavatı və salamı onun üzərinə olsun) belə söylədiyini eşitdim: \"Uca  Allah buyurdu: Ey Adəm oğlu, nə qədər ki, Mənə dua edib ümid bəsləyirsən, sənin etdiyin günahları bağışlayaram və onlara əhəmiyyət vermərəm. Ey Adəm oğlu, əgər sənin günahların göydəki buludlara çatsa, sonra Məndən bağışlanma diləsən, Mən səni bağışlayaram və onlara əhəmiyyət vermərəm, ey Adəm oğlu, əgər sən Mənə yer dolusu günahla gəlsən və Mənə heç bir şeyi şərik qoşmadan mənimlə qarşılaşsan, Mən səni yer dolusu bağışlanmayla qarşılayaram\".",
   "en": "Anas ibn Mālik (may Allah be pleased with him) reported: I heard the Messenger of Allah (may Allah's peace and blessings be upon him) say: \"Allah Almighty said: 'O son of Adam, so long as you call upon Me and ask of Me, I shall forgive you for what you have done, and I shall not mind. O son of Adam, were your sins to reach the clouds of the sky and were you then to ask forgiveness of Me, I shall forgive you. O son of Adam, were you to come to Me with sins nearly as great as the earth and were you then to meet Me, ascribing no partner to Me, I shall bring you forgiveness nearly as great as it is.'\"",
   "ru": "Анас ибн Малик (да будет доволен им Аллах) передаёт: «Я слышал, как Посланник Аллаха (мир ему и благословение Аллаха) сказал: \"Всеблагой и Всевышний Аллах сказал: ‘О сын Адама, поистине, Я непременно буду прощать тебя, не обращая внимания на то, какие грехи ты совершил, до тех пор, пока ты не перестанешь взывать ко Мне и надеяться на Меня! О сын Адама, если ты [совершишь столько] грехов, что они достигнут туч небесных, а потом попросишь у Меня прощения, то Я непременно прощу тебя, несмотря на них! О сын Адама, поистине, если ты придёшь ко Мне с грехами величиной с землю, но встретишь Меня, не поклоняясь наряду со Мной ничему иному, то Я обязательно дарую тебе прощение, которое охватит все эти грехи!’\"»",
   "tr": "Enes b. Mâlik -radıyallahu anh- şöyle demiştir: Rasûlullah -sallallahu aleyhi ve sellem-'i şöyle derken işittim: «Allah -Tebâreke ve Teâlâ- diyor ki: \"Ey âdemoğlu! Sen bana dua edip, (affımı) ümit ettikçe, ben senden her ne sadır olsa aldırmam, seni affederim. Ey âdemoğlu! Senin günahların gökyüzüne kadar ulaşmış olsa da sen bağışlama dilesen, seni bağışlarım ve günahlarına aldırmam. Ey âdemoğlu! Sen bana yeryüzünü dolduracak kadar günahla gelsen ve bana ortak koşmamış halde huzuruma çıksan, ben seni aynı miktarda bağışlama ile karşılarım.»"
  },
  "grade": {
   "ar": "حسن",
   "az": "[Həsən]",
   "en": "[Hasan]",
   "ru": "[Хороший хадис]",
   "tr": "[Hasen hadis]"
  },
  "benefits": {
   "ar": [
    "سعة رحمة الله تعالى ومغفرته وفضله.",
    "فضل التوحيد، وأنَّ الله يغفر للموحدين الذنوب والمعاصي.",
    "خطر الشرك وأن الله لا يغفر للمشركين.",
    "قال ابن رجب: وقد تضمَّن هذا الحديث الأسباب الثلاثة التي تحصل بها مغفرة الذنوب: الأول: الدعاء مع الرجاء، الثاني: الاستغفار وطلب التوبة، الثالث: الموت على التوحيد.",
    "هذا الحديث مما يرويه النبي صلى الله عليه وسلم عن ربه، ويسمى بالحديث القدسي أو الإلهي، وهو الذي لفظه ومعناه من الله، غير أنه ليست فيه خصائص القرآن التي امتاز بها عما سواه، من التعبد بتلاوته والطهارة له والتحدي والإعجاز وغير ذلك.",
    "الذنوب ثلاثة أنواع: الأول: الشرك بالله؛ وهذا لا يغفره الله، قال الله عز وجل: {إنه من يشرك بالله فقد حرم الله عليه الجنة}، الثاني: ظلم العبد نفسه فيما بينه وبين ربه من ذنوب ومعاصي؛ فإن الله عز وجل يغفر ذلك، ويتجاوز إن شاء، الثالث: ذنوب لا يترك الله منها شيئًا؛ وهي ظلم العباد بعضهم بعضًا، فلا بد من القصاص."
   ],
   "az": [
    "Uca Allahın rəhmətinin, bağışlamasının və lütfünün genişliyi.",
    "Tövhidin fəziləti və Allahın muvahhidlərin (Allaha, heç bir şeyi şərik qoşmadan ibadət edən kəslərin) günah və asiliklərini bağışlaması.",
    "Şirkin təhlükəsi və Allahın müşrikləri bağışlamaması.",
    "İbn Rəcəb demişdir: \"Bu hədis özündə, günahların bağışlanmasının hasil olduğu üç səbəbi əhatə etmişdir: Birincisi: ümid edərək dua etmək, ikincisi: istiğfar - Allahdan bağışlanma diləmək və tövbə etmək, üçüncüsü: tövhid üzərində ölmək\".",
    "Bu hədis Peyğəmbərin (Allahın salavatı və salamı onun üzərinə olsun) öz Rəbbindən nəql etdiyi hədisdir və o qüdsü və ya ilahi hədis adlanır və onun ləfzi və mənası Allahdandır, lakin Quranın hər şeydən fərqləndiyi, qiraəti ilə ibadət etmək, onun üçün təmiz olmaq, onunla (kafirlərə) meydan oxumaq və onları aciz buraxmaq və digər özünəməxsus xüsusiyyətləri onda yoxdur.",
    "Günahlar üç növdür: Birincisi: Allaha şərik qoşmaq; və bunu Allah bağışlamır, İzzət və Cəlal sahibi olan Allah buyurur: \"Həqiqətən, kim Allaha şərik qoşarsa, Allah ona Cənnəti haram etmişdir\" [Maidə 5 surəsi, ayə 72]. İkincisi: Qulun Rəbbi ilə öz arasında olan günah və asiliklərlə özünə zülm etməsi: İzzət və cəlal sahibi olan Allah istəsə bunu bağışlayar və üzərindən keçər. Üçüncüsü. Allahın heç birini (cəzasız) buraxmadığı günahlardır ki, bu da, qulların bir-birinə zülm etməsidir, onlara görə də (quldan) qisas alınacaqdır."
   ],
   "en": [
    "The Hadīth shows Allah's vast mercy, forgiveness, and bounty.",
    "It highlights the merit of Tawhīd and that Allah forgives the sins and misdeeds of the monotheists.",
    "It demonstrates the danger of Shirk and that Allah does not forgive the polytheists.",
    "Ibn Rajab said: This Hadīth comprises the three means whereby forgiveness of sins can be attained: First: supplication along with hope. Second: asking for forgiveness and repentance. Third: dying upon Tawhīd.",
    "This Hadīth is part of what the Prophet (may Allah's peace and blessings be upon him) narrated from his Lord, and it is called a Qudsi or divine Hadīth. Its wording and meaning are from Allah; however, it does not have the unique characteristics of the Qur'an that include reciting it as a form of worship, getting purified for it, presenting it as a challenge, its miraculousness, etc.",
    "Sins are of three types: First: Associating partners with Allah; Allah does not forgive that. Allah Almighty says: {Whoever associates any partners with Allah, Allah has forbidden Paradise for him.} Second: A person doing wrong to himself through the sins and misdeeds committed between him and his Lord. Allah Almighty pardons and forgives that, if He so wills. Third: Sins of which Allah leaves nothing, and that is people's oppression to one another; in this regard, legal retribution is necessary."
   ],
   "ru": [
    "Обширность милости, прощения и благоволения Всевышнего Аллаха.",
    "Достоинства единобожия и то, что Аллах прощает приверженцам единобожия грехи.",
    "Опасность придавания Аллаху сотоварищей (ширк) и то, что Аллах не прощает тем, кто придаёт Ему сотоварищей.",
    "Ибн Раджаб сказал: «Этот хадис содержит три причины прощения грехов. Первая: мольба, сопровождаемая надеждой. Вторая: испрашивание прощения и раскаяние. Третья: приверженность единобожию на момент смерти».",
    "Этот хадис относится к тому, что Пророк (мир ему и благословение Аллаха) передаёт от Господа своего. Такие хадисы получили название кудси (священный) или иляхи (божественный). Фразы и смысл таких хадисов исходят от Аллаха, однако они не обладают особенностями, которые отличают Коран от всего остального: мусульмане поклоняются Аллаху посредством чтения Корана, входят в состояние ритуальной чистоты для его чтения, людям брошен вызов попытаться придумать нечто подобное Корану, и Коран абсолютно уникален и неповторим. Имеются в виду эти и другие особенности Корана.",
    "Грехи бывают трёх видов. Первый: придавание Аллаху сотоварищей (ширк). Его Аллах не прощает. Всемогущий и Великий Аллах сказал: «Поистине, кто придаёт Аллаху сотоварищей, для того Аллах сделал запретным Рай». Второй: притеснение рабом Аллаха самого себя в том, что между ним и Господом (то есть несоблюдение некоторых прав Аллаха, неисполнение некоторых обязанностей перед Ним). Всемогущий и Великий Аллах прощает эти грехи, если пожелает. Третий: грехи, которые Аллах не оставит без наказания. Это несправедливость людей по отношению друг к другу. За неё им непременно будет возмездие."
   ],
   "tr": [
    "Yüce Allah'ın rahmeti, bağışlaması ve mağfiretinin çokluğu ifade edilmiştir.",
    "Tevhidin fazileti ve Yüce Allah'ın tevhit ehlinin günah ve masiyetlerini affedeceği ifade edilmiştir.",
    "Şirkin tehlikesi ve Yüce Allah'ın müşrikleri affetmeyeceği ifade edilmiştir.",
    "İbn Recep -rahimehullah- şöyle demiştir: Bu hadis, günahların affedilmesinin üç sebebini içermektedir: Birincisi: Umutla beraber dua etmek, ikincisi: İstiğfar ve tövbe talebinde bulunmak, üçüncüsü: Tevhit üzere ölmektir.",
    "Bu hadis, Peygamber Efendimiz -sallallahu aleyhi ve sellem-'in Rabbinden rivayet ettiği hadislerdendir. Kutsî hadis ya da ilahi hadis olarak isimlendirilir. Lafzı ve manası Yüce Allah'a aittir. Ancak Kur'an-ı Kerim'i diğerlerinden ayıran; okunmasının ibadet olması, okumadan önce abdest alınması, Kur'an'daki meydan okuma, mucizelik vb. özellikler kutsî hadiste yoktur.",
    "Günahlar üç türlüdür: Birincisi: Allah'a şirk koşmak; Allah bunu kesinlikle bağışlanmaz. Allah -Azze ve Celle- şöyle buyurmuştur: {Şüphesiz kim Allah'a ortak koşarsa, Allah ona Cennet'i haram kılmıştır}. İkincisi: Kulun kendi nefsiyle ilgili günahları: Bunlar, Allah ile kul arasındaki günahlar ve isyanlardır. Yüce Allah, dilerse bunları bağışlar ve affeder. Üçüncüsü: Kulların birbirine zulmetmesi gibi bu tür günahları Allah bırakmaz. Bu konuda mutlaka adalet sağlanır ve herkes hakkını alır."
   ]
  }
 }
}

export const NAWAWI_40 = NAWAWI_BASE.map((b) => ({ ...b, ...HE[b.n] }))
