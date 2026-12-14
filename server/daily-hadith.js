// "Günün hədisi" push-unun saf köməkçiləri (tests/unit/daily-hadith.test.js)
//
// Siyahı: server/daily-hadith-data.js (scripts/build-daily-hadith.mjs — yalnız
// səhih, saytda səhifəsi olan hədislər; ərəbcə — hadith-api matnı, tərcümə — YALNIZ
// HadeethEnc.com, dəyişdirilmədən və kəsilmədən, istinadla: HE_BY + heUrl). Göndərmə
// "Günün ayəsi" ilə eyni saatda (prefs.daily.hour), ayrıca seçimlə
// (prefs.daily.hadith) — server.js → dailyAyahTick.
'use strict'

const LIST = require('./daily-hadith-data')
const { dayNumber } = require('./daily-ayah')

const LANGS = ['az', 'en', 'ru', 'tr', 'ar']
// /hadith/<id> səhifələri yalnız 5 əsas dildə var (seo/routes.js → coreOnly)
const TITLE = { az: 'Günün hədisi', en: 'Hadith of the day', ru: 'Хадис дня', tr: 'Günün hadisi', ar: 'حديث اليوم' }
/** HadeethEnc.com tərcüməsinin qısa istinadı (lisenziya: mənbə göstərilməlidir) — ərəbcədə tərcümə yoxdur */
const HE_BY = { az: 'Tərcümə: HadeethEnc.com', en: 'Translation: HadeethEnc.com', ru: 'Перевод: HadeethEnc.com', tr: 'Tercüme: HadeethEnc.com' }
const heUrl = (lang, id) => `https://hadeethenc.com/${encodeURIComponent(lang)}/browse/hadith/${encodeURIComponent(id)}`
/** Tərcümənin istinad sətri: "Tərcümə: HadeethEnc.com (v1.31.0)" | '' (ərəbcə) */
const heCredit = (lang) => {
  if (!HE_BY[lang]) return ''
  const v = LIST.HE_VERSION && LIST.HE_VERSION[lang]
  return v ? `${HE_BY[lang]} (v${v})` : HE_BY[lang]
}
// AI tərcüməsinin etiketi (sahibin qərarı, 2026-12-14) — src/utils/hadithMt.js → MT_LABEL ilə eyni
// (tests/unit/hadith-mt.test.js). Əlavə dildə ingiliscə; ərəbcədə tərcümə yoxdur.
const MT_LABEL = { az: 'Süni intellekt tərcüməsi — əsli ərəbcədir', en: 'AI translation — the Arabic is the original', ru: 'Перевод ИИ — оригинал на арабском', tr: 'Yapay zekâ çevirisi — aslı Arapçadır' }

/**
 * Hədisin tərcüməsi dildə: { text, kind: 'he' | 'mt', lang } | null (ərəbcə). HE (h.t) həmişə üstündür; yoxdursa AI
 * (h.mt). Dildə heç biri yoxdursa (əlavə dil) — ingiliscə (HE, yoxdursa AI).
 */
function trOf(h, lang) {
  if (lang === 'ar') return null
  const one = (l) => (h.t && h.t[l] ? { text: h.t[l], kind: 'he', lang: l } : h.mt && h.mt[l] ? { text: h.mt[l], kind: 'mt', lang: l } : null)
  return one(lang) || one('en')
}
/** Tərcümənin istinad / etiket sətri: HE — "Tərcümə: HadeethEnc.com (v…)", AI — MT_LABEL */
const trCredit = (tr) => (!tr ? '' : tr.kind === 'mt' ? MT_LABEL[tr.lang] || MT_LABEL.en : heCredit(tr.lang))

const STEP = 389   // siyahı uzunluğu ilə qarşılıqlı sadə — ardıcıl günlərdə qonşu hədislər düşməsin

const gcd = (a, b) => (b ? gcd(b, a % b) : a)

/** Yerli tarixə görə günün hədisi — hamı eyni tarixdə eyni hədisi alır. */
function hadithForDate(dateKey, list = LIST) {
  const n = list.length
  if (!n) return null
  const step = gcd(STEP, n) === 1 ? STEP : 1
  const i = (((dayNumber(dateKey) * step) % n) + n) % n
  return list[i]
}

const langOf = (lang) => (LANGS.includes(lang) ? lang : 'en')

/** Bildiriş: { title, body, link } */
function buildHadithMessage(lang, h) {
  const L = langOf(lang)
  const title = `📜 ${TITLE[L]} — ${h.src[L] || h.src.en}`
  // Mətn KƏSİLMİR (HadeethEnc şərti — dəyişiklik/silmə yoxdur): siyahı build zamanı TEXT_MAX-a sığanlardan seçilir
  // AI tərcüməsi (HE yoxdursa) — etiket sətri ilə
  const tr = trOf(h, L)
  const body = L === 'ar' ? h.t.ar : `${tr.text}\n— ${trCredit(tr)}`
  const link = L === 'az' ? `/hadith/${h.id}` : `/${L}/hadith/${h.id}`
  return { title, body, link }
}

module.exports = { LIST, TITLE, HE_BY, MT_LABEL, heUrl, heCredit, trOf, trCredit, hadithForDate, buildHadithMessage, langOf }
