// ═══════════════════════════════════════════════════════
// «Ayəyə keç» seçicisi (components/quran/AyahJump.jsx) — saf köməkçilər. 2026-12-10
// Əvvəl panel rəqəm sahəsi + 286 düymədən ibarət şəbəkə idi (uzun surədə yöndəmsiz).
// İndi bir combobox: rəqəm yazmaq siyahını süzür, siyahıdan seçmək də olur.
// tests/unit/ayah-picker.test.js
// ═══════════════════════════════════════════════════════

// Ərəb-hind (٠–٩) və fars (۰–۹) rəqəmləri → ASCII: ərəb klaviaturası ilə yazılan «٥٠» = 50
const AR0 = 0x0660
const FA0 = 0x06F0
export function normDigits(s) {
  return String(s ?? '').replace(/[٠-٩۰-۹]/g, (c) => {
    const code = c.charCodeAt(0)
    return String(code - (code >= FA0 ? FA0 : AR0))
  }).replace(/[^0-9]/g, '')
}

/**
 * Süzülmüş ayə nömrələri (artan sıra): boş sorğu — hamısı; «5» → 5, 50–59, … (nömrə sorğu ilə başlayır).
 * Dəqiq uyğun gələn nömrə həmişə birinci olur (artan sırada ən qısası odur).
 */
export function ayahMatches(total, query) {
  const t = Math.max(0, Math.floor(Number(total) || 0))
  const q = normDigits(query).replace(/^0+/, '')
  const out = []
  for (let n = 1; n <= t; n++) {
    if (!q || String(n).startsWith(q)) out.push(n)
  }
  return out
}

/** Yazılmış dəyər → keçilə bilən ayə nömrəsi və ya null (1…total) */
export function parseAyah(value, total) {
  const d = normDigits(value)
  if (!d) return null
  const n = Number(d)
  return Number.isInteger(n) && n >= 1 && n <= total ? n : null
}

/** Ayənin ilk sözləri (yalnız mətn artıq yüklənibsə — çağıran verir); uzundursa «…» */
export function previewWords(text, count = 7) {
  const words = String(text || '').replace(/<[^>]*>/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  return words.length > count ? `${words.slice(0, count).join(' ')}…` : words.join(' ')
}

/** Ox düymələri ilə aktiv elementin yeni indeksi (siyahının hüdudlarında) */
export function moveActive(index, key, length) {
  if (!length) return -1
  const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[key]
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  if (!step) return index
  if (index < 0) return step > 0 ? 0 : length - 1
  return Math.min(length - 1, Math.max(0, index + step))
}
