// ═══════════════════════════════════════════════════════
// "Şam işığı" — gecə oxu rejimi (/quran/<surə> və /mushaf) üçün saf hesablamalar və seçim.
// Komponent: src/components/quran/CandleLight.jsx (tənbəl yüklənir). tests/unit/candle-light.test.js
//
// • Ekranın kənarları isti qaranlıqla örtülür (sabit qat, radial gradient); oxunan və ya
//   ekranın ortasındakı ayənin üstündə "dəlik" + isti işıq qalır. Qat yalnız transform ilə gəzir.
// • Kontrast: qatın ən tünd yeri belə (VEIL_MAX) mətnin AA (4.5:1) kontrastını pozmur — aktiv
//   ayə hətta dəlikdən çıxsa da oxunaqlı qalır (test həm açıq, həm tünd mövzunun rəngləri ilə).
// • Cihaz səviyyəsində görünüş seçimidir (şrift ölçüsü kimi) — profil açarı deyil; susmaya görə
//   SÖNÜLÜ. Prerender ilə eyni ilk render üçün səhifə bunu mount-dan SONRA oxuyur.
// ═══════════════════════════════════════════════════════

export const CANDLE_KEY = 'quran_candle'

/** Qatın rəngi (isti, demək olar qara qəhvəyi) və ən tünd şəffaflığı */
export const VEIL_RGB = [18, 10, 3]
export const VEIL_MAX = 0.38
/** İşığın rəngi (şam alovu) və mərkəzdəki şəffaflığı */
export const GLOW_RGB = [255, 176, 82]
export const GLOW_MAX = 0.1

const safeStorage = () => { try { return globalThis.localStorage } catch { return null } }

/** Şam işığı açıqdırmı (yalnız "1" — açıq; yaddaş bağlıdırsa — sönülü) */
export function readCandleOn() {
  try { return safeStorage()?.getItem(CANDLE_KEY) === '1' } catch { return false }
}
/** Seçimi yadda saxla (yaddaş bağlıdırsa səssizcə keçir) */
export function writeCandleOn(on) {
  try { safeStorage()?.setItem(CANDLE_KEY, on ? '1' : '0') } catch { /* yaddaş bağlıdır */ }
}

/**
 * Hədəfin (ayə kartı, sətir) ekrandakı düzbucağı → qatın mərkəzi (px).
 * Qat 2×ekran ölçüsündədir və mərkəzi hədəfin mərkəzinə qoyulur; ekranı həmişə tam örtməsi
 * üçün mərkəz ekranın daxilinə sıxılır. Hədəf yoxdursa — ekranın ortası.
 */
export function glowCenter(rect, vw, vh) {
  if (!rect || !(vw > 0) || !(vh > 0)) return { x: (vw || 0) / 2, y: (vh || 0) / 2 }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
  // Ekrandan böyük hədəfdə görünən hissənin ortası (uzun ayə)
  const top = clamp(rect.top, 0, vh)
  const bottom = clamp(rect.top + rect.height, 0, vh)
  const y = bottom > top ? (top + bottom) / 2 : clamp(rect.top + rect.height / 2, 0, vh)
  const x = clamp(rect.left + rect.width / 2, 0, vw)
  return { x: Math.round(x), y: Math.round(y) }
}

/** Mərkəz → qatın transform-u (qat left:0, top:0, ölçü 200vw × 200vh) */
export function veilTransform(c, vw, vh) {
  return `translate3d(${Math.round(c.x - vw)}px, ${Math.round(c.y - vh)}px, 0)`
}

// ── Kontrast (WCAG 2.x) ──
const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
export function hexRgb(hex) {
  const h = hex.replace('#', '')
  const f = h.length === 3 ? h.split('').map(x => x + x).join('') : h
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16))
}
export function luminance([r, g, b]) { return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) }
export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}
/** rgb üstünə rəngli şəffaf qat (alpha) */
export function over(rgb, top, alpha) { return rgb.map((c, i) => c * (1 - alpha) + top[i] * alpha) }

/**
 * Ən pis hal: dəlikdən kənara doğru işıq azalır (GLOW_MAX → 0), qat artır (0 → VEIL_MAX);
 * hər addımda mətn və fon eyni qatların altındadır → ən kiçik kontrast nisbəti.
 * Rejimin AA zəmanətini test bununla yoxlayır (aktiv ayə dəlikdən çıxsa da).
 */
export function worstContrast(textHex, bgHex, steps = 20) {
  let min = Infinity
  for (let i = 0; i <= steps; i++) {
    const s = i / steps
    const lay = (hex) => over(over(hexRgb(hex), GLOW_RGB, GLOW_MAX * (1 - s)), VEIL_RGB, VEIL_MAX * s)
    min = Math.min(min, contrast(lay(textHex), lay(bgHex)))
  }
  return min
}

/** Düymə yazıları (5 əsas dil; qalan dillər — src/i18n/<dil>.json) */
export const CANDLE_LABELS = {
  az: { label: 'Şam işığı', hint: 'Gecə oxusu: kənarlar qaralır, oxunan ayə isti işıqda qalır' },
  en: { label: 'Candle light', hint: 'Night reading: the edges dim and the verse you are reading stays in a warm glow' },
  ru: { label: 'Свет свечи', hint: 'Ночное чтение: края затемняются, читаемый аят остаётся в тёплом свете' },
  tr: { label: 'Mum ışığı', hint: 'Gece okuması: kenarlar kararır, okunan ayet sıcak bir ışıkta kalır' },
  ar: { label: 'ضوء الشمعة', hint: 'قراءة ليلية: تُعتِم الأطراف وتبقى الآية التي تقرؤها في ضوء دافئ' },
}
