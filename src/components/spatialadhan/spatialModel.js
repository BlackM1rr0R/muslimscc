// ═══════════════════════════════════════════════════════
// /spatial-adhan — sxematik məscid planı və dinləyicinin yeri (saf funksiyalar, unit testli).
// Plan metrlərlə: x sağa, y AŞAĞI (planda yuxarı — qiblə divarı). Dinləyici həmişə qiblə divarına baxır.
// WebAudio oxları: x sağa, y YUXARI (hündürlük), −z irəli → planda y aşağı = +z arxa.
// Sadələşdirmə: divarlar, əks-səda və külək hesaba alınmır (əks-səda — /dome-acoustics, uzaqlıq — /adhan-reach).
// ═══════════════════════════════════════════════════════

export const PLAN = { w: 44, h: 60 }                         // metr
export const HALL = { x: 8, y: 6, w: 28, h: 22 }             // ibadət salonu
export const COURT = { x: 8, y: 28, w: 28, h: 24 }           // həyət
export const MINARET = { x: 39, y: 30, height: 18, half: 2 } // səs mənbəyi: şərəfə, 18 m
export const EAR = 1.6                                       // dinləyicinin qulağı, m
export const STEP = 2                                        // bir addım, m
export const START = { x: 22, y: 40 }
const MARGIN = 1.5

/** Panner ayarları: 18 m-ə qədər tam güc, sonra məsafə ilə azalır (heç vaxt 1-dən böyük deyil) */
export const PANNER = { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 18, maxDistance: 200, rolloffFactor: 1.6 }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/** Dinləyici planın içində qalır */
export const clampPos = (p) => ({ x: clamp(p.x, MARGIN, PLAN.w - MARGIN), y: clamp(p.y, MARGIN, PLAN.h - MARGIN) })

const MOVES = { up: [0, -STEP], down: [0, STEP], left: [-STEP, 0], right: [STEP, 0] }
export const MOVE_IDS = Object.keys(MOVES)
export function move(p, dir) {
  const [dx, dy] = MOVES[dir]
  return clampPos({ x: p.x + dx, y: p.y + dy })
}

/** Minarəyə üfüqi məsafə, m */
export const distanceTo = (p) => Math.hypot(MINARET.x - p.x, MINARET.y - p.y)

// Saat əqrəbi üzrə 8 istiqamət (qiblə divarı — irəli)
export const DIRS = ['front', 'frontRight', 'right', 'backRight', 'back', 'backLeft', 'left', 'frontLeft']
/** Minarə dinləyicinin hansı tərəfindədir; 2 m-dən yaxında — 'above' (yuxarıda) */
export function directionOf(p) {
  if (distanceTo(p) < 2) return 'above'
  const a = Math.atan2(MINARET.x - p.x, -(MINARET.y - p.y)) // 0 = irəli, saat əqrəbi üzrə
  return DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8]
}

/** Dinləyicinin yeri: salon, həyət və ya çöl */
export function placeOf(p) {
  const inside = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
  return inside(HALL) ? 'hall' : inside(COURT) ? 'court' : 'outside'
}

/** Minarənin dinləyiciyə NİSBƏTƏN yeri — PannerNode koordinatları (dinləyici (0,0,0)-da, −z-ə baxır) */
export const relSource = (p) => ({ x: MINARET.x - p.x, y: MINARET.height - EAR, z: MINARET.y - p.y })

/** Ekran nöqtəsi → plan metri (SVG-nin ekrandakı düzbucağı ilə) */
export function pointToPlan(clientX, clientY, rect) {
  return clampPos({ x: ((clientX - rect.left) / rect.width) * PLAN.w, y: ((clientY - rect.top) / rect.height) * PLAN.h })
}
