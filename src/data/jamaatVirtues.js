// Camaat və cümə namazının fəzilətləri.
// Hədislər — src/data/hadithSnippets.js (hadiths.js-in OLDUĞU KİMİ surəti: hadith-api ərəb mətni +
// HadeethEnc.com tərcüməsi; 2026-12-11 sahibin qərarı). Böyük hədis faylını camaat səhifəsinə yükləməmək üçün.
// Köhnə qeydlər: hadiths.js#35, #1915 (→ 193, eyni kitab + nömrə), #347, #870.
// quotes.js[353] — sitat bazasından (src/data/quotes.js), olduğu kimi.
//
// Ayələr (Cümə 62:9, Bəqərə 2:43) burada DEYİL — onlar Quran səhifəsinin istifadə etdiyi
// api.alquran.cloud-dan işləmə zamanı gətirilir; mətn yaddaşdan yazılmır.
import { HADITH_SNIPPETS as S } from './hadithSnippets.js'

export const JAMAAT_VIRTUES = [S[35], S[193]]

export const JUMUA_VIRTUES = [
  {
    "ref": "quotes.js[353]",
    "source": "Muslim 854",
    "ar": "خَيْرُ يَوْمٍ طَلَعَتْ فِيهِ الشَّمْسُ يَوْمُ الْجُمُعَةِ",
    "text": {
      "az": "Günəşin doğduğu ən xeyirli gün Cümə günüdür",
      "en": "The best day on which the sun rises is Friday",
      "ru": "Лучший день, в который восходит солнце, — пятница",
      "tr": "Güneşin doğduğu en hayırlı gün Cuma günüdür"
    }
  },
  S[347],
  S[870],
]

export const VIRTUE_VERSES = [
  { ref: '62:9', topic: 'jumua' },
  { ref: '2:43', topic: 'jamaat' },
]
