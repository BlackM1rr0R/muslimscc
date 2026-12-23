// /quran-places — interfeys mətnləri (5 əsas dil). Səhifə və statik blok (scripts/seo-body.mjs) eyni mətni oxuyur.
// Yer adları, qeydlər və ayələr data/quranPlaces.js-dədir. Say ifadələri bütöv cümlədir.
const ruAyahs = (n) => (n % 10 === 1 && n % 100 !== 11 ? `${n} аят` : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? `${n} аята` : `${n} аятов`)
const arAyahs = (n) => (n === 1 ? 'آية واحدة' : n === 2 ? 'آيتان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} آيات` : `${n} آية`)

export const QPL_T = {
  az: {
    title: 'Quranda adı keçən yerlər', lead: 'Quranın özünün adını çəkdiyi yerlər xəritədə: Məkkədən və Mədinədən Babilə, Səbaya və Cudi dağına qədər. Hər yerin altında adının keçdiyi ayələr — ərəbcə mətn və tərcümə ilə.',
    mapTitle: 'Xəritə', mapLead: 'Yerə toxunun — adının keçdiyi ayələri görəcəksiniz.', mapLabel: 'Quranda adı keçən yerlərin xəritəsi',
    legendExact: 'Məlum yer', legendArea: 'Təxmini sahə', legendDisputed: 'Yeri mübahisəlidir',
    listTitle: 'Bütün yerlər', noPin: 'xəritədə yoxdur', ayahs: (n) => `${n} ayə`,
    why: 'Niyə burada göstərilib', close: 'Bağla', choose: 'Xəritədə və ya siyahıda bir yer seçin.',
    trOf: (by) => `Tərcümə: ${by}`, loading: 'Tərcümə yüklənir…', loadErr: 'Tərcüməni yükləmək alınmadı.', openQuran: 'Quran oxuyucusunda aç',
    method: 'Ayələr saytın ərəbcə Quran mətnində hər adın axtarışı ilə tapılıb; vurğulanan söz yerin adıdır. Eyni söz başqa mənada işlənəndə (əl-mədinə — başqa şəhər, əl-həcər — daş) həmin ayələr siyahıya salınmayıb.',
    mapNote: 'Xəritə sxematikdir; sahələr yalnız təxmini ərazini göstərir.', relTitle: 'Əlaqəli bölmələr', loadingMap: 'Xəritə yüklənir…',
  },
  en: {
    title: 'Places named in the Quran', lead: 'The places the Quran itself names, on one map: from Makkah and Madinah to Babylon, Saba’ and Mount al-Judi. Under each place are the ayahs where its name appears — the Arabic text with a translation.',
    mapTitle: 'Map', mapLead: 'Tap a place to see the ayahs where its name appears.', mapLabel: 'Map of the places named in the Quran',
    legendExact: 'Known location', legendArea: 'Approximate area', legendDisputed: 'Location disputed',
    listTitle: 'All places', noPin: 'not on the map', ayahs: (n) => (n === 1 ? '1 ayah' : `${n} ayahs`),
    why: 'Why it is placed here', close: 'Close', choose: 'Choose a place on the map or in the list.',
    trOf: (by) => `Translation: ${by}`, loading: 'Loading the translation…', loadErr: 'The translation could not be loaded.', openQuran: 'open in the Quran reader',
    method: 'The ayahs were found by searching the site’s Arabic Quran text for each name; the highlighted word is the name. Where the same word has another meaning (al-madinah — another city, al-hajar — a stone), those ayahs are not listed.',
    mapNote: 'The map is schematic; areas show only an approximate region.', relTitle: 'Related sections', loadingMap: 'Loading the map…',
  },
  ru: {
    title: 'Места, названные в Коране', lead: 'Места, которые называет сам Коран, на одной карте: от Мекки и Медины до Вавилона, Сабы и горы аль-Джуди. Под каждым местом — аяты, где встречается его название, с арабским текстом и переводом.',
    mapTitle: 'Карта', mapLead: 'Нажмите на место — увидите аяты, где встречается его название.', mapLabel: 'Карта мест, названных в Коране',
    legendExact: 'Известное место', legendArea: 'Приблизительная область', legendDisputed: 'Местоположение спорно',
    listTitle: 'Все места', noPin: 'нет на карте', ayahs: ruAyahs,
    why: 'Почему оно показано здесь', close: 'Закрыть', choose: 'Выберите место на карте или в списке.',
    trOf: (by) => `Перевод: ${by}`, loading: 'Перевод загружается…', loadErr: 'Не удалось загрузить перевод.', openQuran: 'открыть в читалке Корана',
    method: 'Аяты найдены поиском каждого названия в арабском тексте Корана на сайте; выделенное слово — название места. Где то же слово имеет другое значение («аль-мадина» — другой город, «аль-хаджар» — камень), такие аяты не включены.',
    mapNote: 'Карта схематична; области показывают лишь примерный район.', relTitle: 'Связанные разделы', loadingMap: 'Карта загружается…',
  },
  tr: {
    title: 'Kur’an’da adı geçen yerler', lead: 'Kur’an’ın bizzat adını verdiği yerler tek haritada: Mekke ve Medine’den Babil’e, Sebe’ye ve Cûdi Dağı’na kadar. Her yerin altında adının geçtiği âyetler — Arapça metin ve mealiyle.',
    mapTitle: 'Harita', mapLead: 'Bir yere dokunun — adının geçtiği âyetleri göreceksiniz.', mapLabel: 'Kur’an’da adı geçen yerlerin haritası',
    legendExact: 'Bilinen yer', legendArea: 'Yaklaşık alan', legendDisputed: 'Yeri tartışmalı',
    listTitle: 'Bütün yerler', noPin: 'haritada yok', ayahs: (n) => `${n} âyet`,
    why: 'Neden burada gösterildi', close: 'Kapat', choose: 'Haritada veya listede bir yer seçin.',
    trOf: (by) => `Meal: ${by}`, loading: 'Meal yükleniyor…', loadErr: 'Meal yüklenemedi.', openQuran: 'Kur’an okuyucusunda aç',
    method: 'Âyetler, sitenin Arapça Kur’an metninde her adın aranmasıyla bulundu; vurgulanan kelime yerin adıdır. Aynı kelime başka anlamda geçtiğinde (el-medîne — başka bir şehir, el-hacer — taş) o âyetler listeye alınmadı.',
    mapNote: 'Harita şematiktir; alanlar yalnızca yaklaşık bölgeyi gösterir.', relTitle: 'İlgili bölümler', loadingMap: 'Harita yükleniyor…',
  },
  ar: {
    title: 'أماكن سمّاها القرآن', lead: 'الأماكن التي سمّاها القرآن نفسه على خريطة واحدة: من مكة والمدينة إلى بابل وسبأ والجودي. وتحت كل مكان الآيات التي ورد فيها اسمه.',
    mapTitle: 'الخريطة', mapLead: 'المس مكانًا لترى الآيات التي ورد فيها اسمه.', mapLabel: 'خريطة الأماكن التي سمّاها القرآن',
    legendExact: 'موضع معروف', legendArea: 'منطقة تقريبية', legendDisputed: 'موضعه مختلف فيه',
    listTitle: 'كل الأماكن', noPin: 'ليس على الخريطة', ayahs: arAyahs,
    why: 'لماذا وُضع هنا', close: 'إغلاق', choose: 'اختر مكانًا على الخريطة أو من القائمة.',
    trOf: (by) => `الترجمة: ${by}`, loading: 'جارٍ تحميل الترجمة…', loadErr: 'تعذّر تحميل الترجمة.', openQuran: 'افتح في قارئ القرآن',
    method: 'وُجدت الآيات بالبحث عن كل اسم في نص القرآن العربي في الموقع؛ والكلمة المظلَّلة هي اسم المكان. وحيث تأتي الكلمة نفسها بمعنى آخر (المدينة — مدينة أخرى، الحَجَر — الحجارة) لم تُدرج تلك الآيات.',
    mapNote: 'الخريطة تخطيطية؛ والمناطق تبيّن ناحية تقريبية فقط.', relTitle: 'أقسام ذات صلة', loadingMap: 'جارٍ تحميل الخريطة…',
  },
}
