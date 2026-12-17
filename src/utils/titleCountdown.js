// ═══════════════════════════════════════════════════════
// Namaz səhifəsi: vərəq FONDA olanda başlıqda növbəti namaza qalan vaxt (dəqiqə dəqiqliyi)
//   "Əsr: 1:25 qaldı · <səhifənin başlığı>"
// Yalnız vərəq gizli olanda yazılır (görünəndə səhifə özü geri sayımı göstərir; axtarış robotu
// və testlər əsl başlığı görür), dəqiqədə ən çox bir dəfə dəyişir, qayıdanda əsl başlıq bərpa olunur.
// İşlədən: hooks/useTitleCountdown (PrayerPage). tests/unit/title-countdown.test.js
// ═══════════════════════════════════════════════════════

const LEFT = {
  az: (name, hm) => `${name}: ${hm} qaldı`,
  en: (name, hm) => `${name}: ${hm} left`,
  ru: (name, hm) => `${name}: осталось ${hm}`,
  tr: (name, hm) => `${name}: ${hm} kaldı`,
  ar: (name, hm) => `${name}: بقي ${hm}`,
}

/** Qalan ms → "S:DD" (yuxarı yuvarlaqlaşdırılmış dəqiqə: 59 s → "0:01") */
export function hmLeft(ms) {
  const m = Math.max(0, Math.ceil((Number(ms) || 0) / 60000))
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

/** Başlığın önündəki hissə; ad və ya vaxt yoxdursa '' */
export function countdownLabel(name, msLeft, lang) {
  if (!name || !Number.isFinite(msLeft) || msLeft < 0) return ''
  const f = LEFT[lang] || LEFT.en
  return f(name, hmLeft(msLeft))
}

export const TITLE_SEP = ' · '
