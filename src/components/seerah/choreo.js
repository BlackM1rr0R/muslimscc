// ═══════════════════════════════════════════════════════
// /seerah interaktiv xəritələri — xoreoqrafiya (saf hesab: DOM və three.js yoxdur; test: seerah-map.test.js)
//
// Məlumat YouTube filmlərinin öz faylıdır (scripts/film/maps/*.js). Filmdə vaxt diktor səsindən gəlir;
// burada hər "beat" eyni uzunluqdadır (BEAT san), qalan hər şey — vaxt ifadələri ("enemy%0.85", "march+0.5"),
// açarlar arasında yumşaq keçid, dəstə düzülüşü, ox əyrisi — map-film.js ilə eyni düsturdur.
// (map-film.js brauzer səhifəsidir, top-level await ilə dərhal çəkir — ondan import etmək olmur.)
// Dünya: 3600×2250, x — şərq, y — cənub. Coğrafiya heç vaxt güzgülənmir.
// ═══════════════════════════════════════════════════════
import badr from '../../../scripts/film/maps/l3-123.js'
import uhudMarch from '../../../scripts/film/maps/l3-121.js'
import uhudArchers from '../../../scripts/film/maps/l3-152.js'
import khandaq from '../../../scripts/film/maps/l33-9.js'

export const FILMS = { 'l3-123': badr, 'l3-121': uhudMarch, 'l3-152': uhudArchers, 'l33-9': khandaq }
export const BEAT = 5, VOICE = 3
export const WORLD = { w: 3600, h: 2250 }

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t

/** Film vaxtı: rəqəm, "beat", "beat±san", "beat%pay". Naməlum ad — xəta (səhv addım səssiz keçməsin). */
export function timeOf(map, x) {
  if (typeof x === 'number') return x
  const m = /^([A-Za-z][A-Za-z0-9_]*)(?:([+-])(\d+(?:\.\d+)?)|%(\d*\.?\d+))?$/.exec(String(x))
  if (!m) throw new Error(`xəritə vaxtı oxunmur: ${x}`)
  const end = VOICE + map.beats.length * BEAT
  const i = map.beats.indexOf(m[1])
  const a = i >= 0 ? VOICE + i * BEAT : { title: 0, audio: 1, voice: VOICE, outro: end, total: end + BEAT }[m[1]]
  if (a == null) throw new Error(`xəritədə belə beat yoxdur: ${x}`)
  if (m[4] != null) return a + BEAT * (i >= 0 ? +m[4] : 0)
  return a + (m[2] ? (m[2] === '-' ? -1 : 1) * +m[3] : 0)
}

function keysOf(map, arr) {
  let p = {}
  return (arr || []).map(k => (p = { ...p, ...k })).map(k => ({ ...k, t: timeOf(map, k.t) })).sort((a, b) => a.t - b.t)
}
function at(keys, t, fields) {
  if (!keys.length) return null
  if (t <= keys[0].t) return keys[0]
  const last = keys[keys.length - 1]
  if (t >= last.t) return last
  let i = 0
  while (keys[i + 1].t < t) i++
  const a = keys[i], b = keys[i + 1], k = ss(0, 1, (t - a.t) / Math.max(1e-3, b.t - a.t)), r = { ...a }
  for (const f of fields) if (typeof a[f] === 'number' && typeof b[f] === 'number') r[f] = lerp(a[f], b[f], k)
  return r
}

// Dəstənin düzülüşü: şəbəkə + kiçik təsadüfi yerdəyişmə (deterministik)
function offsets(gr, seed) {
  let s = seed
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const n = gr.dots ?? 60, w = gr.w ?? 300, h = gr.h ?? 80
  const cols = Math.max(1, Math.round(Math.sqrt(n * w / h))), rows = Math.ceil(n / cols)
  return Array.from({ length: n }, (_, k) => {
    const c = k % cols, r = (k / cols) | 0, jx = (rnd() - 0.5) * 0.55, jy = (rnd() - 0.5) * 0.55
    return { x: ((c + 0.5 + jx) / cols - 0.5) * w, y: ((r + 0.5 + jy) / rows - 0.5) * h, ang: rnd() * 6.283, sd: 0.4 + rnd() * 0.9 }
  })
}

/** Ox xətti: Katmull–Rom (hər hissəyə 20 nöqtə) */
export function arrowLine(pts) {
  const n = pts.length, P = []
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)]
    for (let s = 0; s < 20; s++) {
      const q = s / 20, q2 = q * q, q3 = q2 * q
      P.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * q + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * q2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * q3)))
    }
  }
  P.push(pts[n - 1])
  return P
}

const SIDES = { a: '#2f7a52', b: '#b2412f', c: '#d1a64c' }
const cache = new Map()
/** Film məlumatı → hesablanmış açarlar (bir dəfə) */
export function filmOf(id) {
  if (cache.has(id)) return cache.get(id)
  const map = FILMS[id]
  if (!map) throw new Error(`film xəritəsi yoxdur: ${id}`)
  const T = (x) => timeOf(map, x)
  const f = {
    id, T,
    groups: map.groups.map((g, i) => ({
      id: g.id, side: g.side, w: g.w ?? 300, h: g.h ?? 80, scatterR: g.scatterR ?? 280, offs: offsets(g, 71 + i * 13), keys: keysOf(map, g.keys),
      labels: (g.labels || (g.label ? [{ text: g.label, from: g.labelFrom, to: g.labelTo }] : [])).map(l => ({ text: l.text, t0: T(l.from ?? 0), t1: T(l.to ?? 'outro') })),
    })),
    arrows: (map.arrows || []).map(a => ({ side: a.side, w: a.w ?? 26, dashed: !!a.dashed, line: arrowLine(a.pts), t0: T(a.t0), t1: T(a.t1), t2: a.t2 != null ? T(a.t2) : Infinity })),
    pulses: (map.pulses || []).map(p => ({ x: p.x, y: p.y, r: p.r ?? 130, color: p.color ?? '#ffe6a0', t: T(p.t) })),
    dust: (map.dust || []).map(d => ({ x: d.x, y: d.y, w: d.w ?? 300, h: d.h ?? 90, r: d.r ?? 70, t0: T(d.t0), t1: T(d.t1) })),
    wind: (map.wind || []).map(w => ({ angle: w.angle ?? 0, t0: T(w.t0), t1: T(w.t1) })),
    fires: (map.features?.fires || []).map(q => ({ x: q.x, y: q.y, t1: q.t1 != null ? T(q.t1) : Infinity })),
    labels: (map.labels || []).map(l => ({ text: l.text, x: l.x, y: l.y, region: l.style === 'region', t0: l.t0 != null ? T(l.t0) : -1, t1: l.t1 != null ? T(l.t1) : Infinity })),
    light: keysOf(map, map.light),
  }
  cache.set(id, f)
  return f
}

/** Dəstənin t anındakı vəziyyəti */
export const groupAt = (g, t) => at(g.keys, t, ['x', 'y', 'rot', 'spread', 'scatter', 'a'])
/** k-cı nöqtənin dünya koordinatı */
export function dotAt(g, s, k) {
  const o = g.offs[k], rot = (s.rot ?? 0) * Math.PI / 180, sp = s.spread ?? 1, sc = (s.scatter ?? 0) * g.scatterR * o.sd
  const ox = o.x * sp, oy = o.y * sp, cs = Math.cos(rot), sn = Math.sin(rot)
  return [s.x + ox * cs - oy * sn + Math.cos(o.ang) * sc, s.y + ox * sn + oy * cs + Math.sin(o.ang) * sc * 0.8]
}
export const arrowAt = (a, t) => (t < a.t0 ? { k: 0, op: 0 } : { k: ss(a.t0, a.t1, t), op: 1 - ss(a.t2, a.t2 + 0.8, t) })
/** 0 gündüz · 1 dan / qürub · 2 gecə */
export const lightAt = (f, t) => at(f.light, t, ['v'])?.v ?? 0
export const sideColor = (side) => SIDES[side] || SIDES.a

/** t anında görünən yazılar: { key, text (film etiketi), x, y, flag, side }. below — bayrağı altda duran dəstələr */
export function labelsAt(f, t, { hide = [], labelAt = {} } = {}, below = []) {
  const out = []
  for (const g of f.groups) {
    if (hide.includes(g.id)) continue
    const s = groupAt(g, t)
    if (!s || (s.a ?? 1) < 0.4) continue
    const down = below.includes(g.id)
    for (const l of g.labels) if (t >= l.t0 && t < l.t1 + 0.3) out.push({ key: `${g.id}:${l.text}`, text: l.text, x: s.x, y: s.y + (down ? 1 : -1) * g.h * (s.spread ?? 1) * 0.5, flag: true, down, side: g.side })
  }
  for (const l of f.labels) if (t >= l.t0 - 0.01 && t < l.t1) out.push({ key: l.text, text: l.text, x: labelAt[l.text]?.[0] ?? l.x, y: labelAt[l.text]?.[1] ?? l.y, flag: false, region: l.region })
  return out
}

/** Addımın film vaxtı aralığı: { t0, t1, still } */
export function stepSpan(step) {
  const f = filmOf(step.film)
  return { t0: f.T(step.from), t1: f.T(step.to), still: f.T(step.still ?? step.to) }
}
