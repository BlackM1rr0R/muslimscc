// "Davam et" yazıları və element → { title, sub } (ContinueCard, ResumeStrip, AccountPage ortaq istifadə edir).
// Saf modul (React yoxdur, CSS yoxdur) — üzən "Davam et" zolağı ContinueCard-ın CSS-ini yükləməsin.
export const CONT_TXT = {
  az: {
    ey: 'Davam et', title: 'Qaldığınız yerdən', sub: 'Son oxuduğunuz və öyrəndiyiniz yerlər — bir toxunuşla davam edin.',
    synced: 'Hesabınızla sinxronlanır', empty: 'Hələ tərəqqi yoxdur — Quran, hədis və ya dərs açın, qaldığınız yer burada görünəcək.',
    quran: 'Quran', surah: (n) => `Surə ${n}`, ayah: (n) => `ayə ${n}`, mushaf: 'Mushaf', page: (n) => `Səhifə ${n}`,
    hadith: 'Hədis', hadithN: (n) => `Hədis ${n}`,
    arabic: 'Ərəb dili kursu', arabicDone: (n) => `Tamamlanan dərs: ${n}`, arabicGo: 'Dərsə davam edin',
    lesson: 'Dərs', lessonRead: (n) => `Oxunan dərs: ${n}`,
    hifz: 'Hifz', hifzSub: (m, p) => `Əzbər: ${m} surə · davam edir: ${p}`,
    hajj: 'Həcc bələdçisi', umrah: 'Ümrə bələdçisi', step: (n) => `Addım ${n}`,
    story: 'Hekayə kitabları', dhikr: 'Zikr', dhikrCount: (n) => `Sayğac: ${n}`,
    book: 'Kitab', bookReading: 'Oxuyuram',
  },
  en: {
    ey: 'Continue', title: 'Pick up where you left off', sub: 'The places you last read and studied — continue with one tap.',
    synced: 'Synced with your account', empty: 'No progress yet — open the Quran, a hadith or a lesson and your place will show up here.',
    quran: 'Quran', surah: (n) => `Surah ${n}`, ayah: (n) => `verse ${n}`, mushaf: 'Mushaf', page: (n) => `Page ${n}`,
    hadith: 'Hadith', hadithN: (n) => `Hadith ${n}`,
    arabic: 'Arabic course', arabicDone: (n) => `Lessons completed: ${n}`, arabicGo: 'Continue the lesson',
    lesson: 'Lesson', lessonRead: (n) => `Lessons read: ${n}`,
    hifz: 'Hifz', hifzSub: (m, p) => `Memorized: ${m} surahs · in progress: ${p}`,
    hajj: 'Hajj guide', umrah: 'Umrah guide', step: (n) => `Step ${n}`,
    story: 'Story books', dhikr: 'Dhikr', dhikrCount: (n) => `Counter: ${n}`,
    book: 'Book', bookReading: 'Reading',
  },
  ru: {
    ey: 'Продолжить', title: 'С того же места', sub: 'Места, где вы читали и учились в последний раз, — продолжайте одним касанием.',
    synced: 'Синхронизируется с аккаунтом', empty: 'Пока нет прогресса — откройте Коран, хадис или урок, и ваше место появится здесь.',
    quran: 'Коран', surah: (n) => `Сура ${n}`, ayah: (n) => `аят ${n}`, mushaf: 'Мусхаф', page: (n) => `Страница ${n}`,
    hadith: 'Хадис', hadithN: (n) => `Хадис ${n}`,
    arabic: 'Курс арабского', arabicDone: (n) => `Пройдено уроков: ${n}`, arabicGo: 'Продолжить урок',
    lesson: 'Урок', lessonRead: (n) => `Прочитано уроков: ${n}`,
    hifz: 'Хифз', hifzSub: (m, p) => `Выучено сур: ${m} · в процессе: ${p}`,
    hajj: 'Руководство по хаджу', umrah: 'Руководство по умре', step: (n) => `Шаг ${n}`,
    story: 'Книги историй', dhikr: 'Зикр', dhikrCount: (n) => `Счётчик: ${n}`,
    book: 'Книга', bookReading: 'Читаю',
  },
  tr: {
    ey: 'Devam et', title: 'Kaldığınız yerden', sub: 'En son okuduğunuz ve öğrendiğiniz yerler — tek dokunuşla devam edin.',
    synced: 'Hesabınızla eşitleniyor', empty: 'Henüz ilerleme yok — Kur’an, hadis veya bir ders açın, kaldığınız yer burada görünecek.',
    quran: 'Kur’an', surah: (n) => `Sure ${n}`, ayah: (n) => `ayet ${n}`, mushaf: 'Mushaf', page: (n) => `Sayfa ${n}`,
    hadith: 'Hadis', hadithN: (n) => `Hadis ${n}`,
    arabic: 'Arapça kursu', arabicDone: (n) => `Tamamlanan ders: ${n}`, arabicGo: 'Derse devam edin',
    lesson: 'Ders', lessonRead: (n) => `Okunan ders: ${n}`,
    hifz: 'Hıfz', hifzSub: (m, p) => `Ezber: ${m} sure · devam eden: ${p}`,
    hajj: 'Hac rehberi', umrah: 'Umre rehberi', step: (n) => `Adım ${n}`,
    story: 'Hikâye kitapları', dhikr: 'Zikir', dhikrCount: (n) => `Sayaç: ${n}`,
    book: 'Kitap', bookReading: 'Okuyorum',
  },
  ar: {
    ey: 'تابِع', title: 'من حيث توقفت', sub: 'آخر ما قرأته وتعلّمته — تابع بلمسة واحدة.',
    synced: 'متزامن مع حسابك', empty: 'لا يوجد تقدّم بعد — افتح القرآن أو حديثًا أو درسًا وسيظهر موضع توقفك هنا.',
    quran: 'القرآن', surah: (n) => `السورة ${n}`, ayah: (n) => `الآية ${n}`, mushaf: 'المصحف', page: (n) => `الصفحة ${n}`,
    hadith: 'الحديث', hadithN: (n) => `الحديث ${n}`,
    arabic: 'دورة العربية', arabicDone: (n) => `الدروس المكتملة: ${n}`, arabicGo: 'تابع الدرس',
    lesson: 'الدرس', lessonRead: (n) => `الدروس المقروءة: ${n}`,
    hifz: 'الحفظ', hifzSub: (m, p) => `محفوظ: ${m} سورة · قيد الحفظ: ${p}`,
    hajj: 'دليل الحج', umrah: 'دليل العمرة', step: (n) => `الخطوة ${n}`,
    story: 'كتب القصص', dhikr: 'الذكر', dhikrCount: (n) => `العدّاد: ${n}`,
    book: 'كتاب', bookReading: 'أقرؤه',
  },
}

/** Element → { title, sub } (yazılar cari dildə) */
export function describe(it, l, lang, books) {
  const v = it.vars
  switch (it.key) {
    case 'quran': return { title: `${l.quran} · ${v.name || l.surah(v.surah)}`, sub: v.ayah ? l.ayah(v.ayah) : l.surah(v.surah) }
    case 'mushaf': return { title: l.mushaf, sub: l.page(v.page) }
    case 'hadith': {
      if (v.book) {
        const b = books?.find((x) => x.key === v.book)
        const name = b ? (b.name?.[lang] || b.name?.en || '') : ''
        return { title: name ? `${l.hadith} · ${name}` : l.hadith, sub: l.hadithN(v.n) }
      }
      return { title: l.hadith, sub: v.id ? l.hadithN(v.id) : '' }
    }
    case 'arabic': return { title: l.arabic, sub: v.done ? l.arabicDone(v.done) : l.arabicGo }
    case 'lesson': return { title: l.lesson, sub: l.lessonRead(v.read) }
    case 'hifz': return { title: l.hifz, sub: l.hifzSub(v.memorized, v.inProgress) }
    case 'hajj': return { title: v.mode === 'umrah' ? l.umrah : l.hajj, sub: l.step(v.step) }
    case 'story': return { title: l.story, sub: l.page(v.page) }
    case 'dhikr': return { title: l.dhikr, sub: l.dhikrCount(v.count) }
    case 'book': return { title: v.title ? `${l.book} · ${v.title}` : l.book, sub: v.page ? l.page(v.page) : l.bookReading }
    default: return { title: '', sub: '' }
  }
}
