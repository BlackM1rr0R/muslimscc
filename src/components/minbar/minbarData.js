// ═══════════════════════════════════════════════════════
// /minbar — «Minbər» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər tarixi iddianın mənbəsi var (MB_SRC). Mənbədə olmayan heç nə yazılmır.
// • Peyğəmbərin ﷺ minbəri: təsvir TDV «Minber» məqaləsindən (iki pillə və oturacaq, ılgın — qırmızı
//   yulğun ağacı, h. 7 və ya 8, ~1 m). «Üç pillə» TDV-də yalnız sonrakı minbərlər üçün deyilir
//   (Məkkədəki Müaviyə minbəri; Abbasi xəlifəsi Mehdinin əmri) — Peyğəmbərin ﷺ minbəri üçün yazılmır.
// • Hədis: mətn/dərəcə YAZILMIR — yalnız istinad (saytın hədis kitabxanası, hadith-api nömrəsi:
//   Buxari Salat = 8, Cümə = 11, Buyu' = 34, Mənaqib = 61; nömrələr hadith-api-də yoxlanıb).
// • Kündəkari: TDV «Kündekârî» + Met muzeyinin Məmlük minbər qapıları (mismar və yapışqansız birləşmə).
// Mənbə adları xarici dildədir — lang atributu ilə. Mətnlər: minbarText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const MB_SRC = {
  tdvMinber: { label: 'TDV İslâm Ansiklopedisi — Minber', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/minber' },
  tdvKundekari: { label: 'TDV İslâm Ansiklopedisi — Kündekârî', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/kundekari' },
  wKutubiyya: { label: 'Wikipedia — Minbar of the Kutubiyya Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Minbar_of_the_Kutubiyya_Mosque' },
  metDoors: { label: 'The Met — Pair of Minbar Doors, Cairo, ca. 1325–30 (91.1.2064)', lang: 'en',
    url: 'https://www.metmuseum.org/art/collection/search/444812' },
  metLajin: { label: 'The Met — Panel, Cairo, dated 1296 (1971.97.2)', lang: 'en', url: 'https://www.metmuseum.org/art/collection/search/452219' },
  metYazd: { label: 'The Met — Fragment of a Pulpit (Minbar), Yazd, 1151 (34.150.1)', lang: 'en',
    url: 'https://www.metmuseum.org/art/collection/search/449016' },
}

// ── Minbərin formaları (pillə-pillə çıxış) ──
// steps — şəkildəki pillə sayı (sonuncu — yuxarı meydança / oturacaq); parts — hər hissənin pilləsi (at)
export const MB_FORMS = [
  { id: 'nabawi', steps: 3, src: ['tdvMinber'],
    parts: [{ id: 'trunk', at: 0 }, { id: 'steps', at: 1 }, { id: 'caliphs', at: 2 }, { id: 'seat', at: 3 }] },
  { id: 'kutubiyya', steps: 9, src: ['wKutubiyya', 'tdvMinber'],
    parts: [{ id: 'base', at: 0 }, { id: 'risers', at: 2 }, { id: 'flank', at: 5 }, { id: 'woods', at: 7 }, { id: 'top', at: 9 }] },
  { id: 'ottoman', steps: 9, src: ['tdvMinber'],
    parts: [{ id: 'door', at: 0 }, { id: 'rail', at: 3 }, { id: 'panel', at: 5 }, { id: 'passage', at: 8 }, { id: 'kiosk', at: 9 }] },
]

/** Pillədə hansı hissə «görünür»: at ≤ k olan sonuncu hissə */
export function partAt(form, k) {
  let cur = form.parts[0]
  for (const p of form.parts) if (p.at <= k) cur = p
  return cur
}

// ── Kündəkari: üç təqlid üsulu (TDV) ──
export const MB_IMITATIONS = [
  { id: 'nailed', src: ['tdvKundekari'] },
  { id: 'glued', src: ['tdvKundekari'] },
  { id: 'carved', src: ['tdvKundekari'] },
]

// ── Tanınmış minbərlər (xronologiya) ──
export const MB_HISTORY = [
  { id: 'nabawi', src: ['tdvMinber'], hadith: true },
  { id: 'mecca', src: ['tdvMinber'] },
  { id: 'kairouan', src: ['tdvMinber'] },
  { id: 'kutubiyya', src: ['wKutubiyya', 'tdvMinber'] },
  { id: 'yazd', src: ['metYazd'] },
  { id: 'konya', src: ['tdvMinber', 'tdvKundekari'] },
  { id: 'aqsa', src: ['tdvMinber'] },
  { id: 'lajin', src: ['tdvMinber', 'metLajin', 'tdvKundekari'] },
  { id: 'qawsun', src: ['metDoors'] },
  { id: 'sultanhasan', src: ['tdvMinber'] },
  { id: 'bursa', src: ['tdvMinber', 'tdvKundekari'] },
  { id: 'suleymaniye', src: ['tdvMinber'] },
  { id: 'selimiye', src: ['tdvMinber'] },
]

// ── Faktlar ──
export const MB_FACTS = [
  { id: 'word', src: ['tdvMinber'] },
  { id: 'steps', src: ['tdvMinber'] },
  { id: 'fatimid', src: ['tdvMinber'] },
  { id: 'mechanism', src: ['wKutubiyya'] },
]

// ── Minbərin düzəldilməsi — YALNIZ istinad (mətn və dərəcə yoxdur; content-reviewer yoxlayacaq) ──
// Saytın hədis kitabxanası: /hadith-library#bukhari/<bölmə>/<nömrə> (hadith-api bölmə nömrəsi)
export const MB_SHOW_HADITH_REF = true
export const MB_HADITH = {
  sahl: [
    { book: 'bukhari', sec: 11, n: 917, label: 'Buxari 917' },
    { book: 'bukhari', sec: 34, n: 2094, label: 'Buxari 2094' },
  ],
  jabir: [
    { book: 'bukhari', sec: 8, n: 449, label: 'Buxari 449' },
    { book: 'bukhari', sec: 61, n: 3584, label: 'Buxari 3584' },
  ],
}

export const srcList = (ids) => ids.map(id => MB_SRC[id]).filter(Boolean)
