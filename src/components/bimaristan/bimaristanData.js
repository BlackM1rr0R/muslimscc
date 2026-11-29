// ═══════════════════════════════════════════════════════
// /bimaristan — «Bimaristan: İslam xəstəxanaları» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər iddianın mənbəsi var (BM_SRC). Mənbədə olmayan heç nə yazılmır.
// • Məşhur, amma oxuduğumuz mənbələrdə təsdiqlənməyən iddialar YAZILMIR: «8000 çarpayı», «ildə 1 milyon dirhəm»,
//   «sağalana çıxanda pul verilirdi», «gündə 4000 xəstə» (bunlar ikinci dərəcəli icmallardan gəlir, ilkin mənbəsi göstərilmir).
// • Musiqi: yalnız M. Dols-un məqaləsinə istinadla və onun dediyi kimi (Övliya Çələbinin müşahidəsi) — fakt kimi deyil, nəql kimi.
// • Mənbələr fərqli məlumat verəndə: Nur əd-Din xəstəxanasının genişləndirilməsi — TDV/ərəbcə Vikipediya 1239, ingiliscə Vikipediya
//   təxminən 1242 → mətndə hər ikisi. Qalavun xəstəxanasının sökülməsi — 1910 (iki Vikipediya); TDV yalnız «xarabadır» deyir.
// • Planlar SXEMATİKDİR: otaqların nisbəti mənbələrdəki təsvirə görədir, ölçü dəqiq deyil. Dərmanxananın (şərabxana) yeri
//   bu iki binada mənbələrdə göstərilmir — ona görə planda işarələnmir, yalnız vəqf axınında xatırlanır.
// • Hədis/ayə yoxdur. İnsan, heyvan təsviri yoxdur (yalnız divar, hovuz, su xətləri).
// Mətnlər: bimaristanText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const BM_SRC = {
  tdvBim: { label: 'TDV İslâm Ansiklopedisi — Bîmâristan', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/bimaristan' },
  tdvNzb: { label: 'TDV İslâm Ansiklopedisi — Nûreddin Zengî Bîmâristanı', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/nureddin-zengi-bimaristani' },
  tdvKal: { label: 'TDV İslâm Ansiklopedisi — Kalavun Külliyesi', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kalavun-kulliyesi' },
  irBim: { label: 'Encyclopaedia Iranica — Bīmārestān', lang: 'en', url: 'https://www.iranicaonline.org/articles/bimarestan' },
  anQal: { label: 'Archnet — Madrasa wa Qubbat wa Bimaristan al-Sultan Qalawun', lang: 'en', url: 'https://www.archnet.org/sites/1551' },
  dols: { label: 'M. W. Dols, “Insanity and its treatment in Islamic society”, Medical History, 1987 (PubMed Central)', lang: 'en', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1139681/' },
  wQal: { label: 'Wikipedia — Qalawun complex', lang: 'en', url: 'https://en.wikipedia.org/wiki/Qalawun_complex' },
  wNur: { label: 'Wikipedia — Nur al-Din Bimaristan', lang: 'en', url: 'https://en.wikipedia.org/wiki/Nur_al-Din_Bimaristan' },
  arNur: { label: 'ويكيبيديا — البيمارستان النوري', lang: 'ar', url: 'https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A8%D9%8A%D9%85%D8%A7%D8%B1%D8%B3%D8%AA%D8%A7%D9%86_%D8%A7%D9%84%D9%86%D9%88%D8%B1%D9%8A' },
  arMans: { label: 'ويكيبيديا — البيمارستان المنصوري', lang: 'ar', url: 'https://ar.wikipedia.org/wiki/%D8%A7%D9%84%D8%A8%D9%8A%D9%85%D8%A7%D8%B1%D8%B3%D8%AA%D8%A7%D9%86_%D8%A7%D9%84%D9%85%D9%86%D8%B5%D9%88%D8%B1%D9%8A' },
}

// ── İki xəstəxananın SXEMATİK planı (SVG, viewBox 0 0 420 300) ──
// rects: [x, y, w, h, kind] — kind: court | pool | iwan | room | hall | portal | ruin | passage
// zones: hissə düymələri; hər zonanın öz düzbucaqlıları (rects indeksləri), nömrə nişanı (mark) və mənbələri.
// Nur əd-Din (Dəməşq, 1154): giriş qərbdən (TDV), həyətin ortasında düzbucaqlı hovuz (ərəbcə Vikipediya),
//   dörd eyvan, künclərdə dörd böyük otaq, yanlarda ikişər kiçik otaq (TDV); şimal yuxarıdadır.
// Qalavun (Qahirə, 1284–85): eyvanlar cənub-şərq, şimal-qərb, şimal-şərq və cənub-qərbdədir (TDV) —
//   plan düzbucaqlı çəkilib, şimal oxu 45° çevrilib: yuxarı = şimal-qərb, sağ = şimal-şərq.
export const PLANS = {
  nuri: {
    year: '1154',
    north: 0,
    rects: [
      [185, 100, 130, 100, 'court'],  // 0 həyət
      [227.5, 122.5, 45, 55, 'pool'], // 1 hovuz
      [125, 125, 60, 50, 'iwan'],     // 2 qərb eyvanı
      [225, 45, 50, 55, 'iwan'],      // 3 şimal eyvanı
      [225, 200, 50, 55, 'iwan'],     // 4 cənub eyvanı
      [315, 118, 60, 64, 'iwan'],     // 5 şərq (böyük) eyvanı
      [125, 45, 100, 55, 'room'],     // 6 şimal-qərb künc otağı
      [275, 45, 100, 55, 'room'],     // 7 şimal-şərq
      [125, 200, 100, 55, 'room'],    // 8 cənub-qərb
      [275, 200, 100, 55, 'room'],    // 9 cənub-şərq
      [125, 100, 60, 25, 'room'],     // 10 yan kiçik otaqlar
      [125, 175, 60, 25, 'room'],     // 11
      [315, 100, 60, 18, 'room'],     // 12
      [315, 182, 60, 18, 'room'],     // 13
      [75, 125, 50, 50, 'hall'],      // 14 giriş otağı (dəhliz)
      [60, 132, 15, 36, 'portal'],    // 15 baş qapı
      [70, 60, 55, 58, 'hall'],       // 16 dəstəmaz və ayaqyolu bölməsi
    ],
    domes: [[100, 150, 17], [97.5, 89, 15]],
    // Eyvanın həyətə açılan tərəfi (divar yoxdur) və künc otaqlarının çarpaz tağları (planda X)
    openings: [[185, 126, 185, 174], [226, 100, 274, 100], [226, 200, 274, 200], [315, 119, 315, 181]],
    vaults: [6, 7, 8, 9],
    pools: [[97.5, 89, 9]],
    channels: [],
    zones: [
      { id: 'portal', rects: [15], mark: [67.5, 150], src: ['tdvNzb', 'arNur'] },
      { id: 'vestibule', rects: [14], mark: [100, 150], src: ['tdvNzb', 'arNur'] },
      { id: 'ablution', rects: [16], mark: [86, 74], src: ['tdvNzb'] },
      { id: 'courtyard', rects: [0, 1], mark: [204, 118], src: ['arNur', 'tdvNzb', 'tdvBim'] },
      { id: 'eastIwan', rects: [5], mark: [345, 150], src: ['tdvNzb', 'tdvBim', 'arNur'] },
      { id: 'southIwan', rects: [4], mark: [250, 228], src: ['arNur', 'tdvBim'] },
      { id: 'wards', rects: [6, 7, 8, 9], mark: [175, 72], src: ['tdvNzb', 'tdvBim', 'arNur'] },
    ],
  },
  mansuri: {
    year: '1284–1285',
    north: 45,
    rects: [
      [150, 95, 160, 110, 'court'],   // 0 həyət
      [200, 30, 60, 65, 'iwan'],      // 1 şimal-qərb eyvanı
      [200, 205, 60, 65, 'iwan'],     // 2 cənub-şərq eyvanı
      [310, 105, 22, 90, 'iwan'],     // 3 şimal-şərq «T» eyvanının eninə hissəsi
      [332, 125, 48, 50, 'iwan'],     // 4 «T»-nin dərin hissəsi
      [70, 90, 80, 120, 'ruin'],      // 5 cənub-qərb eyvanı (dağılıb)
      [268, 10, 80, 78, 'room'],      // 6 kişilər bölməsi (kiçik otaqlarla əhatəli həyət)
      [352, 10, 58, 58, 'ruin'],      // 7 qadınlar bölməsi (dağılıb)
      [70, 30, 125, 55, 'room'],      // 8 eyvanlar arasındakı otaqlar
      [70, 215, 125, 55, 'room'],     // 9
      [265, 215, 145, 55, 'room'],    // 10
      [14, 182, 56, 18, 'passage'],   // 11 keçid (kompleksin dəhlizindən)
      [14, 200, 18, 92, 'passage'],   // 12
      [284, 26, 48, 46, 'court'],     // 13 kişilər bölməsinin həyəti
      [364, 22, 34, 34, 'court'],     // 14 qadınlar bölməsinin həyəti
      [210, 30, 40, 14, 'hall'],      // 15 şimal-qərb eyvanının dərinliyindəki taxça (səlsəbil)
      [210, 256, 40, 14, 'hall'],     // 16 cənub-şərq eyvanının taxçası
    ],
    domes: [[230, 150, 17]],
    openings: [[201, 95, 259, 95], [201, 205, 259, 205]],
    vaults: [],
    pools: [[230, 150, 10], [110, 150, 10, 'ruin']], // ikincisi — dağılmış cənub-qərb eyvanının fəvvarəsi
    // Səlsəbil (mərmər lövhə) → kanal → hovuz: suyun yolu eyvanın içində
    channels: [
      { d: 'M230 44 V80', clip: [226, 44, 8, 36], basin: [219, 80, 22, 10] },
      { d: 'M230 256 V220', clip: [226, 220, 8, 36], basin: [219, 210, 22, 10] },
    ],
    zones: [
      { id: 'passage', rects: [11, 12], mark: [42, 191], src: ['tdvKal', 'wQal', 'anQal'] },
      { id: 'courtyard', rects: [0], mark: [172, 115], src: ['tdvKal', 'arMans'] },
      { id: 'nwIwan', rects: [1, 15], mark: [214, 64], src: ['tdvKal', 'arMans'] },
      { id: 'seIwan', rects: [2, 16], mark: [214, 236], src: ['tdvKal', 'arMans'] },
      { id: 'neIwan', rects: [3, 4], mark: [356, 150], src: ['tdvKal', 'arMans'] },
      { id: 'swIwan', rects: [5], mark: [90, 112], src: ['tdvKal', 'arMans', 'wQal'] },
      { id: 'wards', rects: [6, 13, 7, 14], mark: [308, 49], src: ['tdvKal', 'dols', 'wQal'] },
    ],
  },
}
export const HOSPITALS = ['nuri', 'mansuri']
// Xəstəxana kartının mənbələri (yer, bugünkü vəziyyət)
export const HOSP_SRC = { nuri: ['wNur', 'tdvNzb'], mansuri: ['tdvKal', 'anQal', 'arMans'] }

// ── Vəqf: gəlir xəstəyə necə çatırdı — addımlar ──
export const BM_WAQF = [
  { id: 'founder', src: ['tdvBim', 'arNur', 'irBim'] },
  { id: 'income', src: ['irBim'] },
  { id: 'deed', src: ['tdvNzb', 'arNur', 'dols', 'wQal'] },
  { id: 'trustee', src: ['irBim', 'arNur'] },
  { id: 'spend', src: ['irBim', 'tdvBim'] },
  { id: 'patient', src: ['irBim', 'arNur', 'tdvBim'] },
]

// ── Faktlar ──
export const BM_FACTS = [
  { id: 'word', src: ['irBim', 'tdvBim'] },
  { id: 'vow', src: ['tdvKal', 'wQal'] },
  { id: 'school', src: ['tdvBim'] },
  { id: 'extension', src: ['arNur', 'tdvBim', 'wNur'] },
  { id: 'decline', src: ['tdvBim'] },
  { id: 'labour', src: ['wQal'] },
  { id: 'music', src: ['dols'] },
]

export const srcList = (ids) => ids.map(id => BM_SRC[id]).filter(Boolean)

// ── Həndəsə köməkçiləri (təmiz funksiyalar, unit test) ──
/** Nöqtə düzbucaqlının içindədirmi */
export const inRect = ([px, py], [x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h
/** Planın bütün zonalarının id-ləri */
export const zoneIds = (key) => PLANS[key].zones.map(z => z.id)
