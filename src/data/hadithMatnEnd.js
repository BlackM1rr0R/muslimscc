// ═══════════════════════════════════════════════════════
// Matnın SONU — əl ilə (content-review, 2026-12-14)
//
// Avtomatik qayda (src/utils/hadithMatn.js → matnEnd) bu hədislərdə matndan sonrakı müəllif / ravi qeydini
// («وَفِي حَدِيثِ …», «قَالَ أَحْمَدُ …», «وَقَالَ ابْنُ نُمَيْرٍ …», «[رَوَاهُ …]») tanımır. Burada id → matnın SON sözləri:
// qısa göstəriş (shortMatn) həmin sözlərdə bitir, tam səhifə (splitHadithAr) qalanını sönük qeyd kimi göstərir.
// Mətn DƏYİŞMİR — yalnız kəsim yeri. Sözlər hadith-api mətnində hərəkəsiz müqayisə ilə axtarılır (ilk rast gələn yer).
// AI tərcümələri (src/data/hadithMt/<dil>.json) də eyni yerdə bitir (scripts/build-hadith-mt.mjs → MT_TRIM).
// Yoxlama: tests/unit/hadith-mt.test.js
// 1971 (Əbu Davud 5109) qəsdən YOXDUR: ravilərin «وَقَالَ سَهْلٌ وَعُثْمَانُ …» qeydindən sonra ortaq matn davam edir
// («ثُمَّ اتَّفَقُوا …») — kəsim hədisin özünü atardı.
// ═══════════════════════════════════════════════════════
export const HADITH_MATN_END = {
  113: 'فَلْيَنْظُرْ بِمَ يَرْجِعُ',            // Muslim 2858 — sonra «وَفِي حَدِيثِهِمْ جَمِيعًا …» (ravi qeydləri)
  125: 'أَكُونُ فِي ظِلِّهَا',                 // Muslim 188 — sonra «وَسَاقَ الْحَدِيثَ بِنَحْوِ حَدِيثِ ابْنِ مَسْعُودٍ …»
  511: 'أَحَاسِنَكُمْ أَخْلاَقًا',             // Muslim 2321 — sonra «قَالَ عُثْمَانُ حِينَ قَدِمَ …»
  564: 'يُحِبَّك النَّاسُ',                    // Nəvəvi 31 — sonra «حديث حسن، رَوَاهُ ابْنُ مَاجَهْ …»
  699: 'طَعَامَهُ وَشَرَابَهُ',                 // Buxari 6057 — sonra «قَالَ أَحْمَدُ أَفْهَمَنِي رَجُلٌ إِسْنَادَهُ»
  782: 'وَحُسْنِ عِبَادَتِكَ',                 // Əbu Davud 1522 — sonra «وَأَوْصَى بِذَلِكَ مُعَاذٌ الصُّنَابِحِيَّ …» (ravi qeydi)
  795: 'عَلَى أَنْبِيَائِهِمْ',                 // Nəvəvi 9 — sonra <br>[رَوَاهُ الْبُخَارِيُّ]
  940: 'بَنَى اللَّهُ لَهُ بَيْتًا فِي الْجَنَّةِ', // Muslim 533 — sonra «وَقَالَ ابْنُ عِيسَى فِي رِوَايَتِهِ …»
  1082: 'اعْقِلْهَا وَتَوَكَّلْ',              // Tirmizi 2517 — sonra «قَالَ عَمْرُو بْنُ عَلِيٍّ …»
  1101: 'إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',      // Muslim 713 — sonra «قَالَ مُسْلِمٌ سَمِعْتُ يَحْيَى …»
  1276: 'حَتَّى يَأْتِيَ أَمْرُ اللَّهِ وَهُمْ كَذَلِكَ', // Muslim 1920 — sonra «وَلَيْسَ فِي حَدِيثِ قُتَيْبَةَ …»
  1444: 'أَنْ أَسْتَنَّ بِسُنَّتِهِ',           // Əbu Davud 5090 — sonra «قَالَ عَبَّاسٌ فِيهِ …» (ravi əlavəsi)
  1512: 'اثْنَانِ دُونَ صَاحِبِهِمَا',          // Tirmizi 2825 — sonra «وَقَالَ سُفْيَانُ فِي حَدِيثِهِ …»
  1600: 'فَإِنَّ ذَلِكَ خَيْرٌ',               // Tirmizi 124 — sonra «وَقَالَ مَحْمُودٌ فِي حَدِيثِهِ …»
  1686: 'أَوْ قَالَ مَا أَعْطَيْتُكَهُ',        // Buxari 6977 — sonra «قُلْتُ لِسُفْيَانَ …», Buxarinin fiqh qeydi
  1786: 'أَلَا وَهِيَ الْقَلْبُ',              // Nəvəvi 6 — sonra <br>[رَوَاهُ الْبُخَارِيُّ]
  1817: 'مَنِ احْتَكَرَ فَهُوَ خَاطِئٌ',        // Muslim 1605 — sonra «فَقِيلَ لِسَعِيدٍ …»
  1903: 'إِلاَّ مِنْ شَقِيٍّ',                 // Tirmizi 1923 — sonra Tirmizinin ravi qeydi
  1921: 'ثُمَّ يَنْشُرُ سِرَّهَا',              // Muslim 1437 — sonra «وَقَالَ ابْنُ نُمَيْرٍ …»
  1959: 'ثُمَّ اسْتَقِمْ',                     // Nəvəvi 21 — sonra [رَوَاهُ مُسْلِمٌ]
}
