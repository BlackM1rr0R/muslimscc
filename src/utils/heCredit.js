// ═══════════════════════════════════════════════════════
// HadeethEnc.com tərcüməsinin istinadı (sahibin qərarı, 2026-12-11)
//
// Saytda hədis tərcüməsi YALNIZ HadeethEnc.com-dandır (açıq lisenziya; şərtləri: məzmunu dəyişməmək, publisher və
// mənbəni aydın göstərmək, versiyanı qeyd etmək). Hər göstərilən tərcümənin yanında bu istinad + HadeethEnc
// səhifəsinə keçid olur (tests/unit/hadith-licensed-translations.test.js). Tərcümə yoxdursa — HE_NONE qeydi.
// Əlavə dillərdə yazı "en" sətrinin lüğət tərcüməsidir (pickUi).
// ═══════════════════════════════════════════════════════
import { HADITH_HE_VERSION } from '../data/hadithFull.js'

// lang-ok[HadeethEnc]: layihənin xüsusi adı
export const HE_CREDIT = {
  az: { by: 'Tərcümə: HadeethEnc.com — Tərcümə olunmuş Peyğəmbər hədisləri ensiklopediyası', ver: 'versiya', none: 'Bu dildə lisenziyalı tərcümə yoxdur', open: 'HadeethEnc.com-da aç' }, // lang-ok[HadeethEnc,ensiklopediyası]: xüsusi ad (sahibin mətni)
  en: { by: 'Translation: HadeethEnc.com — Encyclopedia of Translated Prophetic Hadiths', ver: 'version', none: 'No licensed translation is available in this language', open: 'Open on HadeethEnc.com' }, // lang-ok[HadeethEnc,ensiklopediyası]: xüsusi ad (sahibin mətni)
  ru: { by: 'Перевод: HadeethEnc.com — Энциклопедия переведённых пророческих хадисов', ver: 'версия', none: 'Лицензированного перевода на этом языке нет', open: 'Открыть на HadeethEnc.com' }, // lang-ok[HadeethEnc,ensiklopediyası]: xüsusi ad (sahibin mətni)
  tr: { by: 'Tercüme: HadeethEnc.com — Tercüme Edilmiş Nebevî Hadisler Ansiklopedisi', ver: 'sürüm', none: 'Bu dilde lisanslı tercüme yok', open: 'HadeethEnc.com’da aç' }, // lang-ok[HadeethEnc,ensiklopediyası]: xüsusi ad (sahibin mətni)
  ar: { by: 'الترجمة: موسوعة الأحاديث النبوية المترجمة (HadeethEnc.com)', ver: 'الإصدار', none: 'لا توجد ترجمة مرخّصة بهذه اللغة', open: 'افتح في HadeethEnc.com' }, // lang-ok[HadeethEnc,ensiklopediyası]: xüsusi ad (sahibin mətni)
}

/** HadeethEnc səhifəsi (dilin öz versiyası) */
export const heUrl = (lang, id) => `https://hadeethenc.com/${encodeURIComponent(lang)}/browse/hadith/${encodeURIComponent(id)}`

/** Tərcümənin versiyası (rəsmi CSV başlığından) — yoxdursa null */
export const heVersion = (lang) => HADITH_HE_VERSION[lang] || null

