// ═══════════════════════════════════════════════════════
// Cəbrail hədisi (əsr vaxtı) — components/prayer/AsrShadow.jsx üçün HƏRFİ mətn
//
//   node scripts/build-asr-hadith.mjs [--fawaz <dir>] [--he <dir>]
//
// Ərəb mətni: fawazahmed0/hadith-api (Unlicense) «ara-abudawud» 393 — matn (isnaddan sonrası) OLDUĞU KİMİ.
// Dərəcə: həmin qeydin hadith-api-dəki əl-Albani hökmü. Tirmizi 149 — eyni hədisin ikinci mənbəsi (yalnız istinad;
// mətnin orada olduğu yoxlanır).
// Tərcümə: yalnız HadeethEnc.com-dan və yalnız onun ərəb mətni bizimkilə tutuşursa (he-csv-lib.mjs → hePairBoth).
// 2026-12-11: HadeethEnc-də bu hədis yoxdur → tərcümə YAZILMIR (ərəbcə + "lisenziyalı tərcümə yoxdur").
// Çıxış: src/data/asrHadith.js. Test: tests/unit/asr-hadith.test.js
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, BASE_TR, fawazBook, loadHeLang, nearestHe, hePairBoth, coverage, genHeader } from './he-csv-lib.mjs'
import { matnOffset } from './build-hadith-sources.mjs'
import { cutMatn } from '../src/utils/hadithMatn.js'

const OUT = path.join(ROOT, 'src/data/asrHadith.js')
const MAIN = { c: 'abudawud', n: 393, source: 'Əbu Davud 393', frag: 'أمني جبريل' }
const ALSO = { c: 'tirmidhi', n: 149, source: 'Tirmizi 149' }

const one = async ({ c, n }) => {
  const xs = (await fawazBook(c)).get(n) || []
  if (xs.length !== 1) throw new Error(`${c} ${n}: ${xs.length} qeyd`)
  return xs[0]
}
const main = await one(MAIN)
const m = matnOffset(main.text, MAIN.frag)
// matnın sonu: şərh / ikinci isnaddan əvvəl kəsilir, hadith-api dırnaq işarələri atılır (cutMatn) — mətn dəyişmir
const ar = cutMatn(main.text.slice(m).replace(/^[\s"«‏]+/, '').trim())
// ikinci mənbədə eyni hədis (matnın ≥60%-i — rəvayət sözləri bir az fərqlidir)
const also = await one(ALSO)
const alsoCov = coverage(ar, also.text)
if (alsoCov < 0.6) throw new Error(`Tirmizi 149 bu hədis deyil (örtük ${alsoCov})`)
const albani = main.grades.find(([k]) => k === 'Al-Albani')?.[1]
if (!albani) throw new Error('əl-Albani hökmü yoxdur')

// HadeethEnc — yalnız tutuşan cüt
let he = null
const text = {}
for (const l of BASE_TR) {
  const d = await loadHeLang(l)
  if (!d) continue
  if (!he) {
    const best = nearestHe(ar, d.map, 3).find(r => hePairBoth(main.text, d.map.get(r.id).ar, m).ok)
    he = best?.id || null
  }
  if (he && d.map.get(he)) text[l] = d.map.get(he).t
}

fs.writeFileSync(OUT, `${genHeader('build-asr-hadith.mjs')}// Cəbrail hədisi — əsr vaxtı (components/prayer/AsrShadow.jsx).
// ar — fawazahmed0/hadith-api «ara-abudawud» ${MAIN.n}: matn OLDUĞU KİMİ (isnad və sondakı dırnaq işarələri atılıb, mətn dəyişməyib).
// grade — həmin qeydin hadith-api-dəki əl-Albani hökmü. also — eyni hədisin ikinci mənbəsi (mətnin orada olduğu yoxlanıb).
// text — yalnız HadeethEnc.com tərcüməsi (he — id); HadeethEnc-də tutuşan qeyd yoxdursa boşdur: ərəbcə + "tərcümə yoxdur".
// src/data-dadır: dini mətn UI lüğətinə düşmür (əlavə dillər süni tərcümə görmür).
export const ASR_HADITH = ${JSON.stringify({ c: MAIN.c, n: MAIN.n, source: MAIN.source, also: ALSO.source, grade: { by: 'Al-Albani', g: albani }, ar, ...(he ? { he } : {}), text }, null, 1)}
`)
console.log(JSON.stringify({ he, langs: Object.keys(text), albani, alsoCov: Math.round(alsoCov * 100) / 100, len: ar.length }))
