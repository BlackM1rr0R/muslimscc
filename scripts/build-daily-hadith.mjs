// ═══════════════════════════════════════════════════════
// "Günün hədisi" siyahısı (push, Telegram, Instagram) — server/daily-hadith-data.js yaradır
//
//   node scripts/build-daily-hadith.mjs
//
// Serverin Docker obrazına src/ düşmür (server/Dockerfile: COPY *.js), ona görə
// siyahı serverə ayrıca JS kimi yazılır.
//
// 2026-12-11 (sahibin qərarı — yalnız hərfi mənbə + lisenziyalı tərcümə):
//   • ərəbcə (t.ar) — hadith-api mətninin matnı (src/utils/hadithMatn.js → shortMatn): ardıcıl başlanğıc hissə, sonu
//     şərh / ikinci isnaddan əvvəl kəsilib, dırnaq işarələri (‏"‏ ‏.‏) atılıb — söz dəyişdirilmir;
//   • tərcümələr (t.az/en/ru/tr) — YALNIZ HadeethEnc.com (he — id, v — versiya), dəyişdirilmədən və
//     KƏSİLMƏDƏN: hər 4 dildə tərcüməsi olan və hər biri TEXT_MAX-a sığan hədislər seçilir
//     (bildiriş mətni kəsilmir — server/daily-hadith.js);
//   • yalnız SƏHİH (utils/hadithGrade.js → gradeOf), saytda öz səhifəsi olan (/hadith/<id>).
// 2026-12-14 (sahibin qərarı): HE tərcüməsi olmayan dildə AI tərcüməsi (src/data/hadithMt/<dil>.json) — AYRICA sahədə
//   (mt.az/en/ru/tr), t-yə yazılmır; HE həmişə üstündür. Hər 4 dildə HE və ya AI tərcüməsi (≤ TEXT_MAX) olan hədislər
//   seçilir. Göndəriş (push / Telegram / Instagram) AI mətninə etiket sətri əlavə edir (server/daily-hadith.js → MT_LABEL).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { HADITHS } from '../src/data/hadiths.js'
import { HADITH_IDS } from '../src/seo/hadithIds.js'
import { HADITH_HE_VERSION } from '../src/data/hadithFull.js'
import { gradeOf } from '../src/utils/hadithGrade.js'
import { SUNAN_GRADES } from '../src/data/hadithGrades.js'
import { localizeSource } from '../src/utils/sourceNames.js'
import { matnOf, shortMatn } from '../src/utils/hadithMatn.js'

export const TEXT_MAX = 400   // server/daily-hadith.js → HADITH_BODY_MAX ilə eyni
export const AR_MAX = 400
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TR = ['az', 'en', 'ru', 'tr']
const LANGS = [...TR, 'ar']
const ids = new Set(HADITH_IDS.map(String))
const by = Object.fromEntries(TR.map(l => [l, new Map(HADITHS[l].map(h => [String(h.id), h]))]))
const MT = Object.fromEntries(TR.map((l) => {
  const f = path.join(ROOT, 'src', 'data', 'hadithMt', `${l}.json`)
  return [l, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}]
}))

export function buildList() {
  const out = []
  for (const h of HADITHS.ar) {
    const id = String(h.id)
    if (!ids.has(id) || gradeOf(h, SUNAN_GRADES).g !== 's') continue
    // Siyahının tərkibi dəyişməsin deyə (günün hədisi növbəsi) uzunluq süzgəci əvvəlki kimi tam matna görədir
    if (!matnOf(h) || matnOf(h).length > AR_MAX) continue
    const ar = shortMatn(h)
    // mənbədə (hadith-api) xarab simvol (U+FFFD) olan mətn — paylaşılmır (məs. 529, 1429)
    if (ar.includes('\uFFFD')) continue
    if (!ar) continue
    const t = {}, src = {}, mt = {}
    let he = null, ok = true
    for (const l of TR) {
      const x = by[l].get(id)
      const text = String(x?.text || '').trim()
      if (text && x.he) {
        // HadeethEnc — kəsilmir: sığmırsa hədis seçilmir (AI tərcüməsi HE-ni əvəz etmir)
        if (text.length > TEXT_MAX || (he && x.he !== he)) { ok = false; break }
        he = x.he
        t[l] = text
        continue
      }
      const m = String(MT[l][id] || '').trim()
      if (!m || m.length > TEXT_MAX) { ok = false; break }
      mt[l] = m
    }
    if (!ok) continue
    t.ar = ar
    for (const l of LANGS) src[l] = localizeSource(h.source, l)
    out.push({ id: Number(id), ...(he ? { he: String(he) } : {}), t, ...(Object.keys(mt).length ? { mt } : {}), src })
  }
  return out
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = buildList()
  const v = Object.fromEntries(TR.map(l => [l, HADITH_HE_VERSION[l] || null]))
  const header = `// AVTOMATİK YARADILIB — scripts/build-daily-hadith.mjs (əl ilə dəyişməyin)
// "Günün hədisi" siyahısı: yalnız səhih, saytda səhifəsi olan hədislər. t.ar — hadith-api ərəb mətninin matnı (şərhsiz, işarəsiz),
// t.az/en/ru/tr — HadeethEnc.com tərcüməsi OLDUĞU KİMİ (he — id; HE_VERSION — versiya); mt.<dil> — HE olmayan dildə AI
// tərcüməsi (etiketlə göndərilir). Oxuyan: server/daily-hadith.js
'use strict'
`
  fs.writeFileSync(path.join(ROOT, 'server', 'daily-hadith-data.js'),
    header + 'module.exports = ' + JSON.stringify(out) + '\n' +
    'module.exports.HE_VERSION = ' + JSON.stringify(v) + '\n')
  console.log(`daily-hadith-data.js: ${out.length} hədis`)
}
