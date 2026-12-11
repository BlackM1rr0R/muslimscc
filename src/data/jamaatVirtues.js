// Camaat və cümə namazının fəzilətləri.
// Hədislər — src/data/hadithSnippets.js (hadiths.js-in OLDUĞU KİMİ surəti: hadith-api ərəb mətni +
// HadeethEnc.com tərcüməsi; 2026-12-11 sahibin qərarı). Böyük hədis faylını camaat səhifəsinə yükləməmək üçün.
// Köhnə qeydlər: hadiths.js#35, #1915 (→ 193, eyni kitab + nömrə), #347, #870.
// Cümə günü (Muslim 854) — 2026-12-11-dək öz tərcüməmizlə quotes.js-dən idi; indi saytın hədisi #1037 (hadith-api ərəb
// mətni; HadeethEnc-də tutuşan tərcümə yoxdur → ərəbcə + "lisenziyalı tərcümə yoxdur").
//
// Ayələr (Cümə 62:9, Bəqərə 2:43) burada DEYİL — onlar Quran səhifəsinin istifadə etdiyi
// api.alquran.cloud-dan işləmə zamanı gətirilir; mətn yaddaşdan yazılmır.
import { HADITH_SNIPPETS as S } from './hadithSnippets.js'

export const JAMAAT_VIRTUES = [S[35], S[193]]

export const JUMUA_VIRTUES = [S[1037], S[347], S[870]]

export const VIRTUE_VERSES = [
  { ref: '62:9', topic: 'jumua' },
  { ref: '2:43', topic: 'jamaat' },
]
