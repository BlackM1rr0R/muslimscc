// ═══════════════════════════════════════════════════════
// /manuscript — «Əlyazma Quran necə hazırlanırdı»: dildən asılı olmayan məlumat və saf funksiyalar
// (JSX-siz: testlər və gələcəkdə seo-body.mjs də işlədə bilər).
//
// QAYDA: hər texniki/tarixi iddianın mənbəyi var (MS_SRC). Mənbədə olmayan heç nə yazılmır:
//   • qələmin kəsik bucağı DƏRƏCƏ ilə verilmir — TDV yalnız «düz / orta / çox əyri» deyir;
//   • muzey tarixləri muzeyin yazdığı kimidir (Met Open Access API, Birmingham Universiteti);
//   • Quran mətni yalnız saytın öz datasından: bəsmələ (kiswaHilyeAyahs.gen.js → KH_AR['1:1']),
//     surə adı (mushafIndex → surahName). Yazı addımındakı «sətirlər» MÜCƏRRƏD xətdir — hərf deyil.
// Mətnlər: manuscriptText.js. Şəkil: ManuscriptArt.jsx.
// ═══════════════════════════════════════════════════════

// ── Mənbələr (adlar tərcümə olunmur; lang — mənbə adının dili, ekran oxuyucu və dil yoxlaması üçün) ──
const TDV = 'TDV İslâm Ansiklopedisi'
export const MS_SRC = {
  tdvMushaf: { label: `${TDV}, «MUSHAF» — Hat (Muhittin Serin), 2020`, url: 'https://islamansiklopedisi.org.tr/mushaf#2-hat', lang: 'tr' },
  tdvKagit: { label: `${TDV}, «KÂĞIT» (Osman Ersoy), 2001`, url: 'https://islamansiklopedisi.org.tr/kagit', lang: 'tr' },
  tdvMurekkep: { label: `${TDV}, «MÜREKKEP» (M. Uğur Derman), 2006`, url: 'https://islamansiklopedisi.org.tr/murekkep', lang: 'tr' },
  tdvKalem: { label: `${TDV}, «KALEM» (M. Uğur Derman), 2001`, url: 'https://islamansiklopedisi.org.tr/kalem', lang: 'tr' },
  tdvHat: { label: `${TDV}, «HAT» (M. Uğur Derman), 1997`, url: 'https://islamansiklopedisi.org.tr/hat', lang: 'tr' },
  tdvTezhip1: { label: `${TDV}, «TEZHİP» (İnci Ayan Birol), 2012`, url: 'https://islamansiklopedisi.org.tr/tezhip#1', lang: 'tr' },
  tdvTezhip2: { label: `${TDV}, «TEZHİP» (Gülnur Duran), 2012`, url: 'https://islamansiklopedisi.org.tr/tezhip#2', lang: 'tr' },
  tdvAltin: { label: `${TDV}, «ALTIN EZME» (F. Çiçek Derman), 1989`, url: 'https://islamansiklopedisi.org.tr/altin-ezme', lang: 'tr' },
  tdvBedahsan: { label: `${TDV}, «BEDAHŞAN», 1992`, url: 'https://islamansiklopedisi.org.tr/bedahsan', lang: 'tr' },
  tdvYazma: { label: `${TDV}, «YAZMA» (Orhan Bilgin), 2013`, url: 'https://islamansiklopedisi.org.tr/yazma', lang: 'tr' },
  tdvCilt: { label: `${TDV}, «CİLTÇİLİK» (Ahmet Saim Arıtan), 1993`, url: 'https://islamansiklopedisi.org.tr/ciltcilik', lang: 'tr' },
  igi: { label: 'The Iron Gall Ink Website — «Iron gall ink: ink of kings, monks and poets»', url: 'https://www.irongallink.org/iron-gall-ink-ink-of-kings-monks-and-poets.html', lang: 'en' },
  wikiIgi: { label: 'Wikipedia — «Iron gall ink»', url: 'https://en.wikipedia.org/wiki/Iron_gall_ink', lang: 'en' },
  uob: { label: 'University of Birmingham, 22.07.2015', url: 'https://www.birmingham.ac.uk/news-archive/2015/birmingham-quran-manuscript-dated-among-the-oldest-in-the-world', lang: 'en' },
  met2004_88: { label: 'The Metropolitan Museum of Art, 2004.88', url: 'https://www.metmuseum.org/art/collection/search/454662', lang: 'en' },
  met37_142: { label: 'The Metropolitan Museum of Art, 37.142', url: 'https://www.metmuseum.org/art/collection/search/449214', lang: 'en' },
  met2006_212: { label: 'The Metropolitan Museum of Art, 2006.212', url: 'https://www.metmuseum.org/art/collection/search/455270', lang: 'en' },
  met1970_62: { label: 'The Metropolitan Museum of Art, 1970.62', url: 'https://www.metmuseum.org/art/collection/search/452085', lang: 'en' },
  met1980_603: { label: 'The Metropolitan Museum of Art, 1980.603', url: 'https://www.metmuseum.org/art/collection/search/453024', lang: 'en' },
}
export const srcList = (ids) => ids.map(id => MS_SRC[id]).filter(Boolean)

// ── Yeddi addım (səhifə ekranda «hazırlanır») ──
// museum — həmin addımla bağlı muzey nümunəsi (aşağıdakı kart)
export const MS_STEPS = [
  { id: 'surface', src: ['tdvMushaf', 'tdvYazma', 'tdvKagit', 'uob'], museum: 'birmingham' },
  { id: 'ink', src: ['tdvMurekkep', 'igi', 'wikiIgi'] },
  { id: 'qalam', src: ['tdvKalem'] },
  { id: 'ruling', src: ['tdvMushaf', 'tdvYazma', 'tdvHat'] },
  { id: 'writing', src: ['tdvMushaf', 'tdvMurekkep'] },
  { id: 'illumination', src: ['tdvTezhip1', 'tdvTezhip2', 'tdvAltin', 'tdvBedahsan', 'tdvMurekkep', 'tdvMushaf'], museum: 'met2006' },
  { id: 'binding', src: ['tdvCilt', 'tdvYazma', 'met37_142'], museum: 'met37' },
]
export const STEP_IDS = MS_STEPS.map(s => s.id)

// ── Muzey nümunələri — tarix və material MUZEYİN YAZDIĞI KİMİ (`when`/`medium` ingiliscə, tərcümə olunmur) ──
export const MS_MUSEUM = [
  { id: 'birmingham', src: 'uob', when: 'parchment radiocarbon-dated to AD 568–645 (95.4% accuracy)', medium: 'Two parchment leaves; parts of Suras 18 to 20; ink; Hijazi script' },
  { id: 'blue', src: 'met2004_88', when: 'second half 9th–mid-10th century', medium: 'Gold and silver on indigo-dyed parchment' },
  { id: 'met37', src: 'met37_142', when: 'late 9th–early 10th century', medium: 'Main support: ink, opaque watercolor, and gold on parchment; Binding: leather; tooled' },
  { id: 'met2006', src: 'met2006_212', when: 'ca. 1320', medium: 'Main support: Ink, opaque watercolor, and gold on paper; Binding: Leather; tooled' },
  { id: 'flap', src: 'met1970_62', when: '14th century', medium: 'Leather, silk, and gold; cut, tooled' },
  { id: 'met1980', src: 'met1980_603', when: 'dated 1268 AH/1851–52 CE', medium: 'Ink, opaque watercolor, and gold on paper; leather binding' },
]

// ── 1. Yazı səthi ──
export const SURFACES = ['paper', 'parchment']

// ── 2. Mürəkkəb ──
// İs mürəkkəbi (TDV «Mürekkep»): 1 hissə is : 4 hissə ərəb zamkı; 4-dən az — əl dəyəndə çıxır, qaralır;
// 5 — parlaq, amma axını azalır, çətin yazılır, zamanla çatlaya bilər; yazının növünə görə 8–10 qat sulandırılır;
// çox sulu — qara yerinə boz.
export const GUM_PARTS = [3, 4, 5]
export const WATER = ['none', 'right', 'much']
// Mazı (dəmir-mazı) mürəkkəbi: tannin (mazı) + vitriol (dəmir sulfat) + zamk + su (Iron Gall Ink Website);
// zamk qatılan məhlul solğun bozdur, yazıdan sonra havada tündləşib bənövşəyi-qara olur (Wikipedia).
export const GALL_STEPS = ['gall', 'vitriol', 'gum', 'air']

export const INK_COLORS = {
  black: '#16120e',
  grey: '#8b867d',
  pale: '#b9b6ad',
  clear: '#dcdcd4',
  purple: '#2b1f33',
}

/** İs mürəkkəbi: { color, notes: ['gum3'|'gum4'|'gum5', 'waterNone'|'waterRight'|'waterMuch'], ok } */
export function sootInk(gum = 4, water = 'right') {
  const g = GUM_PARTS.includes(gum) ? gum : 4
  const w = WATER.includes(water) ? water : 'right'
  const color = w === 'much' ? INK_COLORS.grey : INK_COLORS.black
  const notes = [`gum${g}`, w === 'none' ? 'waterNone' : w === 'much' ? 'waterMuch' : 'waterRight']
  return { color, notes, ok: g === 4 && w === 'right' }
}

/** Mazı mürəkkəbi: n — neçə addım edilib (0…4). writable — zamk qatılıb (n ≥ 3) */
export function gallInk(n = 4) {
  const k = Math.max(0, Math.min(GALL_STEPS.length, Math.floor(Number(n) || 0)))
  const color = k === 0 ? null : k === 1 ? INK_COLORS.clear : k < 4 ? INK_COLORS.pale : INK_COLORS.purple
  return { stage: k, color, writable: k >= 3, done: k === 4 }
}

/** Yazı addımında işlənən rəng: { color, from? (mazı — solğundan tündə), fallback } */
export function writingInk(ink) {
  if (ink?.type === 'gall') {
    const g = gallInk(ink.gall)
    if (g.writable) return { color: INK_COLORS.purple, from: INK_COLORS.pale, fallback: false }
    return { color: INK_COLORS.black, fallback: true }
  }
  return { color: sootInk(ink?.gum, ink?.water).color, fallback: false }
}

// ── 3. Qamış qələm ──
// TDV «Kalem»: düz kəsilmiş qələmin yazısı möhkəm (metanetli), çox əyri kəsilmişin yazısı zəif, amma şirin
// (halavetli); ikisinin ortası ən yaxşısıdır. ŞƏKİLDƏKİ bucaqlar sxematikdir — mənbə dərəcə vermir.
export const CUTS = ['straight', 'middle', 'oblique']
export const CUT_DRAW = { straight: 0, middle: 14, oblique: 28 } // yalnız şəkil üçün (dərəcə iddiası deyil)
export const CUT_STEPS = ['node', 'scoop', 'tongue', 'slit', 'cut']

// ── 4–6. Səhifənin quruluşu (viewBox 0 0 300 400) ──
export const PAGE = { x: 20, y: 16, w: 260, h: 368 }
export const BLOCK = { x0: 58, x1: 248 } // yazı sahəsi (sxematik)
export const LINES = Array.from({ length: 11 }, (_, i) => 108 + i * 24)
export const HEAD = { x: 58, y: 44, w: 190, h: 40 }
export const WRITE_PASSES = ['text', 'harakat', 'marks'] // TDV «Mushaf»: mətn → hərəkə (incə qələm) → qırmızı səcavənd
export const ILLUM_LAYERS = ['design', 'gold', 'colors', 'outline', 'ground'] // TDV «Tezhip» klassik sıra

/**
 * Mücərrəd «yazı xətti» — yalnız yumşaq dalğalı əsas xətt (ştrix, ilmə yoxdur — hərfə bənzəməsin). YAZI DEYİL.
 * Sağdan sola çəkilir (ərəb yazısı kimi): x1 → x0. Qaytarır: SVG path.
 */
export function strokePath(x0, x1, y, seed = 0) {
  const n = Math.max(3, Math.floor((x1 - x0) / 10))
  const step = (x1 - x0) / n
  let d = `M${x1.toFixed(1)} ${y.toFixed(1)}`
  for (let k = 0; k < n; k++) {
    const m = (k + seed) % 6
    d += ` q${(-step / 2).toFixed(1)} ${m % 2 ? 3 : -2} ${(-step).toFixed(1)} 0`
  }
  return d
}

/**
 * Bir sətrin «söz qrupları» (sağdan sola) və aralarındakı boşluqlar (dayanaq rozetləri üçün).
 * Deterministikdir — prerender və brauzer eyni şəkli çəkir.
 */
export function lineGroups(i) {
  const { x0, x1 } = BLOCK
  const cuts = [[0.46], [0.3, 0.68], [0.58], [0.24, 0.52, 0.8], [0.4]][i % 5]
  const pts = [x1, ...cuts.map(c => x1 - (x1 - x0) * c), x0]
  const groups = []
  for (let k = 0; k < pts.length - 1; k++) groups.push({ a: pts[k] - (k ? 7 : 0), b: pts[k + 1] + (k < pts.length - 2 ? 7 : 0) })
  // dayanaq yeri — ilk boşluğun ortası, hər ikinci sətirdə
  const stop = i % 2 === 1 ? +(pts[1]).toFixed(1) : null
  return { groups, stop }
}
