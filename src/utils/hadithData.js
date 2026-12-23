// ═══════════════════════════════════════════════════════
// Hədis məlumatının dil üzrə yüklənməsi (veb)
//
// NƏ: "virtual:hadiths/<dil>" modulunu (vite.config.js → hadithLangPlugin)
// dinamik yükləyir və keşləyir. Modulda həmin dilin TƏKRARSIZ siyahısı və
// alias cədvəli var; admin hədisləri ilə birləşmə üçün açar həşləri (bütün dillər
// üçün eyni) ayrıca "virtual:hadiths/keys" modulundadır — hamısı build
// zamanı utils/uniqueHadiths.js ilə hesablanıb.
// NİYƏ: əvvəl HadithPage / GlobalSearch bütöv src/data/hadiths.js-i (5 dil,
// ~400 KB gzip) yükləyirdi; indi yalnız cari dil (az/en/tr ~123 KB, ru ~135 KB, ar ~67 KB gzip) və brauzerdə
// təkrarsızlaşdırma hesablanmır (mobil CPU-da ~100+ ms qənaət).
//
// Nəticə köhnə runtime funksiyaları ilə eynidir:
//   list        ≡ uniqueHadithsFor(HADITHS, lang)
//   aliases     ≡ hadithAliases(HADITHS)
//   loadHadithKeys() → keysOf(id) ≡ staticHadithKeys(HADITHS, id)
//                      (yalnız ar/az/tx açarları, həşlənmiş)
// (tests/unit/hadith-lang-data.test.js)
// ═══════════════════════════════════════════════════════

import { reviveHadithHead, reviveHadithRows, hadithPartOf, reviveHadithMergeKeys } from './uniqueHadiths.js'
import { withChunkRetry } from './chunkRetry.js'
import { HE_EXTRA_LANGS } from '../api/hadeethenc.js'
import { MT2_LANGS, setMtLabel, mergeExtraList, hasOwnTr } from './hadithMt.js'

// Statik import() çağırışları (vite.config.js → hadithLangPlugin) — Vite hər modul üçün ayrıca chunk yaradır.
// Hissə sayı = HADITH_PARTS (utils/uniqueHadiths.js; tests/unit/hadith-split.test.js yoxlayır). Statik import YOX —
// Node-da (unit testlər) bu fayl virtual modulsuz da import oluna bilsin.
const LOADERS_RAW = {
  az: { head: () => import('virtual:hadiths/az-head'), parts: [() => import('virtual:hadiths/az-1'), () => import('virtual:hadiths/az-2'), () => import('virtual:hadiths/az-3'), () => import('virtual:hadiths/az-4'), () => import('virtual:hadiths/az-5'), () => import('virtual:hadiths/az-6')] },
  en: { head: () => import('virtual:hadiths/en-head'), parts: [() => import('virtual:hadiths/en-1'), () => import('virtual:hadiths/en-2'), () => import('virtual:hadiths/en-3'), () => import('virtual:hadiths/en-4'), () => import('virtual:hadiths/en-5'), () => import('virtual:hadiths/en-6')] },
  ru: { head: () => import('virtual:hadiths/ru-head'), parts: [() => import('virtual:hadiths/ru-1'), () => import('virtual:hadiths/ru-2'), () => import('virtual:hadiths/ru-3'), () => import('virtual:hadiths/ru-4'), () => import('virtual:hadiths/ru-5'), () => import('virtual:hadiths/ru-6')] },
  tr: { head: () => import('virtual:hadiths/tr-head'), parts: [() => import('virtual:hadiths/tr-1'), () => import('virtual:hadiths/tr-2'), () => import('virtual:hadiths/tr-3'), () => import('virtual:hadiths/tr-4'), () => import('virtual:hadiths/tr-5'), () => import('virtual:hadiths/tr-6')] },
  ar: { head: () => import('virtual:hadiths/ar-head'), parts: [() => import('virtual:hadiths/ar-1'), () => import('virtual:hadiths/ar-2'), () => import('virtual:hadiths/ar-3'), () => import('virtual:hadiths/ar-4'), () => import('virtual:hadiths/ar-5'), () => import('virtual:hadiths/ar-6')] },
}

// 2026-12-22 — HİSSƏLƏR: dil modulu "baş" (ilk 24 sətir + say + alias + qısa xülasə, ~15–20 KB gzip) və
// 6 "hissə"yə (qalan sətirlər) bölünüb (utils/uniqueHadiths.js → splitHadithLangData). /hadith-in ilk ekranı yalnız
// başı gözləyir (loadHadithHead / readHadithHead), /hadith/<id> — baş + həmin sətrin hissəsi (readHadithFocus);
// bütöv siyahı (loadHadithData / useHadithData) — baş + bütün hissələr, PARALEL; nəticə əvvəlki bütöv modulla eynidir.

// withChunkRetry: deploydan sonra köhnə tabda chunk yoxdursa — bir dəfə yenilə
const LOADERS = Object.fromEntries(Object.entries(LOADERS_RAW).map(([l, x]) => [l, { head: withChunkRetry(x.head), parts: x.parts.map(withChunkRetry) }]))

const cache = new Map()    // dil → hazır məlumat
const pending = new Map()  // dil → Promise
const failed = new Map()   // dil → son yükləmə xətası (useHadithData bir dəfə atır)

/**
 * Məlumatın dili: 5 əsas dil olduğu kimi; HadeethEnc-də olan əlavə dil (de, id, …) də özüdür —
 * siyahı ingilis modulundan, TƏRCÜMƏ isə həmin dilin HadeethEnc faylından gəlir (aşağıda);
 * naməlum dil → ingiliscə.
 */
export const hadithLangOf = (lang) => (LOADERS[lang] || HE_EXTRA_LANGS.includes(lang) ? lang : 'en')

/** Yüklənibsə — hazır məlumat, yoxsa null (sinxron). */
export function peekHadithData(lang) {
  return cache.get(hadithLangOf(lang)) || null
}

// Vəd keşi: uğursuz olsa açar silinir (növbəti cəhd yenidən yükləyir), xəta failedMap-ə yazılır
function memo(map, key, make, failedMap) {
  if (!map.has(key)) {
    const p = make()
    map.set(key, p)
    p.then((v) => { failedMap?.delete(key); return v }, (e) => { if (map.get(key) === p) map.delete(key); failedMap?.set(key, e) })
  }
  return map.get(key)
}

// ── Əsas 5 dil: baş və hissələr (xam modullar) ──
const baseHeads = new Map()  // dil → Promise<baş>
const baseParts = new Map()  // "dil:k" → Promise<sətirlər>
const loadBaseHead = (l) => memo(baseHeads, l, () => LOADERS[l].head().then(m => reviveHadithHead(m.default)))
const loadBasePart = (l, k) => memo(baseParts, `${l}:${k}`, () => LOADERS[l].parts[k - 1]().then(m => reviveHadithRows(m.default)))

// 2026-12-11 (sahibin qərarı): tərcümə YALNIZ HadeethEnc.com-dandır. Əlavə dildə hər hədisin (he — HadeethEnc id)
// həmin dildəki tərcüməsi /data/hadith-he/<dil>.json-dan (scripts/build-hadith-sources.mjs) olduğu kimi; yoxdursa
// text boşdur — kart ərəbcəni və ingiliscə AI tərcüməsini (etiketlə) və ya "lisenziyalı tərcümə yoxdur" qeydini göstərir.
// Nəticə: sətirləri həmin dilə çevirən funksiya (baş, hissələr və bütöv siyahı üçün eyni).
const extraMaps = new Map()
function loadExtraMap(l) {
  return memo(extraMaps, l, async () => {
    const json = (url) => fetch(url).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
    const [he, mt2] = await Promise.all([
      json(`/data/hadith-he/${l}.json`),
      // II mərhələ: yalnız faylı olan dil (MT2_LANGS); yüklənə bilməsə — ingiliscə AI tərcüməsinə düşür
      MT2_LANGS.includes(l) ? json(`/data/hadith-mt/${l}.json`).catch(() => null) : null,
    ])
    // 2026-12-14: HE yoxdursa ingiliscə AI tərcüməsi (en modulunun mt sahəsi; HE-si olan en sətrində mt yoxdur) —
    // ingiliscə etiketlə (utils/hadithMt.js → mtLang 'en'). II mərhələnin faylı (etiketi ilə) varsa — həmin dildə.
    // Etiketsiz fayl işlədilmir: AI mətni heç vaxt etiketsiz göstərilmir.
    const own = mt2?.label ? mt2.t || null : null
    if (own) setMtLabel(l, mt2.label)
    const heT = he?.t || {}
    // Xülasə sətrinin (stat) görünürlüyü: həmin dildə HE və ya öz AI tərcüməsi (ingiliscəyə düşmə sayılmır)
    return { tf: (rows) => mergeExtraList(rows, l, heT, own), visStat: (s) => !!((s.he && heT[s.he]) || (own && own[s.id])) }
  })
}

/** Dilin mənbə modulu (əlavə dil → en) və sətir çevricisi. */
const baseOf = (l) => (LOADERS[l] ? l : 'en')
const rowsFor = (l, p) => (LOADERS[l] ? p : Promise.all([p, loadExtraMap(l)]).then(([rows, x]) => x.tf(rows)))

// ── 2026-12-24 (sahibin qərarı): tərcüməsi olmayan hədis siyahılarda göstərilmir ──
// Siyahılar (baş, bütöv siyahı, /hadith/<id>-in hissəsi) yalnız HƏMİN dildə öz tərcüməsi olan hədisləri saxlayır
// (utils/hadithMt.js → hasOwnTr; ərəbcədə hamısı). Bütöv sətirlər data.all-dadır — birbaşa keçid (/hadith/<id>,
// keçid önbaxışı) tərcüməsiz hədisi də açır (ərəbcə + "lisenziyalı tərcümə yoxdur"; səhifə onsuz da noindex).
const visRow = (l) => (h) => hasOwnTr(h, l, l)
const visStatFor = (l) => (LOADERS[l] ? Promise.resolve((s) => s.v !== false) : loadExtraMap(l).then(x => x.visStat))

// ── Baş (ilk ekran) ──
const heads = new Map()
const rawHeads = new Map()
const headFailed = new Map()
const headReady = new Map()
/** Baş — süzgəcsiz (hissə hesabı üçün): { list (dilə çevrilmiş), stat, size, ... } */
const loadRawHead = (l) => memo(rawHeads, l, () => loadBaseHead(baseOf(l)).then(async (h) => ({ ...h, list: await rowsFor(l, Promise.resolve(h.list)) })))
/** Dilin başı: { lang, list (ilk 24 görünən), total (görünənlərin sayı), size, parts, stat (görünənlər): [{ id, source, g, gb }], aliases: Map }. */
export function loadHadithHead(lang) {
  const l = hadithLangOf(lang)
  // Əlavə dil: HadeethEnc faylı baş ilə PARALEL (ardıcıl iki gediş-gəliş olmasın)
  if (!LOADERS[l] && !heads.has(l)) loadExtraMap(l).catch(() => {})
  return memo(heads, l, () => Promise.all([loadRawHead(l), visStatFor(l)]).then(([raw, visStat]) => {
    const stat = raw.stat.filter(visStat)
    const head = { ...raw, lang: l, list: raw.list.filter(visRow(l)), stat, total: stat.length }
    headReady.set(l, head)
    return head
  }), headFailed)
}

/** Suspense üçün: baş hazırdırsa qaytarır, yoxsa yükləmə vədini atır (xəta — bir dəfə). */
export function readHadithHead(lang) {
  const l = hadithLangOf(lang)
  if (headReady.has(l)) return headReady.get(l)
  if (headFailed.has(l)) { const e = headFailed.get(l); headFailed.delete(l); throw e }
  throw loadHadithHead(l)
}

// ── /hadith/<id>: həmin sətrin hissəsi ──
const focusParts = new Map()
const focusFailed = new Map()
const focusReady = new Map()
/**
 * Başda olmayan id üçün onun hissəsinin sətirləri (Promise, süzgəcsiz); başdadırsa və ya siyahıda yoxdursa — null.
 * (İd müqayisəsi səhifədəki kimi sətir şəklindədir: String(id) === String(focusId).)
 */
function loadFocusRows(l, id) {
  return Promise.all([loadRawHead(l), loadHadithHead(l)]).then(([raw]) => {
    const i = raw.stat.findIndex(s => String(s.id) === String(id))
    const k = i < 0 ? 0 : hadithPartOf(raw, i)
    return k === 0 ? null : memo(focusParts, `${l}:${k}`, () => rowsFor(l, loadBasePart(baseOf(l), k)))
  })
}
/**
 * Suspense üçün: /hadith/<id>-in hissəsi (null — lazım deyil). Bütöv siyahı artıq varsa — null.
 * Hissədən yalnız görünən sətirlər + fokus hədisin özü (tərcüməsiz olsa da — birbaşa keçid açılsın; başdakı
 * tərcüməsiz fokus da buraya əlavə olunur).
 */
export function readHadithFocus(lang, id) {
  const l = hadithLangOf(lang)
  const key = `${l}|${id}`
  if (focusReady.has(key)) return focusReady.get(key)
  if (focusFailed.has(key)) { const e = focusFailed.get(key); focusFailed.delete(key); throw e }
  const same = (h) => String(h.id) === String(id)
  const p = Promise.all([loadFocusRows(l, id), loadRawHead(l)]).then(([rows, raw]) => {
    const vis = visRow(l)
    const own = rows ? rows.filter(h => vis(h) || same(h)) : []
    const inHead = raw.list.find(h => same(h) && !vis(h))
    const out = inHead ? own.concat(inHead) : own
    const res = out.length ? out : null
    focusReady.set(key, res); focusFailed.delete(key); return res
  }, (e) => { focusFailed.set(key, e); throw e })
  throw p
}

/**
 * Bir hədisin sətri (keçid önbaxışı — components/LinkPreviewCard): bütöv siyahı artıq varsa ondan, yoxsa baş və
 * lazım olsa yalnız həmin sətrin hissəsi (6 hissənin biri). Atılmış təkrar id (aliases) saxlanılan id-yə çevrilir.
 * Süzgəcsizdir (tərcüməsiz hədis də tapılır — çağıran tərəf hasOwnTr ilə qərar verir). → Promise<sətir | null>
 */
export async function loadHadithRow(lang, id) {
  const l = hadithLangOf(lang)
  const find = (list, x) => list.find(h => String(h.id) === String(x)) || null
  // URL-dəki id sətirdir, alias cədvəlinin açarları isə datadakı tipdədir (rəqəm / sətir)
  const root = (aliases) => { for (const k of [id, String(id), Number(id)]) if (aliases.has(k)) return aliases.get(k); return id }
  const full = cache.get(l)
  if (full) return find(full.all, root(full.aliases))
  const head = await loadRawHead(l)
  const target = root(head.aliases)
  const inHead = find(head.list, target)
  if (inHead) return inHead
  const rows = await loadFocusRows(l, target)
  return rows ? find(rows, target) : null
}

/** Dilin hədis məlumatı: { lang, list (görünənlər), all (hamısı), aliases: Map } (baş + bütün hissələr, paralel). */
export function loadHadithData(lang) {
  const l = hadithLangOf(lang)
  if (cache.has(l)) return Promise.resolve(cache.get(l))
  if (!pending.has(l)) {
    const b = baseOf(l)
    const p = Promise.all([loadRawHead(l), ...Array.from({ length: LOADERS[b].parts.length }, (_, k) => rowsFor(l, loadBasePart(b, k + 1)))])
      .then(([head, ...parts]) => {
        const all = head.list.concat(...parts)
        const data = { lang: l, list: all.filter(visRow(l)), all, aliases: head.aliases }
        cache.set(l, data)
        pending.delete(l)
        return data
      })
    // Uğursuz olsa (şəbəkə), növbəti cəhd yenidən yükləsin
    p.catch((e) => { pending.delete(l); failed.set(l, e) })
    pending.set(l, p)
  }
  return pending.get(l)
}

/**
 * Arxa planda (boş vaxtda) bütöv siyahını yüklə. Uğursuz olsa xəta yadda saxlanmır — istifadəçi sonra süzgəc /
 * axtarış istəyəndə (useHadithData) yükləmə sakitcə yenidən cəhd edilir, dərhal xəta kartı göstərilmir.
 */
export function prefetchHadithData(lang) {
  const l = hadithLangOf(lang)
  return loadHadithData(l).catch((e) => { failed.delete(l); throw e })
}

/**
 * React (Suspense) üçün: məlumat hazırdırsa qaytarır, yoxsa yükləmə vədini
 * atır — Suspense gözləyir. Naviqasiya və dil dəyişməsi startTransition ilə
 * gedir (main.jsx → v7_startTransition), ona görə gözləmə zamanı köhnə ekran
 * qalır (spinner yanıb-sönmür); yalnız birbaşa açılışda — səhifə chunk-ı kimi —
 * Suspense fallback görünür.
 * Yükləmə uğursuzdursa xəta BİR DƏFƏ atılır (chunk xətası kimi) — sonsuz
 * yenidən cəhd dövrəsi olmur, növbəti açılış yenidən yükləyir.
 */
export function useHadithData(lang) {
  const l = hadithLangOf(lang)
  const data = cache.get(l)
  if (data) return data
  if (failed.has(l)) {
    const e = failed.get(l)
    failed.delete(l)
    throw e
  }
  throw loadHadithData(l)
}

let keysPromise = null
/**
 * Admin hədisləri ilə birləşmə açarları: Promise<keysOf(id)>.
 * Yalnız /hadith-də, ilk boyamadan sonra lazım olur (admin hədisləri onsuz da
 * şəbəkədən sonra gəlir) — ona görə dil modulundan ayrıdır (~31 KB gzip).
 */
export function loadHadithKeys() {
  if (!keysPromise) {
    keysPromise = import('virtual:hadiths/keys').then(m => reviveHadithMergeKeys(m.default))
    keysPromise.catch(() => { keysPromise = null })
  }
  return keysPromise
}
