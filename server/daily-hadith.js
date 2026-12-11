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
  const text = h.t[L] || h.t.en
  const credit = heCredit(h.t[L] ? L : 'en')
  const body = L === 'ar' ? text : `${text}\n— ${credit}`
  const link = L === 'az' ? `/hadith/${h.id}` : `/${L}/hadith/${h.id}`
  return { title, body, link }
}

module.exports = { LIST, TITLE, HE_BY, heUrl, heCredit, hadithForDate, buildHadithMessage, langOf }
