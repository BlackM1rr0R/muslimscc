// /universe-to-kaaba — mətnlər (5 əsas dil). Rəqəmlər uvData.js-dəki mənbələrdən. Ayə, hədis və «mərkəz» iddiası yoxdur.
export const UV_T = {
  az: {
    title: 'Kainatdan Kəbəyə',
    lead: 'Bir sürüşmə ilə yeddi miqyas: görünən kainatdan Süd Yoluna, Günəş sisteminə, Yerə, Ərəbistan yarımadasına, Məkkəyə və müsəlmanların qibləsi olan Kəbəyə.',
    how: 'Səhifəni aşağı sürüşdürün — görünüş yaxınlaşır. Sürgü və pillə düymələri də işləyir.',
    exploreTitle: 'Yaxınlaşın',
    slider: 'Yaxınlaşma',
    schematic: 'Sxematik təsvir: ulduzlar, qollar və orbitlər real mövqedə və miqyasda deyil, Məkkə ətrafının relyefi şərtidir. Görünüşün eni pillələr arasında hesablanır; Ərəbistan və Məkkə görünüşünün eni bizim seçimimizdir.',
    w: {
      bly: (n) => `Görünüşün eni: təxminən ${n} milyard işıq ili`, mly: (n) => `Görünüşün eni: təxminən ${n} milyon işıq ili`, ly: (n) => `Görünüşün eni: təxminən ${n} işıq ili`,
      bkm: (n) => `Görünüşün eni: təxminən ${n} milyard km`, mkm: (n) => `Görünüşün eni: təxminən ${n} milyon km`, km: (n) => `Görünüşün eni: təxminən ${n} km`, m: (n) => `Görünüşün eni: təxminən ${n} m`,
    },
    stages: {
      // lang-ok[Vikipediyaya]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
      cosmos: { name: 'Kainat', text: 'Vikipediyaya görə, görünən kainatın diametri təxminən 93 milyard işıq ilidir. Nöqtələr qalaktikaları şərti göstərir.' },
      galaxy: { name: 'Süd Yolu', text: 'NASA-ya görə, qalaktikamız təxminən 100 000 işıq ili enindədir. Sarı nöqtə — Günəş: mərkəzin yaxınlığında deyil.' },
      solar: { name: 'Günəş sistemi', text: 'NASA-ya görə, Neptun Günəşdən orta hesabla 4,5 milyard km uzaqdadır. Mavi halqa — Yerin orbiti; məsafələr sıxılıb.' },
      // lang-ok[diametri]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
      earth: { name: 'Yer', text: 'NASA-ya görə, Yerin ekvator diametri 12 756 km-dir. Halqa Məkkənin yerini göstərir.' },
      // lang-ok[Vikipediyaya]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
      arabia: { name: 'Ərəbistan', text: 'Vikipediyaya görə, Ərəbistan yarımadasının sahəsi təxminən 3 237 500 km²-dir. Nişan — Məkkə.' },
      // lang-ok[Ensiklopediyasına]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
      makkah: { name: 'Məkkə', text: 'TDV İslam Ensiklopediyasına görə, Məkkə vadidə qurulub. Koordinatları Vikipediyaya görə 21,42° şimal, 39,82° şərqdir. Dağlar şərtidir.' },
      kaaba: { name: 'Kəbə', text: 'Müsəlmanlar namazda Kəbəyə yönəlirlər. Bu, saytın Məscidül-Haram modelidir; işıqlar təvafın istiqamətini göstərir. Bu, sadəcə yaxınlaşmadır — mərkəz olması barədə iddia deyil.' },
    },
    facts: {
      // lang-ok[kiloparsek]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
      sun: 'NASA-ya görə, Günəş qalaktikanın mərkəzindən təxminən 8 kiloparsek uzaqda, Orion qolundadır.',
      light: 'NASA-ya görə, Neptun Günəşdən Yerdən 30 dəfə uzaqdır (30 astronomik vahid) və Günəş işığı ora 4 saata çatır.',
      // lang-ok[Vikipediya]: azərbaycanca düzgün yazılış (termin, xüsusi ad)
      kaabaSize: 'Kəbənin ölçüləri mənbələrdə fərqlidir: TDV bayırdan 10,70 × 12 m və 15 m hündürlük, Vikipediya 11,03 × 12,86 m yazır, hündürlüyü məlumat cədvəlində 13,1 m, məqalə mətnində isə təxminən 15 m göstərir.',
      valley: 'TDV-yə görə, Məkkə «Bətni-Məkkə» adlanan vadidə qurulub, vadinin ortasında Kəbə yerləşir.',
    },
    note: 'Yaxınlaşma Kəbədə bitir, çünki səhifə ora aparır: bu, Məkkənin kainatın və ya Yerin fiziki mərkəzi olduğunu bildirmir — belə yaxınlaşma istənilən yerdə bitə bilər. Yer kürəsi saytın qiblə qlobusunun quru xəritəsindən, Kəbə isə Məscidül-Haram 3D modelindən götürülüb.',
  },
  en: {
    title: 'From the universe to the Kaaba',
    lead: 'Seven scales in one scroll: from the observable universe to the Milky Way, the Solar System, Earth, the Arabian Peninsula, Makkah and the Kaaba, the qibla of Muslims.',
    how: 'Scroll down and the view zooms in. The slider and the step buttons work too.',
    exploreTitle: 'Zoom in',
    slider: 'Zoom',
    schematic: 'Schematic: the stars, spiral arms and orbits are not in their real places or to scale, and the hills around Makkah are symbolic. The width of the view is interpolated between the steps; the widths of the Arabia and Makkah views are our own choice.',
    w: {
      bly: (n) => `Width of the view: about ${n} billion light years`, mly: (n) => `Width of the view: about ${n} million light years`, ly: (n) => `Width of the view: about ${n} light years`,
      bkm: (n) => `Width of the view: about ${n} billion km`, mkm: (n) => `Width of the view: about ${n} million km`, km: (n) => `Width of the view: about ${n} km`, m: (n) => `Width of the view: about ${n} m`,
    },
    stages: {
      cosmos: { name: 'Universe', text: 'According to Wikipedia, the observable universe is about 93 billion light years in diameter. The dots stand for galaxies.' },
      galaxy: { name: 'Milky Way', text: 'According to NASA, our Galaxy is about 100,000 light years across. The yellow dot is the Sun: it is not near the centre.' },
      solar: { name: 'Solar System', text: 'According to NASA, Neptune is on average 4.5 billion km from the Sun. The blue ring is the orbit of Earth; distances are compressed.' },
      earth: { name: 'Earth', text: 'According to NASA, the equatorial diameter of Earth is 12,756 km. The ring marks where Makkah is.' },
      arabia: { name: 'Arabia', text: 'According to Wikipedia, the Arabian Peninsula covers about 3,237,500 km². The mark is Makkah.' },
      makkah: { name: 'Makkah', text: 'According to the TDV encyclopaedia, Makkah was founded in a valley. Wikipedia gives its coordinates as 21.42° N, 39.82° E. The hills are symbolic.' },
      kaaba: { name: 'Kaaba', text: 'Muslims face the Kaaba in prayer. This is the site’s model of Masjid al-Haram; the lights show the direction of tawaf. This is only a zoom, not a claim about being at the centre.' },
    },
    facts: {
      sun: 'According to NASA, the Sun lies about 8 kiloparsecs from the centre of the Galaxy, on the Orion Arm.',
      light: 'According to NASA, Neptune is 30 times as far from the Sun as Earth is (30 astronomical units), and sunlight takes 4 hours to reach it.',
      kaabaSize: 'Sources differ on the size of the Kaaba: the TDV encyclopaedia gives 10.70 × 12 m on the outside and a height of 15 m, Wikipedia 11.03 × 12.86 m, with a height of 13.1 m in its infobox and about 15 m in the text of the article.',
      valley: 'According to the TDV encyclopaedia, Makkah was founded in a valley called Batn Makkah, with the Kaaba in the middle of it.',
    },
    note: 'The zoom ends at the Kaaba because that is where this page leads: it does not say that Makkah is the physical centre of the universe or of Earth — a zoom like this could end anywhere. The globe uses the land map of the site’s qibla globe, and the Kaaba is the site’s 3D model of Masjid al-Haram.',
  },
  ru: {
    title: 'От Вселенной до Каабы',
    lead: 'Семь масштабов за одну прокрутку: от наблюдаемой Вселенной к Млечному Пути, Солнечной системе, Земле, Аравийскому полуострову, Мекке и Каабе — кибле мусульман.',
    how: 'Прокручивайте страницу вниз — вид приближается. Ползунок и кнопки ступеней тоже работают.',
    exploreTitle: 'Приближение',
    slider: 'Приближение',
    schematic: 'Схема: звёзды, рукава и орбиты показаны не на своих местах и не в масштабе, горы вокруг Мекки условны. Ширина вида между ступенями вычисляется; ширину видов Аравии и Мекки выбрали мы.',
    w: {
      bly: (n) => `Ширина вида: около ${n} млрд световых лет`, mly: (n) => `Ширина вида: около ${n} млн световых лет`, ly: (n) => `Ширина вида в световых годах: около ${n}`,
      bkm: (n) => `Ширина вида: около ${n} млрд км`, mkm: (n) => `Ширина вида: около ${n} млн км`, km: (n) => `Ширина вида: около ${n} км`, m: (n) => `Ширина вида: около ${n} м`,
    },
    stages: {
      cosmos: { name: 'Вселенная', text: 'По Википедии, диаметр наблюдаемой Вселенной — около 93 млрд световых лет. Точки условно обозначают галактики.' },
      galaxy: { name: 'Млечный Путь', text: 'По данным НАСА, наша Галактика — около 100 000 световых лет в поперечнике. Жёлтая точка — Солнце: оно не рядом с центром.' },
      solar: { name: 'Солнечная система', text: 'По данным НАСА, Нептун в среднем в 4,5 млрд км от Солнца. Голубое кольцо — орбита Земли; расстояния сжаты.' },
      earth: { name: 'Земля', text: 'По данным НАСА, экваториальный диаметр Земли — 12 756 км. Кольцо показывает, где находится Мекка.' },
      arabia: { name: 'Аравия', text: 'По Википедии, площадь Аравийского полуострова — около 3 237 500 км². Знак — Мекка.' },
      makkah: { name: 'Мекка', text: 'По «Исламской энциклопедии» ТДВ, Мекка основана в долине. Координаты по Википедии: 21,42° с. ш., 39,82° в. д. Горы условны.' },
      kaaba: { name: 'Кааба', text: 'В намазе мусульмане обращаются к Каабе. Это модель Заповедной мечети с нашего сайта; огни показывают направление таваафа. Это просто приближение, а не утверждение о центре.' },
    },
    facts: {
      sun: 'По данным НАСА, Солнце находится примерно в 8 килопарсеках от центра Галактики, в рукаве Ориона.',
      light: 'По данным НАСА, Нептун в 30 раз дальше от Солнца, чем Земля (30 астрономических единиц), и свет Солнца доходит до него за 4 часа.',
      kaabaSize: 'Размеры Каабы в источниках расходятся: ТДВ даёт 10,70 × 12 м снаружи и высоту 15 м, Википедия — 11,03 × 12,86 м, а высоту в карточке 13,1 м, в тексте статьи около 15 м.',
      valley: 'По «Исламской энциклопедии» ТДВ, Мекка основана в долине Батн-Мекка, посреди которой стоит Кааба.',
    },
    note: 'Приближение заканчивается у Каабы, потому что туда ведёт эта страница: это не значит, что Мекка — физический центр Вселенной или Земли; такое приближение может закончиться где угодно. Глобус использует карту суши с глобуса киблы, а Кааба взята из трёхмерной модели Заповедной мечети.',
  },
  ar: {
    title: 'من الكون إلى الكعبة',
    lead: 'سبعة مقاييس في تمريرة واحدة: من الكون المرصود إلى درب التبانة والمجموعة الشمسية والأرض وشبه الجزيرة العربية ومكة المكرمة والكعبة المشرفة، قبلة المسلمين.',
    how: 'مرّر الصفحة إلى الأسفل فيقترب المشهد. ويعمل شريط التقريب وأزرار المراحل أيضًا.',
    exploreTitle: 'اقترب',
    slider: 'التقريب',
    schematic: 'رسم تخطيطي: النجوم والأذرع والمدارات ليست في مواضعها الحقيقية ولا بمقياسها، والجبال حول مكة رمزية. عرض المشهد بين المراحل محسوب، وعرض مشهدي الجزيرة ومكة من اختيارنا.',
    w: {
      bly: (n) => `عرض المشهد بمليارات السنين الضوئية: نحو ${n}`, mly: (n) => `عرض المشهد بملايين السنين الضوئية: نحو ${n}`, ly: (n) => `عرض المشهد بالسنين الضوئية: نحو ${n}`,
      bkm: (n) => `عرض المشهد بمليارات الكيلومترات: نحو ${n}`, mkm: (n) => `عرض المشهد بملايين الكيلومترات: نحو ${n}`, km: (n) => `عرض المشهد بالكيلومترات: نحو ${n}`, m: (n) => `عرض المشهد بالأمتار: نحو ${n}`,
    },
    stages: {
      cosmos: { name: 'الكون', text: 'بحسب ويكيبيديا يبلغ قطر الكون المرصود نحو 93 مليار سنة ضوئية. والنقاط ترمز إلى المجرّات.' },
      galaxy: { name: 'درب التبانة', text: 'بحسب ناسا يبلغ عرض مجرّتنا نحو 100 ألف سنة ضوئية. والنقطة الصفراء هي الشمس، وليست قريبة من المركز.' },
      solar: { name: 'المجموعة الشمسية', text: 'بحسب ناسا يبعد نبتون عن الشمس 4.5 مليار كيلومتر في المتوسط. الحلقة الزرقاء مدار الأرض، والمسافات مضغوطة.' },
      earth: { name: 'الأرض', text: 'بحسب ناسا يبلغ قطر الأرض عند خط الاستواء 12756 كيلومترًا. والحلقة تبيّن موضع مكة.' },
      arabia: { name: 'الجزيرة العربية', text: 'بحسب ويكيبيديا تبلغ مساحة شبه الجزيرة العربية نحو 3237500 كيلومتر مربع. والعلامة هي مكة.' },
      makkah: { name: 'مكة', text: 'بحسب موسوعة الإسلام التركية أُسست مكة في وادٍ. وإحداثياتها في ويكيبيديا 21.42° شمالًا و39.82° شرقًا. والجبال رمزية.' },
      kaaba: { name: 'الكعبة', text: 'يستقبل المسلمون الكعبة في صلاتهم. هذا نموذج المسجد الحرام في موقعنا، والأضواء تبيّن اتجاه الطواف. وهذا مجرد تقريب للمشهد، لا ادعاء بأنها في المركز.' },
    },
    facts: {
      sun: 'بحسب ناسا تقع الشمس على بُعد نحو 8 كيلوبارسك من مركز المجرّة، في ذراع الجبار.',
      light: 'بحسب ناسا يبعد نبتون عن الشمس 30 ضعف بُعد الأرض عنها (30 وحدة فلكية)، ويصل إليه ضوء الشمس في 4 ساعات.',
      kaabaSize: 'تختلف المصادر في أبعاد الكعبة: تذكر موسوعة الإسلام التركية 10.70 × 12 مترًا من الخارج وارتفاع 15 مترًا، وتذكر ويكيبيديا 11.03 × 12.86 مترًا، وارتفاعًا قدره 13.1 مترًا في صندوق المعلومات ونحو 15 مترًا في نص المقالة.',
      valley: 'بحسب موسوعة الإسلام التركية أُسست مكة في وادٍ يسمى بطن مكة، والكعبة في وسطه.',
    },
    note: 'ينتهي التقريب عند الكعبة لأن الصفحة تقود إليها، ولا يعني ذلك أن مكة مركز مادي للكون أو للأرض؛ فمثل هذا التقريب يمكن أن ينتهي في أي مكان. تستعمل الكرة خريطة اليابسة من كرة القبلة في الموقع، والكعبة من نموذج المسجد الحرام الثلاثي الأبعاد.',
  },
  tr: {
    title: 'Evrenden Kâbe’ye',
    lead: 'Tek kaydırmada yedi ölçek: gözlemlenebilir evrenden Samanyolu’na, Güneş sistemine, Dünya’ya, Arap Yarımadası’na, Mekke’ye ve Müslümanların kıblesi Kâbe’ye.',
    how: 'Sayfayı aşağı kaydırın, görüntü yakınlaşır. Kaydırma çubuğu ve basamak düğmeleri de çalışır.',
    exploreTitle: 'Yakınlaşın',
    slider: 'Yakınlaştırma',
    schematic: 'Şematik: yıldızlar, kollar ve yörüngeler gerçek yerlerinde ve ölçeğinde değildir, Mekke çevresindeki dağlar temsilîdir. Görüntünün genişliği basamaklar arasında hesaplanır; Arabistan ve Mekke görüntülerinin genişliğini biz seçtik.',
    w: {
      bly: (n) => `Görüntünün genişliği: yaklaşık ${n} milyar ışık yılı`, mly: (n) => `Görüntünün genişliği: yaklaşık ${n} milyon ışık yılı`, ly: (n) => `Görüntünün genişliği: yaklaşık ${n} ışık yılı`,
      bkm: (n) => `Görüntünün genişliği: yaklaşık ${n} milyar km`, mkm: (n) => `Görüntünün genişliği: yaklaşık ${n} milyon km`, km: (n) => `Görüntünün genişliği: yaklaşık ${n} km`, m: (n) => `Görüntünün genişliği: yaklaşık ${n} m`,
    },
    stages: {
      cosmos: { name: 'Evren', text: 'Vikipedi’ye göre gözlemlenebilir evrenin çapı yaklaşık 93 milyar ışık yılıdır. Noktalar galaksileri temsil eder.' },
      galaxy: { name: 'Samanyolu', text: 'NASA’ya göre galaksimiz yaklaşık 100.000 ışık yılı genişliğindedir. Sarı nokta Güneş’tir; merkeze yakın değildir.' },
      solar: { name: 'Güneş sistemi', text: 'NASA’ya göre Neptün, Güneş’ten ortalama 4,5 milyar km uzaktadır. Mavi halka Dünya’nın yörüngesidir; mesafeler sıkıştırılmıştır.' },
      earth: { name: 'Dünya', text: 'NASA’ya göre Dünya’nın ekvator çapı 12.756 km’dir. Halka Mekke’nin yerini gösterir.' },
      arabia: { name: 'Arabistan', text: 'Vikipedi’ye göre Arap Yarımadası’nın yüzölçümü yaklaşık 3.237.500 km²’dir. İşaret Mekke’dir.' },
      makkah: { name: 'Mekke', text: 'TDV İslâm Ansiklopedisi’ne göre Mekke bir vadide kurulmuştur. Koordinatları Vikipedi’ye göre 21,42° kuzey, 39,82° doğudur. Dağlar temsilîdir.' },
      kaaba: { name: 'Kâbe', text: 'Müslümanlar namazda Kâbe’ye yönelir. Bu, sitenin Mescid-i Haram modelidir; ışıklar tavafın yönünü gösterir. Bu yalnızca bir yakınlaştırmadır, merkez olduğu iddiası değildir.' },
    },
    facts: {
      sun: 'NASA’ya göre Güneş, galaksinin merkezinden yaklaşık 8 kiloparsek uzakta, Orion kolundadır.',
      light: 'NASA’ya göre Neptün, Güneş’ten Dünya’nın 30 katı uzaktadır (30 astronomik birim) ve güneş ışığı oraya 4 saatte ulaşır.',
      kaabaSize: 'Kâbe’nin ölçülerinde kaynaklar farklıdır: TDV dıştan 10,70 × 12 m ve 15 m yükseklik, Vikipedi 11,03 × 12,86 m verir; yüksekliği bilgi kutusunda 13,1 m, madde metninde yaklaşık 15 m’dir.',
      valley: 'TDV’ye göre Mekke, Batnımekke adı verilen bir vadide kurulmuştur; vadinin ortasında Kâbe yer alır.',
    },
    note: 'Yakınlaştırma Kâbe’de biter, çünkü sayfa oraya götürür: bu, Mekke’nin evrenin ya da Dünya’nın fiziksel merkezi olduğu anlamına gelmez; böyle bir yakınlaştırma herhangi bir yerde bitebilir. Küre, sitenin kıble küresindeki kara haritasını; Kâbe ise Mescid-i Haram 3D modelini kullanır.',
  },
}
