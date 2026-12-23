// ═══════════════════════════════════════════════════════
// Günün dördlüyü — ayə, hədis, dua, zikr (saf funksiyalar, React-sız)
//
// Əvvəl DailyReminderBar.jsx-in içində idi; ana səhifənin «Günün oxusu» bloku
// (components/home/DailyRead.jsx), «Bu gün» paneli və hekayələr də işlətdiyi üçün
// bura köçürülüb — komponentin chunk-ı və CSS-i ilə birlikdə yüklənməsin.
// DailyReminderBar bu funksiyaları əvvəlki adları ilə yenidən ixrac edir.
//
// QAYDALAR:
//   • Yeni dini mətn YOXDUR: ayə/hədis/dua — build zamanı qurulan hovuzlardan
//     (utils/dailyPools.js: QUOTES, DUAS_DATA), zikr — data/dhikr.js, Nəvəvi hədisi —
//     data/nawawi40.js ("virtual:nawawi-home/<dil>"); admin «Günün məzmunu» (ayə, zikr).
//   • Seçim təqvim gününə bağlıdır (dayNumber) — o gün hamı eyni elementləri görür.
// tests/unit/daily-read.test.js
// ═══════════════════════════════════════════════════════
import { DHIKRS } from '../data/dhikr'
import { filled, tr } from '../config/brand'
import { pickUi, txt } from './uiText'

/** Yerli təqvim günü üzrə epoxadan keçən günlərin sayı */
export function dayNumber(d = new Date()) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

/** Günün indeksi (dairəvi, mənfi gündə də düzgün); boş siyahıda -1 */
export const dailyIndex = (len, day, offset = 0) =>
  len > 0 ? ((((day + offset) % len) + len) % len) : -1

/** «Günün oxusu»nun dörd kartı (sıra) və «bu günün kiçik addımı» — günə görə növbə ilə biri */
export const DAILY_KINDS = ['ayah', 'hadith', 'dua', 'dhikr']
// kinds — görünən kartlar (hədis kartı gizlidirsə onsuz; DailyRead). Massiv deyilsə (məs. .map(smallOfDay)) — dörd kart
export function smallOfDay(day, kinds) {
  const k = Array.isArray(kinds) && kinds.length ? kinds : DAILY_KINDS
  return k[dailyIndex(k.length, day)]
}

const pick = (pool, day, offset = 0) => {
  const i = dailyIndex(pool?.length || 0, day, offset)
  return i < 0 ? null : pool[i]
}

/**
 * Admin mətni cari dildə. Ərəb dilində başqa dilə düşmürük (ərəbcə orijinal
 * onsuz da göstərilir); admin "ərəbcə tərcümə"yə orijinalın özünü yazıbsa, təkrarlamırıq.
 */
const str = (v) => (typeof v === 'string' ? v.trim() : '')
const textFor = (obj, lang, original = '') => {
  if (lang !== 'ar') return str(tr(obj, lang))
  const t = str(obj?.ar)
  return t && t !== str(original) ? t : ''
}

/**
 * Günün 4 elementi.
 * @param {string} lang
 * @param {number} day   — dayNumber()
 * @param {object|null} admin — admin "Günün məzmunu" sənədi (subscribeToDailyContent)
 * @param {{AYAH_POOL,HADITH_POOL,DUA_POOL}} pools — cari dilin hovuzları (readDailyPools(lang))
 * @returns {{type,page,ar,name,text,source,idx?,target?}[]}
 *   zikr data/dhikr.js-dəndirsə: idx — DHIKRS indeksi, target — hədəf say (admin zikrində yoxdur)
 */
export function buildDailyItems(lang, day, admin, pools) {
  const { AYAH_POOL = [], HADITH_POOL = [], DUA_POOL = [] } = pools || {}
  // Tərcümə (t) build zamanı dilə görə seçilib: text[lang] || text.en (utils/dailyPools.js →
  // localizeDailyPools). Əlavə dildə (interfeys "en") lüğət əvvəlki kimi tətbiq olunur —
  // əvvəlki pickUi(text, lang, 'en') ilə eyni nəticə.
  const local = (t) => (lang === 'en' ? txt(t) : t)
  const items = []

  // 1) Günün ayəsi — admin doldurubsa onu, yoxsa QUOTES (cat: 'quran').
  //    Admin yalnız başqa dildə doldurubsa və bu dildə göstəriləcək heç nə yoxdursa — repo məlumatı.
  const aa = admin?.ayah
  const adminAyah = aa && (filled(aa.ar) || filled(aa.text))
    ? { type: 'ayah', page: 'quran', ar: str(aa.ar), name: '', text: textFor(aa.text, lang, aa.ar), source: str(aa.source) }
    : null
  if (adminAyah && (adminAyah.ar || adminAyah.text)) {
    items.push(adminAyah)
  } else {
    const q = pick(AYAH_POOL, day)
    if (q) items.push({ type: 'ayah', page: 'quran', ar: q.ar, name: '', text: lang === 'ar' ? '' : local(q.t), source: q.source })
  }

  // 2) Günün hədisi — QUOTES (cat: 'hadith'), mənbəsi ilə
  const h = pick(HADITH_POOL, day, 1)
  if (h) items.push({ type: 'hadith', page: 'hadith', ar: h.ar, name: '', text: lang === 'ar' ? '' : local(h.t), source: h.source })

  // 3) Günün duası — DUAS_DATA
  const d = pick(DUA_POOL, day, 2)
  if (d) items.push({ type: 'dua', page: 'duas', ar: d.ar, name: '', text: lang === 'ar' ? '' : local(d.t), source: d.source })

  // 4) Günün zikri — admin doldurubsa onu, yoxsa DHIKRS (fəzilətin mənbəyi data/dhikr.js-dəki source sahəsidir)
  const ad = admin?.dhikr
  const adminDhikr = ad && (filled(ad.ar) || filled(ad.translit))
    ? { type: 'dhikr', page: 'dhikr', ar: str(ad.ar), name: lang === 'ar' ? '' : str(ad.translit), text: textFor(ad.text, lang, ad.ar), source: '' }
    : null
  if (adminDhikr && (adminDhikr.ar || adminDhikr.name || adminDhikr.text)) {
    items.push(adminDhikr)
  } else {
    const zi = dailyIndex(DHIKRS.length, day, 3)
    const z = zi < 0 ? null : DHIKRS[zi]
    if (z) items.push({
      type: 'dhikr', page: 'dhikr', ar: z.arabic,
      // ərəb dilində ad elə ərəbcə zikrin özüdür — təkrar etmirik
      name: lang === 'ar' ? '' : (pickUi(z, lang, 'en')),
      text: z.virtue?.[lang] || z.virtue?.en || '',
      source: z.source || '',
      idx: zi,
      target: z.target,
    })
  }

  return items
}

/**
 * Nəvəvinin 40 hədisindən günün hədisi (HomeToday ilə eyni qayda: day % uzunluq).
 * ok — göstərilə bilərmi (2026-12-24: bu dildə tərcüməsi olmayan hədis göstərilmir): günün hədisi uyğun deyilsə
 * siyahıda ondan sonrakı ilk uyğun hədis; heç biri yoxdursa null.
 */
export function nawawiOfDay(list, day, ok) {
  const n = Array.isArray(list) ? list.length : 0
  const i = dailyIndex(n, day)
  if (i < 0) return null
  if (!ok) return list[i]
  for (let k = 0; k < n; k++) {
    const h = list[(i + k) % n]
    if (ok(h)) return h
  }
  return null
}

/**
 * «Günün oxusu» blokunun dörd elementi.
 *   ayah, dua, dhikr — buildDailyItems (admin «Günün məzmunu» nəzərə alınır);
 *   hadith — Nəvəvinin 40 hədisi (tam səhifədə lövbəri var: /nawawi40#h-N). Nəvəvi hələ
 *   yüklənməyibsə null — kart yer tutucu göstərir (hündürlük eynidir). Yüklənib, amma bu dildə
 *   tərcüməsi olan hədis yoxdursa (və ya nawawi = []) də null — DailyRead kartı göstərmir.
 * @param {Array|null} nawawi — "virtual:nawawi-home/<dil>" (n, he, title, ar, text, src)
 * @returns {{ ayah, hadith, dua, dhikr }}
 */
export function buildDailyRead(lang, day, admin, pools, nawawi) {
  const by = {}
  for (const it of buildDailyItems(lang, day, admin, pools)) by[it.type] = it
  // ərəbcədən başqa dildə yalnız tərcüməsi olan hədis (HadeethEnc mətni bu dildə yoxdursa — növbəti hədis)
  const h = nawawiOfDay(nawawi, day, lang === 'ar' ? null : (x) => Boolean(x && x.text))
  const hadith = h ? {
    type: 'hadith', page: 'nawawi40', n: h.n, name: h.title || '', ar: h.ar || '',
    // ərəb dilində tərcümə yoxdur — orijinal göstərilir; tərcümə HadeethEnc-dəndir (he — id, kartda istinad)
    text: lang === 'ar' ? '' : (h.text || ''),
    ...(h.he ? { he: h.he } : {}),
    source: h.src || '',
  } : null
  return { ayah: by.ayah || null, hadith, dua: by.dua || null, dhikr: by.dhikr || null }
}
