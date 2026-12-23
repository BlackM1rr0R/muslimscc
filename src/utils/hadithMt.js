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

// ── II mərhələ (44 əlavə dil, hazırlıq 2026-12-20) ──
// Əlavə dilin öz AI tərcüməsi (ərəbcədən) public/data/hadith-mt/<dil>.json-dadır: { src: 'ai', label, t: { id: mətn } }
// (scripts/build-hadith-mt.mjs --extra). Dil YALNIZ fayl repoya düşəndən sonra MT2_LANGS-ə əlavə olunur (əks halda
// brauzer mövcud olmayan faylı istəyərdi). Siyahıda olmayan əlavə dil əvvəlki kimidir: ingiliscə AI tərcüməsi + etiket.
export const MT2_LANGS = ['am', 'as', 'bn', 'bs', 'de', 'es', 'fa', 'fr', 'gu', 'ha', 'hi', 'id', 'it', 'ja', 'km', 'kn', 'ku', 'ky', 'ml', 'ms', 'nl', 'om', 'pa', 'ps', 'pt', 'ro', 'rw', 'si', 'so', 'sq', 'sr', 'sv', 'sw', 'ta', 'te', 'tg', 'th', 'tl', 'ug', 'ur', 'uz', 'vi', 'yo', 'zh']
// Faylın etiketi (həmin dildə) — yüklənəndə qeyd olunur (utils/hadithData.js); qeyd olunmayıbsa ingiliscə etiket
const MT2_LABEL = {}
export function setMtLabel(lang, text, langs = MT2_LANGS) {
  const t = String(text || '').trim()
  if (langs.includes(lang) && t) MT2_LABEL[lang] = t
}

/**
 * Əlavə dilin siyahısı (utils/hadithData.js → loadExtra; saf — tests/unit/hadith-mt2.test.js):
 *   heT — HadeethEnc { heId: mətn }; mt2 — II mərhələnin AI tərcüməsi { saytId: mətn } (yoxdursa null).
 * HE həmişə üstündür; HE yoxdursa həmin dilin AI tərcüməsi (mtLang = dil), o da yoxdursa ingiliscə AI tərcüməsi.
 */
export function mergeExtraList(list, l, heT = {}, mt2 = null) {
  return list.map(({ mt, ...h }) => {
    const text = (h.he && heT[h.he]) || ''
    if (text) return { ...h, text }
    const own = mt2 && mt2[h.id]
    if (own) return { ...h, text: '', mt: own, mtLang: l }
    return { ...h, text: '', ...(mt ? { mt, mtLang: 'en' } : {}) }
  })
}

/** Etiketin dili: əsas dil özü; II mərhələnin etiketi yüklənmiş əlavə dil — özü; qalan əlavə dil — en */
export const mtLabelLang = (lang) => (MT_LABEL[lang] || MT2_LABEL[lang] ? lang : 'en')
/** Etiket mətni ('' — ərəbcə) */
export const mtLabel = (lang) => (lang === 'ar' ? '' : MT_LABEL[lang] || MT2_LABEL[lang] || MT_LABEL.en)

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

/**
 * Hədisin bu dildə ÖZ tərcüməsi varmı? (sahibin qərarı, 2026-12-24: tərcüməsi olmayan hədis siyahılarda göstərilmir)
 * Ərəbcə — həmişə bəli. HE və ya etiketli AI tərcüməsi — yalnız HƏMİN dildə (trLang || lang) olarsa; başqa dilə
 * düşmə (məs. /de-də ingiliscə AI tərcüməsi) sayılmır. Admin hədisi (_custom) öz mətni ilə göstərilir.
 */
export function hasOwnTr(h, lang, trLang) {
  if (!h) return false
  if (h._custom || lang === 'ar') return true
  const l = trLang || lang
  if (l === 'ar') return true
  const tr = hadithTr(h, lang, l)
  return !!tr && tr.lang === l
}

/** Mətn çıxışı (paylaşma, bildiriş): tərcümə + etiket sətri. tr — hadithTr nəticəsi. */
export const mtWithLabel = (tr) => (tr?.kind === 'mt' ? `${tr.text}\n— ${mtLabel(tr.lang)}` : tr?.text || '')
