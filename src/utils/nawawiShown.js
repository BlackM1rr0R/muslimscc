// ═══════════════════════════════════════════════════════
// Nəvəvinin 40 hədisi — bu dildə hansıları göstərilir (sahibin qərarı, 2026-12-24)
//
// Tərcüməsi olmayan hədis göstərilmir: nə ərəbcə tək kart + "tərcümə yoxdur" qeydi, nə başqa dilin tərcüməsi.
//   • ərəbcə — hamısı (orijinal mətn);
//   • az/en/ru/tr — yalnız həmin dildə HadeethEnc tərcüməsi olanlar (data/nawawi40.js → text[dil]);
//   • əlavə dillər (siteLang: de, fr, …) — Nəvəvi tərcümələri yalnız 4 dildədir: heç biri (ingiliscəyə düşülmür).
// Nömrələmə dəyişmir (h.n — Nəvəvinin öz nömrəsi). Yoxlama: tests/unit/nawawi-shown.test.js
// ═══════════════════════════════════════════════════════

export const NAWAWI_TR_LANGS = ['az', 'en', 'ru', 'tr']

/** trLang — saytın real dili (siteLang). list — NAWAWI_40 (və ya eyni formada { n, text: { dil: mətn } }). */
export function nawawiShown(list, trLang) {
  const arr = Array.isArray(list) ? list : []
  if (trLang === 'ar') return arr
  if (!NAWAWI_TR_LANGS.includes(trLang)) return []
  return arr.filter((h) => String(h?.text?.[trLang] || '').trim())
}
