// Bayram görünüşünün interfeys yazıları (5 dil) — EidMode, EidCardDialog, EidCardButton, EidHome.
// Dini mətn burada yoxdur: təkbir — src/data/eidTakbir.js, sünnələr — src/data/lessons/eid-prayer.js.
export const EID_T = {
  az: { greet: 'Bayramınız mübarək!', fitr: 'Ramazan bayramı', adha: 'Qurban bayramı', takbir: 'Təkbir', card: 'Təbrik kartı', close: 'Bağla', hide: 'Gizlət' },
  en: { greet: 'Eid Mubarak!', fitr: 'Eid al-Fitr', adha: 'Eid al-Adha', takbir: 'Takbir', card: 'Greeting card', close: 'Close', hide: 'Hide' },
  ru: { greet: 'С праздником!', fitr: 'Ураза-байрам', adha: 'Курбан-байрам', takbir: 'Такбир', card: 'Открытка', close: 'Закрыть', hide: 'Скрыть' },
  ar: { greet: 'عيدكم مبارك!', fitr: 'عيد الفطر', adha: 'عيد الأضحى', takbir: 'التكبير', card: 'بطاقة تهنئة', close: 'إغلاق', hide: 'إخفاء' },
  tr: { greet: 'Bayramınız mübarek olsun!', fitr: 'Ramazan Bayramı', adha: 'Kurban Bayramı', takbir: 'Tekbir', card: 'Tebrik kartı', close: 'Kapat', hide: 'Gizle' },
}

export const EID_T2 = {
  az: { open: 'Təkbir və kart', preview: 'Kartın önizləməsi', palette: 'Rəng', pal: { night: 'Gecə yaşılı', dawn: 'Səhər qumu', ink: 'Mürəkkəb və qızıl' }, from: 'Kimdən (istəyə görə)', fromHint: 'Ad yalnız bu cihazda saxlanılır və heç yerə göndərilmir.', fromLine: (x) => `Kimdən: ${x}` },
  en: { open: 'Takbir & card', preview: 'Card preview', palette: 'Colour', pal: { night: 'Night green', dawn: 'Dawn sand', ink: 'Ink & gold' }, from: 'From (optional)', fromHint: 'The name stays on this device and is never uploaded.', fromLine: (x) => `From: ${x}` },
  ru: { open: 'Такбир и открытка', preview: 'Предпросмотр открытки', palette: 'Цвет', pal: { night: 'Ночной зелёный', dawn: 'Утренний песок', ink: 'Чернила и золото' }, from: 'От кого (необязательно)', fromHint: 'Имя хранится только на этом устройстве и никуда не отправляется.', fromLine: (x) => `От: ${x}` },
  ar: { open: 'التكبير والبطاقة', preview: 'معاينة البطاقة', palette: 'اللون', pal: { night: 'أخضر الليل', dawn: 'رمل الفجر', ink: 'حبر وذهب' }, from: 'من (اختياري)', fromHint: 'يبقى الاسم على هذا الجهاز فقط ولا يُرسَل إلى أي مكان.', fromLine: (x) => `من: ${x}` },
  tr: { open: 'Tekbir ve kart', preview: 'Kart önizlemesi', palette: 'Renk', pal: { night: 'Gece yeşili', dawn: 'Şafak kumu', ink: 'Mürekkep ve altın' }, from: 'Kimden (isteğe bağlı)', fromHint: 'İsim yalnızca bu cihazda kalır, hiçbir yere gönderilmez.', fromLine: (x) => `Kimden: ${x}` },
}

// Ana səhifə kartı: bayram namazı dərsinə keçid (yazı — Ramazan bələdçisindəki keçidlə eyni)
export const EID_LESSON = {
  az: 'Bayram namazı necə qılınır — dərs',
  en: 'How to pray the Eid prayer — lesson',
  ru: 'Как совершать праздничную молитву — урок',
  ar: 'كيفية صلاة العيد — درس',
  tr: 'Bayram namazı nasıl kılınır — ders',
}
