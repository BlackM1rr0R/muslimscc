// ═══════════════════════════════════════════════════════
// Hind-Pakistan (IndoPak) yazılışı — /quran oxuyucusunun "Yazı" seçimi üçün məlumat
//
//   node scripts/build-quran-indopak.mjs [--src <fayl>] [--verify <quran.com indopak json>]
//   → public/data/quran-indopak/<1..114>.json  { s, basmala, ayahs: [...] }
//
// MƏNBƏ: DigitalKhatt IndoPak mətni (Amine Anane və DigitalKhatt iştirakçıları, Tarteel dəstəyi ilə),
//   github.com/DigitalKhatt/digitalkhatt-js → apps/site-angular/src/app/services/quran_text_indopak_15.ts
//   (sabit commit — aşağıda SRC_URL). Mətn eyni layihənin OFL 1.1 lisenziyalı "DigitalKhatt IndoPak"
//   şrifti üçün kodlanıb (şrift: src/assets/fonts/DigitalKhattIndoPak-VF.woff2). QUL eyni mətni
//   CC BY 4.0 ilə yayır. Lisenziya və istinad: public/data/quran-indopak/SOURCE.txt.
//
// HƏRFLƏR DƏYİŞDİRİLMİR. Mənbə səhifə-sətir düzülüşündədir (15 sətirli mushaf); skript yalnız
// bölür: sətirlər boşluqla birləşir, ayə "۝N" (ayə dairəsi + rəqəm + ondan sonrakı vəqf işarəsi)
// tokenində bitir. Surə başlığı sətri atılır, bəsmələ sətri ayrıca saxlanılır (Tövbədə yoxdur).
//
// FATİHƏ: bu mushafda Bəsmələ nömrəsiz başlıqdır, 6-cı ayə "عَلَيْهِمْ"-də bitir (ixtilaflı ayə sonu,
//   U+08E2) — nömrələmə Kufə sayından (saytın 1:1 = Bəsmələ) fərqlidir. Ayə açarlarını ÖZÜMÜZ
//   dəyişdirmirik: Fatihə faylı yazılmır, oxuyucu Fatihədə Osmani mətni saxlayır (qısa qeydlə).
//
// YOXLAMA (dayanır, yazmır): 113 surənin hər birində ayə sayı və "۝1…N" ardıcıllığı saytın
//   məlumatı (src/seo/surahMeta.js və seo-data/quran/quran-uthmani.json) ilə eyni olmalıdır.
//   --verify: hər ayənin hərf skeleti (hərəkəsiz, hərf variantları birləşdirilmiş) quran.com-un
//   IndoPak nəşri ilə (api.quran.com/api/v4/quran/verses/indopak) müqayisə olunur — bölmə səhvi
//   (ayənin sonu qonşuya keçsə) burada görünür.
// ═══════════════════════════════════════════════════════
import fs from 'node:fs'
import path from 'node:path'
import { SURAH_META } from '../src/seo/surahMeta.js'

export const SRC_COMMIT = '17ea160e96c4d7cc35a126963868209ee09516e1'
export const SRC_URL = `https://raw.githubusercontent.com/DigitalKhatt/digitalkhatt-js/${SRC_COMMIT}/apps/site-angular/src/app/services/quran_text_indopak_15.ts`
const OUT = 'public/data/quran-indopak'

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : '' }

/** Mənbə faylının sətirləri — eval edilmir: yalnız tək dırnaqlı sətir literalları */
export function parseLines(src) {
  if (/\\'/.test(src)) throw new Error('gözlənilməz: sətirdə qaçırılmış dırnaq')
  return [...src.matchAll(/^\s*'([^'\n]*)',\s*$/gm)].map(m => m[1])
}

const SURAH_TITLE = 'سُورَةُ'
const AR_DIGITS = /[\u0660-\u0669]+/
const CIRCLE = /^\u06DD([\u0660-\u0669]+)[^\s\u0621-\u064A]*$/
const toNum = (s) => Number([...s].map(c => c.charCodeAt(0) - 0x660).join(''))

/** Sətirlər → [{ basmala, ayahs: [{ n, text }] }] (114 surə, mənbənin öz nömrələri) */
export function splitSurahs(lines) {
  const surahs = []
  let cur = null
  for (const l of lines) {
    if (l.startsWith(SURAH_TITLE)) { cur = { lines: [] }; surahs.push(cur); continue }
    if (!cur) throw new Error('surə başlığından əvvəl sətir')
    cur.lines.push(l)
  }
  return surahs.map((s) => {
    let body = s.lines
    let basmala = ''
    // Bəsmələ sətri: rəqəmsiz ayə dairəsi ilə bitən ilk sətir
    if (body[0] && body[0].includes('\u06DD') && !AR_DIGITS.test(body[0])) { basmala = body[0]; body = body.slice(1) }
    const tokens = body.join(' ').split(' ').filter(Boolean)
    const ayahs = []
    let buf = []
    for (const t of tokens) {
      buf.push(t)
      if (t.includes('\u06DD')) {
        const m = t.match(CIRCLE)
        if (!m) throw new Error(`gözlənilməz ayə dairəsi: ${t}`)
        ayahs.push({ n: toNum(m[1]), text: buf.join(' ') })
        buf = []
      }
    }
    if (buf.length) ayahs.push({ n: 0, text: buf.join(' ') })   // dairəsiz qalıq — yoxlamada xəta
    return { basmala, ayahs }
  })
}

// Hərf skeleti (yalnız yoxlama üçün; heç yerdə göstərilmir)
const FOLD = { 'ی': 'ي', 'ى': 'ي', 'ے': 'ي', 'ک': 'ك', 'ہ': 'ه', 'ۃ': 'ة', 'ھ': 'ه', 'ٱ': 'ا', 'ٰ': 'ا', 'ٮ': 'ي', 'ڪ': 'ك', 'ۂ': 'ه', 'ﺎ': 'ا' }
export function skeleton(s) {
  return [...String(s)].map(c => FOLD[c] || c).join('')
    .replace(/[^\u0621-\u063F\u0641-\u064A]/g, '')
    .replace(/[اأإآءؤئوي]/g, '')   // yazılış fərqi ən çox uzun sait və həmzədədir — samitlər qalır
}

function main() {
  const src = arg('--src') ? fs.readFileSync(arg('--src'), 'utf8') : null
  if (!src) { console.error(`✗ --src <fayl> lazımdır. Endir: curl -L -o /tmp/ip.ts ${SRC_URL}`); process.exit(1) }
  const surahs = splitSurahs(parseLines(src))
  const uth = JSON.parse(fs.readFileSync('seo-data/quran/quran-uthmani.json', 'utf8')).ayahs
  const bad = []
  if (surahs.length !== 114) bad.push(`surə sayı ${surahs.length}`)
  surahs.forEach((s, i) => {
    const n = i + 1
    if (n === 1) return   // Fatihə — başqa nömrələmə (yuxarıda), yazılmır
    const want = SURAH_META[i][4]
    if (want !== uth[i].length) bad.push(`${n}: surahMeta ${want} ≠ quran-uthmani ${uth[i].length}`)
    if (s.ayahs.length !== want) bad.push(`${n}: ${s.ayahs.length} ayə, gözlənilən ${want}`)
    s.ayahs.forEach((a, k) => { if (a.n !== k + 1) bad.push(`${n}:${k + 1} dairədə ${a.n}`) })
    if ((n === 9) !== !s.basmala) bad.push(`${n}: bəsmələ ${s.basmala ? 'var' : 'yoxdur'}`)
  })
  const verify = arg('--verify')
  if (verify) {
    const ref = JSON.parse(fs.readFileSync(verify, 'utf8')).verses
    const map = new Map(ref.map(v => [v.verse_key, v.text_indopak]))
    let diff = 0
    surahs.forEach((s, i) => {
      if (i === 0) return
      s.ayahs.forEach((a, k) => {
        const key = `${i + 1}:${k + 1}`
        if (skeleton(a.text) !== skeleton(map.get(key))) { diff++; if (diff <= 20) console.log('  skelet fərqi', key) }
      })
    })
    console.log(`Skelet yoxlaması (quran.com IndoPak): ${diff} fərqli ayə / ${6236 - 7}`)
  }
  if (bad.length) { console.error('✗ Yoxlama keçmədi:\n  ' + bad.slice(0, 40).join('\n  ')); process.exit(1) }
  fs.mkdirSync(OUT, { recursive: true })
  let bytes = 0, count = 0
  surahs.forEach((s, i) => {
    if (i === 0) return
    const json = JSON.stringify({ s: i + 1, basmala: s.basmala, ayahs: s.ayahs.map(a => a.text) })
    fs.writeFileSync(path.join(OUT, `${i + 1}.json`), json + '\n')
    bytes += Buffer.byteLength(json) + 1
    count += s.ayahs.length
  })
  console.log(`✓ 113 surə, ${count} ayə → ${OUT} (${(bytes / 1024).toFixed(0)} KB)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) main()
