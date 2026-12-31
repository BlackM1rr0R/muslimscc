// ═══════════════════════════════════════════════════════
// /seerah interaktiv xəritələri — addımlar və MƏTNLƏR (Bədr, Uhud, Xəndək)
//
// QAYDALAR:
// • Yeni dini / tarixi mətn YAZILMIR. Addımda yalnız:
//     lines — İbn Kəsir təfsirinin (Abridged, ingiliscə) YouTube filmlərində artıq yoxlanmış BÜTÖV sətirləri,
//             server/longfilm-queue.js ilə hərfi-hərfinə eyni (tests/unit/seerah-map.test.js yoxlayır);
//             yalnız ingiliscə interfeysdə göstərilir — bu nəşrin başqa dildə tərcüməsi saytda yoxdur;
//     ayah  — filmin öz ayəsi, saytın Quran tərcüməsi ilə (scripts/build-seerah-map-ayah.mjs);
//     part  — src/data/seerah.js hadisə mətninin OLDUĞU KİMİ kəsilmiş parçası (test: mətnin alt-sətridir).
//   az / ru / ar / tr interfeysində addım: ayah və ya part; ingiliscədə: lines, varsa ayah.
// • Xəritədəki saylar və adlar: film xəritəsinin etiketləri (scripts/film/maps/*.js, orada hər birinin
//   sözbəsöz mənbəyi yazılıb); tərcümələri components/seerah/mapText.js → MAP_WORDS.
// • Peyğəmbər ﷺ və səhabələr üçün nişan YOXDUR — yalnız dəstələr (nöqtələr).
//
// film — xoreoqrafiya (scripts/film/maps/<film>.js); from / to — film vaxtı ("beat", "beat+san", "beat%pay");
// sec — ekrandakı müddət; still — hərəkətsiz görünüşün (azaldılmış hərəkət, WebGL-siz) anı;
// view — [x, y, en] (dünya vahidi: kadrda görünməli sahə), yaw — baxış bucağı (dərəcə); hide — gizli dəstələr; below — bayrağı altda duran dəstə (o biri dəstəni örtməsin); labelAt — etiketin yeri
// (Makkah: filmdə yolun ortasındadır, burada yolun cənub ucuna — Məkkə istiqamətinə qoyulub).
// ═══════════════════════════════════════════════════════
const IK = (r) => `Tafsir Ibn Kathir (Abridged), ${r}`

export const SEERAH_MAPS = {
  badr: { event: 'badr', below: ['quraysh'], steps: [
    { id: 'place', film: 'l3-123', from: 'place-0.3', to: 'place%0.9', sec: 5, view: [1880, 1130, 2350], yaw: -14, hide: ['muslims', 'quraysh'], labelAt: { Makkah: [2520, 2060] }, ref: IK('3:121-123'),
      lines: ['Badr is an area between Makkah and Al-Madinah and is known by the well that bears its name, which in turn was so named after Badr bin An-Narayn, the person who dug the well.'],
      part: {
        // lang-ok: ingiliscədə bu yerdə təfsir sətri (lines) göstərilir
        az: 'Hicrətin ikinci ilində (tarixçilərə görə Ramazan ayında) Bədr quyuları yanında üç yüzdən bir qədər çox müsəlman təxminən min nəfərlik Qüreyş qoşunu ilə qarşılaşdı və Allah onlara qələbə verdi (3:123).',
        ru: 'На второй год после хиджры (по словам историков, в рамадан) у колодцев Бадра немногим более трёхсот мусульман встретились с курайшитским войском около тысячи человек, и Аллах даровал им победу (3:123).',
        ar: 'في السنة الثانية من الهجرة (في رمضان على ما يذكره المؤرخون) التقى عند ماء بدر ثلاثمئة وبضعة عشر من المسلمين بجيش قريش وهم نحو ألف، فنصرهم الله (آل عمران 123)',
        tr: 'Hicretin ikinci yılında (tarihçilere göre Ramazan ayında) Bedir kuyuları yanında üç yüzü biraz aşkın Müslüman, yaklaşık bin kişilik Kureyş ordusuyla karşılaştı ve Allah onlara zafer verdi (3:123).',
      } },
    { id: 'muslims', film: 'l3-123', from: 'intro-1.5', to: 'muslims%0.5', sec: 6, view: [1760, 900, 1250], yaw: 12, ref: IK('3:121-123'), ayah: '3:123',
      // Müsəlmanların sayı göstərilmir: mənbələrdə fərqlidir (təfsir 313, Müslim 1763 — 319). "This Ayah" = 3:123
      lines: ['This Ayah reminds them that victory is only from Allah, not because of a large army and adequate supplies.'] },
    { id: 'quraysh', film: 'l3-123', from: 'enemy-0.4', to: 'enemy%1', sec: 6, view: [1880, 1430, 1750], yaw: -18, ref: IK('3:121-123'), ayah: '8:42',
      lines: ['The enemy army consisted of nine hundred to a thousand men, having enough shields and supplies, battle-ready horses and even various adornments.'] },
    { id: 'battle', film: 'l3-123', from: 'victory', to: 'lesson%0.6', still: 'victory%0.5', sec: 8, view: [1830, 1260, 1500], yaw: 16, ref: IK('3:121-123'), ayah: '3:126',
      lines: ['However, Allah gave victory to His Messenger, supported His revelation, and illuminated success on the faces of the Prophet and his following.Allah also brought disgrace to Shaytan and his army.'] },
    { id: 'furqan', film: 'l3-123', from: 'hadith-0.2', to: 'hadith%0.7', sec: 4, view: [1800, 1060, 1500], yaw: -8, ref: IK('3:121-123'),
      lines: ['The day of Badr is known as Yawm Al-Furqan (the Day of the Clarification), by which Allah gave victory and dominance to Islam and its people and disgraced and destroyed Shirk, even though the Muslims were few.'],
      part: {
        // lang-ok: ingiliscədə bu yerdə təfsir sətri (lines) göstərilir
        az: 'Quran bu günü Furqan günü adlandırır (8:41).',
        ru: 'Коран называет этот день Днём различения (8:41).',
        ar: 'وسمّى القرآن ذلك اليوم يوم الفرقان (الأنفال 41).',
        tr: 'Kur’an bu günü Furkan günü olarak adlandırır (8:41).',
      } },
  ] },

  uhud: { event: 'uhud', below: ['quraysh'], steps: [
    { id: 'gather', film: 'l3-121', from: 'gather-0.5', to: 'gather%1', sec: 6, view: [2180, 1060, 2300], yaw: -16, ref: IK('3:121-123'),
      lines: ['They gathered three thousand soldiers and marched until they camped near Uhud facing Al-Madinah.'],
      part: {
        // lang-ok: ingiliscədə bu yerdə təfsir sətri (lines) göstərilir
        az: 'Qüreyş Mədinə üzərinə yürüdü və döyüş Uhud dağının ətəyində baş verdi.',
        ru: 'Курайшиты выступили на Медину, и битва произошла у подножия горы Ухуд.',
        ar: 'سارت قريش إلى المدينة، فكانت المعركة عند سفح جبل أحد.',
        tr: 'Kureyş Medine üzerine yürüdü ve savaş Uhud dağının eteğinde gerçekleşti.',
      } },
    { id: 'march', film: 'l3-121', from: 'march-0.5', to: 'camp%0.85', still: 'shawt%0.8', sec: 10, view: [1820, 1080, 1750], yaw: 14, ref: IK('3:121-123'), ayah: '3:121',
      lines: [
        'The Messenger of Allah ﷺ marched with a thousand of his Companions.',
        'When they reached the Shawt area, `Abdullah bin Ubayy went back to Al-Madinah with a third of the army, claiming he was angry the Prophet did not listen to his advice.',
      ] },
    { id: 'archers', film: 'l3-121', from: 'archers-0.5', to: 'flanks%0.8', sec: 7, view: [1840, 960, 1900], yaw: -12, ref: IK('3:121-123'),
      lines: [
        'The Messenger of Allah ﷺ marched until he reached the hillside in the area of Uhud, where they camped in the valley with Mount Uhud behind them.',
        'He appointed `Abdullah bin Jubayr, from Bani `Amr bin `Awf, to lead the archers who were fifty men.',
      ],
      part: {
        // lang-ok: ingiliscədə bu yerdə təfsir sətri (lines) göstərilir
        az: 'Peyğəmbər ﷺ oxatanlara yerlərini tərk etməməyi əmr etmişdi',
        ru: 'Пророк ﷺ велел лучникам не покидать позицию',
        ar: 'وكان النبي ﷺ قد أمر الرماة ألّا يبرحوا مكانهم',
        tr: 'Peygamber ﷺ okçulara yerlerini terk etmemelerini emretmişti',
      } },
    { id: 'left', film: 'l3-152', from: 'archers', to: 'behind%1', sec: 9, view: [1620, 880, 1650], yaw: 22, ref: IK('3:152'), ayah: '3:152',
      // Zubeyrin rəvayəti: "our" kimin dediyi bilinsin; gap — 1-ci sətirdən sonra buraxılmış cümlələr var ([…] göstərilir)
      gap: true,
      lines: [
        'Muhammad bin Ishaq said that, `Abdullah bin Az-Zubayr narrated that Az-Zubayr bin Al-`Awwam said, "By Allah!',
        'However, the archers went down the mount when the enemy gave flight from the battlefield, seeking to collect the booty.',
        'They uncovered our back lines to the horsemen of the disbelievers, who took the chance and attacked us from behind.',
      ],
      part: {
        // lang-ok: ingiliscədə bu yerdə təfsir sətri (lines) göstərilir
        az: 'Peyğəmbər ﷺ oxatanlara yerlərini tərk etməməyi əmr etmişdi; onların bir qismi yerini tərk edəndə müsəlmanlar ağır itki verdilər.',
        ru: 'Пророк ﷺ велел лучникам не покидать позицию; когда часть из них ушла, мусульмане понесли тяжёлые потери.',
        ar: 'وكان النبي ﷺ قد أمر الرماة ألّا يبرحوا مكانهم، فلمّا ترك بعضهم موضعه أصاب المسلمين قرحٌ شديد.',
        tr: 'Peygamber ﷺ okçulara yerlerini terk etmemelerini emretmişti; bir kısmı yerini bırakınca Müslümanlar ağır kayıplar verdi.',
      } },
    { id: 'mount', film: 'l3-152', from: 'scatter', to: 'call%0.6', still: 'scatter%0.9', sec: 8, view: [1780, 900, 2000], yaw: -10, labelAt: { 'Mount Uhud': [2280, 420] }, ref: IK('3:152'), ayah: '3:153',
      lines: ['As-Suddi said, "When the disbelievers attacked Muslim lines during the battle of Uhud and defeated them, some Muslims ran away to Al-Madinah, while some of them went up Mount Uhud, to a rock and stood on it.'] },
  ] },

  khandaq: { event: 'khandaq', below: ['muslims'], steps: [
    { id: 'confederates', film: 'l33-9', from: 'numbered-0.5', to: 'numbered%0.85', sec: 6, view: [1950, 700, 2100], yaw: -14, ref: IK('33:9-10'), ayah: '33:10',
      lines: ['In all they numbered nearly ten thousand.'] },
    { id: 'ditch', film: 'l33-9', from: 'ditch-0.5', to: 'ditch%0.6', sec: 6, view: [1880, 950, 2300], yaw: 12, ref: IK('33:9-10'),
      lines: ['When the Messenger of Allah ﷺ heard that they had set out, he commanded the Muslims to dig a ditch (Khandaq) around Al-Madinah from the east. This was on the advice of Salman Al-Farisi, may Allah be pleased with him.'],
      part: {
        // lang-ok: ingiliscədə bu yerdə təfsir sətri (lines) göstərilir
        az: 'Müttəfiq qəbilələr (Əhzab) Mədinəni mühasirəyə alanda müsəlmanlar şəhərin açıq tərəfində xəndək qazdılar; Peyğəmbər ﷺ soyuqda onlarla birlikdə qazırdı.',
        ru: 'Когда союз племён (аль-Ахзаб) осадил Медину, мусульмане вырыли ров с её открытой стороны; Пророк ﷺ копал вместе с ними в холод.',
        ar: 'لمّا حاصرت الأحزاب المدينة حفر المسلمون خندقًا في جهتها المكشوفة، وكان النبي ﷺ يحفر معهم في البرد',
        tr: 'Müttefik kabileler (Ahzâb) Medine’yi kuşatınca Müslümanlar şehrin açık tarafına hendek kazdılar; Peygamber ﷺ soğukta onlarla birlikte kazdı.',
      } },
    { id: 'siege', film: 'l33-9', from: 'ditch%0.6', to: 'wind-0.01', sec: 5, view: [1880, 800, 1950], yaw: -10, ayah: '33:11', lines: [] },
    { id: 'wind', film: 'l33-9', from: 'cloak-2', to: 'verse%0.55', still: 'cloak%0.7', sec: 9, view: [1980, 760, 2250], yaw: 14, ref: IK('33:9-10'), ayah: '33:9',
      lines: ['Then Allah sent an intensely cold wind with strong gusts against the Confederates, and they were left with no tents or anything else; they could not light any fires or do anything, and so they departed, disappointed and defeated,'] },
  ] },
}

export const MAP_AYAHS = [...new Set(Object.values(SEERAH_MAPS).flatMap(m => m.steps.map(s => s.ayah).filter(Boolean)))]
