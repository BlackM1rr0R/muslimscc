// «Bir gün» — mətnlər və addımlar (DayStory və DayStoryCard ortaq istifadə edir)
export const DAY_TEXT = {
  az: { ey: 'Bir gün', title: 'Muslims.cc ilə bir gün', lead: 'Sübhdən İşaya — gün boyu hər vaxtın öz bölməsi.', go: 'Aç',
    times: (c) => `${c} üçün bugünkü vaxtlar`, timesNoCity: 'Bugünkü vaxtlar', change: 'Şəhəri dəyiş', next: 'Növbəti namaz', adhan: 'Azan' },
  en: { ey: 'One day', title: 'A day with Muslims.cc', lead: 'From Fajr to Isha — a section for every part of the day.', go: 'Open',
    times: (c) => `Today’s times for ${c}`, timesNoCity: 'Today’s times', change: 'Change city', next: 'Next prayer', adhan: 'Adhan' },
  ru: { ey: 'Один день', title: 'Один день с Muslims.cc', lead: 'От Фаджра до Иши — свой раздел для каждой части дня.', go: 'Открыть',
    times: (c) => `Время на сегодня: ${c}`, timesNoCity: 'Время на сегодня', change: 'Сменить город', next: 'Следующий намаз', adhan: 'Азан' },
  ar: { ey: 'يوم واحد', title: 'يوم مع Muslims.cc', lead: 'من الفجر إلى العشاء — لكل وقت من اليوم قسمه.', go: 'افتح',
    times: (c) => `مواقيت اليوم في ${c}`, timesNoCity: 'مواقيت اليوم', change: 'غيّر المدينة', next: 'الصلاة التالية', adhan: 'الأذان' },
  tr: { ey: 'Bir gün', title: 'Muslims.cc ile bir gün', lead: 'Sabahtan yatsıya — günün her vakti için bir bölüm.', go: 'Aç',
    times: (c) => `${c} için bugünkü vakitler`, timesNoCity: 'Bugünkü vakitler', change: 'Şehri değiştir', next: 'Sıradaki namaz', adhan: 'Ezan' },
}
export const STEPS = [
  { key: 'fajr', page: 'dhikr', icon: 'dhikr',
    name: { az: 'Sübh', en: 'Fajr', ru: 'Фаджр', ar: 'الفجر', tr: 'Sabah' },
    text: { az: 'Gün sübh namazı ilə açılır — ardınca səhər zikrləri, sayğacla.', en: 'The day opens with Fajr — then the morning adhkar, with a counter.', ru: 'День начинается с Фаджра — затем утренние азкары со счётчиком.', ar: 'يبدأ اليوم بصلاة الفجر — ثم أذكار الصباح مع العدّاد.', tr: 'Gün sabah namazıyla açılır — ardından sayaçla sabah zikirleri.' },
    cta: { az: 'Zikrlər', en: 'Dhikr', ru: 'Зикр', ar: 'الذكر', tr: 'Zikir' } },
  { key: 'dhuhr', page: 'hadith', icon: 'hadith',
    name: { az: 'Zöhr', en: 'Dhuhr', ru: 'Зухр', ar: 'الظهر', tr: 'Öğle' },
    text: { az: 'Günorta fasiləsində bir hədis — mənbəyi və dərəcəsi ilə.', en: 'A hadith in the midday break — with its source and grade.', ru: 'Хадис в обеденный перерыв — с источником и степенью достоверности.', ar: 'حديث في استراحة الظهيرة — مع مصدره ودرجته.', tr: 'Öğle arasında bir hadis — kaynağı ve derecesiyle.' },
    cta: { az: 'Hədislər', en: 'Hadith', ru: 'Хадисы', ar: 'الأحاديث', tr: 'Hadisler' } },
  { key: 'asr', page: 'quran', icon: 'quran',
    name: { az: 'Əsr', en: 'Asr', ru: 'Аср', ar: 'العصر', tr: 'İkindi' },
    text: { az: 'Axşamüstü bir neçə ayə — tərcümə, qiraət və xətm planı.', en: 'A few ayahs in the afternoon — translation, recitation and a khatm plan.', ru: 'Несколько аятов после полудня — перевод, чтение и план хатма.', ar: 'آيات في العصر — ترجمة وتلاوة وخطة ختم.', tr: 'İkindide birkaç ayet — meal, kıraat ve hatim planı.' },
    cta: { az: 'Quran', en: 'Quran', ru: 'Коран', ar: 'القرآن', tr: 'Kur’an' } },
  { key: 'maghrib', page: 'duas', icon: 'duas',
    name: { az: 'Məğrib', en: 'Maghrib', ru: 'Магриб', ar: 'المغرب', tr: 'Akşam' },
    text: { az: 'Gün batır — axşam zikrləri və gündəlik dualar.', en: 'The sun sets — evening adhkar and everyday duas.', ru: 'Солнце садится — вечерние азкары и дуа на каждый день.', ar: 'تغرب الشمس — أذكار المساء وأدعية اليوم.', tr: 'Güneş batar — akşam zikirleri ve günlük dualar.' },
    cta: { az: 'Dualar', en: 'Duas', ru: 'Дуа', ar: 'الأدعية', tr: 'Dualar' } },
  { key: 'isha', page: 'muhasabah', icon: 'muhasabah',
    name: { az: 'İşa', en: 'Isha', ru: 'Иша', ar: 'العشاء', tr: 'Yatsı' },
    text: { az: 'Gecə — günün qısa hesabı (mühasəbə) və yuxudan əvvəlki dualar.', en: 'Night — a short review of the day (muhasabah) and the duas before sleep.', ru: 'Ночь — короткий итог дня (мухасаба) и дуа перед сном.', ar: 'الليل — محاسبة قصيرة لليوم وأدعية النوم.', tr: 'Gece — günün kısa muhasebesi ve uyku öncesi dualar.' },
    cta: { az: 'Mühasəbə', en: 'Muhasabah', ru: 'Мухасаба', ar: 'المحاسبة', tr: 'Muhasebe' } },
]
export const DAY_STEPS = STEPS.map(s => s.key)

/** usePrayerTimes-in prayers siyahısından addımların vaxtı: { fajr: '05:41', … } (saf — test olunur) */
export function stepTimes(prayers) {
  const out = {}
  for (const p of prayers || []) if (DAY_STEPS.includes(p.key) && /^\d{1,2}:\d{2}$/.test(p.adhan || '')) out[p.key] = p.adhan
  return out
}
