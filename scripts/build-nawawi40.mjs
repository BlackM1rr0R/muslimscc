// ═══════════════════════════════════════════════════════
// Nəvəvinin 40 hədisi — tərcümə, başlıq, faydalar və dərəcə YALNIZ HadeethEnc.com-dan
//
//   node scripts/build-nawawi40.mjs [--he <dir>]
//
// Giriş: src/data/nawawi40Base.js (əl ilə yoxlanan: n, he id, ərəb mətni, mənbə).
// Çıxış: src/data/nawawi40.js — hər hədisə HadeethEnc qeydinin title / hadith_text / benefits / grade sahələri
//   (az, en, ru, tr; ərəbcə: title_ar, benefits_ar, grade_ar) DƏYİŞDİRİLMƏDƏN əlavə olunur.
//   HadeethEnc-də dildə tərcümə yoxdursa, həmin dil açarı yazılmır — səhifə yalnız ərəbcəni göstərir.
// Yoxlama: he-csv-lib.mjs → hePairBoth (build-hadith-sources.mjs → hePairCheck + bizim mətnin ≥85%-i HE-də olmalıdır —
//   HE qısa variant deyil; "وفي رواية" yalnız bizim mətndə də varsa keçir).
//   Tutuşmayan cüt xətadır (id nawawi40Base.js-də səhvdir) — təxmin edilmir.
// Testlər: tests/unit/nawawi40-he.test.js
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT, BASE_TR, loadHeLang, hePairBoth, genHeader } from './he-csv-lib.mjs'

const OUT = path.join(ROOT, 'src/data/nawawi40.js')
const { NAWAWI_BASE } = await import(pathToFileURL(path.join(ROOT, 'src/data/nawawi40Base.js')).href)

const HE = {}
for (const l of BASE_TR) {
  const d = await loadHeLang(l)
  if (!d) throw new Error(`HadeethEnc ${l}.csv yüklənmədi`)
  HE[l] = d
}
const version = Object.fromEntries(BASE_TR.map(l => [l, HE[l].version]))

const out = {}
const miss = Object.fromEntries(BASE_TR.map(l => [l, []]))
const errors = []
for (const b of NAWAWI_BASE) {
  const any = BASE_TR.map(l => HE[l].map.get(b.he)).find(Boolean)
  if (!any) { errors.push(`${b.n}: HE ${b.he} heç bir dildə yoxdur`); continue }
  const chk = hePairBoth(b.ar, any.ar)
  if (!chk.ok) { errors.push(`${b.n}: HE ${b.he} — ${chk.why}`); continue }
  const o = { title: { ar: any.titleAr }, text: {}, grade: { ar: any.gradeAr }, benefits: { ar: any.benefitsAr } }
  for (const l of BASE_TR) {
    const x = HE[l].map.get(b.he)
    if (!x) { miss[l].push(b.n); continue }
    o.title[l] = x.title
    o.text[l] = x.t
    if (x.grade) o.grade[l] = x.grade
    if (x.benefits.length) o.benefits[l] = x.benefits
  }
  out[b.n] = o
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }

fs.writeFileSync(OUT, `${genHeader('build-nawawi40.mjs')}// Nəvəvinin 40 hədisi: əsas (ərəb mətni, mənbə, HadeethEnc id) — nawawi40Base.js; tərcümə, başlıq, faydalar,
// dərəcə — HadeethEnc.com rəsmi CSV-sindən OLDUĞU KİMİ (şərtlər: dəyişməmək, mənbə + versiya; səhifədə HeCredit).
// Dildə HadeethEnc tərcüməsi yoxdursa açar yazılmır: səhifə yalnız ərəbcəni + "lisenziyalı tərcümə yoxdur" göstərir.
import { NAWAWI_BASE } from './nawawi40Base.js'

export { NAWAWI_INTRO, NAWAWI_SOURCES } from './nawawi40Base.js'

/** HadeethEnc CSV versiyası (dil → versiya) */
export const NAWAWI_HE_VERSION = ${JSON.stringify(version)}

const HE = ${JSON.stringify(out, null, 1)}

export const NAWAWI_40 = NAWAWI_BASE.map((b) => ({ ...b, ...HE[b.n] }))
`)
console.log(JSON.stringify({ n: Object.keys(out).length, version, missing: miss }))
console.log('dərəcələr:', [...new Set(Object.values(out).map(o => o.grade.ar))].join(' | '))
