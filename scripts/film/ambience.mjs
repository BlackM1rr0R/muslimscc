// ── Təbiət fonu (külək / su / yarpaq) — filmlərin səssiz yerlərini doldurur (giriş, tərcümə kartı, son kadr). ──
// Sahibin qərarı (2026-12-31): heç bir videoda tam sükut qalmasın. MUSİQİ YOX, ton YOX, canlı səsi YOX — yalnız süzülmüş küy,
// burada hesablanır (yazılı səs faylı yoxdur → müəllif hüququ iddiası da ola bilməz).
// QURAN QAYDASI: tilavət zamanı fon TAM 0-dır (tilavətdən əvvəl sönür, bitəndən sonra qayıdır). Diktor zamanı zəifdir.
// Deterministikdir: eyni film → eyni səs (uzun filmin seqmentləri və təkrar render üçün).
import fs from 'node:fs'

export const SR = 48000
const LEVEL = 0.05        // tam səviyyədə RMS ≈ −26 dBFS (telefon dinamikində eşidilir, diktordan aydın zəifdir)
const NARR = 0.3          // diktorun altında pay (≈ −36 dBFS)
const KINDS = { sea: 'water', water: 'water', garden: 'leaves', rain: 'water' }
/** Mövzu → səs növü (xəritə, dağ, səhra, dan, kosmos — külək) */
export const kindOf = (theme) => KINDS[theme] || 'wind'

const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1 }
/** Rezonanslı zolaq süzgəci (SVF) — mərkəz tezliyi hər blokda dəyişə bilir */
function band(q) {
  let lo = 0, bp = 0, f = 0.1
  return { set: (hz) => { f = 2 * Math.sin(Math.PI * Math.min(hz, 7000) / SR) }, run: (x) => { lo += f * bp; const hi = x - lo - q * bp; bp += f * hi; return bp } }
}

/**
 * Səsin hündürlük əyrisi: g(t) ∈ [0, 1]. recite — tilavət aralıqları (0), narrate — diktor aralıqları (NARR), qalan — 1.
 * Tilavətdən əvvəl 0.45 s-də sönür; bitəndən sonra 0.15 s gözləyib 0.6 s-də qayıdır.
 */
export function gainAt({ recite = [], narrate = [], total }) {
  const lin = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)))
  return (t) => {
    let g = 1
    for (const [a, b] of narrate) g = Math.min(g, 1 - (1 - NARR) * Math.min(lin(a - 0.35, a, t), 1 - lin(b, b + 0.4, t)))
    for (const [a, b] of recite) g = Math.min(g, 1 - Math.min(lin(a - 0.45, a, t), 1 - lin(b + 0.15, b + 0.75, t)))
    return g * lin(0, 0.25, t) * (1 - lin(total - 0.6, total, t))
  }
}

/** Fon → Int16 stereo PCM. kindAt(t) — həmin anın səs növü (kolleksiyada mövzu dəyişir; növlər 1.6 s-də keçir). */
export function ambience({ total, recite, narrate, kindAt = () => 'wind', seed = 7 }) {
  const n = Math.round(total * SR), pcm = new Int16Array(n * 2), gain = gainAt({ recite, narrate, total })
  const mix = { wind: 0, water: 0, leaves: 0 }; mix[kindAt(0)] = 1
  const BLOCK = 480, mk = (s) => ({ r: rng(s), w1: band(0.55), w2: band(0.8), a1: band(1.1), a2: band(1.2), l1: band(1.0) })
  const ch = [mk(seed * 131 + 1), mk(seed * 131 + 2)], ph = (seed % 97) * 0.7
  let g0 = gain(0)
  for (let b = 0; b < n; b += BLOCK) {
    const t = b / SR, len = Math.min(BLOCK, n - b), g1 = gain((b + len) / SR), k = kindAt(t)
    for (const x in mix) mix[x] += ((x === k ? 1 : 0) - mix[x]) * 0.02
    // yavaş nəfəslər: üç uyğunsuz dövr — təkrar eşidilmir
    const gust = 0.5 + 0.22 * Math.sin(t * 0.83 + ph) + 0.17 * Math.sin(t * 0.37 + ph * 1.7) + 0.11 * Math.sin(t * 1.9 + ph * 0.6)
    const wave = 0.5 + 0.5 * Math.sin(t * 0.95 + ph + 0.5 * Math.sin(t * 0.23)), rustle = 0.5 + 0.3 * Math.sin(t * 1.27 + ph) + 0.2 * Math.sin(t * 3.1 + ph * 2)
    for (const c of ch) { c.w1.set(260 + 330 * gust); c.w2.set(700 + 700 * gust); c.a1.set(520 + 380 * wave); c.a2.set(1500 + 1500 * wave); c.l1.set(2300 + 900 * rustle) }
    const wA = mix.wind * (0.75 + 0.5 * gust), aA = mix.water * (0.62 + 0.6 * wave), lA = mix.leaves
    for (let i = 0; i < len; i++) {
      const g = (g0 + (g1 - g0) * i / len) * LEVEL * 32767
      for (let j = 0; j < 2; j++) {
        const c = ch[j], x = c.r()
        const w = c.w1.run(x) * 5.2 + c.w2.run(x) * 3, a = c.a1.run(x) * 5.6 + c.a2.run(x) * 3.4 * (0.4 + 0.6 * wave), l = c.l1.run(x) * 3.4 * (0.35 + 0.65 * rustle)
        const v = (w * wA + a * aA + (l + w * 0.45) * lA) * g
        pcm[(b + i) * 2 + j] = Math.max(-32768, Math.min(32767, Math.round(v)))
      }
    }
    g0 = g1
  }
  return pcm
}

/** Filmin zaman xəttindən aralıqlar (uzun film / xəritə Short-u və tək ayə filmi) */
export function filmSpans(film) {
  const T = film.time
  if (film.long) {
    const secs = film.sections.filter((s) => s.name !== 'verse')
    return { total: T.total, recite: T.items.map((i) => [i.audio, i.verseEnd]), narrate: secs.map((s) => [s.from + 0.25, s.to - 0.4]), kindAt: (t) => kindOf((T.items.findLast((i) => t >= i.from) || T.items[0]).theme) }
  }
  const end = film.tafsir.chunks.at(-1).to
  return { total: T.total, recite: [[T.audio, T.verseEnd ?? T.story]], narrate: [[T.voice, T.voice + end]], kindAt: () => kindOf(film.theme) }
}

/** WAV faylı yaz → yol */
export function writeAmbience(film, file, seed = 7) {
  const pcm = ambience({ ...filmSpans(film), seed }), h = Buffer.alloc(44), len = pcm.byteLength
  h.write('RIFF', 0); h.writeUInt32LE(36 + len, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22)
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(len, 40)
  fs.writeFileSync(file, Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, len)]))
  return file
}
