// ═══════════════════════════════════════════════════════
// /silk-road — «İpək yolu» — yerlər, yollar və mənbələr (dildən asılı olmayan).
// QAYDA: yerin mətnində yalnız mənbədə olan məlumat var; tarix mübahisəlidirsə, hər ikisi deyilir.
// • Yollar SXEMATİKDİR. TDV «İpek Yolu» orta qolu (Turfan–Kuça–Kaşğar–Fərqanə–Səmərqənd–Buxara–Mərv) və cənub qolunu
//   (Xotən–Yarkənd–Kaşğar) sayır; Mərvdən qərbdə yalnız ümumi istiqaməti verir (İran, Mesopotamiya, Antakya və Sur).
//   Nişapur, Damğan, Rey, Həmədan, Bağdad–Hələb arası və Rey–Təbriz–Konya xəttini BİZ əlavə etmişik (təsdiqlənmiş
//   marşrut deyil): schematic — həmin dayanacaqlar; dashFrom — xəttin qırıq çəkilən hissəsinin başlanğıcı.
// • Nöqtələrin koordinatı — mənbə məqalələrdən/ümumi xəritədən; xəritə: silkMap.gen.js (Natural Earth).
// • Karvansaranın quruluşu /caravanserai-də, tərcümə hərəkatı /bayt-al-hikma-da, İbn Bəttutə /history-dədir —
//   burada təkrar olunmur, yalnız keçid var. ib — İbn Bəttutənin dayanacağı (data/ibnBattuta.js ilə testdə yoxlanır).
// Mətnlər: silkText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const SR_SRC = {
  tdv: { label: 'TDV İslâm Ansiklopedisi — İpek Yolu', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/ipek-yolu' },
  tdvKasgar: { label: 'TDV İslâm Ansiklopedisi — Kâşgar', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kasgar' },
  tdvMerv: { label: 'TDV İslâm Ansiklopedisi — Merv', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/merv' },
  tdvSemerkant: { label: 'TDV İslâm Ansiklopedisi — Semerkant', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/semerkant' },
  unescoTian: { label: 'UNESCO — Silk Roads: the Routes Network of Chang’an–Tianshan Corridor', lang: 'en', url: 'https://whc.unesco.org/en/list/1442/' },
  unescoZar: { label: 'UNESCO — Silk Roads: Zarafshan–Karakum Corridor', lang: 'en', url: 'https://whc.unesco.org/en/list/1675/' },
  unescoSam: { label: 'UNESCO — Samarkand: Crossroad of Cultures', lang: 'en', url: 'https://whc.unesco.org/en/list/603/' },
  unescoBukh: { label: 'UNESCO — Historic Centre of Bukhara', lang: 'en', url: 'https://whc.unesco.org/en/list/602/' },
  unescoMerv: { label: 'UNESCO — State Historical and Cultural Park “Ancient Merv”', lang: 'en', url: 'https://whc.unesco.org/en/list/886/' },
  unescoTabriz: { label: 'UNESCO — Tabriz Historic Bazaar Complex', lang: 'en', url: 'https://whc.unesco.org/en/list/1346/' },
  unescoSheki: { label: 'UNESCO — Historic Centre of Sheki', lang: 'en', url: 'https://whc.unesco.org/en/list/1549/' },
  unescoAleppo: { label: 'UNESCO — Ancient City of Aleppo', lang: 'en', url: 'https://whc.unesco.org/en/list/21/' },
  unescoQuanzhou: { label: 'UNESCO — Quanzhou: Emporium of the World in Song–Yuan China', lang: 'en', url: 'https://whc.unesco.org/en/list/1561/' },
  wSilk: { label: 'Wikipedia — Silk Road', lang: 'en', url: 'https://en.wikipedia.org/wiki/Silk_Road' },
  wXian: { label: 'Wikipedia — Great Mosque of Xi’an', lang: 'en', url: 'https://en.wikipedia.org/wiki/Great_Mosque_of_Xi%27an' },
  wIdKah: { label: 'Wikipedia — Id Kah Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Id_Kah_Mosque' },
  wTash: { label: 'Wikipedia — Tash Rabat', lang: 'en', url: 'https://en.wikipedia.org/wiki/Tash_Rabat' },
  wMalik: { label: 'Wikipedia — Rabati Malik', lang: 'en', url: 'https://en.wikipedia.org/wiki/Rabati_Malik' },
  wKalyan: { label: 'Wikipedia — Po-i-Kalyan', lang: 'en', url: 'https://en.wikipedia.org/wiki/Po-i-Kalyan' },
  wSharaf: { label: 'Wikipedia — Robat-e Sharaf', lang: 'en', url: 'https://en.wikipedia.org/wiki/Robat-e_Sharaf' },
  wTarikhaneh: { label: 'Wikipedia — Tarikhaneh', lang: 'en', url: 'https://en.wikipedia.org/wiki/Tarikhaneh' },
  wShekiCs: { label: 'Wikipedia — Shaki Caravanserai', lang: 'en', url: 'https://en.wikipedia.org/wiki/Shaki_Caravanserai' },
  wSultanHan: { label: 'Wikipedia — Sultan Han', lang: 'en', url: 'https://en.wikipedia.org/wiki/Sultan_Han' },
  wQingjing: { label: 'Wikipedia — Qingjing Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Qingjing_Mosque' },
}
export const srcList = (ids) => ids.map(id => SR_SRC[id]).filter(Boolean)

export const SR_TYPES = ['city', 'mosque', 'caravanserai']

// ll: [uzunluq, en]; types — süzgəc; at — [dx, dy, hizalama] yazının yeri; link — saytın öz səhifəsi
export const SR_PLACES = [
  { id: 'xian', ll: [108.94, 34.26], types: ['city', 'mosque'], at: [0, 22, 'middle'], src: ['tdv', 'wXian', 'unescoTian'] },
  { id: 'kashgar', ll: [75.98, 39.47], types: ['city', 'mosque'], at: [10, 18, 'start'], src: ['tdvKasgar', 'wIdKah'] },
  { id: 'tashrabat', ll: [75.29, 40.82], types: ['caravanserai'], at: [10, -8, 'start'], src: ['wTash'] },
  { id: 'samarkand', ll: [66.98, 39.65], types: ['city'], ib: true, at: [2, -12, 'middle'], link: 'ulughbeg', src: ['tdvSemerkant', 'unescoSam'] },
  { id: 'rabatimalik', ll: [65.15, 40.12], types: ['caravanserai'], at: [-6, -22, 'end'], src: ['wMalik'] },
  { id: 'bukhara', ll: [64.42, 39.77], types: ['city', 'mosque'], ib: true, at: [-10, -4, 'end'], src: ['unescoBukh', 'wKalyan'] },
  { id: 'merv', ll: [62.18, 37.66], types: ['city', 'mosque'], at: [10, 14, 'start'], src: ['unescoMerv', 'tdvMerv'] },
  { id: 'ribatisharaf', ll: [60.66, 36.27], types: ['caravanserai'], at: [10, 38, 'start'], src: ['wSharaf'] },
  { id: 'damghan', ll: [54.35, 36.16], types: ['mosque'], at: [30, 22, 'middle'], src: ['wTarikhaneh'] },
  { id: 'tabriz', ll: [46.29, 38.08], types: ['city'], ib: true, at: [0, 20, 'middle'], src: ['unescoTabriz'] },
  { id: 'sheki', ll: [47.19, 41.2], types: ['city', 'caravanserai'], at: [0, -12, 'middle'], src: ['unescoSheki', 'wShekiCs'] },
  { id: 'baghdad', ll: [44.37, 33.31], types: ['city'], ib: true, at: [8, 20, 'start'], link: 'baytalhikma', src: ['tdv'] },
  { id: 'sultanhan', ll: [33.55, 38.25], types: ['caravanserai'], at: [0, -12, 'middle'], link: 'caravanserai', src: ['wSultanHan', 'tdv'] },
  { id: 'aleppo', ll: [37.16, 36.2], types: ['city', 'mosque'], at: [4, 24, 'middle'], src: ['unescoAleppo'] },
  { id: 'quanzhou', ll: [118.59, 24.9], types: ['city', 'mosque'], ib: true, at: [-10, 4, 'end'], src: ['unescoQuanzhou', 'wQingjing'] },
]
export const placeById = (id) => SR_PLACES.find(p => p.id === id)

// Yalnız yol üçün nöqtələr (kartı yoxdur)
export const SR_WAY = {
  dunhuang: [94.66, 40.14], turfan: [89.18, 42.95], kucha: [82.96, 41.72], khotan: [79.92, 37.11], yarkand: [77.24, 38.42],
  fergana: [72.8, 40.53], nishapur: [58.8, 36.21], rayy: [51.44, 35.59], hamadan: [48.52, 34.8], antioch: [36.16, 36.2], konya: [32.49, 37.87],
  seaexit: [117.5, 21.1],
}
export const SR_ROUTES = [
  { id: 'main', src: ['tdv', 'unescoTian'], dashFrom: 'merv', schematic: ['nishapur', 'damghan', 'rayy', 'hamadan', 'baghdad', 'aleppo'], stops: ['xian', 'dunhuang', 'turfan', 'kucha', 'kashgar', 'fergana', 'samarkand', 'bukhara', 'merv', 'nishapur', 'damghan', 'rayy', 'hamadan', 'baghdad', 'aleppo', 'antioch'] },
  { id: 'south', src: ['tdv'], schematic: [], stops: ['dunhuang', 'khotan', 'yarkand', 'kashgar'] },
  { id: 'anatolia', src: ['unescoTabriz', 'wSultanHan'], dashFrom: 'rayy', schematic: ['rayy', 'tabriz', 'konya'], stops: ['rayy', 'tabriz', 'sultanhan', 'konya'] },
  { id: 'sea', src: ['unescoQuanzhou'], dashFrom: 'quanzhou', schematic: [], stops: ['quanzhou', 'seaexit'] },
]
/** Hər hansı yolda sxematik əlavə olunmuş dayanacaqlar (xəritədə * və içi boş nöqtə) */
export const SR_SCHEMATIC = new Set(SR_ROUTES.flatMap(r => r.schematic))
export const stopLL = (id) => placeById(id)?.ll || SR_WAY[id]

/** Süzgəc: tip ('all' və ya SR_TYPES) → yerlər */
export const filterPlaces = (type) => (type === 'all' ? SR_PLACES : SR_PLACES.filter(p => p.types.includes(type)))

export const SR_FACTS = [
  { id: 'name', src: ['tdv', 'wSilk'] },
  { id: 'network', src: ['wSilk'] },
  { id: 'corridor', src: ['unescoTian'] },
  { id: 'zarafshan', src: ['unescoZar'] },
  { id: 'gates', src: ['tdv'] },
  { id: 'merchants', src: ['tdv'] },
]
