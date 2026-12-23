// ═══════════════════════════════════════════════════════
// /seal → «Əl ilə düzəldin» (components/seal/SealMake.jsx) — interfeys yazıları (5 əsas dil; əlavə dillər i18n lüğəti ilə).
// 3D çap (STL), lazer (SVG) və tikmə sxemi. Ayə/hədis yoxdur; möhürə məna və ya bərəkət aid edilmir.
// Say ifadələri bütöv ifadədir (total) — TEAM.md qaydası.
// Sap rənglərinin adları ümumidir (DMC nömrəsi yoxdur — dəqiq uyğunluq bilinmədən yazılmır).
// ═══════════════════════════════════════════════════════
// Rus say formaları (utils/ramadan.ruPlural ilə eyni; ağır modulu bu chunk-a gətirməmək üçün burada)
const ruPlural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
}

const arStitches = (n) => (n === 1 ? 'غرزة واحدة' : n === 2 ? 'غرزتان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} غرزات` : `${n} غرزة`)

export const MAKE_T = {
  az: {
    title: 'Əl ilə düzəldin',
    lead: 'Bu möhürü 3D çap üçün qabarıq lövhəyə, lazerlə kəsilən parçaya və ya tikmə sxeminə çevirin. Hamısı brauzerinizdə hesablanır.',  // lang-ok[lazerlə]: az dilində «lazer» belə yazılır
    fabTitle: '3D çap və lazer', size: 'Diametr', mm: (n) => `${n} mm`, keyring: 'Açarlıq üçün deşik',  // lang-ok: az dilində «lazer», «diametr» belə yazılır
    dims: (d) => `Lövhə ${d} mm, qalınlığı 3 mm; naxış 1,5 mm qabarıqdır.`,
    stl: '3D çap üçün yüklə (STL)', laser: 'Lazer üçün yüklə (SVG)',  // lang-ok[Lazer]: az dilində «lazer»
    stlNote: 'STL faylı qapalı (su keçirməz) səthdir — dilimləyici proqramda (Cura, PrusaSlicer) birbaşa açılır.',
    laserNote: 'Lazer faylında ölçülər millimetrlədir: qırmızı xətlər — kəsmə, göy xətlər — oyma (ayrı qatlar).',  // lang-ok[Lazer]: az dilində «lazer»
    preparing: 'Fayl hazırlanır…', saved: 'Fayl yükləndi', failed: 'Faylı yaratmaq olmadı. Yenidən cəhd edin.',
    stTitle: 'Tikmə sxemi (xaç tikişi)',
    stLead: 'Hər xana bir tikişdir. Hər rəngin öz simvolu var — sxem ağ-qara çapda da, rəngləri ayırd etmədən də oxunur.',
    source: 'Naxış', srcSeal: 'Möhür', srcGirih: 'Girih naxışı', stitches: 'Ölçü',
    grid: (n) => `${n} × ${n} tikiş`,
    finished: (cm) => `Hazır ölçü 14-lük Aida-da: ${cm} × ${cm} sm`,
    blank: 'Boş xanalar: parça tikilmir.', legend: 'Rənglər',
    colSymbol: 'Simvol', colThread: 'Sap rəngi', colCount: 'Tikiş',
    total: (n) => `Cəmi ${n} tikiş`,
    noDmc: 'Sap adları ümumidir — rəngi mağazada gözlə tutuşdurun.',
    png: 'Sxemi yüklə (PNG)', print: 'Sxemi çap et',
    chartLabel: (n, k) => `Tikmə sxemi: ${n} × ${n} xana, rəng sayı: ${k}`,
    chartSaved: 'Sxem yükləndi',
  },
  en: {
    title: 'Make it by hand',
    lead: 'Turn this seal into a 3D-printed relief, a laser-cut piece or a cross-stitch chart. Everything is calculated in your browser.',
    fabTitle: '3D printing and laser cutting', size: 'Diameter', mm: (n) => `${n} mm`, keyring: 'Keyring hole',
    dims: (d) => `Plate ${d} mm across and 3 mm thick; the pattern is raised 1.5 mm.`,
    stl: 'Download for 3D printing (STL)', laser: 'Download for laser cutting (SVG)',
    stlNote: 'The STL is a closed (watertight) mesh — open it straight in a slicer such as Cura or PrusaSlicer.',
    laserNote: 'The laser file is in millimetres: red lines are cut, blue lines are engraved (separate layers).',
    preparing: 'Preparing the file…', saved: 'File downloaded', failed: 'Could not create the file. Please try again.',
    stTitle: 'Cross-stitch chart',
    stLead: 'Each square is one stitch. Every colour also has its own symbol, so the chart reads in black-and-white print and without telling colours apart.',
    source: 'Design', srcSeal: 'Seal', srcGirih: 'Girih pattern', stitches: 'Size',
    grid: (n) => `${n} × ${n} stitches`,
    finished: (cm) => `Finished size on 14-count Aida: ${cm} × ${cm} cm`,
    blank: 'Blank squares: leave the fabric unstitched.', legend: 'Colours',
    colSymbol: 'Symbol', colThread: 'Thread colour', colCount: 'Stitches',
    total: (n) => (n === 1 ? '1 stitch in total' : `${n} stitches in total`),
    noDmc: 'Thread names are generic — match the colours by eye in the shop.',
    png: 'Download the chart (PNG)', print: 'Print the chart',
    chartLabel: (n, k) => `Cross-stitch chart, ${n} × ${n} squares, number of colours: ${k}`,
    chartSaved: 'Chart downloaded',
  },
  ru: {
    title: 'Сделайте своими руками',
    lead: 'Превратите эту печать в рельеф для 3D-печати, деталь для лазерной резки или схему вышивки крестом. Всё рассчитывается в вашем браузере.',  // lang-ok[D]: 3D
    fabTitle: '3D-печать и лазерная резка', size: 'Диаметр', mm: (n) => `${n} мм`, keyring: 'Отверстие для брелока',  // lang-ok[D]: 3D
    dims: (d) => `Пластина ${d} мм, толщина 3 мм; узор выступает на 1,5 мм.`,
    stl: 'Скачать для 3D-печати (STL)', laser: 'Скачать для лазерной резки (SVG)',  // lang-ok: 3D, fayl formatlarının adları (STL, SVG)
    stlNote: 'STL — замкнутая (водонепроницаемая) сетка, она сразу открывается в слайсере (Cura, PrusaSlicer).',  // lang-ok: fayl formatı və proqram adları
    laserNote: 'Файл для лазера в миллиметрах: красные линии — резка, синие — гравировка (отдельные слои).',
    preparing: 'Готовим файл…', saved: 'Файл скачан', failed: 'Не удалось создать файл. Попробуйте ещё раз.',
    stTitle: 'Схема вышивки крестом',
    stLead: 'Каждая клетка — один стежок. У каждого цвета есть свой символ, поэтому схему можно читать в чёрно-белой печати и не различая цвета.',
    source: 'Узор', srcSeal: 'Печать', srcGirih: 'Узор гирих', stitches: 'Размер',
    grid: (n) => `${n} × ${n} стежков`,
    finished: (cm) => `Готовый размер на канве Aida 14: ${cm} × ${cm} см`,  // lang-ok[Aida]: parçanın növünün adı
    blank: 'Пустые клетки: ткань не вышивается.', legend: 'Цвета',
    colSymbol: 'Символ', colThread: 'Цвет нити', colCount: 'Стежки',
    total: (n) => ruPlural(n, `Всего ${n} стежок`, `Всего ${n} стежка`, `Всего ${n} стежков`),
    noDmc: 'Названия нитей общие — подбирайте цвет в магазине на глаз.',
    png: 'Скачать схему (PNG)', print: 'Распечатать схему',
    chartLabel: (n, k) => `Схема вышивки: ${n} × ${n} клеток, число цветов: ${k}`,
    chartSaved: 'Схема скачана',
  },
  tr: {
    title: 'Elle yapın',
    lead: 'Bu mührü 3D baskı için kabartmaya, lazer kesim parçasına veya kanaviçe şemasına dönüştürün. Her şey tarayıcınızda hesaplanır.',
    fabTitle: '3D baskı ve lazer kesim', size: 'Çap', mm: (n) => `${n} mm`, keyring: 'Anahtarlık deliği',
    dims: (d) => `Plaka ${d} mm, kalınlığı 3 mm; desen 1,5 mm kabarıktır.`,
    stl: '3D baskı için indir (STL)', laser: 'Lazer kesim için indir (SVG)',
    stlNote: 'STL kapalı (su geçirmez) bir ağdır — doğrudan bir dilimleyicide (Cura, PrusaSlicer) açılır.',
    laserNote: 'Lazer dosyası milimetre cinsindendir: kırmızı çizgiler kesim, mavi çizgiler gravür (ayrı katmanlar).',
    preparing: 'Dosya hazırlanıyor…', saved: 'Dosya indirildi', failed: 'Dosya oluşturulamadı. Lütfen tekrar deneyin.',
    stTitle: 'Kanaviçe (çarpı işi) şeması',
    stLead: 'Her kare bir ilmektir. Her rengin kendi sembolü var; şema siyah-beyaz baskıda da, renkleri ayırt etmeden de okunur.',
    source: 'Desen', srcSeal: 'Mühür', srcGirih: 'Girih deseni', stitches: 'Boyut',
    grid: (n) => `${n} × ${n} ilmek`,
    finished: (cm) => `14 numara Aida’da bitmiş boyut: ${cm} × ${cm} cm`,
    blank: 'Boş kareler: kumaş işlenmez.', legend: 'Renkler',
    colSymbol: 'Sembol', colThread: 'İplik rengi', colCount: 'İlmek',
    total: (n) => `Toplam ${n} ilmek`,
    noDmc: 'İplik adları geneldir — renkleri mağazada gözle eşleştirin.',
    png: 'Şemayı indir (PNG)', print: 'Şemayı yazdır',
    chartLabel: (n, k) => `Kanaviçe şeması: ${n} × ${n} kare, renk sayısı: ${k}`,
    chartSaved: 'Şema indirildi',
  },
  ar: {
    title: 'اصنعه بيديك',
    lead: 'حوّل هذا الخاتم إلى نقش بارز للطباعة ثلاثية الأبعاد أو قطعة للقص بالليزر أو مخطط تطريز بالغرزة المتقاطعة. يُحسب كل شيء في متصفحك.',
    fabTitle: 'الطباعة ثلاثية الأبعاد والقص بالليزر', size: 'القطر', mm: (n) => `${n} مم`, keyring: 'ثقب لحلقة المفاتيح',
    dims: (d) => `لوح قطره ${d} مم وسماكته 3 مم؛ والنقش بارز 1.5 مم.`,
    stl: 'تنزيل للطباعة ثلاثية الأبعاد (STL)', laser: 'تنزيل للقص بالليزر (SVG)',  // lang-ok: fayl formatlarının adları (STL, SVG)
    stlNote: 'ملف STL شبكة مغلقة تمامًا — افتحه مباشرة في برنامج التقطيع مثل Cura أو PrusaSlicer.',  // lang-ok: fayl formatı və proqram adları
    laserNote: 'ملف الليزر بالمليمتر: الخطوط الحمراء للقص والزرقاء للحفر (طبقات منفصلة).',
    preparing: 'جارٍ تجهيز الملف…', saved: 'تم تنزيل الملف', failed: 'تعذّر إنشاء الملف. حاول مرة أخرى.',
    stTitle: 'مخطط تطريز بالغرزة المتقاطعة',
    stLead: 'كل مربع غرزة واحدة. لكل لون رمز خاص به، فيمكن قراءة المخطط في الطباعة بالأبيض والأسود ودون تمييز الألوان.',
    source: 'التصميم', srcSeal: 'الخاتم', srcGirih: 'نقش النجمة الثمانية', stitches: 'الحجم',
    grid: (n) => `${n} × ${n} غرزة`,
    finished: (cm) => `المقاس النهائي على قماش أيدا 14: ${cm} × ${cm} سم`,
    blank: 'المربعات الفارغة: تُترك دون تطريز.', legend: 'الألوان',
    colSymbol: 'الرمز', colThread: 'لون الخيط', colCount: 'الغرز',
    total: (n) => `المجموع: ${arStitches(n)}`,
    noDmc: 'أسماء الخيوط عامة — طابق الألوان بالعين في المتجر.',
    png: 'تنزيل المخطط (PNG)', print: 'اطبع المخطط',
    chartLabel: (n, k) => `مخطط تطريز: ${n} × ${n} مربعًا، عدد الألوان: ${k}`,
    chartSaved: 'تم تنزيل المخطط',
  },
}

// Ümumi sap rənglərinin adları (açarlar — utils/sealStitch THREADS)
export const THREAD_NAMES = {
  az: {
    white: 'Ağ', cream: 'Krem', paleGrey: 'Açıq boz', grey: 'Boz', black: 'Qara', darkNavy: 'Çox tünd göy', navy: 'Tünd göy',
    royalBlue: 'Kral mavisi', lightBlue: 'Açıq mavi', teal: 'Firuzəyi-yaşıl', aqua: 'Açıq firuzəyi', darkGreen: 'Tünd zümrüd yaşılı',
    mint: 'Nanə yaşılı', paleGreen: 'Solğun yaşıl', oldGold: 'Köhnə qızılı', lightGold: 'Açıq qızılı', beige: 'Bej', brickRed: 'Kərpic qırmızısı',
    coral: 'Mərcan', darkBrown: 'Çox tünd qəhvəyi', brown: 'Qəhvəyi', paleBlue: 'Solğun mavi', blush: 'Solğun çəhrayı',
    gold: 'Qızılı', slateBlue: 'Boz-mavi', charcoal: 'Kömür bozu',
  },
  en: {
    white: 'White', cream: 'Cream', paleGrey: 'Pale grey', grey: 'Grey', black: 'Black', darkNavy: 'Very dark navy', navy: 'Navy blue',
    royalBlue: 'Royal blue', lightBlue: 'Light blue', teal: 'Teal', aqua: 'Aqua', darkGreen: 'Dark emerald green',
    mint: 'Mint green', paleGreen: 'Pale green', oldGold: 'Old gold', lightGold: 'Light gold', beige: 'Beige', brickRed: 'Brick red',
    coral: 'Coral', darkBrown: 'Very dark brown', brown: 'Brown', paleBlue: 'Pale blue', blush: 'Blush pink',
    gold: 'Gold', slateBlue: 'Slate blue', charcoal: 'Charcoal grey',
  },
  ru: {
    white: 'Белый', cream: 'Кремовый', paleGrey: 'Светло-серый', grey: 'Серый', black: 'Чёрный', darkNavy: 'Очень тёмно-синий', navy: 'Тёмно-синий',
    royalBlue: 'Королевский синий', lightBlue: 'Голубой', teal: 'Сине-зелёный', aqua: 'Бирюзовый', darkGreen: 'Тёмно-изумрудный',
    mint: 'Мятный', paleGreen: 'Бледно-зелёный', oldGold: 'Старое золото', lightGold: 'Светло-золотистый', beige: 'Бежевый', brickRed: 'Кирпично-красный',
    coral: 'Коралловый', darkBrown: 'Очень тёмно-коричневый', brown: 'Коричневый', paleBlue: 'Бледно-голубой', blush: 'Бледно-розовый',
    gold: 'Золотистый', slateBlue: 'Серо-синий', charcoal: 'Угольно-серый',
  },
  tr: {
    white: 'Beyaz', cream: 'Krem', paleGrey: 'Açık gri', grey: 'Gri', black: 'Siyah', darkNavy: 'Çok koyu lacivert', navy: 'Lacivert',
    royalBlue: 'Saks mavisi', lightBlue: 'Açık mavi', teal: 'Petrol yeşili', aqua: 'Turkuaz', darkGreen: 'Koyu zümrüt yeşili',
    mint: 'Nane yeşili', paleGreen: 'Soluk yeşil', oldGold: 'Eski altın', lightGold: 'Açık altın', beige: 'Bej', brickRed: 'Kiremit kırmızısı',
    coral: 'Mercan', darkBrown: 'Çok koyu kahverengi', brown: 'Kahverengi', paleBlue: 'Soluk mavi', blush: 'Soluk pembe',
    gold: 'Altın sarısı', slateBlue: 'Arduvaz mavisi', charcoal: 'Füme',
  },
  ar: {
    white: 'أبيض', cream: 'كريمي', paleGrey: 'رمادي فاتح', grey: 'رمادي', black: 'أسود', darkNavy: 'كحلي داكن جدًا', navy: 'كحلي',
    royalBlue: 'أزرق ملكي', lightBlue: 'أزرق فاتح', teal: 'أزرق مخضر', aqua: 'فيروزي فاتح', darkGreen: 'أخضر زمردي داكن',
    mint: 'أخضر نعناعي', paleGreen: 'أخضر باهت', oldGold: 'ذهبي عتيق', lightGold: 'ذهبي فاتح', beige: 'بيج', brickRed: 'أحمر طوبي',
    coral: 'مرجاني', darkBrown: 'بني داكن جدًا', brown: 'بني', paleBlue: 'أزرق باهت', blush: 'وردي باهت',
    gold: 'ذهبي', slateBlue: 'أزرق رمادي', charcoal: 'رمادي فحمي',
  },
}
