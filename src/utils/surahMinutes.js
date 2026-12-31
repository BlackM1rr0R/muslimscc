// ═══════════════════════════════════════════════════════
// «Neçə dəqiqəniz var?» — surənin TƏXMİNİ oxu müddəti (/quran siyahısının süzgəci)
//
// Əsas: surənin həqiqi söz sayı (data/ayahWords — Tanzil mətni) ÷ sakit oxu sürəti, dəqiqədə 50 söz.
// Sürət fərziyyədir (hər kəsin oxusu başqadır) — ekranda sürət yazılır və «təxmini» deyilir.
// Müddət yuxarı yuvarlaqlaşdırılır: «5 dəqiqə» seçiləndə yalnız 250 sözədək surələr görünür.
// Tənbəl chunk: 6236 rəqəm yalnız istifadəçi vaxt seçəndə yüklənir. tests/unit/surah-minutes.test.js
// ═══════════════════════════════════════════════════════
import { surahWords } from './quranMosaic'
import { WORDS_PER_MIN } from './readingPace'

const WORDS = Array.from({ length: 114 }, (_, i) => surahWords(i + 1))

/** Surənin təxmini müddəti, dəqiqə (ən azı 1) */
export const surahMinutes = (n) => Math.ceil(WORDS[n - 1] / WORDS_PER_MIN)

/** Verilən dəqiqəyə sığan surələr: Map(surə → dəqiqə), vaxta ən yaxın (ən uzun) əvvəl */
export function surahsWithin(minutes) {
  return new Map(WORDS.map((w, i) => [i + 1, w])
    .filter(([, w]) => w <= minutes * WORDS_PER_MIN)
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map(([n]) => [n, surahMinutes(n)]))
}
