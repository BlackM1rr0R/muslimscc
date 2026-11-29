// ═══════════════════════════════════════════════════════
// /hammam — «Hamam» — məlumat və saf istilik modeli (dildən asılı olmayan hissə).
// QAYDA: hər tarixi/texniki iddianın mənbəsi var (HM_SRC). Mənbədə olmayan heç nə yazılmır.
// • Temperatur RƏQƏMİ yoxdur — mənbələr dəqiq dərəcə vermir; yalnız «isti / ılıq / sərin» (otaqların sırası).
// • Otaqların adı mənbələrdə fərqlidir: TDV-də ılıklığa «bəzən soğukluk da deyilir», Çemberlitaş məqaləsində
//   soyunma yeri «soğukluk» adlanır, Haseki məqaləsində orta otaq «soğukluk»dur → mətn bunu açıq yazır.
// • Çemberlitaş: kitabə h. 992 = 1584 (TDV); memar dəqiq bilinmir (Sinanın siyahılarında yoxdur) → memar yazılmır.
// • Kayseri–Sivas yolundakı Sultan Han: TDV «Hamam» 1232–1236, TDV «Kervansaray» 628/1231 → il göstərilmir.
// • Fiqh (yuyunma hökmləri, övrət və s.) YOXDUR — yalnız memarlıq və tarix. İnsan təsviri yoxdur.
// Mətnlər: hammamText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const HM_SRC = {
  tdvHamam: { label: 'TDV İslâm Ansiklopedisi — Hamam', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/hamam' },
  tdvCemberlitas: { label: 'TDV İslâm Ansiklopedisi — Çemberlitaş Hamamı', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/cemberlitas-hamami' },
  wHammam: { label: 'Wikipedia — Hammam', lang: 'en', url: 'https://en.wikipedia.org/wiki/Hammam' },
  wHaseki: { label: 'Wikipedia — Hagia Sophia Hürrem Sultan Bathhouse', lang: 'en', url: 'https://en.wikipedia.org/wiki/Haseki_H%C3%BCrrem_Sultan_Hamam%C4%B1' },
  wGanjali: { label: 'Wikipedia — Ganjali Khan Complex', lang: 'en', url: 'https://en.wikipedia.org/wiki/Ganjali_Khan_Complex' },
}

// ── Kəsikdəki hissələr — istiliyin yolu ilə: külhan → hazne → cehennemlik → baca; sonra otaqlar və işıq ──
// term — mənbədəki türkcə termin (lang="tr" ilə göstərilir)
export const HM_PARTS = [
  { id: 'kulhan', term: 'külhan', src: ['tdvHamam', 'wHammam'] },
  { id: 'hazne', term: 'su haznesi (kazan)', src: ['tdvHamam', 'wHammam'] },
  { id: 'cehennemlik', term: 'cehennemlik', src: ['tdvHamam', 'wHammam'] },
  { id: 'baca', term: 'baca', src: ['wHammam', 'tdvHamam'] },
  { id: 'sicaklik', term: 'sıcaklık', src: ['tdvHamam', 'wHaseki'] },
  { id: 'iliklik', term: 'ılıklık', src: ['tdvHamam', 'wHammam'] },
  { id: 'camekan', term: 'camekân', src: ['tdvHamam', 'tdvCemberlitas'] },
  { id: 'filgozu', term: 'filgözü', src: ['tdvHamam', 'wHammam'] },
]

// ── Nümunələr ──
export const HM_EXAMPLES = [
  { id: 'cemberlitas', years: '1584', src: ['tdvCemberlitas', 'tdvHamam'] },
  { id: 'haseki', years: '1556', src: ['wHaseki', 'tdvHamam'] },
  { id: 'ganjali', years: '1611', src: ['wGanjali', 'wHammam'] },
  { id: 'sultanhan', years: null, src: ['tdvHamam'] },
]

// ── Faktlar ──
export const HM_FACTS = [
  { id: 'roman', src: ['tdvHamam'] },
  { id: 'names', src: ['tdvHamam', 'tdvCemberlitas', 'wHaseki'] },
  { id: 'fuel', src: ['tdvHamam', 'wHammam'] },
  { id: 'ferman', src: ['tdvHamam'] },
  { id: 'waqf', src: ['tdvHamam'] },
  { id: 'cifte', src: ['tdvHamam'] },
  { id: 'iran', src: ['tdvHamam', 'wHammam'] },
]

export const srcList = (ids) => ids.map(id => HM_SRC[id]).filter(Boolean)

// ═══ Saf istilik modeli ═══
// Otaqlar külhandan uzaqlaşma sırası ilə. heated — altında cehennemlik varmı (camekânda yoxdur — TDV).
export const HM_ROOMS = [
  { id: 'sicaklik', heated: true },
  { id: 'iliklik', heated: true },
  { id: 'camekan', heated: false },
]

/** Otağın vəziyyəti: 'off' (külhan sönük) · 'hot' · 'warm' · 'cool' (altı isidilmir) */
export function roomState(id, lit) {
  if (!lit) return 'off'
  const heated = HM_ROOMS.filter(r => r.heated)
  const i = heated.findIndex(r => r.id === id)
  if (i < 0) return 'cool'
  return i === 0 ? 'hot' : 'warm'
}

// İstiliyin yolu — hər addımın gecikməsi (san). Sıra fiziki yola uyğundur: od → su → döşəmə altı → otaqlar → baca.
export const HEAT_STEPS = [
  { id: 'flame', delay: 0 },
  { id: 'tank', delay: 0.5 },
  { id: 'underHot', delay: 0.9 },
  { id: 'roomHot', delay: 1.6 },
  { id: 'underWarm', delay: 1.8 },
  { id: 'roomWarm', delay: 2.6 },
  { id: 'flue', delay: 2.8 },
  { id: 'smoke', delay: 3.4 },
]
export const heatDelay = (id) => (HEAT_STEPS.find(s => s.id === id) || { delay: 0 }).delay
