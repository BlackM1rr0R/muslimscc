// ═══════════════════════════════════════════════════════
// Hədisin AI tərcüməsi (sahibin qərarı, 2026-12-14)
//
// HadeethEnc (HE) tərcüməsi olmayan dildə hədis AI tərcüməsi ilə göstərilir — HƏMİŞƏ etiketlə
// («Süni intellekt tərcüməsi — əsli ərəbcədir»). Saxlanma ayrıcadır: src/data/hadithMt/<dil>.json
// (scripts/build-hadith-mt.mjs) → hədis qeydinin mt sahəsi (hadiths.js-in text / he sahələrinə YAZILMIR).
//   • HE həmişə üstündür (həmin dildə HE varsa AI göstərilmir).
//   • Ərəbcədə tərcümə yoxdur.
//   • 44 əlavə dil: HE yoxdursa ingiliscə AI tərcüməsi, ingiliscə etiketlə.
//   • İndeksləmə dəyişmir: yalnız AI tərcüməsi olan dil versiyası noindex qalır (seo/routes.js → hadithIndexLangs, HE).
// Yoxlama: tests/unit/hadith-mt.test.js
// ═══════════════════════════════════════════════════════

export const MT_LANGS = ['az', 'en', 'ru', 'tr']

// Etiket (ərəbcədə yoxdur — tərcümə göstərilmir); əlavə dillərdə ingiliscə
export const MT_LABEL = {
  az: 'Süni intellekt tərcüməsi — əsli ərəbcədir', // lang-ok: ərəbcədə tərcümə göstərilmir — etiket yoxdur (sahibin qərarı)
  en: 'AI translation — the Arabic is the original',
  ru: 'Перевод ИИ — оригинал на арабском',
  tr: 'Yapay zekâ çevirisi — aslı Arapçadır',
}

/** Etiketin dili: əsas dil özü, əlavə dil — en */
export const mtLabelLang = (lang) => (MT_LABEL[lang] ? lang : 'en')
/** Etiket mətni ('' — ərəbcə) */
export const mtLabel = (lang) => (lang === 'ar' ? '' : MT_LABEL[mtLabelLang(lang)])

const pick = (v, l) => (v && typeof v === 'object' ? v[l] : v)

/**
 * Hədisin göstəriləcək tərcüməsi:
 *   { kind: 'he', text, lang, he } — HadeethEnc (istinadı ilə: HeCredit)
 *   { kind: 'mt', text, lang }     — AI tərcüməsi (etiketlə: MT_LABEL)
 *   null                           — tərcümə yoxdur (ərəbcə və ya heç biri)
 * h.text / h.mt — sətir (cari dilin) və ya { az, en, ru, tr }; h.he — HE id; h.mtLang — mt sətrinin dili (əlavə dil
 * siyahısında 'en'). trLang — tərcümənin dili (susmaya görə lang).
 */
export function hadithTr(h, lang, trLang) {
  if (!h || lang === 'ar') return null
  const l = trLang || lang
  if (l === 'ar') return null
  const he = String(pick(h.text, l) || '').trim()
  if (he && h.he && he !== String(h.ar || '').trim()) return { kind: 'he', text: he, lang: l, he: h.he }
  if (!h.mt) return null
  if (typeof h.mt === 'object') {
    const ml = h.mt[l] ? l : (MT_LANGS.includes(l) ? null : 'en')
    const t = ml ? String(h.mt[ml] || '').trim() : ''
    return t ? { kind: 'mt', text: t, lang: ml } : null
  }
  const t = String(h.mt).trim()
  return t ? { kind: 'mt', text: t, lang: h.mtLang || l } : null
}

/** Mətn çıxışı (paylaşma, bildiriş): tərcümə + etiket sətri. tr — hadithTr nəticəsi. */
export const mtWithLabel = (tr) => (tr?.kind === 'mt' ? `${tr.text}\n— ${mtLabel(tr.lang)}` : tr?.text || '')
