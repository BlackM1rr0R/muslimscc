// ═══════════════════════════════════════════════════════
// /kaaba-door — «Kəbənin qapısı və açarı» — dildən asılı olmayan məlumat: qapının hissələri, qapılar
// xronologiyası, açar və onu saxlayan ailə, muzeydəki açar kisələri, mənbələr, ayə istinadları.
// QAYDA:
// • Hər iddianın mənbə URL-i var (KD_SRC). Mənbələr fərqli deyəndə — ya qeyd olunur (note), ya göstərilmir.
// • Çəki, qiymət, karat YOXDUR (mənbələr fərqli rəqəmlər verir — kisva səhifəsi ilə eyni qayda).
// • Açarın qaytarılması: yalnız «siyər və təfsir mənbələrində rəvayət olunur» + keçidlər. Rəvayətin sözləri
//   və dərəcəsi burada YAZILMIR (content-review qərar verir). Fəth günü açarla bağlı səhih hissə —
//   Buxari 4289 / 2988 (saytın hədis kitabxanasına keçid, qısa xülasə, sitat deyil).
// • Ayə mətni: data/kaabaDoorAyahs.gen.js + public/data/kaaba-door-ayah (scripts/build-kaaba-door-ayah.mjs).
// • Kisva (o cümlədən qapı pərdəsi — sitarə) burada təkrarlanmır: /kiswa səhifəsinə keçid var.
// Mətnlər: components/kaabadoor/kaabaDoorText.js.
// ═══════════════════════════════════════════════════════
import { expandRange } from './kiswaHilye.js'

// ── Mənbələr (ad mənbənin öz dilində, lang — ekran oxuyucusu və dil yoxlaması üçün) ──
const SP = 'https://saudipedia.com/'
export const KD_SRC = {
  // İki Müqəddəs Məscidin İşləri üzrə Baş İdarənin portalı (arxiv nüsxəsi, 2016)
  gph: { label: 'بوابة الحرمين الشريفين، «باب الكعبة المشرفة» (أرشيف 2016)', lang: 'ar',
    url: 'https://web.archive.org/web/20160817103546/http://www.alharamain.gov.sa/index.cfm?do=cms.conarticle&contentid=5816&categoryid=996' },
  spDoor: { label: 'سعوديبيديا، «قائمة مواصفات باب الكعبة المشرفة»، 14.02.2023', lang: 'ar',
    url: `${SP}%D9%82%D8%A7%D8%A6%D9%85%D8%A9-%D9%85%D9%88%D8%A7%D8%B5%D9%81%D8%A7%D8%AA-%D8%A8%D8%A7%D8%A8-%D8%A7%D9%84%D9%83%D8%B9%D8%A8%D8%A9-%D8%A7%D9%84%D9%85%D8%B4%D8%B1%D9%81%D8%A9` },
  spAyat: { label: 'سعوديبيديا، «ما الآيات القرآنية المكتوبة على باب الكعبة المشرفة؟»، 08.02.2023', lang: 'ar',
    url: `${SP}%D9%85%D8%A7-%D8%A7%D9%84%D8%A2%D9%8A%D8%A7%D8%AA-%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D9%85%D9%83%D8%AA%D9%88%D8%A8%D8%A9-%D8%B9%D9%84%D9%89-%D8%A8%D8%A7%D8%A8-%D8%A7%D9%84%D9%83%D8%B9%D8%A8%D8%A9-%D8%A7%D9%84%D9%85%D8%B4%D8%B1%D9%81%D8%A9%D8%9F` },
  spGold: { label: 'سعوديبيديا، «كم يبلغ وزن الذهب الموجود في باب الكعبة المشرفة وباب التوبة؟»، 08.02.2023', lang: 'ar',
    url: `${SP}%D9%83%D9%85-%D9%8A%D8%A8%D9%84%D8%BA-%D9%88%D8%B2%D9%86-%D8%A7%D9%84%D8%B0%D9%87%D8%A8-%D8%A7%D9%84%D9%85%D9%88%D8%AC%D9%88%D8%AF-%D9%81%D9%8A-%D8%A8%D8%A7%D8%A8-%D8%A7%D9%84%D9%83%D8%B9%D8%A8%D8%A9-%D8%A7%D9%84%D9%85%D8%B4%D8%B1%D9%81%D8%A9-%D9%88%D8%A8%D8%A7%D8%A8-%D8%A7%D9%84%D8%AA%D9%88%D8%A8%D8%A9%D8%9F` },
  spOuter: { label: 'سعوديبيديا، «قائمة العناصر الخارجية للكعبة المشرفة»، 13.02.2023', lang: 'ar',
    url: `${SP}%D9%82%D8%A7%D8%A6%D9%85%D8%A9-%D8%A7%D9%84%D8%B9%D9%86%D8%A7%D8%B5%D8%B1-%D8%A7%D9%84%D8%AE%D8%A7%D8%B1%D8%AC%D9%8A%D8%A9-%D9%84%D9%84%D9%83%D8%B9%D8%A8%D8%A9-%D8%A7%D9%84%D9%85%D8%B4%D8%B1%D9%81%D8%A9` },
  spSadana: { label: 'سعوديبيديا، «سدانة الكعبة»، 24.02.2021', lang: 'ar',
    url: `${SP}%D8%B3%D8%AF%D8%A7%D9%86%D8%A9-%D8%A7%D9%84%D9%83%D8%B9%D8%A8%D8%A9` },
  spSadana2: { label: 'سعوديبيديا، «ما سدانة الكعبة المشرفة؟»، 16.02.2023', lang: 'ar',
    url: `${SP}%D9%85%D8%A7-%D8%B3%D8%AF%D8%A7%D9%86%D8%A9-%D8%A7%D9%84%D9%83%D8%B9%D8%A8%D8%A9-%D8%A7%D9%84%D9%85%D8%B4%D8%B1%D9%81%D8%A9%D8%9F` },
  aa2018: { label: 'Al Arabiya English, 26.12.2018', lang: 'en',
    url: 'https://english.alarabiya.net/en/variety/2018/12/26/Oldest-out-of-six-Kaaba-doors-tours-the-world.html' },
  smithsonian: { label: 'Smithsonian Freer|Sackler, “Roads of Arabia”: Door of the Ka‘ba (archive, 2015)', lang: 'en',
    url: 'https://web.archive.org/web/20150510052937/http://www.roadsofarabia.com/exhibition/artifact_11.html' },
  an2013: { label: 'Arab News, 19.11.2013', lang: 'en', url: 'https://www.arabnews.com/news/479736' },
  an2014: { label: 'Arab News, 24.10.2014', lang: 'en', url: 'https://www.arabnews.com/islam-perspective/news/649411' },
  an2024: { label: 'Arab News, 22.06.2024', lang: 'en', url: 'https://www.arabnews.com/node/2535496/saudi-arabia' },
  sg2024: { label: 'Saudi Gazette, 25.06.2024', lang: 'en', url: 'https://saudigazette.com.sa/article/643824' },
  ibnKathir: { label: 'تفسير ابن كثير، النساء 58 (quran.com)', lang: 'ar', url: 'https://quran.com/4:58/tafsirs/ar-tafsir-ibn-kathir' },
  bag1137: { label: 'Khalili Collections — Google Arts & Culture, “Bag for the Key of the Ka’bah” (1137 AH)', lang: 'en',
    url: 'https://artsandculture.google.com/asset/bag-for-the-key-of-the-ka-bah/mgGi_E2poZLS1A' },
  bag1327: { label: 'Khalili Collections — Google Arts & Culture, “Bag for the Key of the Ka’bah” (1327 AH)', lang: 'en',
    url: 'https://artsandculture.google.com/asset/bag-for-the-key-of-the-ka-bah/3AGaSvC0F5YsMQ' },
}

// Saytın hədis kitabxanasına keçid (hadith-api nömrəsi; Buxari Məğazi = 64, Cihad = 56)
export const KD_HADITH = {
  bukhari4289: { book: 'bukhari', sec: 64, n: 4289, label: 'Buxari 4289' },
  bukhari2988: { book: 'bukhari', sec: 56, n: 2988, label: 'Buxari 2988' },
}

// ── Bugünkü qapının hissələri (h. 1399; şəkildəki sıra ilə) ──
// refs — mənbənin qapıda yazıldığını dediyi ayələr (tam ayə saytın Quran mətnindən göstərilir)
export const KD_PARTS = [
  { id: 'leaves', src: ['gph', 'spDoor'] },
  { id: 'arch', src: ['gph', 'spDoor'] },
  { id: 'suns', src: ['gph'] },
  { id: 'lock', src: ['gph', 'spOuter'] },
  { id: 'fatiha', src: ['gph'], refs: ['1:1-7'] },
  { id: 'names', src: ['gph'] },
  { id: 'ayahs', src: ['spAyat'], refs: ['15:46', '17:80', '6:54', '40:60', '39:53', '5:97'] },
  { id: 'sill', src: ['gph', 'spDoor'] },
]

// Ölçülər (sm) — GPH və Saudipedia eyni rəqəmləri verir; şəkildəki miqyas da bundandır
export const KD_SIZE = { above: 222, h: 318, w: 171 }

// ── Qapılar xronologiyası (yalnız mənbəsi olanlar) ──
export const KD_DOORS = [
  { id: 'tubba', src: ['gph', 'aa2018'] },
  { id: 'quraysh', src: ['gph'], history: true },
  { id: 'zubayr', src: ['gph', 'aa2018'], history: true },
  { id: 'suleiman', src: ['gph'], refs: ['17:80'] },
  { id: 'murad', src: ['gph', 'smithsonian', 'aa2018'] },
  { id: 'abdulaziz', src: ['gph', 'aa2018', 'spAyat'] },
  { id: 'khalid', src: ['gph', 'spGold', 'spDoor', 'aa2018'], current: true },
]

// ── Açar və onu saxlayanlar (Bəni Şeybə) ──
// hadith — səhih hissə (Buxari); refs — ayə (4:58 yalnız istinad + saytın mətni)
export const KD_KEEPERS = [
  { id: 'qusayy', src: ['spSadana', 'spSadana2'] },
  { id: 'conquest', src: [], hadith: ['bukhari4289', 'bukhari2988'] },
  { id: 'returned', src: ['ibnKathir'], refs: ['4:58'], reported: true },
  { id: 'shaybah', src: ['spSadana', 'spSadana2', 'ibnKathir'] },
  { id: 'lock2013', src: ['an2013'], refs: ['5:97', '3:96'] },
  { id: 'y2014', src: ['an2014', 'sg2024'] },
  { id: 'y2024', src: ['an2024', 'sg2024'] },
]

// ── Sadinin (açar saxlayanın) vəzifəsi — faktlar ──
export const KD_KEY_FACTS = [
  { id: 'term', src: ['spSadana', 'spSadana2'] },
  { id: 'oldest', src: ['spSadana', 'sg2024'] },
  { id: 'duties', src: ['spSadana', 'an2024'] },
  { id: 'locked', src: ['spOuter', 'spSadana'] },
]

// ── Muzeydə açar kisələri (tarixi əşyalar, bugünkü deyil) ──
export const KD_BAGS = [
  { id: 'bag1137', refs: ['27:30', '4:58'], src: ['bag1137'] },
  { id: 'bag1327', refs: [], src: ['bag1327'] },
]

// ── Qapı haqqında faktlar ──
export const KD_FACTS = [
  { id: 'place', src: ['gph', 'spDoor'] },
  { id: 'made', src: ['gph', 'spGold'] },
  { id: 'tawbah', src: ['gph', 'spGold', 'spOuter'] },
  { id: 'two', src: ['spAyat', 'spDoor'] },
]

// Generatorun yığdığı bütün ayələr (gen.js və public/data üçün)
export const KD_REFS = [...new Set([
  ...KD_PARTS.flatMap(p => p.refs || []),
  ...KD_DOORS.flatMap(d => d.refs || []),
  ...KD_KEEPERS.flatMap(k => k.refs || []),
  ...KD_BAGS.flatMap(b => b.refs),
].flatMap(expandRange))]

export { expandRange }
