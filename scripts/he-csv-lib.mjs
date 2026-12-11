// ═══════════════════════════════════════════════════════
// HadeethEnc.com rəsmi CSV yükləmələri — hədis bölməsindən kənar generatorlar üçün ortaq oxuyucu
// (build-nawawi40.mjs, build-quotes.mjs, build-asr-hadith.mjs).
//
// Fayl: <dir>/<dil>.csv (hadeethenc.com/<dil>/browse/download/<dil>/csv); yoxdursa yüklənir və saxlanılır.
// Qovluq: --he <dir> və ya node_modules/.cache/hadith-sources/he (build-hadith-sources.mjs ilə eyni).
// Mətnlər DƏYİŞDİRİLMİR — yalnız sətir sonlarındakı \r və kənar boşluqlar silinir (CSV formatı).
// Cütləşmə yoxlaması: scripts/build-hadith-sources.mjs → hePairCheck (eyni qayda).
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseCsv, norm, hePairCheck, HE_MIN_COV } from './build-hadith-sources.mjs'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const argOf = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
export const HE_DIR = argOf('--he') || path.join(ROOT, 'node_modules', '.cache', 'hadith-sources', 'he')
export const BASE_TR = ['az', 'en', 'ru', 'tr']
export const FAWAZ_DIR = argOf('--fawaz') || path.join(ROOT, 'node_modules', '.cache', 'hadith-sources', 'fawaz')

/**
 * fawazahmed0/hadith-api (Unlicense) ərəb nəşri: kitab → Map(nömrə → [{ h, text, grades }]).
 * Muslim — Fuad Əbdülbaqi nömrəsi (arabicnumber), build-hadith-sources.mjs ilə eyni. Yoxdursa CDN-dən yüklənir.
 */
const fawazCache = new Map()
export async function fawazBook(c, dir = FAWAZ_DIR) {
  if (fawazCache.has(c)) return fawazCache.get(c)
  const f = path.join(dir, `ara-${c}.json`)
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${c}.min.json`)
    if (!r.ok) throw new Error(`ara-${c}: HTTP ${r.status}`)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(f, await r.text())
  }
  const map = new Map()
  for (const x of JSON.parse(fs.readFileSync(f, 'utf8')).hadiths) {
    if (!x.text) continue
    const n = c === 'muslim' ? Math.floor(x.arabicnumber) : Math.floor(x.hadithnumber)
    if (!n) continue
    const grades = (x.grades || []).filter(g => g?.name && g?.grade && String(g.grade).trim() !== '-').map(g => [g.name.trim(), String(g.grade).trim()])
    if (!map.has(n)) map.set(n, [])
    map.get(n).push({ h: x.hadithnumber, text: x.text.trim(), grades })
  }
  fawazCache.set(c, map)
  return map
}

const clean = (s) => String(s ?? '').split('\r').join('').trim()

/** Bir dilin CSV-si → { version, map: Map(id → { title, t, x, benefits[], grade, ar, titleAr, benefitsAr[], gradeAr, takhrijAr }) } | null */
export async function loadHeLang(lang, dir = HE_DIR) {
  const f = path.join(dir, `${lang}.csv`)
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://hadeethenc.com/${lang}/browse/download/${lang}/csv`)
    if (!r.ok) return null
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(f, await r.text())
  }
  const rows = parseCsv(fs.readFileSync(f, 'utf8'))
  const version = (rows[0]?.[0] || '').match(/\(v(\d+(?:\.\d+)+)\)/)?.[1] || null
  const hi = rows.findIndex(r => r[0] === 'id')
  if (hi < 0) return null
  const head = rows[hi]
  const col = (k) => head.indexOf(k)
  const C = Object.fromEntries(['id', 'title', 'title_ar', 'hadith_text', 'hadith_text_ar', 'explanation', 'benefits', 'benefits_ar', 'grade', 'grade_ar', 'takhrij_ar']
    .map(k => [k, col(k)]))
  const lines = (s) => clean(s).split('\n').map(x => x.trim()).filter(Boolean)
  const map = new Map()
  for (const r of rows.slice(hi + 1)) {
    if (r.length !== head.length) continue // pozuq sətir (sütunlar sürüşüb) — götürülmür
    const id = clean(r[C.id]); const t = clean(r[C.hadith_text])
    if (!id || !t) continue
    map.set(id, {
      title: clean(r[C.title]), t, x: clean(r[C.explanation]), benefits: lines(r[C.benefits]), grade: clean(r[C.grade]),
      ar: clean(r[C.hadith_text_ar]), titleAr: clean(r[C.title_ar]), benefitsAr: lines(r[C.benefits_ar]),
      gradeAr: clean(r[C.grade_ar]), takhrijAr: clean(r[C.takhrij_ar]),
    })
  }
  return { version, map }
}

/** { az, en, ru, tr } → loadHeLang nəticələri (olmayan dil buraxılır) */
export async function loadHeBase(dir = HE_DIR) {
  const out = {}
  for (const l of BASE_TR) { const d = await loadHeLang(l, dir); if (d) out[l] = d }
  return out
}

// ── Söz örtüyü (sıra nəzərə alınmır) — HE ərəb mətni ilə bizim mətnin iki tərəfli tutuşması ──
const toks = (s) => norm(s).split(' ').filter(Boolean)
/** a-nın sözlərinin neçə hissəsi b-də var */
export function coverage(a, b) {
  const A = toks(a); const B = new Set(toks(b))
  return A.length ? A.filter(w => B.has(w)).length / A.length : 0
}

// Yazılış fərqinə dözümlü örtük (Osmani rəsm ٱلْعَٰلَمِينَ ↔ sadə العالمين, وَ/فَ önşəkilçisi): söz skeleti —
// build-hadith-sources.mjs-dəki tk + skel ilə eyni qayda (ال, uzun saitlər və həmzə daşıyıcıları atılır)
const tk = (t) => t.replace(/^(وال|فال)/, 'ال').replace(/^[وف](?=...)/, '')
const skel = (w) => { const s = w.replace(/^ال(?=..)/, '').replace(/[اويىءهئؤ]/g, ''); return s.length >= 2 ? s : w }
const skToks = (s) => toks(s).map(tk).map(skel)
/** a-nın söz skeletlərinin neçə hissəsi b-də var */
export function skelCoverage(a, b) {
  const A = skToks(a); const B = new Set(skToks(b))
  return A.length ? A.filter(w => B.has(w)).length / A.length : 0
}

/** a-nın söz skeletlərinin SIRA ilə (ən uzun ortaq alt ardıcıllıq) neçə hissəsi b-də var */
export function skelSequence(a, b) {
  const A = skToks(a), B = skToks(b)
  if (!A.length) return 0
  let prev = new Array(B.length + 1).fill(0)
  for (let i = 1; i <= A.length; i++) {
    const cur = new Array(B.length + 1).fill(0)
    for (let j = 1; j <= B.length; j++) cur[j] = A[i - 1] === B[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1])
    prev = cur
  }
  return prev[B.length] / A.length
}

/** Bizim ərəb mətninə ən yaxın HE qeydləri (iki tərəfli örtüyə görə) — [{ id, cov, rev }] */
export function nearestHe(ourAr, heMap, limit = 3) {
  const O = toks(ourAr); const OS = new Set(O)
  const out = []
  for (const [id, it] of heMap) {
    const A = toks(it.ar); if (!A.length) continue
    const cov = A.filter(w => OS.has(w)).length / A.length
    const S = new Set(A)
    const rev = O.length ? O.filter(w => S.has(w)).length / O.length : 0
    out.push({ id, cov, rev })
  }
  return out.sort((a, b) => (b.cov + b.rev) - (a.cov + a.rev)).slice(0, limit)
}

/**
 * HE cütünün İKİ TƏRƏFLİ yoxlanması: hePairCheck (HE-nin «…» sözlərinin ≥85%-i bizdə, ravi eyni, birləşdirilmiş
 * rəvayət yox) + bizim matnın (m-dən sonrası) ≥85%-i HE-də (HE qısaldılmış variant deyil). Bizim mətndə də
 * "في رواية" varsa (Nəvəvidə olduğu kimi — eyni iki rəvayət), birləşdirmə əngəl deyil.
 * @param {string} ourAr — bizim ərəb mətni; m — matnın başlanğıcı (isnad yoxdursa 0)
 * @returns {{ ok: boolean, why: string }}
 */
export function hePairBoth(ourAr, heAr, m = 0) {
  // ravi isnadın sonundadır; isnad yoxdursa mətnin başında (ilk ~160 simvol)
  const pc = hePairCheck(ourAr, Math.max(m, 120), heAr)
  const rev = coverage(String(ourAr).slice(m), heAr)
  const bothRiwaya = /في روايه/.test(norm(ourAr))
  const ok = pc.cov >= HE_MIN_COV && pc.narr !== false && (!pc.multi || bothRiwaya) && rev >= HE_MIN_COV
  return { ok, why: ok ? '' : `${pc.why || 'HE qısadır'} (örtük ${pc.cov}/${Math.round(rev * 100) / 100})` }
}

/** Yaradılan JS faylının başlığı */
export const genHeader = (script, extra = '') =>
  `// Avtomatik yaradılır: node scripts/${script} — əl ilə redaktə etmə${extra ? `\n${extra}` : ''}\n`
