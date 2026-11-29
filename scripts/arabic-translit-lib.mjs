// ═══════════════════════════════════════════════════════
// Ərəb mətnindən işarəli transliterasiya — QAYDA ƏSASLI, deterministik
//
//   transliterate(arabic, 'az' | 'en' | 'tr') → sətir
//
// Mənbə həmişə hərəkəli ərəb mətnidir (prayerGuide.js → ZIKR[*].ar; Fatihə və
// İxlas — saytın Quran mətni, Osmani yazılış). Burada heç bir dua/ayə əl ilə
// yazılmır: nəticə yalnız hərflərdən və hərəkələrdən hesablanır. Mətn dəyişsə
// transliterasiya da yenidən qurulur (scripts/build-prayer-translit.mjs).
//
// QAYDALAR (cədvəl: TRANSLIT_RULES, sənəd üçün):
//  • Samitlər — PROFILES (az/en/tr): ح ḥ ≠ ه h, ص ṣ ≠ س s, ض ḍ, ط ṭ ≠ ت t,
//    ظ ẓ, ذ ḏ (en: dh) ≠ ز z, ث ṯ (en: th), ع ʿ, ء ʾ, ق q (tr: ḳ) ≠ ك k,
//    غ ğ (en: gh), خ x (en: kh, tr: ḫ).
//  • Uzun saitlər: ā ī ū (makron, hər üç profildə eyni). Mənbə: fəthə + ا/ى,
//    xəncər əlif ٰ, kəsrə + ي, zəmmə + و, kiçik و/ي (ۥ ۦ), آ.
//  • Qısa fəthə (az/tr): «qalın» hərfin yanında a, qalan yerdə ə (tr: e).
//    Qalın: خ ص ض ط ظ غ ق ر (yalnız fəthə daşıyan hərf qalındırsa və ya
//    hecanı bağlayan növbəti hərf — sükunlu/şəddəli — qalındırsa); Allah
//    adındakı ل da qalın sayılır. en: həmişə a.
//  • Şəddə — qoşa samit (bb, ll …).
//  • Artikl ال: günəş hərflərində assimilyasiya (ar-raḥmān), ay hərflərində
//    al-; tire artikldən sonra qoyulur.
//  • Vəsl həmzəsi (ٱ və ya hərəkəsiz başlanğıc ا): fasilədən sonra a/i/u ilə
//    oxunur; mətnin ortasında oxunmur — əvvəlki söz ona bitişir, uzun sait
//    qısalır (lā + aḍ- → laḍ-), sükunla bitən sözə i, tənvinə -ni əlavə olunur.
//  • Allah adı (الله، لله، بالله، اللهم …): lām-şəddə + ā.
//  • Tənvin: -un/-in/-an; fasilədə -un/-in düşür, -an → ā (ةً → h).
//  • Fasilə forması (vəqf): ayə sonunda (۝), vergüldə (،) və mətnin sonunda
//    son qısa sait düşür, ة → h.
//  • Söz başında həmzə yazılmır (ʾ yalnız söz ortasında/sonunda).
//  • وَ / فَ bağlayıcısı: sonrakı hərf hərəkəlidirsə və ya həmzədirsə ayrıca
//    yazılır (va iyyāka, va ʿalā); sükunlu hərfdən əvvəl bitişik qalır (vaḥdahū).
//  • Əvəzlik ـهُ / ـهِ iki hərəkəli hərf arasında uzanır (ʿabduhū wa) — yalnız
//    sadə (imlai) yazılışda; Osmani yazılış bunu özü ۥ / ۦ ilə göstərir.
//  • Osmani yazılış: ۟ oxunmayan hərf; ۢ / ۭ iqlab (n → m); sükunsuz son nun
//    + növbəti sözün şəddəli hərfi → idğam (yakul lahū).
//  • İmlai yazılışda əlifi yazılmayan sözlər (cədvəl ORTHO_LONG): إله، الرحمن،
//    هذا، هذه، ذلك، لكن — xəncər əlif yoxdursa uzun ā əlavə olunur.
//  Tətbiq OLUNMAYANLAR: təcviddə ğunnə, ixfa, idğamın digər növləri (yalnız
//  mətndə açıq işarələnən idğam), məd uzunluğu (2/4/6 hərəkə). Xüsusi adlar
//  böyük hərflə yazılmır (yalnız cümlə başı və Allah adı ilə başlayan söz).
// ═══════════════════════════════════════════════════════

// ── İşarələr ──
const FATHA = 'َ'
const DAMMA = 'ُ'
const KASRA = 'ِ'
const FATHATAN = 'ً'
const DAMMATAN = 'ٌ'
const KASRATAN = 'ٍ'
const SHADDA = 'ّ'
const SUKUN = 'ْ'
const SUKUN_UTH = 'ۡ'
const DAGGER = 'ٰ'
const MADDA = 'ٓ'
const SMALL_WAW = 'ۥ'
const SMALL_YA = 'ۦ'
const SILENT = new Set(['۟', '۠'])
const IQLAB = new Set(['ۢ', 'ۭ'])
const OPEN_TANWIN = { 'ࣰ': 'a', 'ࣱ': 'u', 'ࣲ': 'i' }
const AYAH_END = '۝'
const WASLA = 'ٱ'
const TATWEEL = 'ـ'

const LETTER = /[ء-غف-يٱ]/
const PAUSE_PUNCT = { [AYAH_END]: '.', '،': ',', ',': ',', '.': '.', '؛': ';', '؟': '?' }

// ── Profillər (samit → latın) ──
const BASE = {
  'ء': 'ʾ', 'ب': 'b', 'ت': 't', 'ث': 'ṯ', 'ج': 'c', 'ح': 'ḥ', 'خ': 'x', 'د': 'd', 'ذ': 'ḏ',
  'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ş', 'ص': 'ṣ', 'ض': 'ḍ', 'ط': 'ṭ', 'ظ': 'ẓ', 'ع': 'ʿ',
  'غ': 'ğ', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 't',
  'و': 'v', 'ي': 'y',
}
export const PROFILES = {
  az: { cons: BASE, aLight: 'ə', aHeavy: 'a', locale: 'az' },
  tr: { cons: { ...BASE, 'خ': 'ḫ', 'ق': 'ḳ' }, aLight: 'e', aHeavy: 'a', locale: 'tr' },
  en: {
    cons: { ...BASE, 'ث': 'th', 'ج': 'j', 'خ': 'kh', 'ذ': 'dh', 'ش': 'sh', 'غ': 'gh', 'و': 'w' },
    aLight: 'a', aHeavy: 'a', locale: 'en',
  },
}

// Qalın (təfxim) hərflər — qısa fəthənin a/ə seçimi üçün
const HEAVY = new Set(['خ', 'ص', 'ض', 'ط', 'ظ', 'غ', 'ق', 'ر'])
const HAMZA_SEATS = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ'])

// İmlai yazılışda uzun ā yazılmayan sözlər: kök skelet → ā alan hərfin indeksi
const ORTHO_LONG = { 'اله': 1, 'رحمن': 2, 'هذا': 0, 'هذه': 0, 'ذلك': 0, 'لكن': 0 }

/** Sənəd üçün qaydalar cədvəli (hesabatda və testdə istifadə olunur) */
export const TRANSLIT_RULES = [
  ['ح', 'ḥ', 'ḥ', 'ḥ'], ['ه', 'h', 'h', 'h'], ['ص', 'ṣ', 'ṣ', 'ṣ'], ['س', 's', 's', 's'],
  ['ض', 'ḍ', 'ḍ', 'ḍ'], ['ظ', 'ẓ', 'ẓ', 'ẓ'], ['ذ', 'ḏ', 'dh', 'ḏ'], ['ز', 'z', 'z', 'z'],
  ['ط', 'ṭ', 'ṭ', 'ṭ'], ['ت', 't', 't', 't'], ['ث', 'ṯ', 'th', 'ṯ'], ['ع', 'ʿ', 'ʿ', 'ʿ'],
  ['ء', 'ʾ', 'ʾ', 'ʾ'], ['ق', 'q', 'q', 'ḳ'], ['ك', 'k', 'k', 'k'], ['غ', 'ğ', 'gh', 'ğ'],
  ['خ', 'x', 'kh', 'ḫ'], ['ج', 'c', 'j', 'c'], ['ش', 'ş', 'sh', 'ş'], ['و', 'v / ū', 'w / ū', 'v / ū'],
  ['ي', 'y / ī', 'y / ī', 'y / ī'], ['ا ى ٰ', 'ā', 'ā', 'ā'],
]

// ── 1) Mətn → sözlər və fasilələr ──
function tokenize(text) {
  const src = String(text || '').normalize('NFC').replace(new RegExp(TATWEEL, 'g'), '')
  const out = [] // { t:'w', s } | { t:'p', p:'.'|',' }
  let cur = ''
  const flush = () => { if (cur) { out.push({ t: 'w', s: cur }); cur = '' } }
  for (const ch of src) {
    if (PAUSE_PUNCT[ch]) { flush(); out.push({ t: 'p', p: PAUSE_PUNCT[ch] }); continue }
    if (/\s/.test(ch)) { flush(); continue }
    const c = ch.codePointAt(0)
    // Quran dayanma işarələri (ۖ ۗ ۘ ۙ ۚ ۛ ۜ), ۞ — oxunuşa təsir etmir
    if ((c >= 0x06D6 && c <= 0x06DC) || c === 0x06DE || c === 0x06E9) continue
    cur += ch
  }
  flush()
  return out
}

// ── 2) Söz → hərflər (işarələri ilə) ──
function letters(word) {
  const L = []
  for (const ch of word) {
    if (LETTER.test(ch)) {
      if (ch === 'آ') { L.push(mk('ا')); L[L.length - 1].maddaSeat = true; continue }
      L.push(mk(ch)); continue
    }
    const x = L[L.length - 1]
    if (!x) continue
    if (ch === FATHA) x.v = 'a'
    else if (ch === KASRA) x.v = 'i'
    else if (ch === DAMMA) x.v = 'u'
    else if (ch === FATHATAN) x.tan = 'a'
    else if (ch === KASRATAN) x.tan = 'i'
    else if (ch === DAMMATAN) x.tan = 'u'
    else if (OPEN_TANWIN[ch]) x.tan = OPEN_TANWIN[ch]
    else if (ch === SHADDA) x.sh = true
    else if (ch === SUKUN || ch === SUKUN_UTH) x.suk = true
    else if (ch === DAGGER) x.dag = true
    else if (ch === MADDA) x.madda = true
    else if (ch === SMALL_WAW) x.sw = true
    else if (ch === SMALL_YA) x.sy = true
    else if (SILENT.has(ch)) x.silent = true
    else if (IQLAB.has(ch)) x.iqlab = true
  }
  return L
}
function mk(ch) { return { ch, v: null, tan: null, sh: false, suk: false, dag: false, madda: false, sw: false, sy: false, silent: false, iqlab: false } }
const bare = (l) => l && !l.v && !l.tan && !l.sh && !l.suk && !l.dag && !l.madda
const skel = (L) => L.map(l => (l.ch === WASLA || 'أإآ'.includes(l.ch) ? 'ا' : l.ch)).join('')

// ── 3) Söz → fonem siyahısı ──
// item: { k:'C', ch, gem, art, allah, tanwin, bareFinal, iqlab } | { k:'V', q:'a'|'i'|'u', long } | { k:'B', s:'-'|' ' }
function analyze(word, uth) {
  const L = letters(word)
  const sk = skel(L)
  const allahWord = /^[وف]?[بلتك]?ا?لله(م)?$/.test(sk)
  const info = { items: [], wasl: false, art: false, allah: allahWord, waslQ: 'i' }
  const items = info.items

  // İmlai yazılışın uzun ā istisnaları
  const forceLong = new Set()
  if (!L.some(l => l.dag)) {
    for (let s = 0; s <= 2 && s < L.length; s++) {
      let rest = sk.slice(s)
      let off = s
      if (ORTHO_LONG[rest] === undefined && rest.startsWith('ال')) { rest = rest.slice(2); off += 2 }
      if (ORTHO_LONG[rest] !== undefined) { forceLong.add(off + ORTHO_LONG[rest]); break }
    }
  }

  const lastV = () => { const x = items[items.length - 1]; return x && x.k === 'V' ? x : null }
  let afterWasl = false // əvvəlki hərf vəsl əlifi idi (artikl lamı gözlənilir)
  let assimNext = false

  for (let i = 0; i < L.length; i++) {
    const l = L[i]
    if (l.silent) continue
    const next = L[i + 1]

    // Vəsl əlifi: ٱ və ya sadə yazılışda hərəkəsiz başlanğıc ا (sonrakı hərf hərəkəsiz)
    if (l.ch === WASLA || (l.ch === 'ا' && !l.maddaSeat && bare(l) && next && !next.v && !next.tan &&
        (i === 0 || (i === 1 && L[0].v && !L[0].sh)))) {
      if (i === 0) {
        info.wasl = true
        // fasilədən sonra: artikldə a, başqa sözdə 3-cü hərf zəmməlidirsə u, yoxsa i
        info.waslQ = L[2]?.v === 'u' ? 'u' : 'i'
      }
      afterWasl = true
      continue
    }

    // Artikl lamı
    if (afterWasl && l.ch === 'ل' && !l.v && !l.tan) {
      afterWasl = false
      if (i === 1) info.art = true
      if (allahWord && next?.ch === 'ل') continue // Allah: lam növbəti şəddəli lamda
      if (!l.suk && next?.sh) { items.push({ k: 'C', ch: next.ch, art: true }); items.push({ k: 'B', s: '-' }); assimNext = true; continue }
      items.push({ k: 'C', ch: 'ل', art: true }); items.push({ k: 'B', s: '-' }); continue
    }
    afterWasl = false

    // Əlif (vəsl deyil)
    if (l.ch === 'ا') {
      const v = lastV()
      const prevL = L[i - 1]
      if (prevL?.tan === 'a') continue // tənvindən sonrakı əlif oxunmur
      if (l.maddaSeat && !(uth && v && v.q === 'a' && !v.long)) {
        // آ — həmzə + ā
        items.push({ k: 'C', ch: 'ء' }); items.push({ k: 'V', q: 'a', long: true }); continue
      }
      if (v && v.q === 'a' && !v.long) { v.long = true; continue }
      // cəm vavından sonrakı əlif (قَالُوا) oxunmur
      if (i === L.length - 1 && prevL?.ch === 'و') continue
      if (l.v || l.tan) { pushCons({ ...l, ch: 'ء' }, i); continue }
      continue
    }

    // Əlif məqsurə
    if (l.ch === 'ى' && !l.v && !l.tan && !l.sh) {
      const v = lastV()
      if (v && (v.q === 'a' || l.dag)) { v.q = 'a'; v.long = true } else if (v && v.q === 'i') v.long = true
      continue
    }

    // Uzun ū / ī daşıyıcısı
    if ((l.ch === 'و' || l.ch === 'ي') && !l.v && !l.tan && !l.sh) {
      const v = lastV()
      const q = l.ch === 'و' ? 'u' : 'i'
      if (v && v.q === q && !v.long) { v.long = true; continue }
      // fəthə + و/ي sükun → diftonq (samit kimi)
    }

    pushCons(l, i)
  }

  function pushCons(l, i) {
    const ch = HAMZA_SEATS.has(l.ch) ? 'ء' : l.ch
    const gem = l.sh && !assimNext
    assimNext = false
    const isLast = i === L.length - 1
    const c = { k: 'C', ch, gem }
    // artikldən sonrakı həmzə sözün başıdır — yazılmır (al-aʿlā)
    const prevB = items[items.length - 1]
    if (ch === 'ء' && prevB?.k === 'B' && prevB.s === '-') c.skip = true
    if (allahWord && ch === 'ل' && l.sh && L[i + 1]?.ch === 'ه') c.allah = true
    if (!c.skip) items.push(c)
    // sait
    if (l.tan) {
      items.push({ k: 'V', q: l.tan, long: false })
      items.push({ k: 'C', ch: l.iqlab ? 'م' : 'ن', tanwin: true })
      return
    }
    let q = l.v
    if (!q && l.ch === 'إ') q = 'i'
    if (!q && l.dag) q = 'a'
    if (q) {
      const long = (q === 'a' && (l.dag || c.allah || forceLong.has(i))) || (q === 'u' && l.sw) || (q === 'i' && l.sy)
      items.push({ k: 'V', q, long })
    } else if (isLast && !l.suk && uth) {
      c.bareFinal = true // Osmani: sükunsuz son samit (idğam ola bilər)
      if (l.iqlab) c.ch = 'م'
    }
  }

  // وَ / فَ bağlayıcısının ayrılması
  if ((L[0]?.ch === 'و' || L[0]?.ch === 'ف') && L[0].v === 'a' && !L[0].sh && L.length > 2 && !allahWord) {
    const n1 = L[1]
    const sepByVowel = n1 && LETTER.test(n1.ch) && n1.ch !== 'ا' && n1.ch !== WASLA && (n1.v || n1.tan || n1.sh || HAMZA_SEATS.has(n1.ch))
    if (sepByVowel && items[0]?.k === 'C' && items[1]?.k === 'V') {
      items.splice(2, 0, { k: 'B', s: ' ' })
      // ayrılmış sözün başındakı həmzə yazılmır
      if (items[3]?.k === 'C' && items[3].ch === 'ء') items.splice(3, 1)
    }
  }
  return info
}

// ── 4) Fasilə forması (vəqf) ──
function pausal(items) {
  const t = items
  const last = t[t.length - 1]
  if (!last) return
  if (last.k === 'C' && last.tanwin) {
    t.pop()
    const v = t[t.length - 1]
    const c = t[t.length - 2]
    if (v.q === 'a' && !(c && c.ch === 'ة')) v.long = true
    else t.pop()
  } else if (last.k === 'V' && !last.long) {
    t.pop()
  }
  const f = t[t.length - 1]
  if (f && f.k === 'C' && f.ch === 'ة') f.ch = 'ه'
}

// ── 5) İfadə (iki fasilə arası) → bir axın ──
function buildPhrase(words, uth) {
  const stream = []
  words.forEach((w, j) => {
    const items = w.items.map(x => ({ ...x }))
    const isLast = j === words.length - 1
    if (isLast) pausal(items)
    const startCap = w.allah && w.wasl
    if (j === 0) {
      if (w.wasl) items.unshift({ k: 'V', q: w.art || w.allah ? 'a' : w.waslQ, long: false, cap: startCap })
      if (items[0]?.k === 'C' && items[0].ch === 'ء') items.shift()
    } else {
      const prev = lastItem(stream)
      if (w.wasl) {
        if (prev.k === 'V' && prev.long) prev.long = false
        else if (prev.k === 'C') stream.push({ k: 'V', q: 'i', long: false })
      } else {
        // Osmani idğam: sükunsuz son nun + şəddəli başlanğıc
        if (prev.k === 'C' && prev.bareFinal && prev.ch === 'ن' && items[0]?.k === 'C' && items[0].gem) {
          prev.ch = items[0].ch
          items[0].gem = false
        }
        stream.push({ k: 'B', s: ' ' })
        if (items[0]?.k === 'C' && items[0].ch === 'ء') items.shift()
        if (startCap) items[0] = { ...items[0], cap: true }
      }
    }
    // Əvəzlik ـهُ / ـهِ uzanması (sadə yazılış)
    if (!uth && !isLast) {
      const n = items.length
      const v = items[n - 1]
      const h = items[n - 2]
      const pv = items[n - 3]
      const nextW = words[j + 1]
      if (v?.k === 'V' && !v.long && v.q !== 'a' && h?.k === 'C' && h.ch === 'ه' && !h.gem &&
          pv?.k === 'V' && !pv.long && !w.allah && nextW && !nextW.wasl) v.long = true
    }
    stream.push(...items)
  })
  return stream
}
const lastItem = (s) => { for (let i = s.length - 1; i >= 0; i--) if (s[i].k !== 'B') return s[i]; return {} }

// ── 6) Axın → mətn ──
function render(stream, profile) {
  const P = PROFILES[profile] || PROFILES.az
  const near = (i, dir) => { for (let j = i + dir; j >= 0 && j < stream.length; j += dir) if (stream[j].k !== 'B') return { x: stream[j], j }; return null }
  let out = ''
  stream.forEach((it, i) => {
    if (it.k === 'B') { out += it.s; return }
    let s
    if (it.k === 'C') {
      const sym = P.cons[it.ch] ?? ''
      s = it.gem ? sym + sym : sym
    } else {
      if (it.q === 'a') {
        if (it.long) s = 'ā'
        else {
          const p = near(i, -1)
          const prevC = p && p.x.k === 'C' && p.j === i - 1 ? p.x : null
          const n = near(i, 1)
          const nextC = n && n.x.k === 'C' ? n.x : null
          const nn = n ? near(n.j, 1) : null
          const closes = nextC && (nextC.gem || nextC.art || !nn || nn.x.k !== 'V')
          const heavy = (prevC && HEAVY.has(prevC.ch)) || (nextC && closes && (HEAVY.has(nextC.ch) || nextC.allah))
          s = heavy ? P.aHeavy : P.aLight
        }
      } else s = it.long ? (it.q === 'i' ? 'ī' : 'ū') : it.q
    }
    if (it.cap) s = capFirst(s, P.locale)
    out += s
  })
  return out
}
function capFirst(s, locale) {
  if (!s) return s
  const i = /^[ʿʾ]/.test(s) ? 1 : 0
  return s.slice(0, i) + s.charAt(i).toLocaleUpperCase(locale) + s.slice(i + 1)
}

/** Hərəkəli ərəb mətni → işarəli latın transliterasiyası */
export function transliterate(arabic, profile = 'az') {
  const toks = tokenize(arabic)
  const uth = /[ٱۡ۟ۥۦ]/.test(String(arabic))
  const P = PROFILES[profile] || PROFILES.az
  const parts = []
  let words = []
  let sentenceStart = true
  const flush = (punct) => {
    if (words.length) {
      let s = render(buildPhrase(words, uth), profile)
      if (sentenceStart) s = capFirst(s, P.locale)
      parts.push(s + (punct || ''))
      sentenceStart = punct === '.' || punct === '?'
    } else if (punct && parts.length && !/[.,;?]$/.test(parts[parts.length - 1])) {
      parts[parts.length - 1] += punct
    }
    words = []
  }
  for (const t of toks) {
    if (t.t === 'w') words.push(analyze(t.s, uth))
    else flush(t.p)
  }
  flush('')
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}
