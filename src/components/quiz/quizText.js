// ═══════════════════════════════════════════════════════
// "Canlı kviz" (/live-quiz) və "Dostuna göndər" (/quiz#f=…) yazıları — 5 dil, əlavə dillər uiText lüğəti ilə
// ═══════════════════════════════════════════════════════
import { pickUi } from '../../utils/uiText'

export const LQ = {
  az: {
    eyebrow: 'Sinif üçün', title: 'Canlı kviz',
    lead: 'Müəllim otaq açır, şagirdlər telefondan qoşulur və hamı eyni suala birlikdə cavab verir.',
    joinTitle: 'Kvizə qoşul', code: 'Otağın 6 rəqəmli kodu', join: 'Qoşul', joining: 'Qoşulur…',
    joinNote: 'Hesab və ad lazım deyil. Cavablarınızı yalnız siz görürsünüz; müəllim hər variantı neçə nəfərin seçdiyini görür.',
    teachTitle: 'Müəllim üçün', topic: 'Mövzu', mixed: 'Qarışıq', count: 'Sual sayı', create: 'Otaq aç', creating: 'Açılır…',
    signIn: 'Otaq açmaq üçün hesabınıza daxil olun. Şagirdlərə hesab lazım deyil.', signInBtn: 'Daxil ol',
    openRooms: 'Açıq otağınız', roomN: (c) => `Kod: ${c}`, back: 'Otağa qayıt',
    privacy: 'Reytinq və ad yoxdur. Otaq yalnız serverin yaddaşındadır; bağlananda, 1 saat fəaliyyət olmayanda və ya 4 saatdan sonra silinir. Ən çox 60 şagird.',
    shareTitle: 'Şagirdləri dəvət edin', link: 'Qoşulma keçidi', copy: 'Keçidi kopyala', copied: 'Kopyalandı', share: 'Paylaş', qr: 'Qoşulma keçidinin QR kodu',
    joined: (n) => `${n} şagird qoşulub`, start: 'Başla', waitStart: 'Qoşuldunuz. Müəllim kvizi başlayanda sual burada görünəcək.',
    qOf: (i, n) => `Sual ${i} / ${n}`, answered: (n, m) => `Cavab verən: ${n} / ${m}`, reveal: 'Cavabı göstər', next: 'Növbəti sual', finish: 'Kvizi bitir',
    chosen: 'Cavabınız göndərildi. Müəllim cavabı göstərənə qədər dəyişə bilərsiniz.', choose: 'Bir cavab seçin.',
    right: 'Düzgün cavab verdiniz.', wrong: 'Bu dəfə düz olmadı. Düzgün cavab işarələnib.', none: 'Bu suala cavab vermədiniz. Düzgün cavab işarələnib.',
    waitNext: 'Müəllimin növbəti addımını gözləyin.', correct: 'Düzgün cavab', yours: 'Sizin cavabınız', noAnswer: 'Cavab verilməyib', people: (n) => `${n} nəfər`,
    doneHost: 'Kviz bitdi. Hər variantı neçə nəfər seçib:', doneStudent: 'Kviz bitdi. Cavablarınızı yalnız siz görürsünüz.', closedStudent: 'Müəllim otağı bağlayıb. Cavablarınız yalnız bu ekrandadır.',
    closed: 'Otaq bağlanıb', closedLead: 'Müəllim otağı bağlayıb və ya vaxtı bitib.', closeRoom: 'Otağı bağla', closeAsk: 'Otaq hamı üçün bağlansın?', yes: 'Bəli, bağla', cancel: 'Ləğv et', leave: 'Çıx', home: 'Əvvələ qayıt',
    connecting: 'Qoşulur…', retry: 'Bağlantı kəsildi, yenidən qoşulur…', source: 'Mənbə', missing: 'Bu sual sizin versiyada yoxdur. Səhifəni yeniləyin.',
    err: { code: 'Bu kodla açıq otaq yoxdur. Kodu yoxlayın.', short: 'Kod 6 rəqəmdən ibarətdir.', full: 'Otaq doludur (ən çox 60 şagird).', rate: 'Çox cəhd oldu. Bir az gözləyin.', net: 'Şəbəkə xətası. Yenidən cəhd edin.', late: 'Bu suala cavab vermək üçün gecikdiniz.', other: 'Alınmadı. Yenidən cəhd edin.' },
  },
  en: {
    eyebrow: 'For a class', title: 'Live quiz',
    lead: 'A teacher opens a room, students join from their phones, and everyone answers the same question together.',
    joinTitle: 'Join a quiz', code: 'The room’s 6-digit code', join: 'Join', joining: 'Joining…',
    joinNote: 'No account and no name needed. Only you see your answers; the teacher sees how many people chose each option.',
    teachTitle: 'For the teacher', topic: 'Topic', mixed: 'Mixed', count: 'Number of questions', create: 'Open a room', creating: 'Opening…',
    signIn: 'Sign in to open a room. Students do not need an account.', signInBtn: 'Sign in',
    openRooms: 'Your open room', roomN: (c) => `Code: ${c}`, back: 'Back to the room',
    privacy: 'No rankings and no names. The room exists only in the server’s memory; it is deleted when closed, after 1 hour without activity or after 4 hours. Up to 60 students.',
    shareTitle: 'Invite the students', link: 'Join link', copy: 'Copy link', copied: 'Copied', share: 'Share', qr: 'QR code of the join link',
    joined: (n) => (n === 1 ? '1 student joined' : `${n} students joined`), start: 'Start', waitStart: 'You are in. The question will appear here when the teacher starts.',
    qOf: (i, n) => `Question ${i} of ${n}`, answered: (n, m) => `Answered: ${n} of ${m}`, reveal: 'Show the answer', next: 'Next question', finish: 'Finish the quiz',
    chosen: 'Your answer was sent. You can change it until the teacher shows the answer.', choose: 'Choose one answer.',
    right: 'Your answer is correct.', wrong: 'Not this time. The correct answer is marked.', none: 'You did not answer this one. The correct answer is marked.',
    waitNext: 'Wait for the teacher’s next step.', correct: 'Correct answer', yours: 'Your answer', noAnswer: 'No answer', people: (n) => (n === 1 ? '1 person' : `${n} people`),
    doneHost: 'The quiz is over. How many chose each option:', doneStudent: 'The quiz is over. Only you see your answers.', closedStudent: 'The teacher closed the room. Your answers are only on this screen.',
    closed: 'The room is closed', closedLead: 'The teacher closed it or its time ran out.', closeRoom: 'Close the room', closeAsk: 'Close the room for everyone?', yes: 'Yes, close', cancel: 'Cancel', leave: 'Leave', home: 'Back to the start',
    connecting: 'Connecting…', retry: 'Connection lost, reconnecting…', source: 'Source', missing: 'This question is not in your version. Please reload the page.',
    err: { code: 'There is no open room with this code. Please check it.', short: 'The code has 6 digits.', full: 'The room is full (60 students at most).', rate: 'Too many attempts. Please wait a little.', net: 'Network error. Please try again.', late: 'It is too late to answer this question.', other: 'That did not work. Please try again.' },
  },
  ru: {
    eyebrow: 'Для класса', title: 'Живая викторина',
    lead: 'Учитель открывает комнату, ученики заходят с телефонов, и все вместе отвечают на один и тот же вопрос.',
    joinTitle: 'Войти в викторину', code: '6-значный код комнаты', join: 'Войти', joining: 'Подключение…',
    joinNote: 'Ни аккаунт, ни имя не нужны. Свои ответы видите только вы; учитель видит, сколько человек выбрали каждый вариант.',
    teachTitle: 'Для учителя', topic: 'Тема', mixed: 'Все темы', count: 'Число вопросов', create: 'Открыть комнату', creating: 'Открываем…',
    signIn: 'Чтобы открыть комнату, войдите в аккаунт. Ученикам аккаунт не нужен.', signInBtn: 'Войти',
    openRooms: 'Ваша открытая комната', roomN: (c) => `Код: ${c}`, back: 'Вернуться в комнату',
    privacy: 'Без рейтингов и имён. Комната существует только в памяти сервера; она удаляется при закрытии, через 1 час без действий или через 4 часа. До 60 учеников.',
    shareTitle: 'Пригласите учеников', link: 'Ссылка для входа', copy: 'Скопировать ссылку', copied: 'Скопировано', share: 'Поделиться', qr: 'QR-код ссылки для входа',
    joined: (n) => `Учеников подключилось: ${n}`, start: 'Начать', waitStart: 'Вы вошли. Вопрос появится здесь, когда учитель начнёт.',
    qOf: (i, n) => `Вопрос ${i} из ${n}`, answered: (n, m) => `Ответили: ${n} из ${m}`, reveal: 'Показать ответ', next: 'Следующий вопрос', finish: 'Завершить викторину',
    chosen: 'Ответ отправлен. Его можно изменить, пока учитель не показал правильный.', choose: 'Выберите один ответ.',
    right: 'Вы ответили верно.', wrong: 'На этот раз неверно. Правильный ответ отмечен.', none: 'Вы не ответили на этот вопрос. Правильный ответ отмечен.',
    waitNext: 'Подождите следующего шага учителя.', correct: 'Правильный ответ', yours: 'Ваш ответ', noAnswer: 'Нет ответа', people: (n) => `Выбрали: ${n}`,
    doneHost: 'Викторина окончена. Сколько человек выбрали каждый вариант:', doneStudent: 'Викторина окончена. Свои ответы видите только вы.', closedStudent: 'Учитель закрыл комнату. Ваши ответы остались только на этом экране.',
    closed: 'Комната закрыта', closedLead: 'Учитель закрыл её, или истекло время.', closeRoom: 'Закрыть комнату', closeAsk: 'Закрыть комнату для всех?', yes: 'Да, закрыть', cancel: 'Отмена', leave: 'Выйти', home: 'В начало',
    connecting: 'Подключение…', retry: 'Связь прервалась, подключаемся снова…', source: 'Источник', missing: 'Этого вопроса нет в вашей версии. Обновите страницу.',
    err: { code: 'Открытой комнаты с таким кодом нет. Проверьте код.', short: 'Код состоит из 6 цифр.', full: 'Комната заполнена (не более 60 учеников).', rate: 'Слишком много попыток. Немного подождите.', net: 'Ошибка сети. Попробуйте ещё раз.', late: 'Отвечать на этот вопрос уже поздно.', other: 'Не получилось. Попробуйте ещё раз.' },
  },
  tr: {
    eyebrow: 'Sınıf için', title: 'Canlı bilgi yarışması',
    lead: 'Öğretmen oda açar, öğrenciler telefondan katılır ve herkes aynı soruyu birlikte yanıtlar.',
    joinTitle: 'Yarışmaya katıl', code: 'Odanın 6 haneli kodu', join: 'Katıl', joining: 'Bağlanıyor…',
    joinNote: 'Hesap ve isim gerekmez. Cevaplarınızı yalnızca siz görürsünüz; öğretmen her seçeneği kaç kişinin seçtiğini görür.',
    teachTitle: 'Öğretmen için', topic: 'Konu', mixed: 'Karışık', count: 'Soru sayısı', create: 'Oda aç', creating: 'Açılıyor…',
    signIn: 'Oda açmak için giriş yapın. Öğrencilere hesap gerekmez.', signInBtn: 'Giriş yap',
    openRooms: 'Açık odanız', roomN: (c) => `Kod: ${c}`, back: 'Odaya dön',
    privacy: 'Sıralama ve isim yok. Oda yalnızca sunucunun belleğindedir; kapatılınca, 1 saat hareketsizlikte veya 4 saat sonra silinir. En fazla 60 öğrenci.',
    shareTitle: 'Öğrencileri davet edin', link: 'Katılım bağlantısı', copy: 'Bağlantıyı kopyala', copied: 'Kopyalandı', share: 'Paylaş', qr: 'Katılım bağlantısının QR kodu',
    joined: (n) => `${n} öğrenci katıldı`, start: 'Başlat', waitStart: 'Katıldınız. Öğretmen başlatınca soru burada görünecek.',
    qOf: (i, n) => `Soru ${i} / ${n}`, answered: (n, m) => `Cevaplayan: ${n} / ${m}`, reveal: 'Cevabı göster', next: 'Sonraki soru', finish: 'Yarışmayı bitir',
    chosen: 'Cevabınız gönderildi. Öğretmen cevabı gösterene kadar değiştirebilirsiniz.', choose: 'Bir cevap seçin.',
    right: 'Doğru cevap verdiniz.', wrong: 'Bu sefer olmadı. Doğru cevap işaretlendi.', none: 'Bu soruyu yanıtlamadınız. Doğru cevap işaretlendi.',
    waitNext: 'Öğretmenin sonraki adımını bekleyin.', correct: 'Doğru cevap', yours: 'Sizin cevabınız', noAnswer: 'Cevap yok', people: (n) => `${n} kişi`,
    doneHost: 'Yarışma bitti. Her seçeneği kaç kişi seçti:', doneStudent: 'Yarışma bitti. Cevaplarınızı yalnızca siz görürsünüz.', closedStudent: 'Öğretmen odayı kapattı. Cevaplarınız yalnızca bu ekranda.',
    closed: 'Oda kapandı', closedLead: 'Öğretmen odayı kapattı veya süresi doldu.', closeRoom: 'Odayı kapat', closeAsk: 'Oda herkes için kapatılsın mı?', yes: 'Evet, kapat', cancel: 'Vazgeç', leave: 'Çık', home: 'Başa dön',
    connecting: 'Bağlanıyor…', retry: 'Bağlantı koptu, yeniden bağlanıyor…', source: 'Kaynak', missing: 'Bu soru sizin sürümünüzde yok. Sayfayı yenileyin.',
    err: { code: 'Bu kodla açık oda yok. Kodu kontrol edin.', short: 'Kod 6 rakamdan oluşur.', full: 'Oda dolu (en fazla 60 öğrenci).', rate: 'Çok fazla deneme oldu. Biraz bekleyin.', net: 'Ağ hatası. Tekrar deneyin.', late: 'Bu soruyu yanıtlamak için geç kaldınız.', other: 'Olmadı. Tekrar deneyin.' },
  },
  ar: {
    eyebrow: 'للصف', title: 'اختبار مباشر',
    lead: 'يفتح المعلّم غرفة، وينضم الطلاب من هواتفهم، ويجيب الجميع عن السؤال نفسه معًا.',
    joinTitle: 'انضم إلى الاختبار', code: 'رمز الغرفة المكوّن من 6 أرقام', join: 'انضم', joining: 'جارٍ الانضمام…',
    joinNote: 'لا حاجة إلى حساب ولا إلى اسم. لا يرى إجاباتك أحد سواك، ويرى المعلّم عدد من اختار كل إجابة.',
    teachTitle: 'للمعلّم', topic: 'الموضوع', mixed: 'متنوع', count: 'عدد الأسئلة', create: 'افتح غرفة', creating: 'جارٍ الفتح…',
    signIn: 'سجّل الدخول لتفتح غرفة. لا يحتاج الطلاب إلى حساب.', signInBtn: 'تسجيل الدخول',
    openRooms: 'غرفتك المفتوحة', roomN: (c) => `الرمز: ${c}`, back: 'العودة إلى الغرفة',
    privacy: 'لا ترتيب ولا أسماء. الغرفة في ذاكرة الخادم فقط، وتُحذف عند إغلاقها أو بعد ساعة بلا نشاط أو بعد 4 ساعات. حتى 60 طالبًا.',
    shareTitle: 'ادعُ الطلاب', link: 'رابط الانضمام', copy: 'انسخ الرابط', copied: 'تم النسخ', share: 'مشاركة', qr: 'رمز QR لرابط الانضمام',
    joined: (n) => `عدد الطلاب المنضمين: ${n}`, start: 'ابدأ', waitStart: 'لقد انضممت. سيظهر السؤال هنا عندما يبدأ المعلّم.',
    qOf: (i, n) => `السؤال ${i} من ${n}`, answered: (n, m) => `أجاب: ${n} من ${m}`, reveal: 'أظهر الإجابة', next: 'السؤال التالي', finish: 'إنهاء الاختبار',
    chosen: 'أُرسلت إجابتك. يمكنك تغييرها حتى يُظهر المعلّم الإجابة.', choose: 'اختر إجابة واحدة.',
    right: 'إجابتك صحيحة.', wrong: 'لم تُصب هذه المرة. الإجابة الصحيحة محددة.', none: 'لم تجب عن هذا السؤال. الإجابة الصحيحة محددة.',
    waitNext: 'انتظر خطوة المعلّم التالية.', correct: 'الإجابة الصحيحة', yours: 'إجابتك', noAnswer: 'بلا إجابة', people: (n) => `العدد: ${n}`,
    doneHost: 'انتهى الاختبار. عدد من اختار كل إجابة:', doneStudent: 'انتهى الاختبار. لا يرى إجاباتك أحد سواك.', closedStudent: 'أغلق المعلّم الغرفة. إجاباتك على هذه الشاشة فقط.',
    closed: 'أُغلقت الغرفة', closedLead: 'أغلقها المعلّم أو انتهى وقتها.', closeRoom: 'أغلق الغرفة', closeAsk: 'هل تُغلق الغرفة للجميع؟', yes: 'نعم، أغلقها', cancel: 'إلغاء', leave: 'خروج', home: 'العودة إلى البداية',
    connecting: 'جارٍ الاتصال…', retry: 'انقطع الاتصال، جارٍ إعادة الاتصال…', source: 'المصدر', missing: 'هذا السؤال غير موجود في نسختك. حدّث الصفحة.',
    err: { code: 'لا توجد غرفة مفتوحة بهذا الرمز. تحقّق منه.', short: 'يتكوّن الرمز من 6 أرقام.', full: 'الغرفة ممتلئة (60 طالبًا كحد أقصى).', rate: 'محاولات كثيرة. انتظر قليلًا.', net: 'خطأ في الشبكة. حاول مجددًا.', late: 'فات وقت الإجابة عن هذا السؤال.', other: 'لم ينجح ذلك. حاول مجددًا.' },
  },
}

/** Server xətası → yazı */
export function lqError(e, t) {
  if (e?.status === 429) return t.err.rate
  if (e?.code === 'bad_code' || e?.code === 'not_found') return t.err.code
  if (e?.code === 'room_full') return t.err.full
  if (e?.code === 'wrong_phase') return t.err.late
  return e instanceof TypeError ? t.err.net : t.err.other
}

export const FQ = {
  az: {
    share: 'Eyni sualları dostuna göndər', shareNote: 'Keçiddə yalnız suallar var; nəticəniz göndərilmir. Serverdə heç nə saxlanılmır.', link: 'Dost üçün keçid', copy: 'Keçidi kopyala', copied: 'Kopyalandı', send: 'Göndər',
    name: 'Dostun sualları', introTitle: (n) => (n === 1 ? 'Dostunuz sizə 1 sual göndərib' : `Dostunuz sizə ${n} sual göndərib`), intro: 'Eyni suallara siz də cavab verin. Nəticənizi yalnız siz görürsünüz; istəsəniz, sonda cavablarınızı dostunuza geri göndərə bilərsiniz.', start: 'Başla',
    reply: 'Cavablarımı dostuma göndər', replyNote: 'Dostunuz cavablarınızı yalnız siz bu keçidi göndərsəniz görəcək.', replyLink: 'Cavablarınızın keçidi',
    cmpTitle: 'Cavablarınız yan-yana', cmpLead: 'Dostunuz cavablarını sizinlə bölüşdü.', cmpAlone: 'Bu cihazda sizin cavablarınız tapılmadı, ona görə yalnız dostunuzun cavabları göstərilir.', you: 'Siz', friend: 'Dostunuz',
    right: 'düz', wrong: 'səhv', answer: 'Düzgün cavab', all: 'Bütün mövzular', broken: 'Bu keçid natamamdır və ya suallar artıq dəyişib. Dostunuzdan yeni keçid istəyin.',
    live: 'Sinif üçün canlı kviz', liveText: 'Müəllim otaq açır, hamı telefondan eyni suala cavab verir',
  },
  en: {
    share: 'Send the same questions to a friend', shareNote: 'The link holds only the questions; your result is not sent. Nothing is stored on the server.', link: 'Link for your friend', copy: 'Copy link', copied: 'Copied', send: 'Send',
    name: 'Questions from a friend', introTitle: (n) => (n === 1 ? 'A friend sent you 1 question' : `A friend sent you ${n} questions`), intro: 'Answer the same questions yourself. Only you see your result; if you wish, you can send your answers back at the end.', start: 'Start',
    reply: 'Send my answers to my friend', replyNote: 'Your friend sees your answers only if you send this link.', replyLink: 'Link with your answers',
    cmpTitle: 'Your answers side by side', cmpLead: 'Your friend shared their answers with you.', cmpAlone: 'Your own answers were not found on this device, so only your friend’s answers are shown.', you: 'You', friend: 'Your friend',
    right: 'correct', wrong: 'wrong', answer: 'Correct answer', all: 'All topics', broken: 'This link is incomplete or the questions have changed. Ask your friend for a new one.',
    live: 'Live quiz for a class', liveText: 'A teacher opens a room and everyone answers the same question by phone',
  },
  ru: {
    share: 'Отправить те же вопросы другу', shareNote: 'В ссылке только вопросы; ваш результат не отправляется. На сервере ничего не хранится.', link: 'Ссылка для друга', copy: 'Скопировать ссылку', copied: 'Скопировано', send: 'Отправить',
    name: 'Вопросы от друга', introTitle: (n) => `Друг прислал вам вопросы: ${n}`, intro: 'Ответьте на те же вопросы. Свой результат видите только вы; в конце вы можете по желанию отправить свои ответы другу.', start: 'Начать',
    reply: 'Отправить мои ответы другу', replyNote: 'Друг увидит ваши ответы, только если вы отправите эту ссылку.', replyLink: 'Ссылка с вашими ответами',
    cmpTitle: 'Ваши ответы рядом', cmpLead: 'Друг поделился с вами своими ответами.', cmpAlone: 'На этом устройстве ваших ответов нет, поэтому показаны только ответы друга.', you: 'Вы', friend: 'Друг',
    right: 'верно', wrong: 'неверно', answer: 'Правильный ответ', all: 'Все темы', broken: 'Ссылка неполная, или вопросы изменились. Попросите у друга новую.',
    live: 'Живая викторина для класса', liveText: 'Учитель открывает комнату, и все отвечают на один вопрос с телефона',
  },
  tr: {
    share: 'Aynı soruları arkadaşına gönder', shareNote: 'Bağlantıda yalnızca sorular var; sonucunuz gönderilmez. Sunucuda hiçbir şey saklanmaz.', link: 'Arkadaşınız için bağlantı', copy: 'Bağlantıyı kopyala', copied: 'Kopyalandı', send: 'Gönder',
    name: 'Arkadaşın soruları', introTitle: (n) => `Arkadaşınız size ${n} soru gönderdi`, intro: 'Aynı soruları siz de yanıtlayın. Sonucunuzu yalnızca siz görürsünüz; isterseniz sonunda cevaplarınızı arkadaşınıza gönderebilirsiniz.', start: 'Başla',
    reply: 'Cevaplarımı arkadaşıma gönder', replyNote: 'Arkadaşınız cevaplarınızı yalnızca bu bağlantıyı gönderirseniz görür.', replyLink: 'Cevaplarınızın bağlantısı',
    cmpTitle: 'Cevaplarınız yan yana', cmpLead: 'Arkadaşınız cevaplarını sizinle paylaştı.', cmpAlone: 'Bu cihazda sizin cevaplarınız bulunamadı; yalnızca arkadaşınızın cevapları gösteriliyor.', you: 'Siz', friend: 'Arkadaşınız',
    right: 'doğru', wrong: 'yanlış', answer: 'Doğru cevap', all: 'Bütün konular', broken: 'Bağlantı eksik veya sorular değişmiş. Arkadaşınızdan yeni bir bağlantı isteyin.',
    live: 'Sınıf için canlı bilgi yarışması', liveText: 'Öğretmen oda açar, herkes aynı soruyu telefondan yanıtlar',
  },
  ar: {
    share: 'أرسل الأسئلة نفسها إلى صديق', shareNote: 'في الرابط الأسئلة فقط، ولا تُرسل نتيجتك. لا يُحفظ شيء على الخادم.', link: 'رابط لصديقك', copy: 'انسخ الرابط', copied: 'تم النسخ', send: 'إرسال',
    name: 'أسئلة من صديق', introTitle: (n) => `أرسل إليك صديقك أسئلة، عددها: ${n}`, intro: 'أجب أنت أيضًا عن الأسئلة نفسها. لا يرى نتيجتك أحد سواك، ويمكنك في النهاية إن شئت أن ترسل إجاباتك إلى صديقك.', start: 'ابدأ',
    reply: 'أرسل إجاباتي إلى صديقي', replyNote: 'لن يرى صديقك إجاباتك إلا إذا أرسلت هذا الرابط.', replyLink: 'رابط إجاباتك',
    cmpTitle: 'إجاباتكما جنبًا إلى جنب', cmpLead: 'شاركك صديقك إجاباته.', cmpAlone: 'لم نجد إجاباتك على هذا الجهاز، لذلك تظهر إجابات صديقك فقط.', you: 'أنت', friend: 'صديقك',
    right: 'صحيح', wrong: 'خطأ', answer: 'الإجابة الصحيحة', all: 'كل الموضوعات', broken: 'الرابط ناقص أو تغيّرت الأسئلة. اطلب من صديقك رابطًا جديدًا.',
    live: 'اختبار مباشر للصف', liveText: 'يفتح المعلّم غرفة ويجيب الجميع عن السؤال نفسه من هواتفهم',
  },
}

/** Sual / variant mətni cari dildə (rəqəm variantlar sətirdir) */
export const optText = (v, lang) => (typeof v === 'string' ? v : pickUi(v, lang, 'en') || '')
