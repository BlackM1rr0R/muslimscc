// /architecture — mətnlər (5 əsas dil). Səhifə və statik blok (scripts/seo-body.mjs) eyni mətni oxuyur.
// Fakt yoxdur — yalnız interfeys; tarixlər və yerlər data/architecture.js-dədir (səhifələrin özündən).
const ruPages = (n) => (n % 10 === 1 && n % 100 !== 11 ? `${n} страница` : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? `${n} страницы` : `${n} страниц`)
const arPages = (n) => (n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n >= 3 && n <= 10 ? `${n} صفحات` : `${n} صفحة`)

export const ARCH_T = {
  az: {
    title: 'İslam memarlığı', lead: 'Saytın memarlıq və irs səhifələri bir xəritədə və bir zaman xəttində: Mədinədəki Peyğəmbər məscidindən Cennedəki torpaq məscidə qədər. Hər tarix həmin səhifədə yazılan tarixdir — yerə toxunun, hekayəsini oxuyun.',
    filter: 'Göstər', cats: { all: 'Hamısı', sacred: 'Məscidlər və müqəddəs yerlər', elements: 'Məscidin hissələri', city: 'Şəhər, su və yollar' },
    mapTitle: 'Xəritə', mapLead: 'Yerə toxunun — orada hansı səhifələrin olduğunu görəcəksiniz.', mapLabel: 'İslam memarlığı səhifələrinin xəritəsi',
    choose: 'Xəritədə bir yer seçin.', here: 'Bu yerdə', pages: (n) => `${n} səhifə`, close: 'Bağla', open: 'Səhifəni aç',
    timelineTitle: 'Zaman xətti', timelineLead: 'Əsrlər üzrə. Yalnız səhifələrin özündə yazılan tarixlər göstərilir.',
    undatedTitle: 'Səhifəsində dəqiq tarix olmayanlar', undatedLead: 'Bunlar yalnız xəritədədir.',
    note: 'Yerlər təxmini göstərilib, xəritə sxematikdir. Tarixlər və mənbələr hər səhifənin öz bölməsindədir; bəzi tarixlər mənbələr arasında fərqlənir.',
    relTitle: 'Əlaqəli bölmələr', loading: 'Xəritə yüklənir…',
  },
  en: {
    title: 'Islamic architecture', lead: 'The site’s architecture and heritage pages on one map and one timeline: from the Prophet’s Mosque in Madinah to the earthen mosque of Djenné. Every date is the one written on that page — tap a place to read its story.',
    filter: 'Show', cats: { all: 'All', sacred: 'Mosques and holy places', elements: 'Parts of the mosque', city: 'City, water and roads' },
    mapTitle: 'Map', mapLead: 'Tap a place to see which pages are there.', mapLabel: 'Map of the Islamic architecture pages',
    choose: 'Choose a place on the map.', here: 'At this place', pages: (n) => (n === 1 ? '1 page' : `${n} pages`), close: 'Close', open: 'Open the page',
    timelineTitle: 'Timeline', timelineLead: 'By century. Only dates written on the pages themselves are shown.',
    undatedTitle: 'No exact date on their page', undatedLead: 'These are on the map only.',
    note: 'Places are marked approximately; the map is schematic. Dates and sources are on each page; some dates differ between sources.',
    relTitle: 'Related sections', loading: 'Loading the map…',
  },
  ru: {
    title: 'Исламская архитектура', lead: 'Страницы сайта об архитектуре и наследии — на одной карте и одной ленте времени: от Мечети Пророка в Медине до глиняной мечети Дженне. Каждая дата — та, что написана на самой странице; нажмите на место, чтобы прочитать его историю.',
    filter: 'Показать', cats: { all: 'Все', sacred: 'Мечети и святые места', elements: 'Части мечети', city: 'Город, вода и дороги' },
    mapTitle: 'Карта', mapLead: 'Нажмите на место — увидите, какие страницы с ним связаны.', mapLabel: 'Карта страниц об исламской архитектуре',
    choose: 'Выберите место на карте.', here: 'В этом месте', pages: ruPages, close: 'Закрыть', open: 'Открыть страницу',
    timelineTitle: 'Лента времени', timelineLead: 'По векам. Показаны только даты, написанные на самих страницах.',
    undatedTitle: 'Без точной даты на странице', undatedLead: 'Они есть только на карте.',
    note: 'Места отмечены приблизительно, карта схематична. Даты и источники — на каждой странице; некоторые даты в источниках расходятся.',
    relTitle: 'Связанные разделы', loading: 'Карта загружается…',
  },
  tr: {
    title: 'İslam mimarisi', lead: 'Sitenin mimari ve miras sayfaları tek haritada ve tek zaman çizelgesinde: Medine’deki Mescid-i Nebevî’den Cenne’deki topraktan camiye kadar. Her tarih o sayfada yazan tarihtir — bir yere dokunun, hikâyesini okuyun.',
    filter: 'Göster', cats: { all: 'Tümü', sacred: 'Camiler ve kutsal yerler', elements: 'Caminin bölümleri', city: 'Şehir, su ve yollar' },
    mapTitle: 'Harita', mapLead: 'Bir yere dokunun — orada hangi sayfaların olduğunu göreceksiniz.', mapLabel: 'İslam mimarisi sayfalarının haritası',
    choose: 'Haritada bir yer seçin.', here: 'Bu yerde', pages: (n) => `${n} sayfa`, close: 'Kapat', open: 'Sayfayı aç',
    timelineTitle: 'Zaman çizelgesi', timelineLead: 'Yüzyıllara göre. Yalnızca sayfaların kendisinde yazan tarihler gösterilir.',
    undatedTitle: 'Sayfasında kesin tarih olmayanlar', undatedLead: 'Bunlar yalnızca haritada.',
    note: 'Yerler yaklaşık gösterildi, harita şematiktir. Tarihler ve kaynaklar her sayfanın kendisindedir; bazı tarihler kaynaklar arasında farklıdır.',
    relTitle: 'İlgili bölümler', loading: 'Harita yükleniyor…',
  },
  ar: {
    title: 'العمارة الإسلامية', lead: 'صفحات الموقع عن العمارة والتراث على خريطة واحدة وخط زمني واحد: من المسجد النبوي في المدينة إلى المسجد الطيني في جينيه. كل تاريخ هو المكتوب في تلك الصفحة — المس مكانًا لتقرأ قصته.',
    filter: 'اعرض', cats: { all: 'الكل', sacred: 'المساجد والأماكن المقدسة', elements: 'أجزاء المسجد', city: 'المدينة والماء والطرق' },
    mapTitle: 'الخريطة', mapLead: 'المس مكانًا لترى الصفحات المتعلقة به.', mapLabel: 'خريطة صفحات العمارة الإسلامية',
    choose: 'اختر مكانًا على الخريطة.', here: 'في هذا المكان', pages: arPages, close: 'إغلاق', open: 'افتح الصفحة',
    timelineTitle: 'الخط الزمني', timelineLead: 'حسب القرون. لا تُعرض إلا التواريخ المكتوبة في الصفحات نفسها.',
    undatedTitle: 'بلا تاريخ دقيق في صفحتها', undatedLead: 'هذه على الخريطة فقط.',
    note: 'المواضع مقرّبة والخريطة تخطيطية. التواريخ والمصادر في كل صفحة؛ وتختلف بعض التواريخ بين المصادر.',
    relTitle: 'أقسام ذات صلة', loading: 'جارٍ تحميل الخريطة…',
  },
}
