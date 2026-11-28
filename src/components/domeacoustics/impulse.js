// ═══════════════════════════════════════════════════════
// Günbəzin akustikası (/dome-acoustics) — sintetik impuls cavabları (saf hesab, xarici IR faylı yoxdur)
// tests/unit/dome-acoustics.test.js
//
// Hər məkan: sadələşdirilmiş kəsik (en W, hündürlük H, metr), mənbə və dinləyici.
// • Erkən əks olunmalar — xəyali mənbə (image source) üsulu: döşəmə, divarlar, tavan/günbəz
//   (1-ci və 2-ci tərtib); gecikmə = (əks yol − birbaşa yol) / c, amplituda = birbaşa / əks × r.
// • Gec əks-səda — eksponensial sönən küy: 10^(−3t / RT60) (60 dB RT60-da), başlanğıcda qısa artım;
//   yüksək tezliklər daha tez sönür (zamanla güclənən bir qütblü alçaq süzgəc).
// • Birbaşa səs IR-də yoxdur (o "quru" yoldadır); hər kanalın enerjisi ENERGY-ə normallaşdırılır.
// • Küy toxumlu (mulberry32) — eyni giriş, eyni IR (testlər).
// ═══════════════════════════════════════════════════════

export const C_SOUND = 343   // m/s
export const ENERGY = 0.5    // Σh² hər kanal üçün

// Ölçülər təxminidir (təsvir üçün): open — tavan yoxdur (həyət)
export const SPACES = {
  courtyard: {
    id: 'courtyard', rt60: 0.45, W: 40, H: 8, open: true,
    src: { x: -14, z: 3 }, lis: { x: 6, z: 1.6 },
    refl: { floor: 0.55, wall: 0.45, ceil: 0 }, late: 0.35, buildup: 0.01,
  },
  small: {
    id: 'small', rt60: 1.2, W: 12, H: 8, open: false,
    src: { x: -4, z: 1.6 }, lis: { x: 3, z: 1.2 },
    refl: { floor: 0.3, wall: 0.8, ceil: 0.75 }, late: 0.6, buildup: 0.025,
  },
  dome: {
    id: 'dome', rt60: 6, W: 60, H: 44, open: false,
    src: { x: -18, z: 1.6 }, lis: { x: 10, z: 1.2 },
    refl: { floor: 0.45, wall: 0.92, ceil: 0.95 }, late: 1, buildup: 0.09,
    // Çökük günbəz səsi toplayır: günbəzdən qayıdan güclü dəstə və onun təkrarları
    focus: { gain: 0.5, repeats: 3 },
  },
}
export const SPACE_IDS = ['courtyard', 'small', 'dome']

/** Toxumlu təsadüfi ədəd [0, 1) */
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** IR-in uzunluğu (saniyə) */
export const irSeconds = (sp) => Math.min(8, sp.rt60 * 1.25 + 0.06)

/**
 * Erkən əks olunmalar: [{ t (s), g, kind }] — gecikməyə görə sıralanır.
 * Divarlar x = ±W/2, döşəmə z = 0, tavan z = H (open olanda yoxdur).
 */
export function earlyReflections(sp) {
  const { W, H, src, lis, refl } = sp
  const d0 = Math.hypot(src.x - lis.x, src.z - lis.z)
  const imgs = [
    { x: src.x, z: -src.z, r: refl.floor, kind: 'floor' },
    { x: -W - src.x, z: src.z, r: refl.wall, kind: 'wall' },
    { x: W - src.x, z: src.z, r: refl.wall, kind: 'wall' },
    // 2-ci tərtib: iki divar, divar + döşəmə
    { x: 2 * W + src.x, z: src.z, r: refl.wall * refl.wall, kind: 'wall2' },
    { x: -2 * W + src.x, z: src.z, r: refl.wall * refl.wall, kind: 'wall2' },
    { x: -W - src.x, z: -src.z, r: refl.wall * refl.floor, kind: 'wall-floor' },
    { x: W - src.x, z: -src.z, r: refl.wall * refl.floor, kind: 'wall-floor' },
  ]
  if (!sp.open) {
    imgs.push(
      { x: src.x, z: 2 * H - src.z, r: refl.ceil, kind: 'ceil' },
      { x: src.x, z: 2 * H + src.z, r: refl.ceil * refl.floor, kind: 'ceil-floor' },
      { x: -W - src.x, z: 2 * H - src.z, r: refl.ceil * refl.wall, kind: 'ceil-wall' },
      { x: W - src.x, z: 2 * H - src.z, r: refl.ceil * refl.wall, kind: 'ceil-wall' },
    )
  }
  const out = imgs.map((m) => {
    const d = Math.hypot(m.x - lis.x, m.z - lis.z)
    return { t: (d - d0) / C_SOUND, g: (d0 / d) * m.r, kind: m.kind }
  }).filter((e) => e.t > 0 && e.g > 0)
  if (sp.focus && !sp.open) {
    // Günbəzdən dinləyiciyə toplanan dəstə: tavan yolunun təkrarları (hər dəfə zəifləyir)
    const base = out.find((e) => e.kind === 'ceil')
    for (let i = 1; base && i <= sp.focus.repeats; i++) {
      out.push({ t: base.t * (1 + i), g: base.g * sp.focus.gain * Math.pow(refl.ceil * refl.floor, i), kind: 'focus' })
    }
  }
  return out.sort((a, b) => a.t - b.t)
}

/**
 * İmpuls cavabı: [Float32Array sol, Float32Array sağ] (sampleRate tezliyində).
 * Sağ kanalın küyü başqa toxumla, erkən əks olunmalar bir az sürüşmüş — stereo genişlik.
 */
export function makeImpulse(spaceId, sampleRate = 48000, seed = 1) {
  const sp = SPACES[spaceId]
  if (!sp) throw new Error(`naməlum məkan: ${spaceId}`)
  const n = Math.max(1, Math.round(irSeconds(sp) * sampleRate))
  const early = earlyReflections(sp)
  const onset = early.length ? early[0].t : 0.005
  const k = (6.907755 / sp.rt60) / sampleRate   // ln(1000) / RT60 → 60 dB amplitudada
  const chans = [0, 1].map((ch) => {
    const h = new Float32Array(n)
    const rnd = mulberry32(seed * 7919 + ch * 104729 + 17)
    const i0 = Math.round(onset * sampleRate)
    const ramp = Math.max(1, Math.round(sp.buildup * sampleRate))
    let y = 0
    for (let i = i0; i < n; i++) {
      const env = Math.exp(-k * i) * Math.min(1, (i - i0) / ramp)
      const frac = i / n
      const a = 0.85 - 0.65 * frac            // zamanla daha "tutqun" (yüksək tezlik tez sönür)
      y += a * ((rnd() * 2 - 1) - y)
      h[i] = y * env * sp.late
    }
    const shift = ch ? 0.0007 : 0
    for (const e of early) {
      const idx = Math.round((e.t + shift) * sampleRate)
      if (idx > 0 && idx < n) h[idx] += e.g
    }
    // Enerji normallaşdırması
    let sum = 0
    for (let i = 0; i < n; i++) sum += h[i] * h[i]
    const s = sum > 0 ? Math.sqrt(ENERGY / sum) : 0
    for (let i = 0; i < n; i++) h[i] *= s
    return h
  })
  return chans
}

/**
 * Schroeder əks inteqralı ilə əks-səda müddəti (T20 → RT60): EDC −5 dB-dən −25 dB-yə düşmə vaxtı × 3.
 * Test və yoxlama üçün.
 */
export function estimateRt60(h, sampleRate) {
  const n = h.length
  const edc = new Float64Array(n)
  let acc = 0
  for (let i = n - 1; i >= 0; i--) { acc += h[i] * h[i]; edc[i] = acc }
  const total = edc[0] || 1
  const db = (i) => 10 * Math.log10(edc[i] / total)
  let i5 = -1, i25 = -1
  for (let i = 0; i < n; i++) {
    if (i5 < 0 && db(i) <= -5) i5 = i
    if (i25 < 0 && db(i) <= -25) { i25 = i; break }
  }
  if (i5 < 0 || i25 < 0) return null
  return ((i25 - i5) / sampleRate) * 3
}

/** Bərabər güclü qarışıq: p ∈ [0, 1] → { dry, wet } */
export function mixGains(p) {
  const x = Math.max(0, Math.min(1, p))
  return { dry: Math.cos((x * Math.PI) / 2), wet: Math.sin((x * Math.PI) / 2) }
}

/** Analizatorun nümunələrindən səs səviyyəsi 0…1 (RMS, yumşaq miqyas) */
export function levelOf(samples) {
  if (!samples?.length) return 0
  let s = 0
  for (let i = 0; i < samples.length; i++) s += samples[i] * samples[i]
  const rms = Math.sqrt(s / samples.length)
  return Math.max(0, Math.min(1, rms * 4))
}
