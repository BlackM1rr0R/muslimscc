// ═══════════════════════════════════════════════════════
// /square-kufic — «Kvadrat kufi qurucusu» — interfeys yazıları (5 əsas dil; əlavə dillər i18n lüğəti ilə).
// Səhifə (pages/SquareKuficPage.jsx) və prerender-in statik bloku (scripts/seo-body.mjs) eyni yazıları işlədir.
// Tarix mətnləri yalnız kufiData.js-dəki mənbələrdə oxunanlardır. Say ifadələri bütöv cümlədir.
// ═══════════════════════════════════════════════════════

// Rus dilində say: 1 плитка, 2–4 плитки, 5+ плиток
const ruTiles = (n) => {
  const a = n % 10, b = n % 100
  if (a === 1 && b !== 11) return `${n} плитка`
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return `${n} плитки`
  return `${n} плиток`
}
// Ərəb dilində say
const arTiles = (n) => (n === 0 ? 'لا بلاطات' : n === 1 ? 'بلاطة واحدة' : n === 2 ? 'بلاطتان' : n <= 10 ? `${n} بلاطات` : `${n} بلاطة`)

export const KF_T = {
  az: {
    title: 'Kvadrat kufi qurucusu: bənnai kərpic yazısı',
    // lang-ok[simmetriyası]: azərbaycanca termin / xüsusi ad
    lead: 'Kərpic divarda şirli kaşılarla yazılan həndəsi xətt. Şəbəkədə xanaları doldurun, «Allah», «Muhəmməd» ﷺ və kəlmeyi-tövhid nümunələrinə baxın, dörd qat dönmə simmetriyası ilə naxış qurun və işinizi SVG və ya PNG kimi yükləyin.',
    how: 'Xanaya toxunun və ya üstündən sürüşdürün; klaviaturada oxlar xananı seçir, Boşluq onu dəyişir.',
    editorTitle: 'Öz naxışınızı qurun',
    sizeLabel: 'Şəbəkə', sizeOpt: (n) => `${n} × ${n}`,
    toolLabel: 'Alət', tools: { tile: 'Kaşı', brick: 'Kərpic (sil)' },
    // lang-ok[Simmetriya]: azərbaycanca termin / xüsusi ad
    symLabel: 'Simmetriya', symOn: 'Dörd qat dönmə ilə çək',
    // lang-ok[simmetrik]: azərbaycanca termin / xüsusi ad
    actionsLabel: 'Əməliyyatlar', rotate: '90° döndər', make4: 'Dörd qat simmetrik et', invert: 'Tərsinə çevir', clear: 'Təmizlə', undo: 'Geri al',
    paletteLabel: 'Rənglər', palettes: { turquoise: 'Firuzəyi', cobalt: 'Kobalt', ivory: 'Ağ kaşı' },
    presetsLabel: 'Nümunələr', presets: { allah: 'Allah', muhammad: 'Muhəmməd', shahada: 'Lə iləhə illəllah' },
    // lang-ok[konkret]: azərbaycanca termin / xüsusi ad
    schematic: 'Nümunələr sxematik bərpadır: kvadrat kufinin ümumi qaydaları ilə (bir xana qalınlıq, hərflər arasında bir xana, sağdan sola) çəkilib — konkret abidənin panelinin surəti deyil.',
    exportLabel: 'Yüklə', svg: 'SVG yüklə', png: 'PNG yüklə', saved: 'Fayl yükləndi.',
    canvasLabel: (n, filled) => `Şəbəkə ${n} × ${n}, ${filled}. Oxlar — xananı seç, Boşluq və ya giriş düyməsi — dəyiş.`,
    tiles: (n) => (n === 0 ? 'kaşı yoxdur' : `${n} kaşı`),
    cellStatus: (r, c, on) => `Sətir ${r}, sütun ${c}: ${on ? 'kaşı' : 'kərpic'}`,
    loaded: (name) => `Nümunə yükləndi: ${name}.`,
    resized: (name, n) => `Nümunə yükləndi: ${name}. Sığsın deyə şəbəkə ${n} × ${n} oldu.`,
    // lang-ok[simmetrik,simmetriyasına]: azərbaycanca termin / xüsusi ad
    symYes: 'Naxış dörd qat dönmə simmetriyasına malikdir.', symNo: 'Naxış hələ dörd qat simmetrik deyil.',
    wallTitle: 'Divarda necə görünür',
    aboutTitle: 'Bənnai nədir',
    about: {
      // lang-ok[Encyclopaedia]: azərbaycanca termin / xüsusi ad
      term: '«Bənnai» (fars. bannāʾ — «bənna, kərpic ustası») sözündən gəlir (Encyclopaedia Iranica). TDV İslam Ensiklopediyası kvadrat kufini «əl-kufiyyül-mürəbbə» adlandırır və onun «məqili», «bənnai», «şətrənci» adlarını da çəkir: sadə, bütün hərfləri bucaqlı və həndəsi xətt.',
      technique: 'Bənnai texnikasında şirli kərpic və kaşılar adi, şirsiz kərpiclərin arasına qoyulur; divarın üzərində həndəsi naxış və ya müqəddəs adlar, dini ifadələr yaranır.',
      // lang-ok[piksel]: azərbaycanca termin / xüsusi ad
      pixels: 'Kvadrat kufidə kərpic və kaşılar «piksel» kimi işləyir; oxunaqlılıq əsas məqsəd deyil.',
      // lang-ok[Vikipediyanın]: xüsusi ad (Vikipediya)
      origin: 'Vikipediyanın məqalələri onu fərqli tarixləndirir: kufi məqaləsinə görə kvadrat kufi XII əsrdə yaranıb; bənnai məqaləsinə görə kərpic hörgüdə yazının ən erkən nümunəsi təxminən 1100-cü ildə Qəznədəki minarədədir — orada hökmdarın adı yazılıb; sonralar bütöv binalar Allah, Muhəmməd ﷺ və Əli adları ilə örtüldü.',
    },
    placesTitle: 'Tarixdə harada görünür',
    places: {
      azerbaijan: { name: 'Bərdə və Qarabağlar türbələri', text: 'XII əsrdə Azərbaycanda kərpic şirli kaşılarla birləşdirilirdi; Bərdə və Qarabağlar türbələri buna nümunədir. Kaşılar adətən kobalt-göy və firuzəyi rəngdə idi.' },
      isfahanjameh: { name: 'İsfahan Cümə məscidi', text: 'TDV kvadrat kufinin gözəl nümunələri sırasında İsfahan Cümə məscidinin 515/1121 tarixli baş qapısının tağ künclərini çəkir. Məscid UNESCO-nun Ümumdünya İrsi siyahısındadır.' },
      natanz: { name: 'Nətənz Cümə məscidi', text: 'Baş qapısında 726/1326 tarixli firuzəyi və lacivərd kaşılarla məqili bəzək (TDV).' },
      // lang-ok[Vikipediya]: xüsusi ad (Vikipediya)
      yasawi: { name: 'Xoca Əhməd Yəsəvi türbəsi, Türküstan', text: 'Teymur dövründə, 1389-cu ildə tikilməyə başlanıb və 1405-ci ildə onun ölümü ilə yarımçıq qalıb (UNESCO; Vikipediya). Divarlarında həndəsi naxışlı şirli kaşılar və kufi yazılar var; bənnai məqaləsindəki şəkildə göy kərpiclər kvadrat kufi ilə Allah, Muhəmməd ﷺ və Əli adlarını yazır.' },
      // lang-ok[Vikipediya]: xüsusi ad (Vikipediya)
      samarkand: { name: 'Səmərqənd: Teymuri binaları və Gur-Əmir', text: 'Teymurilər memarlığında böyük kərpic səthlərə rəng vermək üçün bənnai işlədilirdi: həndəsi naxış və kufi yazılar nisbətən ucuz başa gəlirdi, bahalı kaşı mozaikası isə əyri bitki naxışlarına saxlanırdı (Vikipediya, Teymurilər memarlığı). Teymurun Səmərqənddəki türbəsi Gur-Əmir rəngli kərpicdən dini yazılarla örtülüdür (Vikipediya, bənnai məqaləsi).' },
      bukhara: { name: 'Buxara: Kəlan məscidi', text: 'Təxminən 1515-ci ildə yenidən tikiləndə divarları gec Teymurilər üslubunda — göy-ağ kaşı mozaikası, bitki naxışları və bənnai kərpic hörgüsü ilə bəzədilib.' },
      // lang-ok[Vikipediya,Vikipediyanın]: azərbaycanca termin / xüsusi ad
      shah: { name: 'İsfahan: Şah məscidi', text: '1611–təxminən 1630-cu illərdə tikilib (Vikipediya, Şah məscidi məqaləsi); Nəqşi-Cahan meydanının binaları bol şirli kaşılarla bəzədilib (UNESCO). Vikipediyanın kufi məqaləsi Şah məscidinin minarəsindəki təkrarlanan kvadrat kufi bənnai naxışını nümunə kimi göstərir.' },
    },
    sources: 'Mənbələr', allSourcesTitle: 'Bütün mənbələr',
    noteTitle: 'Bu qurucu haqqında',
    note: 'Naxışınız yalnız brauzerinizdə qalır, heç yerə göndərilmir; SVG və PNG faylları cihazınızda yaradılır. Hazır nümunələr sxematik bərpadır. Ərəb xətti ilə adınızı yazmaq üçün «Adım ərəb xəttilə», həndəsi ulduz naxışları üçün «İslam həndəsi naxışı» səhifəsinə baxın. Allahın adı və şəhadət kəliməsi olan dizaynlara hörmətlə yanaşın: onları ayaq altına düşə biləcək yerlərdə istifadə etməyin.',
    relTitle: 'Əlaqəli səhifələr',
  },
  en: {
    title: 'Square Kufic builder: banna’i brick script',
    lead: 'A geometric script written with glazed tiles in a brick wall. Fill cells on the grid, look at the patterns for “Allah”, “Muhammad” ﷺ and the word of tawheed, build a design with four-fold rotational symmetry and download your work as SVG or PNG.',
    how: 'Tap a cell or drag across cells; on the keyboard the arrows choose a cell and Space changes it.',
    editorTitle: 'Build your own design',
    sizeLabel: 'Grid', sizeOpt: (n) => `${n} × ${n}`,
    toolLabel: 'Tool', tools: { tile: 'Tile', brick: 'Brick (erase)' },
    symLabel: 'Symmetry', symOn: 'Draw with four-fold rotation',
    actionsLabel: 'Actions', rotate: 'Rotate 90°', make4: 'Make four-fold symmetric', invert: 'Invert', clear: 'Clear', undo: 'Undo',
    paletteLabel: 'Colours', palettes: { turquoise: 'Turquoise', cobalt: 'Cobalt', ivory: 'White tile' },
    presetsLabel: 'Patterns', presets: { allah: 'Allah', muhammad: 'Muhammad', shahada: 'La ilaha illallah' },
    schematic: 'The patterns are schematic reconstructions: drawn by the general rules of square Kufic (one cell thick, one cell between letters, right to left) — not a copy of a panel on a particular monument.',
    exportLabel: 'Download', svg: 'Download SVG', png: 'Download PNG', saved: 'File downloaded.',
    canvasLabel: (n, filled) => `Grid ${n} × ${n}, ${filled}. Arrows choose a cell, Space or Enter changes it.`,
    tiles: (n) => (n === 0 ? 'no tiles' : n === 1 ? '1 tile' : `${n} tiles`),
    cellStatus: (r, c, on) => `Row ${r}, column ${c}: ${on ? 'tile' : 'brick'}`,
    loaded: (name) => `Pattern loaded: ${name}.`,
    resized: (name, n) => `Pattern loaded: ${name}. The grid became ${n} × ${n} so that it fits.`,
    symYes: 'The design has four-fold rotational symmetry.', symNo: 'The design is not four-fold symmetric yet.',
    wallTitle: 'How it looks on a wall',
    aboutTitle: 'What is banna’i',
    about: {
      term: '“Banna’i” comes from the Persian bannāʾ, “mason” (Encyclopaedia Iranica). The TDV Encyclopaedia of Islam calls square Kufic al-kūfī al-murabbaʿ and also gives its names maʿqilī, bannāʾī and shaṭranjī: a plain script whose letters are all angular and geometric.',
      technique: 'In the banna’i technique glazed bricks and tiles are set among plain, unglazed bricks, so that geometric patterns or sacred names and pious phrases appear on the surface of the wall.',
      pixels: 'In square Kufic bricks and tiles work like pixels; legibility is not the first aim.',
      origin: 'Wikipedia’s articles date it differently: the Kufic article says square Kufic developed in the 12th century; the banna’i article gives the earliest script set in brickwork as a minaret in Ghazni of about 1100, spelling out the ruler’s name — later, whole buildings were covered with the names Allah, Muhammad ﷺ and ʿAli.',
    },
    placesTitle: 'Where it appears in history',
    places: {
      azerbaijan: { name: 'The Barda and Garabaghlar mausoleums', text: 'In 12th-century Azerbaijan brick was combined with glazed tiles; the Barda and Garabaghlar mausoleums are examples. The tiles were typically cobalt blue and turquoise.' },
      isfahanjameh: { name: 'The Friday Mosque of Isfahan', text: 'Among the fine examples of square Kufic, TDV lists the spandrels of the portal arch of the Friday Mosque of Isfahan, dated 515/1121. The mosque is a UNESCO World Heritage Site.' },
      natanz: { name: 'The Friday Mosque of Natanz', text: 'The portal carries maʿqilī decoration in turquoise and lapis-blue tiles dated 726/1326 (TDV).' },
      yasawi: { name: 'Mausoleum of Khoja Ahmed Yasawi, Turkestan', text: 'Begun in 1389 in Timur’s time and left unfinished at his death in 1405 (UNESCO; Wikipedia). Its walls carry glazed tiles with geometric patterns and Kufic inscriptions; a picture in the banna’i article shows blue bricks spelling the names Allah, Muhammad ﷺ and ʿAli in square Kufic.' },
      samarkand: { name: 'Samarkand: Timurid buildings and the Gur-i Amir', text: 'Timurid builders used banna’i to give colour to large brick surfaces: geometric patterns and Kufic inscriptions came at relatively low cost, while costlier tile mosaic was kept for curving floral patterns (Wikipedia, Timurid architecture). Timur’s tomb in Samarkand, the Gur-i Amir, is covered with religious inscriptions in coloured brick (Wikipedia, Banna’i).' },
      bukhara: { name: 'Bukhara: the Kalan Mosque', text: 'When it was rebuilt in about 1515, its walls were decorated in the late Timurid manner — blue and white tile mosaic, plant motifs and banna’i brickwork.' },
      shah: { name: 'Isfahan: the Shah Mosque', text: 'Built from 1611 to about 1630 (Wikipedia, Shah Mosque); the buildings of the Meidan Emam are adorned with a profusion of glazed tiles (UNESCO). Wikipedia’s Kufic article shows a repeated square-Kufic banna’i pattern on a minaret of the Shah Mosque as an example.' },
    },
    sources: 'Sources', allSourcesTitle: 'All sources',
    noteTitle: 'About this builder',
    note: 'Your design stays in your browser and is never sent anywhere; the SVG and PNG files are made on your device. The patterns are schematic reconstructions. To write your name in Arabic calligraphy see “My name in Arabic”; for geometric star patterns see “Islamic geometric pattern”. Please treat designs that contain the name of Allah or the testimony of faith with respect: do not use them where they could end up underfoot.',
    relTitle: 'Related pages',
  },
  ru: {
    title: 'Конструктор квадратного куфи: кирпичное письмо банна’и',
    // lang-ok[SVG]: fayl formatının adı
    lead: 'Геометрическое письмо, выложенное глазурованной плиткой в кирпичной стене. Заполняйте клетки сетки, посмотрите образцы «Аллах», «Мухаммад» ﷺ и слово единобожия, постройте узор с поворотной симметрией четвёртого порядка и скачайте работу в SVG или PNG.',
    how: 'Коснитесь клетки или проведите по клеткам; на клавиатуре стрелки выбирают клетку, пробел меняет её.',
    editorTitle: 'Постройте свой узор',
    sizeLabel: 'Сетка', sizeOpt: (n) => `${n} × ${n}`,
    toolLabel: 'Инструмент', tools: { tile: 'Плитка', brick: 'Кирпич (стереть)' },
    symLabel: 'Симметрия', symOn: 'Рисовать с поворотом на 4 стороны',
    actionsLabel: 'Действия', rotate: 'Повернуть на 90°', make4: 'Сделать симметричным (4)', invert: 'Обратить', clear: 'Очистить', undo: 'Отменить',
    paletteLabel: 'Цвета', palettes: { turquoise: 'Бирюза', cobalt: 'Кобальт', ivory: 'Белая плитка' },
    presetsLabel: 'Образцы', presets: { allah: 'Аллах', muhammad: 'Мухаммад', shahada: 'Ля иляха илляллах' },
    schematic: 'Образцы — схематическая реконструкция: нарисованы по общим правилам квадратного куфи (толщина в одну клетку, одна клетка между буквами, справа налево), а не скопированы с панели конкретного памятника.',
    // lang-ok[SVG]: fayl formatının adı
    exportLabel: 'Скачать', svg: 'Скачать SVG', png: 'Скачать PNG', saved: 'Файл скачан.',
    canvasLabel: (n, filled) => `Сетка ${n} × ${n}, ${filled}. Стрелки выбирают клетку, пробел или клавиша ввода меняет её.`,
    tiles: (n) => (n === 0 ? 'плиток нет' : ruTiles(n)),
    cellStatus: (r, c, on) => `Строка ${r}, столбец ${c}: ${on ? 'плитка' : 'кирпич'}`,
    loaded: (name) => `Образец загружен: ${name}.`,
    resized: (name, n) => `Образец загружен: ${name}. Чтобы он поместился, сетка стала ${n} × ${n}.`,
    symYes: 'У узора поворотная симметрия четвёртого порядка.', symNo: 'Узор пока не симметричен при повороте на 90°.',
    wallTitle: 'Как это выглядит на стене',
    aboutTitle: 'Что такое банна’и',
    about: {
      term: '«Банна’и» происходит от персидского «банна» — каменщик (Энциклопедия «Ираника»). Исламская энциклопедия фонда «Диянет» называет квадратный куфи «аль-куфи аль-мураббаʿ» и приводит его другие имена — «маʿкили», «банна’и», «шатранджи»: простое письмо, все буквы которого угловаты и геометричны.',
      technique: 'В технике банна’и глазурованные кирпичи и плитки кладут среди простых, неглазурованных кирпичей, и на стене возникают геометрические узоры или священные имена и благочестивые слова.',
      pixels: 'В квадратном куфи кирпичи и плитки работают как пиксели; удобочитаемость — не главная цель.',
      origin: 'Статьи Википедии датируют его по-разному: по статье о куфи квадратный куфи сложился в XII веке; по статье о банна’и самая ранняя надпись в кирпичной кладке — на минарете в Газни около 1100 года, с именем правителя; позже целые здания покрывали именами Аллах, Мухаммад ﷺ и Али.',
    },
    placesTitle: 'Где это встречается в истории',
    places: {
      azerbaijan: { name: 'Мавзолеи Барды и Карабаглара', text: 'В XII веке в Азербайджане кирпич сочетали с глазурованной плиткой; примеры — мавзолеи в Барде и Карабагларе. Плитка обычно была кобальтово-синей и бирюзовой.' },
      isfahanjameh: { name: 'Пятничная мечеть Исфахана', text: 'Среди лучших образцов квадратного куфи энциклопедия «Диянет» называет пазухи арки портала Пятничной мечети Исфахана, датированного 515/1121 годом. Мечеть входит в список Всемирного наследия ЮНЕСКО.' },
      natanz: { name: 'Пятничная мечеть Натанза', text: 'На портале — узор «маʿкили» из бирюзовой и лазурной плитки, датированный 726/1326 годом (энциклопедия «Диянет»).' },
      yasawi: { name: 'Мавзолей Ходжи Ахмеда Ясави, Туркестан', text: 'Начат в 1389 году при Тимуре и остался незавершённым после его смерти в 1405 году (ЮНЕСКО; Википедия). На стенах — глазурованная плитка с геометрическими узорами и куфическими надписями; на снимке в статье о банна’и синие кирпичи квадратным куфи складываются в имена Аллах, Мухаммад ﷺ и Али.' },
      samarkand: { name: 'Самарканд: тимуридские постройки и Гур-Эмир', text: 'Тимуридские зодчие использовали банна’и, чтобы придать цвет большим кирпичным поверхностям: геометрические узоры и куфические надписи обходились относительно дёшево, а дорогую мозаику оставляли для изогнутых растительных узоров (Википедия, «Тимуридская архитектура»). Гробница Тимура в Самарканде, Гур-Эмир, покрыта религиозными надписями из цветного кирпича (Википедия, статья о банна’и).' },
      bukhara: { name: 'Бухара: мечеть Калян', text: 'Когда её перестроили около 1515 года, стены украсили в позднетимуридской манере — сине-белой мозаикой, растительными мотивами и кладкой банна’и.' },
      shah: { name: 'Исфахан: Шахская мечеть', text: 'Построена с 1611 года примерно по 1630 год (Википедия, «Шахская мечеть»); здания площади Мейдан-Имам щедро украшены глазурованной плиткой (ЮНЕСКО). Статья Википедии о куфи приводит как пример повторяющийся узор квадратного куфи банна’и на минарете Шахской мечети.' },
    },
    sources: 'Источники', allSourcesTitle: 'Все источники',
    noteTitle: 'Об этом конструкторе',
    // lang-ok[SVG]: fayl formatının adı
    note: 'Ваш узор остаётся только в браузере и никуда не отправляется; файлы SVG и PNG создаются на вашем устройстве. Образцы — схематическая реконструкция. Чтобы написать своё имя арабской каллиграфией, откройте «Моё имя по-арабски», а для геометрических звёзд — «Исламский геометрический орнамент». Относитесь с уважением к узорам с именем Аллаха и словами свидетельства веры: не используйте их там, где они могут оказаться под ногами.',
    relTitle: 'Связанные страницы',
  },
  tr: {
    title: 'Kare kûfî atölyesi: bennâî tuğla yazısı',
    lead: 'Tuğla duvarda sırlı çinilerle yazılan geometrik hat. Izgaradaki kareleri doldurun, «Allah», «Muhammed» ﷺ ve kelime-i tevhid örneklerine bakın, dört katlı dönme simetrisiyle desen kurun ve çalışmanızı SVG ya da PNG olarak indirin.',
    how: 'Bir kareye dokunun ya da karelerin üzerinden kaydırın; klavyede oklar kareyi seçer, Boşluk onu değiştirir.',
    editorTitle: 'Kendi deseninizi kurun',
    sizeLabel: 'Izgara', sizeOpt: (n) => `${n} × ${n}`,
    toolLabel: 'Araç', tools: { tile: 'Çini', brick: 'Tuğla (sil)' },
    symLabel: 'Simetri', symOn: 'Dört katlı dönmeyle çiz',
    actionsLabel: 'İşlemler', rotate: '90° döndür', make4: 'Dört katlı simetrik yap', invert: 'Tersine çevir', clear: 'Temizle', undo: 'Geri al',
    paletteLabel: 'Renkler', palettes: { turquoise: 'Turkuaz', cobalt: 'Kobalt', ivory: 'Beyaz çini' },
    presetsLabel: 'Örnekler', presets: { allah: 'Allah', muhammad: 'Muhammed', shahada: 'Lâ ilâhe illallah' },
    schematic: 'Örnekler şematik bir yeniden kurgudur: kare kûfînin genel kurallarıyla (bir kare kalınlık, harfler arasında bir kare, sağdan sola) çizildi — belirli bir anıttaki panonun kopyası değildir.',
    exportLabel: 'İndir', svg: 'SVG indir', png: 'PNG indir', saved: 'Dosya indirildi.',
    canvasLabel: (n, filled) => `Izgara ${n} × ${n}, ${filled}. Oklar kareyi seçer, Boşluk veya Enter değiştirir.`,
    tiles: (n) => (n === 0 ? 'çini yok' : `${n} çini`),
    cellStatus: (r, c, on) => `Satır ${r}, sütun ${c}: ${on ? 'çini' : 'tuğla'}`,
    loaded: (name) => `Örnek yüklendi: ${name}.`,
    resized: (name, n) => `Örnek yüklendi: ${name}. Sığması için ızgara ${n} × ${n} oldu.`,
    symYes: 'Desen dört katlı dönme simetrisine sahip.', symNo: 'Desen henüz dört katlı simetrik değil.',
    wallTitle: 'Duvarda nasıl görünür',
    aboutTitle: 'Bennâî nedir',
    about: {
      term: '«Bennâî», Farsça «bennâ» — duvarcı, yapı ustası kelimesinden gelir (Encyclopaedia Iranica). TDV İslâm Ansiklopedisi kare kûfîyi «el-kûfiyyü’l-murabba‘» diye anar ve «ma‘kılî», «bennâî», «satrancî» adlarını da verir: sade, bütün harfleri köşeli ve geometrik bir yazı.',
      technique: 'Bennâî tekniğinde sırlı tuğla ve çiniler sırsız, düz tuğlaların arasına yerleştirilir; duvarın yüzünde geometrik desenler ya da kutsal adlar ve dinî ifadeler ortaya çıkar.',
      pixels: 'Kare kûfîde tuğla ve çiniler piksel gibi çalışır; okunaklılık ilk amaç değildir.',
      origin: 'Vikipedi maddeleri onu farklı tarihlendirir: kûfî maddesine göre kare kûfî XII. yüzyılda gelişti; bennâî maddesine göre tuğla örgüde yazının en erken örneği yaklaşık 1100 tarihli Gazne’deki minarededir ve hükümdarın adını yazar; daha sonra bütün binalar Allah, Muhammed ﷺ ve Ali adlarıyla kaplandı.',
    },
    placesTitle: 'Tarihte nerede görülür',
    places: {
      azerbaijan: { name: 'Berde ve Karabağlar türbeleri', text: 'XII. yüzyılda Azerbaycan’da tuğla sırlı çinilerle birleştirilirdi; Berde ve Karabağlar türbeleri bunun örnekleridir. Çiniler genellikle kobalt mavisi ve turkuazdı.' },
      isfahanjameh: { name: 'İsfahan Cuma Camii', text: 'TDV kare kûfînin güzel örnekleri arasında İsfahan Cuma Camii’nin 515 (1121) tarihli taçkapısının kemer koltuklarını sayar. Cami UNESCO Dünya Mirası Listesi’ndedir.' },
      natanz: { name: 'Natanz Cuma Camii', text: 'Taçkapısında 726 (1326) tarihli turkuaz ve lâcivert çinilerle ma‘kılî bezeme vardır (TDV).' },
      yasawi: { name: 'Hoca Ahmed Yesevî Türbesi, Türkistan', text: 'Timur döneminde 1389’da yapımına başlandı ve 1405’te onun ölümüyle yarım kaldı (UNESCO; Vikipedi). Duvarlarında geometrik desenli sırlı çiniler ve kûfî yazılar vardır; bennâî maddesindeki bir fotoğrafta mavi tuğlalar kare kûfîyle Allah, Muhammed ﷺ ve Ali adlarını yazar.' },
      samarkand: { name: 'Semerkant: Timurlu yapıları ve Gûr-i Emîr', text: 'Timurlu mimarisinde büyük tuğla yüzeylere renk vermek için bennâî kullanılırdı: geometrik desenler ve kûfî yazılar görece ucuza gelir, pahalı çini mozaik ise kıvrımlı bitkisel desenlere ayrılırdı (Vikipedi, Timurlu mimarisi). Timur’un Semerkant’taki türbesi Gûr-i Emîr renkli tuğladan dinî yazılarla kaplıdır (Vikipedi, bennâî maddesi).' },
      bukhara: { name: 'Buhara: Kalan Camii', text: 'Yaklaşık 1515’te yeniden yapıldığında duvarları geç Timurlu üslubunda — mavi-beyaz çini mozaik, bitkisel motifler ve bennâî tuğla örgüsüyle bezendi.' },
      shah: { name: 'İsfahan: Şah Camii', text: '1611’den yaklaşık 1630’a kadar yapıldı (Vikipedi, Şah Camii maddesi); Meydan-ı İmam’ın binaları bol sırlı çiniyle süslüdür (UNESCO). Vikipedi’nin kûfî maddesi, Şah Camii’nin bir minaresindeki tekrarlanan kare kûfî bennâî desenini örnek olarak gösterir.' },
    },
    sources: 'Kaynaklar', allSourcesTitle: 'Tüm kaynaklar',
    noteTitle: 'Bu atölye hakkında',
    note: 'Deseniniz yalnızca tarayıcınızda kalır, hiçbir yere gönderilmez; SVG ve PNG dosyaları cihazınızda oluşturulur. Örnekler şematik bir yeniden kurgudur. Adınızı Arap hattıyla yazmak için «Adım Arap hattıyla», geometrik yıldız desenleri için «İslami geometrik desen» sayfasına bakın. Allah’ın adını ve kelime-i şehâdeti taşıyan tasarımlara saygıyla yaklaşın: onları ayak altına düşebilecek yerlerde kullanmayın.',
    relTitle: 'İlgili sayfalar',
  },
  ar: {
    title: 'صانع الخط الكوفي المربّع: كتابة البنّائي بالآجر',
    // lang-ok[SVG]: fayl formatının adı
    lead: 'خطّ هندسي يُكتب بالبلاط المزجّج في جدار من الآجر. املأ خانات الشبكة، وانظر نماذج «الله» و«محمد» ﷺ وكلمة التوحيد، وابنِ نقشًا بتناظر دوراني رباعي، ونزّل عملك بصيغة SVG أو PNG.',
    how: 'المس خانة أو مرّر إصبعك فوق الخانات؛ وفي لوحة المفاتيح تختار الأسهم الخانة ويغيّرها مفتاح المسافة.',
    editorTitle: 'ابنِ نقشك',
    sizeLabel: 'الشبكة', sizeOpt: (n) => `${n} × ${n}`,
    toolLabel: 'الأداة', tools: { tile: 'بلاطة', brick: 'آجرّة (مسح)' },
    symLabel: 'التناظر', symOn: 'ارسم بتدوير رباعي',
    actionsLabel: 'العمليات', rotate: 'تدوير 90°', make4: 'اجعله متناظرًا رباعيًا', invert: 'اعكس', clear: 'امسح الكل', undo: 'تراجع',
    paletteLabel: 'الألوان', palettes: { turquoise: 'فيروزي', cobalt: 'كوبالتي', ivory: 'بلاط أبيض' },
    presetsLabel: 'النماذج', presets: { allah: 'الله', muhammad: 'محمد', shahada: 'لا إله إلا الله' },
    schematic: 'النماذج إعادة بناء تخطيطية: رُسمت بالقواعد العامة للكوفي المربّع (سُمك خانة واحدة، وخانة بين الحروف، من اليمين إلى اليسار) — وليست نسخة من لوح في أثر بعينه.',
    // lang-ok[SVG]: fayl formatının adı
    exportLabel: 'تنزيل', svg: 'تنزيل SVG', png: 'تنزيل PNG', saved: 'نُزّل الملف.',
    canvasLabel: (n, filled) => `شبكة ${n} × ${n}، ${filled}. تختار الأسهم الخانة، ويغيّرها مفتاح المسافة أو الإدخال.`,
    tiles: arTiles,
    cellStatus: (r, c, on) => `الصف ${r}، العمود ${c}: ${on ? 'بلاطة' : 'آجرّة'}`,
    loaded: (name) => `حُمّل النموذج: ${name}.`,
    resized: (name, n) => `حُمّل النموذج: ${name}. صارت الشبكة ${n} × ${n} ليتّسع لها.`,
    symYes: 'للنقش تناظر دوراني رباعي.', symNo: 'النقش ليس متناظرًا رباعيًا بعد.',
    wallTitle: 'كيف يبدو على الجدار',
    aboutTitle: 'ما البنّائي',
    about: {
      term: '«البنّائي» من الفارسية «بنّاء» (موسوعة إيرانيكا). وتسمّي الموسوعة الإسلامية لوقف الديانة التركي الكوفي المربّع «الكوفي المربّع» وتذكر من أسمائه «المعقلي» و«البنّائي» و«الشطرنجي»: خطّ بسيط حروفه كلها زاوية هندسية.',
      technique: 'في أسلوب البنّائي يوضع الآجر المزجّج والبلاط بين الآجر العادي غير المزجّج، فتظهر على سطح الجدار نقوش هندسية أو أسماء مقدسة وعبارات دينية.',
      pixels: 'في الكوفي المربّع يعمل الآجر والبلاط عمل النقاط الضوئية في الصورة؛ وليست سهولة القراءة الغاية الأولى.',
      origin: 'تؤرّخه مقالات ويكيبيديا تواريخ مختلفة: بحسب مقالة الخط الكوفي نشأ الكوفي المربّع في القرن السادس الهجري (الثاني عشر الميلادي)؛ وبحسب مقالة البنّائي فأقدم كتابة في البناء بالآجر على مئذنة في غزنة نحو سنة 1100م باسم الحاكم؛ ثم كُسيت مبانٍ كاملة بأسماء الله ومحمد ﷺ وعلي.',
    },
    placesTitle: 'أين يظهر في التاريخ',
    places: {
      azerbaijan: { name: 'ضريحا بردعة وقره باغلار', text: 'في أذربيجان في القرن السادس الهجري (الثاني عشر الميلادي) جُمع الآجر مع البلاط المزجّج، ومن أمثلته ضريحا بردعة وقره باغلار. وكان البلاط في الغالب أزرق كوبالتيًا وفيروزيًا.' },
      isfahanjameh: { name: 'المسجد الجامع في أصفهان', text: 'تعدّ الموسوعة التركية من أجمل أمثلة الكوفي المربّع زوايا عقد بوابة المسجد الجامع في أصفهان، المؤرخة 515هـ/1121م. والمسجد مُدرج في قائمة التراث العالمي لليونسكو.' },
      natanz: { name: 'المسجد الجامع في نطنز', text: 'على بوابته زخرفة معقلية ببلاط فيروزي ولازوردي مؤرخة 726هـ/1326م (الموسوعة التركية).' },
      yasawi: { name: 'ضريح خوجة أحمد يسوي، تركستان', text: 'بدأ بناؤه سنة 1389م في عهد تيمور وبقي غير مكتمل عند وفاته سنة 1405م (اليونسكو؛ ويكيبيديا). على جدرانه بلاط مزجّج بنقوش هندسية وكتابات كوفية؛ وفي صورة بمقالة البنّائي يكتب الآجر الأزرق أسماء الله ومحمد ﷺ وعلي بالكوفي المربّع.' },
      samarkand: { name: 'سمرقند: المباني التيمورية وكور أمير', text: 'استعمل البنّاؤون التيموريون البنّائي لتلوين سطوح الآجر الكبيرة: فالنقوش الهندسية والكتابات الكوفية كانت قليلة الكلفة نسبيًا، وتُركت الفسيفساء الخزفية الغالية للنقوش النباتية المنحنية (ويكيبيديا، العمارة التيمورية). وضريح تيمور في سمرقند (كور أمير) مكسوّ بكتابات دينية من الآجر الملوّن (ويكيبيديا، مقالة البنّائي).' },
      bukhara: { name: 'بخارى: مسجد كلان', text: 'لما أُعيد بناؤه نحو سنة 1515م زُيّنت جدرانه على الطراز التيموري المتأخر — فسيفساء خزفية زرقاء وبيضاء وزخارف نباتية وآجر بنّائي.' },
      shah: { name: 'أصفهان: مسجد الشاه', text: 'بُني من 1611 إلى نحو 1630م (ويكيبيديا، مقالة مسجد الشاه)؛ ومباني ميدان الإمام مزيّنة بوفرة من البلاط المزجّج (اليونسكو). وتعرض مقالة الخط الكوفي في ويكيبيديا نقشًا متكررًا بالكوفي المربّع البنّائي على مئذنة لمسجد الشاه مثالًا.' },
    },
    sources: 'المصادر', allSourcesTitle: 'كل المصادر',
    noteTitle: 'عن هذا الصانع',
    // lang-ok[SVG]: fayl formatının adı
    note: 'يبقى نقشك في متصفحك فقط ولا يُرسل إلى أي مكان؛ وتُنشأ ملفات SVG وPNG على جهازك. والنماذج إعادة بناء تخطيطية. لكتابة اسمك بالخط العربي انظر صفحة «اسمي بالخط العربي»، وللنقوش النجمية الهندسية صفحة «زخرفة هندسية إسلامية». تعامل باحترام مع التصاميم التي فيها اسم الله أو كلمة الشهادة: لا تستعملها في مواضع قد تُوطأ فيها بالأقدام.',
    relTitle: 'صفحات ذات صلة',
  },
}
