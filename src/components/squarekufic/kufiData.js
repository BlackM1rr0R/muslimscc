// ═══════════════════════════════════════════════════════
// /square-kufic — «Kvadrat kufi (bənnai) qurucusu» — mənbələr və tarixi yerlər (dildən asılı olmayan hissə).
// QAYDA: hər iddianın oxunmuş mənbəsi var. Mənbələr fərqlənəndə (məs. kvadrat kufinin yaranma vaxtı) fərq yazılır.
// • TDV «Kûfî»: el-kûfiyyü’l-murabba‘ (ma‘kılî, bennâî, satrancî); İsfahan Cümə məscidi — yalnız baş qapının tağ
//   küncləri, 515/1121 (haşiyə bəzəyi və «Selcuqlu» yazılmır — TDV cümləsində birmənalı deyil); Nətənz 726/1326.
// • Vikipediya «Banna'i»: şirli kərpic + adi kərpic; XII əsrdə Azərbaycanda (Bərdə, Qarabağlar türbələri).
// • Vikipediya «Timurid architecture»: bənnai ilə həndəsi naxış və kufi yazılar ucuz başa gəlirdi.
// Mətnlər: kufiText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const KF_SRC = {
  tdvKufi: { label: 'TDV İslâm Ansiklopedisi — Kûfî', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kufi' },
  iranicaBannai: { label: 'Encyclopaedia Iranica — Bannāʾī', lang: 'en', url: 'https://www.iranicaonline.org/articles/bannai/' },
  wBannai: { label: 'Wikipedia — Banna\'i', lang: 'en', url: 'https://en.wikipedia.org/wiki/Banna%27i' },
  wKufic: { label: 'Wikipedia — Kufic (Square Kufic)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Square_Kufic' },
  wTimurid: { label: 'Wikipedia — Timurid architecture', lang: 'en', url: 'https://en.wikipedia.org/wiki/Timurid_architecture' },
  unescoIsfahan: { label: 'UNESCO — Masjed-e Jāme’ of Isfahan', lang: 'en', url: 'https://whc.unesco.org/en/list/1397/' },
  wShah: { label: 'Wikipedia — Shah Mosque (Isfahan)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Shah_Mosque_(Isfahan)' },
  unescoMeidan: { label: 'UNESCO — Meidan Emam, Esfahan', lang: 'en', url: 'https://whc.unesco.org/en/list/115/' },
  wKalyan: { label: 'Wikipedia — Po-i-Kalyan', lang: 'en', url: 'https://en.wikipedia.org/wiki/Po-i-Kalyan' },
  unescoYasawi: { label: 'UNESCO — Mausoleum of Khoja Ahmed Yasawi', lang: 'en', url: 'https://whc.unesco.org/en/list/1103/' },
  wYasawi: { label: 'Wikipedia — Mausoleum of Khoja Ahmed Yasawi', lang: 'en', url: 'https://en.wikipedia.org/wiki/Mausoleum_of_Khoja_Ahmed_Yasawi' },
}
export const srcList = (ids) => ids.map(id => KF_SRC[id]).filter(Boolean)

// Bənnai nədir — izah bəndləri və mənbələri
export const KF_ABOUT = [
  { id: 'term', src: ['iranicaBannai', 'tdvKufi'] },
  { id: 'technique', src: ['wBannai', 'wYasawi'] },
  { id: 'pixels', src: ['wKufic'] },
  { id: 'origin', src: ['wKufic', 'wBannai'] },
]

// Tarixi yerlər (xronoloji)
export const KF_PLACES = [
  { id: 'azerbaijan', years: 'XII', src: ['wBannai'] },
  { id: 'isfahanjameh', years: '515/1121', src: ['tdvKufi', 'unescoIsfahan'] },
  { id: 'natanz', years: '726/1326', src: ['tdvKufi'] },
  { id: 'yasawi', years: '1389', /* başlanıb; 1405-də yarımçıq qalıb (mətndə) */ src: ['unescoYasawi', 'wYasawi', 'wBannai'] },
  { id: 'samarkand', years: 'XIV–XV', src: ['wTimurid', 'wBannai'] },
  { id: 'bukhara', years: '≈ 1515', src: ['wKalyan'] },
  { id: 'shah', years: '1611–1630', src: ['wShah', 'wKufic', 'unescoMeidan'] },
]
