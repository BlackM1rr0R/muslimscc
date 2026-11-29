// ═══════════════════════════════════════════════════════
// /charbagh — bağ planlarının həndəsəsi (təmiz modul: DOM, window, Date yoxdur — prerender və testlər üçün).
// Plan yuxarıdan görünüşdür, viewBox 0 0 400 400. Ölçülər SXEMATİKDİR (yalnız nisbətlər təxminən mənbədəkinə
// yaxındır: Mərsin həyəti ~23×36,6 m, Generalife su arxı həyəti ~12,8×48,7 m — charbaghData.js mənbələri).
//
// Hər nümunə (layout):
//   wall      — hasar { x, y, w, h, towers?, arcade?, paved? }
//   source    — suyun gəldiyi yer { x, y, kind: 'qanat' | 'spring' | 'river' | 'acequia' | 'pipe' }
//   feeds     — mənbədən bağa gələn xətlər { id, pts: [[x,y]…], delay, under? } (under — yeraltı boru, qırıq xətt)
//   channels  — düz su arxları { id, x1, y1, x2, y2, w, delay } — su (x1,y1)-dən (x2,y2)-yə axır
//   pools     — hovuzlar { id, kind: 'rect' | 'oct' | 'round' | 'dodec', cx, cy, w, h | r, delay }
//   jets      — fəvvarələr { x, y } (su açılandan sonra, JET_DELAY)
//   pavilions — köşk/eyvan/türbə { id, kind: 'kiosk' | 'portico' | 'tomb', cx, cy, w, h }
//   beds      — ləklər (nömrə sırası ilə) { x, y, w, h, sub? } ; plant — bitki növü (ağac yerləri üçün)
//   defaults  — ilkin vəziyyət { trees, jets, pavilion, beds: [bool…] }
// Gecikmələr (delay, saniyə) suyun yolunu göstərir: mənbə → arx → hovuz → o biri arxlar.
// ═══════════════════════════════════════════════════════

export const VB = 400
export const DRAW = 0.8 // bir xəttin «çəkilmə» müddəti (san)

const ch = (id, x1, y1, x2, y2, w, delay) => ({ id, x1, y1, x2, y2, w, delay })

/** Arxın axın istiqaməti: 'e' | 'w' | 's' | 'n' */
export function dirOf(c) {
  if (c.y1 === c.y2) return c.x2 >= c.x1 ? 'e' : 'w'
  return c.y2 >= c.y1 ? 's' : 'n'
}

/** Arxın düzbucaqlısı (eni w) */
export function channelRect(c) {
  const h = c.w / 2
  return { x: Math.min(c.x1, c.x2) - (c.y1 === c.y2 ? 0 : h), y: Math.min(c.y1, c.y2) - (c.y1 === c.y2 ? h : 0),
    w: Math.abs(c.x2 - c.x1) + (c.y1 === c.y2 ? 0 : c.w), h: Math.abs(c.y2 - c.y1) + (c.y1 === c.y2 ? c.w : 0) }
}

/** Hovuzun kənar düzbucaqlısı */
export function poolBox(p) {
  if (p.kind === 'rect') return { x: p.cx - p.w / 2, y: p.cy - p.h / 2, w: p.w, h: p.h }
  return { x: p.cx - p.r, y: p.cy - p.r, w: 2 * p.r, h: 2 * p.r }
}

/** Düzgün çoxbucaqlı (n tərəf, radius r) — SVG points sətri */
export function polyPoints(cx, cy, r, n, rot = Math.PI / n) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 2 * Math.PI) / n
    pts.push(`${+(cx + r * Math.cos(a)).toFixed(1)},${+(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export const ptsPath = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')

// ── Nümunələr ──
const LAYOUTS = {
  // Klassik çahar bağ: kəsişən iki ox, mərkəzdə hovuz və köşk, dörd lək (TDV «Bahçe»)
  classic: {
    wall: { x: 40, y: 40, w: 320, h: 320 },
    source: { x: 200, y: 12, kind: 'qanat' },
    feeds: [{ id: 'in', pts: [[200, 12], [200, 48]], delay: 0 }],
    channels: [
      ch('n', 200, 48, 200, 176, 10, 0.5),
      ch('e', 224, 200, 352, 200, 10, 1.7),
      ch('w', 176, 200, 48, 200, 10, 1.7),
      ch('s', 200, 224, 200, 352, 10, 1.7),
    ],
    pools: [{ id: 'c', kind: 'oct', cx: 200, cy: 200, r: 24, delay: 1.2 }],
    jets: [[200, 112], [288, 200], [112, 200], [200, 288]].map(([x, y]) => ({ x, y })),
    pavilions: [{ id: 'kiosk', kind: 'kiosk', cx: 200, cy: 200, w: 22, h: 22 }],
    beds: [
      { x: 52, y: 52, w: 130, h: 130 }, { x: 218, y: 52, w: 130, h: 130 },
      { x: 52, y: 218, w: 130, h: 130 }, { x: 218, y: 218, w: 130, h: 130 },
    ],
    plant: 'fruit',
    defaults: { trees: true, jets: false, pavilion: true, beds: [true, true, true, true] },
  },

  // Mərsin ağacları həyəti (Əlhəmra): uzun hovuz, iki yanda mərsin çəpəri, uclarda yer fəvvarələri — dörd hissəli DEYİL
  myrtles: {
    wall: { x: 90, y: 24, w: 220, h: 352 },
    source: { x: 200, y: 4, kind: 'pipe' },
    feeds: [
      { id: 'inN', pts: [[200, 4], [200, 46]], delay: 0, under: true },
      { id: 'inS', pts: [[200, 396], [200, 354]], delay: 0, under: true },
    ],
    channels: [ch('n', 200, 58, 200, 72, 5, 0.6), ch('s', 200, 342, 200, 328, 5, 0.6)],
    pools: [
      { id: 'fN', kind: 'round', cx: 200, cy: 52, r: 6, delay: 0.4 },
      { id: 'fS', kind: 'round', cx: 200, cy: 348, r: 6, delay: 0.4 },
      { id: 'c', kind: 'rect', cx: 200, cy: 200, w: 68, h: 256, delay: 1.2 },
    ],
    jets: [{ x: 200, y: 52 }, { x: 200, y: 348 }],
    pavilions: [
      { id: 'pN', kind: 'portico', cx: 200, cy: 34, w: 200, h: 14 },
      { id: 'pS', kind: 'portico', cx: 200, cy: 366, w: 200, h: 14 },
    ],
    beds: [{ x: 140, y: 74, w: 22, h: 252 }, { x: 238, y: 74, w: 22, h: 252 }],
    plant: 'hedge',
    defaults: { trees: false, jets: false, pavilion: true, beds: [true, true] },
  },

  // Aslanlı həyət (Əlhəmra): dörd arx dörd tərəfdəki kiçik hovuzlardan mərkəzə; mərkəzdəki çeşmə — sadə hovuz
  // (heykəllər çəkilmir). Bu gün döşəmə mərmərdir (ləklər boş), XIX əsrdə bağ salınmışdı.
  lions: {
    wall: { x: 50, y: 90, w: 300, h: 220, arcade: true, paved: true },
    source: { x: 200, y: 60, kind: 'pipe' },
    feeds: [
      { id: 'inN', pts: [[200, 60], [200, 106]], delay: 0, under: true },
      { id: 'inS', pts: [[200, 340], [200, 294]], delay: 0, under: true },
      { id: 'inW', pts: [[20, 200], [66, 200]], delay: 0, under: true },
      { id: 'inE', pts: [[380, 200], [334, 200]], delay: 0, under: true },
    ],
    channels: [
      ch('n', 200, 118, 200, 180, 6, 0.9),
      ch('s', 200, 282, 200, 220, 6, 0.9),
      ch('w', 78, 200, 180, 200, 6, 0.9),
      ch('e', 322, 200, 220, 200, 6, 0.9),
    ],
    pools: [
      { id: 'fN', kind: 'round', cx: 200, cy: 112, r: 6, delay: 0.5 },
      { id: 'fS', kind: 'round', cx: 200, cy: 288, r: 6, delay: 0.5 },
      { id: 'fW', kind: 'round', cx: 72, cy: 200, r: 6, delay: 0.5 },
      { id: 'fE', kind: 'round', cx: 328, cy: 200, r: 6, delay: 0.5 },
      { id: 'c', kind: 'dodec', cx: 200, cy: 200, r: 20, delay: 1.7 },
    ],
    jets: [{ x: 200, y: 200 }, { x: 200, y: 112 }, { x: 200, y: 288 }, { x: 72, y: 200 }, { x: 328, y: 200 }],
    pavilions: [
      { id: 'kW', kind: 'kiosk', cx: 98, cy: 200, w: 30, h: 30 },
      { id: 'kE', kind: 'kiosk', cx: 302, cy: 200, w: 30, h: 30 },
    ],
    beds: [
      { x: 70, y: 110, w: 114, h: 74 }, { x: 216, y: 110, w: 114, h: 74 },
      { x: 70, y: 216, w: 114, h: 74 }, { x: 216, y: 216, w: 114, h: 74 },
    ],
    plant: 'parterre',
    defaults: { trees: false, jets: true, pavilion: true, beds: [false, false, false, false] },
  },

  // Generalife, su arxı həyəti: uzun ox boyu bir arx, ortada eninə yol — dörd lək; şimal və cənubda eyvanlar
  generalife: {
    wall: { x: 152, y: 20, w: 96, h: 360 },
    source: { x: 392, y: 8, kind: 'acequia' },
    feeds: [{ id: 'in', pts: [[392, 8], [200, 8], [200, 50]], delay: 0, under: true }],
    channels: [ch('c', 200, 50, 200, 350, 8, 0.8)],
    pools: [],
    jets: [70, 110, 150, 250, 290, 330].flatMap(y => [{ x: 194, y }, { x: 206, y }]),
    pavilions: [
      { id: 'pN', kind: 'portico', cx: 200, cy: 33, w: 88, h: 18 },
      { id: 'pS', kind: 'portico', cx: 200, cy: 367, w: 88, h: 18 },
    ],
    beds: [
      { x: 160, y: 52, w: 32, h: 140 }, { x: 208, y: 52, w: 32, h: 140 },
      { x: 160, y: 208, w: 32, h: 140 }, { x: 208, y: 208, w: 32, h: 140 },
    ],
    plant: 'orange',
    defaults: { trees: true, jets: true, pavilion: true, beds: [true, true, true, true] },
  },

  // Tac Mahal: dörd hissəli bağ, hər dördlük dar yollarla yenidən bölünür; türbə bağın mərkəzində yox, şimal ucunda;
  // mərkəzdə hündür mərmər hovuz. Su Camna (Yamuna) çayından qaldırılıb su kəməri ilə gətirilirdi.
  taj: {
    wall: { x: 60, y: 112, w: 280, h: 280 },
    river: { y: 0, h: 18 },
    source: { x: 60, y: 9, kind: 'river' },
    feeds: [{ id: 'in', pts: [[60, 9], [40, 9], [40, 252], [68, 252]], delay: 0 }],
    channels: [
      ch('w', 68, 252, 186, 252, 10, 1.1),
      ch('n', 200, 238, 200, 120, 10, 2.2),
      ch('s', 200, 266, 200, 384, 10, 2.2),
      ch('e', 214, 252, 332, 252, 10, 2.2),
    ],
    pools: [{ id: 'c', kind: 'rect', cx: 200, cy: 252, w: 28, h: 28, delay: 1.7 }],
    jets: [[200, 252], [193, 245], [207, 245], [193, 259], [207, 259], [200, 150], [200, 190], [200, 314], [200, 354]].map(([x, y]) => ({ x, y })),
    pavilions: [{ id: 'tomb', kind: 'tomb', cx: 200, cy: 66, w: 140, h: 72 }],
    gate: { cx: 200, cy: 392, w: 40, h: 10 },
    beds: [
      { x: 72, y: 124, w: 112, h: 112, sub: 2 }, { x: 216, y: 124, w: 112, h: 112, sub: 2 },
      { x: 72, y: 268, w: 112, h: 112, sub: 2 }, { x: 216, y: 268, w: 112, h: 112, sub: 2 },
    ],
    plant: 'cypress',
    defaults: { trees: true, jets: true, pavilion: true, beds: [true, true, true, true] },
  },

  // Fin bağı (Kaşan): dörd dairəvi bürclü hasar, mərkəzdə iki mərtəbəli köşk, önündə uzun hovuz və girişə gedən yol;
  // su yuxarıdakı bulaqdan/kəhrizdən gəlir (mənbələr fərqli adlandırır — charbaghData.js)
  fin: {
    wall: { x: 40, y: 40, w: 320, h: 320, towers: true },
    source: { x: 200, y: 10, kind: 'spring' },
    feeds: [{ id: 'in', pts: [[200, 10], [200, 48]], delay: 0 }],
    channels: [
      ch('n', 200, 48, 200, 166, 10, 0.5),
      ch('e', 224, 190, 352, 190, 10, 1.8),
      ch('w', 176, 190, 48, 190, 10, 1.8),
      ch('s', 200, 332, 200, 352, 10, 2.4),
    ],
    pools: [
      { id: 'k', kind: 'rect', cx: 200, cy: 190, w: 46, h: 30, delay: 1.2 },
      { id: 'c', kind: 'rect', cx: 200, cy: 276, w: 28, h: 108, delay: 1.8 },
    ],
    jets: [[260, 190], [300, 190], [332, 190], [140, 190], [100, 190], [68, 190], [200, 240], [200, 270], [200, 300]].map(([x, y]) => ({ x, y })),
    pavilions: [{ id: 'kiosk', kind: 'kiosk', cx: 200, cy: 190, w: 44, h: 44 }],
    gate: { cx: 200, cy: 360, w: 36, h: 12 },
    beds: [
      { x: 52, y: 52, w: 124, h: 122 }, { x: 224, y: 52, w: 124, h: 122 },
      { x: 52, y: 206, w: 124, h: 142 }, { x: 224, y: 206, w: 124, h: 142 },
    ],
    plant: 'cypress',
    defaults: { trees: true, jets: true, pavilion: true, beds: [true, true, true, true] },
  },
}

export const PRESET_IDS = Object.keys(LAYOUTS)

// Ağac aralığı (bitki növünə görə) və ağacın radiusu
const SPACING = { fruit: 26, cypress: 22, orange: 28, parterre: 36, hedge: 14 }
export const TREE_R = { fruit: 7.5, cypress: 4.6, orange: 6.5, parterre: 8, hedge: 4 }

/** Ləkdəki ağacların yerləri — kənardan yarım aralıq içəridə, bərabər tor (deterministik) */
export function bedTrees(bed, plant) {
  const s = SPACING[plant] || 26
  const nx = Math.max(1, Math.floor(bed.w / s)), ny = Math.max(1, Math.floor(bed.h / s))
  const dx = bed.w / nx, dy = bed.h / ny
  const out = []
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) out.push({ x: +(bed.x + dx * (i + 0.5)).toFixed(1), y: +(bed.y + dy * (j + 0.5)).toFixed(1) })
  }
  return out
}

/** Ləkin daxili bölgü xətləri (Tac: hər dördlük 2×2) — SVG path */
export function bedSubPath(bed) {
  if (!bed.sub || bed.sub < 2) return ''
  const parts = []
  for (let k = 1; k < bed.sub; k++) {
    const x = +(bed.x + (bed.w * k) / bed.sub).toFixed(1), y = +(bed.y + (bed.h * k) / bed.sub).toFixed(1)
    parts.push(`M${x} ${bed.y} V${bed.y + bed.h}`, `M${bed.x} ${y} H${bed.x + bed.w}`)
  }
  return parts.join(' ')
}

/** Fəvvarələr hovuzlardan və arxlardan sonra açılır */
export function jetDelay(layout) {
  const all = [...layout.channels, ...layout.pools].map(x => x.delay)
  return +(Math.max(0, ...all) + DRAW).toFixed(2)
}

/** Nümunənin planı (dəyişməz obyekt; naməlum id → klassik) */
export function layoutOf(id) {
  return LAYOUTS[id] || LAYOUTS.classic
}

/** İlkin vəziyyət: { trees, jets, pavilion, beds } — yeni massiv (state üçün) */
export function initialState(id) {
  const d = layoutOf(id).defaults
  return { trees: d.trees, jets: d.jets, pavilion: d.pavilion, beds: [...d.beds] }
}

/** Ləki əkmək/boşaltmaq — yeni massiv */
export function toggleBed(beds, i) {
  return beds.map((b, k) => (k === i ? !b : b))
}

/** Axın ştrixinin başlanğıcı: istiqamətin əksinə 16px uzadılmış xətt (transform ilə 16px sürüşür) */
export function runLine(c, step = 16) {
  const d = dirOf(c)
  const [ox, oy] = d === 'e' ? [-step, 0] : d === 'w' ? [step, 0] : d === 's' ? [0, -step] : [0, step]
  return `M${c.x1 + ox} ${c.y1 + oy} L${c.x2} ${c.y2}`
}

// ── Kəhriz kəsiyi (viewBox 0 0 480 220): yer səthi, maili tunel, xidmət quyuları ──
// Tunelin mailliyi yerin mailliyindən azdır; ikisi OUTLET nöqtəsində görüşür (su üzə çıxır).
export const QANAT = {
  w: 480, h: 220,
  ground: [[0, 40], [40, 46], [120, 66], [220, 100], [320, 128], [400, 142], [480, 146]],
  tunnel: [[40, 130], [400, 142]],
  shaftsX: [90, 140, 190, 240, 290, 340],
  aquifer: 'M0 100 L80 116 L160 128 L220 138 L250 220 L0 220 Z',
}

/** Sınıq xəttin x nöqtəsindəki y-i (xətti interpolyasiya) */
export function yAt(pts, x) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
    if (x <= x1) return +(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)).toFixed(2)
  }
  return pts[pts.length - 1][1]
}

/** Xidmət quyuları: [{ x, top (yer), bottom (tunel) }] */
export function qanatShafts() {
  return QANAT.shaftsX.map(x => ({ x, top: yAt(QANAT.ground, x), bottom: yAt(QANAT.tunnel, x) }))
}
