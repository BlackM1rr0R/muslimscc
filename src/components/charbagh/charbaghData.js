// ═══════════════════════════════════════════════════════
// /charbagh — «Çahar bağ — İslam bağçası» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər tarixi/texniki iddianın mənbəsi var (CB_SRC). Mənbədə olmayan heç nə yazılmır.
// Mənbələr fərqli deyəndə mətndə neytral qeyd olunur və ya göstərilmir:
// • Fin bağının suyu: İranika — dağlardan gələn yeraltı suların üzə çıxdığı Fin bulaqları; Vikipediya —
//   Süleymaniyyə adlı kəhriz (ana quyu 2 km yuxarıda, 14 xidmət quyusu). İkisi də göstərilir.
// • Fin bağının banisi: İranika — ilkin tikinti Şah Səfiyə (1629–1642) aid edilir, I Abbasın bağından iz qalmayıb;
//   TDV «Bahçe» və Vikipediya — Şah Abbas dövrü (Vikipediya: 1590). Mətndə fərq qeyd olunur.
// • Tac Mahal: tamamlanma — UNESCO 1653, TDV 1654; mətndə yalnız 1632–1648 (türbə, mənbələr razıdır).
//   Hər dördlüyün bölgüsü: UNESCO — hər dördlük daha dar yollarla yenidən bölünür; Vikipediya — 16 ləçək.
//   Say göstərilmir.
// • Cənnət ilə bağlılıq: mənbələr fərqli deyir — yalnız neytral qeyd (CB_PARADISE), ayə və hədis YOXDUR.
// • Aslanlı həyətin mərkəzindəki çeşmə sadə hovuz kimi çəkilir — saytda canlı varlıq təsviri yoxdur.
// Mənbə adları xarici dildədir — lang atributu ilə (routes.spec «başqa dilin izi» testi).
// Mətnlər: charbaghText.js (5 əsas dil). Plan həndəsəsi: charbaghGeom.js.
// ═══════════════════════════════════════════════════════

const IR = 'https://www.iranicaonline.org/articles/'
export const CB_SRC = {
  unPersian: { label: 'UNESCO World Heritage Centre — The Persian Garden', lang: 'en', url: 'https://whc.unesco.org/en/list/1372/' },
  unPersianMap: { label: 'UNESCO World Heritage Centre — The Persian Garden: Maps (component gardens)', lang: 'en', url: 'https://whc.unesco.org/en/list/1372/maps/' },
  unQanat: { label: 'UNESCO World Heritage Centre — The Persian Qanat', lang: 'en', url: 'https://whc.unesco.org/en/list/1506/' },
  unTaj: { label: 'UNESCO World Heritage Centre — Taj Mahal', lang: 'en', url: 'https://whc.unesco.org/en/list/252/' },
  unAlh: { label: 'UNESCO World Heritage Centre — Alhambra, Generalife and Albayzín, Granada', lang: 'en', url: 'https://whc.unesco.org/en/list/314/' },
  irCb: { label: 'Encyclopaedia Iranica — Čahārbāḡ', lang: 'en', url: `${IR}caharba%e1%b8%a1/` },
  irAch: { label: 'Encyclopaedia Iranica — Čahārbāḡ i. Achaemenid period (D. Stronach)', lang: 'en', url: `${IR}caharba%e1%b8%a1/i-achaemenid-period/` },
  irFin: { label: 'Encyclopaedia Iranica — Bāḡ-e Fīn', lang: 'en', url: `${IR}bag-e-fin/` },
  tdvBahce: { label: 'TDV İslâm Ansiklopedisi — Bahçe', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/bahce' },
  tdvTac: { label: 'TDV İslâm Ansiklopedisi — Tac Mahal', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/tac-mahal' },
  wFin: { label: 'Wikipedia — Fin Garden', lang: 'en', url: 'https://en.wikipedia.org/wiki/Fin_Garden' },
  wLions: { label: 'Wikipedia — Court of the Lions', lang: 'en', url: 'https://en.wikipedia.org/wiki/Court_of_the_Lions' },
  wMyrtles: { label: 'Wikipedia — Court of the Myrtles', lang: 'en', url: 'https://en.wikipedia.org/wiki/Court_of_the_Myrtles' },
  wGeneralife: { label: 'Wikipedia — Generalife', lang: 'en', url: 'https://en.wikipedia.org/wiki/Generalife' },
  wTaj: { label: 'Wikipedia — Taj Mahal', lang: 'en', url: 'https://en.wikipedia.org/wiki/Taj_Mahal' },
  wQanat: { label: 'Wikipedia — Qanat', lang: 'en', url: 'https://en.wikipedia.org/wiki/Qanat' },
  wIslamicGarden: { label: 'Wikipedia — Islamic garden', lang: 'en', url: 'https://en.wikipedia.org/wiki/Islamic_garden' },
}

// ── Nümunələr (planın «üslubunda» sxemləri) — sıra düymələrin sırasıdır ──
export const CB_PRESETS = [
  { id: 'classic', src: ['irCb', 'tdvBahce'] },
  { id: 'myrtles', src: ['wMyrtles', 'unAlh'] },
  { id: 'lions', src: ['wLions', 'unAlh'] },
  { id: 'generalife', src: ['wGeneralife', 'unAlh'] },
  { id: 'taj', src: ['unTaj', 'wTaj', 'tdvTac'] },
  { id: 'fin', src: ['irFin', 'wFin', 'tdvBahce', 'unPersianMap'] },
]

// ── Kəhriz (qanat) kəsiyinin hissələri — şəkildəki nömrə sırası ilə ──
export const CB_QANAT = [
  { id: 'aquifer', src: ['wQanat', 'unQanat'] },
  { id: 'shafts', src: ['wQanat'] },
  { id: 'tunnel', src: ['unQanat', 'wQanat'] },
  { id: 'outlet', src: ['wQanat', 'wFin', 'irFin'] },
]

// ── Tarix: dörd hissəli planın yolu ──
export const CB_HISTORY = [
  { id: 'pasargadae', src: ['irAch', 'unPersian'] },
  { id: 'sasanian', src: ['irAch', 'tdvBahce'] },
  { id: 'abbasid', src: ['tdvBahce'] },
  { id: 'andalus', src: ['unAlh', 'wLions'] },
  { id: 'mughal', src: ['tdvBahce'] },
  { id: 'unesco', src: ['unPersian'] },
]

// ── Faktlar ──
export const CB_FACTS = [
  { id: 'pardis', src: ['unPersian'] },
  { id: 'bagca', src: ['tdvBahce'] },
  { id: 'kharts', src: ['unPersian'] },
  { id: 'qanatLen', src: ['wQanat'] },
]

// ── Bağ və cənnət təsviri — mənbələr fərqli deyir: yalnız neytral qeyd (ayə/hədis yoxdur) ──
export const CB_PARADISE = { src: ['unPersian', 'irAch', 'wLions', 'wIslamicGarden'] }

export const srcList = (ids) => ids.map(id => CB_SRC[id]).filter(Boolean)
