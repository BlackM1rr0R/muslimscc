// ═══════════════════════════════════════════════════════
// /seerah interaktiv xəritələri — interfeys yazıları və xəritə etiketləri (5 dil)
//
// MAP_WORDS — film xəritələrinin ingiliscə etiketləri (scripts/film/maps/*.js; hər birinin sözbəsöz mənbəyi
// orada yazılıb) → sayt dilləri. Yeni say, ad və ya iddia YOXDUR; test hər etiketin burada olduğunu yoxlayır.
// Adi JS (JSX yoxdur) — testlər də işlədir.
// ═══════════════════════════════════════════════════════
export const MAP_T = {
  az: {
    open: 'Xəritədə addım-addım bax', openSub: '3D xəritəni barmağınızla döndərin və hadisəni addım-addım izləyin', close: 'Xəritəni bağla',
    region: 'Hadisənin addım-addım xəritəsi', steps: 'Addımlar', step: (i, n) => `Addım ${i} / ${n}`,
    prev: 'Əvvəlki', next: 'Növbəti', replay: 'Yenidən göstər',
    left: 'Xəritəni sola döndər', right: 'Xəritəni sağa döndər', zoomIn: 'Yaxınlaşdır', zoomOut: 'Uzaqlaşdır', reset: 'Şimala qaytar', north: 'Ş',
    hint: 'Döndərmək üçün sürüşdürün, yaxınlaşdırmaq üçün iki barmaqla açın.',
    note: 'Xəritə ümumi təsvirdir: relyef və dəstələrin yeri təxminidir, dəqiq düzülüş iddia edilmir. Nöqtələr dəstələri göstərir.',
    source: 'Mənbə', labels: 'Xəritədəki adlar və saylar', excerpts: 'seçilmiş cümlələr', openQuran: 'Quranda aç',
    trOf: (by) => `Tərcümə: ${by}`, loadErr: 'Tərcüməni yükləmək alınmadı.', loading: 'Yüklənir…', loadMapErr: 'Xəritəni yükləmək alınmadı. Səhifəni yeniləyin.',
  },
  en: {
    open: 'Follow it on the map, step by step', openSub: 'Turn the 3D map with your finger and follow the event step by step', close: 'Close the map',
    region: 'Interactive map of the event', steps: 'Steps', step: (i, n) => `Step ${i} of ${n}`,
    prev: 'Previous', next: 'Next', replay: 'Show again',
    left: 'Turn the map left', right: 'Turn the map right', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Back to north', north: 'N',
    hint: 'Drag to turn, pinch to zoom.',
    note: 'The map is a general illustration: the terrain and the positions of the groups are approximate, and no exact formation is claimed. The dots stand for groups.',
    source: 'Source', labels: 'Names and numbers on the map', excerpts: 'excerpts', openQuran: 'Open in the Quran',
    trOf: (by) => `Translation: ${by}`, loadErr: 'Could not load the translation.', loading: 'Loading…', loadMapErr: 'Could not load the map. Please refresh the page.',
  },
  ru: {
    open: 'Проследить на карте, шаг за шагом', openSub: 'Поворачивайте объёмную карту пальцем и следите за событием шаг за шагом', close: 'Закрыть карту',
    region: 'Интерактивная карта события', steps: 'Шаги', step: (i, n) => `Шаг ${i} из ${n}`,
    prev: 'Назад', next: 'Далее', replay: 'Показать ещё раз',
    left: 'Повернуть карту влево', right: 'Повернуть карту вправо', zoomIn: 'Приблизить', zoomOut: 'Отдалить', reset: 'Вернуть на север', north: 'С',
    hint: 'Тяните, чтобы повернуть; разведите два пальца, чтобы приблизить.',
    note: 'Карта — общая иллюстрация: рельеф и расположение отрядов приблизительны, точное построение не утверждается. Точки обозначают отряды.',
    source: 'Источник', labels: 'Названия и числа на карте', excerpts: 'отдельные предложения', openQuran: 'Открыть в Коране',
    trOf: (by) => `Перевод: ${by}`, loadErr: 'Не удалось загрузить перевод.', loading: 'Загрузка…', loadMapErr: 'Не удалось загрузить карту. Обновите страницу.',
  },
  ar: {
    open: 'تابِع الحدث على الخريطة خطوة بخطوة', openSub: 'أدِر الخريطة ثلاثية الأبعاد بإصبعك وتابع الحدث خطوة بخطوة', close: 'إغلاق الخريطة',
    region: 'خريطة تفاعلية للحدث', steps: 'الخطوات', step: (i, n) => `الخطوة ${i} من ${n}`,
    prev: 'السابق', next: 'التالي', replay: 'إعادة العرض',
    left: 'أدِر الخريطة إلى اليسار', right: 'أدِر الخريطة إلى اليمين', zoomIn: 'تكبير', zoomOut: 'تصغير', reset: 'العودة إلى الشمال', north: 'ش',
    hint: 'اسحب للتدوير، وباعد بين إصبعين للتكبير.',
    note: 'الخريطة توضيح عام: التضاريس ومواضع الجموع تقريبية، ولا ندّعي ترتيبًا دقيقًا للصفوف. النقاط تمثّل الجموع.',
    source: 'المصدر', labels: 'الأسماء والأعداد على الخريطة', excerpts: 'جمل مختارة', openQuran: 'افتح في القرآن',
    trOf: (by) => `الترجمة: ${by}`, loadErr: 'تعذّر تحميل الترجمة.', loading: 'جارٍ التحميل…', loadMapErr: 'تعذّر تحميل الخريطة. حدّث الصفحة.',
  },
  tr: {
    open: 'Haritada adım adım izle', openSub: '3D haritayı parmağınızla döndürün ve olayı adım adım izleyin', close: 'Haritayı kapat',
    region: 'Olayın etkileşimli haritası', steps: 'Adımlar', step: (i, n) => `Adım ${i} / ${n}`,
    prev: 'Önceki', next: 'Sonraki', replay: 'Tekrar göster',
    left: 'Haritayı sola döndür', right: 'Haritayı sağa döndür', zoomIn: 'Yakınlaştır', zoomOut: 'Uzaklaştır', reset: 'Kuzeye döndür', north: 'K',
    hint: 'Döndürmek için sürükleyin, yakınlaştırmak için iki parmağınızı açın.',
    note: 'Harita genel bir çizimdir: arazi ve toplulukların yeri yaklaşıktır, kesin bir düzen iddia edilmez. Noktalar toplulukları gösterir.',
    source: 'Kaynak', labels: 'Haritadaki adlar ve sayılar', excerpts: 'seçilmiş cümleler', openQuran: "Kur'an'da aç",
    trOf: (by) => `Çeviri: ${by}`, loadErr: 'Çeviri yüklenemedi.', loading: 'Yükleniyor…', loadMapErr: 'Harita yüklenemedi. Sayfayı yenileyin.',
  },
}

// Film etiketi (olduğu kimi) → göstərilən yazı
export const MAP_WORDS = {
  'Muslims · three hundred and thirteen': { az: 'Müsəlmanlar · 313', en: 'Muslims · 313', ru: 'Мусульмане · 313', ar: 'المسلمون · ٣١٣', tr: 'Müslümanlar · 313' },
  'Quraysh · nine hundred to a thousand': { az: 'Qüreyş · 900–1000', en: 'Quraysh · 900–1,000', ru: 'Курайшиты · 900–1000', ar: 'قريش · ٩٠٠–١٠٠٠', tr: 'Kureyş · 900–1000' },
  'Muslims · a thousand': { az: 'Müsəlmanlar · 1000', en: 'Muslims · 1,000', ru: 'Мусульмане · 1000', ar: 'المسلمون · ١٠٠٠', tr: 'Müslümanlar · 1000' },
  'Muslims · seven hundred': { az: 'Müsəlmanlar · 700', en: 'Muslims · 700', ru: 'Мусульмане · 700', ar: 'المسلمون · ٧٠٠', tr: 'Müslümanlar · 700' },
  'a third of the army': { az: 'Qoşunun üçdə biri', en: 'A third of the army', ru: 'Треть войска', ar: 'ثلث الجيش', tr: 'Ordunun üçte biri' },
  'archers · fifty men': { az: 'Oxatanlar · 50', en: 'Archers · 50', ru: 'Лучники · 50', ar: 'الرماة · ٥٠', tr: 'Okçular · 50' },
  'Quraysh · three thousand': { az: 'Qüreyş · 3000', en: 'Quraysh · 3,000', ru: 'Курайшиты · 3000', ar: 'قريش · ٣٠٠٠', tr: 'Kureyş · 3000' },
  'two hundred horsemen': { az: '200 atlı', en: '200 horsemen', ru: '200 всадников', ar: '٢٠٠ فارس', tr: '200 atlı' }, // lang-ok: "atlı" az və tr dillərində eyni sözdür
  Muslims: { az: 'Müsəlmanlar', en: 'Muslims', ru: 'Мусульмане', ar: 'المسلمون', tr: 'Müslümanlar' },
  Quraysh: { az: 'Qüreyş', en: 'Quraysh', ru: 'Курайшиты', ar: 'قريش', tr: 'Kureyş' },
  archers: { az: 'Oxatanlar', en: 'Archers', ru: 'Лучники', ar: 'الرماة', tr: 'Okçular' },
  horsemen: { az: 'Atlılar', en: 'Horsemen', ru: 'Всадники', ar: 'الفرسان', tr: 'Atlılar' }, // lang-ok: "atlılar" az və tr dillərində eyni sözdür
  'Confederates · nearly ten thousand': { az: 'Əhzab · 10 000-ə yaxın', en: 'Confederates · nearly 10,000', ru: 'Аль-Ахзаб · почти 10 000', ar: 'الأحزاب · قرابة ١٠٠٠٠', tr: 'Ahzâb · 10.000’e yakın' },
  Badr: { az: 'Bədr', en: 'Badr', ru: 'Бадр', ar: 'بدر', tr: 'Bedir' },
  well: { az: 'Quyu', en: 'Well', ru: 'Колодец', ar: 'البئر', tr: 'Kuyu' },
  'Al-Madinah': { az: 'Mədinə', en: 'Madinah', ru: 'Медина', ar: 'المدينة', tr: 'Medine' },
  Makkah: { az: 'Məkkə', en: 'Makkah', ru: 'Мекка', ar: 'مكة', tr: 'Mekke' },
  'Mount Uhud': { az: 'Uhud dağı', en: 'Mount Uhud', ru: 'Гора Ухуд', ar: 'جبل أحد', tr: 'Uhud dağı' }, // lang-ok: az və tr dillərində eyni yazılır
  Uhud: { az: 'Uhud', en: 'Uhud', ru: 'Ухуд', ar: 'أحد', tr: 'Uhud' }, // lang-ok: yer adıdır
  Shawt: { az: 'Şövt', en: 'Shawt', ru: 'Аш-Шаут', ar: 'الشوط', tr: 'Şavt' },
  'Sal`': { az: 'Səl', en: 'Sal‘', ru: 'Саль', ar: 'سلع', tr: 'Sel‘' },
  'ditch (Khandaq)': { az: 'Xəndək', en: 'The Trench', ru: 'Ров', ar: 'الخندق', tr: 'Hendek' },
}

// Addım başlıqları — yalnız yer, dəstə və say (yuxarıdakı etiketlər) və ya neytral söz
const W = MAP_WORDS
export const STEP_TITLES = {
  badr: {
    place: W.Badr, muslims: W['Muslims · three hundred and thirteen'], quraysh: W['Quraysh · nine hundred to a thousand'],
    battle: { az: 'Döyüş', en: 'The battle', ru: 'Битва', ar: 'المعركة', tr: 'Savaş' },
    furqan: { az: 'Furqan günü', en: 'The Day of the Criterion', ru: 'День различения', ar: 'يوم الفرقان', tr: 'Furkan günü' },
  },
  uhud: {
    gather: W['Quraysh · three thousand'],
    march: { az: 'Uhuda yürüş', en: 'The march to Uhud', ru: 'Поход к Ухуду', ar: 'المسير إلى أحد', tr: 'Uhud’a yürüyüş' },
    archers: W['archers · fifty men'],
    left: { az: 'Oxatanlar yerini tərk edir', en: 'The archers leave their post', ru: 'Лучники покидают позицию', ar: 'الرماة يتركون موضعهم', tr: 'Okçular yerini bırakıyor' },
    mount: W['Mount Uhud'],
  },
  khandaq: {
    confederates: W['Confederates · nearly ten thousand'], ditch: W['ditch (Khandaq)'],
    siege: { az: 'Mühasirə', en: 'The siege', ru: 'Осада', ar: 'الحصار', tr: 'Kuşatma' },
    wind: { az: 'Külək', en: 'The wind', ru: 'Ветер', ar: 'الريح', tr: 'Rüzgâr' },
  },
}
