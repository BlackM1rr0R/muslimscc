// ═══════════════════════════════════════════════════════
// /sebil — «Səbil: Osmanlı su çeşməsi» — məlumat (dildən asılı olmayan hissə).
// QAYDA: hər tarixi iddianın mənbəsi var (SB_SRC). Mənbədə olmayan heç nə yazılmır;
// mənbələr fərqli məlumat verəndə (məs. memar adı) o məlumat göstərilmir.
// Taksim maksemi: TDV 1732 (kitabə h. 1145 = 1732–33), Vikipediya 1731 — TDV götürülüb, lülə sayları (TDV 10/10/4, Vikipediya 18/18/5) göstərilmir.
// Hekimoğlu: külliyə 1734–1735 (iki Vikipediya), TDV səbili 1733 verir — mətndə qeyd olunur.
// Mənbə adları xarici dildədir — lang atributu ilə (routes.spec «başqa dilin izi» testi).
// Mətnlər: sebilText.js (5 əsas dil).
// ═══════════════════════════════════════════════════════

export const SB_SRC = {
  wSabil: { label: 'Wikipedia — Sabil (fountain)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Sabil_(fountain)' },
  wWaqf: { label: 'Wikipedia — Waqf', lang: 'en', url: 'https://en.wikipedia.org/wiki/Waqf' },
  wAhmed3: { label: 'Wikipedia — Fountain of Ahmed III', lang: 'en', url: 'https://en.wikipedia.org/wiki/Fountain_of_Ahmed_III' },
  trAhmed3: { label: 'Vikipedi — III. Ahmed Çeşmesi', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/III._Ahmed_%C3%87e%C5%9Fmesi' },
  wUskudar: { label: 'Wikipedia — Fountain of Ahmed III (Üsküdar)', lang: 'en', url: 'https://en.wikipedia.org/wiki/Fountain_of_Ahmed_III_(%C3%9Csk%C3%BCdar)' },
  wTophane: { label: 'Wikipedia — Tophane Fountain', lang: 'en', url: 'https://en.wikipedia.org/wiki/Tophane_Fountain' },
  trTophane: { label: 'Vikipedi — Tophane Çeşmesi', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/Tophane_%C3%87e%C5%9Fmesi' },
  wHekim: { label: 'Wikipedia — Hekimoğlu Ali Pasha Mosque', lang: 'en', url: 'https://en.wikipedia.org/wiki/Hekimo%C4%9Flu_Ali_Pasha_Mosque' },
  trHekim: { label: 'Vikipedi — Hekimoğlu Ali Paşa Camii', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/Hekimo%C4%9Flu_Ali_Pa%C5%9Fa_Camii' },
  trSinan: { label: 'Vikipedi — Koca Sinan Paşa Külliyesi', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/Koca_Sinan_Pa%C5%9Fa_K%C3%BClliyesi' },
  wTaksim: { label: 'Wikipedia — Taksim Square', lang: 'en', url: 'https://en.wikipedia.org/wiki/Taksim_Square' },
  trSebil: { label: 'Vikipedi — Sebil', lang: 'tr', url: 'https://tr.wikipedia.org/wiki/Sebil' },
  tdvSebil: { label: 'TDV İslâm Ansiklopedisi — Sebil', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/sebil' },
  tdvMaksem: { label: 'TDV İslâm Ansiklopedisi — Maksem', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/maksem' },
  tdvTaksim: { label: 'TDV İslâm Ansiklopedisi — Taksim Suları', lang: 'tr', url: 'https://islamansiklopedisi.org.tr/taksim-sulari' },
}

// ── Kəsikdəki hissələr (şəkildəki nömrə sırası ilə — suyun yolu) ──
export const SB_PARTS = [
  { id: 'maksem', src: ['tdvTaksim', 'tdvMaksem', 'wTaksim'] },
  { id: 'channel', src: ['tdvTaksim'] },
  { id: 'cistern', src: ['wSabil'] },
  { id: 'room', src: ['wSabil', 'wAhmed3'] },
  { id: 'window', src: ['wSabil', 'tdvSebil', 'wAhmed3'] },
  { id: 'cesme', src: ['wSabil', 'wTophane'] },
  { id: 'inscription', src: ['wAhmed3', 'trAhmed3'] },
]

// ── Vəqf: pul (gəlir) necə hərəkət edir — addımlar ──
export const SB_WAQF = [
  { id: 'founder', src: ['wWaqf'] },
  { id: 'property', src: ['wWaqf'] },
  { id: 'deed', src: ['wWaqf'] },
  { id: 'trustee', src: ['wWaqf'] },
  { id: 'spend', src: ['wSabil'] },
  { id: 'public', src: ['wSabil', 'tdvSebil'] },
]

// ── Xəritə: İstanbulun tanınmış su tikililəri ──
// lat/lon — mənbə məqalənin koordinatları (Vikipediya), xəritədə TƏXMİNİ yer.
// years — mənbədəki tarix (dəyişməz, dildən asılı deyil).
export const SB_PLACES = [
  { id: 'ahmed3', lat: 41.00825, lon: 28.98121, years: '1728', src: ['wAhmed3', 'trAhmed3'] },
  { id: 'kocasinan', lat: 41.00889, lon: 28.96806, years: '1594', src: ['trSinan'] },
  { id: 'hekimoglu', lat: 41.00612, lon: 28.935, years: '1734–1735', src: ['wHekim', 'trHekim', 'tdvSebil'] },
  { id: 'taksim', lat: 41.03694, lon: 28.98444, years: '1732', src: ['tdvTaksim', 'tdvMaksem'] },
  { id: 'tophane', lat: 41.0267, lon: 28.9812, years: '1732', src: ['wTophane', 'trTophane'] },
  { id: 'uskudar', lat: 41.02667, lon: 29.01528, years: '1728–1729', src: ['wUskudar'] },
]

// Taksim → Tophane: Taksim su yolunun Tophane–Fındıklı qolu (tdvTaksim; açılış — trTophane)
export const SB_BRANCH = ['taksim', 'tophane']

// ── Faktlar ──
export const SB_FACTS = [
  { id: 'tulip', src: ['wSabil'] },
  { id: 'women', src: ['wWaqf'] },
  { id: 'oldest', src: ['trSebil', 'tdvSebil'] },
  { id: 'today', src: ['wSabil'] },
]

// ── Su verməyin savabı — YALNIZ istinad (mətn və dərəcə yoxdur) ──
// content-reviewer yoxladı (2026-11-29): Nəsai 3664 (Albani: həsən). Əbu Davud 1681 götürüldü — mətni fərqlidir, dərəcəsi mübahisəlidir. Hədisin mətni yazılmır; saytdakı hədis səhifəsi (öz mənbəsi və dərəcəsi ilə)
// və sunnah.com keçidləri. Lazım deyilsə — SB_SHOW_HADITH_REF = false.
export const SB_SHOW_HADITH_REF = true
// 2026-12-11: /hadith/553 (Nəsai 3664) gizlədildi — ərəb mətni hadith-api-də hərfi təsdiqlənmədi (hadithSources.json → review).
// Saytdakı səhifəyə keçid yoxdur (null), yalnız sunnah.com istinadı qalır. Səhifə qayıdarsa — id-ni yenidən yaz.
export const SB_HADITH_ID = null
export const SB_HADITH_LINKS = [
  { label: 'sunnah.com — Sunan an-Nasa’i 3664', lang: 'en', url: 'https://sunnah.com/nasai:3664' },
]

// ── Sxematik xəritənin proyeksiyası (bərabər miqyas: 1° uzunluq ≈ cos(41°) · 1° en) ──
export const MAP = { w: 400, h: 240, lon0: 28.92, lat0: 41.045, kx: 400 / 0.11 }
MAP.ky = MAP.kx / Math.cos((41 * Math.PI) / 180)

/** Coğrafi koordinat → xəritə nöqtəsi */
export function project(lat, lon) {
  return [+((lon - MAP.lon0) * MAP.kx).toFixed(1), +((MAP.lat0 - lat) * MAP.ky).toFixed(1)]
}

// Sxematik xəritənin qurusu (əllə sadələşdirilmiş, təxmini sahil xətti)
// Quru: tarixi yarımada (cənub-qərb), Beyoğlu tərəfi (şimal), Asiya sahili (şərq) — viewBox 0 0 400 240
export const LAND = [
  'M0 0 H55 L73 24 L102 67 L138 101 L189 130 L242 142 L236 170 L218 202 L164 207 L109 202 L55 226 L0 236 Z',
  'M91 0 L109 24 L164 72 L204 111 L229 92 L247 63 L265 48 L284 29 L309 10 L320 0 Z',
  'M400 0 H392 L364 48 L338 87 L324 120 L327 145 L345 180 L364 217 L370 240 H400 Z',
]

export const srcList = (ids) => ids.map(id => SB_SRC[id]).filter(Boolean)
